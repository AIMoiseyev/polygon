import { today } from '#lib/events.ts';
import { getUpcoming } from '#lib/server/events.ts';

export function load() {
	const day = today();
	// Для демо-отчёта — ближайшие турниры с открытой записью
	const events = getUpcoming(day)
		.filter((e) => e.registrationUrl && e.start > day)
		.sort((a, b) => a.start.localeCompare(b.start))
		.slice(0, 20)
		.map(({ id, name, start, end, city, online, sport }) => ({ id, name, start, end, city, online, sport }));
	return { day, events };
}
