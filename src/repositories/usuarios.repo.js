'use strict';
const bcrypt = require('bcryptjs');
const { query, one } = require('../db/pool');

const BASE = `SELECT u.id, u.codigo, u.documento, u.nombres, u.correo, u.telefono, r.codigo AS rol, u.tipo_usuario, u.facultad_id, u.escuela_id,
       u.dependencia_id, u.matricula_vigente, u.activo, u.password_hash, u.version_sesion, u.recuperacion_hash, u.tipo_solicitado, u.revision, u.motivo_revision, f.nombre AS facultad, e.nombre AS escuela, d.etiqueta AS dependencia
  FROM usuarios u JOIN roles r ON r.id = u.rol_id LEFT JOIN facultades f ON f.id = u.facultad_id
  LEFT JOIN escuelas e ON e.id = u.escuela_id LEFT JOIN dependencias d ON d.id = u.dependencia_id`;

const porId = (id) => one(`${BASE} WHERE u.id = ? AND u.activo = 1`, [id]);
const porIdentificador = (codigo) => one(`${BASE} WHERE ${codigo.includes('@') ? 'u.correo' : 'u.codigo'} = ? AND u.activo = 1`, [codigo]);
const porCodigo = (codigo) => one(`${BASE} WHERE u.codigo = ? AND u.activo = 1`, [codigo]);
const porCodigoORol = (codigo, rol) => one(`${BASE} WHERE u.codigo = ? AND r.codigo = ? AND u.activo = 1`, [codigo, rol]);
const solicitantePorIdentificador = (id) => one(`${BASE} WHERE (u.codigo = ? OR u.documento = ?) AND r.codigo = 'SOLICITANTE' AND u.activo = 1`, [id, id]);

const perfil = (u) => ({ documento:u.documento, telefono:u.telefono, tipoSolicitado:u.tipo_solicitado, revision:u.revision, motivo:u.motivo_revision, facultadId:u.facultad_id, escuelaId:u.escuela_id, id: u.id, codigo: u.codigo, nombres: u.nombres, correo: u.correo, rol: u.rol, tipoUsuario: u.tipo_usuario,
  facultad: u.facultad, escuela: u.escuela, dependencia: u.dependencia, dependenciaId: u.dependencia_id, matriculaVigente: !!u.matricula_vigente });
const publico = (u) => ({ id: u.id, codigo: u.codigo, documento: u.documento, nombres: u.nombres, correo: u.correo, telefono: u.telefono, rol: u.rol,
  tipoUsuario: u.tipo_usuario, facultadId: u.facultad_id, escuelaId: u.escuela_id, dependenciaId: u.dependencia_id, matriculaVigente: !!u.matricula_vigente, activo: !!u.activo });

// ---- CRUD administrativo ----
async function listar({ q, rol, page, limit }) {
  const w = ['1=1']; const p = [];
  if (q) { w.push('(u.codigo LIKE ? OR u.nombres LIKE ? OR u.documento LIKE ?)'); p.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  if (rol) { w.push('r.codigo = ?'); p.push(rol); }
  const total = (await one(`SELECT COUNT(*) n FROM usuarios u JOIN roles r ON r.id = u.rol_id WHERE ${w.join(' AND ')}`, p)).n;
  const rows = await query(`${BASE} WHERE ${w.join(' AND ').replace(/\bu\.activo\b/, 'u.activo')} ORDER BY u.id LIMIT ? OFFSET ?`, [...p, limit, (page - 1) * limit]);
  return { total, page, limit, items: rows.map(publico) };
}
const obtener = async (id) => { const u = await one(`${BASE} WHERE u.id = ?`, [id]); return u ? publico(u) : null; };
async function crear(d) {
  const rol = await one('SELECT id FROM roles WHERE codigo = ?', [d.rol]);
  const hash = bcrypt.hashSync(d.password, 10);
  const r = await query(`INSERT INTO usuarios (codigo, tipo_documento_id, documento, nombres, correo, telefono, rol_id, tipo_usuario, facultad_id, escuela_id, dependencia_id, matricula_vigente, password_hash)
    VALUES (?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [d.codigo, d.documento ?? null, d.nombres, d.correo, d.telefono ?? null, rol.id, d.tipoUsuario,
    d.facultadId ?? null, d.escuelaId ?? null, d.dependenciaId ?? null, d.matriculaVigente ? 1 : 0, hash]);
  return obtener(r.insertId);
}
async function actualizar(id, d) {
  const rol = await one('SELECT id FROM roles WHERE codigo = ?', [d.rol]);
  const sets = ['nombres=?', 'correo=?', 'telefono=?', 'rol_id=?', 'tipo_usuario=?', 'facultad_id=?', 'escuela_id=?', 'dependencia_id=?', 'matricula_vigente=?', 'activo=?'];
  const p = [d.nombres, d.correo, d.telefono ?? null, rol.id, d.tipoUsuario, d.facultadId ?? null, d.escuelaId ?? null, d.dependenciaId ?? null, d.matriculaVigente ? 1 : 0, d.activo === false ? 0 : 1];
  if (d.password) { sets.push('password_hash=?','version_sesion=version_sesion+1','recuperacion_hash=NULL'); p.push(bcrypt.hashSync(d.password, 10)); }
  const r = await query(`UPDATE usuarios SET ${sets.join(', ')} WHERE id = ?`, [...p, id]);
  return r.affectedRows ? obtener(id) : null;
}
const desactivar = async (id) => (await query('UPDATE usuarios SET activo = 0 WHERE id = ?', [id])).affectedRows > 0;

module.exports = { porIdentificador, porId, porCodigo, porCodigoORol, solicitantePorIdentificador, perfil, publico, listar, obtener, crear, actualizar, desactivar };
