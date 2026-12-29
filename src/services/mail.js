'use strict';
const nodemailer = require('nodemailer');
const env = require('../config/env');
const { query } = require('../db/pool');

const transporter = env.smtp.host
  ? nodemailer.createTransport({ host: env.smtp.host, port: env.smtp.port, secure: env.smtp.port === 465,
      auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined })
  : null;

let procesando = false;
/** Envía los correos pendientes que los procedimientos almacenados dejaron en correos_salida. Sin SMTP => SIMULADO. */
async function procesarCola() {
  if (procesando) return 0;
  procesando = true;
  try {
    const pend = await query(`SELECT id, para, asunto, cuerpo FROM correos_salida WHERE estado = 'PENDIENTE' ORDER BY id LIMIT 50`);
    for (const c of pend) {
      if (!transporter) { await query(`UPDATE correos_salida SET estado = 'SIMULADO' WHERE id = ?`, [c.id]); continue; }
      try {
        await transporter.sendMail({ from: env.smtp.from, to: c.para, subject: c.asunto, text: c.cuerpo });
        await query(`UPDATE correos_salida SET estado = 'ENVIADO' WHERE id = ?`, [c.id]);
      } catch (err) {
        await query(`UPDATE correos_salida SET estado = 'ERROR', error = ? WHERE id = ?`, [String(err.message).slice(0, 300), c.id]);
      }
    }
    return pend.length;
  } finally { procesando = false; }
}
const despachar = () => setImmediate(() => procesarCola().catch(() => {}));
module.exports = { procesarCola, despachar };
