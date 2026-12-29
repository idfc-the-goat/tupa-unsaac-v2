'use strict';
const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const { rateLimit } = require('express-rate-limit');
const env = require('./config/env');
const { notFoundApi, errorHandler } = require('./middlewares/error');
const { pool } = require('./db/pool');
const expedientes = require('./modules/expedientes/expedientes.routes');
const docs = require('./docs/swagger');

/** API REST v1. Se monta en /api/v1 (canónico) y en /api (compatibilidad con el prototipo y el contrato anterior). */
function apiRouter() {
  const r = express.Router();
  r.get('/health', async (_req, res) => {
    let db = 'ok';
    try { await pool.query('SELECT 1'); } catch { db = 'error'; }
    res.status(db === 'ok' ? 200 : 503).json({ ok: db === 'ok', servicio: 'PLADDES v3.0 API', baseDeDatos: db, hora: new Date().toISOString() });
  });
  r.use('/auth', require('./modules/auth/auth.routes'));
  r.use('/procedimientos', require('./modules/procedimientos/procedimientos.routes'));
  r.use('/', require('./modules/catalogos/catalogos.routes'));
  r.use('/usuarios', require('./modules/usuarios/usuarios.routes'));
  r.use('/expedientes', expedientes.router);
  r.use('/verificar', expedientes.verificacion);
  r.use('/recibos', require('./modules/recibos/recibos.routes'));
  r.use('/notificaciones', require('./modules/notificaciones/notificaciones.routes'));
  r.use('/bandeja', require('./modules/bandeja/bandeja.routes'));
  r.use('/reportes', require('./modules/reportes/reportes.routes'));
  r.use('/auditoria', require('./modules/auditoria/auditoria.routes'));
  r.use('/admin', require('./modules/admin/admin.routes'));
  return r;
}

function crearApp() {
  const app = express();
  app.disable('x-powered-by');
  if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);

  // Swagger UI necesita scripts/estilos propios: su CSP se relaja SOLO en /api/docs
  app.use('/api/docs', docs.cspDocs, docs.router);

  // CSP estricta: el sitio no usa scripts inline ni CDN (Tailwind compilado, Chart.js local).
  app.use(helmet({
    contentSecurityPolicy: { directives: {
      defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'], imgSrc: ["'self'", 'data:'], connectSrc: ["'self'"], objectSrc: ["'none'"], frameAncestors: ["'self'"],
      baseUri: ["'self'"], formAction: ["'self'"],
    } },
    hsts: env.isProd,
  }));
  app.use(cors({ origin: env.corsOrigins.length ? env.corsOrigins : false }));
  if (env.nodeEnv !== 'test') app.use(morgan(env.isProd ? 'combined' : 'dev'));
  app.use(express.json({ limit: '200kb' }));
  app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: env.nodeEnv === 'test' ? 1e6 : 600, standardHeaders: true, legacyHeaders: false,
    message: { error: { codigo: 'LIMITE_EXCEDIDO', mensaje: 'Demasiadas solicitudes. Intenta más tarde.' } } }));

  const api = apiRouter();
  app.use('/api/v1', api);
  app.use('/api', api);
  // Alias del contrato anterior (prototipo PLADDES v3.0)
  const proc = require('./modules/procedimientos/procedimientos.routes');
  app.use('/api/tupa', proc);
  app.use('/api/admin/bandeja', require('./modules/bandeja/bandeja.routes'));
  app.use('/api/pagos', require('./modules/recibos/recibos.routes'));
  app.use('/api/catalogos', require('./modules/catalogos/catalogos.routes'));
  app.use('/api', notFoundApi);

  app.use(express.static(path.join(env.root, 'public')));
  app.use(errorHandler);
  return app;
}
module.exports = { crearApp };
