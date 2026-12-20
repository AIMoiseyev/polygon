<script lang="ts" module>
	/** Набор иконок (24×24, stroke). Новую иконку добавлять сюда. */
	const paths = {
		list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
		calendar: 'M4 5h16v16H4zM4 10h16M9 3v4M15 3v4',
		bookmark: 'M6 3h12v18l-6-4-6 4z',
		user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
		search: 'M10.5 18a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15zM21 21l-5-5',
		arrow: 'M5 12h14M13 6l6 6-6 6',
		up: 'M12 19V5M6 11l6-6 6 6',
		back: 'M19 12H5M11 6l-6 6 6 6',
		external: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
		check: 'M5 12l5 5L20 7',
		close: 'M6 6l12 12M18 6 6 18',
		share: 'M12 3v13M7 8l5-5 5 5M5 14v7h14v-7',
		filter: 'M4 6h16M7 12h10M10 18h4',
		grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
		rows: 'M4 5h16v4H4zM4 15h16v4H4z',
		'ios-share': 'M12 3v12M8 7l4-4 4 4M8 11H5v10h14V11h-3',
		'add-square': 'M4 4h16v16H4zM12 8v8M8 12h8',
		download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
		offline: 'M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 12.6a10 10 0 0 1 5-2.5M19 12.6a10 10 0 0 0-2.4-1.8M2 8.8a15 15 0 0 1 4.3-2.6M22 8.8A15 15 0 0 0 11 5M12 20h.01',
		refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
		pin: 'M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12zM12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
		flag: 'M5 21V4h12l-2.5 4.5L17 13H5'
	} as const;
	export type IconName = keyof typeof paths;
</script>

<script lang="ts">
	let { name, size = 24 }: { name: IconName; size?: number } = $props();
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="2"
	stroke-linecap="square"
	stroke-linejoin="miter"
	aria-hidden="true"
>
	<path d={paths[name]} />
</svg>
