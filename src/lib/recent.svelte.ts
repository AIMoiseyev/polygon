/**
 * «Вы смотрели»: последние открытые карточки турниров (до 8). Хранится в браузере, вход не нужен.
 * Храним краткую копию турнира — главной не нужно грузить данные всех турниров ради ленты.
 */
import type { EventSummary } from './events.ts';

const KEY = 'polygon:recent';
export const RECENT_MAX = 8;

export type RecentEvent = Pick<EventSummary, 'id' | 'name' | 'start' | 'end' | 'city' | 'online' | 'sport' | 'image' | 'img'>;

class Recent {
	list = $state<RecentEvent[]>([]);
	#started = false;

	start() {
		if (this.#started) return;
		this.#started = true;
		this.list = read();
		addEventListener('storage', (e) => {
			if (e.key === KEY) this.list = read();
		});
	}

	/** Открыли карточку — турнир встаёт первым. */
	add(e: RecentEvent) {
		this.start();
		const { id, name, start, end, city, online, sport, image, img } = e;
		this.#set([{ id, name, start, end, city, online, sport, image, img }, ...this.list.filter((r) => r.id !== id)].slice(0, RECENT_MAX));
	}

	remove(id: string) {
		this.#set(this.list.filter((r) => r.id !== id));
	}

	clear() {
		this.#set([]);
	}

	#set(list: RecentEvent[]) {
		this.list = list;
		if (list.length) localStorage.setItem(KEY, JSON.stringify(list));
		else localStorage.removeItem(KEY);
	}
}

function read(): RecentEvent[] {
	try {
		const data = JSON.parse(localStorage.getItem(KEY) ?? '[]');
		return Array.isArray(data) ? data.filter((r) => typeof r?.id === 'string' && typeof r?.name === 'string').slice(0, RECENT_MAX) : [];
	} catch {
		return [];
	}
}

export const recent = new Recent();
