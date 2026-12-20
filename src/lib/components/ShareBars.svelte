<script lang="ts">
	/** Доли (откуда пришли, путь атлета): горизонтальные полосы с подписью значения. Один цвет — величина, не категория. */
	let { rows, unit = '%' }: { rows: { label: string; value: number; note?: string }[]; unit?: string } = $props();
	const max = $derived(Math.max(...rows.map((r) => r.value)));
</script>

<ul class="bars">
	{#each rows as r (r.label)}
		<li title="{r.label}: {r.value}{unit}{r.note ? ` (${r.note})` : ''}">
			<span class="label">{r.label}</span>
			<span class="track"><span class="bar" style:width="{(r.value / max) * 100}%"></span></span>
			<span class="value">{r.value.toLocaleString('ru-RU')}{unit}{#if r.note}<small>{r.note}</small>{/if}</span>
		</li>
	{/each}
</ul>

<style>
	.bars {
		display: grid;
		gap: var(--sp-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: grid;
		grid-template-columns: minmax(0, 9.5rem) minmax(0, 1fr) 4.5rem;
		align-items: center;
		gap: var(--sp-3);
		font-size: var(--fs-sm);
	}
	li:hover .bar {
		background: var(--ink);
	}
	.label {
		color: var(--text);
		line-height: 1.25;
	}
	.track {
		height: 14px;
	}
	.bar {
		display: block;
		height: 100%;
		min-width: 2px;
		background: var(--red);
		transform-origin: left;
		animation: grow 600ms var(--ease-out) both;
		transition: background-color var(--dur-fast);
	}
	@keyframes grow {
		from {
			transform: scaleX(0);
		}
	}
	.value {
		display: grid;
		justify-items: end;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		line-height: 1.15;
	}
	small {
		font-size: var(--fs-xs);
		font-weight: 400;
		color: var(--muted);
	}
	@media (prefers-reduced-motion: reduce) {
		.bar {
			animation: none;
		}
	}
</style>
