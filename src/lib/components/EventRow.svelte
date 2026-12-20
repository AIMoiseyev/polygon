<script lang="ts">
	/**
	 * Строка турнира. Справа — один главный факт: срочная запись, закрытый приём или взнос.
	 * Цвет полосы слева — вид спорта.
	 */
	import {
		dayOfMonth,
		daysUntil,
		regStatus,
		shortDate,
		sportColor,
		weekdayShort,
		type EventSummary
	} from '#lib/events.ts';
	import { resolve } from '$app/paths';
	import { eventImage } from '#lib/images.ts';
	import SaveButton from './SaveButton.svelte';

	let { event: e, day, ongoing = false }: { event: EventSummary; day: string; ongoing?: boolean } = $props();

	const status = $derived(regStatus(e, day));
	const left = $derived(e.regDeadline ? daysUntil(e.regDeadline, day) : null);
	const thumb = $derived(eventImage(e, 's'));
	const multiDay = $derived(e.start !== e.end && e.start.slice(0, 7) === e.end.slice(0, 7));
	const href = $derived(resolve('/t/[id]', { id: e.id }));
</script>

<!-- Закладка — рядом со ссылкой, а не внутри: кнопку нельзя вкладывать в <a> -->
<div class="item">
<a class="row press" {href} style:--mark={sportColor(e.sport)}>
	<span class="date" aria-hidden="true">
		{#if ongoing}
			<b class="small">до {dayOfMonth(e.end)}</b><small>{shortDate(e.end).split(' ')[1]}</small>
		{:else}
			<b class:small={multiDay}>{dayOfMonth(e.start)}{multiDay ? `–${dayOfMonth(e.end)}` : ''}</b>
			<small>{weekdayShort(e.start)}</small>
		{/if}
	</span>

	{#if thumb}
		<img class="thumb" data-thumb={e.id} src={thumb.src} style:background-color={thumb.color} alt="" width="56" height="56" loading="lazy" decoding="async" referrerpolicy="no-referrer" />
	{:else}
		<span class="thumb empty" data-thumb={e.id} aria-hidden="true">{e.name.charAt(0)}</span>
	{/if}

	<span class="main">
		<span class="name">{e.name}</span>
		<span class="meta">
			{e.online ? 'Онлайн' : e.city}{#if e.formats.length}, {e.formats.join(' и ').toLowerCase()}{/if}
		</span>
		{#if e.levels.length}
			<span class="levels">{e.levels.join(', ')}</span>
		{/if}
	</span>

	<span class="fact">
		{#if status === 'closing' && left !== null}
			<span class="urgent">{left === 0 ? 'Запись до сегодня' : `Запись до ${shortDate(e.regDeadline!)}`}</span>
		{:else if status === 'closed'}
			<span class="closed">Приём завершён</span>
		{:else}
			<span class:muted={!e.feeShort}>{e.feeShort ?? 'Взнос в описании'}</span>
		{/if}
	</span>
	<span class="visually-hidden">— {e.start}, {e.sport}</span>
</a>
<span class="save-slot"><SaveButton id={e.id} name={e.name} /></span>
</div>

<style>
	.item {
		position: relative;
	}
	.save-slot {
		position: absolute;
		top: var(--sp-1);
		right: 0;
	}
	.row {
		display: grid;
		grid-template-columns: 2.5rem 48px minmax(0, 1fr);
		grid-template-areas:
			'date thumb main'
			'date thumb fact';
		column-gap: var(--sp-3);
		row-gap: var(--sp-1);
		align-items: start;
		padding: var(--sp-3) 40px var(--sp-3) var(--sp-2);
		border-left: 4px solid var(--mark);
		text-decoration: none;
		background: var(--paper);
		transition:
			background var(--dur-fast),
			transform var(--dur-fast) var(--ease-out);
	}
	.row:hover {
		background: var(--gray);
	}
	.row:hover .name {
		color: var(--red);
	}

	.date {
		grid-area: date;
		display: flex;
		flex-direction: column;
		align-items: center;
		line-height: 1;
		padding-top: 2px;
	}
	.date b {
		font-family: var(--font-display);
		font-size: 1.75rem;
		font-weight: 600;
	}
	.date b.small {
		font-size: 1.05rem;
		white-space: nowrap;
	}
	.date small {
		margin-top: 4px;
		font-size: var(--fs-xs);
		color: var(--muted);
	}

	.thumb {
		grid-area: thumb;
		width: 48px;
		height: 48px;
		object-fit: cover;
		background: var(--gray);
		border: var(--rule-thin);
	}
	.thumb.empty {
		display: grid;
		place-items: center;
		background: var(--red);
		border-color: var(--red);
		color: var(--paper);
		font-family: var(--font-display);
		font-size: 1.4rem;
		font-weight: 700;
	}

	.main {
		grid-area: main;
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.name {
		font-weight: 700;
		font-size: var(--fs-md);
		line-height: 1.25;
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
		transition: color var(--dur-fast);
	}
	.meta {
		font-size: var(--fs-sm);
		color: var(--text);
	}
	.levels {
		font-size: var(--fs-xs);
		color: var(--muted);
	}

	.fact {
		grid-area: fact;
		font-size: var(--fs-sm);
		font-weight: 700;
	}
	.urgent {
		display: inline-block;
		padding: 2px 6px;
		background: var(--red);
		color: var(--paper);
	}
	.closed,
	.muted {
		color: var(--muted);
		font-weight: 400;
	}

	@media (min-width: 720px) {
		.row {
			grid-template-columns: 3.5rem 56px minmax(0, 1fr) 11rem;
			grid-template-areas: 'date thumb main fact';
			column-gap: var(--sp-4);
			align-items: center;
			padding-block: var(--sp-3);
		}
		.date b {
			font-size: 2.25rem;
		}
		.date b.small {
			font-size: 1.35rem;
		}
		.thumb {
			width: 56px;
			height: 56px;
		}
		.name {
			font-size: 1.0625rem;
		}
		.fact {
			text-align: right;
		}
		.row {
			padding-right: 48px;
		}
		.save-slot {
			top: 50%;
			right: var(--sp-1);
			translate: 0 -50%;
		}
	}
</style>
