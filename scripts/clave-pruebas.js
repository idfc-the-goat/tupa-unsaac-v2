'use strict';
/**
 * Cambia la contraseña de las cuentas de prueba (08_demo.sql) por DEMO_PASSWORD.
 * La contraseña por defecto está publicada en el README: en producción no se permite dejarla.
 */
const bcrypt = require('bcryptjs');
const env = require('../src/config/env');
const { query, cerrar } = require('../src/db/pool');

const CUENTAS = ['231453', '231454', '231455', 'utd01', 'decano.fieeim', 'cc01', 'drsa01', 'admin'];

async function main() {
  const clave = process.env.DEMO_PASSWORD;
  if (!clave) {
    if (env.isProd && process.env.SKIP_DEMO !== 'true') throw new Error('En producción define DEMO_PASSWORD (cuentas de prueba) o SKIP_DEMO=true.');
    return;
  }
  if (clave.length < 10) throw new Error('DEMO_PASSWORD debe tener al menos 10 caracteres');
  const r = await query(`UPDATE usuarios SET password_hash = ? WHERE codigo IN (${CUENTAS.map(() => '?').join(',')})`, [bcrypt.hashSync(clave, 10), ...CUENTAS]);
  console.log(`clave-pruebas: ${r.affectedRows} cuenta(s) actualizadas.`);
}
main().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(cerrar);
