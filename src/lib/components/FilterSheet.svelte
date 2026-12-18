<script lang="ts">
	/** Телефон: все фильтры в панели снизу. Кнопка внизу сразу говорит, сколько стартов найдётся. */
	import { plural } from '#lib/events.ts';
	import type { EventSummary } from '#lib/events.ts';
	import type { FeedState } from '#lib/filter-state.svelte.ts';
	import FilterPanel from './FilterPanel.svelte';
	import Icon from './Icon.svelte';

	let { feed, events, found }: { feed: FeedState; events: EventSummary[]; found: number } = $props();
	let dialog: HTMLDialogElement;

	export function open() {
		dialog.showModal();
	}
</script>

<dialog bind:this={dialog} aria-labelledby="sheet-title" onclick={(e) => e.target === dialog && dialog.close()}>
	<div class="sheet">
		<header>
			<h2 id="sheet-title">Фильтры</h2>
			<button type="button" class="icon" aria-label="Закрыть" onclick={() => dialog.close()}><Icon name="close" /></button>
		</header>
		<div class="body"><FilterPanel {feed} {events} /></div>
		<footer>
			<button type="button" class="reset" onclick={() => feed.reset()}>Сбросить</button>
			<button type="button" class="show press" onclick={() => dialog.close()}>
				Показать {found} {plural(found, ['старт', 'старта', 'стартов'])}
			</button>
		</footer>
	</div>
</dialog>

<style>
	dialog {
		width: 100%;
		max-width: 560px;
		max-height: 88dvh;
		margin: auto auto 0;
		padding: 0;
		border: 0;
		background: var(--paper);
		color: var(--ink);
		transform: translateY(0);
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
	/* Затемнение фона проявляется вместе с панелью */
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
	.sheet {
		display: flex;
		flex-direction: column;
		max-height: 88dvh;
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
	.body {
		overflow-y: auto;
		padding: var(--sp-4) var(--gutter);
	}
	footer {
		display: flex;
		gap: var(--sp-3);
		padding: var(--sp-3) var(--gutter) calc(var(--sp-3) + env(safe-area-inset-bottom));
		border-top: var(--rule-thin);
	}
	.reset {
		padding: 0 var(--sp-3);
		border: 0;
		background: none;
		font-weight: 700;
		text-decoration: underline;
		cursor: pointer;
	}
	.show {
		flex: 1;
		height: 44px;
		border: 0;
		background: var(--red);
		color: var(--paper);
		font-weight: 700;
		font-size: var(--fs-md);
		cursor: pointer;
	}
</style>
