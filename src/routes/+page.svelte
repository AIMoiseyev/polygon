<script lang="ts" module>
	// Вступительная анимация обложки — только при первом открытии за сессию,
	// при возврате на главную она не повторяется.
	let introPlayed = false;
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { countUp } from '#lib/motion/count-up.ts';
	import { site } from '#lib/config/site.ts';
	import SectionHead from '#lib/components/SectionHead.svelte';

	// Шаг 0: цифры зафиксированы вручную. На шаге 1 они считаются из таблицы турниров.
	const stats = [
		{ value: '42', label: 'предстоящих стартов' },
		{ value: '405', label: 'турниров в базе' },
		{ value: '62', label: 'с результатами' }
	];

	const intro = !introPlayed;
	onMount(() => {
		introPlayed = true;
	});
</script>

<svelte:head>
	<title>{site.title}</title>
</svelte:head>

<section class="cover" class:intro>
	<div class="wrap">
		<p class="eyebrow">Сезон 26/27</p>
		<h1>Календарь стартов</h1>
		<p class="lead">Кроссфит, функциональное многоборье, фитнес-гонки и ГТО</p>
	</div>
</section>

<section class="wrap">
	<ul class="stats">
		{#each stats as s (s.label)}
			<li>
				{#if intro}<b {@attach countUp()}>{s.value}</b>{:else}<b>{s.value}</b>{/if}
				<span>{s.label}</span>
			</li>
		{/each}
	</ul>

	<div class="next">
		<SectionHead num="01" title="Ближайшие старты" aside="скоро здесь" />
		<p>На следующем шаге здесь появятся реальные турниры из таблицы «Полигона».</p>
	</div>
</section>

<style>
	.cover {
		position: relative;
		overflow: hidden;
		background: var(--ink);
		color: var(--paper);
		padding-block: var(--sp-6) var(--sp-5);
		isolation: isolate;
	}
	/* Фирменные красные полосы справа — без картинок, чистый CSS */
	.cover::after {
		content: '';
		position: absolute;
		inset: 0 -10% 0 auto;
		width: 32%;
		z-index: -1;
		background: repeating-linear-gradient(
			90deg,
			var(--red) 0 14px,
			transparent 14px 28px
		);
		transform: skewX(-18deg);
		opacity: 0.9;
	}
	.eyebrow {
		font-size: var(--fs-xs);
		font-weight: 700;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--red);
	}
	h1 {
		margin-top: var(--sp-2);
		font-size: var(--fs-2xl);
		font-weight: 700;
		max-width: 12ch;
	}
	.lead {
		margin-top: var(--sp-3);
		font-family: var(--font-serif);
		font-style: italic;
		color: var(--rule);
		max-width: 28ch;
	}
	.stats {
		display: flex;
		flex-wrap: wrap;
		margin: var(--sp-5) 0 0;
		padding: 0;
		list-style: none;
		border-block: 1px solid var(--ink);
	}
	.stats li {
		flex: 1 1 100px;
		padding: var(--sp-3) var(--sp-4);
	}
	.stats li:first-child {
		padding-left: 0;
	}
	.stats li + li {
		border-left: var(--rule-thin);
	}
	.stats b {
		display: block;
		font-family: var(--font-display);
		font-size: clamp(2rem, 1.5rem + 2vw, 2.75rem);
		font-weight: 600;
		line-height: 1;
		color: var(--red);
	}
	.stats span {
		display: block;
		margin-top: var(--sp-1);
		line-height: 1.3;
		font-size: var(--fs-xs);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--muted);
	}
	/* Вступление: текст поднимается по очереди, полосы въезжают справа */
	.intro .eyebrow,
	.intro h1,
	.intro .lead {
		animation: rise var(--dur-slow) var(--ease-out) both;
	}
	.intro h1 {
		animation-delay: 80ms;
	}
	.intro .lead {
		animation-delay: 160ms;
	}
	.intro::after {
		animation: stripes-in 900ms var(--ease-out) both;
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(16px);
		}
	}
	@keyframes stripes-in {
		from {
			transform: skewX(-18deg) translateX(60%);
			opacity: 0;
		}
	}
	@media (min-width: 720px) {
		.cover::after {
			width: 45%;
		}
	}
	.next {
		margin-top: var(--sp-7);
	}
	.next p {
		margin-top: var(--sp-4);
		color: var(--text);
	}
</style>
