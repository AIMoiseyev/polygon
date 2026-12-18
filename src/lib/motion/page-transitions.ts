/**
 * Плавные переходы между страницами (View Transitions API).
 * Браузер сам делает «снимки» старой и новой страницы и анимирует их.
 * Где API нет (старые браузеры) или включено «уменьшить движение» — обычный мгновенный переход.
 * Внешний вид анимации — в styles/motion.css.
 */
import { onNavigate } from '$app/navigation';
import { nav } from '#lib/config/site.ts';

/** Порядок разделов: чтобы понять, листаем вправо или влево. */
function sectionIndex(routeId: string | null | undefined): number {
	if (!routeId) return -1;
	return nav.findLastIndex((item) =>
		item.href === '/' ? routeId === '/' : routeId.startsWith(item.href)
	);
}

export function setupPageTransitions() {
	onNavigate((navigation) => {
		if (!document.startViewTransition) return;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		// Смена только параметров (например, фильтров) — без анимации всей страницы
		if (navigation.from?.url.pathname === navigation.to?.url.pathname) return;

		const from = sectionIndex(navigation.from?.route.id);
		const to = sectionIndex(navigation.to?.route.id);
		document.documentElement.dataset.navDir =
			from === -1 || to === -1 || from === to ? 'deeper' : to > from ? 'forward' : 'back';

		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
		});
	});
}
