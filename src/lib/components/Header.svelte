<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { nav, navIndex } from '#lib/config/site.ts';
	import { features } from '#lib/config/features.ts';
	import Logo from './Logo.svelte';
	import NavBadge from './NavBadge.svelte';

	const active = $derived(navIndex(page.route.id));
	const isActive = (href: string) => active >= 0 && nav[active].href === href;
</script>

<header class="header">
	<div class="wrap row">
		<Logo />
		<nav aria-label="Основная навигация">
			{#each nav as item (item.href)}
				<a href={resolve(item.href)} aria-current={isActive(item.href) ? 'page' : undefined}>
					{item.label}<NavBadge href={item.href} />
					{#if isActive(item.href)}<span class="underline" aria-hidden="true"></span>{/if}
				</a>
			{/each}
			<!-- Вторая аудитория — тише основного меню -->
			{#if features.organizerStats}
				<a class="aside" href={resolve('/organizers')} aria-current={page.route.id === '/organizers' ? 'page' : undefined}>Организаторам</a>
			{/if}
		</nav>
	</div>
</header>

<style>
	.header {
		position: sticky;
		top: 0;
		z-index: 20;
		background: var(--paper);
		border-bottom: var(--rule-bold);
		padding-top: env(safe-area-inset-top);
		view-transition-name: header;
	}
	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		min-height: var(--header-h);
	}
	nav {
		display: none;
		gap: var(--sp-5);
		align-self: stretch;
	}
	nav a {
		position: relative;
		display: flex;
		align-items: center;
		font-family: var(--font-display);
		font-size: var(--fs-md);
		font-weight: 500;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		text-decoration: none;
		transition: color var(--dur-fast);
	}
	nav .aside {
		margin-left: var(--sp-2);
		padding-left: var(--sp-5);
		border-left: var(--rule-thin);
		align-self: center;
		height: 20px;
		font-family: var(--font-body);
		font-size: var(--fs-sm);
		font-weight: 400;
		letter-spacing: 0;
		text-transform: none;
		color: var(--muted);
	}
	nav .aside[aria-current='page'] {
		color: var(--ink);
		font-weight: 700;
	}
	nav a > :global(.badge) {
		margin-left: 6px;
	}
	nav a:hover {
		color: var(--red);
	}
	/* Подчёркивание активного пункта: при переходе браузер плавно переносит его */
	.underline {
		position: absolute;
		inset: auto 0 -3px 0;
		height: 4px;
		background: var(--red);
		view-transition-name: nav-underline;
	}
	@media (min-width: 720px) {
		nav {
			display: flex;
		}
	}
</style>
