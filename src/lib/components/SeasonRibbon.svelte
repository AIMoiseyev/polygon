<script lang="ts">
	/**
	 * Лента сезона: месяцы со столбиками по числу стартов.
	 * Нажатие — прокрутка к месяцу; при прокрутке списка подсвечивается текущий месяц.
	 * На телефоне — горизонтальная полоса под шапкой, на компьютере — вертикальная колонка.
	 */
	import { onMount } from 'svelte';
	import type { TimelineGroup } from '#lib/events.ts';

	let {
		counts,
		groups
	}: {
		counts: { key: string; count: number; label: string }[];
		groups: Pick<TimelineGroup<unknown>, 'id' | 'months'>[];
	} = $props();

	/** Все месяцы подряд, включая пустые: так видна настоящая форма сезона. */
	const months = $derived.by(() => {
		if (!counts.length) return [];
		const byKey = new Map(counts.map((c) => [c.key, c]));
		const names = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
		const out: { key: string; count: number; label: string; year: number }[] = [];
		let [y, m] = counts[0].key.split('-').map(Number);
		const last = counts.at(-1)!.key;
		for (;;) {
			const key = `${y}-${String(m).padStart(2, '0')}`;
			out.push({ key, count: byKey.get(key)?.count ?? 0, label: names[m - 1], year: y });
			if (key === last) break;
			[y, m] = m === 12 ? [y + 1, 1] : [y, m + 1];
		}
		return out;
	});
	const max = $derived(Math.max(1, ...counts.map((c) => c.count)));

	let active = $state('');
	let list: HTMLOListElement;
	let jumping = false; // пока едем к месяцу по нажатию, подсветку не трогаем

	const groupFor = (month: string) => groups.find((g) => g.months.includes(month));

	/** На какой высоте прилипают заголовки групп (px) — берём у самого заголовка. */
	function stickTop(): number {
		const head = document.querySelector('.group .head');
		return head ? parseFloat(getComputedStyle(head).top) || 0 : 0;
	}

	/** Докрутить полосу месяцев (телефон), чтобы активный был по центру. Мгновенно — не мешает прокрутке страницы. */
	function reveal(month: string) {
		const el = list.querySelector<HTMLElement>(`[data-month="${month}"]`);
		if (el && list.scrollWidth > list.clientWidth) {
			list.scrollLeft = el.offsetLeft - list.clientWidth / 2 + el.clientWidth / 2;
		}
	}

	function go(month: string) {
		const el = document.getElementById(groupFor(month)?.id ?? '');
		if (!el) return;
		active = month;
		reveal(month);
		jumping = true;
		const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		scrollTo({ top: el.getBoundingClientRect().top + scrollY - stickTop(), behavior: reduce ? 'auto' : 'smooth' });
		const done = () => (jumping = false);
		addEventListener('scrollend', done, { once: true });
		setTimeout(done, 1200); // запасной вариант для браузеров без scrollend
	}

	onMount(() => {
		// Какая группа сейчас под шапкой — тот месяц и подсвечиваем
		let frame = 0;
		const update = () => {
			frame = 0;
			if (jumping) return;
			const offset = stickTop() + 8;
			let current = groups[0];
			for (const g of groups) {
				const el = document.getElementById(g.id);
				if (el && el.getBoundingClientRect().top <= offset) current = g;
			}
			const month = current?.months[0] ?? '';
			if (month !== active) {
				active = month;
				reveal(month);
			}
		};
		const onScroll = () => (frame ||= requestAnimationFrame(update));
		update();
		addEventListener('scroll', onScroll, { passive: true });
		return () => removeEventListener('scroll', onScroll);
	});
</script>

<nav class="ribbon" aria-label="Сезон по месяцам">
	<ol bind:this={list}>
		{#each months as m, i (m.key)}
			<li>
				{#if i === 0 || m.label === 'Янв'}<span class="year">{m.year}</span>{/if}
				<button
					class="month press"
					data-month={m.key}
					disabled={!m.count}
					aria-current={active === m.key ? 'true' : undefined}
					aria-label="{m.label} {m.year}: {m.count || 'нет'} стартов"
					onclick={() => go(m.key)}
				>
					<span class="bar" style:--h={m.count / max}></span>
					<span class="label">{m.label}</span>
					<span class="n">{m.count || ''}</span>
				</button>
			</li>
		{/each}
	</ol>
</nav>

<style>
	.ribbon {
		background: var(--paper);
	}
	ol {
		display: flex;
		gap: 2px;
		margin: 0;
		padding: var(--sp-2) var(--gutter);
		list-style: none;
		overflow-x: auto;
		scrollbar-width: none;
		scroll-padding-inline: var(--gutter);
	}
	ol::-webkit-scrollbar {
		display: none;
	}
	li {
		position: relative;
		flex: 0 0 auto;
	}
	.year {
		position: absolute;
		top: -2px;
		left: 4px;
		font-size: 9px;
		color: var(--muted);
	}
	.month {
		display: grid;
		grid-template-rows: 28px auto;
		justify-items: center;
		align-items: end;
		gap: 3px;
		width: 44px;
		padding: 8px 0 4px;
		border: 0;
		background: none;
		cursor: pointer;
		color: var(--ink);
	}
	.month:disabled {
		cursor: default;
		color: var(--rule);
	}
	.bar {
		width: 10px;
		height: calc(3px + var(--h) * 25px);
		background: var(--ink);
		transform: skewX(-12deg);
		transition:
			background var(--dur-base),
			height var(--dur-base) var(--ease-out);
	}
	.month:disabled .bar {
		background: var(--rule);
		height: 2px;
	}
	.label {
		font-family: var(--font-display);
		font-size: 13px;
		font-weight: 500;
		text-transform: uppercase;
		line-height: 1;
	}
	.n {
		display: none;
	}
	.month[aria-current] .bar {
		background: var(--red);
	}
	.month[aria-current] .label {
		color: var(--red);
	}
	.month:not(:disabled):hover .bar {
		background: var(--red);
	}

	/* Компьютер: вертикальная колонка, столбики горизонтальные, с числом стартов */
	@media (min-width: 960px) {
		ol {
			flex-direction: column;
			padding: 0;
			overflow: visible;
		}
		.year {
			position: static;
			display: block;
			margin: var(--sp-3) 0 var(--sp-1);
			font-size: var(--fs-xs);
		}
		li:first-child .year {
			margin-top: 0;
		}
		.month {
			grid-template-columns: 2.5rem 1fr 1.5rem;
			grid-template-rows: auto;
			align-items: center;
			justify-items: start;
			width: 100%;
			padding: 5px 0;
		}
		.label {
			grid-column: 1;
			grid-row: 1;
			font-size: var(--fs-md);
		}
		.bar {
			grid-column: 2;
			grid-row: 1;
			width: calc(4px + var(--h) * 100%);
			height: 10px;
		}
		.month:disabled .bar {
			width: 4px;
			height: 2px;
		}
		.n {
			display: block;
			grid-column: 3;
			justify-self: end;
			font-size: var(--fs-sm);
			color: var(--muted);
		}
	}
</style>
