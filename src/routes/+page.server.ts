import { getStats, getUpcoming } from '#lib/server/events.ts';
import { today } from '#lib/events.ts';

export function load() {
	// День сборки передаём в браузер, чтобы группировка на сервере и в браузере совпадала
	const day = today();
	return { day, events: getUpcoming(day), stats: getStats(day) };
}
