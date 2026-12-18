<script lang="ts">
	/** Набор чипов-вариантов. Рядом с подписью — сколько стартов найдётся. */
	import type { Option } from '#lib/filters.ts';

	let {
		options,
		selected,
		counts,
		onpick,
		label
	}: {
		options: Option[];
		selected: string[];
		counts: Record<string, number>;
		onpick: (slug: string) => void;
		label: string;
	} = $props();
</script>

<div class="chips" role="group" aria-label={label}>
	{#each options as o (o.slug)}
		{@const on = selected.includes(o.slug)}
		<button
			type="button"
			class="chip press"
			aria-pressed={on}
			disabled={!on && !counts[o.slug]}
			onclick={() => onpick(o.slug)}
		>
			{o.label}<span class="n">{counts[o.slug] ?? 0}</span>
		</button>
	{/each}
</div>

<style>
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	/* Лёгкий чип: светлая рамка, обычный вес; выбранный — заливка цветом бренда */
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		height: 32px;
		padding: 0 11px;
		border: 1px solid var(--rule);
		background: var(--paper);
		color: var(--ink);
		font-size: 13px;
		white-space: nowrap;
		cursor: pointer;
		transition:
			background-color var(--dur-fast) var(--ease-out),
			border-color var(--dur-fast) var(--ease-out),
			color var(--dur-fast) var(--ease-out),
			transform var(--dur-fast) var(--ease-out);
	}
	.chip:hover:not(:disabled) {
		border-color: var(--ink);
	}
	.chip[aria-pressed='true'] {
		border-color: var(--ink);
		background: var(--ink);
		color: var(--paper);
	}
	.chip:disabled {
		color: #b5b5b5;
		border-style: dashed;
		cursor: default;
	}
	.n {
		font-size: 11px;
		font-variant-numeric: tabular-nums;
		color: var(--muted);
		transition: color var(--dur-fast);
	}
	.chip[aria-pressed='true'] .n {
		color: #a8a8a8;
	}
	.chip:disabled .n {
		color: inherit;
	}
</style>
