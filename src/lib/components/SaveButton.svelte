<script lang="ts">
	/**
	 * Закладка «В избранное». Заливается при сохранении и чуть «подпрыгивает».
	 * variant: icon — квадрат 40px (строка списка), overlay — на афише, labeled — с подписью (карточка).
	 */
	import { favorites } from '#lib/favorites.svelte.ts';

	let { id, name, variant = 'icon' }: { id: string; name: string; variant?: 'icon' | 'overlay' | 'labeled' } = $props();

	const saved = $derived(favorites.has(id));
	let pop = $state(false);

	function toggle(ev: MouseEvent) {
		ev.preventDefault();
		ev.stopPropagation();
		pop = !saved; // анимация только по нажатию, не при загрузке
		favorites.toggle(id);
	}
</script>

<button
	type="button"
	class="save press {variant}"
	class:saved
	class:pop
	aria-pressed={saved}
	aria-label={variant === 'labeled' ? undefined : saved ? `Убрать из избранного: ${name}` : `Сохранить в избранное: ${name}`}
	onclick={toggle}
	onanimationend={() => (pop = false)}
>
	<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
		<path d="M6 3h12v18l-6-4-6 4z" />
	</svg>
	{#if variant === 'labeled'}<span>{saved ? 'В избранном' : 'Сохранить'}</span>{/if}
</button>

<style>
	.save {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--sp-2);
		border: 0;
		background: none;
		color: var(--ink);
		cursor: pointer;
		transition:
			color var(--dur-fast),
			background var(--dur-fast),
			transform var(--dur-fast) var(--ease-out);
	}
	svg {
		flex: none;
		fill: transparent;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linejoin: miter;
		transition: fill var(--dur-base) var(--ease-out);
	}
	.saved {
		color: var(--red);
	}
	.saved svg {
		fill: currentColor;
	}
	.pop svg {
		animation: save-pop 420ms var(--ease-out);
	}
	@keyframes save-pop {
		0% { transform: scale(1); }
		35% { transform: scale(1.3) translateY(-2px); }
		100% { transform: scale(1); }
	}

	.icon {
		width: 40px;
		height: 40px;
		color: var(--muted);
	}
	.icon:hover {
		color: var(--ink);
	}
	.icon.saved {
		color: var(--red);
	}

	/* На афише: белый квадрат в углу, чтобы читался на любой картинке */
	.overlay {
		width: 36px;
		height: 36px;
		background: rgb(255 255 255 / 0.92);
		box-shadow: 0 2px 8px rgb(0 0 0 / 0.15);
	}
	.overlay.saved {
		background: var(--red);
		color: var(--paper);
	}

	/* В карточке: кнопка как «В календарь» */
	.labeled {
		height: 40px;
		padding: 0 var(--sp-3);
		border: var(--rule-thin);
		background: var(--paper);
		font-weight: 700;
		font-size: var(--fs-sm);
	}
	.labeled.saved {
		border-color: var(--red);
	}

	@media (prefers-reduced-motion: reduce) {
		.pop svg {
			animation: none;
		}
	}
</style>
