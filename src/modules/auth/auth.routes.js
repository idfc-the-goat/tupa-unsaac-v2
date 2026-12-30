'use strict';
const { Router } = require('express');
const bcrypt = require('bcryptjs');
const { rateLimit } = require('express-rate-limit');
const { z } = require('zod');
const env = require('../../config/env');
const usuarios = require('../../repositories/usuarios.repo');
const audit = require('../../repositories/auditoria.repo');
const { firmar, autenticar } = require('../../middlewares/auth');
const { validar } = require('../../middlewares/validate');
const { unauthorized, notFound, forbidden } = require('../../utils/errors');

const r = Router();
const limitador = rateLimit({ windowMs: 15 * 60 * 1000, limit: env.nodeEnv === 'test' ? 100000 : 30, standardHeaders: true, legacyHeaders: false,
  message: { error: { codigo: 'DEMASIADOS_INTENTOS', mensaje: 'Demasiados intentos. Espera unos minutos.' } } });

const sesion = async (u, req, accion) => {
  await audit.registrar({ user: u, ip: req.ip }, accion, 'sesion', u.codigo);
  return { token: firmar(u), usuario: usuarios.perfil(u) };
};

require('./cuentas')(r, limitador);
r.get('/opciones', (_req,res) => res.json({demo:env.allowDemoLogin}));
r.post('/login', limitador, validar(z.object({ codigo: z.string().trim().min(2).max(120), password: z.string().min(4) })), async (req, res, next) => {
  const u = await usuarios.porIdentificador(req.body.codigo.trim());
  // la comparación se ejecuta siempre: no se filtra si el usuario existe
  const ok = bcrypt.compareSync(req.body.password, u?.password_hash || '$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvali');
  if (!u || !ok) return next(unauthorized('Código, correo o contraseña incorrectos'));
  res.json(await sesion(u, req, 'LOGIN'));
});

/** Solo desarrollo/demostración (ALLOW_DEMO_LOGIN): entra como estudiante de ejemplo sin contraseña. */
r.post('/demo', limitador, validar(z.object({ rol: z.enum(['SOLICITANTE', 'ADMIN']), codigo: z.string().optional() })), async (req, res, next) => {
  if (!env.allowDemoLogin) return next(forbidden('El acceso demo está deshabilitado'));
  const codigo = req.body.codigo || 'DEMO001';
  if (req.body.rol !== 'SOLICITANTE' || !['DEMO001','DEMO002','DEMO003'].includes(codigo))
    return next(forbidden('Usa tus credenciales para esta cuenta.'));
  const u = await usuarios.porCodigoORol(codigo, req.body.rol);
  if (!u || u.tipo_solicitado || u.id !== Number(codigo.slice(-1)) || u.correo !== codigo.toLowerCase()+'@example.invalid') return next(notFound('Cuenta demo inexistente'));
  res.json(await sesion(u, req, 'LOGIN_DEMO'));
});

r.get('/me', autenticar, (req, res) => res.json(usuarios.perfil(req.user)));
module.exports = r;
