<script lang="ts">
	/** iPhone/iPad: Safari не умеет показывать окно установки — объясняем два шага. */
	import { pwa } from '#lib/pwa.svelte.ts';
	import Icon from './Icon.svelte';

	let dialog: HTMLDialogElement;

	$effect(() => {
		if (pwa.iosHelp && !dialog.open) dialog.showModal();
		if (!pwa.iosHelp && dialog.open) dialog.close();
	});
</script>

<dialog
	bind:this={dialog}
	aria-labelledby="install-title"
	onclose={() => (pwa.iosHelp = false)}
	onclick={(e) => e.target === dialog && dialog.close()}
>
	<header>
		<h2 id="install-title">Установить на iPhone</h2>
		<button type="button" class="icon" aria-label="Закрыть" onclick={() => dialog.close()}><Icon name="close" /></button>
	</header>
	<ol>
		<li>
			<span class="n">1</span>
			<span class="how">Нажмите <b>«Поделиться»</b> на панели Safari</span>
			<span class="sym"><Icon name="ios-share" size={22} /></span>
		</li>
		<li>
			<span class="n">2</span>
			<span class="how">Выберите <b>«На экран „Домой“»</b> и нажмите «Добавить»</span>
			<span class="sym"><Icon name="add-square" size={22} /></span>
		</li>
	</ol>
	<p>Иконка «Полигона» появится рядом с другими приложениями. Старты откроются на весь экран, а уже просмотренные — даже без сети.</p>
	<footer>
		<button type="button" class="ok press" onclick={() => dialog.close()}>Понятно</button>
	</footer>
</dialog>

<style>
	dialog {
		width: 100%;
		max-width: 480px;
		margin: auto auto 0;
		padding: 0;
		border: 0;
		background: var(--paper);
		color: var(--ink);
		transition:
			transform var(--dur-base) var(--ease-out),
			overlay var(--dur-base) allow-discrete,
			display var(--dur-base) allow-discrete;
	}
	dialog:not([open]) {
		transform: translateY(100%);
	}
	@starting-style {
		dialog[open] {
			transform: translateY(100%);
		}
	}
	dialog::backdrop {
		background: rgb(0 0 0 / 0.5);
		transition:
			opacity var(--dur-base) var(--ease-out),
			overlay var(--dur-base) allow-discrete,
			display var(--dur-base) allow-discrete;
	}
	dialog:not([open])::backdrop {
		opacity: 0;
	}
	@starting-style {
		dialog[open]::backdrop {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		dialog,
		dialog::backdrop {
			transition: none;
		}
	}
	@media (min-width: 720px) {
		dialog {
			margin: auto;
		}
	}
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: var(--sp-3) var(--gutter);
		border-bottom: var(--rule-bold);
	}
	h2 {
		font-size: var(--fs-lg);
	}
	.icon {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border: 0;
		background: none;
		cursor: pointer;
	}
	ol {
		list-style: none;
		margin: 0;
		padding: var(--sp-2) var(--gutter);
	}
	li {
		display: grid;
		grid-template-columns: 28px 1fr auto;
		align-items: center;
		gap: var(--sp-3);
		padding: var(--sp-3) 0;
		border-bottom: var(--rule-thin);
	}
	.n {
		font-family: var(--font-display);
		font-size: var(--fs-xl);
		font-weight: 700;
		line-height: 1;
		color: var(--red);
	}
	.how {
		line-height: 1.35;
	}
	/* Значок как в Safari — чтобы узнать его на экране */
	.sym {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		background: var(--gray);
		color: #007aff;
	}
	p {
		padding: var(--sp-2) var(--gutter) 0;
		font-size: var(--fs-sm);
		color: var(--muted);
	}
	footer {
		padding: var(--sp-4) var(--gutter) calc(var(--sp-4) + env(safe-area-inset-bottom));
	}
	.ok {
		width: 100%;
		height: 44px;
		border: 0;
		background: var(--ink);
		color: var(--paper);
		font-weight: 700;
		font-size: var(--fs-md);
		cursor: pointer;
	}
</style>
