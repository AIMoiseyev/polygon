<script lang="ts">
	/** Группа стартов: «Эти выходные», «Январь». Заголовок прилипает при прокрутке. */
	import { plural, type EventSummary, type TimelineGroup } from '#lib/events.ts';
	import EventRow from './EventRow.svelte';
	import EventPoster from './EventPoster.svelte';
	import type { View } from '#lib/filter-state.svelte.ts';
	import { animateChange, eventVt } from '#lib/motion/view-change.ts';

	let {
		group,
		day,
		view = 'list',
		limit = 6
	}: { group: TimelineGroup<EventSummary>; day: string; view?: View; limit?: number } = $props();

	let expanded = $state(false);
	// Если скрывать почти нечего, показываем всё сразу
	const collapsible = $derived(group.items.length > limit + 1);
	const visible = $derived(collapsible && !expanded ? group.items.slice(0, limit - 1) : group.items);
	const hidden = $derived(group.items.length - visible.length);
</script>

<section class="group" id={group.id} data-kind={group.kind} aria-labelledby="{group.id}-title">
	<header class="head" data-vt="head" style:--vt={group.id}>
		<h2 id="{group.id}-title">{group.title}</h2>
		<span class="sub">{group.sub}</span>
		<span class="count">{group.items.length} {plural(group.items.length, ['старт', 'старта', 'стартов'])}</span>
	</header>

	<ul class={view}>
		{#each visible as event (event.id)}
			<li data-vt="ev" style:--vt={eventVt(event.id)}>
				{#if view === 'poster'}
					<EventPoster {event} {day} />
				{:else}
					<EventRow {event} {day} ongoing={group.kind === 'ongoing'} />
				{/if}
			</li>
		{/each}
	</ul>

	{#if collapsible}
		<button class="more press" onclick={() => animateChange(() => (expanded = !expanded))} aria-expanded={expanded}>
			{expanded ? 'Свернуть' : `Показать ещё ${hidden} ${plural(hidden, ['старт', 'старта', 'стартов'])}`}
		</button>
	{/if}
</section>

<style>
	.group {
		scroll-margin-top: var(--stick-top);
	}
	.group + :global(.group) {
		margin-top: var(--sp-5);
	}
	/* Телефон: «Эти выходные ··· 10 стартов» в строку, даты под ними */
	.head {
		position: sticky;
		top: var(--stick-top);
		z-index: 5;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		grid-template-areas: 'title count' 'sub sub';
		align-items: baseline;
		gap: 0 var(--sp-3);
		padding: var(--sp-3) 0 var(--sp-2);
		background: var(--paper);
		border-bottom: var(--rule-bold);
	}
	h2 {
		grid-area: title;
		font-size: 1.5rem;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.group[data-kind='ongoing'] h2 {
		font-size: var(--fs-lg);
	}
	.sub {
		grid-area: sub;
		font-family: var(--font-serif);
		font-style: italic;
		color: var(--muted);
	}
	.count {
		grid-area: count;
		font-size: var(--fs-sm);
		color: var(--muted);
		white-space: nowrap;
	}
	@media (min-width: 720px) {
		.head {
			grid-template-columns: auto minmax(0, 1fr) auto;
			grid-template-areas: 'title sub count';
			gap: var(--sp-3);
		}
		h2 {
			font-size: var(--fs-xl);
		}
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.list li + li {
		border-top: var(--rule-thin);
	}
	/* Афиша: 2 колонки на телефоне, 3 — на компьютере */
	.poster {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--sp-4) var(--sp-3);
		padding-top: var(--sp-3);
	}
	@media (min-width: 720px) {
		.poster {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: var(--sp-5) var(--sp-4);
		}
	}
	.more {
		width: 100%;
		padding: var(--sp-3);
		border: 0;
		border-top: var(--rule-thin);
		background: var(--gray);
		font-weight: 700;
		cursor: pointer;
	}
	.more:hover {
		color: var(--red);
	}
</style>
