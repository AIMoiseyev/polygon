/**
 * Флаги демонстрационных возможностей. false — возможность скрыта из интерфейса.
 */
export const features = {
	deadlineStrip: true, // лента «Скоро закрывается регистрация»
	compare: true, // сравнение двух стартов
	auth: true, // вход и личный кабинет (Supabase)
	calendarView: true, // месячная сетка
	organizerStats: true, // демо-отчёт для организаторов
	installPrompt: true // подсказка «Установить приложение»
} as const;
