<script lang="ts">
	/** Временная страница раздела, который появится на следующих шагах. */
	import SectionHead from './SectionHead.svelte';
	let { title, step, text }: { title: string; step: number; text: string } = $props();
</script>

<svelte:head><title>{title} — Полигон</title></svelte:head>

<section class="wrap placeholder">
	<SectionHead num={String(step).padStart(2, '0')} {title} aside="в работе" />
	<p>{text}</p>
</section>

<style>
	.placeholder {
		padding-top: var(--sp-6);
	}
	p {
		margin-top: var(--sp-4);
		max-width: 60ch;
		color: var(--text);
	}
</style>
