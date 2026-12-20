<script lang="ts">
	/** Старты дня или месяца в календаре — компактно, чтобы помещались в колонку рядом с сеткой. */
	import { slide } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { resolve } from '$app/paths';
	import { dayOfMonth, daysUntil, regStatus, shortDate, sportColor, type EventSummary } from '#lib/events.ts';
	import { plan } from '#lib/plan.svelte.ts';

	let { events, day, reduce = false }: { events: EventSummary[]; day: string; reduce?: boolean } = $props();

	const when = (e: EventSummary) => {
		const [d, m] = shortDate(e.start).split(' ');
		if (e.start === e.end) return { d: String(dayOfMonth(e.start)), m };
		if (e.start.slice(0, 7) === e.end.slice(0, 7)) return { d: `${d}–${dayOfMonth(e.end)}`, m };
		return { d: `${d} ${m}`, m: `– ${shortDate(e.end)}` };
	};
	const fact = (e: EventSummary) => {
		const s = regStatus(e, day);
		if (s === 'closing' && e.regDeadline)
			return { text: daysUntil(e.regDeadline, day) === 0 ? 'Запись до сегодня' : `Запись до ${shortDate(e.regDeadline)}`, tone: 'urgent' };
		if (s === 'closed') return { text: e.start <= day ? 'Идёт' : 'Приём завершён', tone: 'muted' };
		return { text: e.feeShort ?? '', tone: '' };
	};
</script>

<ul class="list">
	{#each events as e (e.id)}
		{@const w = when(e)}
		{@const f = fact(e)}
		<li transition:slide={{ duration: reduce ? 0 : 200, easing: cubicOut }}>
			<a class="it press" href={resolve('/t/[id]', { id: e.id })} style:--mark={sportColor(e.sport)}>
				<span class="d"><b>{w.d}</b><small>{w.m}</small></span>
				<span class="t">
					<span class="n">{e.name}</span>
					<span class="m">{e.online ? 'Онлайн' : e.city}{#if e.formats.length}, {e.formats.join(' и ').toLowerCase()}{/if}</span>
					{#if plan.has(e.id) || f.text}
						<span class="tags">
							{#if plan.has(e.id)}<span class="own">Вы участвуете</span>{/if}
							{#if f.text}<span class={f.tone}>{f.text}</span>{/if}
						</span>
					{/if}
				</span>
			</a>
		</li>
	{/each}
</ul>

<style>
	.list {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li + li {
		border-top: var(--rule-thin);
	}
	.it {
		display: grid;
		grid-template-columns: 4.25rem minmax(0, 1fr);
		gap: var(--sp-3);
		padding: var(--sp-3) var(--sp-2) var(--sp-3) 0;
		border-left: 4px solid var(--mark);
		color: var(--ink);
		text-decoration: none;
		transition: background-color var(--dur-fast);
	}
	.it:hover {
		background: var(--gray);
	}
	.d {
		display: grid;
		justify-items: center;
		align-content: start;
		text-align: center;
	}
	.d b {
		font-family: var(--font-display);
		font-size: var(--fs-lg);
		font-weight: 600;
		line-height: 1.1;
	}
	.d small {
		font-size: var(--fs-xs);
		color: var(--muted);
	}
	.t {
		display: grid;
		gap: 2px;
		min-width: 0;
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
	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 8px;
		margin-top: 2px;
		font-size: var(--fs-xs);
		font-weight: 700;
	}
	.urgent {
		color: var(--red);
	}
	.muted {
		color: var(--muted);
		font-weight: 400;
	}
	.own {
		padding: 0 5px;
		background: var(--ink);
		color: var(--paper);
	}
</style>
