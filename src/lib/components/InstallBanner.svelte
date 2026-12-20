<script lang="ts">
	/**
	 * Плашка «Установить приложение». Не навязывается:
	 * только на главной, со второго визита или после прокрутки ленты, закрывается навсегда.
	 */
	import { onMount } from 'svelte';
	import { fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { page } from '$app/state';
	import { asset } from '$app/paths';
	import { pwa } from '#lib/pwa.svelte.ts';
	import { features } from '#lib/config/features.ts';
	import Icon from './Icon.svelte';

	let scrolled = $state(false);
	let reduce = $state(false);

	const show = $derived(
		features.installPrompt &&
			pwa.canInstall &&
			!pwa.dismissed &&
			page.route.id === '/' &&
			(pwa.visits >= 2 || scrolled)
	);

	onMount(() => {
		reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const onScroll = () => {
			if (scrollY > innerHeight) {
				scrolled = true;
				removeEventListener('scroll', onScroll);
			}
		};
		addEventListener('scroll', onScroll, { passive: true });
		return () => removeEventListener('scroll', onScroll);
	});
</script>

{#if show}
	<aside
		class="install-bar"
		aria-label="Установка приложения"
		transition:fly={{ y: 24, duration: reduce ? 0 : 320, easing: cubicOut }}
	>
		<img src={asset('icons/icon-192.png')} alt="" width="40" height="40" />
		<div class="text">
			<strong>Приложение</strong>
			<span>Старты под рукой, даже без сети</span>
		</div>
		<button type="button" class="go press" onclick={() => pwa.install()}>
			Установить
		</button>
		<button type="button" class="close" aria-label="Не показывать" onclick={() => pwa.dismiss()}>
			<Icon name="close" size={18} />
		</button>
	</aside>
{/if}

<style>
	.install-bar {
		position: fixed;
		left: var(--gutter);
		right: var(--gutter);
		bottom: calc(var(--tabbar-h) + env(safe-area-inset-bottom) + var(--sp-3));
		z-index: 30;
		display: flex;
		align-items: center;
		gap: var(--sp-3);
		height: var(--install-h);
		padding: 0 var(--sp-1) 0 var(--sp-3);
		background: var(--ink);
		color: var(--paper);
		box-shadow: var(--shadow);
	}
	img {
		flex: none;
		display: block;
	}
	.text {
		display: grid;
		min-width: 0;
		line-height: 1.25;
		overflow: hidden;
	}
	strong {
		font-family: var(--font-display);
		font-size: var(--fs-md);
		font-weight: 500;
		letter-spacing: 0.02em;
		text-transform: uppercase;
	}
	span {
		font-size: var(--fs-xs);
		color: rgb(255 255 255 / 0.7);
	}
	.go {
		flex: none;
		margin-left: auto;
		height: 36px;
		padding: 0 var(--sp-3);
		border: 0;
		background: var(--red);
		color: var(--paper);
		font-weight: 700;
		font-size: var(--fs-sm);
		cursor: pointer;
		transition: background var(--dur-fast);
	}
	.go:hover {
		background: var(--red-dark);
	}
	.close {
		flex: none;
		display: grid;
		place-items: center;
		width: 32px;
		height: 36px;
		border: 0;
		background: none;
		color: rgb(255 255 255 / 0.7);
		cursor: pointer;
		transition: color var(--dur-fast);
	}
	.close:hover {
		color: var(--paper);
	}
	/* Компьютер: карточка в правом нижнем углу, над лентой (слева — фильтры) */
	@media (min-width: 720px) {
		.install-bar {
			left: auto;
			right: var(--sp-5);
			bottom: var(--sp-5);
			width: 360px;
		}
	}
</style>
