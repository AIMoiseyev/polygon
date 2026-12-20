<script lang="ts">
	/** «Успейте записаться»: турниры, где запись закрывается в ближайший месяц. Крупно — сколько дней осталось. */
	import { resolve } from '$app/paths';
	import { daysUntil, plural, shortDate, type EventSummary } from '#lib/events.ts';
	import { eventImage } from '#lib/images.ts';

	let { events, day, windowDays = 30 }: { events: EventSummary[]; day: string; windowDays?: number } =
		$props();

	const soon = $derived(
		events
			.filter((e) => e.regDeadline && e.start >= day)
			.map((e) => ({ e, left: daysUntil(e.regDeadline!, day) }))
			.filter(({ left }) => left >= 0 && left <= windowDays)
			.sort((a, b) => a.left - b.left)
	);
</script>

{#if soon.length}
	<section class="strip" aria-labelledby="deadline-title">
		<h2 id="deadline-title">Успейте записаться</h2>
		<ul>
			{#each soon as { e, left } (e.id)}
				{@const thumb = eventImage(e, 's')}
				<li data-vt="ev" style:--vt="dl-{e.id}">
					<a class="card press" href={resolve('/t/[id]', { id: e.id })} class:hot={left <= 7}>
						<span class="left">
							<b class:word={left === 0}>{left === 0 ? 'Сегодня' : left}</b>
							<small>{left === 0 ? 'последний день записи' : `${plural(left, ['день', 'дня', 'дней'])} до конца записи`}</small>
						</span>
						<span class="info">
							{#if thumb}
								<img data-thumb={e.id} src={thumb.src} style:background-color={thumb.color} alt="" width="40" height="40" loading="lazy" decoding="async" referrerpolicy="no-referrer" />
							{/if}
							<span>
								<span class="name">{e.name}</span>
								<span class="meta">{e.online ? 'Онлайн' : e.city}, запись до {shortDate(e.regDeadline!)}</span>
							</span>
						</span>
					</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	.strip {
		margin-block: var(--sp-4) var(--sp-5);
	}
	h2 {
		font-size: var(--fs-lg);
		margin-bottom: var(--sp-3);
	}
	ul {
		display: flex;
		gap: var(--sp-3);
		margin: 0 calc(var(--gutter) * -1);
		padding: 0 var(--gutter) var(--sp-2);
		list-style: none;
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		scroll-padding-inline: var(--gutter);
		scrollbar-width: none;
	}
	ul::-webkit-scrollbar {
		display: none;
	}
	li {
		flex: 0 0 min(72%, 280px);
		scroll-snap-align: start;
	}
	.card {
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
		height: 100%;
		padding: var(--sp-3);
		background: var(--ink);
		color: var(--paper);
		text-decoration: none;
		border-top: 4px solid var(--paper);
	}
	.card.hot {
		border-top-color: var(--red);
	}
	.left {
		display: flex;
		align-items: baseline;
		gap: var(--sp-2);
	}
	.left b {
		font-family: var(--font-display);
		font-size: 2.25rem;
		font-weight: 700;
		line-height: 1;
		color: var(--paper);
	}
	.left b.word {
		font-size: 1.5rem;
		text-transform: uppercase;
	}
	.hot .left b {
		color: var(--red);
	}
	.left small {
		font-size: var(--fs-sm);
		color: var(--rule);
	}
	.info {
		display: flex;
		gap: var(--sp-3);
		align-items: flex-start;
	}
	img {
		flex: none;
		width: 40px;
		height: 40px;
		object-fit: cover;
	}
	.name {
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
		font-weight: 700;
		line-height: 1.25;
	}
	.meta {
		display: block;
		margin-top: 2px;
		font-size: var(--fs-sm);
		color: var(--rule);
	}
	.card:hover .name {
		text-decoration: underline;
	}
	@media (min-width: 960px) {
		ul {
			margin: 0;
			padding: 0;
			overflow: visible;
			display: grid;
			grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
		}
	}
</style>
