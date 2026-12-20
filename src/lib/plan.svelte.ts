/**
 * План сезона: старты, где человек отметил «Я участвую» (таблица participations).
 * Только для вошедших — отметка должна быть на всех устройствах, а не в одном браузере.
 * Копия в браузере (polygon:plan) — чтобы после перезагрузки кнопка сразу была в верном состоянии.
 */
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { snackbar } from './snackbar.svelte.ts';
import { getSupabase } from './supabase.ts';

const KEY = 'polygon:plan';

export interface PlanEntry {
	id: string;
	at: number; // когда отметил
}

class Plan {
	list = $state<PlanEntry[]>([]);
	/** Есть вошедший человек — отметки уходят в аккаунт. */
	signedIn = $state(false);
	#ids = $derived(new Set(this.list.map((s) => s.id)));
	#userId: string | null = null;

	get count() {
		return this.list.length;
	}

	has(id: string) {
		return this.#ids.has(id);
	}

	start() {
		this.list = read();
	}

	async toggle(id: string) {
		const userId = this.#userId;
		if (!userId) {
			snackbar.show('Войдите, чтобы вести план сезона', { label: 'Войти', run: () => goto(resolve('/me')) });
			return;
		}
		const was = this.has(id);
		const before = this.list;
		this.#write(was ? before.filter((s) => s.id !== id) : [...before, { id, at: Date.now() }]);
		if (was) snackbar.show('Убрано из плана сезона', { label: 'Вернуть', run: () => this.toggle(id) });
		else snackbar.show('Добавлено в план сезона', { label: 'Открыть', run: () => goto(resolve('/me')) });
		try {
			const sb = await getSupabase();
			const { error } = was
				? await sb.from('participations').delete().eq('event_id', id)
				: await sb
						.from('participations')
						.upsert({ user_id: userId, event_id: id, status: 'going' }, { onConflict: 'user_id,event_id' });
			if (error) throw error;
		} catch {
			this.#write(before); // не сохранилось — возвращаем как было
			snackbar.show('Не удалось сохранить отметку. Проверьте интернет.');
		}
	}

	async attach(userId: string) {
		this.#userId = userId;
		this.signedIn = true;
		await this.pull();
	}

	detach() {
		this.#userId = null;
		this.signedIn = false;
		this.#write([]);
	}

	async pull() {
		if (!this.#userId) return;
		try {
			const sb = await getSupabase();
			const { data, error } = await sb.from('participations').select('event_id, created_at').order('created_at');
			if (error) throw error;
			this.#write(data.map((r) => ({ id: r.event_id as string, at: Date.parse(r.created_at as string) })));
		} catch {
			/* нет сети — остаётся копия из браузера */
		}
	}

	#write(list: PlanEntry[]) {
		this.list = list;
		localStorage.setItem(KEY, JSON.stringify(list));
	}
}

function read(): PlanEntry[] {
	try {
		const data = JSON.parse(localStorage.getItem(KEY) ?? '[]');
		return Array.isArray(data) ? data.filter((s) => typeof s?.id === 'string' && typeof s?.at === 'number') : [];
	} catch {
		return [];
	}
}

export const plan = new Plan();
