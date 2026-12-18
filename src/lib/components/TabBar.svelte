<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { nav } from '#lib/config/site.ts';
	import Icon from './Icon.svelte';

	const isActive = (href: string) =>
		href === '/' ? page.route.id === '/' : (page.route.id ?? '').startsWith(href);
	const activeIndex = $derived(nav.findIndex((item) => isActive(item.href)));
</script>

<nav class="tabbar" aria-label="Нижняя навигация" style:--count={nav.length}>
	{#if activeIndex >= 0}
		<span class="indicator" style:--i={activeIndex} aria-hidden="true"></span>
	{/if}
	{#each nav as item (item.href)}
		<a class="press" href={resolve(item.href)} aria-current={isActive(item.href) ? 'page' : undefined}>
			<Icon name={item.icon} size={22} />
			<span>{item.label}</span>
		</a>
	{/each}
</nav>

<style>
	.tabbar {
		position: fixed;
		inset: auto 0 0 0;
		z-index: 20;
		display: grid;
		grid-template-columns: repeat(var(--count), 1fr);
		height: calc(var(--tabbar-h) + env(safe-area-inset-bottom));
		padding-bottom: env(safe-area-inset-bottom);
		background: var(--ink);
		color: var(--paper);
		view-transition-name: tabbar;
	}
	/* Красная полоска над активной вкладкой */
	.indicator {
		position: absolute;
		top: 0;
		left: 0;
		width: calc(100% / var(--count));
		height: 3px;
		background: var(--red);
		transform: translateX(calc(var(--i) * 100%));
		transition: transform var(--dur-base) var(--ease-out);
		view-transition-name: tab-indicator;
	}
	/* Где есть View Transitions, полоску двигает браузер — своя анимация помешает */
	@supports (view-transition-name: none) {
		.indicator {
			transition: none;
		}
	}
	a {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		font-size: 11px;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		text-decoration: none;
		opacity: 0.6;
		transition:
			opacity var(--dur-base),
			transform var(--dur-fast) var(--ease-out);
	}
	a[aria-current='page'] {
		opacity: 1;
		color: var(--paper);
	}
	@media (min-width: 720px) {
		.tabbar {
			display: none;
		}
	}
</style>
