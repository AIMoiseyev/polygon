<script lang="ts">
	import Icon from './Icon.svelte';
	let { value = $bindable('') }: { value?: string } = $props();
</script>

<label class="search">
	<Icon name="search" size={20} />
	<span class="visually-hidden">Поиск турнира</span>
	<input type="search" bind:value placeholder="Турнир или город" autocomplete="off" enterkeyhint="search" />
	{#if value}
		<button type="button" class="clear" aria-label="Очистить поиск" onclick={() => (value = '')}>
			<Icon name="close" size={18} />
		</button>
	{/if}
</label>

<style>
	/* Серое поле без рамки; рамка появляется при вводе */
	.search {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		min-width: 0;
		height: 44px;
		padding: 0 var(--sp-3);
		border: 1px solid transparent;
		background: var(--gray);
		color: var(--muted);
		transition:
			background-color var(--dur-fast),
			border-color var(--dur-fast);
	}
	.search:hover {
		border-color: var(--rule);
	}
	.search:focus-within {
		border-color: var(--ink);
		background: var(--paper);
		color: var(--ink);
	}
	input {
		flex: 1;
		min-width: 0;
		height: 100%;
		border: 0;
		outline: 0;
		background: none;
		color: var(--ink);
		font-size: 16px; /* меньше 16px — iOS увеличивает страницу при фокусе */
	}
	input::placeholder {
		color: var(--muted);
	}
	input::-webkit-search-cancel-button {
		display: none;
	}
	.clear {
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		border: 0;
		background: none;
		cursor: pointer;
		color: var(--muted);
		animation: var(--dur-fast) var(--ease-out) appear;
	}
	.clear:hover {
		color: var(--ink);
	}
	@keyframes appear {
		from {
			opacity: 0;
			transform: scale(0.6);
		}
	}
</style>
