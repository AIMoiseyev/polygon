<script lang="ts">
	/** Число у пункта меню: сколько стартов в избранном. «Подпрыгивает», когда меняется. */
	import { favorites } from '#lib/favorites.svelte.ts';

	let { href }: { href: string } = $props();
	const count = $derived(href === '/favorites' ? favorites.count : 0);
</script>

{#if count > 0}
	{#key count}
		<span class="badge" aria-label="{count} в избранном">{count > 99 ? '99+' : count}</span>
	{/key}
{/if}

<style>
	.badge {
		display: inline-grid;
		place-items: center;
		min-width: 18px;
		height: 18px;
		padding: 0 5px;
		background: var(--red);
		color: var(--paper);
		font-family: var(--font-sans);
		font-size: 11px;
		font-weight: 700;
		line-height: 1;
		letter-spacing: 0;
		animation: badge-pop 360ms var(--ease-out);
	}
	@keyframes badge-pop {
		0% { transform: scale(0.4); }
		60% { transform: scale(1.2); }
		100% { transform: scale(1); }
	}
	@media (prefers-reduced-motion: reduce) {
		.badge {
			animation: none;
		}
	}
</style>
