<script lang="ts">
	/**
	 * Просмотры по дням — одна линия. Перекрестье и подсказка по наведению/касанию,
	 * с клавиатуры — стрелками. Таблица с теми же числами — под графиком.
	 */
	import type { DemoDay } from '#lib/organizer-demo.ts';
	import { num } from '#lib/organizer-demo.ts';
	import { plural, shortDate } from '#lib/events.ts';

	let { days, peak, spike }: { days: DemoDay[]; peak: DemoDay; spike: DemoDay } = $props();

	let width = $state(600);
	const height = 200;
	const pad = { top: 16, right: 12, bottom: 24, left: 40 };
	let active = $state<number | null>(null);

	const max = $derived(Math.max(...days.map((d) => d.views)));
	// Шаг сетки: «круглое» число, 3–4 линии
	const step = $derived.by(() => {
		const raw = max / 3;
		const p = 10 ** Math.floor(Math.log10(raw));
		return [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw)!;
	});
	const top = $derived(Math.ceil(max / step) * step);
	const ticks = $derived(Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step));
	const x = (i: number) => pad.left + (i / (days.length - 1)) * (width - pad.left - pad.right);
	const y = (v: number) => pad.top + (1 - v / top) * (height - pad.top - pad.bottom);
	const path = $derived(days.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.views).toFixed(1)}`).join(''));
	const area = $derived(`${path}L${x(days.length - 1)},${y(0)}L${x(0)},${y(0)}Z`);
	const spikeIndex = $derived(days.indexOf(spike));

	function move(e: PointerEvent) {
		const rect = (e.currentTarget as SVGElement).getBoundingClientRect();
		const rel = (e.clientX - rect.left - pad.left) / (width - pad.left - pad.right);
		active = Math.max(0, Math.min(days.length - 1, Math.round(rel * (days.length - 1))));
	}
	function key(e: KeyboardEvent) {
		if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
		e.preventDefault();
		const cur = active ?? days.length - 1;
		active = Math.max(0, Math.min(days.length - 1, cur + (e.key === 'ArrowRight' ? 1 : -1)));
	}
	const tipLeft = $derived(active === null ? 0 : Math.min(Math.max(x(active), 60), width - 60));
</script>

<figure class="chart">
	<div class="plot" bind:clientWidth={width}>
		<svg
			{width}
			{height}
			role="slider"
			aria-roledescription="график по дням"
			tabindex="0"
			aria-label="Просмотры карточки за 30 дней, максимум {num(peak.views)} — {shortDate(peak.date)}. Стрелками — по дням."
			aria-valuemin={1}
			aria-valuemax={days.length}
			aria-valuenow={(active ?? days.length - 1) + 1}
			aria-valuetext="{shortDate(days[active ?? days.length - 1].date)}: {num(days[active ?? days.length - 1].views)} просмотров"
			onpointermove={move}
			onpointerleave={() => (active = null)}
			onkeydown={key}
			onblur={() => (active = null)}
		>
			{#each ticks as t (t)}
				<line class="grid" x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} />
				<text class="tick" x={pad.left - 6} y={y(t) + 4} text-anchor="end">{num(t)}</text>
			{/each}
			{#each [0, 14, days.length - 1] as i (i)}
				<text class="tick" x={x(i)} y={height - 6} text-anchor={i === 0 ? 'start' : i === days.length - 1 ? 'end' : 'middle'}>{shortDate(days[i].date)}</text>
			{/each}
			<path class="area" d={area} />
			<path class="line" d={path} />
			<!-- Единственная подпись прямо на графике: откуда всплеск -->
			<circle class="peak" cx={x(spikeIndex)} cy={y(spike.views)} r="4" />
			<text class="peak-label" x={Math.min(x(spikeIndex), width - pad.right)} y={y(spike.views) - 9} text-anchor={x(spikeIndex) > width - 70 ? 'end' : 'middle'}>«Скоро закрывается»</text>
			{#if active !== null}
				<line class="cross" x1={x(active)} x2={x(active)} y1={pad.top} y2={y(0)} />
				<circle class="dot" cx={x(active)} cy={y(days[active].views)} r="4" />
			{/if}
		</svg>
		{#if active !== null}
			<div class="tip" style:left="{tipLeft}px">
				<b>{num(days[active].views)}</b>
				<span>{plural(days[active].views, ['просмотр', 'просмотра', 'просмотров'])} · {shortDate(days[active].date)}</span>
			</div>
		{/if}
	</div>
	<details class="table">
		<summary>Показать таблицей</summary>
		<table>
			<thead><tr><th scope="col">День</th><th scope="col">Просмотры</th></tr></thead>
			<tbody>
				{#each days as d (d.date)}<tr><td>{shortDate(d.date)}</td><td>{num(d.views)}</td></tr>{/each}
			</tbody>
		</table>
	</details>
</figure>

<style>
	.chart {
		margin: 0;
	}
	.plot {
		position: relative;
	}
	svg {
		display: block;
		overflow: visible;
		touch-action: pan-y;
		cursor: crosshair;
	}
	svg:focus-visible {
		outline: 2px solid var(--ink);
		outline-offset: 4px;
	}
	.grid {
		stroke: var(--rule);
		stroke-width: 1;
	}
	.tick {
		fill: var(--muted);
		font-size: 11px;
	}
	.area {
		fill: var(--red);
		opacity: 0.08;
	}
	.line {
		fill: none;
		stroke: var(--red);
		stroke-width: 2;
		stroke-linejoin: round;
	}
	.peak {
		fill: var(--red);
		stroke: var(--paper);
		stroke-width: 2;
	}
	.peak-label {
		fill: var(--ink);
		font-size: 11px;
		font-weight: 700;
	}
	.cross {
		stroke: var(--ink);
		stroke-width: 1;
	}
	.dot {
		fill: var(--paper);
		stroke: var(--ink);
		stroke-width: 2;
	}
	.tip {
		position: absolute;
		top: -8px;
		transform: translate(-50%, -100%);
		display: grid;
		padding: 6px 10px;
		background: var(--ink);
		color: var(--paper);
		font-size: var(--fs-xs);
		white-space: nowrap;
		pointer-events: none;
	}
	.tip b {
		font-family: var(--font-display);
		font-size: var(--fs-md);
	}
	.tip span {
		color: var(--rule);
	}
	.table {
		margin-top: var(--sp-2);
		font-size: var(--fs-sm);
	}
	summary {
		color: var(--muted);
		cursor: pointer;
	}
	table {
		margin-top: var(--sp-2);
		border-collapse: collapse;
	}
	th,
	td {
		padding: 2px 16px 2px 0;
		text-align: left;
	}
	td + td,
	th + th {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
</style>
