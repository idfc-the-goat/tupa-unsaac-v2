# 02 · Despliegue en internet (salir de localhost)

> **Planes verificados en diciembre de 2026.** Los planes gratuitos cambian con frecuencia: confirma siempre en la página oficial antes de decidir.

## 1. Qué encontré (y qué descarta)

| Opción | Estado verificado | Sirve para este proyecto |
|---|---|---|
| **Render – Web Service gratis** | 750 h/mes; se **duerme tras 15 min** sin tráfico (≈1 min de arranque); **disco efímero** (se pierden los adjuntos al reiniciar). | Solo la API, para pruebas. |
| **Render – base de datos gratis** | Solo **PostgreSQL** (expira a los 30 días). **No hay MySQL gratis.** | ✗ |
| **Aiven – MySQL gratis** | **Descontinuado**: no se crean nuevos desde el 6‑nov‑2026 y los existentes se borran el 21‑dic‑2026. Su MySQL más barato cuesta US$ 5/mes. | ✗ |
| **TiDB Cloud Starter** (MySQL‑compatible, 5 GiB gratis) | Según una comparativa de terceros que consulté, **no admite procedimientos almacenados ni triggers**; verifícalo en su documentación. Tu proyecto depende de ambos. | ✗ (salvo que verifiques lo contrario) |
| **Railway** | MySQL real en un clic (nodo único, volumen). Plan *Free* de US$ 0 con crédito mensual muy pequeño (las páginas oficiales muestran US$ 1/mes; alguna muestra US$ 5: confirma en railway.com/pricing) y servicios que **se duermen**; *Trial* de 30 días con US$ 5 una sola vez; **Hobby US$ 5/mes** (siempre activo, incluye US$ 5 de uso). | ✔ **Recomendado** |
| **Tu propio servidor/VPS con Docker** | Control total; costo del servidor. Ya incluye `docker-compose.yml`. | ✔ Alternativa |

### Recomendación para un proyecto universitario
1. **Railway** con **API + MySQL en el mismo proyecto**. Para la sustentación alcanza el *Trial* (30 días, sin tarjeta); si debe quedar publicado más tiempo y sin dormirse, el plan *Hobby* (≈ US$ 5/mes).
2. Si el servicio gratuito se duerme, la primera visita tarda unos segundos: acéptalo para una demo o usa Hobby.
3. Alternativa 100 % controlada: VPS (o una VM propia de la facultad) con `docker compose up -d`.

## 2. Pasos en Railway

1. **Sube el proyecto a GitHub** (repositorio privado o público; `.env` está en `.gitignore`).
2. En Railway: **New Project → Deploy from GitHub repo**. Detecta el `Dockerfile` automáticamente.
3. En el mismo proyecto: **+ New → Database → MySQL**.
4. En el servicio de la API → **Variables**:

| Variable | Valor |
|---|---|
| `NODE_ENV` | `production` |
| `DB_URL` | referencia a la URL de conexión del servicio MySQL (en Railway se escribe `${{MySQL.MYSQL_URL}}`; confirma el nombre exacto en el panel) |
| `DB_ALLOW_PUBLIC_KEY` | `true` (conexión por la red privada de Railway, sin TLS) |
| `JWT_SECRET` | una cadena larga y aleatoria (`openssl rand -hex 48`) |
| `TRUST_PROXY` | `1` |
| `SKIP_DEMO` | `true` (no cargar usuarios/expedientes de ejemplo) |
| `ADMIN_CODIGO`, `ADMIN_PASSWORD` (≥ 10 caracteres), `ADMIN_CORREO` | crea el administrador inicial en el primer arranque |
| `PUBLIC_URL` | `https://<tu-dominio>` (para el QR del cargo) |
| `UPLOAD_DIR` | `/data/uploads` |
| `SMTP_*`, `MAIL_FROM` | (opcional) correo real; sin esto los avisos quedan *SIMULADOS* |

5. **Volumen para los adjuntos**: en el servicio de la API → **Volumes → Add Volume** montado en `/data/uploads`. Sin volumen, los PDF subidos se pierden en cada despliegue. (Si el volumen monta con permisos de root, consulta la documentación de Railway sobre permisos de volúmenes con usuarios no root.)
6. **Networking → Generate Domain** para obtener `https://…up.railway.app` con HTTPS automático.
7. Verifica: `https://<dominio>/api/v1/health` debe responder `{"ok":true,"baseDeDatos":"ok"}`; el sitio en `/`; la documentación en `/api/docs`.

El comando de arranque (`npm run start:prod`) **aplica las migraciones** (idempotente), crea el admin si hay variables `ADMIN_*` y levanta el servidor.

## 3. Dominio propio y HTTPS
1. En el servicio → **Networking → Custom Domain** → escribe `tramite.tudominio.edu.pe`.
2. Crea en tu DNS el registro **CNAME** que indica el panel. El certificado HTTPS se emite solo.
3. Un subdominio de `unsaac.edu.pe` debe solicitarse a la oficina de TI de la universidad (ellos administran el DNS).
4. Actualiza `PUBLIC_URL` y, si el frontend se sirve desde otro dominio, `CORS_ORIGINS`.

## 4. Despliegue continuo (cada push a `main`, solo si las pruebas pasan)
- `.github/workflows/ci.yml` levanta MySQL 8.4 como servicio, compila el frontend y corre Jest+Supertest con cobertura.
- **Railway**: activa *Wait for CI* en el servicio para que solo despliegue cuando el CI esté en verde.
- **Render u otro con "deploy hook"**: guarda la URL en el secreto `DEPLOY_HOOK_URL`; `.github/workflows/deploy.yml` la llama después de un CI exitoso.

## 5. Servidor propio con Docker
```bash
git clone <repo> && cd tupa-unsaac-v2
cp .env.example .env        # edita JWT_SECRET, DB_PASSWORD, ADMIN_*
NODE_ENV=production SKIP_DEMO=true docker compose up -d --build
```
Pon Nginx/Caddy delante para HTTPS (Caddy lo hace solo). La base y los adjuntos viven en los volúmenes `dbdata` y `uploads`.

## 6. Copias de seguridad
```bash
mysqldump --routines --triggers --single-transaction -h HOST -u USER -p pladdes > respaldo_$(date +%F).sql
```
Respalda también el volumen de adjuntos. Programa ambos (cron del servidor o el servicio de backups del proveedor).

## 7. Problemas frecuentes
| Síntoma | Causa y solución |
|---|---|
| `You do not have the SUPER privilege and binary logging is enabled` al migrar | El usuario no puede crear triggers con binlog. Usa el usuario administrador del servicio, o `SET GLOBAL log_bin_trust_function_creators = 1` (en Docker ya va en el `command`). |
| `Server requested authentication using caching_sha2_password…` | Conexión sin TLS: `DB_ALLOW_PUBLIC_KEY=true` (red privada) o `DB_SSL=true` (recomendado si el proveedor ofrece TLS). |
| Los adjuntos desaparecen tras desplegar | `UPLOAD_DIR` no apunta a un **volumen persistente**. |
| 429 (demasiadas solicitudes) detrás del proxy | Falta `TRUST_PROXY=1`: todas las visitas parecen venir de la misma IP. |
| La primera visita tarda ~1 min | Plan gratuito dormido; usa un plan que no se duerma. |
