<script lang="ts">
	/**
	 * Избранное: сохранённые старты — впереди по датам, прошедшие ниже.
	 * «Сравнить» включает выбор: отметить 2–3 старта → таблица рядом.
	 */
	import { onMount } from 'svelte';
	import { slide, fade } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { favorites, COMPARE_MAX } from '#lib/favorites.svelte.ts';
	import { loadAllEvents } from '#lib/all-events.ts';
	import { isUpcoming, plural, today, type EventSummary } from '#lib/events.ts';
	import { animateChange } from '#lib/motion/view-change.ts';
	import EventRow from '#lib/components/EventRow.svelte';
	import Icon from '#lib/components/Icon.svelte';

	const day = today();
	let all = $state<Map<string, EventSummary> | null>(null);
	let failed = $state(false);
	let reduce = $state(false);
	let selecting = $state(false);
	let picked = $state<string[]>([]);

	async function load() {
		failed = false;
		try {
			all = await loadAllEvents();
		} catch {
			failed = true;
		}
	}
	onMount(() => {
		reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		load();
	});

	// Сохранённые, которых больше нет в таблице, просто не показываем
	const saved = $derived(all ? favorites.list.map((s) => all!.get(s.id)).filter((e) => !!e) : []);
	const ahead = $derived(saved.filter((e) => isUpcoming(e, day)).sort((a, b) => a.start.localeCompare(b.start)));
	const past = $derived(saved.filter((e) => !isUpcoming(e, day)).sort((a, b) => b.start.localeCompare(a.start)));
	const loading = $derived(!favorites.ready || (favorites.count > 0 && !all && !failed));

	// Убрали старт из избранного — убираем и из выбора
	$effect(() => {
		const ids = new Set(saved.map((e) => e.id));
		if (picked.some((id) => !ids.has(id))) picked = picked.filter((id) => ids.has(id));
	});

	function toggleSelecting() {
		animateChange(() => {
			selecting = !selecting;
			picked = [];
		});
	}
	function pick(id: string) {
		picked = picked.includes(id) ? picked.filter((p) => p !== id) : [...picked, id];
	}
	function compare() {
		goto(`${resolve('/favorites/compare')}?ids=${picked.join(',')}`);
	}

	const motion = $derived({ duration: reduce ? 0 : 240, easing: cubicOut });
</script>

<svelte:head><title>Избранное — Полигон</title></svelte:head>

{#snippet list(events: EventSummary[])}
	<ul class="list" class:selecting>
		{#each events as e (e.id)}
			{@const on = picked.includes(e.id)}
			<li transition:slide={motion} class:on>
				<EventRow event={e} {day} />
				{#if selecting}
					<label class="pick" transition:fade={{ duration: reduce ? 0 : 150 }}>
						<input
							type="checkbox"
							checked={on}
							disabled={!on && picked.length >= COMPARE_MAX}
							onchange={() => pick(e.id)}
						/>
						<span class="box" aria-hidden="true"><Icon name="check" size={16} /></span>
						<span class="visually-hidden">Сравнить: {e.name}</span>
					</label>
				{/if}
			</li>
		{/each}
	</ul>
{/snippet}

<section class="wrap fav">
	<header class="head">
		<div>
			<h1>Избранное</h1>
			<p class="sub">
				{#if favorites.count}
					{favorites.count} {plural(favorites.count, ['старт', 'старта', 'стартов'])}, хранится в этом браузере
				{:else}
					Старты, которые вы сохранили
				{/if}
			</p>
		</div>
		{#if saved.length >= 2}
			<button type="button" class="mode press" class:active={selecting} aria-pressed={selecting} onclick={toggleSelecting}>
				{#if selecting}<Icon name="close" size={18} />Отмена{:else}<Icon name="rows" size={18} />Сравнить{/if}
			</button>
		{/if}
	</header>

	{#if selecting}
		<p class="hint" transition:slide={motion}>Отметьте {COMPARE_MAX === 3 ? 'два или три старта' : 'старты'} — покажем их рядом: даты, взнос, уровни, срок записи.</p>
	{/if}

	{#if loading}
		<div class="skeleton" aria-label="Загрузка">
			{#each [1, 2, 3] as i (i)}<span></span>{/each}
		</div>
	{:else if failed}
		<div class="empty">
			<h2>Не удалось загрузить турниры</h2>
			<p>Похоже, нет сети. Сохранённые старты никуда не делись — попробуйте ещё раз.</p>
			<button type="button" class="go press" onclick={load}>Повторить</button>
		</div>
	{:else if saved.length === 0}
		<div class="empty" in:fade={{ duration: reduce ? 0 : 200 }}>
			<span class="mark" aria-hidden="true"><svg width="28" height="28" viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4z" /></svg></span>
			<h2>Здесь будут ваши старты</h2>
			<p>Нажмите закладку у турнира в списке или в карточке — он появится здесь. Удобно, чтобы не потерять старт и сравнить варианты.</p>
			<a class="go press" href={resolve('/')}>Смотреть старты</a>
		</div>
	{:else}
		{#if ahead.length}
			<section class="part" aria-labelledby="ahead-title">
				<h2 id="ahead-title">Впереди <span>{ahead.length}</span></h2>
				{@render list(ahead)}
			</section>
		{/if}
		{#if past.length}
			<section class="part past" aria-labelledby="past-title">
				<h2 id="past-title">Прошли <span>{past.length}</span></h2>
				{@render list(past)}
			</section>
		{/if}
	{/if}
</section>

<!-- Класс cta-bar — чтобы кнопка «Наверх» и подсказки поднялись над панелью -->
{#if selecting}
	<div class="compare-bar cta-bar" transition:slide={motion}>
		<span class="count">Выбрано <b>{picked.length}</b> из {COMPARE_MAX}</span>
		<button type="button" class="go press" disabled={picked.length < 2} onclick={compare}>
			Сравнить{picked.length >= 2 ? ` ${picked.length}` : ''}
		</button>
	</div>
{/if}

<style>
	.fav {
		padding-block: var(--sp-5) var(--sp-7);
	}
	.head {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: var(--sp-3);
		padding-bottom: var(--sp-3);
		border-bottom: var(--rule-bold);
	}
	h1 {
		font-size: var(--fs-2xl);
		line-height: 1;
	}
	.sub {
		margin-top: var(--sp-2);
		font-family: var(--font-serif);
		font-style: italic;
		color: var(--muted);
	}
	.mode {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		flex: none;
		height: 36px;
		padding: 0 var(--sp-3);
		border: var(--rule-thin);
		background: var(--paper);
		font-weight: 700;
		font-size: var(--fs-sm);
		cursor: pointer;
		transition:
			background var(--dur-fast),
			color var(--dur-fast);
	}
	.mode.active {
		background: var(--ink);
		border-color: var(--ink);
		color: var(--paper);
	}
	.hint {
		margin-top: var(--sp-3);
		font-size: var(--fs-sm);
		color: var(--text);
	}

	.part {
		margin-top: var(--sp-5);
	}
	.part h2 {
		display: flex;
		align-items: baseline;
		gap: var(--sp-2);
		padding-bottom: var(--sp-2);
		border-bottom: var(--rule-thin);
		font-size: var(--fs-lg);
	}
	.part h2 span {
		font-family: var(--font-sans);
		font-size: var(--fs-sm);
		font-weight: 400;
		color: var(--muted);
	}
	.past .list {
		opacity: 0.7;
	}
	.list {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.list li {
		position: relative;
	}
	.list li + li {
		border-top: var(--rule-thin);
	}

	/* Режим сравнения: вся строка — выбор, флажок на месте закладки */
	.pick {
		position: absolute;
		inset: 0;
		z-index: 2;
		cursor: pointer;
		background: rgb(255 255 255 / 0.01);
		outline: 2px solid transparent;
		outline-offset: -2px;
		transition:
			outline-color var(--dur-fast),
			background var(--dur-fast);
	}
	.pick input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}
	.box {
		position: absolute;
		top: var(--sp-3);
		right: var(--sp-2);
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		border: 2px solid var(--ink);
		background: var(--paper);
		color: transparent;
		transition:
			background var(--dur-fast),
			color var(--dur-fast),
			border-color var(--dur-fast);
	}
	.on .pick {
		outline-color: var(--red);
		background: rgb(226 11 45 / 0.04);
	}
	.on .box {
		border-color: var(--red);
		background: var(--red);
		color: var(--paper);
	}
	.pick:has(input:disabled) {
		cursor: not-allowed;
	}
	.pick:has(input:disabled) .box {
		border-color: var(--rule);
	}
	.pick:has(input:focus-visible) {
		outline-color: var(--ink);
	}
	@media (min-width: 720px) {
		.box {
			top: 50%;
			right: var(--sp-3);
			translate: 0 -50%;
		}
	}

	/* Пусто / ошибка */
	.empty {
		max-width: 520px;
		padding-block: var(--sp-6);
	}
	.mark {
		display: grid;
		place-items: center;
		width: 56px;
		height: 56px;
		margin-bottom: var(--sp-4);
		background: var(--gray);
		color: var(--red);
	}
	.mark path {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
	}
	.empty h2 {
		font-size: var(--fs-xl);
	}
	.empty p {
		margin-top: var(--sp-2);
		color: var(--muted);
	}
	.go {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		height: 44px;
		padding: 0 var(--sp-5);
		border: 0;
		background: var(--red);
		color: var(--paper);
		font-weight: 700;
		font-size: var(--fs-md);
		text-decoration: none;
		cursor: pointer;
		transition:
			background var(--dur-fast),
			opacity var(--dur-fast);
	}
	.empty .go {
		margin-top: var(--sp-4);
	}
	.go:disabled {
		background: var(--rule);
		color: var(--muted);
		cursor: default;
	}

	.skeleton {
		display: grid;
		gap: var(--sp-2);
		margin-top: var(--sp-5);
	}
	.skeleton span {
		height: 72px;
		background: var(--gray);
		animation: breathe 1.2s ease-in-out infinite alternate;
	}
	@keyframes breathe {
		to {
			opacity: 0.5;
		}
	}

	/* Нижняя панель выбора: на телефоне над таб-баром, на компьютере — внизу по центру */
	.compare-bar {
		position: fixed;
		left: 0;
		right: 0;
		bottom: calc(var(--tabbar-h) + env(safe-area-inset-bottom));
		z-index: 25;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--sp-3);
		height: 64px;
		padding: 0 var(--gutter);
		background: var(--paper);
		border-top: var(--rule-bold);
	}
	.compare-bar .go {
		height: 44px;
	}
	.count {
		font-size: var(--fs-sm);
	}
	.count b {
		font-family: var(--font-display);
		font-size: var(--fs-lg);
	}
	.fav:has(~ .compare-bar) {
		padding-bottom: calc(var(--sp-7) + 64px);
	}
	@media (min-width: 720px) {
		.compare-bar {
			left: 50%;
			right: auto;
			bottom: var(--sp-5);
			width: min(520px, calc(100% - 2 * var(--sp-5)));
			translate: -50% 0;
			border: var(--rule-bold);
			box-shadow: var(--shadow);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.skeleton span {
			animation: none;
		}
	}
</style>
