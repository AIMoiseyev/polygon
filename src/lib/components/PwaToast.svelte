<script lang="ts">
	/**
	 * Тихие подсказки под шапкой: «Нет сети» и «Есть обновление».
	 * Обновление не перезагружает страницу само — только по кнопке.
	 */
	import { onMount } from 'svelte';
	import { fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { updated } from '$app/state';
	import { pwa } from '#lib/pwa.svelte.ts';
	import Icon from './Icon.svelte';

	let reduce = $state(false);
	let later = $state(false);
	/** «Нет сети» показываем 5 секунд — дальше не закрываем им страницу. */
	let offlineNote = $state(false);
	$effect(() => {
		if (!pwa.offline) return void (offlineNote = false);
		offlineNote = true;
		const t = setTimeout(() => (offlineNote = false), 5000);
		return () => clearTimeout(t);
	});
	const motion = $derived({ y: -12, duration: reduce ? 0 : 240, easing: cubicOut });

	onMount(() => {
		reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
	});

	// SvelteKit периодически проверяет версию сайта; нашёл новую — скачиваем новый воркер
	$effect(() => {
		if (updated.current) pwa.checkForUpdate();
	});
</script>

<div class="toasts" aria-live="polite">
	{#if offlineNote}
		<p class="toast" transition:fly={motion}>
			<Icon name="offline" size={18} />
			<span>Нет сети — показываем сохранённое</span>
		</p>
	{:else if pwa.updateReady && !later}
		<p class="toast" transition:fly={motion}>
			<Icon name="refresh" size={18} />
			<span>Вышла новая версия</span>
			<button type="button" class="go press" onclick={() => pwa.applyUpdate()}>Обновить</button>
			<button type="button" class="close" aria-label="Позже" onclick={() => (later = true)}>
				<Icon name="close" size={16} />
			</button>
		</p>
	{/if}
</div>

<style>
	.toasts {
		position: fixed;
		top: calc(var(--header-h) + env(safe-area-inset-top) + var(--sp-3));
		left: 0;
		right: 0;
		z-index: 30;
		display: grid;
		justify-items: center;
		padding: 0 var(--gutter);
		pointer-events: none;
	}
	.toast {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		min-height: 40px;
		padding: var(--sp-1) var(--sp-2) var(--sp-1) var(--sp-3);
		background: var(--ink);
		color: var(--paper);
		font-size: var(--fs-sm);
		box-shadow: var(--shadow);
		pointer-events: auto;
	}
	.toast > :global(svg) {
		flex: none;
		color: rgb(255 255 255 / 0.7);
	}
	.toast span {
		padding-right: var(--sp-2);
	}
	.go {
		height: 32px;
		padding: 0 var(--sp-3);
		border: 0;
		background: var(--red);
		color: var(--paper);
		font-weight: 700;
		font-size: var(--fs-sm);
		cursor: pointer;
	}
	.close {
		display: grid;
		place-items: center;
		width: 28px;
		height: 32px;
		border: 0;
		background: none;
		color: rgb(255 255 255 / 0.7);
		cursor: pointer;
	}
</style>
