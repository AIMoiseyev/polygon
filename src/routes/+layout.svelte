<script lang="ts">
	import '#lib/styles/tokens.css';
	import '#lib/styles/base.css';
	import '#lib/styles/motion.css';
	import { setupPageTransitions } from '#lib/motion/page-transitions.ts';
	import oswaldCyr from '#lib/assets/fonts/oswald-cyr.woff2?url';
	import Header from '#lib/components/Header.svelte';
	import TabBar from '#lib/components/TabBar.svelte';
	import ToTop from '#lib/components/ToTop.svelte';
	import { site } from '#lib/config/site.ts';

	let { children } = $props();

	setupPageTransitions();
</script>

<svelte:head>
	<link rel="preload" href={oswaldCyr} as="font" type="font/woff2" crossorigin="anonymous" />
	<meta name="description" content={site.description} />
</svelte:head>

<Header />
<main tabindex="-1">
	{@render children()}
</main>
<footer class="wrap footer">
	<p>{site.demoNote}. Данные о турнирах — из открытого календаря «Полигона».</p>
	<p><a href={site.links.original} rel="noopener">thepolygon.ru ↗</a></p>
</footer>
<ToTop />
<TabBar />

<style>
	main {
		min-height: 60vh;
		outline: none; /* фокус сюда ставит кнопка «Наверх» — рамка не нужна */
	}
	.footer {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: var(--sp-2);
		margin-top: var(--sp-7);
		padding-block: var(--sp-5) calc(var(--tabbar-h) + var(--sp-5) + env(safe-area-inset-bottom));
		border-top: var(--rule-bold);
		font-size: var(--fs-sm);
		color: var(--muted);
	}
	@media (min-width: 720px) {
		.footer {
			padding-bottom: var(--sp-6);
		}
	}
</style>
