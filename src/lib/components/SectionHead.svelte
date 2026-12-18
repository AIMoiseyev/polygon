<script lang="ts">
	/** Заголовок раздела в стиле «Полигона»: красный номер, uppercase, жирная линейка. */
	let { num, title, aside }: { num?: string; title: string; aside?: string } = $props();
</script>

<div class="head">
	{#if num}<span class="num">{num}</span>{/if}
	<h2>{title}</h2>
	{#if aside}<span class="aside">{aside}</span>{/if}
</div>

<style>
	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--sp-1) var(--sp-4);
		padding-bottom: var(--sp-2);
		border-bottom: var(--rule-bold);
	}
	.num,
	h2 {
		font-family: var(--font-display);
		font-size: var(--fs-xl);
		line-height: 1;
	}
	.num {
		font-weight: 700;
		color: var(--red);
	}
	.aside {
		margin-left: auto;
		font-family: var(--font-serif);
		font-style: italic;
		color: var(--muted);
	}
</style>
