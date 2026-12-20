<script lang="ts">
	import '#lib/styles/tokens.css';
	import '#lib/styles/base.css';
	import '#lib/styles/motion.css';
	import { setupPageTransitions } from '#lib/motion/page-transitions.ts';
	import oswaldCyr from '#lib/assets/fonts/oswald-cyr.woff2?url';
	import serifCyr from '#lib/assets/fonts/ptserif-i-cyr.woff2?url';
	import Header from '#lib/components/Header.svelte';
	import TabBar from '#lib/components/TabBar.svelte';
	import ToTop from '#lib/components/ToTop.svelte';
	import InstallBanner from '#lib/components/InstallBanner.svelte';
	import InstallSheet from '#lib/components/InstallSheet.svelte';
	import PwaToast from '#lib/components/PwaToast.svelte';
	import Snackbar from '#lib/components/Snackbar.svelte';
	import { favorites } from '#lib/favorites.svelte.ts';
	import { recent } from '#lib/recent.svelte.ts';
	import { plan } from '#lib/plan.svelte.ts';
	import { auth } from '#lib/auth.svelte.ts';
	import { site } from '#lib/config/site.ts';
	import { features } from '#lib/config/features.ts';
	import { resolve } from '$app/paths';
	import { pwa } from '#lib/pwa.svelte.ts';
	import { onMount } from 'svelte';

	let { children } = $props();

	setupPageTransitions();
	onMount(() => {
		pwa.start();
		favorites.start();
		recent.start();
		plan.start();
		auth.start(); // Supabase грузится, только если человек уже входил
	});
</script>

<svelte:head>
	<!-- Кириллица заголовков и курсива — на первом экране почти каждой страницы -->
	<link rel="preload" href={oswaldCyr} as="font" type="font/woff2" crossorigin="anonymous" />
	<link rel="preload" href={serifCyr} as="font" type="font/woff2" crossorigin="anonymous" />
	<meta name="description" content={site.description} />
</svelte:head>

<Header />
<main tabindex="-1">
	{@render children()}
</main>
<footer class="wrap footer">
	<p>{site.demoNote}. Данные о турнирах — из открытого календаря «Полигона».</p>
	<p class="links">
		{#if pwa.canInstall}
			<button type="button" class="install" onclick={() => pwa.install()}>Установить приложение</button>
		{/if}
		<a href={resolve('/archive')}>Архив и результаты</a>
		<a href={resolve('/before-after')}>Было и стало</a>
		{#if features.organizerStats}<a href={resolve('/organizers')}>Организаторам</a>{/if}
		<a href={site.links.original} rel="noopener">thepolygon.ru ↗</a>
	</p>
</footer>
<PwaToast />
<Snackbar />
<InstallBanner />
<InstallSheet />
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
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: var(--sp-4);
	}
	.install {
		padding: 0;
		border: 0;
		background: none;
		color: var(--ink);
		font: inherit;
		font-weight: 700;
		text-decoration: underline;
		cursor: pointer;
	}
	@media (min-width: 720px) {
		.footer {
			padding-bottom: var(--sp-6);
		}
	}
</style>
