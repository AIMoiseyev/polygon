/**
 * Адрес афиши турнира: своя WebP-копия (static/img/t/), а если её нет — миниатюра с CDN.
 * Отдельно от events.ts: тот модуль используют и скрипты в Node, где нет $app/paths.
 */
import { asset } from '$app/paths';
import { IMAGE_SIZES, thumbUrl, type ImageSize, type PolygonEvent } from '#lib/events.ts';

type WithImage = Pick<PolygonEvent, 'id' | 'image' | 'img'>;

export interface EventImage {
	src: string;
	/** Своя копия — referrer не важен; для CDN Google обязательно no-referrer (иначе 429). */
	local: boolean;
	/** Цвет-подложка, пока картинка грузится. */
	color: string | undefined;
}

/** srcset из своих копий всех размеров — браузер берёт ближайшую по размеру экрана. Без своих копий — null. */
export function eventSrcset(e: WithImage): string | null {
	if (!e.img) return null;
	return (Object.keys(IMAGE_SIZES) as ImageSize[])
		.map((size) => `${eventImage(e, size)!.src} ${IMAGE_SIZES[size]}w`)
		.join(', ');
}

export function eventImage(e: WithImage, size: ImageSize): EventImage | null {
	if (e.img) {
		const path = `img/t/${e.id}-${e.img.v}-${size}.webp`;
		return { src: asset(path as Parameters<typeof asset>[0]), local: true, color: e.img.color };
	}
	const src = thumbUrl(e.image, IMAGE_SIZES[size]);
	return src ? { src, local: false, color: undefined } : null;
}
