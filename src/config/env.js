'use strict';
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env'), quiet: true });

const root = path.join(__dirname, '..', '..');
const abs = (p) => (path.isAbsolute(p) ? p : path.join(root, p));
const bool = (v, d = false) => (v === undefined || v === '' ? d : ['1', 'true', 'yes', 'si'].includes(String(v).toLowerCase()));

/** Acepta DB_URL / MYSQL_URL (mysql://usuario:clave@host:puerto/base) y las variables MYSQL* que inyecta Railway. */
const url = (() => { try { const u = new URL(process.env.DB_URL || process.env.MYSQL_URL || ''); return { host: u.hostname, port: u.port, user: decodeURIComponent(u.username), password: decodeURIComponent(u.password), name: u.pathname.slice(1) }; } catch { return {}; } })();
const pick = (...v) => v.find((x) => x !== undefined && x !== '');

const env = {
  root,
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 3000),
  corsOrigins: (process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-no-usar-en-produccion',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  db: {
    host: pick(process.env.DB_HOST, url.host, process.env.MYSQLHOST) || '127.0.0.1',
    port: Number(pick(process.env.DB_PORT, url.port, process.env.MYSQLPORT) || 3306),
    user: pick(process.env.DB_USER, url.user, process.env.MYSQLUSER) || 'root',
    password: pick(process.env.DB_PASSWORD, url.password, process.env.MYSQLPASSWORD) || '',
    name: pick(process.env.DB_NAME, url.name, process.env.MYSQLDATABASE) || 'pladdes',
    pool: Number(process.env.DB_POOL || 10),
    ssl: bool(process.env.DB_SSL, false),
    // MySQL 8 (caching_sha2_password) sin TLS necesita esto en la 1.ª conexión. En producción usa DB_SSL=true y deja esto en false.
    allowPublicKey: bool(process.env.DB_ALLOW_PUBLIC_KEY, process.env.NODE_ENV !== 'production'),
  },
  uploadDir: abs(process.env.UPLOAD_DIR || './uploads'),
  maxFileBytes: Number(process.env.MAX_FILE_MB || 5) * 1024 * 1024,
  smtp: {
    host: process.env.SMTP_HOST || '', port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER || '', pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || 'PLADDES UNSAAC <tramite@unsaac.edu.pe>',
  },
  plazosJobMinutes: Number(process.env.PLAZOS_JOB_MINUTES ?? 30),
  publicUrl: process.env.PUBLIC_URL || '',
};
env.isProd = env.nodeEnv === 'production';
env.allowDemoLogin = !env.isProd && bool(process.env.ALLOW_DEMO_LOGIN, true);
env.showTestAccounts = bool(process.env.SHOW_TEST_ACCOUNTS, !env.isProd);

/** Opciones de conexión mysql2 (compartidas por el pool y el ejecutor de migraciones). */
env.dbConnection = () => ({
  host: env.db.host, port: env.db.port, user: env.db.user, password: env.db.password,
  charset: 'UTF8MB4_0900_AI_CI', timezone: 'Z', decimalNumbers: true,
  ssl: env.db.ssl ? { rejectUnauthorized: true } : undefined,
  allowPublicKeyRetrieval: env.db.allowPublicKey,
});

if (env.isProd && env.jwtSecret.startsWith('dev-secret')) throw new Error('Define JWT_SECRET en producción.');
module.exports = env;
