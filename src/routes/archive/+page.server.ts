import { today } from '#lib/events.ts';
import { allEvents } from '#lib/server/events.ts';

export function load() {
	const day = today();
	// Прошедшие — новые сверху; в браузер только то, что нужно строке архива
	const events = allEvents
		.filter((e) => e.end < day)
		.sort((a, b) => b.start.localeCompare(a.start) || a.name.localeCompare(b.name, 'ru'))
		.map(({ id, name, start, end, city, online, sport, formats, resultsUrl }) => ({ id, name, start, end, city, online, sport, formats, resultsUrl }));
	return { day, events };
}
