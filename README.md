# PLADDES v3.0 — TUPA UNSAAC · v2 (Node.js + Express + MySQL)

Plataforma web para consultar requisitos, registrar y seguir trámites del TUPA de la UNSAAC. Evolución del backend con SQLite hacia **MySQL 8 con lógica en procedimientos almacenados**, API REST versionada, pruebas con **Jest + Supertest**, **Docker**, CI/CD y despliegue en internet.

## Inicio rápido

### Opción A — Docker (recomendada)
```bash
docker compose up --build        # sitio: http://localhost:3000 · API: /api/v1 · docs: /api/docs
```
Levanta MySQL 8.4 + API; aplica las migraciones y carga datos de demostración.

### Opción B — local
```bash
cp .env.example .env              # ajusta DB_* a tu MySQL 8
npm install
npm run migrate                   # crea la base, funciones, procedimientos, triggers y datos
npm run build                     # Tailwind compilado + Chart.js local (ya incluido en el zip)
npm start                         # http://localhost:3000
```
Cuentas de demostración (contraseña `unsaac2026`): estudiantes `DEMO001`, `DEMO002`, `DEMO003`; operadores `utd01`, `decano.fieeim`, `cc01`, `drsa01`; administrador `admin`. En el sitio, los botones *Vista Solicitante / Vista Oficina* inician sesión solos (solo si `ALLOW_DEMO_LOGIN=true`).

## Scripts
| Comando | Qué hace |
|---|---|
| `npm start` / `npm run dev` | servidor / con recarga |
| `npm run start:prod` | migra + crea admin + arranca (lo usa Docker) |
| `npm run migrate` · `migrate:status` · `migrate:reset` | migraciones SQL versionadas (`reset` borra la base; bloqueado en producción) |
| `npm run seed:build` | regenera `07_catalogos.sql` y `08_demo.sql` desde el prototipo |
| `npm run admin:crear` | crea el administrador inicial (`ADMIN_CODIGO`, `ADMIN_PASSWORD`) |
| `npm test` · `test:cov` · `test:unit` · `test:db` | Jest + Supertest (necesita MySQL; ver `TEST_DB_*`) |
| `npm run build` | compila Tailwind y copia Chart.js |
| `npm run db:diccionario` · `docs:postman` | regenera diccionario/DER y la colección Postman |

## Estructura
```
database/migrations/   01_schema · 02_indexes · 03_funciones · 04_vistas · 05_procedimientos · 06_triggers · 07_catalogos · 08_demo
src/
  db/pool.js           pool mysql2/promise, call(), tx()
  repositories/        acceso a datos (SQL parametrizado) — sin reglas de negocio
  services/            archivos (validación), storage, correo, académico (adaptador), orquestación
  modules/*/           rutas REST finas (validación zod + roles)
  middlewares/         JWT, roles, validación, errores (mapea SIGNAL de MySQL → HTTP)
  docs/                tabla de rutas → OpenAPI/Swagger
public/                sitio (prototipo + puente a la API), CSS compilado, Chart.js local
tests/                 unit · db · integration
docs/                  modelo de datos, despliegue, trazabilidad, sustentación, Postman
```

## Dónde vive cada regla
| Capa | Responsabilidad |
|---|---|
| **MySQL** | integridad (FK, CHECK, triggers), cálculo de plazos y semáforo, registro/observación/subsanación/derivación/emisión **atómicos**, consumo de recibos con bloqueo, auditoría con cadena de hashes, reportes |
| **Node** | validación de entrada (zod), autenticación/roles, validación del **contenido** de archivos (firma, peso, 240×288 px/300 dpi), adaptadores (Caja, académico), correo, errores HTTP |

Procedimientos: `sp_registrar_expediente`, `sp_observar_expediente`, `sp_validar_requisito`, `sp_derivar_expediente`, `sp_emitir_expediente`, `sp_subsanar_requisito`, `sp_registrar_recurso`, `sp_verificar_recibo`, `sp_verificar_y_usar_recibo`, `sp_revisar_plazos`, `sp_reporte_resumen`, `sp_reporte_por_dependencia`, `sp_auditar`, `sp_auditoria_verificar`, `sp_notificar`, `sp_notificar_dependencia`, `sp_historial`, `sp_asegurar_operador`, `sp_validar_nombre_maestro`.

## API
- Base canónica `/api/v1` (también en `/api` por compatibilidad con el prototipo). Swagger UI: **`/api/docs`** · OpenAPI JSON: `/api/docs/openapi.json` · Postman: `docs/postman_collection.json`.
- Listas: `?page&limit&q&sort&order` → `{ total, page, limit, items }` + cabecera `X-Total-Count`.
- Errores: `{ "error": { "codigo", "mensaje", "detalles" } }` con 400/401/403/404/409/422.

## Seguridad
JWT + roles (SOLICITANTE/OPERADOR/ADMIN), bcrypt, helmet con **CSP estricta** (sin scripts inline ni CDN), CORS por lista blanca, rate limit, consultas parametrizadas, archivos validados por firma real, bitácora inmutable. En producción: `NODE_ENV=production`, `JWT_SECRET` propio, `ALLOW_DEMO_LOGIN` ignorado, `SKIP_DEMO=true`.

## Documentación
[`docs/01-modelo-datos.md`](docs/01-modelo-datos.md) · [`docs/diccionario-datos.md`](docs/diccionario-datos.md) · [`docs/02-despliegue.md`](docs/02-despliegue.md) · [`docs/03-trazabilidad.md`](docs/03-trazabilidad.md) · [`docs/04-sustentacion.md`](docs/04-sustentacion.md)

## Qué está verificado y qué no
- ✔ 96 pruebas (Jest + Supertest) contra **MySQL 8.0.46**, cobertura ≈ 98 % de líneas; navegador headless con CSP estricta.
- ✔ Migraciones, procedimientos, triggers, concurrencia (recibo duplicado y numeración) probados en MySQL real.
- ⚠ **No ejecuté** el `Dockerfile`/`docker-compose` ni los workflows de GitHub en este entorno (no tenía Docker): están escritos para MySQL 8.4 y deben probarse en tu máquina/GitHub.
- ⚠ Datos semilla: DNIs y recibos **ficticios**; completar con el TUPA oficial (procedimiento `SE5100E38E` inferido de tu captura), feriados y periodos académicos referenciales.
