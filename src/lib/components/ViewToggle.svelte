<script lang="ts">
	import type { View } from '#lib/filter-state.svelte.ts';
	import Icon from './Icon.svelte';
	let { view, onchange }: { view: View; onchange: (v: View) => void } = $props();
	const views = [
		{ value: 'list', label: 'Список', icon: 'rows' },
		{ value: 'poster', label: 'Афиша', icon: 'grid' }
	] as const;
</script>

<div class="toggle" role="radiogroup" aria-label="Вид" data-view={view}>
	<span class="thumb" aria-hidden="true"></span>
	{#each views as v (v.value)}
		<button type="button" role="radio" aria-checked={view === v.value} aria-label={v.label} onclick={() => onchange(v.value)}>
			<Icon name={v.icon} size={18} /><span class="text">{v.label}</span>
		</button>
	{/each}
</div>

<style>
	.toggle {
		position: relative;
		display: grid;
		grid-template-columns: 1fr 1fr;
		flex: none;
		height: 44px;
		padding: 3px;
		background: var(--gray);
	}
	/* Плашка выбранного пункта переезжает, а не перескакивает */
	.thumb {
		position: absolute;
		inset: 3px auto 3px 3px;
		width: calc(50% - 3px);
		background: var(--ink);
		transition: transform var(--dur-base) var(--ease-out);
	}
	[data-view='poster'] .thumb {
		transform: translateX(100%);
	}
	button {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		padding: 0 10px;
		border: 0;
		background: none;
		color: var(--muted);
		font-size: 13px;
		font-weight: 700;
		cursor: pointer;
		transition: color var(--dur-base) var(--ease-out);
	}
	button:hover {
		color: var(--ink);
	}
	button[aria-checked='true'] {
		color: var(--paper);
	}
	.text {
		display: none;
	}
	@media (min-width: 720px) {
		.text {
			display: inline;
		}
		button {
			padding: 0 var(--sp-3);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.thumb {
			transition: none;
		}
	}
</style>
