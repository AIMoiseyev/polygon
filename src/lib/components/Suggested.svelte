<script lang="ts">
	/** «Подходит вам»: ближайшие старты в городе из профиля (и онлайн) для выбранного уровня. */
	import { resolve } from '$app/paths';
	import { plan } from '#lib/plan.svelte.ts';
	import { profile } from '#lib/profile.svelte.ts';
	import { LEVELS } from '#lib/filters.ts';
	import { suggest, wishQuery } from '#lib/suggest.ts';
	import type { EventSummary } from '#lib/events.ts';
	import EventRow from './EventRow.svelte';

	let { all, day }: { all: Map<string, EventSummary> | null; day: string } = $props();

	const wish = $derived(profile.data ? { city: profile.data.city, level: profile.data.level } : null);
	const picked = $derived(
		all && wish ? suggest([...all.values()], wish, day, new Set(plan.list.map((s) => s.id))) : []
	);
	const levelLabel = $derived(LEVELS.find((l) => l.slug === wish?.level)?.label.toLowerCase());
	const about = $derived(
		[wish?.city.trim() ? `${wish.city.trim()} и онлайн` : '', levelLabel ? `уровень «${levelLabel}»` : '']
			.filter(Boolean)
			.join(', ')
	);
</script>

<section class="suggest" aria-labelledby="suggest-title">
	<h2 id="suggest-title">Подходит вам</h2>

	{#if !wish || (!all && (wish.city || wish.level))}
		<div class="skeleton" aria-label="Загрузка"></div>
	{:else if !wish.city.trim() && !wish.level}
		<p class="hint">Укажите город и уровень в <a href="#profile">профиле</a> — подберём ближайшие старты.</p>
	{:else}
		<p class="about">{about}</p>
		{#if picked.length}
			<ul class="list">
				{#each picked as e (e.id)}
					<li><EventRow event={e} {day} /></li>
				{/each}
			</ul>
		{:else}
			<p class="hint">Подходящих стартов впереди пока нет — загляните позже: календарь обновляется каждый день.</p>
		{/if}
		<a class="all" href={resolve('/') + wishQuery(wish)}>Все подходящие в календаре</a>
	{/if}
</section>

<style>
	h2 {
		padding-bottom: var(--sp-2);
		border-bottom: var(--rule-bold);
		font-size: var(--fs-xl);
	}
	.about {
		margin-top: var(--sp-2);
		font-family: var(--font-serif);
		font-style: italic;
		color: var(--text);
	}
	.hint {
		margin-top: var(--sp-3);
		max-width: 52ch;
		color: var(--text);
	}
	.hint a,
	.all {
		color: var(--ink);
		font-weight: 700;
		text-decoration-color: var(--red);
		text-underline-offset: 3px;
	}
	.all {
		display: inline-block;
		margin-top: var(--sp-3);
	}
	.skeleton {
		height: 160px;
		margin-top: var(--sp-3);
		background: var(--gray);
	}
	.list {
		margin: var(--sp-1) 0 0;
		padding: 0;
		list-style: none;
		border-bottom: var(--rule-thin);
	}
	.list li + li {
		border-top: var(--rule-thin);
	}
</style>
