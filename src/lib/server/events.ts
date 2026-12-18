/**
 * Доступ к турнирам на этапе сборки. Только для серверных load-функций:
 * полный JSON (с описаниями) не попадает в браузер.
 */
import raw from '#lib/data/events.json';
import { isUpcoming, toSummary, today, type PolygonEvent } from '#lib/events.ts';

export const allEvents = raw as PolygonEvent[];

export const getEvent = (id: string) => allEvents.find((e) => e.id === id);

export function getUpcoming(day = today()) {
	return allEvents.filter((e) => isUpcoming(e, day)).map(toSummary);
}

export function getStats(day = today()) {
	return {
		upcoming: allEvents.filter((e) => isUpcoming(e, day)).length,
		total: allEvents.length,
		withResults: allEvents.filter((e) => e.resultsUrl).length,
		cities: new Set(allEvents.filter((e) => isUpcoming(e, day)).map((e) => e.city)).size
	};
}
