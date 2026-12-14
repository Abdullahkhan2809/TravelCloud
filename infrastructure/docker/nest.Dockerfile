# One Dockerfile for agency-, package- and booking-service; the build context is the service folder.
# Targets: "migrate" (prisma migrate deploy, needs dev deps) and "runtime" (default, last stage).
FROM node:22-slim AS deps
# Prisma's schema engine needs OpenSSL.
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS migrate
COPY prisma ./prisma
COPY prisma7.config.ts ./
USER node
CMD ["npx", "prisma", "migrate", "deploy", "--config", "prisma7.config.ts"]

FROM deps AS build
COPY . .
RUN npx prisma generate --config prisma7.config.ts && npm run build && npm prune --omit=dev

FROM node:22-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER node
CMD ["node", "dist/main"]
