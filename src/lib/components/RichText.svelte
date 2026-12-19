<script lang="ts">
	/** Описание турнира: абзацы, списки и ссылки — без @html. */
	import type { Block, Inline } from '#lib/event-card.ts';
	let { blocks }: { blocks: Block[] } = $props();
</script>

{#snippet line(parts: Inline[])}
	{#each parts as part, i (i)}
		{#if part.href}<a href={part.href} target="_blank" rel="noopener nofollow">{part.text}</a>{:else}{part.text}{/if}
	{/each}
{/snippet}

<div class="rich">
	{#each blocks as block, i (i)}
		{#if block.type === 'ul'}
			<ul>
				{#each block.items as item, j (j)}<li>{@render line(item)}</li>{/each}
			</ul>
		{:else}
			<p>
				{#each block.lines as l, j (j)}{#if j > 0}<br />{/if}{@render line(l)}{/each}
			</p>
		{/if}
	{/each}
</div>

<style>
	.rich {
		max-width: 68ch;
		font-size: var(--fs-md);
		line-height: 1.6;
		color: var(--text);
	}
	p,
	ul {
		margin: 0 0 var(--sp-4);
	}
	ul {
		padding: 0;
		list-style: none;
	}
	li {
		position: relative;
		padding-left: 1.25em;
	}
	li + li {
		margin-top: var(--sp-1);
	}
	/* Маркер — красная чёрточка, в духе журнальной вёрстки */
	li::before {
		content: '';
		position: absolute;
		left: 0;
		top: 0.8em;
		width: 0.6em;
		height: 2px;
		background: var(--red);
	}
	a {
		color: var(--ink);
		text-decoration: underline;
		text-decoration-color: var(--red);
		text-underline-offset: 3px;
		overflow-wrap: anywhere;
	}
	a:hover {
		color: var(--red);
	}
</style>
