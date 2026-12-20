/**
 * Всё про «приложение» в одном месте: можно ли установить, есть ли обновление, есть ли сеть.
 * Компоненты (InstallBanner, InstallSheet, PwaToast) только читают состояние и вызывают методы.
 */

/** Событие Chrome/Android: позволяет показать системное окно установки по своей кнопке. */
interface InstallPromptEvent extends Event {
	prompt(): Promise<void>;
	userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

declare global {
	interface Window {
		/** Сохраняется ранним скриптом в app.html — событие может прийти до запуска Svelte. */
		__installPrompt?: InstallPromptEvent | null;
	}
	interface Navigator {
		standalone?: boolean; // iOS Safari
	}
}

/** prompt — Chrome/Android/Edge (системное окно), ios — показываем инструкцию, none — установить нельзя. */
type Platform = 'prompt' | 'ios' | 'none';

const KEY_DISMISSED = 'polygon:install-dismissed';
const KEY_VISITS = 'polygon:visits';
const KEY_SESSION = 'polygon:session';

class Pwa {
	standalone = $state(false);
	platform = $state<Platform>('none');
	/** Пользователь закрыл плашку — больше не показываем сами (кнопка в подвале остаётся). */
	dismissed = $state(true);
	/** Сколько раз открывали сайт (сессий). Плашка — со второго визита. */
	visits = $state(0);
	iosHelp = $state(false);
	updateReady = $state(false);
	offline = $state(false);

	#prompt: InstallPromptEvent | null = null;
	#waiting: ServiceWorker | null = null;
	#started = false;

	get canInstall() {
		return !this.standalone && this.platform !== 'none';
	}

	start() {
		if (this.#started) return;
		this.#started = true;

		this.standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
		this.dismissed = localStorage.getItem(KEY_DISMISSED) === '1';
		this.offline = !navigator.onLine;
		this.#countVisit();

		const ios =
			/iPhone|iPad|iPod/.test(navigator.userAgent) ||
			(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
		if (ios) this.platform = 'ios';
		if (window.__installPrompt) this.#setPrompt(window.__installPrompt);

		addEventListener('beforeinstallprompt', (e) => {
			e.preventDefault();
			this.#setPrompt(e as InstallPromptEvent);
		});
		addEventListener('appinstalled', () => {
			this.platform = 'none';
			this.#prompt = null;
		});
		addEventListener('online', () => (this.offline = false));
		addEventListener('offline', () => (this.offline = true));

		this.#watchUpdates();
	}

	/** Кнопка «Установить»: системное окно или инструкция для iPhone. */
	async install() {
		if (this.#prompt) {
			const prompt = this.#prompt;
			this.#prompt = null;
			await prompt.prompt();
			const { outcome } = await prompt.userChoice;
			// Окно Chrome показывается один раз; после отказа браузер сам пришлёт событие позже
			this.platform = 'none';
			if (outcome === 'dismissed') this.dismiss();
		} else if (this.platform === 'ios') {
			this.iosHelp = true;
		}
	}

	dismiss() {
		this.dismissed = true;
		localStorage.setItem(KEY_DISMISSED, '1');
	}

	/** «Обновить»: новая версия включается и страница перезагружается. */
	applyUpdate() {
		if (!this.#waiting) return location.reload();
		navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
		this.#waiting.postMessage({ type: 'SKIP_WAITING' });
	}

	/** SvelteKit заметил новую сборку на сервере — просим браузер скачать новый воркер. */
	async checkForUpdate() {
		const reg = await navigator.serviceWorker?.getRegistration();
		await reg?.update().catch(() => {});
	}

	#setPrompt(e: InstallPromptEvent) {
		this.#prompt = e;
		window.__installPrompt = null;
		this.platform = 'prompt';
	}

	#countVisit() {
		let visits = Number(localStorage.getItem(KEY_VISITS) ?? 0);
		if (!sessionStorage.getItem(KEY_SESSION)) {
			sessionStorage.setItem(KEY_SESSION, '1');
			localStorage.setItem(KEY_VISITS, String(++visits));
		}
		this.visits = visits;
	}

	async #watchUpdates() {
		if (!('serviceWorker' in navigator)) return;
		const reg = await navigator.serviceWorker.ready;
		// Первая установка (нет controller) — это не обновление, подсказка не нужна
		const offer = (worker: ServiceWorker) => {
			if (!navigator.serviceWorker.controller) return;
			this.#waiting = worker;
			this.updateReady = true;
		};
		if (reg.waiting) offer(reg.waiting);
		reg.addEventListener('updatefound', () => {
			const worker = reg.installing;
			worker?.addEventListener('statechange', () => {
				if (worker.state === 'installed') offer(worker);
			});
		});
	}
}

export const pwa = new Pwa();
