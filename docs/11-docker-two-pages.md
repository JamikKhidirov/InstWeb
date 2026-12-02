# 11. Две страницы, видео и Docker

<p align="center"><img src="assets/divider-animated.svg" alt="" width="100%"></p>

Этот документ описывает готовый сценарий:

1. **Главная страница** `/` — внешняя ссылка, которую задаёт администратор.
2. **Страница входа** `/login` — проверка демо-аккаунта.
3. После успешного входа сайт **уходит на видео** по короткой ссылке `/v`
   (обычный URL или диплинк в приложение).
4. **Резервная страница** `/video` — если видео не задано или нужен встроенный плеер.
5. **Docker** — один контейнер с API и собранным React-фронтендом.
6. **Telegram** — при старте бот присылает ссылки на страницы.

> **Безопасность.** Пароль проверяется на сервере через `bcrypt.compare` и
> никуда не пересылается. В Telegram уходят только публичные ссылки и метаданные
> событий. Пароли в открытом виде не хранятся и не логируются.

---

## 1. Как это работает

```mermaid
flowchart LR
    U["👤 Пользователь"] -->|"открывает"| L["🏠 / <br/>главная"]
    L -->|"кнопка «Войти»"| A["🔐 /login"]
    A -->|"POST /api/auth/login"| S["⚙️ Express"]
    S -->|"bcrypt.compare"| D[("🗄️ users.json")]
    S -->|"JWT"| A
    A -->|"успех: location.replace('/v')"| V["🔗 /v"]
    V -->|"302"| T["🎬 VIDEO_DEEPLINK<br/>или VIDEO_URL"]
    V -->|"если видео не задано"| P["🎬 /video"]

    S -.->|"старт сервера"| TG["✈️ Telegram"]
    TG -.->|"ссылки на /, /login, /video"| C["📱 Чат"]

    classDef b fill:#0e2a3d,stroke:#2ec5ff,color:#eaf0ff;
    classDef s fill:#2a1438,stroke:#b44dff,color:#eaf0ff;
    classDef t fill:#0e2a1d,stroke:#22c55e,color:#eafff2;
    class L,A,V,P b;
    class S,D s;
    class TG,C,T t;
```

### Маршруты

| Маршрут | Что делает |
|---|---|
| `/` | Главная: внешняя ссылка `LANDING_LINK` и кнопка «Войти» |
| `/login` | Форма входа. После успеха вызывает `window.location.replace("/v")` |
| `/v` | Короткий редирект на `VIDEO_DEEPLINK`, иначе на `VIDEO_URL`, иначе на `/video` |
| `/video` | Резервная страница с встроенным плеером, защищена JWT |
| `/api/config` | Публичные настройки: ссылка на главной и URL видео |
| `/api/health` | Проверка, что контейнер жив |

**Почему `/v` — отдельный маршрут на сервере?**
Потому что редирект должен работать и в dev-режиме (Vite проксирует `/v`),
и в production. Браузер уходит с сайта одним переходом, а не через React-роутер.

---

## 2. Файлы, которые за это отвечают

| Файл | Роль |
|---|---|
| `client/src/pages/LandingPage.jsx` | Главная страница и внешняя ссылка |
| `client/src/pages/LoginPage.jsx` | Форма входа и переход на `/v` |
| `client/src/pages/VideoPage.jsx` | Резервная страница с видео |
| `client/src/App.jsx` | Маршруты `/`, `/login`, `/video` |
| `client/vite.config.js` | Прокси `/api` и `/v` на Express в dev |
| `server/src/routes/config.js` | `GET /api/config` |
| `server/src/index.js` | Маршрут `/v`, статика, запуск |
| `server/src/telegram.js` | `notifyStartup()` и события |
| `server/src/config.js` | Чтение `.env` |
| `Dockerfile` | Сборка клиента и запуск сервера |
| `docker-compose.yml` | Контейнер, порт, volume, healthcheck |
| `.dockerignore` | Что не попадает в образ |

---

## 3. Переменные окружения

Все значения — в `server/.env` (шаблон `server/.env.example`).
В Docker этот же файл подключается через `env_file`.

| Переменная | Обязательно | Пример | Назначение |
|---|---|---|---|
| `JWT_SECRET` | **да** | `openssl rand -hex 32` | Подпись токенов |
| `PUBLIC_URL` | для Telegram | `https://pixora.example.com` | Публичный адрес для ссылок в боте |
| `LANDING_LINK` | нет | `https://example.com/promo` | Внешняя ссылка на главной |
| `LANDING_LINK_LABEL` | нет | `Открыть акцию` | Подпись этой ссылки |
| `VIDEO_URL` | для видео | `https://youtu.be/ID` | Куда уйти после входа |
| `VIDEO_DEEPLINK` | нет | `vnd.youtube://ID` | Диплинк в приложение (приоритетнее) |
| `STARTUP_NOTIFY` | нет | `true` | Отправлять ссылки при старте |
| `TELEGRAM_BOT_TOKEN` | для TG | `123456:ABC...` | Токен от `@BotFather` |
| `TELEGRAM_CHAT_ID` | для TG | `123456789` | Куда присылать |
| `TELEGRAM_ENABLED` | нет | `true` | Выключатель уведомлений |
| `CLIENT_ORIGIN` | для CORS | `https://pixora.example.com` | Разрешённые origin |
| `TRUST_PROXY` | за nginx | `true` | Реальный IP из `X-Forwarded-For` |
| `SERVE_STATIC` | нет | `true` | Отдавать `client/dist` из Node |
| `DATA_DIR` | в Docker | `/app/server/data` | Каталог `users.json` |
| `TZ_NAME` | нет | `Europe/Moscow` | Время в сообщениях |
| `GEOIP_ENABLED` | нет | `false` | Город по IP |

### Что важнее: `VIDEO_DEEPLINK` или `VIDEO_URL`

- Если задан `VIDEO_DEEPLINK`, `/v` ведёт на него.
- Если диплинк пуст — на `VIDEO_URL`.
- Если пусты оба — на `/video` (встроенный плеер).
- На компьютере диплинк может не открыться, если приложение не установлено.
  Для десктопа надёжнее `VIDEO_URL`, для мобильных — `VIDEO_DEEPLINK`.

Примеры:

```env
# YouTube: веб + приложение
VIDEO_URL=https://www.youtube.com/watch?v=dQw4w9WgXcQ
VIDEO_DEEPLINK=vnd.youtube://dQw4w9WgXcQ

# Только веб
VIDEO_URL=https://vimeo.com/76979871
VIDEO_DEEPLINK=

# Прямой mp4
VIDEO_URL=https://example.com/video.mp4
VIDEO_DEEPLINK=
```

---

## 4. Запуск через Docker (основной способ)

Нужен **Docker Desktop** (Windows/macOS) или **Docker Engine + Compose** (Linux).

Проверка:

```bash
docker --version
docker compose version
```

### Шаг 1. Создать `server/.env`

**Windows PowerShell:**

```powershell
Copy-Item server\.env.example server\.env
```

**macOS / Linux:**

```bash
cp server/.env.example server/.env
```

Заполнить минимум:

```env
JWT_SECRET=<длинная случайная строка>
PUBLIC_URL=http://localhost:4000
LANDING_LINK=https://example.com
LANDING_LINK_LABEL=Открыть ссылку
VIDEO_URL=https://www.youtube.com/watch?v=dQw4w9WgXcQ
VIDEO_DEEPLINK=
TELEGRAM_BOT_TOKEN=<токен>
TELEGRAM_CHAT_ID=<chat_id>
STARTUP_NOTIFY=true
```

Сгенерировать `JWT_SECRET`:

```bash
openssl rand -hex 32
```

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> `server/.env` уже в `.gitignore` и не попадёт в git или в Docker-образ.

### Шаг 2. Собрать и запустить

Из корня проекта:

```bash
docker compose up -d --build
```

Проверить:

```bash
docker compose ps
docker compose logs -f pixora
```

Ожидаемые строки:

```
[store] пользователей в базе: 0 (/app/server/data/users.json)
[api] Pixora API слушает http://localhost:4000
[api] публичный адрес: http://localhost:4000
[telegram] ссылки на страницы отправлены
```

Открыть:

- **http://localhost:4000/** — главная;
- **http://localhost:4000/login** — вход;
- **http://localhost:4000/api/health** — здоровье API.

### Шаг 3. Создать демо-аккаунт

Регистрации на сайте нет. Пользователя создаёт администратор.

Если контейнер уже запущен:

```bash
docker compose exec pixora npm run user:add -- demo@example.com demo_user "Password12345"
docker compose restart pixora
```

> Перезапуск нужен потому, что список пользователей хранится в памяти процесса
> и загружается из `users.json` при старте.

Можно создать пользователя **до** первого запуска:

```bash
docker compose build
docker compose run --rm pixora npm run user:add -- demo@example.com demo_user "Password12345"
docker compose up -d
```

Пароль хешируется bcrypt и в открытом виде не сохраняется.

### Шаг 4. Проверить вход и переход на видео

1. Открыть `http://localhost:4000/login`.
2. Ввести `demo_user` и `Password12345`.
3. После успеха браузер уйдёт на `/v`, а `/v` — на `VIDEO_URL`
   (или `VIDEO_DEEPLINK`).
4. Если видео не задано, откроется `/video`.

Проверить редирект без браузера:

```bash
curl -I http://localhost:4000/v
# HTTP/1.1 302 Found
# Location: https://www.youtube.com/watch?v=...
```

---

## 5. Telegram: ссылки при старте

При запуске сервер вызывает `notifyStartup({ publicUrl })`.
Сообщение выглядит так:

```
🚀 Pixora запущена

🏠 Главная: https://pixora.example.com/
🔐 Вход: https://pixora.example.com/login
🎬 Видео: https://pixora.example.com/video
🕒 Время: 02.12.2026, 18:30 (Europe/Moscow)

ℹ️ /video открывается только после успешного входа в демо-аккаунт.
```

Что нужно:

1. `TELEGRAM_BOT_TOKEN` и `TELEGRAM_CHAT_ID` заполнены.
2. `TELEGRAM_ENABLED` не равен `false`.
3. `STARTUP_NOTIFY` не равен `false`.
4. `PUBLIC_URL` — реальный адрес, а не `localhost`, если сайт на сервере.
5. Вы хотя бы раз написали боту `/start`, иначе он не сможет писать вам.

Проверить вручную:

```bash
curl -s "https://api.telegram.org/bot<ТОКЕН>/getMe"
curl -s "https://api.telegram.org/bot<ТОКЕН>/getUpdates"
```

Если ссылки пришли как `http://localhost:4000/...`, значит `PUBLIC_URL`
не задан или задан неверно.

Отключить сообщение при старте:

```env
STARTUP_NOTIFY=false
```

---

## 6. Локальный запуск без Docker

Нужен Node.js 20+.

```bash
npm install
cp server/.env.example server/.env   # Windows: Copy-Item
npm run user:add -- demo@example.com demo_user "Password12345"
npm run dev
```

Открыть `http://localhost:5173/`. Vite проксирует `/api` и `/v` на `:4000`.

Production-сборка локально:

```bash
npm run build
npm start
# http://localhost:4000/
```

---

## 7. VPS: Docker + nginx + HTTPS

### 7.1. Установить Docker

Ubuntu 22.04/24.04:

```bash
sudo apt update
sudo apt install -y ca-certificates curl gnupg git nginx certbot python3-certbot-nginx
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker $USER
```

Перезайдите по SSH, чтобы применилась группа `docker`.

### 7.2. Код и конфиг

```bash
sudo mkdir -p /var/www && sudo chown $USER:$USER /var/www
cd /var/www
git clone https://github.com/JamikKhidirov/InstWeb.git pixora
cd pixora

cp server/.env.example server/.env
chmod 600 server/.env
nano server/.env
```

В `server/.env` для сервера:

```env
NODE_ENV=production
JWT_SECRET=<openssl rand -hex 32>
PUBLIC_URL=https://pixora.example.com
CLIENT_ORIGIN=https://pixora.example.com
TRUST_PROXY=true
SERVE_STATIC=true
DATA_DIR=/app/server/data
LANDING_LINK=https://example.com
VIDEO_URL=https://www.youtube.com/watch?v=...
VIDEO_DEEPLINK=
TELEGRAM_BOT_TOKEN=...
TELEGRAM_CHAT_ID=...
STARTUP_NOTIFY=true
```

### 7.3. Запуск

```bash
docker compose up -d --build
docker compose exec pixora npm run user:add -- demo@example.com demo_user "Пароль12345"
docker compose restart pixora
```

`docker-compose.yml` публикует порт только на `127.0.0.1:4000`, поэтому
снаружи сайт должен открываться через nginx.

### 7.4. nginx

Создать `/etc/nginx/sites-available/pixora`:

```nginx
server {
    listen 80;
    server_name pixora.example.com;

    client_max_body_size 2m;

    location / {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Включить:

```bash
sudo ln -sf /etc/nginx/sites-available/pixora /etc/nginx/sites-enabled/pixora
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

### 7.5. HTTPS

```bash
sudo certbot --nginx -d pixora.example.com
```

После сертификата проверьте:

```bash
curl https://pixora.example.com/api/health
```

И перезапустите контейнер, чтобы Telegram получил уже HTTPS-ссылки:

```bash
docker compose restart pixora
```

### 7.6. Firewall

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

Порт `4000` наружу не открывайте.

---

## 8. Обновление, логи, бэкапы

### Обновить сайт

```bash
cd /var/www/pixora
git pull
docker compose up -d --build
```

### Логи

```bash
docker compose logs -f pixora
docker compose logs --tail=100 pixora
```

### Бэкап пользователей

Linux/macOS:

```bash
docker compose exec -T pixora sh -c 'cat /app/server/data/users.json' > users-backup.json
```

Windows PowerShell:

```powershell
docker compose exec -T pixora sh -c 'cat /app/server/data/users.json' | Set-Content users-backup.json
```

### Восстановление

Linux/macOS:

```bash
docker compose exec -T pixora sh -c 'cat > /app/server/data/users.json' < users-backup.json
docker compose restart pixora
```

Windows PowerShell:

```powershell
Get-Content users-backup.json -Raw | docker compose exec -T pixora sh -c 'cat > /app/server/data/users.json'
docker compose restart pixora
```

Данные лежат в named volume `pixora-data`, поэтому пересборка контейнера
их не удаляет. Удаление volume (`docker compose down -v`) удалит пользователей.

---

## 9. Частые проблемы

| Симптом | Причина | Решение |
|---|---|---|
| В Telegram пришли ссылки `localhost` | Не задан `PUBLIC_URL` | Указать домен и перезапустить контейнер |
| Сообщение при старте не пришло | `STARTUP_NOTIFY=false`, `TELEGRAM_ENABLED=false`, пустые токен/chat_id | Проверить `server/.env` и `docker compose logs` |
| Бот молчит, хотя токен верный | Вы не написали боту `/start` | Открыть бота и нажать Start |
| Вход не работает после `user:add` | Пользователь добавлен после старта сервера | `docker compose restart pixora` |
| После входа открылся `/video`, а не внешнее видео | Пусты `VIDEO_URL` и `VIDEO_DEEPLINK` | Заполнить хотя бы `VIDEO_URL` |
| Диплинк не открывается на ПК | Приложение не установлено | Использовать `VIDEO_URL` |
| `docker compose up` не видит `.env` | Нет `server/.env` | Скопировать из `server/.env.example` |
| Порт 4000 занят | Другой процесс | Остановить его или изменить порт в `docker-compose.yml` |
| Ошибка `npm ci` при сборке | Повреждён `package-lock.json` | `npm install` локально и закоммитить lock-файл |
| Сайт открывается, но API 404 | Запрос идёт не на тот домен | Проверить `CLIENT_ORIGIN` и nginx `proxy_pass` |

---

## 10. Безопасность

- Пароль существует в открытом виде только в памяти браузера и в теле
  `POST /api/auth/login` по HTTPS.
- Сервер сравнивает его с bcrypt-хешем и **не сохраняет** открытый пароль.
- В Telegram не уходят пароль, хеш, JWT или значения полей формы.
- `/v` — публичный редирект, но он не содержит секретов: только URL видео.
- JWT хранится в `localStorage` и проверяется на `/api/auth/me`.
- Rate limit: 30 попыток входа за 15 минут с одного IP.
- `server/.env` не коммитится и исключён из Docker-образа.
- HTTPS обязателен в продакшене.

Подробнее:

- [06-security.md](06-security.md) — чек-лист безопасности;
- [10-data-flow-by-files.md](10-data-flow-by-files.md) — куда уходят данные по файлам.

---

## 11. Связанные документы

- [01-local-start.md](01-local-start.md) — локальный запуск без Docker.
- [04-telegram.md](04-telegram.md) — бот и chat_id.
- [06-security.md](06-security.md) — безопасность.
- [08-vps-full-guide.md](08-vps-full-guide.md) — VPS без Docker.
- [10-data-flow-by-files.md](10-data-flow-by-files.md) — разбор данных по файлам.

<p align="center"><img src="assets/divider-animated.svg" alt="" width="100%"></p>

<p align="center">
  <b>Pixora</b> — учебный демо-проект.<br/>
  Пароли хранятся только в виде bcrypt-хеша и не уходят в Telegram.
</p>
