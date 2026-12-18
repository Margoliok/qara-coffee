# Qara Coffee

Заказ кофе заранее в Telegram: приложение гостя, панель бариста, бот и сервер. Экраны общие с интерактивным макетом для показа заказчику.

| Папка | Что внутри |
|---|---|
| `js/`, `css/`, `assets/` | Общие экраны, логика оформления и картинки |
| `index.html`, `js/app.js`, `js/demo-data.js` | Демо для заказчика, работает без сервера |
| `miniapp/` | Приложение гостя в Telegram |
| `barista/` | Панель бариста и управляющего |
| `server/` | Сервер, бот, схема базы, тесты |
| `deploy/` | HTTPS и резервные копии |

План, сценарии и открытые вопросы: [docs/telegram-plan.md](docs/telegram-plan.md).

## Демо

Сборка не нужна:

```
python -m http.server 8000
```

Откройте http://localhost:8000. Вид можно задать в адресе: `?platform=android&season=winter&lang=ru&screen=menu`.

## Приложение на своём компьютере

Нужны Node.js 24 и Docker.

```
docker compose -p qara-dev -f docker-compose.dev.yml up -d --wait
cd server
npm install
cp .env.example .env
```

В `.env` поставьте `DEV_LOGIN=1`, затем:

```
npm run setup
npm run cli -- manager "Имя" 1234
npm run cli -- device b1
npm run dev
```

- Панель: http://localhost:3100/staff, введите код планшета, затем PIN.
- Гость: http://localhost:3100/app?dev=1. Число после `dev` задаёт гостя, поэтому можно проверить нескольких.

Кофейня принимает заказы, только пока открыта панель и идут часы работы. Начальные часы 08:00–22:00 тестовые, меняются в настройках панели.

Проверка кода: `npm run check` и `npm test` (нужна запущенная база).

## Telegram

1. Создайте бота в BotFather и запишите токен в `server/.env`, в `BOT_TOKEN`. Токен не хранится в git.
2. Укажите в `APP_URL` публичный HTTPS-адрес, который заканчивается на `/app`.
3. Запустите сервер и отправьте боту `/start`.

## Рабочий сервер

Домен должен указывать на сервер, порты 80 и 443 открыты.

```
cp .env.example .env
docker compose up -d --build
docker compose exec app node src/cli.ts manager "Имя" 1234
docker compose exec app node src/cli.ts device b1
```

Копии базы появляются в `backups/` раз в сутки, каждая проверяется восстановлением и хранится 14 дней. Их нужно дополнительно забирать на другой сервер: при потере этого они пропадут вместе с ним.

Адрес для внешнего мониторинга: `https://домен/health`.

Восстановление:

```
docker compose stop app
docker compose exec backup sh -c 'pg_restore --clean --if-exists --exit-on-error -d qara /backups/ИМЯ_ФАЙЛА.dump'
docker compose start app
```
