'use strict';
const { query, call } = require('../db/pool');

/** RNF-03: toda acción se registra por sp_auditar (bitácora inmutable con cadena de hashes). */
async function registrar(ctx, accion, entidad, entidadId, datos) {
  await call('sp_auditar', [ctx?.user?.id ?? null, ctx?.user?.codigo ?? 'sistema', accion, entidad,
    entidadId == null ? null : String(entidadId), ctx?.ip ?? null, datos ? JSON.stringify(datos) : null]);
}
async function listar({ entidad, entidadId, usuario, accion, limit }) {
  const w = []; const p = [];
  [['entidad', entidad], ['entidad_id', entidadId], ['usuario', usuario], ['accion', accion]].forEach(([c, v]) => { if (v) { w.push(`${c} = ?`); p.push(v); } });
  const rows = await query(`SELECT id, fecha, usuario, accion, entidad, entidad_id AS entidadId, ip, datos, hash FROM auditoria
     ${w.length ? `WHERE ${w.join(' AND ')}` : ''} ORDER BY id DESC LIMIT ?`, [...p, limit]);
  return rows.map((r) => ({ ...r, fecha: r.fecha.toISOString(), datos: typeof r.datos === 'string' ? JSON.parse(r.datos) : r.datos }));
}
async function verificar() {
  const [r] = await call('sp_auditoria_verificar');
  return { integra: !!r.integra, registros: r.registros, primerRegistroInvalido: r.primerRegistroInvalido };
}
module.exports = { registrar, listar, verificar };
