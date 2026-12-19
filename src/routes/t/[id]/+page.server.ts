import { error } from '@sveltejs/kit';
import { allEvents, getEvent, getUpcoming } from '#lib/server/events.ts';
import { today } from '#lib/events.ts';
import { similarEvents } from '#lib/event-card.ts';
import type { EntryGenerator, PageServerLoad } from './$types';

// Все карточки, включая прошедшие, собираются заранее — по тем же адресам, что у turniry.thepolygon.ru/t/{id}/
export const entries: EntryGenerator = () => allEvents.map((e) => ({ id: e.id }));

export const load: PageServerLoad = ({ params, url }) => {
	const event = getEvent(params.id);
	if (!event) error(404, 'Турнир не найден');
	const day = today();
	return {
		day,
		event,
		similar: similarEvents(event, getUpcoming(day)),
		url: url.origin + url.pathname
	};
};
