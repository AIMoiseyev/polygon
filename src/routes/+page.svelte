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
	import { activeCount, applyFilters, facetCount, SPORTS } from '#lib/filters.ts';
	import { FeedState } from '#lib/filter-state.svelte.ts';
	import EventGroup from '#lib/components/EventGroup.svelte';
	import EventRow from '#lib/components/EventRow.svelte';
	import EventPoster from '#lib/components/EventPoster.svelte';
	import SeasonRibbon from '#lib/components/SeasonRibbon.svelte';
	import DeadlineStrip from '#lib/components/DeadlineStrip.svelte';
	import RecentStrip from '#lib/components/RecentStrip.svelte';
	import SearchBox from '#lib/components/SearchBox.svelte';
	import ViewToggle from '#lib/components/ViewToggle.svelte';
	import FilterPanel from '#lib/components/FilterPanel.svelte';
	import FilterSheet from '#lib/components/FilterSheet.svelte';
	import Chips from '#lib/components/Chips.svelte';
	import OrganizerNote from '#lib/components/OrganizerNote.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { eventVt } from '#lib/motion/view-change.ts';
	import { resolve } from '$app/paths';

	let { data } = $props();

	const feed = new FeedState();
	let sheet: FilterSheet;
	let mounted = $state(false);

	const filtered = $derived(applyFilters(data.events, feed.filters));
	const active = $derived(activeCount(feed.filters));
	const home = $derived(filtered.filter((e) => !isAbroad(e)));
	const abroad = $derived(filtered.filter(isAbroad));
	const groups = $derived(buildTimeline(home, data.day));
	const counts = $derived(monthCounts(home));
	// Строка «Организаторам» — после второго месяца (если месяцев меньше — после последней группы)
	const noteAfter = $derived(groups.filter((g) => g.kind === 'month')[1]?.id ?? groups.at(-1)?.id);
	const sportCounts = $derived(
		Object.fromEntries(SPORTS.map((s) => [s.slug, facetCount(data.events, feed.filters, 'sport', s.slug)]))
	);

	const intro = !introPlayed;
	onMount(() => {
		introPlayed = true;
		feed.restore(); // фильтры из ссылки и сохранённый вид
		mounted = true;
	});

	// Любое изменение фильтров — сразу в адрес страницы
	$effect(() => {
		JSON.stringify(feed.filters);
		if (mounted) feed.syncUrl();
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
	<aside class="side" class:bare={!home.length}>
		<SeasonRibbon {counts} {groups} />
		<div class="side-filters">
			<FilterPanel {feed} events={data.events} />
		</div>
		<dl class="facts">
			<div><dt>В России</dt><dd>{home.length}</dd></div>
			<div><dt>За рубежом</dt><dd>{abroad.length}</dd></div>
			<div><dt>Турниров в базе</dt><dd>{data.stats.total}</dd></div>
		</dl>
	</aside>

	<div class="feed">
		<div class="toolbar">
			<SearchBox bind:value={feed.filters.q} />
			<ViewToggle view={feed.view} onchange={(v) => feed.setView(v)} />
		</div>

		<!-- Телефон: быстрые чипы видов спорта + все фильтры в панели снизу -->
		<div class="quick">
			<button type="button" class="filters-btn press" onclick={() => sheet.open()}>
				<Icon name="filter" size={18} />Фильтры{#if active}<span class="badge">{active}</span>{/if}
			</button>
			<Chips label="Вид спорта" options={SPORTS} selected={feed.filters.sport} counts={sportCounts} onpick={(s) => feed.toggle('sport', s)} />
		</div>

		{#if active}
			<p class="found" aria-live="polite">
				<span>Найдено <b>{filtered.length}</b> {plural(filtered.length, ['старт', 'старта', 'стартов'])}</span>
				<button type="button" onclick={() => feed.reset()}>Сбросить</button>
			</p>
		{/if}

		{#if features.deadlineStrip}
			<DeadlineStrip events={filtered} day={data.day} />
		{/if}

		<!-- С фильтрами и поиском лента не нужна: человек ищет конкретное -->
		{#if !active}
			<RecentStrip events={data.events} day={data.day} />
		{/if}

		{#each groups as group (group.id)}
			<EventGroup {group} day={data.day} view={feed.view} limit={feed.view === 'poster' ? 7 : 6} />
			<!-- Организаторам — одна строка после второго месяца; при поиске и фильтрах не мешаем -->
			{#if group.id === noteAfter && !active && features.organizerStats}<OrganizerNote />{/if}
		{/each}

		{#if !filtered.length}
			<div class="empty">
				<h2>Таких стартов пока нет</h2>
				<p>Уберите часть фильтров — например, уровень или город. Новые турниры появляются в календаре каждую неделю.</p>
				<button type="button" class="press" onclick={() => feed.reset()}>Показать все старты</button>
			</div>
		{/if}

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
				<ul class={feed.view}>
					{#each abroad as event (event.id)}
						<li data-vt="ev" style:--vt={eventVt(event.id)}>
							{#if feed.view === 'poster'}
								<EventPoster {event} day={data.day} />
							{:else}
								<EventRow {event} day={data.day} ongoing={event.start < data.day} />
							{/if}
						</li>
					{/each}
				</ul>
			</details>
		{/if}

		<a class="archive-link press" href={resolve('/archive')}>
			<span><b>Прошедшие турниры</b> и таблицы результатов</span>
			<Icon name="arrow" size={20} />
		</a>
	</div>
</div>

<FilterSheet bind:this={sheet} {feed} events={data.events} found={filtered.length} />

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
	/* Только сдвиг, без прозрачности: прозрачный текст браузер не считает отрисованным — LCP ждал бы конца анимации */
	@keyframes rise {
		from {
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
	.facts,
	.side-filters {
		display: none;
	}
	/* Ничего не нашлось — пустая лента сезона на телефоне не нужна */
	.side.bare {
		display: none;
	}

	/* ── Поиск, вид, быстрые фильтры ── */
	.toolbar {
		display: flex;
		gap: var(--sp-2);
		margin-top: var(--sp-4);
	}
	.toolbar > :global(:first-child) {
		flex: 1;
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
		animation: var(--dur-base) var(--ease-out) badge-in;
	}
	@keyframes badge-in {
		from {
			transform: scale(0.4);
			opacity: 0;
		}
	}
	/* Липкая лента сезона остаётся поверх строк, пока лента перестраивается */
	:global(:root[data-nav-dir='change']) .side {
		view-transition-name: season;
	}
	.found {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--sp-3);
		margin-top: var(--sp-3);
		font-size: var(--fs-sm);
		color: var(--text);
	}
	.found b {
		color: var(--ink);
	}
	.found button {
		border: 0;
		padding: 0;
		background: none;
		color: var(--red);
		font-size: inherit;
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}
	.empty {
		margin-top: var(--sp-5);
		padding: var(--sp-6) var(--sp-4);
		background: var(--gray);
		text-align: center;
	}
	.empty h2 {
		font-size: var(--fs-xl);
	}
	.empty p {
		max-width: 44ch;
		margin: var(--sp-2) auto var(--sp-4);
		color: var(--text);
	}
	.empty button {
		height: 48px;
		padding: 0 var(--sp-5);
		border: 0;
		background: var(--ink);
		color: var(--paper);
		font-weight: 700;
		cursor: pointer;
	}
	.archive-link {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--sp-3);
		margin-top: var(--sp-6);
		padding: var(--sp-4) 0;
		border-block: var(--rule-bold);
		color: var(--text);
		text-decoration: none;
	}
	.archive-link b {
		font-family: var(--font-display);
		font-size: var(--fs-lg);
		font-weight: 600;
		text-transform: uppercase;
		color: var(--ink);
	}
	.archive-link :global(svg) {
		flex: none;
		transition: transform var(--dur-fast) var(--ease-out);
	}
	.archive-link:hover :global(svg) {
		transform: translateX(3px);
	}
	.abroad ul.poster {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--sp-4) var(--sp-3);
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
			grid-template-columns: 240px minmax(0, 1fr);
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
		.toolbar {
			margin-top: 0;
		}
		.quick {
			display: none;
		}
		.side.bare {
			display: block;
		}
		.side-filters {
			display: block;
			margin-top: var(--sp-5);
			padding-top: var(--sp-4);
			border-top: var(--rule-bold);
		}
		.side {
			max-height: calc(100dvh - var(--header-h) - var(--sp-6));
			overflow-y: auto;
			scrollbar-width: thin;
		}
		.abroad ul.poster {
			grid-template-columns: repeat(3, minmax(0, 1fr));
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
