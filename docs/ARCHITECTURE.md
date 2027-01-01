# Архитектура: два режима работы

Один и тот же код работает в двух режимах.

| | Превью и публикация в Lovable | Свой сервер |
| --- | --- | --- |
| Включается | по умолчанию | `APP_MODE=selfhosted` |
| База данных | Lovable Cloud | PostgreSQL 16 по `DATABASE_URL` |
| Telegram | шлюз Lovable (`TELEGRAM_API_KEY`) | напрямую `api.telegram.org` (`TELEGRAM_BOT_TOKEN`) |
| Секрет вебхука | выводится из ключа подключения | только `TELEGRAM_WEBHOOK_SECRET` |
| Вход игрока | подпись Telegram (открытый ключ) | подпись Telegram (хеш по токену бота) |
| Сборка | Cloudflare Workers | Node.js (`NITRO_PRESET=node-server`) |

Без `APP_MODE=selfhosted` поведение не отличается от прежнего.

## Где читается режим

- **Сервер:** только `src/lib/app-mode.server.ts` читает `APP_MODE`:
  - `isSelfHosted()` — выбран ли серверный режим;
  - `isTelegramConfigured()` — задан ли ключ бота для текущего режима;
  - `assertSelfHostedConfig()` — при старте проверяет `DATABASE_URL`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET` и останавливает сервер со списком недостающих переменных. Вызывается в `src/server.ts`; `Dockerfile` запускает Node.js с `--import`, чтобы проверка сработала до приёма запросов.
- **Клиент:** режим не читает. Единственное исключение — `src/start.ts`: при сборке с `VITE_APP_SELFHOSTED=selfhosted` (её задаёт `Dockerfile` из того же `APP_MODE`) не подключается передача сессии Lovable Cloud.

Остальной код режим не проверяет, а вызывает эти функции.

## Что переключается

- `src/lib/duel-tables.server.ts`, `src/lib/chat-table.server.ts` — таблицы игры и чата: Lovable Cloud или `src/lib/pg-client.server.ts`.
- `src/lib/telegram-deliveries.server.ts` — квитанции бота (`telegram_bot_deliveries`).
- `src/lib/friends.server.ts` — статистика пары (`friend_statistics`).
- `src/lib/telegram-bot.server.ts` — отправка запросов в Telegram.
- `src/routes/api/public/telegram/webhook.ts` — проверка секрета вебхука.
- `src/routes/api/health.ts` — на своём сервере проверяет базу, иначе отвечает `{"status":"ok"}`.

Клиенты базы создаются при первом запросе, а не при загрузке модуля. В серверном режиме переменные `SUPABASE_*` и `VITE_SUPABASE_*` не нужны.

`src/lib/pg-client.server.ts`: значения передаются только параметрами запроса, имена таблиц и колонок проверяются по шаблону и списку. Для существующих серверных функций есть слой с теми же вызовами, что у Lovable Cloud (перечень методов — в начале раздела «Query builder» файла); новые запросы пишутся явным SQL.

Путь через Lovable Cloud в серверных модулях — переходный. После проверки переноса на сервере его можно удалить вместе с переключением.

## Схема базы

- `db/migrations/` — единственный источник схемы сервера. Применяется `scripts/migrate.mjs`, имена и SHA-256 применённых файлов хранятся в `schema_migrations`.
- `drizzle/` заморожен и относится только к Lovable Cloud.
- **Правило:** схема меняется только новыми файлами (`0002_...sql`, `0003_...sql`). Применённый файл менять нельзя: миграция остановится с ошибкой. Если изменение нужно и в превью, его добавляют в Lovable Cloud штатным способом Lovable, а затем проверяют совпадение:

  ```
  node scripts/check-schema-sync.mjs
  ```

  Скрипт сравнивает таблицы и колонки из `CREATE TABLE` обеих папок и завершается с ошибкой при расхождении. Таблица `telegram_bot_deliveries` создана в Lovable Cloud вне `drizzle/migrations/`, поэтому описана только в `db/migrations/` и в сравнении помечена примечанием.
- `db/seed/test-data.sql` — тестовые игроки, применяются только при `SEED_TEST_DATA=true`.

## Тесты

- `bun run test` — все тесты, работают без базы.
- `src/lib/selfhosted-postgres.test.ts` проходит настоящую дуэль, друзей, чат и вебхук на PostgreSQL. Пропускается, пока не задан `TEST_DATABASE_URL` (временная база, на которой выполнен `scripts/migrate.mjs`).
