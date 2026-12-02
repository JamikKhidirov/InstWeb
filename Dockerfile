# syntax=docker/dockerfile:1

# Единый образ: Node собирает React-клиент и отдаёт его вместе с API.
FROM node:22-alpine

WORKDIR /app

# Сначала только манифесты — слой с зависимостями кешируется отдельно.
COPY package.json package-lock.json ./
COPY client/package.json ./client/
COPY server/package.json ./server/

RUN npm ci

# Исходники и сборка клиента.
COPY . .

RUN npm run build \
    && mkdir -p server/data \
    && chown -R node:node /app

# NODE_ENV задаём после сборки, чтобы npm ci поставил devDependencies
# (vite нужен только на этапе build).
ENV NODE_ENV=production \
    PORT=4000

USER node

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/api/health || exit 1

CMD ["npm", "start"]
