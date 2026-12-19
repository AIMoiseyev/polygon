/** Файл для календаря (Google, Apple, Outlook): /t/{id}/event.ics — собирается заранее для каждого турнира. */
import { error } from '@sveltejs/kit';
import { allEvents, getEvent } from '#lib/server/events.ts';
import { toIcs } from '#lib/event-card.ts';
import type { EntryGenerator, RequestHandler } from './$types';

export const prerender = true;
export const trailingSlash = 'never';
export const entries: EntryGenerator = () => allEvents.map((e) => ({ id: e.id }));

export const GET: RequestHandler = ({ params, url }) => {
	const event = getEvent(params.id);
	if (!event) error(404, 'Турнир не найден');
	const page = url.origin + url.pathname.replace(/event\.ics$/, '');
	return new Response(toIcs(event, page), {
		headers: { 'content-type': 'text/calendar; charset=utf-8' }
	});
};
