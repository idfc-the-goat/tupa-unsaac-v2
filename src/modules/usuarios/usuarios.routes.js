'use strict';
const { Router } = require('express');
const { z } = require('zod');
const { dni, validarCodigo } = require('../../utils/identidad');
const usuarios = require('../../repositories/usuarios.repo');
const audit = require('../../repositories/auditoria.repo');
const { autenticar, requerirRol, ctx } = require('../../middlewares/auth');
const { validar } = require('../../middlewares/validate');
const { notFound, bad } = require('../../utils/errors');
const { lista, responder } = require('../../utils/paginacion');

const r = Router();
r.use(autenticar, requerirRol('ADMIN'));
const cuerpo = z.object({
  codigo: z.string().min(3).max(40), documento: dni.optional(), nombres: z.string().trim().min(3).max(150),
  correo: z.email().max(120), telefono: z.string().max(20).optional(), rol: z.enum(['SOLICITANTE', 'OPERADOR', 'ADMIN']),
  tipoUsuario: z.enum(['ESTUDIANTE', 'EGRESADO', 'DOCENTE', 'ADMINISTRATIVO', 'EXTERNO']),
  facultadId: z.number().int().positive().optional(), escuelaId: z.number().int().positive().optional(), dependenciaId: z.number().int().positive().optional(),
  matriculaVigente: z.boolean().default(false), password: z.string().min(8).max(72).optional(), activo: z.boolean().optional(),
}).refine((u) => u.rol !== 'OPERADOR' || u.dependenciaId, { message: 'Un OPERADOR debe tener dependenciaId (su bandeja)', path: ['dependenciaId'] });

r.get('/', validar(lista.extend({ rol: z.enum(['SOLICITANTE', 'OPERADOR', 'ADMIN']).optional() }), 'query'), async (req, res) => responder(res, await usuarios.listar(req.query)));
r.get('/:id', async (req, res, next) => { const u = await usuarios.obtener(req.params.id); u ? res.json(u) : next(notFound('Usuario no encontrado')); });
r.post('/', validar(cuerpo.refine((u) => u.password, { message: 'La contraseña es obligatoria al crear', path: ['password'] })), async (req, res) => {
  validarCodigo(req.body.tipoUsuario, req.body.codigo);
  const u = await usuarios.crear(req.body);
  await audit.registrar(ctx(req), 'USUARIO_CREADO', 'usuario', u.id, { codigo: u.codigo, rol: u.rol });
  res.status(201).json(u);
});
r.put('/:id', validar(cuerpo), async (req, res, next) => {
  const previo = await usuarios.obtener(req.params.id);
  if (!previo) return next(notFound('Usuario no encontrado'));
  if (previo.codigo !== req.body.codigo) return next(bad('El código de acceso no se puede modificar.'));
  if (!/^DEMO00[123]$/.test(previo.codigo)) validarCodigo(req.body.tipoUsuario, previo.codigo);
  const u = await usuarios.actualizar(req.params.id, req.body);
  if (!u) return next(notFound('Usuario no encontrado'));
  await audit.registrar(ctx(req), 'USUARIO_ACTUALIZADO', 'usuario', u.id, { codigo: u.codigo, rol: u.rol });
  res.json(u);
});
r.delete('/:id', async (req, res, next) => {
  if (!(await usuarios.desactivar(req.params.id))) return next(notFound('Usuario no encontrado'));
  await audit.registrar(ctx(req), 'USUARIO_DESACTIVADO', 'usuario', req.params.id);
  res.status(204).end();
});
module.exports = r;
