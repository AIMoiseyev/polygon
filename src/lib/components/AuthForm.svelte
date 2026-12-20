<script lang="ts">
	/** Вход и регистрация по почте и паролю. Переключатель сверху, поле «Имя» — только при регистрации. */
	import { slide } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { auth } from '#lib/auth.svelte.ts';
	import Icon from './Icon.svelte';

	type Mode = 'in' | 'up';
	let mode = $state<Mode>('in');
	let name = $state('');
	let email = $state('');
	let password = $state('');
	let show = $state(false);
	let busy = $state(false);
	let error = $state('');
	let info = $state('');

	const modes = [
		{ value: 'in', label: 'Вход' },
		{ value: 'up', label: 'Регистрация' }
	] as const;

	function switchTo(m: Mode) {
		mode = m;
		error = '';
		info = '';
	}

	async function submit(ev: SubmitEvent) {
		ev.preventDefault();
		error = '';
		info = '';
		if (mode === 'up' && password.length < 6) {
			error = 'Пароль слишком простой: нужно не меньше 6 символов.';
			return;
		}
		busy = true;
		const res = mode === 'in' ? await auth.signIn(email, password) : await auth.signUp(email, password, name);
		busy = false;
		if (!res.ok) error = res.error;
		else if (res.needsConfirm) info = 'Почти готово: откройте письмо от Supabase и подтвердите почту, затем войдите.';
	}
</script>

<form class="auth" onsubmit={submit}>
	<div class="switch" role="radiogroup" aria-label="Вход или регистрация" data-mode={mode}>
		<span class="thumb" aria-hidden="true"></span>
		{#each modes as m (m.value)}
			<button type="button" role="radio" aria-checked={mode === m.value} onclick={() => switchTo(m.value)}>{m.label}</button>
		{/each}
	</div>

	{#if mode === 'up'}
		<label class="field" transition:slide={{ duration: 200, easing: cubicOut }}>
			<span>Имя</span>
			<input bind:value={name} name="name" autocomplete="name" maxlength="80" placeholder="Как к вам обращаться" />
		</label>
	{/if}
	<label class="field">
		<span>Почта</span>
		<input bind:value={email} type="email" name="email" autocomplete="email" inputmode="email" required placeholder="you@example.com" />
	</label>
	<label class="field">
		<span>Пароль</span>
		<span class="pw">
			<input
				bind:value={password}
				type={show ? 'text' : 'password'}
				name="password"
				autocomplete={mode === 'in' ? 'current-password' : 'new-password'}
				minlength="6"
				required
				placeholder={mode === 'up' ? 'Не меньше 6 символов' : ''}
			/>
			<button type="button" class="eye" aria-label={show ? 'Скрыть пароль' : 'Показать пароль'} aria-pressed={show} onclick={() => (show = !show)}>
				{show ? 'Скрыть' : 'Показать'}
			</button>
		</span>
	</label>

	{#if error}
		<p class="msg err" role="alert" transition:slide={{ duration: 160 }}>{error}</p>
	{/if}
	{#if info}
		<p class="msg ok" role="status" transition:slide={{ duration: 160 }}><Icon name="check" size={16} />{info}</p>
	{/if}

	<button type="submit" class="go press" disabled={busy}>
		{#if busy}<span class="spin" aria-hidden="true"></span>{/if}
		{busy ? (mode === 'in' ? 'Входим…' : 'Создаём аккаунт…') : mode === 'in' ? 'Войти' : 'Создать аккаунт'}
	</button>
	<p class="fine">
		{mode === 'in' ? 'Нет аккаунта?' : 'Уже есть аккаунт?'}
		<button type="button" class="link" onclick={() => switchTo(mode === 'in' ? 'up' : 'in')}>
			{mode === 'in' ? 'Зарегистрируйтесь' : 'Войдите'}
		</button>
	</p>
</form>

<style>
	.auth {
		display: grid;
		gap: var(--sp-4);
		max-width: 420px;
	}
	/* Переключатель как «Список / Афиша»: плашка переезжает */
	.switch {
		position: relative;
		display: grid;
		grid-template-columns: 1fr 1fr;
		height: 44px;
		padding: 3px;
		background: var(--gray);
	}
	.thumb {
		position: absolute;
		inset: 3px auto 3px 3px;
		width: calc(50% - 3px);
		background: var(--ink);
		transition: transform var(--dur-base) var(--ease-out);
	}
	[data-mode='up'] .thumb {
		transform: translateX(100%);
	}
	.switch button {
		position: relative;
		border: 0;
		background: none;
		font-weight: 700;
		font-size: var(--fs-sm);
		color: var(--text);
		cursor: pointer;
		transition: color var(--dur-base);
	}
	.switch button[aria-checked='true'] {
		color: var(--paper);
	}
	.field {
		display: grid;
		gap: 6px;
	}
	.field > span:first-child {
		font-size: var(--fs-sm);
		font-weight: 700;
		color: var(--muted);
	}
	input {
		width: 100%;
		height: 44px;
		padding: 0 var(--sp-3);
		border: 1px solid var(--rule);
		background: var(--paper);
		font: inherit;
		font-size: 16px; /* меньше 16px — iPhone приближает страницу при вводе */
		color: var(--ink);
		transition: border-color var(--dur-fast);
	}
	input:focus {
		outline: none;
		border-color: var(--ink);
	}
	.pw {
		position: relative;
	}
	.pw input {
		padding-right: 88px;
	}
	.eye {
		position: absolute;
		top: 0;
		right: 0;
		height: 44px;
		padding: 0 var(--sp-3);
		border: 0;
		background: none;
		color: var(--muted);
		font-size: var(--fs-sm);
		cursor: pointer;
	}
	.msg {
		display: flex;
		gap: var(--sp-2);
		align-items: flex-start;
		padding: var(--sp-2) var(--sp-3);
		font-size: var(--fs-sm);
	}
	.err {
		background: rgb(226 11 45 / 0.08);
		color: var(--red-dark);
	}
	.ok {
		background: rgb(10 122 75 / 0.08);
		color: var(--ok);
	}
	.go {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--sp-2);
		height: 48px;
		border: 0;
		background: var(--red);
		color: var(--paper);
		font-weight: 700;
		font-size: var(--fs-md);
		cursor: pointer;
		transition:
			background var(--dur-fast),
			opacity var(--dur-fast);
	}
	.go:hover {
		background: var(--red-dark);
	}
	.go:disabled {
		opacity: 0.7;
		cursor: progress;
	}
	.spin {
		width: 16px;
		height: 16px;
		border: 2px solid rgb(255 255 255 / 0.4);
		border-top-color: var(--paper);
		border-radius: 50%;
		animation: spin 700ms linear infinite;
	}
	@keyframes spin {
		to {
			transform: rotate(1turn);
		}
	}
	.fine {
		font-size: var(--fs-sm);
		color: var(--muted);
	}
	.link {
		padding: 0;
		border: 0;
		background: none;
		color: var(--ink);
		font: inherit;
		font-weight: 700;
		text-decoration: underline;
		cursor: pointer;
	}
	@media (prefers-reduced-motion: reduce) {
		.thumb,
		.spin {
			transition: none;
			animation-duration: 2s;
		}
	}
</style>
