'use strict';
const { query, one } = require('../db/pool');
const { validarNombreMaestro } = require('../utils/maestros');

const ymd = (d) => d.toISOString().slice(0, 10);

/**
 * CRUD genérico de catálogos simples. `orden` es una lista blanca (evita inyección por ?sort=).
 * El borrado es lógico (activo = 0) cuando la tabla tiene esa columna.
 */
function crud({ tabla, pk = 'id', columnas, selectCols, orden, buscar = ['nombre'], filtros = {}, validarNombre = false, soft = true, mapIn = (x) => x, mapOut = (x) => x }) {
  const cols = Object.keys(columnas);
  const pick = (d) => cols.map((c) => mapIn(d)[columnas[c]] ?? null);
  return {
    async listar({ q, page = 1, limit = 50, sort, order = 'asc', extra = {} }) {
      const w = soft ? ['activo = 1'] : ['1=1']; const p = [];
      if (q) { w.push(`(${buscar.map((c) => `${c} LIKE ?`).join(' OR ')})`); buscar.forEach(() => p.push(`%${q}%`)); }
      for (const [k, v] of Object.entries(extra)) if (v !== undefined && filtros[k]) { w.push(`${filtros[k]} = ?`); p.push(v); }
      const col = orden.includes(sort) ? sort : orden[0];
      const total = (await one(`SELECT COUNT(*) n FROM ${tabla} WHERE ${w.join(' AND ')}`, p)).n;
      const rows = await query(`SELECT ${selectCols} FROM ${tabla} WHERE ${w.join(' AND ')} ORDER BY ${col} ${order === 'desc' ? 'DESC' : 'ASC'} LIMIT ? OFFSET ?`, [...p, limit, (page - 1) * limit]);
      return { total, page, limit, items: rows.map(mapOut) };
    },
    async obtener(id) { const r = await one(`SELECT ${selectCols} FROM ${tabla} WHERE ${pk} = ?`, [id]); return r ? mapOut(r) : null; },
    async crear(d) {
      if (validarNombre) d.nombre = validarNombreMaestro(d.nombre);
      const r = await query(`INSERT INTO ${tabla} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`, pick(d));
      return this.obtener(pk === 'id' ? r.insertId : d[columnas[pk]] ?? d.fecha);
    },
    async actualizar(id, d) {
      if (validarNombre) d.nombre = validarNombreMaestro(d.nombre);
      const sets = cols.filter((c) => c !== pk).map((c) => `${c} = ?`);
      const vals = cols.filter((c) => c !== pk).map((c) => mapIn(d)[columnas[c]] ?? null);
      const r = await query(`UPDATE ${tabla} SET ${sets.join(', ')} WHERE ${pk} = ?`, [...vals, id]);
      return r.affectedRows ? this.obtener(id) : (await this.obtener(id));
    },
    async eliminar(id) {
      const r = soft ? await query(`UPDATE ${tabla} SET activo = 0 WHERE ${pk} = ?`, [id]) : await query(`DELETE FROM ${tabla} WHERE ${pk} = ?`, [id]);
      return r.affectedRows > 0;
    },
  };
}

const facultades = crud({ tabla: 'facultades', columnas: { nombre: 'nombre', sigla: 'sigla' }, selectCols: 'id, nombre, sigla', orden: ['nombre', 'id'], validarNombre: true });
const escuelas = crud({ tabla: 'escuelas', columnas: { facultad_id: 'facultadId', nombre: 'nombre' }, selectCols: 'id, facultad_id AS facultadId, nombre', orden: ['nombre', 'id'], filtros: { facultadId: 'facultad_id' }, validarNombre: true });
const dependencias = crud({ tabla: 'dependencias', columnas: { nombre: 'nombre', sigla: 'sigla', etiqueta: 'etiqueta', tipo: 'tipo', facultad_id: 'facultadId' },
  selectCols: 'id, nombre, sigla, etiqueta, tipo, facultad_id AS facultadId', orden: ['nombre', 'id', 'tipo'], filtros: { tipo: 'tipo', facultadId: 'facultad_id' }, validarNombre: true,
  mapIn: (d) => ({ ...d, etiqueta: d.etiqueta ?? (d.sigla ? `${d.sigla} - ${d.nombre}` : d.nombre) }) });
const sedes = crud({ tabla: 'sedes', columnas: { nombre: 'nombre' }, selectCols: 'id, nombre', orden: ['nombre', 'id'] });
const feriados = crud({ tabla: 'feriados', pk: 'fecha', columnas: { fecha: 'fecha', descripcion: 'descripcion' }, selectCols: 'fecha, descripcion', orden: ['fecha'], buscar: ['descripcion'], soft: false,
  mapOut: (r) => ({ fecha: ymd(r.fecha), descripcion: r.descripcion }) });

const tiposDocumento = () => query('SELECT id, nombre FROM tipos_documento ORDER BY id');
const periodos = async () => (await query('SELECT id, codigo, fecha_inicio, fecha_fin FROM periodos_academicos ORDER BY fecha_inicio')).map((p) => ({ id: p.id, codigo: p.codigo, fechaInicio: ymd(p.fecha_inicio), fechaFin: ymd(p.fecha_fin) }));
module.exports = { facultades, escuelas, dependencias, sedes, feriados, tiposDocumento, periodos };
