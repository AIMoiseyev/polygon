/**
 * Клиент Supabase. Библиотека (~50 КБ gzip) грузится только когда нужна:
 * в кабинете или если в браузере уже есть сессия. Главная и карточки без входа её не качают.
 */
import { PUBLIC_SUPABASE_ANON_KEY, PUBLIC_SUPABASE_URL } from '$app/env/public';
import type { SupabaseClient } from '@supabase/supabase-js';

/** Ключ, под которым supabase-js хранит сессию в localStorage. */
export const AUTH_STORAGE_KEY = 'polygon:auth';

export const supabaseConfigured = Boolean(PUBLIC_SUPABASE_URL && PUBLIC_SUPABASE_ANON_KEY);

let client: Promise<SupabaseClient> | null = null;

export function getSupabase(): Promise<SupabaseClient> {
	if (!supabaseConfigured) return Promise.reject(new Error('Supabase не настроен'));
	client ??= import('@supabase/supabase-js').then(({ createClient }) =>
		createClient(PUBLIC_SUPABASE_URL!, PUBLIC_SUPABASE_ANON_KEY!, {
			auth: {
				storageKey: AUTH_STORAGE_KEY,
				persistSession: true, // сессия переживает перезапуск браузера и PWA
				autoRefreshToken: true,
				detectSessionInUrl: false // входим паролем, ссылок из писем нет
			}
		})
	);
	return client;
}

/** В браузере есть сохранённая сессия — значит, человек входил и Supabase нужен сразу. */
export const hasStoredSession = () => supabaseConfigured && localStorage.getItem(AUTH_STORAGE_KEY) !== null;
