<script lang="ts">
	import { asset, resolve } from '$app/paths';
	import { site } from '#lib/config/site.ts';
</script>

<a class="logo" href={resolve('/')} aria-label="{site.name} — на главную">
	<img src={asset('brand/logo.svg')} alt="" width="123" height="44" />
	<small>{site.tagline}</small>
</a>

<style>
	.logo {
		display: inline-flex;
		align-items: center;
		text-decoration: none;
	}
	img {
		height: 32px;
		width: auto;
	}
	small {
		margin-left: var(--sp-3);
		padding-left: var(--sp-3);
		border-left: 2px solid var(--ink);
		font-size: 11px;
		font-weight: 700;
		line-height: 1.3;
		text-transform: uppercase;
		max-width: 11ch;
	}
	@media (min-width: 720px) {
		img {
			height: 40px;
		}
	}
</style>
