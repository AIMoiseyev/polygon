/**
 * Переменные окружения. Supabase: только публичные значения (адрес проекта и anon key) —
 * их можно отдавать в браузер, данные защищает RLS (supabase/schema.sql).
 * Локально — в .env (см. .env.example), на GitHub — Settings → Secrets and variables → Actions → Variables.
 * Не заданы — вход просто недоступен, остальной сайт работает.
 */
import { defineEnvVars } from '@sveltejs/kit/env';

const optional = (value: string | undefined) => value?.trim() || undefined;

export const variables = defineEnvVars({
	PUBLIC_SUPABASE_URL: {
		public: true,
		static: true,
		schema: optional,
		description: 'Project URL из Supabase: Project Settings → API (https://xxxx.supabase.co)'
	},
	PUBLIC_SUPABASE_ANON_KEY: {
		public: true,
		static: true,
		schema: optional,
		description: 'anon (public) key из Supabase. НЕ service_role!'
	}
});
