/**
 * Демо-отчёт для организатора. ВСЕ ЦИФРЫ ИЛЛЮСТРАТИВНЫЕ: аналитики в прототипе нет.
 * Генерируются детерминированно из ID турнира — один и тот же турнир всегда даёт те же числа,
 * поэтому отчёт не «прыгает» при перезагрузке.
 */

/** Простой генератор псевдослучайных чисел с «зерном» (mulberry32). */
function rng(seed: number) {
	return () => {
		seed |= 0;
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);

export interface DemoDay {
	date: string; // ГГГГ-ММ-ДД
	views: number;
}
export interface DemoReport {
	days: DemoDay[]; // последние 30 дней
	views: number;
	saves: number;
	going: number;
	clicks: number; // переходы на регистрацию
	sources: { label: string; share: number }[]; // доли, в сумме 100
	peak: DemoDay; // самый посещаемый день
	spike: DemoDay; // день, когда турнир попал в «Скоро закрывается»
}

const SOURCES = ['Лента стартов', 'Календарь', 'Поиск и фильтры', '«Подходит вам»', 'Поделились ссылкой'];

export function demoReport(id: string, today: string): DemoReport {
	const r = rng(hash(id));
	const base = 30 + r() * 50; // просмотров в день в начале периода
	const growth = 1.02 + r() * 0.03; // ближе к старту интереса больше
	const spike = 18 + Math.floor(r() * 8); // день, когда турнир попал в «Скоро закрывается»
	const end = new Date(today + 'T12:00:00Z');
	const days: DemoDay[] = [];
	for (let i = 0; i < 30; i++) {
		const d = new Date(end);
		d.setUTCDate(d.getUTCDate() - (29 - i));
		const weekend = [0, 6].includes(d.getUTCDay()) ? 1.25 : 1;
		const bump = i >= spike && i < spike + 3 ? 1.9 - (i - spike) * 0.25 : 1;
		const views = Math.round(base * growth ** i * weekend * bump * (0.85 + r() * 0.3));
		days.push({ date: d.toISOString().slice(0, 10), views });
	}
	const views = days.reduce((s, d) => s + d.views, 0);
	const clicks = Math.round(views * (0.11 + r() * 0.06));
	const saves = Math.round(views * (0.06 + r() * 0.04));
	const going = Math.round(saves * (0.3 + r() * 0.2));

	const weights = [0.42, 0.18, 0.16, 0.14, 0.1].map((w) => w * (0.8 + r() * 0.4));
	const sum = weights.reduce((a, b) => a + b, 0);
	const shares = weights.map((w) => Math.round((w / sum) * 100));
	shares[0] += 100 - shares.reduce((a, b) => a + b, 0); // сумма ровно 100
	const sources = SOURCES.map((label, i) => ({ label, share: shares[i] })).sort((a, b) => b.share - a.share);

	const peak = days.reduce((a, b) => (b.views > a.views ? b : a));
	return { days, views, saves, going, clicks, sources, peak, spike: days[spike] };
}

/** 12 345 → «12 345» (неразрывный пробел). */
export const num = (n: number) => n.toLocaleString('ru-RU');
