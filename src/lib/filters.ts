/**
 * Фильтры ленты стартов: справочники, проверка турнира, счётчики, адрес страницы.
 * Чистые функции — без Svelte, легко проверить и поменять.
 */
import type { EventSummary } from './events.ts';

export interface Option {
	slug: string; // для адреса страницы
	label: string;
}

/** Виды спорта: подписи и как их узнать в таблице. Порядок = порядок чипов. */
export const SPORTS: (Option & { match: (sport: string) => boolean })[] = [
	{ slug: 'crossfit', label: 'Кроссфит', match: (s) => /кроссфит/i.test(s) },
	{ slug: 'functional', label: 'Многоборье', match: (s) => /многоборье/i.test(s) && !/гто/i.test(s) },
	{ slug: 'race', label: 'Фитнес-гонки', match: (s) => /гонк/i.test(s) },
	{ slug: 'gto', label: 'ГТО', match: (s) => /гто/i.test(s) },
	{ slug: 'weightlifting', label: 'Тяжёлая атлетика', match: (s) => /атлетик/i.test(s) }
];

export const FORMATS: (Option & { value: string })[] = [
	{ slug: 'solo', label: 'Личный', value: 'Личный' },
	{ slug: 'team', label: 'Команды', value: 'Команды' }
];

export const LEVELS: (Option & { value: string })[] = [
	{ slug: 'novice', label: 'Новички', value: 'Новички' },
	{ slug: 'amateur', label: 'Любители', value: 'Любители' },
	{ slug: 'rx', label: 'RX/Профи', value: 'RX/Профи' },
	{ slug: 'elite', label: 'Элита', value: 'Элита' },
	{ slug: 'masters', label: 'Мастера', value: 'Мастера' },
	{ slug: 'kids', label: 'Дети', value: 'Дети и подростки' }
];

export interface Filters {
	q: string;
	sport: string[]; // несколько видов — «или»
	level: string[]; // несколько уровней — «или»
	format: string; // '' | 'solo' | 'team'
	city: string; // '' | слаг города
}

export const emptyFilters = (): Filters => ({ q: '', sport: [], level: [], format: '', city: '' });

export const activeCount = (f: Filters) =>
	(f.q.trim() ? 1 : 0) + f.sport.length + f.level.length + (f.format ? 1 : 0) + (f.city ? 1 : 0);

/* ── Города ── */

const TRANSLIT: Record<string, string> = {
	а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
	н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch',
	ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya'
};

/** «Санкт-Петербург» → «sankt-peterburg» — короткие понятные адреса. */
export const citySlug = (city: string) =>
	city
		.toLowerCase()
		.replace(/,.*$/, '') // «Анталья, Турция» → «анталья»
		.split('')
		.map((ch) => TRANSLIT[ch] ?? ch)
		.join('')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');

const cityOf = (e: EventSummary) => (e.online ? 'Онлайн' : e.city);

/** Города для выбора: сначала где больше стартов. */
export function cityOptions(events: EventSummary[]): (Option & { count: number })[] {
	const map = new Map<string, Option & { count: number }>();
	for (const e of events) {
		const label = cityOf(e);
		const slug = citySlug(label);
		const item = map.get(slug) ?? { slug, label, count: 0 };
		item.count++;
		map.set(slug, item);
	}
	return [...map.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'ru'));
}

/* ── Проверка турнира ── */

const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е');

type Key = keyof Filters;

/** Подходит ли турнир. skip — какую группу не учитывать (для счётчиков у вариантов). */
export function matches(e: EventSummary, f: Filters, skip?: Key): boolean {
	if (skip !== 'q' && f.q.trim()) {
		const hay = norm([e.name, e.city, e.organizer ?? '', e.sport, e.country ?? ''].join(' '));
		if (!norm(f.q.trim()).split(/\s+/).every((word) => hay.includes(word))) return false;
	}
	if (skip !== 'sport' && f.sport.length) {
		if (!SPORTS.some((s) => f.sport.includes(s.slug) && s.match(e.sport))) return false;
	}
	if (skip !== 'level' && f.level.length) {
		const wanted = LEVELS.filter((l) => f.level.includes(l.slug)).map((l) => l.value);
		if (!e.levels.some((l) => wanted.includes(l))) return false;
	}
	if (skip !== 'format' && f.format) {
		const value = FORMATS.find((x) => x.slug === f.format)?.value;
		if (value && !e.formats.includes(value)) return false;
	}
	if (skip !== 'city' && f.city && citySlug(cityOf(e)) !== f.city) return false;
	return true;
}

export const applyFilters = (events: EventSummary[], f: Filters) => events.filter((e) => matches(e, f));

/**
 * Сколько стартов будет, если выбрать вариант (с учётом остальных фильтров).
 * Варианты с нулём показываем неактивными — не надо гадать, что найдётся.
 */
export function facetCount(events: EventSummary[], f: Filters, key: 'sport' | 'level' | 'format' | 'city', slug: string) {
	const probe: Filters = { ...f, [key]: key === 'sport' || key === 'level' ? [slug] : slug };
	return events.filter((e) => matches(e, probe)).length;
}

/* ── Адрес страницы: подборкой можно поделиться ссылкой ── */

export function toSearchParams(f: Filters): URLSearchParams {
	const p = new URLSearchParams();
	if (f.q.trim()) p.set('q', f.q.trim());
	if (f.sport.length) p.set('sport', f.sport.join(','));
	if (f.level.length) p.set('level', f.level.join(','));
	if (f.format) p.set('format', f.format);
	if (f.city) p.set('city', f.city);
	return p;
}

export function fromSearchParams(p: URLSearchParams): Filters {
	const list = (key: string, allowed: Option[]) =>
		(p.get(key) ?? '').split(',').filter((s) => allowed.some((o) => o.slug === s));
	return {
		q: p.get('q') ?? '',
		sport: list('sport', SPORTS),
		level: list('level', LEVELS),
		format: FORMATS.some((o) => o.slug === p.get('format')) ? p.get('format')! : '',
		city: (p.get('city') ?? '').replace(/[^a-z0-9-]/g, '')
	};
}
