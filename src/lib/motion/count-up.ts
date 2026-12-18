/**
 * Svelte-атрибут: число «набегает» от нуля до значения из текста элемента.
 * В HTML сразу лежит итоговое число — без JS и для поисковиков всё корректно.
 * Использование: <b {@attach countUp()}>42</b>
 */
import type { Attachment } from 'svelte/attachments';

export function countUp(duration = 900): Attachment<HTMLElement> {
	return (el) => {
		const target = Number(el.textContent);
		if (!Number.isFinite(target) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

		let frame = 0;
		const start = performance.now();
		const tick = (now: number) => {
			const t = Math.min((now - start) / duration, 1);
			const eased = 1 - Math.pow(1 - t, 3); // быстро в начале, мягко в конце
			el.textContent = String(Math.round(target * eased));
			if (t < 1) frame = requestAnimationFrame(tick);
		};
		frame = requestAnimationFrame(tick);
		return () => {
			cancelAnimationFrame(frame);
			el.textContent = String(target);
		};
	};
}
