/**
 * Афиши турниров — к себе на сайт: скачать, обрезать в квадрат, сжать в WebP.
 *
 * Запуск: npm run images (после npm run fetch)
 * Результат:
 *   static/img/t/{id}-{hash}-{s|m|l}.webp — 160 / 480 / 640 px (строка списка, «Афиша», карточка)
 *   src/lib/data/images.json             — { id: { v: hash, color: '#rrggbb' } }; color — фон до загрузки
 * Оба не хранятся в git: в GitHub Actions папка кэшируется между сборками,
 * поэтому скачиваются только новые или изменённые афиши.
 * Не скачалось — сайт берёт картинку с CDN, как раньше.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import type { PolygonEvent } from '../src/lib/events.ts';
import { IMAGE_SIZES, thumbUrl } from '../src/lib/events.ts';

const ROOT = new URL('../', import.meta.url);
const DIR = new URL('static/img/t/', ROOT);
const MANIFEST = new URL('src/lib/data/images.json', ROOT);
const events: PolygonEvent[] = JSON.parse(readFileSync(new URL('src/lib/data/events.json', ROOT), 'utf8'));

type Entry = { v: string; color: string };
const previous: Record<string, Entry> = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : {};
const manifest: Record<string, Entry> = {};
mkdirSync(DIR, { recursive: true });

const file = (id: string, v: string, size: keyof typeof IMAGE_SIZES) => new URL(`${id}-${v}-${size}.webp`, DIR);
const safeId = (id: string) => /^[a-z0-9-]+$/i.test(id);

let fresh = 0;
let failed = 0;

async function processEvent(e: PolygonEvent) {
	if (!e.image || !safeId(e.id)) return;
	// Хэш адреса: организатор сменил афишу — у файла новое имя, старый кэш браузера не мешает
	const v = createHash('sha1').update(e.image).digest('hex').slice(0, 8);
	const done = Object.keys(IMAGE_SIZES).every((s) => existsSync(file(e.id, v, s as keyof typeof IMAGE_SIZES)));
	if (done && previous[e.id]?.v === v) {
		manifest[e.id] = previous[e.id];
		return;
	}
	try {
		// Источник — уже уменьшенная CDN-версия (640px): в разы меньше трафика, чем оригиналы до 1 МБ
		const res = await fetch(thumbUrl(e.image, IMAGE_SIZES.l)!, { signal: AbortSignal.timeout(20_000) });
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		const source = sharp(Buffer.from(await res.arrayBuffer()), { failOn: 'none' }).rotate();
		for (const [size, px] of Object.entries(IMAGE_SIZES)) {
			await source
				.clone()
				.resize(px, px, { fit: 'cover', withoutEnlargement: false })
				.webp({ quality: size === 's' ? 72 : 78, effort: 5 })
				.toFile(file(e.id, v, size as keyof typeof IMAGE_SIZES).pathname);
		}
		const { dominant } = await source.clone().stats();
		const hex = (n: number) => n.toString(16).padStart(2, '0');
		manifest[e.id] = { v, color: `#${hex(dominant.r)}${hex(dominant.g)}${hex(dominant.b)}` };
		fresh++;
	} catch (error) {
		failed++;
		console.warn(`  ✗ ${e.id}: ${(error as Error).message}`);
	}
}

// Несколько загрузок одновременно — быстро, но без перегрузки CDN
const queue = [...events];
await Promise.all(
	Array.from({ length: 8 }, async () => {
		for (let e = queue.shift(); e; e = queue.shift()) await processEvent(e);
	})
);

// Удаляем файлы афиш, которых больше нет в таблице
const keep = new Set(Object.entries(manifest).flatMap(([id, { v }]) => Object.keys(IMAGE_SIZES).map((s) => `${id}-${v}-${s}.webp`)));
let removed = 0;
for (const name of readdirSync(DIR)) {
	if (!keep.has(name)) {
		unlinkSync(new URL(name, DIR));
		removed++;
	}
}

writeFileSync(MANIFEST, JSON.stringify(manifest, null, '\t') + '\n');
console.log(
	`Афиши: ${Object.keys(manifest).length} у себя (новых ${fresh}, не скачались ${failed}, удалено файлов ${removed})`
);
