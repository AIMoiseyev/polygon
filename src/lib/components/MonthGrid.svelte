<script lang="ts">
	/**
	 * Сетка месяца. В клетке — цветные метки стартов (цвет — вид спорта); на компьютере — названия.
	 * Ваши старты из плана сезона отмечены красным уголком. Свайп влево/вправо листает месяцы.
	 */
	import { fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { sportColor, plural, type EventSummary } from '#lib/events.ts';
	import { WEEKDAYS, monthGen, monthWeeks } from '#lib/calendar.ts';
	import { plan } from '#lib/plan.svelte.ts';

	let {
		month,
		days,
		today,
		selected,
		dir = 1,
		reduce = false,
		onselect,
		onswipe
	}: {
		month: string;
		days: Map<string, EventSummary[]>;
		today: string;
		selected: string | null;
		dir?: number;
		reduce?: boolean;
		onselect: (iso: string) => void;
		onswipe: (step: number) => void;
	} = $props();

	const weeks = $derived(monthWeeks(month));

	// Свайп: горизонтальное движение больше 50px и явно больше вертикального
	let x0 = 0, y0 = 0;
	function down(e: PointerEvent) {
		x0 = e.clientX;
		y0 = e.clientY;
	}
	function up(e: PointerEvent) {
		const dx = e.clientX - x0, dy = e.clientY - y0;
		if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) onswipe(dx < 0 ? 1 : -1);
	}
</script>

<div class="month" role="group" aria-label="Дни месяца" onpointerdown={down} onpointerup={up}>
	<div class="head" aria-hidden="true">
		{#each WEEKDAYS as w, i (w)}<span class:weekend={i > 4}>{w}</span>{/each}
	</div>
	{#key month}
		<div class="grid" in:fly={{ x: dir * 32, duration: reduce ? 0 : 240, easing: cubicOut }}>
			{#each weeks as week, w (w)}
				<div class="week">
					{#each week as iso, i (iso ?? `e${w}-${i}`)}
						{#if iso}
							{@const list = days.get(iso) ?? []}
							{@const mine = list.some((e) => plan.has(e.id))}
							<button
								type="button"
								class="cell"
								class:has={list.length}
								class:past={iso < today}
								class:today={iso === today}
								class:sel={iso === selected}
								class:mine
								disabled={!list.length}
								aria-pressed={iso === selected}
								onclick={() => onselect(iso)}
							>
								<!-- Имя кнопки для диктора = видимый текст + скрытые пояснения (число, месяц, сколько стартов) -->
								<span class="num">{Number(iso.slice(8))}</span><span class="visually-hidden"> {monthGen(month)}, {list.length ? `${list.length} ${plural(list.length, ['старт', 'старта', 'стартов'])}` : 'стартов нет'}{mine ? ', есть ваш старт' : ''}{list.length ? ':' : ''}</span>
								{#each list.slice(0, 3) as e (e.id)}
									<span class="ev" class:own={plan.has(e.id)} style:--mark={sportColor(e.sport)}>{e.name}</span>
								{/each}
								{#if list.length > 3}<span class="more">+{list.length - 3}</span>{/if}
							</button>
						{:else}
							<span class="cell blank"></span>
						{/if}
					{/each}
				</div>
			{/each}
		</div>
	{/key}
</div>

<style>
	.month {
		touch-action: pan-y; /* вертикальная прокрутка — браузеру, горизонтальный жест — нам */
		user-select: none;
		overflow: hidden;
	}
	.head,
	.week {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
	}
	.head span {
		padding: 0 0 6px 6px;
		font-size: var(--fs-xs);
		color: var(--muted);
	}
	.head .weekend {
		color: var(--red);
	}
	.grid {
		border-top: var(--rule-bold);
	}
	.week {
		border-bottom: var(--rule-thin);
	}
	.cell {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 3px;
		min-width: 0;
		min-height: 60px;
		padding: 5px 4px 6px;
		border: 0;
		background: none;
		color: var(--ink);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition: background-color var(--dur-fast);
	}
	.cell + .cell {
		border-left: var(--rule-thin);
	}
	.cell:disabled {
		cursor: default;
		color: var(--muted);
	}
	.has:hover {
		background: var(--gray);
	}
	.past {
		background: #fafafa;
	}
	.past .ev {
		filter: grayscale(0.6);
	}
	.num {
		align-self: flex-start;
		padding: 0 3px;
		font-family: var(--font-display);
		font-size: var(--fs-md);
		font-weight: 600;
		line-height: 1.3;
	}
	.has .num {
		color: var(--ink);
	}
	.today .num {
		background: var(--red);
		color: var(--paper);
	}
	/* Выбранный день — толстая рамка, как линейки журнала */
	.sel {
		background: var(--gray);
		box-shadow: inset 0 0 0 3px var(--ink);
	}
	/* Ваш старт — красный уголок */
	.mine::after {
		content: '';
		position: absolute;
		top: 0;
		right: 0;
		border: 6px solid transparent;
		border-top-color: var(--red);
		border-right-color: var(--red);
	}
	/* Телефон: метки-полоски без текста */
	.ev {
		display: block;
		height: 4px;
		background: var(--mark);
		font-size: 0;
		overflow: hidden;
	}
	.more {
		font-size: 10px;
		line-height: 1;
		color: var(--muted);
	}

	/* Компьютер: в клетке — названия стартов */
	@media (min-width: 900px) {
		.cell {
			min-height: 96px;
			padding: 6px;
		}
		.ev {
			height: auto;
			padding: 2px 4px;
			border-left: 3px solid var(--mark);
			background: var(--gray);
			font-size: 11px;
			font-weight: 700;
			line-height: 1.25;
			white-space: nowrap;
			text-overflow: ellipsis;
		}
		.sel .ev,
		.has:hover .ev {
			background: var(--paper);
		}
		.past .ev {
			filter: none;
			color: var(--muted);
		}
		.ev.own {
			color: var(--red);
		}
		.more {
			font-size: 11px;
		}
	}
</style>
