/**
 * Турниры: тип данных и чистые функции (фильтры, даты, статусы).
 * Данные генерирует scripts/fetch-events.ts из таблицы «Полигона».
 */

export interface PolygonEvent {
	id: string; // совпадает с адресом turniry.thepolygon.ru/t/{id}/
	name: string;
	start: string; // ГГГГ-ММ-ДД
	end: string;
	qualifierFrom: string | null; // онлайн-отбор
	qualifierTo: string | null;
	city: string;
	country: string | null;
	place: string | null;
	coords: [number, number] | null;
	online: boolean;
	sport: string;
	levels: string[];
	formats: string[]; // 'Личный' | 'Команды'
	fee: string | null; // полный текст из таблицы
	feeShort: string | null; // «от 3 500 ₽»
	prizes: string | null;
	regDeadline: string | null;
	organizer: string | null;
	organizerUrl: string | null;
	registrationUrl: string | null;
	resultsUrl: string | null;
	appUrl: string | null;
	image: string | null;
	/** Своя копия афиши (шаг 6): есть, если scripts/fetch-images.ts её скачал. */
	img?: LocalImage | null;
	description: string;
}

/** Своя афиша: v — версия файла (хэш адреса оригинала), color — основной цвет для фона до загрузки. */
export interface LocalImage {
	v: string;
	color: string;
}

/** Размеры своих афиш (px, квадрат): s — строка списка, m — «Афиша», l — карточка турнира. */
export const IMAGE_SIZES = { s: 160, m: 480, l: 640 } as const;
export type ImageSize = keyof typeof IMAGE_SIZES;

/** Облегчённая версия для списков: без длинных текстов. */
export type EventSummary = Omit<PolygonEvent, 'description' | 'fee' | 'prizes'>;

export const toSummary = ({ description, fee, prizes, ...rest }: PolygonEvent): EventSummary => rest;

/** Сегодняшняя дата в формате ГГГГ-ММ-ДД (по Москве — так живёт аудитория календаря). */
export const today = () =>
	new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow' }).format(new Date());

export const isUpcoming = (e: { end: string }, day = today()) => e.end >= day;

const months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const monthsNominative = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];

const parts = (iso: string) => iso.split('-').map(Number) as [number, number, number];

/** «19 декабря», «6–7 февраля», «30 января – 1 февраля». */
export function formatDates(start: string, end: string): string {
	const [, m1, d1] = parts(start);
	const [, m2, d2] = parts(end);
	if (start === end) return `${d1} ${months[m1 - 1]}`;
	if (m1 === m2) return `${d1}–${d2} ${months[m1 - 1]}`;
	return `${d1} ${months[m1 - 1]} – ${d2} ${months[m2 - 1]}`;
}

/** Ключ месяца «2027-02» и подпись «Февраль 2027». */
export const monthKey = (iso: string) => iso.slice(0, 7);
export function monthLabel(key: string): string {
	const [year, month] = parts(key + '-01');
	return `${monthsNominative[month - 1]} ${year}`;
}

/** Группировка по месяцу начала, порядок сохраняется. */
export function groupByMonth<T extends { start: string }>(events: T[]) {
	const groups = new Map<string, T[]>();
	for (const e of events) {
		const key = monthKey(e.start);
		groups.set(key, [...(groups.get(key) ?? []), e]);
	}
	return [...groups].map(([key, items]) => ({ key, label: monthLabel(key), items }));
}

/** Сколько дней осталось до даты (0 — сегодня). */
export function daysUntil(iso: string, day = today()): number {
	return Math.round((Date.parse(iso) - Date.parse(day)) / 86_400_000);
}

export type RegStatus = 'open' | 'closing' | 'closed' | 'unknown';

/** Статус регистрации по дедлайну из таблицы. «closing» — осталось 14 дней или меньше. */
export function regStatus(e: Pick<PolygonEvent, 'regDeadline' | 'start'>, day = today()): RegStatus {
	if (!e.regDeadline) return e.start < day ? 'closed' : 'unknown';
	const left = daysUntil(e.regDeadline, day);
	if (left < 0) return 'closed';
	return left <= 14 ? 'closing' : 'open';
}

/** Цвет метки вида спорта — токены из tokens.css. */
export function sportColor(sport: string): string {
	if (/кроссфит/i.test(sport)) return 'var(--sport-crossfit)';
	if (/многоборье гто|гто/i.test(sport)) return 'var(--sport-gto)';
	if (/многоборье/i.test(sport)) return 'var(--sport-functional)';
	if (/гонк/i.test(sport)) return 'var(--sport-race)';
	if (/атлетик/i.test(sport)) return 'var(--sport-weightlifting)';
	return 'var(--muted)';
}

/* ───────────── Шаг 2: раскладка ленты стартов ───────────── */

/** Зарубежный турнир: страна указана и это не Россия. */
export const isAbroad = (e: Pick<PolygonEvent, 'country'>) => !!e.country && e.country !== 'Россия';

/**
 * Миниатюра вместо оригинала: CDN Tilda и Google умеют уменьшать картинки сами.
 * Пример: логотип 789 КБ → 11 КБ. Размер — в физических пикселях (×2 для ретины).
 */
export function thumbUrl(url: string | null, px = 112): string | null {
	if (!url) return null;
	const tilda = url.match(/^https:\/\/static\.tildacdn\.com\/(til[a-z0-9-]+)\/(.+)$/);
	if (tilda) return `https://thb.tildacdn.com/${tilda[1]}/-/resize/${px}x/${tilda[2]}`;
	if (/^https:\/\/lh3\.googleusercontent\.com\/d\/[^=]+$/.test(url)) return `${url}=w${px}-h${px}-c`;
	return url;
}

const weekdays = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const dayOfWeek = (iso: string) => new Date(iso + 'T12:00:00Z').getUTCDay();
export const weekdayShort = (iso: string) => weekdays[dayOfWeek(iso)];
export const dayOfMonth = (iso: string) => parts(iso)[2];

function addDays(iso: string, n: number): string {
	const d = new Date(iso + 'T12:00:00Z');
	d.setUTCDate(d.getUTCDate() + n);
	return d.toISOString().slice(0, 10);
}
/** Понедельник недели, в которую попадает дата. */
const mondayOf = (iso: string) => addDays(iso, -((dayOfWeek(iso) + 6) % 7));

/** Короткая дата дедлайна: «23 дек». */
export function shortDate(iso: string): string {
	const [, m, d] = parts(iso);
	return `${d} ${months[m - 1].slice(0, 3)}`;
}

export interface TimelineGroup<T> {
	id: string; // якорь для прокрутки
	kind: 'ongoing' | 'weekend' | 'month';
	title: string; // «Эти выходные», «Январь»
	sub: string; // «19–20 декабря», «2027»
	months: string[]; // какие месяцы ГГГГ-ММ содержит группа — для ленты сезона
	items: T[];
}

/**
 * Атлет выбирает старт «на эти выходные» или «в каком месяце» — так и группируем.
 * Ближайшие ~3 недели — по выходным, дальше — по месяцам. Уже начавшиеся — отдельно.
 */
export function buildTimeline<T extends { start: string; end: string }>(events: T[], day = today()) {
	const horizon = addDays(mondayOf(addDays(day, 14)), 6); // воскресенье недели «через 2 недели»
	const thisMonday = mondayOf(day);
	const groups: TimelineGroup<T>[] = [];
	const push = (id: string, make: () => Omit<TimelineGroup<T>, 'items' | 'months'>, e: T) => {
		let g = groups.find((x) => x.id === id);
		if (!g) groups.push((g = { ...make(), months: [], items: [] }));
		g.items.push(e);
		if (!g.months.includes(monthKey(e.start))) g.months.push(monthKey(e.start));
	};

	for (const e of [...events].sort((a, b) => a.start.localeCompare(b.start))) {
		if (e.start < day) {
			push('ongoing', () => ({ id: 'ongoing', kind: 'ongoing', title: 'Уже идут', sub: 'онлайн-отборы и многодневные' }), e);
		} else if (e.start <= horizon) {
			const monday = mondayOf(e.start);
			const weeksAhead = Math.round((Date.parse(monday) - Date.parse(thisMonday)) / (7 * 86_400_000));
			push(`w-${monday}`, () => ({
				id: `w-${monday}`,
				kind: 'weekend',
				title: weeksAhead === 0 ? 'Эти выходные' : weeksAhead === 1 ? 'Следующие выходные' : 'Выходные',
				sub: formatDates(addDays(monday, 5), addDays(monday, 6))
			}), e);
		} else {
			const key = monthKey(e.start);
			const [year, m] = parts(key + '-01');
			push(`m-${key}`, () => ({ id: `m-${key}`, kind: 'month', title: monthsNominative[m - 1], sub: String(year) }), e);
		}
	}
	return groups;
}

/** Сколько стартов в каждом месяце — для ленты сезона. */
export function monthCounts(events: { start: string }[]) {
	const counts = new Map<string, number>();
	for (const e of events) counts.set(monthKey(e.start), (counts.get(monthKey(e.start)) ?? 0) + 1);
	return [...counts]
		.sort(([a], [b]) => a.localeCompare(b))
		.map(([key, count]) => ({ key, count, label: monthsNominative[parts(key + '-01')[1] - 1].slice(0, 3) }));
}

/** Склонение: plural(5, ['старт', 'старта', 'стартов']). */
export function plural(n: number, forms: [string, string, string]): string {
	const m10 = n % 10, m100 = n % 100;
	if (m10 === 1 && m100 !== 11) return forms[0];
	if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return forms[1];
	return forms[2];
}
