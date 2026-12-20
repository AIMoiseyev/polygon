<script lang="ts">
	/**
	 * Кабинет. Не вошли — форма входа/регистрации и зачем это нужно.
	 * Вошли — «Мои старты» (план сезона), «Подходит вам», профиль атлета, избранное, выход.
	 */
	import { onMount } from 'svelte';
	import { fade } from 'svelte/transition';
	import { resolve } from '$app/paths';
	import { auth } from '#lib/auth.svelte.ts';
	import { favorites } from '#lib/favorites.svelte.ts';
	import { plural, today, type EventSummary } from '#lib/events.ts';
	import { cityOptions } from '#lib/filters.ts';
	import { loadAllEvents } from '#lib/all-events.ts';
	import AuthForm from '#lib/components/AuthForm.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import SeasonPlan from '#lib/components/SeasonPlan.svelte';
	import Suggested from '#lib/components/Suggested.svelte';
	import ProfileForm from '#lib/components/ProfileForm.svelte';

	const day = today();
	let all = $state<Map<string, EventSummary> | null>(null);
	let reduce = $state(false);

	onMount(() => {
		reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		auth.connect();
	});

	// Турниры нужны только вошедшему: план сезона и подборка
	$effect(() => {
		if (auth.user && !all) loadAllEvents().then((m) => (all = m), () => {});
	});

	// Подсказки для поля «Город»: где больше предстоящих стартов
	const cities = $derived(
		all
			? cityOptions([...all.values()].filter((e) => e.end >= day && !e.online))
					.slice(0, 40)
					.map((c) => c.label)
			: []
	);

	let leaving = $state(false);
	async function signOut() {
		leaving = true;
		await auth.signOut();
		leaving = false;
	}

	const syncText = $derived(
		{
			local: 'только на этом устройстве',
			syncing: 'синхронизируем…',
			synced: 'в аккаунте — одинаково на всех устройствах',
			error: 'не удалось синхронизировать — сохранено на этом устройстве'
		}[favorites.sync]
	);
</script>

<svelte:head><title>Кабинет — Полигон</title></svelte:head>

<section class="wrap me">
	<h1>Кабинет</h1>

	{#if !auth.configured}
		<div class="box">
			<h2>Вход скоро появится</h2>
			<p>В этой сборке не подключён Supabase. Добавьте <code>PUBLIC_SUPABASE_URL</code> и <code>PUBLIC_SUPABASE_ANON_KEY</code> в <code>.env</code> (или в переменные GitHub Actions) — и здесь будет вход и регистрация.</p>
		</div>
	{:else if !auth.ready}
		<div class="skeleton" aria-label="Загрузка"></div>
	{:else if auth.user}
		<div class="account" in:fade={{ duration: 200 }}>
			<div class="who">
				<span class="avatar" aria-hidden="true">{(auth.user.name ?? auth.user.email).charAt(0).toUpperCase()}</span>
				<div>
					<p class="hello">{auth.user.name ? `Привет, ${auth.user.name}!` : 'Вы вошли'}</p>
					<p class="email">{auth.user.email}</p>
				</div>
			</div>

			<div class="cols">
				<div class="main">
					<SeasonPlan {all} {day} {reduce} />
					<Suggested {all} {day} />
				</div>

				<div class="side">
					<ProfileForm {cities} />

					<dl class="facts">
						<div>
							<dt>Избранное</dt>
							<dd>
								<a href={resolve('/favorites')}>{favorites.count} {plural(favorites.count, ['старт', 'старта', 'стартов'])}</a>
								<small class="sync" data-state={favorites.sync}>
									{#if favorites.sync === 'synced'}<Icon name="check" size={14} />{/if}{syncText}
								</small>
							</dd>
						</div>
					</dl>

					<button type="button" class="out press" onclick={signOut} disabled={leaving}>
						{leaving ? 'Выходим…' : 'Выйти'}
					</button>
					<p class="fine">После выхода избранное и план сезона останутся в аккаунте, а с этого устройства уберутся.</p>
				</div>
			</div>
		</div>
	{:else}
		<div class="guest" in:fade={{ duration: 200 }}>
			<div class="why">
				<h2>Ваши старты на всех устройствах</h2>
				{#if favorites.count}
					<p class="carry">{favorites.count} {plural(favorites.count, ['старт', 'старта', 'стартов'])} из избранного перенесём в аккаунт сразу после входа.</p>
				{/if}
			</div>
			<div class="form"><AuthForm /></div>
			<!-- На телефоне — под формой: сначала дело, потом объяснения -->
			<ul class="perks">
				<li>Избранное с телефона — и на компьютере</li>
				<li>Сохранённое не пропадёт при смене браузера</li>
				<li>План сезона: «Я участвую» и отсчёт дней до старта</li>
				<li>Старты под ваш город и уровень</li>
			</ul>
		</div>
	{/if}
</section>

<style>
	.me {
		padding-block: var(--sp-5) var(--sp-7);
	}
	h1 {
		padding-bottom: var(--sp-3);
		border-bottom: var(--rule-bold);
		font-size: var(--fs-2xl);
		line-height: 1;
	}
	h2 {
		font-size: var(--fs-xl);
	}
	.box,
	.guest,
	.account {
		margin-top: var(--sp-5);
	}
	.box p {
		margin-top: var(--sp-2);
		max-width: 60ch;
		color: var(--muted);
	}
	code {
		padding: 1px 4px;
		background: var(--gray);
		font-size: 0.9em;
	}
	.skeleton {
		height: 280px;
		margin-top: var(--sp-5);
		background: var(--gray);
	}

	.guest {
		display: grid;
		gap: var(--sp-5);
	}
	.perks {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.perks li {
		position: relative;
		padding: 6px 0 6px 20px;
		color: var(--text);
	}
	.perks li::before {
		content: '';
		position: absolute;
		left: 0;
		top: 50%;
		width: 10px;
		height: 3px;
		background: var(--red);
	}
	.carry {
		margin-top: var(--sp-3);
		padding: var(--sp-2) var(--sp-3);
		background: var(--gray);
		font-size: var(--fs-sm);
		font-weight: 700;
	}

	.who {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
	}
	.avatar {
		display: grid;
		place-items: center;
		width: 56px;
		height: 56px;
		background: var(--red);
		color: var(--paper);
		font-family: var(--font-display);
		font-size: 1.75rem;
		font-weight: 700;
	}
	.hello {
		font-family: var(--font-display);
		font-size: var(--fs-xl);
		font-weight: 600;
		text-transform: uppercase;
		line-height: 1.1;
	}
	.email {
		color: var(--muted);
		font-size: var(--fs-sm);
	}
	.cols {
		display: grid;
		gap: var(--sp-6);
		margin-top: var(--sp-5);
	}
	.main,
	.side {
		display: grid;
		gap: var(--sp-6);
		align-content: start;
		min-width: 0;
	}
	.side {
		gap: 0;
	}
	.facts {
		margin: var(--sp-5) 0 0;
	}
	.facts > div {
		display: grid;
		grid-template-columns: 8rem 1fr;
		gap: var(--sp-3);
		padding: var(--sp-3) 0;
		border-top: var(--rule-thin);
	}
	dt {
		color: var(--muted);
	}
	dd {
		margin: 0;
		font-weight: 700;
	}
	dd a {
		color: var(--ink);
	}
	.sync {
		display: flex;
		align-items: center;
		gap: 4px;
		margin-top: 2px;
		font-size: var(--fs-xs);
		font-weight: 400;
		color: var(--muted);
		transition: color var(--dur-base);
	}
	.sync[data-state='synced'] {
		color: var(--ok);
	}
	.sync[data-state='error'] {
		color: var(--red-dark);
	}
	.out {
		margin-top: var(--sp-5);
		height: 44px;
		padding: 0 var(--sp-5);
		border: 1px solid var(--rule);
		background: var(--paper);
		font-weight: 700;
		cursor: pointer;
	}
	.fine {
		margin-top: var(--sp-2);
		font-size: var(--fs-sm);
		color: var(--muted);
	}
	@media (min-width: 900px) {
		.cols {
			grid-template-columns: minmax(0, 1fr) 340px;
			gap: var(--sp-7);
		}
		.side {
			position: sticky;
			top: calc(var(--header-h) + var(--sp-5));
		}
	}
	@media (min-width: 720px) {
		.guest {
			grid-template-columns: 1fr minmax(0, 420px);
			grid-template-areas: 'why form' 'perks form';
			grid-template-rows: auto 1fr;
			align-items: start;
			gap: var(--sp-3) var(--sp-7);
		}
		.why {
			grid-area: why;
		}
		.form {
			grid-area: form;
		}
		.perks {
			grid-area: perks;
		}
	}
</style>
