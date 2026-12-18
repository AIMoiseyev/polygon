/**
 * Состояние ленты: фильтры и вид (список / афиша).
 * Фильтры живут в адресе страницы — подборкой можно поделиться ссылкой.
 * Вид запоминается в браузере.
 */
import { replaceState } from '$app/navigation';
import { animateChange } from './motion/view-change.ts';
import { emptyFilters, fromSearchParams, toSearchParams, type Filters } from './filters.ts';

export type View = 'list' | 'poster';
const VIEW_KEY = 'polygon:view';

export class FeedState {
	filters = $state<Filters>(emptyFilters());
	view = $state<View>('list');

	// Все изменения по нажатию — через animateChange: лента перестраивается плавно.
	// Поиск при наборе меняется мгновенно (bind:value) — анимация на каждую букву мешала бы печатать.

	toggle(key: 'sport' | 'level', slug: string) {
		const list = this.filters[key];
		animateChange(() => {
			this.filters[key] = list.includes(slug) ? list.filter((s) => s !== slug) : [...list, slug];
		});
	}

	/** Одиночный выбор: повторное нажатие снимает. */
	pick(key: 'format' | 'city', slug: string) {
		animateChange(() => {
			this.filters[key] = this.filters[key] === slug ? '' : slug;
		});
	}

	setCity(slug: string) {
		animateChange(() => {
			this.filters.city = slug;
		});
	}

	reset() {
		animateChange(() => {
			this.filters = emptyFilters();
		});
	}

	setView(view: View) {
		if (view === this.view) return;
		animateChange(() => {
			this.view = view;
		});
		try {
			localStorage.setItem(VIEW_KEY, view);
		} catch {
			/* приватный режим — просто не запоминаем */
		}
	}

	/** Прочитать адрес и сохранённый вид. Вызывать в onMount. */
	restore() {
		this.filters = fromSearchParams(new URLSearchParams(location.search));
		try {
			if (localStorage.getItem(VIEW_KEY) === 'poster') this.view = 'poster';
		} catch {
			/* нет доступа к хранилищу */
		}
	}

	/** Записать фильтры в адрес без перезагрузки и без новой записи в истории. */
	syncUrl() {
		const query = toSearchParams(this.filters).toString().replace(/%2C/g, ',');
		const url = location.pathname + (query ? `?${query}` : '');
		if (url !== location.pathname + location.search) replaceState(url, {});
	}
}
