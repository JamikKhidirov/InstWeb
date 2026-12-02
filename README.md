<p align="center">
  <img src="docs/assets/architecture-animated.svg" alt="Анимированная архитектура Pixora" width="100%">
</p>

<h1 align="center">Pixora</h1>

<p align="center">
  <b>Две страницы + видео</b> под собственным брендом: React 18 + Express + Telegram + Docker.<br/>
  Главная со ссылкой, вход по демо-аккаунту и переход на видео после входа.
</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-18-61dafb?style=for-the-badge&logo=react&logoColor=white">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-5-646cff?style=for-the-badge&logo=vite&logoColor=white">
  <img alt="Express" src="https://img.shields.io/badge/Express-4-000000?style=for-the-badge&logo=express&logoColor=white">
  <img alt="Node" src="https://img.shields.io/badge/Node.js-22-339933?style=for-the-badge&logo=nodedotjs&logoColor=white">
  <img alt="nginx" src="https://img.shields.io/badge/nginx-1.24-009639?style=for-the-badge&logo=nginx&logoColor=white">
  <img alt="Telegram" src="https://img.shields.io/badge/Telegram-Bot%20API-26a5e4?style=for-the-badge&logo=telegram&logoColor=white">
</p>

<p align="center">
  <a href="docs/README.md">📚 Документация</a> ·
  <a href="docs/11-docker-two-pages.md">🐳 Docker и две страницы</a> ·
  <a href="docs/09-animated-architecture.md">🎬 Анимированная архитектура</a> ·
  <a href="docs/08-vps-full-guide.md">🛠️ Деплой на VPS</a> ·
  <a href="RESULT.md">✅ Итог</a>
</p>

> **Важно.** Это не клон Instagram и не фишинговая страница. Бренд, логотип и домен — свои, пароли хешируются и **никогда не покидают сервер**. В Telegram уходят только метаданные событий (визит, клик, вход, время, IP, браузер). Проект не связан с Instagram или Meta.

---

## Что умеет

| Возможность | Описание |
|---|---|
| `/` | **Главная страница:** внешняя ссылка из `LANDING_LINK` и кнопка «Войти» |
| `/login` | Форма входа с плавающими подписями, показом пароля и кнопкой «Забыли пароль?» |
| `/v` | **Короткая ссылка после входа:** редирект на `VIDEO_DEEPLINK` или `VIDEO_URL` |
| `/video` | Резервная страница с видео, защищена JWT |
| Внешний вид | Карточки в стиле Pixora, свой логотип-апертура. Без логотипов Instagram/Meta |
| Адаптив | На узких экранах мокап скрывается, карточки становятся полноширинными |
| Бэкенд | Express: вход, JWT (7 дней), bcrypt (cost 12), rate limit 30 попыток / 15 мин |
| Telegram | При старте — ссылки на страницы; при работе — визит, клик и вход. **Пароли не отправляются** |
| Аккаунты | Регистрации нет: демо-пользователя создаёт администратор командой `npm run user:add` |
| Docker | `Dockerfile` + `docker-compose.yml`: один контейнер с API и собранным фронтендом |
| Деплой | Docker + nginx + Let's Encrypt. Подробно — в `docs/11-docker-two-pages.md` |

## Стек

- **Frontend:** React 18, React Router 6, Vite 5, чистый CSS
- **Backend:** Node.js 20+, Express 4, bcryptjs, jsonwebtoken, helmet, express-rate-limit
- **Хранилище:** JSON-файл `server/data/users.json` (для демо; легко заменить на PostgreSQL)
- **Инфраструктура:** Docker, nginx (reverse proxy), systemd, certbot

## Структура проекта

```
InstagramWeb/
├─ client/                  # React-приложение (Vite)
│  ├─ index.html
│  ├─ vite.config.js        # прокси /api и /v → localhost:4000
│  └─ src/
│     ├─ pages/             # LandingPage, LoginPage, VideoPage
│     ├─ components/        # AuthLayout, FloatingInput, Logo, PhoneMockup
│     ├─ styles/global.css  # вся визуальная часть
│     ├─ api.js             # обёртка над fetch
│     ├─ analytics.js       # отправка событий «визит»/«клик»
│     └─ auth.js            # хранение JWT
├─ server/                  # Express API
│  ├─ src/
│  │  ├─ index.js           # точка входа, /v, статика, роуты, ошибки
│  │  ├─ config.js          # чтение .env
│  │  ├─ store.js           # JSON-хранилище пользователей
│  │  ├─ telegram.js        # ссылки при старте, вход и события
│  │  └─ routes/
│  │     ├─ auth.js         # login / me / logout
│  │     ├─ config.js       # публичные настройки страниц
│  │     └─ events.js       # визит / клик
│  ├─ scripts/add-user.js   # создание демо-аккаунта
│  ├─ data/                 # users.json (не коммитится)
│  └─ .env.example
├─ deploy/                  # альтернативный деплой без Docker
│  ├─ nginx.conf
│  ├─ pixora-api.service
│  └─ deploy.sh
├─ Dockerfile               # сборка клиента + запуск API
├─ docker-compose.yml       # контейнер, порт, volume, healthcheck
├─ .dockerignore
├─ docs/                    # подробная документация
└─ .github/workflows/ci.yml # сборка на GitHub Actions
```

---

## Быстрый старт через Docker (5 минут)

Нужен **Docker Desktop** (Windows/macOS) или **Docker Engine + Compose** (Linux).

### 1. Создать `server/.env`

```powershell
# Windows PowerShell
Copy-Item server\.env.example server\.env
```

```bash
# macOS / Linux
cp server/.env.example server/.env
```

Заполнить минимум:

```env
JWT_SECRET=<длинная случайная строка>
PUBLIC_URL=http://localhost:4000
LANDING_LINK=https://example.com
VIDEO_URL=https://www.youtube.com/watch?v=dQw4w9WgXcQ
TELEGRAM_BOT_TOKEN=<токен>
TELEGRAM_CHAT_ID=<chat_id>
```

### 2. Собрать и запустить

```bash
docker compose up -d --build
docker compose logs -f pixora
```

### 3. Создать демо-аккаунт

```bash
docker compose exec pixora npm run user:add -- demo@example.com demo_user "Password12345"
docker compose restart pixora
```

### 4. Открыть

- **http://localhost:4000/** — главная;
- **http://localhost:4000/login** — вход.

После успешного входа браузер уйдёт на `/v`, а `/v` — на `VIDEO_URL`
(или `VIDEO_DEEPLINK`). Подробно: [docs/11-docker-two-pages.md](docs/11-docker-two-pages.md).

---

## Локальный запуск без Docker (5 минут)

Нужен **Node.js 20+** (рекомендуется LTS 22) и npm. Проверка:

```bash
node -v
npm -v
```

### 1. Установить зависимости

Из **корня** проекта (не из `client/` и не из `server/`):

```bash
npm install
```

Проект использует npm workspaces — одной командой ставятся зависимости и фронтенда, и бэкенда.

### 2. Создать `server/.env`

**Windows (PowerShell):**

```powershell
Copy-Item server\.env.example server\.env
```

**macOS / Linux:**

```bash
cp server/.env.example server/.env
```

Открыть `server/.env` и как минимум задать:

```env
JWT_SECRET=<длинная случайная строка>
TELEGRAM_BOT_TOKEN=<токен бота>
TELEGRAM_CHAT_ID=<id чата>
```

Сгенерировать секрет:

```bash
# macOS / Linux / Git Bash
openssl rand -hex 32
```

```powershell
# Windows PowerShell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Как получить токен бота и chat_id — см. [docs/04-telegram.md](docs/04-telegram.md).

### 3. Создать демо-аккаунт

Регистрации на сайте нет — пользователя добавляет администратор:

```bash
npm run user:add -- demo@example.com demo_user "Пароль12345"
```

Требования: корректный email, логин 3–30 символов (латиница, цифры, `.`, `_`), пароль от 8 символов.
Пароль хешируется bcrypt и в открытом виде не сохраняется.

### 4. Запустить

```bash
npm run dev
```

Открыть:

- **http://localhost:5173/** — главная страница;
- **http://localhost:5173/login** — страница входа;
- **http://localhost:4000/api/health** — проверка API.

Войдите созданным аккаунтом — сайт уйдёт на видео, а в Telegram придёт уведомление о входе.
Откройте страницы и нажмите кнопки — придут события «открыта страница» и «клик».

### 5. Проверить production-сборку локально

```bash
npm run build
npm start
```

Открыть **http://localhost:4000/** — Node отдаст собранный фронтенд и API с одного порта.

> На Windows, если порт занят, закройте старый процесс: `Get-NetTCPConnection -LocalPort 4000 | Select-Object OwningProcess` и `Stop-Process -Id <PID>`.

---

## Переменные окружения

Все переменные — в `server/.env` (шаблон: `server/.env.example`).

| Переменная | Обязательно | По умолчанию | Назначение |
|---|---|---|---|
| `PORT` | нет | `4000` | Порт API |
| `NODE_ENV` | для прода | `development` | `production` на сервере |
| `JWT_SECRET` | **да** | — | Секрет подписи токенов, минимум 32 байта |
| `JWT_EXPIRES_IN` | нет | `7d` | Срок жизни сессии |
| `CLIENT_ORIGIN` | для CORS | `http://localhost:5173` | Разрешённые origin через запятую |
| `TRUST_PROXY` | за nginx | `true` | Брать IP из `X-Forwarded-For` |
| `SERVE_STATIC` | нет | `true` | Отдавать `client/dist` из Node |
| `PUBLIC_URL` | для TG | `http://localhost:4000` | Публичный адрес для ссылок при старте |
| `LANDING_LINK` | нет | — | Внешняя ссылка на главной |
| `LANDING_LINK_LABEL` | нет | `Открыть ссылку` | Подпись внешней ссылки |
| `VIDEO_URL` | для видео | — | Куда уйти после входа |
| `VIDEO_DEEPLINK` | нет | — | Диплинк в приложение (приоритетнее `VIDEO_URL`) |
| `STARTUP_NOTIFY` | нет | `true` | Отправлять ссылки при старте |
| `TELEGRAM_BOT_TOKEN` | для TG | — | Токен от @BotFather |
| `TELEGRAM_CHAT_ID` | для TG | — | Куда присылать (личка/группа/канал) |
| `TELEGRAM_ENABLED` | нет | `true` | Быстро выключить уведомления |
| `TZ_NAME` | нет | `Europe/Moscow` | Часовой пояс в сообщении |
| `GEOIP_ENABLED` | нет | `false` | Город по IP через ip-api.com |
| `DATA_DIR` | нет | `./data` | Каталог для `users.json` |

---

## Скрипты

| Команда | Что делает |
|---|---|
| `npm run dev` | API (`--watch`) + Vite одновременно |
| `npm run dev:api` | только API на :4000 |
| `npm run dev:web` | только фронтенд на :5173 |
| `npm run build` | сборка клиента в `client/dist` |
| `npm start` | API + раздача `client/dist` на :4000 |

---

## Документация

| Файл | О чём |
|---|---|
| [docs/README.md](docs/README.md) | **Анимированный хаб документации:** схемы, быстрый старт, навигация |
| [docs/01-local-start.md](docs/01-local-start.md) | Подробный локальный запуск: установка Node, `.env`, проверка, типичные ошибки |
| [docs/02-vps-deploy.md](docs/02-vps-deploy.md) | VPS с нуля: SSH, пользователь, firewall, Node, systemd, nginx |
| [docs/03-domain-https.md](docs/03-domain-https.md) | Домен, DNS, HTTPS через Let's Encrypt, автопродление |
| [docs/04-telegram.md](docs/04-telegram.md) | Бот, chat_id, формат сообщения, диагностика |
| [docs/05-troubleshooting.md](docs/05-troubleshooting.md) | Симптом → причина → решение |
| [docs/06-security.md](docs/06-security.md) | Что храним, что нет, чек-лист безопасности |
| [docs/07-github.md](docs/07-github.md) | Публикация в GitHub без утечки секретов |
| [docs/08-vps-full-guide.md](docs/08-vps-full-guide.md) | **Полный гайд по VPS:** от покупки сервера до HTTPS, обновлений и бэкапов |
| [docs/09-animated-architecture.md](docs/09-animated-architecture.md) | **Анимированная документация:** SVG-шапка, Mermaid-схемы архитектуры, последовательностей и деплоя |
| [docs/10-data-flow-by-files.md](docs/10-data-flow-by-files.md) | **Разбор по файлам:** где читаются поля, куда уходят данные и в каком файле отправляется Telegram |
| [docs/11-docker-two-pages.md](docs/11-docker-two-pages.md) | **Docker и две страницы:** главная, вход, редирект `/v` на видео, Telegram при старте, VPS + nginx |

---

## Безопасность в двух словах

- Пароли хешируются `bcrypt` (cost 12) и **не логируются и не отправляются** ни в Telegram, ни на фронтенд.
- В Telegram уходит только событие: `@username`, email, время, IP, браузер/ОС.
- JWT подписывается секретом из `.env`; файл `.env` в `.gitignore`.
- На `/api/auth/*` стоит rate limit (30 запросов / 15 минут с одного IP).
- Ответ при неверном логине всегда один и тот же — нельзя узнать, существует ли аккаунт.
- HTTPS обязателен в продакшене: см. [docs/03-domain-https.md](docs/03-domain-https.md).

Подробнее — [docs/06-security.md](docs/06-security.md).

---

## Ограничения демо

- Пользователи хранятся в JSON-файле: подходит для демонстрации и небольшой нагрузки, но не для высоконагруженного продакшена. Замена на PostgreSQL/SQLite — в `server/src/store.js`.
- Нет регистрации, подтверждения email, сброса пароля и 2FA: демо-аккаунт создаёт администратор.
- Нет входа через Facebook и кнопок магазинов приложений — они удалены.
- Логотип и название — собственные (Pixora). Логотипы Instagram/Meta не используются.
- Шрифт логотипа подгружается с Google Fonts; без интернета используется системный курсив.

## Лицензия и правовая заметка

Код можно использовать свободно в учебных и личных целях. Название и логотип Instagram/Meta не используются. Не размещайте этот проект под чужим брендом и не используйте для сбора чужих паролей — это незаконно.
