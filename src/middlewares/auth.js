'use strict';
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const usuarios = require('../repositories/usuarios.repo');
const { unauthorized, forbidden } = require('../utils/errors');

const firmar = (u) => jwt.sign({ version:u.version_sesion, sub: u.id, rol: u.rol }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

/** Exige un JWT válido (Authorization: Bearer ...) y carga req.user desde la BD. */
async function autenticar(req, _res, next) {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) return next(unauthorized());
  let p;
  try { p = jwt.verify(h.slice(7), env.jwtSecret); } catch { return next(unauthorized('Sesión inválida o expirada')); }
  try {
    const u = await usuarios.porId(p.sub);
    if (!u || u.version_sesion !== p.version) return next(unauthorized('Usuario inactivo o inexistente'));
    req.user = u;
    next();
  } catch (e) { next(e); }
}
const requerirRol = (...roles) => (req, _res, next) => (roles.includes(req.user?.rol) ? next() : next(forbidden()));
const esPersonal = (u) => u.rol === 'OPERADOR' || u.rol === 'ADMIN';
const ctx = (req) => ({ user: req.user, ip: req.ip });

module.exports = { firmar, autenticar, requerirRol, esPersonal, ctx };
