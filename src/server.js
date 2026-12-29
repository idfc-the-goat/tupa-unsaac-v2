'use strict';
const env = require('./config/env');
const { crearApp } = require('./app');
const { pool, cerrar } = require('./db/pool');
const plazos = require('./jobs/plazos.job');
const mail = require('./services/mail');

async function main() {
  await pool.query('SELECT 1'); // falla rápido si la BD no está disponible
  const app = crearApp();
  const server = app.listen(env.port, () => {
    console.log(`PLADDES v3.0 escuchando en http://localhost:${env.port}  (${env.nodeEnv}) · BD ${env.db.host}:${env.db.port}/${env.db.name}`);
    if (env.allowDemoLogin) console.log('⚠ Login demo habilitado (ALLOW_DEMO_LOGIN). Desactívalo en producción.');
    if (!env.smtp.host) console.log('Correo en modo simulado: los avisos quedan en la tabla correos_salida.');
  });
  plazos.iniciar(env.plazosJobMinutes);
  mail.procesarCola().catch(() => {});
  const apagar = () => { plazos.detener(); server.close(async () => { await cerrar(); process.exit(0); }); };
  process.on('SIGINT', apagar);
  process.on('SIGTERM', apagar);
}
main().catch((e) => { console.error('No se pudo iniciar:', e.message); process.exit(1); });
