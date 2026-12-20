<script lang="ts">
	/**
	 * Календарь: сетка месяца со стартами. Нажали на день — ниже его старты, иначе — все старты месяца.
	 * Фильтры те же, что в ленте; месяц, день и фильтры живут в адресе страницы.
	 */
	import { onMount, untrack } from 'svelte';
	import { fade } from 'svelte/transition';
	import { replaceState } from '$app/navigation';
	import { monthLabel, plural } from '#lib/events.ts';
	import { activeCount, applyFilters, facetCount, fromSearchParams, SPORTS, toSearchParams } from '#lib/filters.ts';
	import { FeedState } from '#lib/filter-state.svelte.ts';
	import { addMonths, byDay, dayTitle, inMonth, monthChip, monthGen, monthIn, monthOf, monthsWithEvents } from '#lib/calendar.ts';
	import MonthGrid from '#lib/components/MonthGrid.svelte';
	import DayList from '#lib/components/DayList.svelte';
	import FilterSheet from '#lib/components/FilterSheet.svelte';
	import Chips from '#lib/components/Chips.svelte';
	import Icon from '#lib/components/Icon.svelte';

	let { data } = $props();

	const feed = new FeedState();
	const first = $derived(monthOf(data.day));
	let month = $state(untrack(() => monthOf(data.day)));
	let selected = $state<string | null>(null);
	let dir = $state(1);
	let reduce = $state(false);
	let mounted = $state(false);
	let sheet: FilterSheet;

	const filtered = $derived(applyFilters(data.events, feed.filters));
	const active = $derived(activeCount(feed.filters));
	const months = $derived(monthsWithEvents(filtered, first));
	const last = $derived(months.at(-1) ?? first);
	const days = $derived(byDay(filtered, month));
	const monthEvents = $derived(inMonth(filtered, month).sort((a, b) => a.start.localeCompare(b.start)));
	const shown = $derived(selected ? (days.get(selected) ?? []) : monthEvents);
	const sportCounts = $derived(
		Object.fromEntries(SPORTS.map((s) => [s.slug, facetCount(data.events, feed.filters, 'sport', s.slug)]))
	);

	function go(step: number) {
		const next = addMonths(month, step);
		if (next < first || next > (last > first ? last : first)) return;
		dir = step;
		month = next;
		selected = null;
	}
	function jump(key: string) {
		if (key === month) return;
		dir = key > month ? 1 : -1;
		month = key;
		selected = null;
	}
	function pick(iso: string) {
		selected = selected === iso ? null : iso;
	}

	onMount(() => {
		reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const p = new URLSearchParams(location.search);
		feed.filters = fromSearchParams(p);
		const m = p.get('m') ?? '';
		if (/^\d{4}-\d{2}$/.test(m) && m >= first) month = m;
		const d = p.get('d') ?? '';
		if (/^\d{4}-\d{2}-\d{2}$/.test(d) && monthOf(d) === month) selected = d;
		mounted = true;
	});

	// Месяц, день и фильтры — в адрес: календарём на нужном месяце можно поделиться
	$effect(() => {
		const q = toSearchParams(feed.filters);
		if (month !== first) q.set('m', month);
		if (selected) q.set('d', selected);
		if (!mounted) return;
		const query = q.toString().replace(/%2C/g, ',');
		const url = location.pathname + (query ? `?${query}` : '');
		if (url !== location.pathname + location.search) replaceState(url, {});
	});
</script>

<svelte:head><title>Календарь стартов по месяцам — Полигон</title></svelte:head>

<section class="wrap cal">
	<h1>Календарь</h1>

	<div class="quick">
		<button type="button" class="filters-btn press" onclick={() => sheet.open()}>
			<Icon name="filter" size={18} />Фильтры{#if active}<span class="badge">{active}</span>{/if}
		</button>
		<Chips label="Вид спорта" options={SPORTS} selected={feed.filters.sport} counts={sportCounts} onpick={(s) => feed.toggle('sport', s)} />
	</div>

	<div class="layout">
		<div class="board">
			<div class="nav">
				<button type="button" class="arrow press" aria-label="Предыдущий месяц" disabled={month <= first} onclick={() => go(-1)}>
					<Icon name="back" size={20} />
				</button>
				<div class="title" aria-live="polite">
					<h2>{monthLabel(month)}</h2>
					<p>{monthEvents.length} {plural(monthEvents.length, ['старт', 'старта', 'стартов'])} {monthIn(month)}</p>
				</div>
				<button type="button" class="arrow press" aria-label="Следующий месяц" disabled={month >= last} onclick={() => go(1)}>
					<Icon name="arrow" size={20} />
				</button>
			</div>

			{#if months.length > 1}
				<div class="months" role="group" aria-label="Месяцы со стартами">
					{#each months as key (key)}
						<button type="button" class="m press" class:on={key === month} aria-pressed={key === month} onclick={() => jump(key)}>
							{monthChip(key, data.day.slice(0, 4))}<small>{inMonth(filtered, key).length}</small>
						</button>
					{/each}
				</div>
			{/if}

			<MonthGrid {month} {days} today={data.day} {selected} {dir} {reduce} onselect={pick} onswipe={go} />

			<p class="legend">
				{#each SPORTS as s (s.slug)}<span><i style:background={`var(--sport-${s.slug})`}></i>{s.label}</span>{/each}
				<span><i class="own"></i>Ваш старт</span>
			</p>
		</div>

		<div class="day">
			{#key `${month}/${selected}`}
				<div in:fade={{ duration: reduce ? 0 : 180 }}>
					<div class="day-head">
						<h2>{selected ? dayTitle(selected) : `Все старты ${monthGen(month)}`}</h2>
						{#if selected}<button type="button" class="link" onclick={() => (selected = null)}>Весь месяц</button>{/if}
					</div>
					{#if shown.length}
						<DayList events={shown} day={data.day} {reduce} />
					{:else}
						<p class="empty">
							{active ? 'С этими фильтрами стартов нет. ' : 'В этом месяце стартов пока нет. '}
							{#if active}<button type="button" class="link" onclick={() => feed.reset()}>Сбросить фильтры</button>{/if}
						</p>
					{/if}
				</div>
			{/key}
		</div>
	</div>
</section>

<FilterSheet bind:this={sheet} {feed} events={data.events} found={filtered.length} />

<style>
	.cal {
		padding-block: var(--sp-5) var(--sp-7);
	}
	h1 {
		padding-bottom: var(--sp-3);
		border-bottom: var(--rule-bold);
		font-size: var(--fs-2xl);
		line-height: 1;
	}
	.quick {
		display: flex;
		gap: 6px;
		margin: var(--sp-3) calc(var(--gutter) * -1) 0;
		padding: 0 var(--gutter) var(--sp-1);
		overflow-x: auto;
		scrollbar-width: none;
	}
	.quick::-webkit-scrollbar {
		display: none;
	}
	.quick :global(.chips) {
		flex-wrap: nowrap;
	}
	.filters-btn {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		flex: none;
		height: 32px;
		padding: 0 11px;
		border: 0;
		background: var(--ink);
		color: var(--paper);
		font-size: 13px;
		font-weight: 700;
		cursor: pointer;
	}
	.badge {
		display: grid;
		place-items: center;
		min-width: 18px;
		height: 18px;
		padding: 0 4px;
		background: var(--red);
		font-size: 11px;
	}

	.layout {
		display: grid;
		gap: var(--sp-6);
		margin-top: var(--sp-4);
	}
	.layout > * {
		min-width: 0; /* иначе длинный ряд месяцев распирает сетку шире экрана */
	}
	.nav {
		display: grid;
		grid-template-columns: 44px 1fr 44px;
		align-items: center;
		gap: var(--sp-2);
	}
	.title {
		text-align: center;
	}
	.title h2 {
		font-size: var(--fs-xl);
		line-height: 1.1;
	}
	.title p {
		font-family: var(--font-serif);
		font-style: italic;
		font-size: var(--fs-sm);
		color: var(--muted);
	}
	.arrow {
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border: 1px solid var(--rule);
		background: var(--paper);
		color: var(--ink);
		cursor: pointer;
		transition:
			border-color var(--dur-fast),
			opacity var(--dur-fast);
	}
	.arrow:hover:not(:disabled) {
		border-color: var(--ink);
	}
	.arrow:disabled {
		opacity: 0.3;
		cursor: default;
	}

	/* Быстрый переход по месяцам: число — сколько стартов */
	.months {
		display: flex;
		gap: 4px;
		margin: var(--sp-3) calc(var(--gutter) * -1) var(--sp-3);
		padding: 0 var(--gutter);
		overflow-x: auto;
		scrollbar-width: none;
	}
	.months::-webkit-scrollbar {
		display: none;
	}
	.m {
		display: inline-flex;
		align-items: baseline;
		gap: 4px;
		flex: none;
		height: 30px;
		padding: 0 10px;
		border: 1px solid var(--rule);
		background: var(--paper);
		color: var(--ink);
		font-size: 13px;
		font-weight: 700;
		line-height: 28px;
		cursor: pointer;
		transition:
			background-color var(--dur-fast),
			color var(--dur-fast),
			border-color var(--dur-fast);
	}
	.m small {
		font-weight: 400;
		color: var(--muted);
	}
	.m.on {
		background: var(--ink);
		border-color: var(--ink);
		color: var(--paper);
	}
	.m.on small {
		color: var(--rule);
	}

	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 4px var(--sp-3);
		margin-top: var(--sp-3);
		font-size: var(--fs-xs);
		color: var(--muted);
	}
	.legend span {
		display: inline-flex;
		align-items: center;
		gap: 5px;
	}
	.legend i {
		width: 10px;
		height: 4px;
	}
	.legend i.own {
		width: 0;
		height: 0;
		border: 5px solid transparent;
		border-top-color: var(--red);
		border-right-color: var(--red);
	}

	.day-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: var(--sp-3);
		padding-bottom: var(--sp-2);
		border-bottom: var(--rule-bold);
	}
	.day-head h2 {
		font-size: var(--fs-lg);
	}
	.link {
		flex: none;
		padding: 0;
		border: 0;
		background: none;
		color: var(--red);
		font-size: var(--fs-sm);
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}
	.empty {
		margin-top: var(--sp-3);
		color: var(--text);
	}

	@media (min-width: 900px) {
		.quick {
			margin-inline: 0;
			padding-inline: 0;
		}
		.layout {
			grid-template-columns: minmax(0, 1fr) 360px;
			gap: var(--sp-6);
			align-items: start;
		}
		.months {
			margin-inline: 0;
			padding-inline: 0;
		}
		.day {
			position: sticky;
			top: calc(var(--header-h) + var(--sp-5));
			max-height: calc(100dvh - var(--header-h) - var(--sp-6));
			overflow-y: auto;
			scrollbar-width: thin;
		}
	}
</style>
