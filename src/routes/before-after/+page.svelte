<script lang="ts">
	/** «Было / стало»: цифры аудита старого сайта рядом с замерами прототипа. Цифры — в config/audit.ts. */
	import { resolve } from '$app/paths';
	import { site } from '#lib/config/site.ts';
	import { added, auditDate, speed, ux, type Compare } from '#lib/config/audit.ts';
	import Icon from '#lib/components/Icon.svelte';
</script>

<svelte:head>
	<title>Было и стало — {site.name}</title>
	<meta name="description" content="Скорость и удобство «Полигона» до и после: замеры Lighthouse старого сайта и прототипа." />
</svelte:head>

{#snippet rows(list: Compare[])}
	<ul class="rows">
		{#each list as r (r.label)}
			<li>
				<p class="label">{r.label}</p>
				<p class="pair">
					<span class="before"><small>было</small><s>{r.before}</s></span>
					<Icon name="arrow" size={20} />
					<span class="after"><small>стало</small><b>{r.after}</b></span>
				</p>
				<p class="note">{r.note}{#if r.gain}<span class="gain">{r.gain}</span>{/if}</p>
			</li>
		{/each}
	</ul>
{/snippet}

<section class="wrap ba">
	<h1>Было и стало</h1>
	<p class="lead">Тот же календарь «Полигона» и те же турниры из таблицы — но быстрее и удобнее на телефоне.</p>

	<section aria-labelledby="speed-title">
		<h2 id="speed-title">Скорость</h2>
		{@render rows(speed)}
	</section>

	<section aria-labelledby="ux-title">
		<h2 id="ux-title">Удобство</h2>
		{@render rows(ux)}
	</section>

	<section aria-labelledby="new-title">
		<h2 id="new-title">Чего не было</h2>
		<ul class="added">
			{#each added as a (a)}<li><Icon name="check" size={18} />{a}</li>{/each}
		</ul>
		<a class="go press" href={resolve('/')}>Открыть календарь<Icon name="arrow" size={18} /></a>
	</section>

	<!-- <p class="method">
		Как мерили. Было — аудит {auditDate.before}: Google PageSpeed Insights по thepolygon.ru и turniry.thepolygon.ru (лабораторные замеры Lighthouse), положение кнопки — на телефоне с экраном высотой 844 px.
		Стало — Lighthouse 13 по опубликованному прототипу на GitHub Pages, {auditDate.after}, мобильный профиль с имитацией медленной сети; для главной — медиана трёх замеров. И то и другое — лабораторные замеры, не данные реальных посетителей.
	</p> -->
</section>

<style>
	.ba {
		padding-block: var(--sp-5) var(--sp-7);
	}
	h1 {
		padding-bottom: var(--sp-3);
		border-bottom: var(--rule-bold);
		font-size: var(--fs-2xl);
		line-height: 1;
	}
	.lead {
		max-width: 44ch;
		margin-top: var(--sp-3);
		font-family: var(--font-serif);
		font-style: italic;
		font-size: var(--fs-lg);
		line-height: 1.4;
		color: var(--text);
	}
	h2 {
		margin-top: var(--sp-7);
		padding-bottom: var(--sp-2);
		border-bottom: var(--rule-bold);
		font-size: var(--fs-xl);
	}
	.rows {
		display: grid;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.rows li {
		display: grid;
		gap: var(--sp-1);
		padding: var(--sp-4) 0;
		border-bottom: var(--rule-thin);
	}
	.label {
		font-weight: 700;
	}
	.pair {
		display: flex;
		align-items: flex-end;
		flex-wrap: wrap;
		gap: var(--sp-2) var(--sp-4);
	}
	.pair > :global(svg) {
		flex: none;
		margin-bottom: 8px;
		color: var(--red);
	}
	.before,
	.after {
		display: grid;
	}
	small {
		font-size: var(--fs-xs);
		color: var(--muted);
	}
	/* Было — зачёркнуто и бледно, стало — крупно: главное число страницы */
	s {
		font-family: var(--font-display);
		font-size: var(--fs-xl);
		font-weight: 500;
		line-height: 1.1;
		color: var(--muted);
		text-decoration-color: var(--red);
		text-decoration-thickness: 3px;
	}
	b {
		font-family: var(--font-display);
		font-size: clamp(2rem, 1.5rem + 2.4vw, 3.25rem);
		font-weight: 700;
		line-height: 1;
		color: var(--ink);
	}
	.note {
		font-size: var(--fs-sm);
		color: var(--text);
	}
	.gain {
		display: inline-block;
		margin-left: var(--sp-2);
		padding: 0 6px;
		background: var(--red);
		color: var(--paper);
		font-weight: 700;
	}
	.added {
		display: grid;
		gap: var(--sp-2);
		margin: var(--sp-4) 0 0;
		padding: 0;
		list-style: none;
	}
	.added li {
		display: flex;
		gap: var(--sp-2);
		align-items: flex-start;
	}
	.added :global(svg) {
		flex: none;
		margin-top: 2px;
		color: var(--red);
	}
	.go {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		height: 48px;
		margin-top: var(--sp-5);
		padding: 0 var(--sp-5);
		background: var(--ink);
		color: var(--paper);
		font-weight: 700;
		text-decoration: none;
	}
	.method {
		max-width: 72ch;
		margin-top: var(--sp-7);
		padding-top: var(--sp-3);
		border-top: var(--rule-thin);
		font-size: var(--fs-xs);
		color: var(--muted);
	}
	@media (min-width: 900px) {
		.rows {
			grid-template-columns: 1fr 1fr;
			column-gap: var(--sp-7);
		}
		.added {
			grid-template-columns: 1fr 1fr;
			column-gap: var(--sp-7);
		}
	}
</style>
