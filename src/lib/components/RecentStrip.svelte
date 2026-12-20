<script lang="ts">
	/**
	 * «Вы смотрели» на главной: последние открытые турниры, лентой вбок.
	 * Место под ленту резервирует скрипт в app.html (data-recent), чтобы страница не прыгала при загрузке.
	 */
	import { resolve } from '$app/paths';
	import { isUpcoming, shortDate, sportColor, type EventSummary } from '#lib/events.ts';
	import { eventImage } from '#lib/images.ts';
	import { recent } from '#lib/recent.svelte.ts';
	import { animateChange } from '#lib/motion/view-change.ts';
	import Icon from './Icon.svelte';

	let { events, day }: { events: EventSummary[]; day: string } = $props();

	// Свежие данные (если турнир ещё в ленте) важнее сохранённой копии: могли поменяться даты
	const fresh = $derived(new Map(events.map((e) => [e.id, e])));
	const items = $derived(recent.list.map((r) => fresh.get(r.id) ?? r));

	function done() {
		// Лента опустела — место под неё больше не нужно
		if (!recent.list.length) delete document.documentElement.dataset.recent;
	}
	const remove = (id: string) => animateChange(() => (recent.remove(id), done()));
	const clear = () => animateChange(() => (recent.clear(), done()));
</script>

<section class="recent" aria-labelledby="recent-title">
	{#if items.length}
		<header>
			<h2 id="recent-title">Вы смотрели</h2>
			<button type="button" class="clear" onclick={clear}>Очистить</button>
		</header>
		<ul>
			{#each items as e (e.id)}
				{@const thumb = eventImage(e, 's')}
				{@const past = !isUpcoming(e, day)}
				<li data-vt="ev" style:--vt="rc-{e.id}" style:--mark={sportColor(e.sport)} class:past>
					<a class="tile press" href={resolve('/t/[id]', { id: e.id })}>
						{#if thumb}
							<img data-thumb={e.id} src={thumb.src} style:background-color={thumb.color} alt="" width="48" height="48" loading="lazy" decoding="async" referrerpolicy="no-referrer" />
						{:else}
							<span class="ph" data-thumb={e.id} aria-hidden="true">{e.name.charAt(0)}</span>
						{/if}
						<span class="text">
							<span class="name">{e.name}</span>
							<span class="meta">{past ? 'прошёл' : e.start <= day ? 'идёт' : shortDate(e.start)} · {e.online ? 'онлайн' : e.city}</span>
						</span>
					</a>
					<button type="button" class="x" aria-label="Убрать из просмотренных: {e.name}" onclick={() => remove(e.id)}>
						<Icon name="close" size={14} />
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	.recent {
		margin-block: var(--sp-4);
	}
	/* Пока Svelte не загрузился — пустое место нужной высоты (см. app.html) */
	.recent:empty {
		display: none;
	}
	:global(:root[data-recent]) .recent:empty {
		display: block;
		height: var(--recent-h);
	}
	.recent {
		--recent-h: 108px;
	}
	header {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		height: 32px;
	}
	h2 {
		font-size: var(--fs-lg);
	}
	.clear {
		padding: 0;
		border: 0;
		background: none;
		color: var(--muted);
		font-size: var(--fs-sm);
		text-decoration: underline;
		cursor: pointer;
		transition: color var(--dur-fast);
	}
	.clear:hover {
		color: var(--ink);
	}
	ul {
		display: flex;
		gap: var(--sp-2);
		height: 76px;
		margin: 0 calc(var(--gutter) * -1);
		padding: var(--sp-1) var(--gutter) 0;
		list-style: none;
		overflow-x: auto;
		scroll-snap-type: x proximity;
		scroll-padding-inline: var(--gutter);
		scrollbar-width: none;
	}
	ul::-webkit-scrollbar {
		display: none;
	}
	li {
		position: relative;
		flex: 0 0 236px;
		scroll-snap-align: start;
	}
	.tile {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
		height: 64px;
		padding: var(--sp-2) 28px var(--sp-2) var(--sp-2);
		background: var(--gray);
		border-left: 3px solid var(--mark);
		text-decoration: none;
		transition: background var(--dur-fast);
	}
	.tile:hover {
		background: #ececec;
	}
	.tile:hover .name {
		color: var(--red);
	}
	img,
	.ph {
		flex: none;
		width: 48px;
		height: 48px;
		object-fit: cover;
	}
	.ph {
		display: grid;
		place-items: center;
		background: var(--red);
		color: var(--paper);
		font-family: var(--font-display);
		font-size: 1.25rem;
		font-weight: 700;
	}
	.past img,
	.past .ph {
		filter: grayscale(1);
		opacity: 0.7;
	}
	.text {
		display: grid;
		min-width: 0;
	}
	.name {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		font-weight: 700;
		font-size: var(--fs-sm);
		transition: color var(--dur-fast);
	}
	.meta {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		font-size: var(--fs-xs);
		color: var(--muted);
	}
	.x {
		position: absolute;
		top: 0;
		right: 0;
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		border: 0;
		background: none;
		color: var(--muted);
		cursor: pointer;
		transition: color var(--dur-fast);
	}
	.x:hover {
		color: var(--ink);
	}
	@media (min-width: 960px) {
		ul {
			margin: 0;
			padding: var(--sp-1) 0 0;
		}
		li {
			flex-basis: 288px;
		}
	}
</style>
