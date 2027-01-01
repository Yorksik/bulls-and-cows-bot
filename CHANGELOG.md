# Changelog

## Серверный режим (самостоятельный хостинг)

Приложение можно запускать на своём сервере с PostgreSQL 16 в Docker. Превью и публикация в Lovable работают как раньше.

- Режим `APP_MODE=selfhosted`: база через `DATABASE_URL`, запросы к Telegram напрямую, секрет вебхука только из `TELEGRAM_WEBHOOK_SECRET`. Режим читается в одном месте — `src/lib/app-mode.server.ts`.
- При старте в серверном режиме без `DATABASE_URL`, `TELEGRAM_BOT_TOKEN` или `TELEGRAM_WEBHOOK_SECRET` сервер останавливается со списком недостающих переменных.
- Схема сервера: `db/migrations/0001_init.sql`; тестовые игроки отдельно в `db/seed/test-data.sql`.
- Скрипты: `scripts/migrate.mjs` (миграции с контрольными суммами), `scripts/set-webhook.mjs` (регистрация вебхука), `scripts/check-schema-sync.mjs` (сверка схем сервера и Lovable Cloud).
- `GET /api/health` — проверка приложения и базы.
- `Dockerfile`, `docker-compose.yml` (db, migrate, bulls, caddy), `Caddyfile`, `.env.example`.
- Документация: `docs/DEPLOY.md`, `docs/ARCHITECTURE.md`.
- `postgres` перенесён в основные зависимости.
- Тесты серверного режима; тест на настоящем PostgreSQL запускается при заданном `TEST_DATABASE_URL`.
