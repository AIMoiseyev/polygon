/**
 * Тексты, ссылки и настройки сайта. Меняйте здесь, а не в компонентах.
 */
export const site = {
	name: 'Полигон',
	tagline: 'Встретимся на соревнованиях!',
	title: 'Полигон — календарь соревнований по кроссфиту, функциональному многоборью и ГТО',
	description:
		'Календарь соревнований по кроссфиту, функциональному многоборью, фитнес-гонкам и ГТО в России и за рубежом.',
	demoNote: 'Демо-концепция новой версии «Полигона»',
	links: {
		original: 'https://thepolygon.ru/',
		catalog: 'https://turniry.thepolygon.ru/',
		organizers: 'https://thepolygon.ru/organizers'
	}
} as const;

/** Пункты навигации: порядок и состав меняются здесь. */
export const nav = [
	{ href: '/', label: 'Старты', icon: 'list' },
	{ href: '/calendar', label: 'Календарь', icon: 'calendar' },
	{ href: '/favorites', label: 'Избранное', icon: 'bookmark' },
	{ href: '/me', label: 'Кабинет', icon: 'user' }
] as const;

/**
 * Какой пункт меню активен на странице. Карточка турнира (/t/…) — часть раздела «Старты».
 * -1 — страница вне меню.
 */
export function navIndex(routeId: string | null | undefined): number {
	if (!routeId) return -1;
	return nav.findLastIndex((item) =>
		item.href === '/' ? routeId === '/' || routeId.startsWith('/t/') : routeId.startsWith(item.href)
	);
}
