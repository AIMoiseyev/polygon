/**
 * Избранное и выбор для сравнения. Пока хранится в браузере (localStorage),
 * с шага 8 — ещё и в Supabase, чтобы совпадало на всех устройствах.
 */
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { snackbar } from './snackbar.svelte.ts';

const KEY = 'polygon:favorites';
/** Сравнивать больше трёх на телефоне уже неудобно. */
export const COMPARE_MAX = 3;

interface Saved {
	id: string;
	at: number; // когда сохранили
}

class Favorites {
	list = $state<Saved[]>([]);
	/** Загружено из браузера: до этого не показываем «пусто» на странице избранного. */
	ready = $state(false);
	#ids = $derived(new Set(this.list.map((s) => s.id)));
	#started = false;

	get count() {
		return this.list.length;
	}

	has(id: string) {
		return this.#ids.has(id);
	}

	start() {
		if (this.#started) return;
		this.#started = true;
		this.list = read();
		this.ready = true;
		// Сохранили в другой вкладке — обновляемся и здесь
		addEventListener('storage', (e) => {
			if (e.key === KEY) this.list = read();
		});
	}

	toggle(id: string) {
		if (this.has(id)) {
			const removed = this.list.find((s) => s.id === id)!;
			this.#set(this.list.filter((s) => s.id !== id));
			snackbar.show('Убрано из избранного', {
				label: 'Вернуть',
				run: () => this.#set([...this.list, removed].sort((a, b) => a.at - b.at))
			});
		} else {
			this.#set([...this.list, { id, at: Date.now() }]);
			snackbar.show('Сохранено в избранное', {
				label: 'Открыть',
				run: () => goto(resolve('/favorites'))
			});
		}
	}

	#set(list: Saved[]) {
		this.list = list;
		localStorage.setItem(KEY, JSON.stringify(list));
	}
}

function read(): Saved[] {
	try {
		const data = JSON.parse(localStorage.getItem(KEY) ?? '[]');
		return Array.isArray(data) ? data.filter((s) => typeof s?.id === 'string' && typeof s?.at === 'number') : [];
	} catch {
		return [];
	}
}

export const favorites = new Favorites();
