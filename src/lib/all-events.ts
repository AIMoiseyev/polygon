/** Загрузка /favorites/events.json один раз за сессию (общая для «Избранного» и сравнения). */
import { resolve } from '$app/paths';
import type { EventSummary } from './events.ts';

let cache: Promise<Map<string, EventSummary>> | null = null;

export function loadAllEvents(): Promise<Map<string, EventSummary>> {
	cache ??= fetch(resolve('/favorites/events.json'))
		.then((r) => {
			if (!r.ok) throw new Error(`HTTP ${r.status}`);
			return r.json() as Promise<EventSummary[]>;
		})
		.then((list) => new Map(list.map((e) => [e.id, e])))
		.catch((error) => {
			cache = null; // в следующий раз попробуем снова (например, когда появится сеть)
			throw error;
		});
	return cache;
}
