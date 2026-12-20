<script lang="ts">
	/**
	 * «Я участвую» — старт попадает в план сезона в кабинете (нужен вход).
	 * Прошедший старт — «Я участвовал»: план сезона заодно и история выступлений.
	 */
	import { auth } from '#lib/auth.svelte.ts';
	import { plan } from '#lib/plan.svelte.ts';
	import Icon from './Icon.svelte';

	let { id, past = false }: { id: string; past?: boolean } = $props();

	const on = $derived(plan.has(id));
	let pop = $state(false);

	function toggle() {
		pop = !on;
		plan.toggle(id);
	}
</script>

{#if auth.configured}
	<button
		type="button"
		class="going press"
		class:on
		class:pop
		aria-pressed={on}
		onclick={toggle}
		onanimationend={() => (pop = false)}
	>
		<Icon name={on ? 'check' : 'flag'} size={18} />
		<span>{on ? (past ? 'Участвовал' : 'Участвую') : past ? 'Я участвовал' : 'Я участвую'}</span>
	</button>
{/if}

<style>
	.going {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		height: 40px;
		padding: 0 var(--sp-3);
		border: 1px solid var(--rule);
		background: var(--paper);
		color: var(--ink);
		font-size: var(--fs-sm);
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color var(--dur-fast),
			border-color var(--dur-fast),
			color var(--dur-fast);
	}
	.going:hover {
		border-color: var(--ink);
	}
	.on {
		background: var(--ink);
		border-color: var(--ink);
		color: var(--paper);
	}
	.pop :global(svg) {
		animation: going-pop 380ms var(--ease-out);
	}
	@keyframes going-pop {
		35% {
			transform: scale(1.3);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.pop :global(svg) {
			animation: none;
		}
	}
</style>
