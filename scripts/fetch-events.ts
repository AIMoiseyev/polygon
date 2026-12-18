/**
 * Загрузка турниров из публичной Google-таблицы «Полигона» → src/lib/data/events.json
 *
 * Запуск: npm run fetch
 * Таблицу владелец ведёт как раньше; сайт подхватывает изменения при каждой сборке
 * (GitHub Actions пересобирает сайт ежедневно).
 * Если таблица недоступна, остаётся прошлый снимок — сборка не ломается.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import type { PolygonEvent } from '../src/lib/events.ts';

const SOURCE =
	'https://docs.google.com/spreadsheets/d/e/2PACX-1vQTaWxY5CS4Qy09NeHkrXgBYRvDGADHAxi8s20EQuMDsv34u_D8TbSDJ0PhzD8BTwYUbiD7E96LdgeY/pub?gid=769382050&single=true&output=csv';
const OUT = new URL('../src/lib/data/events.json', import.meta.url);

/** Разбор CSV по RFC 4180: кавычки, переносы строк внутри ячеек. */
function parseCsv(text: string): string[][] {
	const rows: string[][] = [];
	let row: string[] = [];
	let cell = '';
	let quoted = false;
	for (let i = 0; i < text.length; i++) {
		const ch = text[i];
		if (quoted) {
			if (ch === '"' && text[i + 1] === '"') {
				cell += '"';
				i++;
			} else if (ch === '"') quoted = false;
			else cell += ch;
		} else if (ch === '"') quoted = true;
		else if (ch === ',') {
			row.push(cell);
			cell = '';
		} else if (ch === '\n' || ch === '\r') {
			if (ch === '\r' && text[i + 1] === '\n') i++;
			row.push(cell);
			rows.push(row);
			row = [];
			cell = '';
		} else cell += ch;
	}
	if (cell || row.length) rows.push([...row, cell]);
	return rows;
}

/** Уровни в таблице пишут по-разному — приводим к единому списку. */
const LEVELS: Record<string, string> = {
	новички: 'Новички',
	любители: 'Любители',
	'rx/профи': 'RX/Профи',
	'профи/rx': 'RX/Профи',
	элита: 'Элита',
	мастера: 'Мастера',
	'дети и подростки': 'Дети и подростки',
	интермедиа: 'Интермедиа'
};

const list = (value: string) =>
	value
		.split(',')
		.map((s) => s.trim())
		.filter(Boolean);

const unique = <T>(items: T[]) => [...new Set(items)];

/** Короткий взнос для списка: «от 3 500 ₽», «Бесплатно», «Бесплатно – 1 500 ₽», «120 USD». */
function shortFee(fee: string): string | null {
	if (!fee.trim()) return null;
	const free = /бесплатн/i.test(fee);
	// «3 500 ₽», «10500р», «500 руб.», «4000 рублей»
	const prices = [...fee.matchAll(/(\d[\d\s]*)\s*(?:₽|руб|р(?![а-яё]))/gi)]
		.map((m) => Number(m[1].replace(/\s/g, '')))
		.filter((n) => n > 0);
	if (prices.length) {
		const min = Math.min(...prices).toLocaleString('ru-RU');
		if (free) return `Бесплатно – ${Math.max(...prices).toLocaleString('ru-RU')} ₽`;
		return prices.length > 1 ? `от ${min} ₽` : `${min} ₽`;
	}
	if (free) return 'Бесплатно';
	const foreign = fee.match(/\d[\d\s]*\s*(USD|EUR|\$|€|AED|KZT|₸|сум|BYN)/i);
	return foreign ? foreign[0].trim() : null;
}

function toEvent(r: Record<string, string>): PolygonEvent {
	const coords = r['Координаты'].split(',').map(Number);
	return {
		id: r['ID'].trim(),
		name: r['Название'].trim(),
		start: r['Дата начала'],
		end: r['Дата окончания'] || r['Дата начала'],
		qualifierFrom: r['Онлайн-отбор с'] || null,
		qualifierTo: r['Онлайн-отбор до'] || null,
		city: r['Город'].trim(),
		country: r['Страна'].trim() || null,
		place: r['Место (подробно)'].trim() || null,
		coords: coords.length === 2 && coords.every(Number.isFinite) ? [coords[0], coords[1]] : null,
		online: r['Онлайн'] === 'да',
		sport: r['Вид спорта'].trim(),
		levels: unique(list(r['Уровни']).map((l) => LEVELS[l.toLowerCase()] ?? l)),
		formats: unique(list(r['Формат']).map((f) => (/команд/i.test(f) ? 'Команды' : 'Личный'))),
		fee: r['Взнос'].trim() || null,
		feeShort: shortFee(r['Взнос']),
		prizes: r['Призы'].trim() || null,
		regDeadline: r['Регистрация до'] || null,
		organizer: r['Организатор'].trim() || null,
		organizerUrl: r['Ссылка организатора'].trim() || null,
		registrationUrl: r['Ссылка на регистрацию'].trim() || null,
		resultsUrl: r['Ссылка на результаты'].trim() || null,
		appUrl: r['Приложение'].trim() || null,
		image: r['Картинка'].trim() || null,
		description: r['Описание'].trim()
	};
}

async function main() {
	let csv: string;
	try {
		const res = await fetch(SOURCE);
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		csv = await res.text();
	} catch (error) {
		const old = JSON.parse(readFileSync(OUT, 'utf8')) as PolygonEvent[];
		console.warn(`⚠ Таблица недоступна (${error}). Оставляю прошлый снимок: ${old.length} турниров.`);
		return;
	}

	const [header, ...rows] = parseCsv(csv);
	const records = rows
		.filter((row) => row.length === header.length)
		.map((row) => Object.fromEntries(header.map((key, i) => [key.trim(), row[i] ?? ''])));

	const events = records
		.filter((r) => r['Показывать'] !== 'нет' && r['Название'] && /^\d{4}-\d\d-\d\d$/.test(r['Дата начала']))
		.map(toEvent)
		.sort((a, b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name, 'ru'));

	writeFileSync(OUT, JSON.stringify(events, null, '\t') + '\n');
	const today = new Date().toISOString().slice(0, 10);
	const upcoming = events.filter((e) => e.end >= today).length;
	console.log(`✓ ${events.length} турниров (предстоящих: ${upcoming}) → src/lib/data/events.json`);
}

await main();
