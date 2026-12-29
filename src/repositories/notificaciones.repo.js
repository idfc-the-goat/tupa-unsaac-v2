'use strict';
const { query, one } = require('../db/pool');
const { dayKey, fmtHist, addDays, nowIso } = require('../utils/dates');

/** "Hace 10 minutos" · "Hoy, 09:00" · "Ayer, 11:00" · "25/10/2026 16:41" */
function relativa(date) {
  const iso = date.toISOString();
  const mins = Math.round((Date.now() - date.getTime()) / 60000);
  const hora = fmtHist(iso).slice(11);
  if (mins < 1) return 'Ahora mismo';
  if (mins < 60) return `Hace ${mins} minuto${mins === 1 ? '' : 's'}`;
  const hoy = dayKey(nowIso());
  if (dayKey(iso) === hoy) return `Hoy, ${hora}`;
  if (dayKey(iso) === addDays(hoy, -1)) return `Ayer, ${hora}`;
  return fmtHist(iso);
}
const dto = (n) => ({ id: n.id, fecha: relativa(n.fecha), fechaIso: n.fecha.toISOString(), nroExp: n.nro_exp, tipo: n.tipo, titulo: n.titulo, mensaje: n.mensaje, leido: !!n.leido });

async function listar(usuarioId, { soloNoLeidas, limit }) {
  const rows = await query(`SELECT n.*, e.nro_exp FROM notificaciones n LEFT JOIN expedientes e ON e.id = n.expediente_id
     WHERE n.usuario_id = ? ${soloNoLeidas ? 'AND n.leido = 0' : ''} ORDER BY n.fecha DESC, n.id DESC LIMIT ?`, [usuarioId, limit]);
  const { n } = await one('SELECT COUNT(*) n FROM notificaciones WHERE usuario_id = ? AND leido = 0', [usuarioId]);
  return { noLeidas: n, items: rows.map(dto) };
}
const leerTodas = async (id) => (await query('UPDATE notificaciones SET leido = 1 WHERE usuario_id = ? AND leido = 0', [id])).affectedRows;
const leer = async (id, usuarioId) => (await query('UPDATE notificaciones SET leido = 1 WHERE id = ? AND usuario_id = ?', [id, usuarioId])).affectedRows > 0;
module.exports = { listar, leerTodas, leer };
