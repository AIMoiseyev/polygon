/**
 * Service worker «Полигона»: сайт открывается без сети.
 *
 * - Код и стили (_app/immutable) и файлы из static/ кладём в кэш при установке — они не меняются.
 * - Страницы и их данные (__data.json): сначала сеть, при неудаче — сохранённая копия.
 *   Так главная и все открытые раньше карточки работают офлайн, а онлайн всегда свежие.
 * - Афиши (свои из static/img и запасные с CDN): сначала кэш, ограничен по количеству.
 *   Свои афиши не скачиваются при установке — их 1200 файлов, сохраняются по мере просмотра.
 * - Нет сети и нет копии страницы — показываем offline.html.
 *
 * Новая версия не включается сама: страница показывает «Есть обновление»,
 * и только по нажатию воркер получает SKIP_WAITING.
 */
import { self } from '$app/service-worker';
import { immutable, assets } from '$app/manifest';
import { version, dev } from '$app/env';

const STATIC = `static-${version}`;
const PAGES = `pages-${version}`;
const IMAGES = 'images-v1'; // афиши не зависят от версии сайта — переживают обновления
const IMAGES_MAX = 150;
const IMAGE_HOSTS = ['tildacdn.com', 'googleusercontent.com', 'drive.google.com'];
const IMAGE_DIR = 'img/';

/** Адрес относительно корня сайта (учитывает base path, например /polygon/). */
const scope = new URL(self.registration.scope);
const url = (path: string) => new URL(path.replace(/^\//, ''), scope).href;

const OFFLINE = url('offline.html');
/** Главная — то, что точно должно открываться без сети. */
const SHELL = [url(''), url('__data.json')];

self.addEventListener('install', (event) => {
	if (dev) return;
	event.waitUntil(
		(async () => {
			const files = [...immutable, ...assets.filter((f) => !f.path.startsWith(IMAGE_DIR))].map((f) => url(f.path));
			await (await caches.open(STATIC)).addAll(files);
			await (await caches.open(PAGES)).addAll(SHELL);
		})()
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			for (const key of await caches.keys()) {
				if (key !== STATIC && key !== PAGES && key !== IMAGES) await caches.delete(key);
			}
			await self.clients.claim();
		})()
	);
});

self.addEventListener('message', (event) => {
	if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
	const { request } = event;
	if (dev || request.method !== 'GET') return;
	const target = new URL(request.url);

	if (target.origin === scope.origin) {
		if (!target.pathname.startsWith(scope.pathname)) return;
		const own = target.pathname.startsWith(scope.pathname + IMAGE_DIR);
		event.respondWith(own ? image(request) : sameOrigin(request, target));
	} else if (request.destination === 'image' && IMAGE_HOSTS.some((h) => target.hostname.endsWith(h))) {
		event.respondWith(image(request));
	}
});

async function sameOrigin(request: Request, target: URL): Promise<Response> {
	// Неизменяемые файлы — сразу из кэша
	const cached = await caches.match(request, { cacheName: STATIC });
	if (cached) return cached;

	// Страницы и данные — сначала сеть
	try {
		const response = await fetch(request);
		if (response.ok && response.type === 'basic') {
			const copy = response.clone();
			caches.open(PAGES).then((c) => c.put(pageKey(target), copy));
		}
		return response;
	} catch (error) {
		const saved = await caches.match(pageKey(target), { cacheName: PAGES });
		if (saved) return saved;
		if (request.mode === 'navigate') {
			const offline = await caches.match(OFFLINE, { cacheName: STATIC });
			if (offline) return offline;
		}
		throw error;
	}
}

/** Фильтры в адресе (?sport=…) не создают отдельных копий страницы. */
function pageKey(target: URL) {
	return target.origin + target.pathname;
}

async function image(request: Request): Promise<Response> {
	const cache = await caches.open(IMAGES);
	const cached = await cache.match(request);
	if (cached) return cached;
	const response = await fetch(request);
	// no-cors картинки приходят «непрозрачными» (status 0) — их тоже можно хранить
	if (response.ok || response.type === 'opaque') {
		await cache.put(request, response.clone());
		trim(cache);
	}
	return response;
}

/** Держим не больше IMAGES_MAX афиш: самые старые удаляются. */
async function trim(cache: Cache) {
	const keys = await cache.keys();
	for (const key of keys.slice(0, Math.max(0, keys.length - IMAGES_MAX))) await cache.delete(key);
}
