'use strict';
const { query, one, tx } = require('../db/pool');
const { normalize, tokens } = require('../utils/text');
const { bad, notFound, conflict } = require('../utils/errors');
const { validarNombreMaestro } = require('../utils/maestros');

let cache = null;
const invalidar = () => { cache = null; };

async function cargar() {
  if (cache) return cache;
  const reqs = await query('SELECT procedimiento_codigo c, clave, nombre, tipo FROM requisitos ORDER BY procedimiento_codigo, orden');
  const tipos = await query('SELECT procedimiento_codigo c, tipo_usuario t FROM procedimiento_tipos_usuario');
  const R = new Map(); reqs.forEach((q) => { if (!R.has(q.c)) R.set(q.c, []); R.get(q.c).push({ clave: q.clave, nombre: q.nombre, tipo: q.tipo }); });
  const T = new Map(); tipos.forEach((q) => { if (!T.has(q.c)) T.set(q.c, []); T.get(q.c).push(q.t); });
  cache = (await query('SELECT * FROM procedimientos WHERE activo = 1')).map((p) => {
    const requisitos = R.get(p.codigo) || [];
    const dto = {
      codigo: p.codigo, seccion: p.seccion, pagina: p.pagina, nombre: p.nombre, descripcion: p.descripcion, tipoTasa: p.tipo_tasa, tasaBase: p.tasa_base,
      etiquetaTasa: p.etiqueta_tasa, gratuito: p.tipo_tasa === 'free', cantidadMax: p.cantidad_max, plazoDias: p.plazo_dias, calificacion: p.calificacion,
      presentaEn: p.presenta_en, presentaDepId: p.presenta_dep_id, apruebaEn: p.aprueba_en, apruebaModo: p.aprueba_modo, apruebaDepId: p.aprueba_dep_id,
      apelacionEn: p.apelacion_en, notaCondicional: p.nota_condicional, tiposUsuario: T.get(p.codigo) || [], requisitos,
    };
    Object.defineProperty(dto, '_idx', { enumerable: false, value: { codigo: normalize(p.codigo), nombre: normalize(p.nombre), desc: normalize(p.descripcion), req: normalize(requisitos.map((q) => q.nombre).join(' ')) } });
    return dto;
  });
  return cache;
}

/**
 * RF-01: búsqueda predictiva insensible a tildes/mayúsculas. Todas las palabras deben aparecer (AND) y se pondera
 * código > nombre > descripción > requisitos. Con ~130 procedimientos un barrido en memoria es O(n·t) (< 1 ms).
 */
async function buscar({ q, seccion, calificacion, tipoUsuario, dependenciaId, gratuito, limite }) {
  const ts = tokens(q);
  let lista = (await cargar()).map((p) => {
    let score = 0;
    for (const t of ts) {
      let s = 0;
      if (p._idx.codigo === t) s += 12; else if (p._idx.codigo.startsWith(t)) s += 8;
      if (p._idx.nombre.includes(t)) s += 5;
      if (p._idx.desc.includes(t)) s += 2;
      if (p._idx.req.includes(t)) s += 1;
      if (!s) return null;
      score += s;
    }
    return { p, score };
  }).filter(Boolean);
  lista = lista.filter(({ p }) => (!seccion || p.seccion === seccion) && (!calificacion || p.calificacion === calificacion)
    && (!tipoUsuario || p.tiposUsuario.includes(tipoUsuario)) && (!dependenciaId || p.presentaDepId === dependenciaId || p.apruebaDepId === dependenciaId)
    && (gratuito === undefined || p.gratuito === gratuito));
  lista.sort((a, b) => b.score - a.score || a.p.nombre.localeCompare(b.p.nombre, 'es'));
  const out = lista.map(({ p }) => p);
  return limite ? out.slice(0, limite) : out;
}
const obtener = async (codigo) => (await cargar()).find((p) => p.codigo === String(codigo).toUpperCase()) || null;

/* ---- CRUD de mantenimiento (ADMIN) ---- */
async function existeDep(conn, id) {
  if (id && !(await conn.query('SELECT 1 FROM dependencias WHERE id = ? AND activo = 1', [id]))[0].length) throw bad(`La dependencia ${id} no existe`);
}
async function guardar(p, crear) {
  validarNombreMaestro(p.nombre);
  await tx(async (conn) => {
    await existeDep(conn, p.presentaDepId); await existeDep(conn, p.apruebaDepId);
    const v = [p.pagina ?? null, p.nombre, p.descripcion, p.tipoTasa, p.tipoTasa === 'free' ? 0 : p.tasaBase, p.etiquetaTasa ?? null, p.cantidadMax, p.plazoDias, p.calificacion,
      p.presentaEn, p.presentaDepId, p.apruebaEn, p.apruebaModo, p.apruebaModo === 'DEPENDENCIA' ? p.apruebaDepId : null, p.apelacionEn ?? null, p.notaCondicional ?? null];
    if (crear) {
      await conn.query(`INSERT INTO procedimientos (seccion, codigo, pagina, nombre, descripcion, tipo_tasa, tasa_base, etiqueta_tasa, cantidad_max, plazo_dias, calificacion,
        presenta_en, presenta_dep_id, aprueba_en, aprueba_modo, aprueba_dep_id, apelacion_en, nota_condicional) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, [p.codigo.slice(0, 2), p.codigo, ...v]);
    } else {
      await conn.query(`UPDATE procedimientos SET pagina=?, nombre=?, descripcion=?, tipo_tasa=?, tasa_base=?, etiqueta_tasa=?, cantidad_max=?, plazo_dias=?, calificacion=?,
        presenta_en=?, presenta_dep_id=?, aprueba_en=?, aprueba_modo=?, aprueba_dep_id=?, apelacion_en=?, nota_condicional=? WHERE codigo=?`, [...v, p.codigo]);
      await conn.query('DELETE FROM requisitos WHERE procedimiento_codigo = ?', [p.codigo]);
    }
    await conn.query('DELETE FROM procedimiento_tipos_usuario WHERE procedimiento_codigo = ?', [p.codigo]);
    for (const t of p.tiposUsuario) await conn.query('INSERT INTO procedimiento_tipos_usuario VALUES (?, ?)', [p.codigo, t]);
    let i = 0;
    for (const q of p.requisitos) { i++; await conn.query('INSERT INTO requisitos (procedimiento_codigo, clave, orden, nombre, tipo) VALUES (?,?,?,?,?)', [p.codigo, `r${i}`, i, q.nombre, q.tipo]); }
  });
  invalidar();
  return obtener(p.codigo);
}
async function crear(p) {
  if (await one('SELECT 1 FROM procedimientos WHERE codigo = ?', [p.codigo])) throw conflict(`El procedimiento ${p.codigo} ya existe`);
  return guardar(p, true);
}
async function actualizar(codigo, p) {
  if (!(await one('SELECT 1 FROM procedimientos WHERE codigo = ?', [codigo]))) throw notFound('Procedimiento inexistente');
  return guardar({ ...p, codigo }, false);
}
async function desactivar(codigo) {
  const r = await query('UPDATE procedimientos SET activo = 0 WHERE codigo = ?', [codigo]);
  invalidar();
  return r.affectedRows > 0;
}

// requisitos como subrecurso: /procedimientos/:codigo/requisitos
async function listarRequisitos(codigo) { return query('SELECT clave, orden, nombre, tipo FROM requisitos WHERE procedimiento_codigo = ? ORDER BY orden', [codigo]); }
async function agregarRequisito(codigo, d) {
  if (!(await one('SELECT 1 FROM procedimientos WHERE codigo = ?', [codigo]))) throw notFound('Procedimiento inexistente');
  const n = (await one('SELECT COUNT(*) n, IFNULL(MAX(orden),0) mx FROM requisitos WHERE procedimiento_codigo = ?', [codigo]));
  const clave = `r${n.mx + 1}`;
  await query('INSERT INTO requisitos (procedimiento_codigo, clave, orden, nombre, tipo) VALUES (?,?,?,?,?)', [codigo, clave, n.mx + 1, d.nombre, d.tipo]);
  invalidar();
  return { clave, orden: n.mx + 1, nombre: d.nombre, tipo: d.tipo };
}
async function actualizarRequisito(codigo, clave, d) {
  const r = await query('UPDATE requisitos SET nombre = ?, tipo = ? WHERE procedimiento_codigo = ? AND clave = ?', [d.nombre, d.tipo, codigo, clave]);
  invalidar();
  return r.affectedRows ? { clave, nombre: d.nombre, tipo: d.tipo } : null;
}
async function eliminarRequisito(codigo, clave) {
  const r = await query('DELETE FROM requisitos WHERE procedimiento_codigo = ? AND clave = ?', [codigo, clave]);
  invalidar();
  return r.affectedRows > 0;
}
module.exports = { buscar, obtener, crear, actualizar, desactivar, invalidar, listarRequisitos, agregarRequisito, actualizarRequisito, eliminarRequisito };
