'use strict';
/**
 * Ejecutor de migraciones SQL versionadas (database/migrations/NN_nombre.sql).
 *   node scripts/migrate.js            aplica las pendientes
 *   node scripts/migrate.js --status   lista aplicadas/pendientes
 *   node scripts/migrate.js --reset    BORRA y recrea la base (prohibido en producción)
 * Entiende la directiva DELIMITER, así que los mismos archivos sirven con el cliente `mysql`.
 * Elegimos un ejecutor propio (en vez de un ORM/herramienta pesada) porque el curso trabaja con SQL puro,
 * procedimientos y triggers, que las herramientas basadas en ORM manejan mal.
 */
const fs = require('node:fs');
const path = require('node:path');
const mysql = require('mysql2/promise');
const env = require('../src/config/env');

const DIR = path.join(__dirname, '..', 'database', 'migrations');

function dividir(sql) {
  const stmts = []; let delim = ';'; let buf = [];
  for (const linea of sql.split(/\r?\n/)) {
    const d = /^\s*DELIMITER\s+(\S+)\s*$/i.exec(linea);
    if (d) { delim = d[1]; continue; }
    if (/^\s*--/.test(linea) && !buf.length) continue;
    if (!linea.trim() && !buf.length) continue;
    buf.push(linea);
    if (linea.trimEnd().endsWith(delim)) {
      const s = buf.join('\n').trimEnd(); stmts.push(s.slice(0, s.length - delim.length).trim()); buf = [];
    }
  }
  if (buf.join('').trim()) stmts.push(buf.join('\n').trim());
  return stmts.filter(Boolean);
}

async function conectar(conBase = true) {
  return mysql.createConnection({ ...env.dbConnection(), database: conBase ? env.db.name : undefined, multipleStatements: false });
}

/** Aplica migraciones. opts: { reset, status, silent }. Usable desde el CLI y desde las pruebas. */
async function migrar({ reset = false, status = false, silent = false } = {}) {
  const log = (...a) => { if (!silent) console.log(...a); };
  if (reset && env.isProd) throw new Error('--reset está prohibido en producción');

  if (reset || !status) {
    const c0 = await conectar(false);
    try {
      if (reset) await c0.query(`DROP DATABASE IF EXISTS \`${env.db.name}\``);
      await c0.query(`CREATE DATABASE IF NOT EXISTS \`${env.db.name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`);
    } catch (e) { if (!silent) console.warn('No se pudo crear la base (¿ya existe/permisos?):', e.message); }
    await c0.end();
  }
  const c = await conectar();
  try {
    await c.query('CREATE TABLE IF NOT EXISTS schema_migrations (nombre VARCHAR(100) PRIMARY KEY, aplicada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)');
    const hechas = new Set((await c.query('SELECT nombre FROM schema_migrations'))[0].map((r) => r.nombre));
    const archivos = fs.readdirSync(DIR).filter((f) => /^\d+_.+\.sql$/.test(f)).sort();
    if (status) { archivos.forEach((f) => log(`${hechas.has(f) ? '✔ aplicada ' : '… pendiente'} ${f}`)); return 0; }
    let n = 0;
    for (const f of archivos) {
      if (hechas.has(f)) continue;
      if (f === '08_demo.sql' && process.env.SKIP_DEMO === 'true') { log(`↷ ${f} (omitido: SKIP_DEMO, modo producción)`); continue; }
      if (!silent) process.stdout.write(`→ ${f} ... `);
      for (const s of dividir(fs.readFileSync(path.join(DIR, f), 'utf8'))) await c.query(s);
      await c.query('INSERT INTO schema_migrations (nombre) VALUES (?)', [f]);
      log('ok'); n++;
    }
    log(n ? `${n} migración(es) aplicada(s).` : 'Base de datos al día.');
    return n;
  } finally { await c.end(); }
}

if (require.main === module && !process.env.JEST_WORKER_ID) {
  const a = process.argv.slice(2);
  migrar({ reset: a.includes('--reset'), status: a.includes('--status') }).catch((e) => { console.error('Error de migración:', e.message); process.exit(1); });
}
module.exports = { dividir, migrar };
