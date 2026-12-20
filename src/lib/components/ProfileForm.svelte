<script lang="ts">
	/** Профиль атлета: город, уровень, клуб. По городу и уровню работает «Подходит вам». */
	import { fade } from 'svelte/transition';
	import { profile, type Athlete } from '#lib/profile.svelte.ts';
	import { LEVELS } from '#lib/filters.ts';
	import Icon from './Icon.svelte';

	let { cities }: { cities: string[] } = $props();

	let form = $state<Athlete>({ city: '', level: '', club: '' });
	let loadedFrom: Athlete | null = null;
	let busy = $state(false);
	let saved = $state(false);
	let failed = $state(false);

	// Профиль загрузился (или сохранился) — переносим в поля
	$effect(() => {
		const d = profile.data;
		if (d && d !== loadedFrom) {
			loadedFrom = d;
			form = { ...d };
		}
	});

	const dirty = $derived(
		!!profile.data &&
			(form.city.trim() !== profile.data.city || form.level !== profile.data.level || form.club.trim() !== profile.data.club)
	);

	async function submit(ev: SubmitEvent) {
		ev.preventDefault();
		busy = true;
		failed = false;
		const ok = await profile.save(form);
		busy = false;
		if (!ok) {
			failed = true;
			return;
		}
		saved = true;
		setTimeout(() => (saved = false), 2000);
	}
</script>

<section class="profile" id="profile" aria-labelledby="profile-title">
	<h2 id="profile-title">Профиль атлета</h2>

	{#if profile.failed}
		<p class="err">Не удалось загрузить профиль. Проверьте интернет и обновите страницу.</p>
	{:else}
		<form onsubmit={submit}>
			<label>
				<span>Город</span>
				<input name="city" list="profile-cities" autocomplete="address-level2" maxlength="80" placeholder="Например, Москва" bind:value={form.city} disabled={!profile.data} />
			</label>
			<datalist id="profile-cities">
				{#each cities as c (c)}<option value={c}></option>{/each}
			</datalist>

			<label>
				<span>Уровень</span>
				<select name="level" bind:value={form.level} disabled={!profile.data}>
					<option value="">Не выбран</option>
					{#each LEVELS as l (l.slug)}<option value={l.slug}>{l.label}</option>{/each}
				</select>
			</label>

			<label>
				<span>Клуб <small>— необязательно</small></span>
				<input name="club" maxlength="120" placeholder="Зал или команда" bind:value={form.club} disabled={!profile.data} />
			</label>

			<div class="row">
				<button class="save press" type="submit" disabled={!dirty || busy}>{busy ? 'Сохраняем…' : 'Сохранить'}</button>
				{#if saved}
					<span class="ok" transition:fade={{ duration: 150 }}><Icon name="check" size={16} />Сохранено</span>
				{/if}
			</div>
			{#if failed}<p class="err">Не удалось сохранить. Проверьте интернет и попробуйте ещё раз.</p>{/if}
		</form>
	{/if}
</section>

<style>
	h2 {
		padding-bottom: var(--sp-2);
		border-bottom: var(--rule-bold);
		font-size: var(--fs-xl);
	}
	form {
		display: grid;
		gap: var(--sp-3);
		margin-top: var(--sp-3);
	}
	label {
		display: grid;
		gap: 4px;
	}
	label > span {
		font-size: var(--fs-sm);
		font-weight: 700;
		color: var(--muted);
	}
	small {
		font-weight: 400;
	}
	input,
	select {
		width: 100%;
		height: 44px;
		padding: 0 var(--sp-3);
		border: 1px solid var(--rule);
		border-radius: 0;
		background: var(--paper);
		color: var(--ink);
		font: inherit;
		font-size: 16px; /* меньше — iPhone увеличивает страницу при фокусе */
		transition: border-color var(--dur-fast);
	}
	input:focus,
	select:focus {
		border-color: var(--ink);
		outline: none;
	}
	input:disabled,
	select:disabled {
		background: var(--gray);
	}
	.row {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
	}
	.save {
		height: 44px;
		padding: 0 var(--sp-5);
		border: 0;
		background: var(--ink);
		color: var(--paper);
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color var(--dur-fast),
			opacity var(--dur-fast);
	}
	.save:disabled {
		opacity: 0.35;
		cursor: default;
	}
	.ok {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		color: var(--ok);
		font-size: var(--fs-sm);
		font-weight: 700;
	}
	.err {
		margin-top: var(--sp-2);
		color: var(--red-dark);
		font-size: var(--fs-sm);
	}
</style>
