<script lang="ts">
	/** Ошибка: нет сети (офлайн, страница не сохранена) или такой страницы нет. */
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { pwa } from '#lib/pwa.svelte.ts';

	const offline = $derived(pwa.offline || (page.status >= 500 && typeof navigator !== 'undefined' && !navigator.onLine));
</script>

<svelte:head>
	<title>{offline ? 'Нет сети' : 'Страница не найдена'} — Полигон</title>
</svelte:head>

<section class="wrap error">
	<span class="code" aria-hidden="true">{offline ? '—' : page.status}</span>
	{#if offline}
		<h1>Нет сети</h1>
		<p>Эта страница ещё не сохранена на устройстве. Без интернета открываются главная и турниры, которые вы уже смотрели.</p>
	{:else if page.status === 404}
		<h1>Такой страницы нет</h1>
		<p>Возможно, турнир убрали из календаря или в адресе опечатка.</p>
	{:else}
		<h1>Что-то сломалось</h1>
		<p>{page.error?.message}</p>
	{/if}
	<div class="actions">
		{#if offline}
			<button type="button" class="go press" onclick={() => location.reload()}>Повторить</button>
		{/if}
		<a class="home" href={resolve('/')}>Все старты</a>
	</div>
</section>

<style>
	.error {
		padding-block: var(--sp-7);
		max-width: 560px;
	}
	.code {
		display: block;
		font-family: var(--font-display);
		font-size: var(--fs-2xl);
		font-weight: 700;
		line-height: 1;
		color: var(--red);
	}
	h1 {
		margin-top: var(--sp-3);
		padding-top: var(--sp-3);
		border-top: var(--rule-bold);
		font-size: var(--fs-xl);
	}
	p {
		margin-top: var(--sp-3);
		color: var(--muted);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--sp-3);
		margin-top: var(--sp-5);
	}
	.go,
	.home {
		display: inline-flex;
		align-items: center;
		height: 44px;
		padding: 0 var(--sp-4);
		font-weight: 700;
		font-size: var(--fs-md);
		text-decoration: none;
	}
	.go {
		border: 0;
		background: var(--red);
		color: var(--paper);
		cursor: pointer;
	}
	.home {
		border: var(--rule-thin);
		color: var(--ink);
	}
</style>
