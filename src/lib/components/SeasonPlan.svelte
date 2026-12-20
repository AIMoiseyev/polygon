<script lang="ts">
	/**
	 * «Мои старты»: ближайший — крупно, с отсчётом дней; дальше впереди по датам, ниже — прошедшие.
	 * Наполняется кнопкой «Я участвую» в карточке турнира.
	 */
	import { slide } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { resolve } from '$app/paths';
	import { plan } from '#lib/plan.svelte.ts';
	import { daysUntil, formatDates, plural, sportColor, type EventSummary } from '#lib/events.ts';
	import { countUp } from '#lib/motion/count-up.ts';
	import EventRow from './EventRow.svelte';

	let { all, day, reduce = false }: { all: Map<string, EventSummary> | null; day: string; reduce?: boolean } = $props();

	const mine = $derived(all ? plan.list.map((s) => all!.get(s.id)).filter((e) => !!e) : []);
	const ahead = $derived(mine.filter((e) => e.end >= day).sort((a, b) => a.start.localeCompare(b.start)));
	const past = $derived(mine.filter((e) => e.end < day).sort((a, b) => b.start.localeCompare(a.start)));
	const next = $derived(ahead[0]);
	const left = $derived(next ? daysUntil(next.start, day) : 0);
	const motion = $derived({ duration: reduce ? 0 : 240, easing: cubicOut });
</script>

<section class="plan" aria-labelledby="plan-title">
	<h2 id="plan-title">Мои старты{#if ahead.length}<span class="count">{ahead.length}</span>{/if}</h2>

	{#if !all && plan.count}
		<div class="skeleton" aria-label="Загрузка"></div>
	{:else if !plan.count}
		<p class="empty">
			Отметьте «Я участвую» в карточке турнира — старт появится здесь, с отсчётом дней до него.
			<a href={resolve('/')}>Выбрать старт</a>
		</p>
	{:else}
		{#if next}
			{#key next.id}
				<a class="next press" href={resolve('/t/[id]', { id: next.id })} style:--mark={sportColor(next.sport)}>
					<span class="days">
						{#if left > 0}
							<b {@attach countUp(700)}>{left}</b><small>{plural(left, ['день', 'дня', 'дней'])}</small>
						{:else}
							<b class="now">{left === 0 ? 'Сегодня' : 'Идёт'}</b>
						{/if}
					</span>
					<span class="what">
						<small>{left > 0 ? 'до ближайшего старта' : 'ваш старт'}</small>
						<span class="name">{next.name}</span>
						<span class="meta">{formatDates(next.start, next.end)}, {next.online ? 'онлайн' : next.city}</span>
					</span>
				</a>
			{/key}
		{/if}

		{#if ahead.length > 1}
			<ul class="list">
				{#each ahead.slice(1) as e (e.id)}
					<li transition:slide={motion}><EventRow event={e} {day} ongoing={e.start < day} /></li>
				{/each}
			</ul>
		{:else if !ahead.length}
			<p class="empty">Впереди стартов нет. <a href={resolve('/')}>Выбрать следующий</a></p>
		{/if}

		{#if past.length}
			<h3>Прошли<span class="count">{past.length}</span></h3>
			<ul class="list past">
				{#each past as e (e.id)}
					<li transition:slide={motion}><EventRow event={e} {day} /></li>
				{/each}
			</ul>
		{/if}
	{/if}
</section>

<style>
	h2,
	h3 {
		display: flex;
		align-items: baseline;
		gap: var(--sp-2);
		padding-bottom: var(--sp-2);
		border-bottom: var(--rule-bold);
		font-size: var(--fs-xl);
	}
	h3 {
		margin-top: var(--sp-5);
		border-bottom: var(--rule-thin);
		font-size: var(--fs-lg);
		color: var(--muted);
	}
	.count {
		font-family: var(--font-body);
		font-size: var(--fs-sm);
		font-weight: 700;
		color: var(--red);
	}
	.empty {
		margin-top: var(--sp-3);
		max-width: 52ch;
		color: var(--text);
	}
	.empty a {
		display: inline-block;
		margin-top: var(--sp-1);
		color: var(--ink);
		font-weight: 700;
		text-decoration-color: var(--red);
		text-underline-offset: 3px;
	}
	.skeleton {
		height: 120px;
		margin-top: var(--sp-3);
		background: var(--gray);
	}

	/* Ближайший старт: тёмная плашка с отсчётом — как шапка карточки турнира */
	.next {
		display: grid;
		grid-template-columns: auto 1fr;
		align-items: center;
		gap: var(--sp-4);
		margin-top: var(--sp-3);
		padding: var(--sp-4);
		background: var(--ink);
		border-left: 6px solid var(--mark);
		color: var(--paper);
		text-decoration: none;
		animation: next-in var(--dur-slow, 400ms) var(--ease-out) both;
	}
	@keyframes next-in {
		from {
			opacity: 0;
			transform: translateY(6px);
		}
	}
	.days {
		display: grid;
		justify-items: center;
		min-width: 4.5rem;
	}
	.days b {
		font-family: var(--font-display);
		font-size: 3.25rem;
		font-weight: 700;
		line-height: 0.9;
		font-variant-numeric: tabular-nums;
	}
	.days b.now {
		font-size: var(--fs-xl);
		color: var(--red);
	}
	.days small {
		font-size: var(--fs-xs);
		color: #bdbdbd;
	}
	.what {
		display: grid;
		gap: 2px;
		min-width: 0;
	}
	.what small {
		font-size: var(--fs-xs);
		color: #bdbdbd;
	}
	.name {
		font-family: var(--font-display);
		font-size: var(--fs-lg);
		font-weight: 600;
		text-transform: uppercase;
		line-height: 1.1;
		overflow-wrap: anywhere;
	}
	.meta {
		font-family: var(--font-serif);
		font-style: italic;
		color: #e5e5e5;
	}

	.list {
		margin: var(--sp-2) 0 0;
		padding: 0;
		list-style: none;
	}
	.list li + li {
		border-top: var(--rule-thin);
	}
	.past {
		filter: grayscale(1);
		opacity: 0.75;
	}
	@media (prefers-reduced-motion: reduce) {
		.next {
			animation: none;
		}
	}
</style>
