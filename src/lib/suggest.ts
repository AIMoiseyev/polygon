/**
 * «Подходит вам»: предстоящие старты под город и уровень из профиля.
 * Чистые функции — легко поменять правила подбора.
 */
import { citySlug, LEVELS, toSearchParams, emptyFilters } from './filters.ts';
import type { EventSummary } from './events.ts';

export interface Wish {
	city: string;
	level: string; // слаг
}

/**
 * Свой город — выше, онлайн — тоже подходит (участвовать можно откуда угодно).
 * Уровень: у старта он есть в списке или уровни не указаны вовсе.
 */
export function suggest(events: EventSummary[], wish: Wish, day: string, skip: Set<string>, limit = 4): EventSummary[] {
	const city = wish.city.trim() ? citySlug(wish.city) : '';
	const level = LEVELS.find((l) => l.slug === wish.level)?.value;
	if (!city && !level) return [];
	const score = (e: EventSummary) => {
		if (city) {
			if (e.online) return 1;
			if (citySlug(e.city) !== city) return 0;
		}
		return 2;
	};
	return events
		.filter((e) => e.start >= day && !skip.has(e.id)) // уже идущие не предлагаем — записаться поздно
		.filter((e) => !level || !e.levels.length || e.levels.includes(level))
		.map((e) => ({ e, s: score(e) }))
		.filter((x) => x.s > 0)
		.sort((a, b) => b.s - a.s || a.e.start.localeCompare(b.e.start))
		.slice(0, limit)
		.map((x) => x.e);
}

/** Ссылка на ленту с теми же фильтрами — «Все подходящие». */
export function wishQuery(wish: Wish): string {
	const f = emptyFilters();
	if (wish.city.trim()) f.city = citySlug(wish.city);
	if (LEVELS.some((l) => l.slug === wish.level)) f.level = [wish.level];
	const q = toSearchParams(f).toString();
	return q ? `?${q}` : '';
}
