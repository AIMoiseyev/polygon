/**
 * Плавные переходы между страницами (View Transitions API).
 * Браузер сам делает «снимки» старой и новой страницы и анимирует их.
 * Где API нет (старые браузеры) или включено «уменьшить движение» — обычный мгновенный переход.
 * Внешний вид анимации — в styles/motion.css.
 *
 * Список → карточка: миниатюра, по которой нажали, «вырастает» в афишу карточки.
 * Карточка → список (назад): афиша сжимается обратно в свою строку.
 * Для этого обоим элементам на время перехода даётся одно имя — poster.
 */
import { onNavigate } from '$app/navigation';
import { navIndex } from '#lib/config/site.ts';

const CARD = '/t/[id]';
const POSTER = 'poster';

/** Элемент виден на экране (не под шапкой и не за краем) — только его есть смысл анимировать. */
function onScreen(el: Element): boolean {
	const r = el.getBoundingClientRect();
	return r.bottom > 80 && r.top < innerHeight - 40 && r.width > 0;
}

function nameIt(el: Element | null | undefined, named: HTMLElement[]) {
	if (el instanceof HTMLElement && onScreen(el)) {
		el.style.viewTransitionName = POSTER;
		named.push(el);
		return true;
	}
	return false;
}

export function setupPageTransitions() {
	// Запоминаем, по какой ссылке нажали: у одного турнира может быть две миниатюры (лента дедлайнов и список)
	let clicked: Element | null = null;
	if (typeof document !== 'undefined') {
		document.addEventListener('click', (e) => (clicked = (e.target as Element).closest?.('a') ?? null), true);
	}

	onNavigate((navigation) => {
		if (!document.startViewTransition) return;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		// Смена только параметров (например, фильтров) — без анимации всей страницы
		if (navigation.from?.url.pathname === navigation.to?.url.pathname) return;

		const fromRoute = navigation.from?.route.id;
		const toRoute = navigation.to?.route.id;
		const toCard = toRoute === CARD;
		const fromCard = fromRoute === CARD;

		const from = navIndex(fromRoute);
		const to = navIndex(toRoute);
		document.documentElement.dataset.navDir = toCard
			? 'deeper'
			: fromCard && from === to
				? 'shallower'
				: from === -1 || to === -1 || from === to
					? 'deeper'
					: to > from
						? 'forward'
						: 'back';

		const named: HTMLElement[] = [];
		// Старое состояние: миниатюра, по которой нажали, или афиша карточки, с которой уходим
		const morph = toCard
			? nameIt(clicked?.querySelector('[data-thumb]'), named)
			: fromCard && toRoute === '/'
				? nameIt(document.querySelector('[data-poster]'), named)
				: false;
		clicked = null;

		return new Promise((resolve) => {
			const transition = document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
				if (!morph) return;
				// Новое состояние: афиша карточки или миниатюра этого турнира в списке
				if (toCard) {
					nameIt(document.querySelector('[data-poster]'), named);
				} else {
					const id = navigation.from?.params?.id;
					const thumbs = id ? [...document.querySelectorAll(`[data-thumb="${CSS.escape(id)}"]`)] : [];
					thumbs.some((el) => nameIt(el, named));
				}
			});
			transition.finished.finally(() => named.forEach((el) => (el.style.viewTransitionName = '')));
		});
	});
}
