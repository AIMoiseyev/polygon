<script lang="ts" module>
	// Вступительная анимация обложки — только при первом открытии за сессию
	let introPlayed = false;
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { countUp } from '#lib/motion/count-up.ts';
	import { site } from '#lib/config/site.ts';
	import { features } from '#lib/config/features.ts';
	import { buildTimeline, isAbroad, monthCounts, plural } from '#lib/events.ts';
	import EventGroup from '#lib/components/EventGroup.svelte';
	import EventRow from '#lib/components/EventRow.svelte';
	import SeasonRibbon from '#lib/components/SeasonRibbon.svelte';
	import DeadlineStrip from '#lib/components/DeadlineStrip.svelte';

	let { data } = $props();

	const home = $derived(data.events.filter((e) => !isAbroad(e)));
	const abroad = $derived(data.events.filter(isAbroad));
	const groups = $derived(buildTimeline(home, data.day));
	const counts = $derived(monthCounts(home));

	const intro = !introPlayed;
	onMount(() => {
		introPlayed = true;
	});
</script>

<svelte:head>
	<title>{site.title}</title>
</svelte:head>

<section class="cover" class:intro>
	<div class="wrap cover-inner">
		<h1>Календарь стартов</h1>
		<p class="lead">
			{#if intro}<b {@attach countUp()}>{data.stats.upcoming}</b>{:else}<b>{data.stats.upcoming}</b>{/if}
			{plural(data.stats.upcoming, ['старт', 'старта', 'стартов'])} в
			<b>{data.stats.cities}</b>
			{plural(data.stats.cities, ['городе', 'городах', 'городах'])} — кроссфит, многоборье, фитнес-гонки и ГТО
		</p>
	</div>
</section>

<div class="wrap layout">
	<aside class="side">
		<SeasonRibbon {counts} {groups} />
		<dl class="facts">
			<div><dt>В России</dt><dd>{home.length}</dd></div>
			<div><dt>За рубежом</dt><dd>{abroad.length}</dd></div>
			<div><dt>Турниров в базе</dt><dd>{data.stats.total}</dd></div>
		</dl>
	</aside>

	<div class="feed">
		{#if features.deadlineStrip}
			<DeadlineStrip events={data.events} day={data.day} />
		{/if}

		{#each groups as group (group.id)}
			<EventGroup {group} day={data.day} />
		{/each}

		{#if abroad.length}
			<details class="abroad">
				<summary>
					<span class="abroad-title">За рубежом</span>
					<span class="abroad-sub"
						>{abroad.length} {plural(abroad.length, ['старт', 'старта', 'стартов'])}: {[
							...new Set(abroad.map((e) => e.country))
						].join(', ')}</span
					>
				</summary>
				<ul>
					{#each abroad as event (event.id)}
						<li><EventRow {event} day={data.day} ongoing={event.start < data.day} /></li>
					{/each}
				</ul>
			</details>
		{/if}
	</div>
</div>

<style>
	/* ── Обложка: компактная, чтобы старты начинались с первого экрана ── */
	.cover {
		position: relative;
		overflow: hidden;
		background: var(--ink);
		color: var(--paper);
		isolation: isolate;
	}
	.cover::after {
		content: '';
		position: absolute;
		inset: 0 -12% 0 auto;
		width: 30%;
		z-index: -1;
		background: repeating-linear-gradient(90deg, var(--red) 0 10px, transparent 10px 20px);
		transform: skewX(-18deg);
	}
	.cover-inner {
		padding-block: var(--sp-4);
	}
	h1 {
		font-size: clamp(1.75rem, 1.2rem + 3vw, 3rem);
		font-weight: 700;
	}
	.lead {
		margin-top: var(--sp-1);
		max-width: 34ch;
		font-family: var(--font-serif);
		font-style: italic;
		font-size: var(--fs-sm);
		color: var(--rule);
	}
	.lead b {
		font-family: var(--font-display);
		font-style: normal;
		font-weight: 600;
		font-size: 1.15em;
		color: var(--paper);
	}

	.intro h1,
	.intro .lead {
		animation: rise var(--dur-slow) var(--ease-out) both;
	}
	.intro .lead {
		animation-delay: 100ms;
	}
	.intro::after {
		animation: stripes-in 900ms var(--ease-out) both;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(12px);
		}
	}
	@keyframes stripes-in {
		from {
			opacity: 0;
			transform: skewX(-18deg) translateX(60%);
		}
	}

	/* ── Телефон: одна колонка, лента сезона прилипает под шапкой ── */
	.layout {
		--ribbon-h: 74px;
		/* где прилипают заголовки групп: под шапкой и лентой сезона */
		--stick-top: calc(var(--header-h) + env(safe-area-inset-top) + var(--ribbon-h));
	}
	.side {
		position: sticky;
		top: calc(var(--header-h) + env(safe-area-inset-top));
		z-index: 10;
		height: var(--ribbon-h);
		margin-inline: calc(var(--gutter) * -1);
		border-bottom: var(--rule-thin);
		background: var(--paper);
	}
	.facts {
		display: none;
	}

	.abroad {
		margin-top: var(--sp-6);
		border-top: var(--rule-bold);
	}
	summary {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--sp-1) var(--sp-3);
		padding: var(--sp-3) 0;
		cursor: pointer;
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary::after {
		content: '+';
		margin-left: auto;
		font-family: var(--font-display);
		font-size: var(--fs-xl);
		line-height: 1;
		transition: transform var(--dur-base) var(--ease-out);
	}
	.abroad[open] summary::after {
		transform: rotate(45deg);
	}
	.abroad-title {
		font-family: var(--font-display);
		font-size: var(--fs-xl);
		font-weight: 600;
		text-transform: uppercase;
	}
	.abroad-sub {
		font-family: var(--font-serif);
		font-style: italic;
		color: var(--muted);
	}
	.abroad ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.abroad li + li {
		border-top: var(--rule-thin);
	}

	/* ── Компьютер: колонка сезона слева, лента стартов справа ── */
	@media (min-width: 960px) {
		.cover-inner {
			display: flex;
			align-items: baseline;
			gap: var(--sp-5);
			padding-block: var(--sp-5);
		}
		.lead {
			max-width: 48ch;
			font-size: var(--fs-md);
		}
		.cover::after {
			width: 26%;
		}
		.layout {
			--stick-top: calc(var(--header-h) + env(safe-area-inset-top));
			display: grid;
			grid-template-columns: 200px minmax(0, 1fr);
			gap: var(--sp-6);
			align-items: start;
			margin-top: var(--sp-5);
		}
		.side {
			top: calc(var(--header-h) + var(--sp-5));
			height: auto;
			margin: 0;
			border: 0;
		}
		.facts {
			display: grid;
			gap: var(--sp-2);
			margin: var(--sp-5) 0 0;
			padding-top: var(--sp-4);
			border-top: var(--rule-bold);
		}
		.facts div {
			display: flex;
			justify-content: space-between;
			font-size: var(--fs-sm);
		}
		.facts dt {
			color: var(--muted);
		}
		.facts dd {
			margin: 0;
			font-family: var(--font-display);
			font-weight: 600;
		}
		.feed > :global(:first-child) {
			margin-top: 0;
		}
	}
</style>
