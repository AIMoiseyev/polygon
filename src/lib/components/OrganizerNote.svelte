<script lang="ts">
	/** Одна тихая строка в ленте для второй аудитории — организаторов турниров. */
	import { resolve } from '$app/paths';
	import Icon from './Icon.svelte';
</script>

<a class="note press" href={resolve('/organizers')}>
	<span><b>Проводите турнир?</b> Покажите его атлетам, которым он подходит.</span>
	<span class="go">Организаторам<Icon name="arrow" size={18} /></span>
</a>

<style>
	.note {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--sp-1) var(--sp-3);
		margin-top: var(--sp-5);
		padding: var(--sp-3) 0;
		border-block: var(--rule-thin);
		color: var(--text);
		font-size: var(--fs-sm);
		line-height: 1.4;
		text-decoration: none;
	}
	.note b {
		color: var(--ink);
	}
	.go {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		color: var(--red);
		font-weight: 700;
	}
	.go :global(svg) {
		transition: transform var(--dur-fast) var(--ease-out);
	}
	.note:hover .go :global(svg) {
		transform: translateX(3px);
	}
</style>
