FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Rewrites in next.config.ts are fixed at build time: point them at the Compose service names.
ARG AGENCY_SERVICE_URL=http://agency-service:3001
ARG PACKAGE_SERVICE_URL=http://package-service:3002
ARG BOOKING_SERVICE_URL=http://booking-service:3003
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-slim AS runtime
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
WORKDIR /app
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
