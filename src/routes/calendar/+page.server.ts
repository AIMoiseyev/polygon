import { today } from '#lib/events.ts';
import { getUpcoming } from '#lib/server/events.ts';

export function load() {
	const day = today();
	return { day, events: getUpcoming(day) };
}
