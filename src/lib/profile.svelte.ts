/**
 * Профиль атлета: город, уровень, клуб (таблица profiles).
 * По городу и уровню кабинет подбирает старты — «Подходит вам».
 */
import { getSupabase } from './supabase.ts';

export interface Athlete {
	city: string;
	level: string; // слаг из LEVELS (filters.ts) или ''
	club: string;
}

class Profile {
	/** null — ещё не загружен. */
	data = $state<Athlete | null>(null);
	failed = $state(false);
	#userId: string | null = null;

	async attach(userId: string) {
		this.#userId = userId;
		this.failed = false;
		try {
			const sb = await getSupabase();
			const { data, error } = await sb.from('profiles').select('city, level, club').maybeSingle();
			if (error) throw error;
			this.data = { city: data?.city ?? '', level: data?.level ?? '', club: data?.club ?? '' };
		} catch {
			this.failed = true;
		}
	}

	detach() {
		this.#userId = null;
		this.data = null;
	}

	/** Сохранить. Пустые поля — null в базе. */
	async save(next: Athlete): Promise<boolean> {
		if (!this.#userId) return false;
		const clean = { city: next.city.trim(), level: next.level, club: next.club.trim() };
		try {
			const sb = await getSupabase();
			const { error } = await sb.from('profiles').upsert({
				id: this.#userId,
				city: clean.city || null,
				level: clean.level || null,
				club: clean.club || null
			});
			if (error) throw error;
			this.data = clean;
			return true;
		} catch {
			return false;
		}
	}
}

export const profile = new Profile();
