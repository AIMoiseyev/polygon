<script lang="ts">
	/**
	 * Сравнение 2–3 стартов: /favorites/compare/?ids=a,b,c — ссылкой можно поделиться.
	 * Одинаковые строки приглушены, чтобы были видны различия; лучший взнос и ближайший старт отмечены.
	 */
	import { onMount } from 'svelte';
	import { fade } from 'svelte/transition';
	import { replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { loadAllEvents } from '#lib/all-events.ts';
	import { daysUntil, plural, regStatus, shortDate, sportColor, today, type EventSummary } from '#lib/events.ts';
	import { cityLine, datesWithYear, startStatus } from '#lib/event-card.ts';
	import { eventImage } from '#lib/images.ts';
	import { animateChange } from '#lib/motion/view-change.ts';
	import { COMPARE_MAX } from '#lib/favorites.svelte.ts';
	import Icon from '#lib/components/Icon.svelte';
	import SaveButton from '#lib/components/SaveButton.svelte';

	const day = today();
	let events = $state<EventSummary[] | null>(null);
	let failed = $state(false);

	onMount(async () => {
		// Страница собрана заранее, поэтому ids читаем из адреса уже в браузере
		const ids = (new URLSearchParams(location.search).get('ids') ?? '').split(',').filter(Boolean).slice(0, COMPARE_MAX);
		try {
			const all = await loadAllEvents();
			events = ids.map((id) => all.get(id)).filter((e) => !!e);
		} catch {
			failed = true;
		}
	});

	function drop(id: string) {
		animateChange(() => {
			events = events!.filter((e) => e.id !== id);
			replaceState(`${resolve('/favorites/compare')}?ids=${events.map((e) => e.id).join(',')}`, {});
		});
	}

	const feeValue = (e: EventSummary) => {
		const n = Number(e.feeShort?.replace(/[^\d]/g, ''));
		return n > 0 ? n : null;
	};

	function deadline(e: EventSummary) {
		const status = regStatus(e, day);
		if (status === 'closed') return 'Приём завершён';
		if (!e.regDeadline) return '—';
		const left = daysUntil(e.regDeadline, day);
		return `до ${shortDate(e.regDeadline)}, ${left === 0 ? 'последний день' : `${left} ${plural(left, ['день', 'дня', 'дней'])}`}`;
	}

	type Row = { label: string; values: string[]; best?: number; bestNote?: string };

	const rows = $derived.by((): Row[] => {
		if (!events || events.length < 2) return [];
		const list = events;
		const fees = list.map(feeValue);
		const known = fees.filter((f) => f !== null);
		const minFee = known.length >= 2 ? Math.min(...known) : null;
		const cheapest = minFee !== null && known.filter((f) => f === minFee).length === 1 ? fees.indexOf(minFee) : -1;
		const upcoming = list.map((e) => (e.end >= day ? e.start : null));
		const firstStart = upcoming.filter((s) => s !== null).sort()[0];
		const soonest = upcoming.filter((s) => s === firstStart).length === 1 ? upcoming.indexOf(firstStart ?? '') : -1;
		return [
			{ label: 'Даты', values: list.map((e) => datesWithYear(e)), best: soonest, bestNote: 'раньше всех' },
			{ label: 'До старта', values: list.map((e) => startStatus(e, day).text) },
			{ label: 'Город', values: list.map((e) => cityLine(e)) },
			{ label: 'Вид спорта', values: list.map((e) => e.sport) },
			{ label: 'Формат', values: list.map((e) => e.formats.join(', ') || '—') },
			{ label: 'Уровни', values: list.map((e) => e.levels.join(', ') || '—') },
			{ label: 'Взнос', values: list.map((e) => e.feeShort ?? 'В описании'), best: cheapest, bestNote: 'дешевле' },
			{ label: 'Запись', values: list.map(deadline) },
			{ label: 'Организатор', values: list.map((e) => e.organizer ?? '—') }
		];
	});
</script>

<svelte:head><title>Сравнение стартов — Полигон</title></svelte:head>

<section class="wrap cmp">
	<a class="back" href={resolve('/favorites')}><Icon name="back" size={18} />Избранное</a>
	<h1>Сравнение</h1>

	{#if failed}
		<p class="note">Не удалось загрузить турниры — похоже, нет сети.</p>
	{:else if events && events.length < 2}
		<div class="note" in:fade>
			<p>Для сравнения нужно хотя бы два старта.</p>
			<a class="go press" href={resolve('/favorites')}>Выбрать в избранном</a>
		</div>
	{:else if events}
		<div class="scroll" in:fade={{ duration: 200 }}>
			<table style:--n={events.length}>
				<thead>
					<tr>
						<td></td>
						{#each events as e (e.id)}
							{@const img = eventImage(e, 's')}
							<th scope="col" data-vt="ev" style:--vt="cmp-{e.id}" style:--mark={sportColor(e.sport)}>
								<div class="ev">
									{#if img}
										<img src={img.src} style:background-color={img.color} alt="" width="56" height="56" referrerpolicy="no-referrer" />
									{:else}
										<span class="ph" aria-hidden="true">{e.name.charAt(0)}</span>
									{/if}
									<a href={resolve('/t/[id]', { id: e.id })}>{e.name}</a>
									<span class="tools">
										<SaveButton id={e.id} name={e.name} />
										<button type="button" class="drop" aria-label="Убрать из сравнения: {e.name}" onclick={() => drop(e.id)}>
											<Icon name="close" size={18} />
										</button>
									</span>
								</div>
							</th>
						{/each}
					</tr>
				</thead>
				<tbody>
					{#each rows as row (row.label)}
						{@const same = row.values.every((v) => v === row.values[0])}
						<tr class:same>
							<th scope="row">{row.label}{#if same}<small>одинаково</small>{/if}</th>
							{#each row.values as value, i (events[i].id)}
								<td class:best={row.best === i}>
									{value}
									{#if row.best === i}<span class="tag">{row.bestNote}</span>{/if}
								</td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<div class="skeleton" aria-label="Загрузка"></div>
	{/if}
</section>

<style>
	.cmp {
		padding-block: var(--sp-4) var(--sp-7);
	}
	.back {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		color: var(--muted);
		text-decoration: none;
		font-size: var(--fs-sm);
		transition: color var(--dur-fast);
	}
	.back:hover {
		color: var(--ink);
	}
	h1 {
		margin-top: var(--sp-2);
		padding-bottom: var(--sp-3);
		border-bottom: var(--rule-bold);
		font-size: var(--fs-2xl);
		line-height: 1;
	}

	/* Телефон: таблица прокручивается вбок, подписи строк остаются на месте */
	.scroll {
		overflow-x: auto;
		overscroll-behavior-x: contain;
	}
	table {
		width: 100%;
		min-width: calc(5.5rem + var(--n) * 135px); /* два старта помещаются в 390px без прокрутки */
		border-collapse: collapse;
		table-layout: fixed;
		font-size: var(--fs-sm);
	}
	thead td,
	tbody th {
		position: sticky;
		left: 0;
		z-index: 1;
		width: 5.5rem;
		background: var(--paper);
	}
	thead th {
		padding: var(--sp-3) var(--sp-2);
		vertical-align: top;
		text-align: left;
		box-shadow: inset 0 4px var(--mark); /* полоса вида спорта; border в таблице «слипается» с соседями */
	}
	.ev {
		display: grid;
		gap: var(--sp-2);
	}
	.ev img,
	.ph {
		width: 56px;
		height: 56px;
		object-fit: cover;
	}
	.ph {
		display: grid;
		place-items: center;
		background: var(--red);
		color: var(--paper);
		font-family: var(--font-display);
		font-size: 1.5rem;
		font-weight: 700;
	}
	.ev a {
		font-size: var(--fs-md);
		font-weight: 700;
		line-height: 1.25;
		text-decoration: none;
		display: -webkit-box;
		-webkit-line-clamp: 3;
		line-clamp: 3;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	.ev a:hover {
		color: var(--red);
	}
	.tools {
		display: flex;
		margin-left: -10px;
	}
	.drop {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border: 0;
		background: none;
		color: var(--muted);
		cursor: pointer;
		transition: color var(--dur-fast);
	}
	.drop:hover {
		color: var(--ink);
	}
	tbody tr {
		border-top: var(--rule-thin);
	}
	tbody th {
		padding: var(--sp-3) var(--sp-2) var(--sp-3) 0;
		text-align: left;
		vertical-align: top;
		font-weight: 400;
		color: var(--muted);
	}
	tbody th small {
		display: block;
		margin-top: 2px;
		font-size: 11px;
		font-family: var(--font-serif);
		font-style: italic;
	}
	tbody td {
		padding: var(--sp-3) var(--sp-2);
		vertical-align: top;
		font-weight: 700;
		color: var(--ink);
	}
	/* Одинаковое у всех — тише, различия — заметнее */
	.same td {
		font-weight: 400;
		color: var(--muted);
	}
	.tag {
		display: inline-block;
		margin-top: 4px;
		padding: 1px 6px;
		background: var(--red);
		color: var(--paper);
		font-size: 11px;
		font-weight: 700;
	}
	.best {
		color: var(--red);
	}
	.best .tag {
		display: table;
	}

	.note {
		margin-top: var(--sp-5);
		color: var(--muted);
	}
	.go {
		display: inline-flex;
		align-items: center;
		height: 44px;
		margin-top: var(--sp-3);
		padding: 0 var(--sp-5);
		background: var(--red);
		color: var(--paper);
		font-weight: 700;
		text-decoration: none;
	}
	.skeleton {
		height: 320px;
		margin-top: var(--sp-4);
		background: var(--gray);
	}
	@media (min-width: 720px) {
		thead td,
		tbody th {
			width: 10rem;
		}
		table {
			font-size: var(--fs-md);
		}
	}
</style>
