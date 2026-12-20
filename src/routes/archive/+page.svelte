<script lang="ts">
	/**
	 * Архив: прошедшие турниры по месяцам, новые сверху. По умолчанию — только с таблицей результатов.
	 * Поиск и переключатель живут в адресе (?q=, ?all=1).
	 */
	import { onMount } from 'svelte';
	import { slide } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { formatDates, monthKey, monthLabel, plural, sportColor } from '#lib/events.ts';
	import { animateChange } from '#lib/motion/view-change.ts';
	import SearchBox from '#lib/components/SearchBox.svelte';
	import Icon from '#lib/components/Icon.svelte';

	let { data } = $props();

	let q = $state('');
	let all = $state(false);
	let mounted = $state(false);
	let reduce = $state(false);
	let limit = $state(80); // все с результатами (их ~60) — сразу, без «Показать ещё»

	const withResults = $derived(data.events.filter((e) => e.resultsUrl).length);
	const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е');
	const found = $derived.by(() => {
		const words = norm(q.trim()).split(/\s+/).filter(Boolean);
		return data.events.filter(
			(e) => (all || e.resultsUrl) && words.every((w) => norm(`${e.name} ${e.city} ${e.sport}`).includes(w))
		);
	});
	const groups = $derived.by(() => {
		const map = new Map<string, typeof found>();
		for (const e of found.slice(0, limit)) map.set(monthKey(e.start), [...(map.get(monthKey(e.start)) ?? []), e]);
		return [...map].map(([key, items]) => ({ key, label: monthLabel(key), items }));
	});

	onMount(() => {
		reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const p = new URLSearchParams(location.search);
		q = p.get('q') ?? '';
		all = p.get('all') === '1';
		mounted = true;
	});
	$effect(() => {
		const p = new URLSearchParams();
		if (q.trim()) p.set('q', q.trim());
		if (all) p.set('all', '1');
		if (!mounted) return;
		const url = location.pathname + (p.size ? `?${p}` : '');
		if (url !== location.pathname + location.search) replaceState(url, {});
	});

	function toggleAll() {
		animateChange(() => {
			all = !all;
			limit = 80;
		});
	}
</script>

<svelte:head>
	<title>Архив турниров и результаты — Полигон</title>
	<meta name="description" content="Прошедшие турниры по кроссфиту, функциональному многоборью и фитнес-гонкам — со ссылками на таблицы результатов." />
</svelte:head>

<section class="wrap archive">
	<h1>Архив и результаты</h1>
	<p class="lead">{data.events.length} {plural(data.events.length, ['прошедший турнир', 'прошедших турнира', 'прошедших турниров'])}, у {withResults} — таблица результатов.</p>

	<div class="tools">
		<SearchBox bind:value={q} />
		<button type="button" class="switch press" aria-pressed={!all} onclick={toggleAll}>
			<span class="box" aria-hidden="true">{#if !all}<Icon name="check" size={14} />{/if}</span>Только с результатами
		</button>
	</div>

	{#if found.length}
		<p class="count" aria-live="polite">{found.length} {plural(found.length, ['турнир', 'турнира', 'турниров'])}</p>
		{#each groups as g (g.key)}
			<section class="month" aria-labelledby="m-{g.key}">
				<h2 id="m-{g.key}">{g.label}</h2>
				<ul>
					{#each g.items as e (e.id)}
						<li transition:slide={{ duration: reduce ? 0 : 200, easing: cubicOut }} data-vt="ev" style:--vt="ev-{e.id}">
							<a class="row press" href={resolve('/t/[id]', { id: e.id })} style:--mark={sportColor(e.sport)}>
								<span class="d">{formatDates(e.start, e.end)}</span>
								<span class="n">{e.name}</span>
								<span class="m">{e.online ? 'Онлайн' : e.city}{#if e.formats.length}, {e.formats.join(' и ').toLowerCase()}{/if}</span>
							</a>
							{#if e.resultsUrl}
								<a class="res press" href={e.resultsUrl} target="_blank" rel="noopener" aria-label="Результаты: {e.name}">Результаты<Icon name="external" size={16} /></a>
							{/if}
						</li>
					{/each}
				</ul>
			</section>
		{/each}
		{#if found.length > limit}
			<button type="button" class="more press" onclick={() => animateChange(() => (limit += 60))}>
				Показать ещё {Math.min(60, found.length - limit)}
			</button>
		{/if}
	{:else}
		<div class="empty">
			<p>{q.trim() ? `По запросу «${q.trim()}» ничего не нашлось.` : 'Пока пусто.'}</p>
			{#if !all}<button type="button" class="link" onclick={toggleAll}>Искать среди всех прошедших, без результатов тоже</button>{/if}
		</div>
	{/if}
</section>

<style>
	.archive {
		padding-block: var(--sp-5) var(--sp-7);
	}
	h1 {
		padding-bottom: var(--sp-3);
		border-bottom: var(--rule-bold);
		font-size: var(--fs-2xl);
		line-height: 1;
	}
	.lead {
		margin-top: var(--sp-2);
		font-family: var(--font-serif);
		font-style: italic;
		color: var(--text);
	}
	.tools {
		display: flex;
		flex-wrap: wrap;
		gap: var(--sp-2) var(--sp-4);
		align-items: center;
		margin-top: var(--sp-4);
	}
	.tools > :global(.search) {
		flex: 1 1 260px;
		max-width: 480px;
	}
	.switch {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 0;
		border: 0;
		background: none;
		color: var(--ink);
		font-size: var(--fs-sm);
		font-weight: 700;
		cursor: pointer;
	}
	.box {
		display: grid;
		place-items: center;
		width: 20px;
		height: 20px;
		border: 2px solid var(--ink);
		color: var(--paper);
		transition: background-color var(--dur-fast);
	}
	.switch[aria-pressed='true'] .box {
		background: var(--ink);
	}
	.count {
		margin-top: var(--sp-4);
		font-size: var(--fs-sm);
		color: var(--muted);
	}
	.month {
		margin-top: var(--sp-5);
	}
	.month h2 {
		padding-bottom: var(--sp-2);
		border-bottom: var(--rule-bold);
		font-size: var(--fs-lg);
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
		border-bottom: var(--rule-thin);
	}
	.row {
		flex: 1;
		display: grid;
		gap: 2px;
		min-width: 0;
		padding: var(--sp-3) 0 var(--sp-3) var(--sp-3);
		border-left: 4px solid var(--mark);
		color: var(--ink);
		text-decoration: none;
		transition: background-color var(--dur-fast);
	}
	.row:hover {
		background: var(--gray);
	}
	.d {
		font-family: var(--font-serif);
		font-style: italic;
		font-size: var(--fs-sm);
		color: var(--muted);
	}
	.n {
		font-weight: 700;
		line-height: 1.25;
		overflow-wrap: anywhere;
	}
	.m {
		font-size: var(--fs-sm);
		color: var(--text);
	}
	.res {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		flex: none;
		height: 36px;
		padding: 0 var(--sp-3);
		border: 1px solid var(--ink);
		color: var(--ink);
		font-size: var(--fs-sm);
		font-weight: 700;
		text-decoration: none;
		transition:
			background-color var(--dur-fast),
			color var(--dur-fast);
	}
	.res:hover {
		background: var(--ink);
		color: var(--paper);
	}
	.more {
		display: block;
		width: 100%;
		max-width: 360px;
		height: 44px;
		margin: var(--sp-5) auto 0;
		border: 1px solid var(--rule);
		background: var(--paper);
		font-weight: 700;
		cursor: pointer;
	}
	.empty {
		margin-top: var(--sp-5);
		padding: var(--sp-5);
		background: var(--gray);
	}
	.link {
		margin-top: var(--sp-2);
		padding: 0;
		border: 0;
		background: none;
		color: var(--red);
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 3px;
		cursor: pointer;
	}
</style>
