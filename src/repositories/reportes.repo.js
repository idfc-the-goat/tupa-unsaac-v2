'use strict';
const { query, call } = require('../db/pool');

const n = (r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v]));
const scope = (user, d) => [d.desde ?? null, d.hasta ?? null, user.rol === 'ADMIN' ? null : user.dependencia_id];

// RF-09: los dos reportes principales son procedimientos almacenados
const resumen = async (user, d) => (await call('sp_reporte_resumen', scope(user, d))).map(n);
const porDependencia = async (user, d) => (await call('sp_reporte_por_dependencia', scope(user, d))).map(n);

const AGG = `COUNT(*) AS total, IFNULL(SUM(estado='EN EVALUACIÓN'),0) AS enEvaluacion, IFNULL(SUM(estado='OBSERVADO'),0) AS observados,
  IFNULL(SUM(estado='EMITIDO'),0) AS emitidos, IFNULL(SUM(semaforo='VENCIDO'),0) AS vencidos, IFNULL(SUM(semaforo='POR_VENCER'),0) AS porVencer,
  ROUND(100*SUM(estado='EMITIDO' AND dias_transcurridos<=plazo_max_dias)/NULLIF(SUM(estado='EMITIDO'),0),1) AS pctResueltosEnPlazo,
  IFNULL(ROUND(AVG(CASE WHEN estado='EMITIDO' THEN dias_transcurridos END),1),0) AS tiempoPromedioAtencionDias, ROUND(AVG(plazo_max_dias),1) AS plazoLegalPromedioDias`;

async function agrupado(user, d, expr) {
  const w = ['1=1']; const p = [];
  if (d.desde) { w.push('fn_dia_lima(fecha_registro) >= ?'); p.push(d.desde); }
  if (d.hasta) { w.push('fn_dia_lima(fecha_registro) <= ?'); p.push(d.hasta); }
  if (user.rol !== 'ADMIN') { w.push('oficina_actual_id = ?'); p.push(user.dependencia_id); }
  return query(`SELECT IFNULL(${expr}, '(sin dato)') AS grupo, ${AGG} FROM v_seguimiento WHERE ${w.join(' AND ')} GROUP BY 1 ORDER BY 1`, p);
}
const porFacultad = (u, d) => agrupado(u, d, 'facultad');
const porProcedimiento = (u, d) => agrupado(u, d, `CONCAT(procedimiento_codigo, ' — ', proc_nombre)`);

async function porPeriodo(user, d) {
  const w = ['1=1']; const p = [];
  if (d.desde) { w.push('fn_dia_lima(fecha_registro) >= ?'); p.push(d.desde); }
  if (d.hasta) { w.push('fn_dia_lima(fecha_registro) <= ?'); p.push(d.hasta); }
  if (user.rol !== 'ADMIN') { w.push('oficina_actual_id = ?'); p.push(user.dependencia_id); }
  return query(`SELECT DATE_FORMAT(fn_dia_lima(fecha_registro), '%Y-%m') AS periodo, COUNT(*) AS ingresados, IFNULL(SUM(estado='EMITIDO'),0) AS atendidos
     FROM v_seguimiento WHERE ${w.join(' AND ')} GROUP BY 1 ORDER BY 1`, p);
}
async function cuellosBotella(user, d) {
  const filas = await porDependencia(user, d);
  return filas.map((g) => ({ dependencia: g.grupo, vencidos: g.vencidos, porVencer: g.porVencer, observados: g.observados, pendientes: g.enEvaluacion + g.observados, tiempoPromedioAtencionDias: g.tiempoPromedioAtencionDias }))
    .sort((a, b) => b.vencidos - a.vencidos || b.pendientes - a.pendientes);
}
module.exports = { resumen, porDependencia, porFacultad, porProcedimiento, porPeriodo, cuellosBotella };
