'use strict';
const { query, one, call } = require('../db/pool');
const { notFound, forbidden } = require('../utils/errors');
const { fmtTabla, fmtHist } = require('../utils/dates');
const { tokens } = require('../utils/text');

const money = (n) => `S/ ${Number(n).toFixed(2)}`;
const esc = (s) => s.replace(/[\\%_]/g, '\\$&');

/** Fila de v_seguimiento -> DTO (mismo contrato que consume el prototipo). */
function aDTO(r) {
  return {
    nroExp: r.nro_exp, fecha: fmtTabla(r.fecha_registro.toISOString()), fechaIso: r.fecha_registro.toISOString(),
    codigoTupa: r.procedimiento_codigo, procedimiento: r.proc_nombre,
    solicitante: `${r.sol_nombres} (Cód. ${r.sol_codigo})`, solicitanteCodigo: r.sol_codigo, facultad: r.facultad, sede: r.sede, periodo: r.periodo,
    oficinaOrigen: r.oficina_origen, oficinaActual: r.oficina_actual, oficinaActualId: r.oficina_actual_id,
    asunto: r.asunto, plazoMaxDias: r.plazo_max_dias, diasTranscurridos: Number(r.dias_transcurridos), diasRestantes: Number(r.dias_restantes),
    semaforo: r.semaforo, calificacion: r.calificacion, estado: r.estado,
    estadoVista: r.semaforo === 'VENCIDO' ? 'PLAZO VENCIDO' : r.estado, stageIndex: r.stage_index, observacion: r.observacion,
    cantidad: r.cantidad, monto: r.monto, montoPagado: money(r.monto) + (r.cantidad > 1 ? ` (x${r.cantidad})` : ''),
    reciboNumero: r.recibo_numero, fechaFin: r.fecha_fin ? r.fecha_fin.toISOString() : null,
  };
}

const porNro = (nro) => one('SELECT * FROM v_seguimiento WHERE nro_exp = ?', [String(nro)]);

async function detalle(row) {
  const dto = aDTO(row);
  const hist = await query('SELECT fecha, oficina, detalle FROM historial WHERE expediente_id = ? ORDER BY id', [row.id]);
  dto.historial = hist.map((h) => ({ fecha: fmtHist(h.fecha.toISOString()), fechaIso: h.fecha.toISOString(), oficina: h.oficina, detalle: h.detalle }));
  const reqs = await query(`SELECT er.clave, er.nombre, er.tipo, er.estado, er.detalle, er.observacion, er.actualizado,
       a.version, a.nombre_original AS archivoNombre, a.mime, a.size_bytes AS sizeBytes, a.id AS archivoId,
       (SELECT COUNT(*) FROM requisito_archivos x WHERE x.expediente_requisito_id = er.id) AS versiones
     FROM expediente_requisitos er
     LEFT JOIN requisito_archivos a ON a.expediente_requisito_id = er.id
          AND a.version = (SELECT MAX(version) FROM requisito_archivos WHERE expediente_requisito_id = er.id)
    WHERE er.expediente_id = ? ORDER BY er.id`, [row.id]);
  dto.requisitos = reqs.map((q) => ({ clave: q.clave, nombre: q.nombre, tipo: q.tipo, estado: q.estado, observacion: q.observacion,
    archivoNombre: q.archivoNombre ?? q.detalle, mime: q.mime, sizeBytes: q.sizeBytes, versiones: Number(q.versiones), tieneArchivo: !!q.archivoId,
    actualizado: q.actualizado.toISOString() }));
  const rec = await query('SELECT tipo, fundamento, fecha FROM recursos WHERE expediente_id = ? ORDER BY id', [row.id]);
  dto.recursos = rec.map((x) => ({ tipo: x.tipo, fundamento: x.fundamento, fecha: x.fecha.toISOString() }));
  return dto;
}

/** Titular o personal. Las acciones de oficina las autoriza además el procedimiento almacenado. */
async function cargarAcceso(nro, user, { actuar = false } = {}) {
  const r = await porNro(nro);
  if (!r) throw notFound(`No existe el expediente ${nro}`);
  if (user.rol === 'SOLICITANTE') {
    if (r.solicitante_id !== user.id) throw forbidden('Este expediente no te pertenece');
    if (actuar) throw forbidden();
  }
  return r;
}

function whereFiltros(f, base = [], params = []) {
  const w = [...base]; const p = [...params];
  for (const t of tokens(f.q)) {
    w.push(`CONCAT_WS(' ', nro_exp, procedimiento_codigo, proc_nombre, asunto, sol_nombres, sol_codigo) LIKE ?`); p.push(`%${esc(t)}%`);
  }
  if (f.estado && f.estado !== 'ALL') {
    if (f.estado === 'PLAZO VENCIDO') w.push(`semaforo = 'VENCIDO'`); else { w.push('estado = ?'); p.push(f.estado); }
  }
  if (f.semaforo) { w.push('semaforo = ?'); p.push(f.semaforo); }
  if (f.codigoTupa) { w.push('procedimiento_codigo = ?'); p.push(f.codigoTupa); }
  if (f.desde) { w.push('fn_dia_lima(fecha_registro) >= ?'); p.push(f.desde); }
  if (f.hasta) { w.push('fn_dia_lima(fecha_registro) <= ?'); p.push(f.hasta); }
  if (f.oficina && f.oficina !== 'ALL') { w.push('(oficina_actual LIKE ? OR oficina_origen LIKE ?)'); p.push(`%${esc(f.oficina)}%`, `%${esc(f.oficina)}%`); }
  return { where: w.length ? `WHERE ${w.join(' AND ')}` : '', params: p };
}

async function pagina(vista, orden, base, baseParams, f) {
  const { where, params } = whereFiltros(f, base, baseParams);
  const total = (await one(`SELECT COUNT(*) n FROM ${vista} ${where}`, params)).n;
  const rows = await query(`SELECT * FROM ${vista} ${where} ORDER BY ${orden} LIMIT ? OFFSET ?`, [...params, f.limit, (f.page - 1) * f.limit]);
  return { total, page: f.page, limit: f.limit, items: rows.map(aDTO) };
}

/** RF-05: "Mis trámites" con búsqueda flexible (sin exigir el N° exacto de expediente). */
const listarPropios = (user, f) => pagina('v_seguimiento', 'fecha_registro DESC', ['solicitante_id = ?'], [user.id], f);

/** RF-08: bandeja priorizada por vencimiento (OPERADOR: su oficina · ADMIN: todas) + KPIs. */
async function bandeja(user, f) {
  const base = user.rol === 'ADMIN' ? [] : ['oficina_actual_id = ?'];
  const bp = user.rol === 'ADMIN' ? [] : [user.dependencia_id];
  const res = await pagina('v_bandeja_priorizada', 'prioridad, fecha_registro', base, bp, f);
  const w = base.length ? `WHERE ${base.join(' AND ')}` : '';
  const k = await one(`SELECT COUNT(*) total, IFNULL(SUM(semaforo='VENCIDO'),0) vencidos, IFNULL(SUM(semaforo='POR_VENCER'),0) porVencer,
      IFNULL(SUM(estado='OBSERVADO'),0) observados, IFNULL(SUM(estado='EMITIDO'),0) emitidos FROM v_seguimiento ${w}`, bp);
  return { ...res, kpis: { total: k.total, vencidos: k.vencidos, porVencer: k.porVencer, observados: k.observados, emitidos: k.emitidos } };
}

/* ---- acciones: toda la regla de negocio vive en los procedimientos almacenados ---- */
async function registrar(user, d, requisitosJson, ip) {
  const [r] = await call('sp_registrar_expediente', [user.id, d.procedimiento, d.asunto, d.sede, d.cantidad ?? 1, d.reciboNumero || null, JSON.stringify(requisitosJson), ip ?? null]);
  return r.nro_exp;
}
const observar = (nro, u, d, ip) => call('sp_observar_expediente', [nro, u.id, d.observacion, d.requisitoClave ?? null, ip ?? null]);
const validarRequisito = (nro, u, clave, ip) => call('sp_validar_requisito', [nro, u.id, clave, ip ?? null]);
const derivar = (nro, u, d, ip) => call('sp_derivar_expediente', [nro, u.id, d.dependenciaId, d.comentario ?? null, ip ?? null]);
const emitir = (nro, u, d, ip) => call('sp_emitir_expediente', [nro, u.id, d.comentario ?? null, d.validarPendientes ? 1 : 0, ip ?? null]);
const subsanar = (nro, u, clave, a, ip) => call('sp_subsanar_requisito', [nro, u.id, clave, a.ruta, a.nombre, a.mime, a.size, ip ?? null]);
const recurso = (nro, u, d, ip) => call('sp_registrar_recurso', [nro, u.id, d.tipo, d.fundamento, ip ?? null]);

/** Requisito documental que se subsanará (mismo criterio que sp_subsanar_requisito). */
const requisitoSubsanable = (expId, clave) => one(`SELECT clave, nombre, tipo FROM expediente_requisitos
   WHERE expediente_id = ? AND tipo IN ('file','photo') AND (? IS NULL OR clave = ?) ORDER BY (estado = 'OBSERVADO') DESC, id LIMIT 1`, [expId, clave ?? null, clave ?? null]);

const archivoVigente = (expId, clave) => one(`SELECT a.ruta, a.mime, a.nombre_original AS nombre FROM expediente_requisitos er
   JOIN requisito_archivos a ON a.expediente_requisito_id = er.id WHERE er.expediente_id = ? AND er.clave = ? ORDER BY a.version DESC LIMIT 1`, [expId, clave]);

module.exports = { aDTO, porNro, detalle, cargarAcceso, listarPropios, bandeja, registrar, observar, validarRequisito, derivar, emitir, subsanar, recurso, requisitoSubsanable, archivoVigente };
