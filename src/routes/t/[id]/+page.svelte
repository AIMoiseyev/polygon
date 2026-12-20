<script lang="ts">
	/**
	 * Карточка турнира. Всё, что нужно для решения, — на первом экране:
	 * даты, место, формат, уровни, взнос, срок записи и кнопка «Регистрация».
	 * На телефоне кнопка закреплена внизу экрана.
	 */
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { site } from '#lib/config/site.ts';
	import { features } from '#lib/config/features.ts';
	import { sportColor } from '#lib/events.ts';
	import { eventImage, eventSrcset } from '#lib/images.ts';
	import {
		cityLine,
		ctaFor,
		datesWithYear,
		descriptionBlocks,
		excerpt,
		jsonLd,
		mapUrl,
		placeLine,
		startStatus
	} from '#lib/event-card.ts';
	import EventRow from '#lib/components/EventRow.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import RichText from '#lib/components/RichText.svelte';
	import SaveButton from '#lib/components/SaveButton.svelte';
	import GoingButton from '#lib/components/GoingButton.svelte';
	import { recent } from '#lib/recent.svelte.ts';
	import { untrack } from 'svelte';

	let { data } = $props();

	const e = $derived(data.event);
	// Открыли карточку — турнир попадает в «Вы смотрели» на главной (и при переходе к похожему тоже)
	$effect(() => {
		const opened = e;
		untrack(() => recent.add(opened)); // сам список не отслеживаем — иначе эффект зациклится
	});
	const status = $derived(startStatus(e, data.day));
	const cta = $derived(ctaFor(e, data.day));
	const blocks = $derived(descriptionBlocks(e.description));
	const place = $derived(placeLine(e));
	const map = $derived(mapUrl(e));
	const poster = $derived(eventImage(e, 'l'));
	const posterSet = $derived(eventSrcset(e));
	// Превью в мессенджерах: своя квадратная афиша по абсолютному адресу
	const ogImage = $derived(poster ? new URL(poster.src, data.url).href : null);
	const dates = $derived(datesWithYear(e));
	const title = $derived(`${e.name} — ${dates}, ${e.online ? 'онлайн' : e.city} | ${site.name}`);
	const ld = $derived(`<script type="application/ld+json">${jsonLd(e, data.url)}<\/script>`);

	// «Назад» возвращает в список на то же место и с теми же фильтрами, если пришли из него
	let fromList = $state(false);
	afterNavigate(({ from }) => {
		fromList = from?.route.id === '/';
	});
	function back(ev: MouseEvent) {
		if (!fromList) return;
		ev.preventDefault();
		history.back();
	}

	// «Поделиться»: системное меню на телефоне, иначе — копируем ссылку
	let copied = $state(false);
	async function share() {
		const url = location.origin + location.pathname;
		if (navigator.share) {
			try {
				await navigator.share({ title: e.name, text: `${e.name} — ${dates}, ${place}`, url });
			} catch {
				/* закрыли меню — ничего не делаем */
			}
			return;
		}
		await navigator.clipboard?.writeText(url);
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={excerpt(e.description) || site.description} />
	<meta property="og:type" content="website" />
	<meta property="og:title" content={`${e.name} — ${dates}`} />
	<meta property="og:description" content={excerpt(e.description)} />
	<meta property="og:url" content={data.url} />
	{#if ogImage}<meta property="og:image" content={ogImage} />{/if}
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- JSON экранирован в jsonLd() -->
	{@html ld}
</svelte:head>

{#snippet actions()}
	<SaveButton id={e.id} name={e.name} variant="labeled" />
	<GoingButton id={e.id} past={e.end < data.day} />
	<a class="ghost press" href={resolve('/t/[id]/event.ics', { id: e.id })} data-sveltekit-reload>
		<Icon name="calendar" size={18} />В календарь
	</a>
	<button type="button" class="ghost press" onclick={share}>
		{#if copied}
			<Icon name="check" size={18} />Ссылка скопирована
		{:else}
			<Icon name="share" size={18} />Поделиться
		{/if}
	</button>
{/snippet}

{#snippet mainButton()}
	{#if cta?.href}
		<a class="cta press" href={cta.href} target="_blank" rel="noopener">
			{cta.label}<Icon name="external" size={18} />
		</a>
	{:else if cta}
		<span class="cta off" aria-disabled="true">{cta.label}</span>
	{/if}
{/snippet}

<article class="card" style:--mark={sportColor(e.sport)}>
	<header class="hero">
		<div class="wrap hero-inner">
			<a class="back" href={resolve('/')} onclick={back}><Icon name="back" size={18} />Все старты</a>

			<div class="poster" data-poster style:background-color={poster?.color}>
				{#if poster}
					<!-- Размер как в стилях .hero-inner: 112px на телефоне, 240 и 300 на компьютере -->
					<img src={poster.src} srcset={posterSet} sizes="(min-width: 1100px) 300px, (min-width: 720px) 240px, 112px" alt="Афиша: {e.name}" width="320" height="320" fetchpriority="high" referrerpolicy="no-referrer" />
				{:else}
					<span class="empty" aria-hidden="true">{e.name.charAt(0)}</span>
				{/if}
			</div>

			<div class="titles">
				<p class="sport"><span class="mark" aria-hidden="true"></span>{e.sport}</p>
				<h1>{e.name}</h1>
				<p class="when">
					<span>{dates}</span>
					<span class="where">{cityLine(e)}</span>
				</p>
				<p class="status {status.tone}">
					{#if status.tone === 'live'}<span class="pulse" aria-hidden="true"></span>{/if}{status.text}
				</p>
			</div>
		</div>
	</header>

	<div class="wrap layout">
		<!-- Компьютер: блок записи сбоку и прилипает; телефон: только «В календарь» и «Поделиться», запись — в нижней панели -->
		<aside class="book">
			{#if e.feeShort}<p class="fee">{e.feeShort}</p>{/if}
			{#if cta?.note}<p class="note">{cta.note}</p>{/if}
			<div class="book-cta">{@render mainButton()}</div>
			<div class="row-actions">{@render actions()}</div>
		</aside>

		<div class="main">
			<dl class="facts">
				<div>
					<dt>Даты</dt>
					<dd>{dates}{#if e.qualifierFrom}<small>Онлайн-отбор: {datesWithYear({ start: e.qualifierFrom, end: e.qualifierTo ?? e.qualifierFrom })}</small>{/if}</dd>
				</div>
				<div>
					<dt>Место</dt>
					<dd>
						{place}
						{#if map}<a class="map" href={map} target="_blank" rel="noopener"><Icon name="pin" size={16} />На карте</a>{/if}
					</dd>
				</div>
				{#if e.formats.length}
					<div><dt>Формат</dt><dd>{e.formats.join(', ')}</dd></div>
				{/if}
				{#if e.levels.length}
					<div>
						<dt>Уровни</dt>
						<dd class="levels">{#each e.levels as level (level)}<span>{level}</span>{/each}</dd>
					</div>
				{/if}
				<div><dt>Взнос</dt><dd>{e.fee ?? 'Уточняйте у организатора'}</dd></div>
				{#if cta?.note}
					<div class="deadline"><dt>Запись</dt><dd>{cta.note}</dd></div>
				{/if}
				{#if e.prizes}
					<div><dt>Призы</dt><dd>{e.prizes}</dd></div>
				{/if}
				{#if e.organizer}
					<div>
						<dt>Организатор</dt>
						<dd>
							{#if e.organizerUrl}<a href={e.organizerUrl} target="_blank" rel="noopener">{e.organizer}</a>{:else}{e.organizer}{/if}
						</dd>
					</div>
				{/if}
				{#if e.resultsUrl && cta?.label !== 'Результаты'}
					<div><dt>Результаты</dt><dd><a href={e.resultsUrl} target="_blank" rel="noopener">Таблица результатов</a></dd></div>
				{/if}
			</dl>

			<div class="mobile-actions">{@render actions()}</div>

			{#if features.organizerStats}
				<a class="org press" href="{resolve('/organizers')}/?t={e.id}">
					<span><b>Это ваш турнир?</b> Посмотрите, сколько атлетов его видят и переходят к записи.</span>
					<span class="org-go">Отчёт<Icon name="arrow" size={18} /></span>
				</a>
			{/if}

			{#if blocks.length}
				<section class="about" aria-labelledby="about-title">
					<h2 id="about-title">О турнире</h2>
					<RichText {blocks} />
				</section>
			{/if}
		</div>
	</div>

	{#if data.similar.length}
		<section class="wrap similar" aria-labelledby="similar-title">
			<h2 id="similar-title">Похожие старты</h2>
			<ul>
				{#each data.similar as event (event.id)}
					<li><EventRow {event} day={data.day} ongoing={event.start < data.day} /></li>
				{/each}
			</ul>
		</section>
	{/if}

	<!-- Телефон: запись всегда под пальцем. Если записаться уже нельзя — панель не нужна -->
	{#if cta?.href}
		<div class="cta-bar">
			{#if cta.note}<p class="bar-note">{cta.note}</p>{/if}
			{@render mainButton()}
		</div>
	{/if}
</article>

<style>
	/* ── Шапка карточки: тёмная полоса, афиша и название ── */
	.hero {
		position: relative;
		background: var(--ink);
		color: var(--paper);
		border-top: 6px solid var(--mark);
	}
	.hero-inner {
		display: grid;
		grid-template-columns: 112px 1fr;
		grid-template-areas:
			'back back'
			'poster titles';
		gap: var(--sp-3) var(--sp-4);
		padding-block: var(--sp-3) var(--sp-5);
	}
	.back {
		grid-area: back;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		justify-self: start;
		padding: 6px 0;
		color: #bdbdbd;
		font-size: var(--fs-sm);
		text-decoration: none;
		transition: color var(--dur-fast);
	}
	.back:hover {
		color: var(--paper);
	}
	.back :global(svg) {
		transition: transform var(--dur-fast) var(--ease-out);
	}
	.back:hover :global(svg) {
		transform: translateX(-3px);
	}
	.poster {
		grid-area: poster;
		align-self: start;
		aspect-ratio: 1;
		overflow: hidden;
		background: #2a2a2a;
	}
	.poster img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.empty {
		display: grid;
		place-items: center;
		height: 100%;
		background: var(--red);
		font-family: var(--font-display);
		font-size: 3rem;
		font-weight: 700;
	}
	.titles {
		grid-area: titles;
		min-width: 0;
	}
	.sport {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0 0 var(--sp-1);
		font-size: var(--fs-xs);
		color: #bdbdbd;
	}
	.mark {
		width: 10px;
		height: 10px;
		background: var(--mark);
	}
	h1 {
		margin: 0;
		font-size: clamp(1.35rem, 1rem + 2vw, 2.75rem);
		line-height: 1.05;
		overflow-wrap: anywhere;
	}
	.when {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--sp-3);
		margin: var(--sp-2) 0 0;
		font-family: var(--font-serif);
		font-style: italic;
		font-size: var(--fs-md);
		color: #e5e5e5;
	}
	.status {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		margin: var(--sp-3) 0 0;
		padding: 3px 8px;
		font-size: var(--fs-xs);
		font-weight: 700;
		background: #2a2a2a;
		color: var(--paper);
	}
	.status.soon,
	.status.live {
		background: var(--red);
	}
	.status.past {
		color: #bdbdbd;
	}
	/* Идёт сейчас — единственное «живое» движение на странице */
	.pulse {
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: var(--paper);
		animation: pulse 1.6s var(--ease-out) infinite;
	}
	@keyframes pulse {
		50% {
			opacity: 0.3;
			transform: scale(0.7);
		}
	}

	/* ── Тело ── */
	.layout {
		display: grid;
		gap: var(--sp-5);
		padding-top: var(--sp-5);
	}
	.book {
		display: none;
	}
	.facts {
		display: grid;
		margin: 0;
		border-top: var(--rule-bold);
	}
	.facts > div {
		display: grid;
		grid-template-columns: 6rem 1fr;
		gap: var(--sp-3);
		padding: var(--sp-3) 0;
		border-bottom: var(--rule-thin);
	}
	dt {
		font-size: var(--fs-sm);
		color: var(--muted);
	}
	dd {
		margin: 0;
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	dd small {
		display: block;
		margin-top: 2px;
		font-weight: 400;
		font-size: var(--fs-sm);
		color: var(--text);
	}
	dd a {
		color: var(--ink);
		text-decoration-color: var(--red);
		text-underline-offset: 3px;
	}
	/* Вход для организатора: заметно, но не спорит с кнопкой записи */
	.org {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--sp-3);
		margin-top: var(--sp-5);
		padding: var(--sp-3) var(--sp-4);
		border-left: 4px solid var(--ink);
		background: var(--gray);
		color: var(--text);
		font-size: var(--fs-sm);
		line-height: 1.4;
		text-decoration: none;
		transition: background-color var(--dur-fast);
	}
	.org b {
		color: var(--ink);
	}
	.org:hover {
		background: #ececec;
	}
	.org-go {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		flex: none;
		color: var(--ink);
		font-weight: 700;
	}
	.org-go :global(svg) {
		transition: transform var(--dur-fast) var(--ease-out);
	}
	.org:hover .org-go :global(svg) {
		transform: translateX(3px);
	}
	.deadline dd {
		color: var(--red);
	}
	.map {
		display: inline-flex;
		align-items: center;
		gap: 3px;
		margin-left: var(--sp-2);
		font-weight: 400;
		font-size: var(--fs-sm);
		white-space: nowrap;
	}
	.levels {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}
	.levels span {
		padding: 2px 7px;
		background: var(--gray);
		font-size: var(--fs-sm);
	}
	/* Телефон: кнопки сеткой 2×2 (без входа в Supabase «Я участвую» нет — тогда три) */
	.mobile-actions {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--sp-2);
		margin-top: var(--sp-4);
	}
	.mobile-actions > :global(*) {
		height: 44px;
		padding: 0 6px;
	}
	.mobile-actions > :global(*) :global(svg) {
		flex: none;
	}
	.mobile-actions > :global(:nth-child(3):last-child) {
		grid-column: 1 / -1;
	}
	.about {
		margin-top: var(--sp-6);
	}
	.about h2,
	.similar h2 {
		margin-bottom: var(--sp-3);
		padding-bottom: var(--sp-2);
		border-bottom: var(--rule-bold);
		font-size: var(--fs-xl);
	}
	.similar {
		margin-top: var(--sp-6);
	}
	.similar ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.similar li + li {
		border-top: var(--rule-thin);
	}

	/* ── Кнопки ── */
	.cta {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		height: 48px;
		padding: 0 var(--sp-5);
		background: var(--red);
		color: var(--paper);
		font-weight: 700;
		font-size: var(--fs-md);
		text-decoration: none;
		transition: background-color var(--dur-fast);
	}
	.cta:hover {
		background: #c00826;
	}
	.cta.off {
		background: var(--gray);
		color: var(--muted);
	}
	.ghost {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		height: 40px;
		padding: 0 var(--sp-3);
		border: 1px solid var(--rule);
		background: var(--paper);
		color: var(--ink);
		font-size: var(--fs-sm);
		font-weight: 700;
		text-decoration: none;
		cursor: pointer;
		transition: border-color var(--dur-fast);
	}
	.ghost:hover {
		border-color: var(--ink);
	}

	/* ── Телефон: панель записи над таб-баром ── */
	.cta-bar {
		position: fixed;
		inset: auto 0 calc(var(--tabbar-h) + env(safe-area-inset-bottom)) 0;
		z-index: 15;
		display: flex;
		align-items: center;
		gap: var(--sp-3);
		padding: var(--sp-2) var(--gutter);
		background: var(--paper);
		border-top: var(--rule-thin);
		box-shadow: 0 -6px 16px rgb(0 0 0 / 0.06);
		animation: var(--dur-base) var(--ease-out) var(--dur-base) both bar-in;
	}
	.cta-bar .cta {
		flex: 1;
		height: 44px;
	}
	.bar-note {
		flex: 1;
		margin: 0;
		font-size: var(--fs-xs);
		line-height: 1.3;
		color: var(--text);
	}
	.bar-note + :global(.cta) {
		flex: 0 0 auto;
		padding: 0 var(--sp-4);
	}
	@keyframes bar-in {
		from {
			transform: translateY(100%);
		}
	}
	.card:has(.cta-bar) {
		padding-bottom: 72px; /* место под панелью записи */
	}

	/* ── Компьютер: афиша крупно, блок записи сбоку ── */
	@media (min-width: 720px) {
		.card:has(.cta-bar) {
			padding-bottom: 0;
		}
		.cta-bar,
		.mobile-actions {
			display: none;
		}
		.hero-inner {
			grid-template-columns: 240px 1fr;
			align-items: end;
			gap: var(--sp-3) var(--sp-6);
			padding-block: var(--sp-4) var(--sp-6);
		}
		.layout {
			grid-template-columns: minmax(0, 1fr) 300px;
			grid-template-areas: 'main book';
			align-items: start;
			gap: var(--sp-7);
			padding-top: var(--sp-6);
		}
		.main {
			grid-area: main;
		}
		.book {
			grid-area: book;
			position: sticky;
			top: calc(var(--header-h) + var(--sp-5));
			display: grid;
			gap: var(--sp-3);
			padding: var(--sp-4);
			background: var(--gray);
			border-top: 6px solid var(--mark);
		}
		.fee {
			margin: 0;
			font-family: var(--font-display);
			font-size: var(--fs-xl);
			font-weight: 600;
		}
		.note {
			margin: 0;
			font-size: var(--fs-sm);
			color: var(--red);
			font-weight: 700;
		}
		.row-actions {
			display: grid;
			grid-template-columns: 1fr 1fr;
			gap: var(--sp-2);
		}
		.row-actions .ghost {
			padding: 0 var(--sp-2);
		}
		.row-actions > :global(:nth-child(3):last-child) {
			grid-column: 1 / -1;
		}
		.facts > div {
			grid-template-columns: 9rem 1fr;
		}
	}
	@media (min-width: 1100px) {
		.hero-inner {
			grid-template-columns: 300px 1fr;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.pulse,
		.cta-bar {
			animation: none;
		}
	}
</style>
