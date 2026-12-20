<script lang="ts">
	/** Карточка афиши: постер, дата плашкой как стартовый номер, главное под постером. */
	import { resolve } from '$app/paths';
	import { dayOfMonth, daysUntil, regStatus, shortDate, sportColor, type EventSummary } from '#lib/events.ts';
	import { eventImage } from '#lib/images.ts';
	import SaveButton from './SaveButton.svelte';

	let { event: e, day }: { event: EventSummary; day: string } = $props();

	const status = $derived(regStatus(e, day));
	const left = $derived(e.regDeadline ? daysUntil(e.regDeadline, day) : null);
	const img = $derived(eventImage(e, 'm'));
	const sameMonth = $derived(e.start.slice(0, 7) === e.end.slice(0, 7));
	const href = $derived(resolve('/t/[id]', { id: e.id }));
</script>

<div class="item">
<a class="poster press" {href} style:--mark={sportColor(e.sport)}>
	<span class="art" data-thumb={e.id} style:background-color={img?.color}>
		{#if img}
			<img src={img.src} alt="" width="240" height="240" loading="lazy" decoding="async" referrerpolicy="no-referrer" />
		{:else}
			<span class="empty" aria-hidden="true">{e.name.charAt(0)}</span>
		{/if}
		<span class="bib" aria-hidden="true">
			<b>{dayOfMonth(e.start)}{e.start !== e.end && sameMonth ? `–${dayOfMonth(e.end)}` : ''}</b>
			<small>{shortDate(e.start).split(' ')[1]}</small>
		</span>
	</span>
	<span class="body">
		<span class="name">{e.name}</span>
		<span class="meta">{e.online ? 'Онлайн' : e.city}</span>
		<span class="fact">
			{#if status === 'closing' && left !== null}
				<span class="urgent">Запись до {shortDate(e.regDeadline!)}</span>
			{:else if status === 'closed'}
				<span class="muted">Приём завершён</span>
			{:else}
				<span class:muted={!e.feeShort}>{e.feeShort ?? 'Взнос в описании'}</span>
			{/if}
		</span>
	</span>
	<span class="visually-hidden">— {e.start}, {e.sport}</span>
</a>
<span class="save-slot"><SaveButton id={e.id} name={e.name} variant="overlay" /></span>
</div>

<style>
	.item {
		position: relative;
		height: 100%;
	}
	/* Закладка в правом верхнем углу афиши (под полосой вида спорта) */
	.save-slot {
		position: absolute;
		top: calc(4px + var(--sp-2));
		right: var(--sp-2);
	}
	.poster {
		display: flex;
		flex-direction: column;
		height: 100%;
		background: var(--paper);
		border-top: 4px solid var(--mark);
		text-decoration: none;
		transition: transform var(--dur-fast) var(--ease-out);
	}
	.art {
		position: relative;
		display: block;
		aspect-ratio: 1;
		overflow: hidden;
		background: var(--gray);
	}
	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: transform var(--dur-slow) var(--ease-out);
	}
	.poster:hover img {
		transform: scale(1.04);
	}
	.empty {
		display: grid;
		place-items: center;
		height: 100%;
		background: var(--red);
		color: var(--paper);
		font-family: var(--font-display);
		font-size: 4rem;
		font-weight: 700;
	}
	/* Дата плашкой — как стартовый номер на майке */
	.bib {
		position: absolute;
		left: 0;
		bottom: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		min-width: 3.25rem;
		padding: 4px 8px 5px;
		background: var(--red);
		color: var(--paper);
		line-height: 1;
	}
	.bib b {
		font-family: var(--font-display);
		font-size: 1.6rem;
		font-weight: 700;
	}
	.bib small {
		font-size: 11px;
		font-weight: 700;
		text-transform: uppercase;
		margin-top: 2px;
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: var(--sp-2) 0 var(--sp-3);
	}
	.name {
		font-weight: 700;
		line-height: 1.25;
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	.poster:hover .name {
		color: var(--red);
	}
	.meta {
		font-size: var(--fs-sm);
		color: var(--text);
	}
	.fact {
		margin-top: auto;
		padding-top: var(--sp-1);
		font-size: var(--fs-sm);
		font-weight: 700;
	}
	.urgent {
		padding: 1px 5px;
		background: var(--red);
		color: var(--paper);
	}
	.muted {
		color: var(--muted);
		font-weight: 400;
	}
</style>
