<script lang="ts">
	/** Все фильтры: вид спорта, формат, уровень, город. На компьютере — в колонке, на телефоне — в нижней панели. */
	import { cityOptions, facetCount, FORMATS, LEVELS, SPORTS } from '#lib/filters.ts';
	import type { EventSummary } from '#lib/events.ts';
	import type { FeedState } from '#lib/filter-state.svelte.ts';
	import Chips from './Chips.svelte';

	let { feed, events }: { feed: FeedState; events: EventSummary[] } = $props();

	const f = $derived(feed.filters);
	const counts = (key: 'sport' | 'level' | 'format', list: { slug: string }[]) =>
		Object.fromEntries(list.map((o) => [o.slug, facetCount(events, f, key, o.slug)]));
	const cities = $derived(cityOptions(events));
</script>

<div class="panel">
	<fieldset>
		<legend>Вид спорта</legend>
		<Chips label="Вид спорта" options={SPORTS} selected={f.sport} counts={counts('sport', SPORTS)} onpick={(s) => feed.toggle('sport', s)} />
	</fieldset>
	<fieldset>
		<legend>Формат</legend>
		<Chips label="Формат" options={FORMATS} selected={f.format ? [f.format] : []} counts={counts('format', FORMATS)} onpick={(s) => feed.pick('format', s)} />
	</fieldset>
	<fieldset>
		<legend>Уровень</legend>
		<Chips label="Уровень" options={LEVELS} selected={f.level} counts={counts('level', LEVELS)} onpick={(s) => feed.toggle('level', s)} />
	</fieldset>
	<label class="city">
		<span class="legend">Город</span>
		<select value={f.city} onchange={(e) => feed.setCity(e.currentTarget.value)}>
			<option value="">Все города</option>
			{#each cities as c (c.slug)}
				<option value={c.slug} disabled={!facetCount(events, f, 'city', c.slug) && f.city !== c.slug}>
					{c.label} — {facetCount(events, f, 'city', c.slug)}
				</option>
			{/each}
		</select>
	</label>
</div>

<style>
	.panel {
		display: grid;
		gap: var(--sp-4);
	}
	fieldset {
		margin: 0;
		padding: 0;
		border: 0;
		min-width: 0;
	}
	/* Подписи групп — тихие: не спорят с заголовками страницы */
	legend,
	.legend {
		display: block;
		margin-bottom: 6px;
		padding: 0;
		font-size: var(--fs-xs);
		font-weight: 700;
		color: var(--muted);
	}
	select {
		width: 100%;
		height: 40px;
		padding: 0 var(--sp-2);
		border: 1px solid var(--rule);
		background: var(--paper);
		font-size: 16px; /* меньше — iOS увеличит страницу при фокусе */
		transition: border-color var(--dur-fast);
	}
	select:hover,
	select:focus {
		border-color: var(--ink);
	}
</style>
