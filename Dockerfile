# syntax=docker/dockerfile:1
# Étape 1 : build du site statique (aucun accès réseau requis hors npm ci)
FROM node:24-alpine AS build
WORKDIR /app/site
ARG SITE_URL
ARG SITE_ENV=preview
ENV SITE_URL=$SITE_URL SITE_ENV=$SITE_ENV ASTRO_TELEMETRY_DISABLED=1
COPY site/package.json site/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY site/ ./
# Données canoniques et contenus éditoriaux, lus au build (aucun accès réseau)
COPY data/canonical /app/data/canonical
COPY data/registry /app/data/registry
COPY content /app/content
RUN npm run build && npm run check:noindex

# Étape 2 : service statique, utilisateur non-root, port 8080
FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/site/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
