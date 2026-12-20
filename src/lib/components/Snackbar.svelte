<script lang="ts">
	/** Подсказка внизу: «Сохранено в избранное · Открыть». Над таб-баром и панелью записи. */
	import { onMount } from 'svelte';
	import { fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { snackbar } from '#lib/snackbar.svelte.ts';

	let reduce = $state(false);
	// Последняя подсказка: пока она уезжает, snackbar.current уже пуст — показываем копию
	let last = $state(snackbar.current);
	$effect.pre(() => {
		if (snackbar.current) last = snackbar.current;
	});
	onMount(() => (reduce = matchMedia('(prefers-reduced-motion: reduce)').matches));
</script>

<div class="snack-zone" role="status" aria-live="polite">
	{#if snackbar.current && last}
		{#key last.id}
			{@const action = last.action}
			<div class="snack" transition:fly={{ y: 16, duration: reduce ? 0 : 220, easing: cubicOut }}>
				<span>{last.text}</span>
				{#if action}
					<button
						type="button"
						onclick={() => {
							action.run();
							snackbar.hide();
						}}>{action.label}</button
					>
				{/if}
			</div>
		{/key}
	{/if}
</div>

<style>
	.snack-zone {
		position: fixed;
		left: var(--gutter);
		right: var(--gutter);
		bottom: calc(var(--tabbar-h) + env(safe-area-inset-bottom) + var(--sp-3));
		z-index: 45;
		display: grid;
		justify-items: center;
		pointer-events: none;
	}
	/* Панель записи в карточке или плашка установки — встаём над ними */
	:global(body:has(.cta-bar)) .snack-zone {
		bottom: calc(var(--tabbar-h) + env(safe-area-inset-bottom) + 64px + var(--sp-3));
	}
	:global(body:has(.install-bar)) .snack-zone {
		bottom: calc(var(--tabbar-h) + env(safe-area-inset-bottom) + var(--install-h) + var(--sp-3) * 2);
	}
	.snack {
		grid-area: 1 / 1; /* старая и новая подсказки на одном месте, пока сменяются */
		display: flex;
		align-items: center;
		gap: var(--sp-4);
		min-height: 44px;
		padding: var(--sp-1) var(--sp-1) var(--sp-1) var(--sp-4);
		background: var(--ink);
		color: var(--paper);
		font-size: var(--fs-sm);
		box-shadow: var(--shadow);
		pointer-events: auto;
	}
	button {
		height: 36px;
		padding: 0 var(--sp-3);
		border: 0;
		background: none;
		color: #ff5c74; /* красный бренда, осветлённый для тёмного фона */
		font-weight: 700;
		font-size: var(--fs-sm);
		cursor: pointer;
	}
	button:hover {
		color: var(--paper);
	}
	@media (min-width: 720px) {
		.snack-zone,
		:global(body:has(.cta-bar)) .snack-zone,
		:global(body:has(.install-bar)) .snack-zone {
			bottom: var(--sp-5);
		}
		/* Панель «Сравнить» в избранном — по центру внизу, встаём над ней */
		:global(body:has(.compare-bar)) .snack-zone {
			bottom: calc(var(--sp-5) + 70px + var(--sp-3));
		}
	}
</style>
