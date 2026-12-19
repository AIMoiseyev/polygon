import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// BASE_PATH задаётся в GitHub Actions (/имя-репозитория). Локально — пусто.
const base = (process.env.BASE_PATH ?? '') as '' | `/${string}`;
// Адрес сайта — для абсолютных ссылок в превью (og:url, og:image) и разметке для поисковиков.
// new URL().origin приводит хост к нижнему регистру (имя владельца на GitHub — с заглавными)
const origin = new URL(process.env.SITE_ORIGIN ?? 'http://localhost:4173').origin;

export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter({ fallback: '404.html' }),
			paths: { base, origin },
		})
	]
});
