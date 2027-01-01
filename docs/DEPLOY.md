# Запуск на своём сервере

Приложение, бот и база работают в Docker. Устройство режимов — в `docs/ARCHITECTURE.md`.

## Требования

- Ubuntu 22.04/24.04 (или другой Linux с Docker), 1 vCPU, от 1 ГБ памяти (лучше 2 ГБ), 15 ГБ диска.
- Docker Engine с Docker Compose v2, git.
- Домен с A-записью на сервер, открытые порты 80 и 443 (Telegram открывает игру только по HTTPS).
- Бот от @BotFather: токен и имя.

## Первый запуск

```bash
git clone <адрес репозитория> bulls && cd bulls
git update-index --skip-worktree .env   # см. «Файл .env» ниже
cp .env.example .env
nano .env                               # заполнить все значения
docker compose --profile proxy up -d --build
```

Порядок запуска: `db` → `migrate` (применяет `db/migrations/`) → `bulls` → `caddy` (HTTPS-сертификат выпускается сам).

Если на сервере уже есть свой Nginx или Caddy, запускайте без `--profile proxy` и направьте его на `127.0.0.1:3000` (`APP_BIND`, `APP_PORT`).

Если в `.env` не хватает `TELEGRAM_BOT_TOKEN` или `TELEGRAM_WEBHOOK_SECRET`, контейнер `bulls` остановится сразу с перечнем недостающих переменных: `docker compose logs bulls`.

### Файл .env

В репозитории уже лежит служебный `.env` Lovable (без секретов), он нужен превью. На сервере вы заменяете его своим. Команда `git update-index --skip-worktree .env` говорит git не замечать ваши правки, чтобы `git pull` не спотыкался и секреты не попали в коммит. Выполняется один раз после клонирования.

## Проверка

```bash
curl -f https://DOMAIN/api/health
```

Ожидается `{"status":"ok","db":"ok"}`. Ответ 503 означает, что приложение не видит базу.

## Вебхук бота

Один раз после первого запуска и после смены домена или секрета:

```bash
docker compose exec bulls node scripts/set-webhook.mjs
```

Скрипт берёт `PUBLIC_URL`, `TELEGRAM_BOT_TOKEN` и `TELEGRAM_WEBHOOK_SECRET` из `.env` и не печатает токен. Затем в @BotFather укажите адрес игры (`TELEGRAM_GAME_URL`) для кнопки меню бота.

## Миграции

Выполняются сами при каждом `up`. Вручную:

```bash
docker compose run --rm migrate
```

Каждый файл применяется в отдельной транзакции и записывается в `schema_migrations`. Если уже применённый файл изменён, миграция завершится с ошибкой и ничего не применит — верните файл и добавьте изменение новым файлом.

Тестовые игроки: `SEED_TEST_DATA=true` в `.env`, затем `docker compose run --rm migrate`.

## Обновление

```bash
docker compose exec db pg_dump -U postgres bulls > backup.sql   # бэкап перед обновлением
git pull
docker compose --profile proxy up -d --build
curl -f https://DOMAIN/api/health
```

Данные лежат в томе `pgdata` и при пересборке сохраняются.

## Бэкап и восстановление

```bash
mkdir -p backups
docker compose exec db pg_dump -U postgres bulls > backups/bulls-$(date +%F-%H%M).sql
```

Восстановление в пустую базу:

```bash
docker compose stop bulls
docker compose exec db dropdb -U postgres bulls
docker compose exec db createdb -U postgres bulls
docker compose exec -T db psql -U postgres bulls < backups/<файл>.sql
docker compose up -d bulls
```

Бэкап уже содержит `schema_migrations`, повторно миграции не применятся. Храните копии и вне сервера.

## Откат

Код: `git checkout <предыдущий коммит>` и `docker compose --profile proxy up -d --build`.

**Схему базы откатить можно только из бэкапа.** Обратных миграций нет: если новая версия уже изменила схему, верните код и восстановите базу из бэкапа, сделанного перед обновлением.

## Перенос на другой сервер

1. На старом сервере: `docker compose stop bulls`, затем бэкап.
2. На новом: клонировать репозиторий, перенести `.env`, выполнить `docker compose up -d db`.
3. Восстановить бэкап (раздел выше, без `dropdb`/`createdb` — база пуста), затем `docker compose --profile proxy up -d --build`.
4. Перевести A-запись домена, дождаться сертификата, выполнить `curl -f https://DOMAIN/api/health` и заново зарегистрировать вебхук.

## Полезное

```bash
docker compose ps
docker compose logs -f bulls
docker compose logs migrate
```
