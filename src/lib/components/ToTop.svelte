<script lang="ts">
	/**
	 * Кнопка «Наверх». Появляется после ~1,5 экрана прокрутки.
	 * Красная заливка поднимается снизу по мере прокрутки — видно, сколько пройдено.
	 * Обновляется в rAF, анимируется только transform — прокрутка не тормозит.
	 */
	import { onMount } from 'svelte';
	import Icon from './Icon.svelte';

	let visible = $state(false);
	let progress = $state(0);

	onMount(() => {
		let frame = 0;
		const update = () => {
			frame = 0;
			const max = document.documentElement.scrollHeight - innerHeight;
			progress = max > 0 ? Math.min(1, scrollY / max) : 0;
			visible = scrollY > innerHeight * 1.5;
		};
		const onScroll = () => {
			if (!frame) frame = requestAnimationFrame(update);
		};
		update();
		addEventListener('scroll', onScroll, { passive: true });
		addEventListener('resize', onScroll);
		return () => {
			removeEventListener('scroll', onScroll);
			removeEventListener('resize', onScroll);
			cancelAnimationFrame(frame);
		};
	});

	function toTop() {
		const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
		// Клавиатура и экранный диктор тоже «возвращаются» в начало страницы
		document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true });
	}
</script>

<button
	type="button"
	class="to-top press"
	class:visible
	aria-label="Наверх"
	tabindex={visible ? 0 : -1}
	aria-hidden={!visible}
	style:--p={progress}
	onclick={toTop}
>
	<span class="fill" aria-hidden="true"></span>
	<Icon name="up" size={22} />
</button>

<style>
	.to-top {
		position: fixed;
		right: var(--gutter);
		bottom: calc(var(--tabbar-h) + env(safe-area-inset-bottom) + var(--sp-3));
		z-index: 40;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		overflow: hidden;
		border: 0;
		background: var(--ink);
		color: var(--paper);
		cursor: pointer;
		box-shadow: 0 6px 16px rgb(0 0 0 / 0.18);
		opacity: 0;
		transform: translateY(16px) scale(0.9);
		pointer-events: none;
		transition:
			opacity var(--dur-base) var(--ease-out),
			transform var(--dur-base) var(--ease-out);
	}
	.to-top.visible {
		opacity: 1;
		transform: none;
		pointer-events: auto;
	}
	.to-top.visible:active {
		transform: scale(0.92);
	}
	/* Заливка: растёт снизу вверх вместе с прокруткой */
	.fill {
		position: absolute;
		inset: 0;
		background: var(--red);
		transform: scaleY(var(--p));
		transform-origin: bottom;
		transition: transform var(--dur-fast) linear;
	}
	.to-top :global(svg) {
		position: relative;
		transition: transform var(--dur-fast) var(--ease-out);
	}
	.to-top:hover :global(svg) {
		transform: translateY(-2px);
	}
	/* Карточка турнира: на телефоне снизу панель записи — поднимаемся над ней */
	:global(body:has(.cta-bar)) .to-top {
		bottom: calc(var(--tabbar-h) + env(safe-area-inset-bottom) + 64px + var(--sp-3));
	}
	/* Плашка установки на главной — тоже поднимаемся */
	:global(body:has(.install-bar)) .to-top {
		bottom: calc(var(--tabbar-h) + env(safe-area-inset-bottom) + var(--install-h) + var(--sp-3) * 2);
	}
	@media (min-width: 720px) {
		:global(body:has(.cta-bar)) .to-top,
		.to-top {
			right: var(--sp-5);
			bottom: var(--sp-5);
			width: 48px;
			height: 48px;
		}
	}
	@media (min-width: 720px) {
		:global(body:has(.install-bar)) .to-top {
			bottom: calc(var(--sp-5) + var(--install-h) + var(--sp-3));
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.to-top,
		.fill {
			transition: none;
		}
	}
</style>
