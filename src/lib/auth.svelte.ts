/**
 * Вход и сессия (Supabase Auth, email + пароль).
 * После входа избранное из браузера переезжает в аккаунт и дальше синхронизируется (favorites.svelte.ts),
 * подтягиваются план сезона (plan.svelte.ts) и профиль атлета (profile.svelte.ts).
 */
import type { Session, User } from '@supabase/supabase-js';
import { favorites } from './favorites.svelte.ts';
import { plan } from './plan.svelte.ts';
import { profile } from './profile.svelte.ts';
import { getSupabase, hasStoredSession, supabaseConfigured } from './supabase.ts';

export interface Account {
	id: string;
	email: string;
	name: string | null;
}

type Result = { ok: true; needsConfirm?: boolean } | { ok: false; error: string };

class Auth {
	readonly configured = supabaseConfigured;
	user = $state<Account | null>(null);
	/** Уже известно, вошёл ли человек (до этого кабинет показывает заглушку). */
	ready = $state(false);
	#connected: Promise<void> | null = null;

	/** На каждой странице: Supabase поднимаем, только если человек уже входил. */
	start() {
		if (!this.configured || !hasStoredSession()) {
			this.ready = true;
			return;
		}
		this.connect();
	}

	/** В кабинете: поднимаем Supabase в любом случае (нужна форма входа). */
	connect(): Promise<void> {
		if (!this.configured) {
			this.ready = true;
			return Promise.resolve();
		}
		// Гость: форму можно показать сразу, Supabase догрузится, пока человек вводит почту
		if (!hasStoredSession()) this.ready = true;
		this.#connected ??= (async () => {
			const sb = await getSupabase();
			const { data } = await sb.auth.getSession();
			this.#apply(data.session);
			sb.auth.onAuthStateChange((event, session) => {
				// Внутри обработчика нельзя ждать другие вызовы Supabase — откладываем
				setTimeout(() => {
					if (event === 'SIGNED_OUT') {
						favorites.detach({ clear: true });
						plan.detach();
						profile.detach();
					}
					this.#apply(session);
				});
			});
			// Вернулись во вкладку (или в приложение) — подтягиваем изменения с других устройств
			document.addEventListener('visibilitychange', () => {
				if (document.visibilityState === 'visible' && this.user) {
					favorites.pull();
					plan.pull();
				}
			});
		})()
			.catch(() => {
				this.#connected = null; // нет сети — попробуем при следующем заходе в кабинет
			})
			.finally(() => (this.ready = true));
		return this.#connected;
	}

	async signIn(email: string, password: string): Promise<Result> {
		try {
			const sb = await getSupabase();
			const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
			return error ? { ok: false, error: message(error) } : { ok: true };
		} catch (e) {
			return { ok: false, error: message(e) };
		}
	}

	async signUp(email: string, password: string, name: string): Promise<Result> {
		try {
			const sb = await getSupabase();
			const { data, error } = await sb.auth.signUp({
				email: email.trim(),
				password,
				options: { data: { name: name.trim() } } // профиль создаст триггер в schema.sql
			});
			if (error) return { ok: false, error: message(error) };
			// Если в Supabase включено подтверждение почты, сессии ещё нет
			return { ok: true, needsConfirm: !data.session };
		} catch (e) {
			return { ok: false, error: message(e) };
		}
	}

	async signOut() {
		const sb = await getSupabase();
		await sb.auth.signOut({ scope: 'local' });
	}

	#apply(session: Session | null) {
		const prev = this.user?.id;
		this.user = session ? toAccount(session.user) : null;
		if (session && prev !== session.user.id) {
			favorites.attach(session.user.id);
			plan.attach(session.user.id);
			profile.attach(session.user.id);
		}
	}
}

const toAccount = (u: User): Account => ({
	id: u.id,
	email: u.email ?? '',
	name: (u.user_metadata?.name as string | undefined)?.trim() || null
});

/** Ошибки Supabase — понятным языком. */
function message(e: unknown): string {
	const err = e as { code?: string; message?: string; status?: number; name?: string };
	switch (err.code) {
		case 'invalid_credentials':
			return 'Неверная почта или пароль.';
		case 'user_already_exists':
		case 'email_exists':
			return 'Такая почта уже зарегистрирована — войдите.';
		case 'weak_password':
			return 'Пароль слишком простой: нужно не меньше 6 символов.';
		case 'email_not_confirmed':
			return 'Почта не подтверждена — проверьте письмо от Supabase.';
		case 'email_address_invalid':
		case 'validation_failed':
			return 'Проверьте адрес почты.';
		case 'over_request_rate_limit':
		case 'over_email_send_rate_limit':
			return 'Слишком много попыток. Подождите минуту.';
		case 'signup_disabled':
			return 'Регистрация сейчас выключена.';
	}
	if (err.name === 'AuthRetryableFetchError' || err.status === 0 || err.message === 'Failed to fetch' || !navigator.onLine)
		return 'Нет связи с сервером. Проверьте интернет.';
	return 'Не получилось. Попробуйте ещё раз.';
}

export const auth = new Auth();
