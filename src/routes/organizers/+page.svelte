<script lang="ts">
	/**
	 * «Организаторам»: что видит организатор турнира — демо-отчёт и что можно подключить.
	 * Цифры иллюстративные (organizer-demo.ts), это помечено на странице.
	 */
	import { onMount } from 'svelte';
	import { fade } from 'svelte/transition';
	import { replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { site } from '#lib/config/site.ts';
	import { formatDates, sportColor } from '#lib/events.ts';
	import { demoReport, num } from '#lib/organizer-demo.ts';
	import { countUp } from '#lib/motion/count-up.ts';
	import ViewsChart from '#lib/components/ViewsChart.svelte';
	import ShareBars from '#lib/components/ShareBars.svelte';
	import Icon from '#lib/components/Icon.svelte';

	let { data } = $props();

	let id = $state('');
	const event = $derived(data.events.find((e) => e.id === id) ?? data.events[0]);
	const report = $derived(event ? demoReport(event.id, data.day) : null);
	const pct = (n: number) => `${Math.round((n / report!.views) * 100)}%`;
	const pctNum = (n: number) => Math.round((n / report!.views) * 1000) / 10;

	onMount(() => {
		const t = new URLSearchParams(location.search).get('t');
		if (t && data.events.some((e) => e.id === t)) id = t;
	});
	function choose(next: string) {
		id = next;
		replaceState(`${location.pathname}?t=${next}`, {});
	}

	const offers = [
		{ title: 'Выше в ленте и в «Скоро закрывается»', text: 'Турнир показывается среди первых в своём месяце и в ленте срочной записи — там, где решают «едем или нет».' },
		{ title: 'Подсветка в «Подходит вам»', text: 'Показываем турнир атлетам нужного города и уровня — тем, кто указал это в профиле.' },
		{ title: 'Отчёт как этот — каждую неделю', text: 'Просмотры, сохранения, «Я участвую» и переходы к записи. Видно, какая реклама сработала.' },
		{ title: 'Кто собирается на старт', text: 'Сколько атлетов отметили «Я участвую» и с каким уровнем — заранее понятно, сколько будет участников. Только с согласия атлетов.' }
	];
</script>

<svelte:head>
	<title>Организаторам — {site.name}</title>
	<meta name="description" content="Что видит организатор турнира в «Полигоне»: просмотры, сохранения, переходы к записи. Демо-отчёт." />
</svelte:head>

<section class="wrap org">
	<h1>Организаторам</h1>
	<p class="lead">Атлеты ищут здесь, куда поехать. Покажите турнир тем, кому он подходит, — и смотрите, что происходит дальше.</p>

	{#if event && report}
		<section class="report" aria-labelledby="report-title">
			<div class="report-head">
				<h2 id="report-title">Отчёт по турниру</h2>
				<label class="pick">
					<span class="visually-hidden">Турнир</span>
					<select value={event.id} onchange={(e) => choose(e.currentTarget.value)}>
						{#each data.events as e (e.id)}<option value={e.id}>{e.name}</option>{/each}
					</select>
				</label>
			</div>
			<p class="demo"><Icon name="flag" size={16} />Демо: цифры иллюстративные — так будет выглядеть отчёт, когда подключим аналитику.</p>

			{#key event.id}
				<div in:fade={{ duration: 200 }}>
					<a class="event press" href={resolve('/t/[id]', { id: event.id })} style:--mark={sportColor(event.sport)}>
						<b>{event.name}</b>
						<span>{formatDates(event.start, event.end)}, {event.online ? 'онлайн' : event.city}</span>
					</a>

					<dl class="tiles">
						<div><dt>Просмотры карточки</dt><dd><b {@attach countUp(900, true)}>{num(report.views)}</b></dd></div>
						<div><dt>Перешли к записи</dt><dd><b {@attach countUp(900, true)}>{num(report.clicks)}</b><small>{pct(report.clicks)} просмотров</small></dd></div>
						<div><dt>Сохранили</dt><dd><b {@attach countUp(900, true)}>{num(report.saves)}</b><small>{pct(report.saves)}</small></dd></div>
						<div><dt>«Я участвую»</dt><dd><b {@attach countUp(900, true)}>{num(report.going)}</b><small>{pct(report.going)}</small></dd></div>
					</dl>

					<section class="block">
						<h3>Просмотры за 30 дней</h3>
						<p class="sub">Всплеск — когда до конца записи осталось две недели и турнир попал в ленту «Скоро закрывается».</p>
						<ViewsChart days={report.days} peak={report.peak} spike={report.spike} />
					</section>

					<div class="two">
						<section class="block">
							<h3>Путь атлета</h3>
							<p class="sub">Из 100 просмотревших — сколько сделали следующий шаг.</p>
							<ShareBars
								unit="%"
								rows={[
									{ label: 'Открыли карточку', value: 100, note: num(report.views) },
									{ label: 'Перешли к записи', value: pctNum(report.clicks), note: num(report.clicks) },
									{ label: 'Сохранили', value: pctNum(report.saves), note: num(report.saves) },
									{ label: '«Я участвую»', value: pctNum(report.going), note: num(report.going) }
								]}
							/>
						</section>
						<section class="block">
							<h3>Откуда приходят</h3>
							<p class="sub">Доля просмотров карточки.</p>
							<ShareBars rows={report.sources.map((s) => ({ label: s.label, value: s.share }))} />
						</section>
					</div>
				</div>
			{/key}
		</section>
	{/if}

	<section class="offers" aria-labelledby="offers-title">
		<h2 id="offers-title">Что можно подключить</h2>
		<ul>
			{#each offers as o (o.title)}
				<li><h3>{o.title}</h3><p>{o.text}</p></li>
			{/each}
		</ul>
		<a class="cta press" href={site.links.organizers} rel="noopener">Обсудить подключение<Icon name="external" size={18} /></a>
	</section>
</section>

<style>
	.org {
		padding-block: var(--sp-5) var(--sp-7);
	}
	h1 {
		padding-bottom: var(--sp-3);
		border-bottom: var(--rule-bold);
		font-size: var(--fs-2xl);
		line-height: 1;
	}
	.lead {
		max-width: 46ch;
		margin-top: var(--sp-3);
		font-family: var(--font-serif);
		font-style: italic;
		font-size: var(--fs-lg);
		line-height: 1.4;
		color: var(--text);
	}
	h2 {
		font-size: var(--fs-xl);
	}
	h3 {
		font-size: var(--fs-lg);
	}

	.report {
		margin-top: var(--sp-6);
		padding-top: var(--sp-3);
		border-top: var(--rule-bold);
	}
	.report-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--sp-3);
	}
	.pick select {
		max-width: min(100%, 360px);
		height: 40px;
		padding: 0 var(--sp-3);
		border: 1px solid var(--rule);
		border-radius: 0;
		background: var(--paper);
		font: inherit;
		font-size: 16px;
		font-weight: 700;
	}
	.pick {
		min-width: 0;
		max-width: 100%;
	}
	.demo {
		display: flex;
		align-items: center;
		gap: 6px;
		margin-top: var(--sp-3);
		padding: var(--sp-2) var(--sp-3);
		background: var(--gray);
		font-size: var(--fs-sm);
		font-weight: 700;
	}
	.demo :global(svg) {
		flex: none;
		color: var(--red);
	}
	.event {
		display: grid;
		gap: 2px;
		margin-top: var(--sp-4);
		padding-left: var(--sp-3);
		border-left: 4px solid var(--mark);
		color: var(--ink);
		text-decoration: none;
	}
	.event b {
		font-family: var(--font-display);
		font-size: var(--fs-lg);
		font-weight: 600;
		text-transform: uppercase;
		line-height: 1.15;
	}
	.event span {
		font-family: var(--font-serif);
		font-style: italic;
		color: var(--muted);
	}

	/* Четыре главных числа — как разворот спортивного журнала: крупно, на линейках */
	.tiles {
		display: grid;
		grid-template-columns: 1fr 1fr;
		margin: var(--sp-4) 0 0;
		border-top: var(--rule-thin);
	}
	.tiles > div {
		padding: var(--sp-3) var(--sp-3) var(--sp-3) 0;
		border-bottom: var(--rule-thin);
	}
	.tiles > div:nth-child(odd) {
		padding-right: var(--sp-3);
		border-right: var(--rule-thin);
	}
	.tiles > div:nth-child(even) {
		padding-left: var(--sp-3);
	}
	dt {
		font-size: var(--fs-sm);
		color: var(--muted);
	}
	dd {
		display: grid;
		margin: 2px 0 0;
	}
	dd b {
		font-family: var(--font-display);
		font-size: clamp(2rem, 1.5rem + 2vw, 3rem);
		font-weight: 700;
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}
	dd small {
		margin-top: 2px;
		font-size: var(--fs-xs);
		color: var(--muted);
	}

	.block {
		margin-top: var(--sp-6);
	}
	.sub {
		margin: var(--sp-1) 0 var(--sp-4);
		max-width: 60ch;
		font-size: var(--fs-sm);
		color: var(--text);
	}
	.two {
		display: grid;
	}

	.offers {
		margin-top: var(--sp-7);
		padding-top: var(--sp-3);
		border-top: var(--rule-bold);
	}
	.offers ul {
		display: grid;
		margin: var(--sp-3) 0 0;
		padding: 0;
		list-style: none;
	}
	.offers li {
		padding: var(--sp-3) 0;
		border-bottom: var(--rule-thin);
	}
	.offers li h3 {
		padding-left: var(--sp-3);
		border-left: 4px solid var(--red);
		font-size: var(--fs-md);
	}
	.offers li p {
		margin-top: var(--sp-1);
		padding-left: calc(var(--sp-3) + 4px);
		max-width: 60ch;
		color: var(--text);
	}
	.cta {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		height: 48px;
		margin-top: var(--sp-5);
		padding: 0 var(--sp-5);
		background: var(--red);
		color: var(--paper);
		font-weight: 700;
		text-decoration: none;
		transition: background-color var(--dur-fast);
	}
	.cta:hover {
		background: #c00826;
	}

	@media (min-width: 900px) {
		.tiles {
			grid-template-columns: repeat(4, 1fr);
		}
		.tiles > div,
		.tiles > div:nth-child(odd),
		.tiles > div:nth-child(even) {
			padding: var(--sp-3) var(--sp-4);
			border-right: var(--rule-thin);
		}
		.tiles > div:first-child {
			padding-left: 0;
		}
		.tiles > div:last-child {
			border-right: 0;
		}
		.two {
			grid-template-columns: 1fr 1fr;
			gap: var(--sp-7);
		}
		.offers ul {
			grid-template-columns: 1fr 1fr;
			column-gap: var(--sp-7);
		}
	}
</style>
