/**
 * Короткая подсказка внизу экрана: «Сохранено в избранное · Отменить».
 * Одна за раз; новая заменяет старую. Исчезает через 4 секунды.
 */
export interface SnackAction {
	label: string;
	run: () => void;
}

class Snackbar {
	current = $state<{ id: number; text: string; action?: SnackAction } | null>(null);
	#timer: ReturnType<typeof setTimeout> | undefined;
	#id = 0;

	show(text: string, action?: SnackAction, ms = 4000) {
		clearTimeout(this.#timer);
		this.current = { id: ++this.#id, text, action };
		this.#timer = setTimeout(() => this.hide(), ms);
	}

	hide() {
		clearTimeout(this.#timer);
		this.current = null;
	}
}

export const snackbar = new Snackbar();
