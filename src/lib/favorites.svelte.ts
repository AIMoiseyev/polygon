/**
 * Избранное и выбор для сравнения.
 * Без входа — в браузере (localStorage). После входа (шаг 8) — ещё и в Supabase:
 * при входе избранное из браузера и из аккаунта объединяется, дальше каждое изменение
 * сразу уходит в аккаунт, а при возвращении во вкладку подтягиваются изменения с других устройств.
 */
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { snackbar } from './snackbar.svelte.ts';
import { getSupabase } from './supabase.ts';

const KEY = 'polygon:favorites';
/** Сравнивать больше трёх на телефоне уже неудобно. */
export const COMPARE_MAX = 3;

interface Saved {
	id: string;
	at: number; // когда сохранили
}

type SyncState = 'local' | 'syncing' | 'synced' | 'error';

class Favorites {
	list = $state<Saved[]>([]);
	/** Загружено из браузера: до этого не показываем «пусто» на странице избранного. */
	ready = $state(false);
	/** local — только в браузере; synced — совпадает с аккаунтом. */
	sync = $state<SyncState>('local');
	#ids = $derived(new Set(this.list.map((s) => s.id)));
	#userId: string | null = null;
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

	/* ───────────── Синхронизация с аккаунтом ───────────── */

	/** Вошли: всё из браузера — в аккаунт, всё из аккаунта — в браузер. */
	async attach(userId: string) {
		this.start();
		this.#userId = userId;
		this.sync = 'syncing';
		try {
			const sb = await getSupabase();
			if (this.list.length) {
				const { error } = await sb.from('favorites').upsert(
					this.list.map((s) => ({ user_id: userId, event_id: s.id, created_at: new Date(s.at).toISOString() })),
					{ onConflict: 'user_id,event_id', ignoreDuplicates: true }
				);
				if (error) throw error;
			}
			await this.pull();
		} catch {
			this.sync = 'error';
		}
	}

	/** Вышли. clear — убрать избранное из браузера, чтобы следующий человек на этом устройстве его не видел. */
	detach({ clear = false } = {}) {
		this.#userId = null;
		this.sync = 'local';
		if (clear) this.#write([]);
	}

	/** Забрать избранное из аккаунта (изменения с других устройств). */
	async pull() {
		if (!this.#userId) return;
		try {
			const sb = await getSupabase();
			const { data, error } = await sb.from('favorites').select('event_id, created_at').order('created_at');
			if (error) throw error;
			const seen = new Set<string>();
			this.#write(
				data
					.map((r) => ({ id: r.event_id as string, at: Date.parse(r.created_at as string) }))
					.filter((s) => !seen.has(s.id) && seen.add(s.id))
			);
			this.sync = 'synced';
		} catch {
			this.sync = 'error';
		}
	}

	/** Изменение от человека: сохраняем в браузере и отправляем разницу в аккаунт. */
	#set(list: Saved[]) {
		const before = new Set(this.list.map((s) => s.id));
		const after = new Set(list.map((s) => s.id));
		this.#write(list);
		if (!this.#userId) return;
		const added = list.filter((s) => !before.has(s.id));
		const removed = [...before].filter((id) => !after.has(id));
		this.#push(this.#userId, added, removed);
	}

	async #push(userId: string, added: Saved[], removed: string[]) {
		try {
			const sb = await getSupabase();
			if (added.length) {
				const { error } = await sb.from('favorites').upsert(
					added.map((s) => ({ user_id: userId, event_id: s.id, created_at: new Date(s.at).toISOString() })),
					{ onConflict: 'user_id,event_id', ignoreDuplicates: true }
				);
				if (error) throw error;
			}
			if (removed.length) {
				const { error } = await sb.from('favorites').delete().in('event_id', removed);
				if (error) throw error;
			}
			this.sync = 'synced';
		} catch {
			this.sync = 'error';
			snackbar.show('Не удалось сохранить в аккаунт — сохранено на этом устройстве');
		}
	}

	#write(list: Saved[]) {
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
