/**
 * Карточка турнира: чистые функции без Svelte.
 * Главная кнопка, описание по абзацам, файл календаря (.ics), разметка для поисковиков, похожие старты.
 */
import { daysUntil, formatDates, isAbroad, plural, regStatus, shortDate, type EventSummary, type PolygonEvent } from './events.ts';

/* ── Даты и статус ── */

/** «20 апреля 2025», «6–7 февраля 2027». */
export const datesWithYear = (e: Pick<PolygonEvent, 'start' | 'end'>) =>
	`${formatDates(e.start, e.end)} ${e.end.slice(0, 4)}`;

/** Короткий статус старта: «Через 12 дней», «Завтра», «Идёт сейчас», «Прошёл». */
export function startStatus(e: Pick<PolygonEvent, 'start' | 'end'>, day: string): { text: string; tone: 'soon' | 'live' | 'past' | 'later' } {
	if (e.end < day) return { text: 'Турнир прошёл', tone: 'past' };
	if (e.start <= day) return { text: 'Идёт сейчас', tone: 'live' };
	const n = daysUntil(e.start, day);
	if (n === 1) return { text: 'Завтра', tone: 'soon' };
	return { text: `Через ${n} ${plural(n, ['день', 'дня', 'дней'])}`, tone: n <= 14 ? 'soon' : 'later' };
}

/* ── Главная кнопка ── */

export interface Cta {
	label: string;
	href: string | null; // null — кнопка неактивна
	note: string | null; // подпись под кнопкой: срок записи или причина
}

/** Что главное сделать на карточке: записаться, посмотреть результаты или перейти к организатору. */
export function ctaFor(e: PolygonEvent, day: string): Cta | null {
	const regUrl = e.registrationUrl ?? e.appUrl;
	if (e.end < day) {
		return e.resultsUrl ? { label: 'Результаты', href: e.resultsUrl, note: null } : null;
	}
	const status = regStatus(e, day);
	if (status === 'closed' && e.regDeadline) {
		return { label: 'Запись закрыта', href: null, note: `Приём заявок завершён ${shortDate(e.regDeadline)}` };
	}
	const note = e.regDeadline ? deadlineNote(e.regDeadline, day) : null;
	if (regUrl) return { label: 'Регистрация', href: regUrl, note };
	if (e.organizerUrl) return { label: 'Регистрация у организатора', href: e.organizerUrl, note };
	return null;
}

/** «Запись до 13 янв — осталось 26 дней», «Сегодня последний день записи». */
export function deadlineNote(deadline: string, day: string): string {
	const left = daysUntil(deadline, day);
	if (left === 0) return 'Сегодня последний день записи';
	return `Запись до ${shortDate(deadline)}, ${plural(left, ['остался', 'осталось', 'осталось'])} ${left} ${plural(left, ['день', 'дня', 'дней'])}`;
}

/* ── Описание: абзацы, списки, ссылки ── */

export type Inline = { text: string; href?: string };
export type Block = { type: 'p'; lines: Inline[][] } | { type: 'ul'; items: Inline[][] };

const URL_RE = /(https?:\/\/[^\s<>«»"]+[^\s<>«»".,;:!?)])/g;

/** Текст → куски: обычный текст и ссылки. Без HTML — безопасно. */
export function linkify(text: string): Inline[] {
	const out: Inline[] = [];
	let last = 0;
	for (const m of text.matchAll(URL_RE)) {
		if (m.index > last) out.push({ text: text.slice(last, m.index) });
		const href = m[0];
		out.push({ text: href.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), href });
		last = m.index + href.length;
	}
	if (last < text.length) out.push({ text: text.slice(last) });
	return out;
}

/** Описание из таблицы (простой текст) → абзацы и списки «- пункт». */
export function descriptionBlocks(text: string | null): Block[] {
	if (!text) return [];
	return text
		.trim()
		.split(/\n\s*\n/)
		.map((chunk): Block => {
			const lines = chunk.split('\n').map((l) => l.trim()).filter(Boolean);
			const isList = lines.length > 0 && lines.every((l) => /^[-–—•]\s/.test(l));
			return isList
				? { type: 'ul', items: lines.map((l) => linkify(l.replace(/^[-–—•]\s+/, ''))) }
				: { type: 'p', lines: lines.map(linkify) };
		});
}

/** Первые ~160 знаков описания — для превью и поисковиков. */
export function excerpt(text: string | null, max = 160): string {
	const flat = (text ?? '').replace(/\s+/g, ' ').trim();
	return flat.length > max ? flat.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : flat;
}

/* ── Место ── */

/** «Город, Страна» без повторов: в таблице страна иногда уже записана в поле города. */
export const cityLine = (e: Pick<PolygonEvent, 'online' | 'city' | 'country'>) =>
	e.online ? 'Онлайн' : isAbroad(e) && !e.city.includes(e.country!) ? `${e.city}, ${e.country}` : e.city;

export const placeLine = (e: PolygonEvent) =>
	e.online ? 'Онлайн' : [e.place, e.place?.includes(e.city) ? null : cityLine(e)].filter(Boolean).join(', ');

/** Ссылка на карту: по координатам, иначе по адресу. Онлайн — без карты. */
export function mapUrl(e: PolygonEvent): string | null {
	if (e.online) return null;
	if (e.coords) return `https://yandex.ru/maps/?pt=${e.coords[1]},${e.coords[0]}&z=14&l=map`;
	if (e.place) return `https://yandex.ru/maps/?text=${encodeURIComponent(`${e.place}, ${e.city}`)}`;
	return null;
}

/* ── Файл календаря (.ics): Google, Apple, Outlook ── */

const icsDate = (iso: string) => iso.replaceAll('-', '');
const nextDay = (iso: string) => {
	const d = new Date(iso + 'T12:00:00Z');
	d.setUTCDate(d.getUTCDate() + 1);
	return d.toISOString().slice(0, 10);
};
const icsText = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, (c) => `\\${c}`);
/** Строки .ics не длиннее 75 байт — переносим по стандарту. */
const fold = (line: string) => {
	const out: string[] = [];
	let rest = line;
	while (new TextEncoder().encode(rest).length > 74) {
		let cut = 60;
		while (new TextEncoder().encode(rest.slice(0, cut)).length > 74) cut -= 5;
		out.push(rest.slice(0, cut));
		rest = ' ' + rest.slice(cut);
	}
	return [...out, rest].join('\r\n');
};

export function toIcs(e: PolygonEvent, url: string): string {
	const lines = [
		'BEGIN:VCALENDAR',
		'VERSION:2.0',
		'PRODID:-//Polygon demo//RU',
		'CALSCALE:GREGORIAN',
		'BEGIN:VEVENT',
		`UID:polygon-${e.id}`,
		`DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
		`DTSTART;VALUE=DATE:${icsDate(e.start)}`,
		`DTEND;VALUE=DATE:${icsDate(nextDay(e.end))}`, // у событий на весь день конец — следующий день
		`SUMMARY:${icsText(e.name)}`,
		`LOCATION:${icsText(placeLine(e))}`,
		`URL:${url}`,
		`DESCRIPTION:${icsText(`${excerpt(e.description, 300)}\n\n${url}`)}`,
		'END:VEVENT',
		'END:VCALENDAR'
	];
	return lines.map(fold).join('\r\n') + '\r\n';
}

/* ── Разметка для поисковиков (schema.org Event) ── */

export function jsonLd(e: PolygonEvent, url: string): string {
	const data = {
		'@context': 'https://schema.org',
		'@type': 'SportsEvent',
		name: e.name,
		startDate: e.start,
		endDate: e.end,
		url,
		image: e.image ? [e.image] : undefined,
		description: excerpt(e.description, 300) || undefined,
		sport: e.sport,
		eventStatus: 'https://schema.org/EventScheduled',
		eventAttendanceMode: e.online
			? 'https://schema.org/OnlineEventAttendanceMode'
			: 'https://schema.org/OfflineEventAttendanceMode',
		location: e.online
			? { '@type': 'VirtualLocation', url: e.registrationUrl ?? e.organizerUrl ?? url }
			: {
					'@type': 'Place',
					name: e.place ?? e.city,
					address: { '@type': 'PostalAddress', addressLocality: e.city, addressCountry: e.country ?? 'Россия' },
					geo: e.coords ? { '@type': 'GeoCoordinates', latitude: e.coords[0], longitude: e.coords[1] } : undefined
				},
		organizer: e.organizer ? { '@type': 'Organization', name: e.organizer, url: e.organizerUrl ?? undefined } : undefined,
		offers: e.registrationUrl ? { '@type': 'Offer', url: e.registrationUrl, availability: 'https://schema.org/InStock' } : undefined
	};
	// «<» экранируем, чтобы текст не мог закрыть тег <script>
	return JSON.stringify(data).replace(/</g, '\\u003c');
}

/* ── Похожие старты ── */

/** Тот же город и вид спорта — выше; дальше — ближайшие по дате. */
export function similarEvents(e: PolygonEvent, upcoming: EventSummary[], limit = 4): EventSummary[] {
	return upcoming
		.filter((x) => x.id !== e.id)
		.map((x) => ({ x, score: (x.city === e.city && !e.online ? 2 : 0) + (x.sport === e.sport ? 1 : 0) }))
		.filter(({ score }) => score > 0)
		.sort((a, b) => b.score - a.score || a.x.start.localeCompare(b.x.start))
		.slice(0, limit)
		.map(({ x }) => x);
}
