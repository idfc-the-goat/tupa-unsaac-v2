# syntax=docker/dockerfile:1
# ---------- 1) dependencias (con devDependencies para compilar) ----------
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

# ---------- 2) build del frontend: Tailwind compilado + Chart.js local ----------
FROM deps AS build
COPY tailwind.config.js ./
COPY src/css src/css
COPY scripts/copiar-vendor.js scripts/copiar-vendor.js
COPY public public
RUN npm run build

# ---------- 3) imagen final: solo producción, usuario sin privilegios ----------
FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production PORT=3000 UPLOAD_DIR=/data/uploads
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY src src
COPY scripts scripts
COPY database database
COPY --from=build /app/public public
RUN mkdir -p /data/uploads && chown -R node:node /app /data
USER node
VOLUME ["/data/uploads"]
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/v1/health').then(r => { if (!r.ok) process.exit(1) }).catch(() => process.exit(1))"
# migra la base (idempotente), crea el admin si hay ADMIN_* y arranca
CMD ["npm", "run", "start:prod"]
