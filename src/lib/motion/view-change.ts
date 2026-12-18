/**
 * Плавная смена содержимого страницы (фильтры, вид, «Показать ещё»).
 * Тот же View Transitions API, что и для переходов между страницами:
 * у строк есть имена (ev-{id}), поэтому оставшиеся строки переезжают на новое место,
 * новые проявляются, лишние растворяются. Стили — в styles/motion.css (режим «change»).
 * Без API, при «уменьшить движение» или поверх открытой панели — изменение мгновенное.
 */
import { flushSync } from 'svelte';

export function animateChange(update: () => void) {
	const root = document.documentElement;
	if (
		!document.startViewTransition ||
		matchMedia('(prefers-reduced-motion: reduce)').matches ||
		document.querySelector('dialog[open]')
	) {
		update();
		return;
	}
	root.dataset.navDir = 'change';
	const transition = document.startViewTransition(() => flushSync(update));
	transition.finished.finally(() => {
		if (root.dataset.navDir === 'change') delete root.dataset.navDir;
	});
}

/** Имя для View Transitions: строка турнира везде одна и та же — в списке, афише, «За рубежом». */
export const eventVt = (id: string) => `ev-${id}`;
