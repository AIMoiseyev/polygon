/**
 * Месячная сетка для вида «Календарь». Чистые функции — без Svelte.
 * Месяц — ключ «ГГГГ-ММ», день — «ГГГГ-ММ-ДД». Неделя начинается с понедельника.
 */
import type { EventSummary } from './events.ts';

const pad = (n: number) => String(n).padStart(2, '0');

export const monthOf = (iso: string) => iso.slice(0, 7);

export function addMonths(key: string, n: number): string {
	const [y, m] = key.split('-').map(Number);
	const total = y * 12 + (m - 1) + n;
	return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}`;
}

const daysIn = (key: string) => {
	const [y, m] = key.split('-').map(Number);
	return new Date(Date.UTC(y, m, 0)).getUTCDate();
};

/** Недели месяца: null — пустые клетки до 1-го числа и после последнего. */
export function monthWeeks(key: string): (string | null)[][] {
	const first = new Date(key + '-01T12:00:00Z').getUTCDay(); // 0 — воскресенье
	const lead = (first + 6) % 7;
	const cells: (string | null)[] = Array(lead).fill(null);
	for (let d = 1; d <= daysIn(key); d++) cells.push(`${key}-${pad(d)}`);
	while (cells.length % 7) cells.push(null);
	const weeks = [];
	for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
	return weeks;
}

/** Старты, которые идут в этом месяце (в том числе начавшиеся раньше). */
export const inMonth = <T extends { start: string; end: string }>(events: T[], key: string) =>
	events.filter((e) => monthOf(e.start) <= key && monthOf(e.end) >= key);

/** День → старты, которые в этот день идут. Многодневные — в каждом своём дне. */
export function byDay<T extends { start: string; end: string }>(events: T[], key: string): Map<string, T[]> {
	const map = new Map<string, T[]>();
	const from = `${key}-01`, to = `${key}-${pad(daysIn(key))}`;
	for (const e of inMonth(events, key)) {
		for (let d = e.start < from ? from : e.start; d <= e.end && d <= to; d = nextDay(d)) {
			map.set(d, [...(map.get(d) ?? []), e]);
		}
	}
	return map;
}

function nextDay(iso: string): string {
	const d = new Date(iso + 'T12:00:00Z');
	d.setUTCDate(d.getUTCDate() + 1);
	return d.toISOString().slice(0, 10);
}

/** Месяцы, где есть старты (для быстрого перехода), по порядку. */
export function monthsWithEvents(events: Pick<EventSummary, 'start' | 'end'>[], from: string): string[] {
	const set = new Set<string>();
	for (const e of events) for (let k = monthOf(e.start); k <= monthOf(e.end); k = addMonths(k, 1)) if (k >= from) set.add(k);
	return [...set].sort();
}

const weekdaysFull = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
const monthsGen = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const monthsShort = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];

/** «Суббота, 23 января». */
export function dayTitle(iso: string): string {
	const d = new Date(iso + 'T12:00:00Z');
	const w = weekdaysFull[d.getUTCDay()];
	return `${w[0].toUpperCase()}${w.slice(1)}, ${d.getUTCDate()} ${monthsGen[d.getUTCMonth()]}`;
}

/** «23 января» — для подписи клетки. */
export const dayLabel = (iso: string) => `${Number(iso.slice(8))} ${monthsGen[Number(iso.slice(5, 7)) - 1]}`;

/** «янв» для чипа месяца; год — только если не текущий. */
export function monthChip(key: string, currentYear: string): string {
	const m = monthsShort[Number(key.slice(5)) - 1];
	return key.startsWith(currentYear) ? m : `${m} ${key.slice(2, 4)}`;
}

export const WEEKDAYS = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];

const monthsIn = ['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне', 'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'];
/** «в январе» — для строки «12 стартов в январе». */
export const monthIn = (key: string) => `в ${monthsIn[Number(key.slice(5)) - 1]}`;

/** «января» — для «Все старты января». */
export const monthGen = (key: string) => monthsGen[Number(key.slice(5)) - 1];
