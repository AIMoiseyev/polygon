/**
 * Все турниры (без описаний) для «Избранного» и сравнения: /favorites/events.json.
 * Что сохранено, знает только браузер, поэтому список собирается там, а не при сборке —
 * и страницы остаются лёгкими. Файл кэшируется service worker'ом — избранное открывается без сети.
 */
import { allEvents } from '#lib/server/events.ts';
import { toSummary } from '#lib/events.ts';

export const prerender = true;
export const trailingSlash = 'never';

export const GET = () => Response.json(allEvents.map(toSummary));
