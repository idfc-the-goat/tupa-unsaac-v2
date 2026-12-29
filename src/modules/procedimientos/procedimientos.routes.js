'use strict';
const { Router } = require('express');
const { z } = require('zod');
const tupa = require('../../repositories/tupa.repo');
const audit = require('../../repositories/auditoria.repo');
const { autenticar, requerirRol, ctx } = require('../../middlewares/auth');
const { validar } = require('../../middlewares/validate');
const { notFound, bad } = require('../../utils/errors');

const r = Router();
const bool = z.enum(['true', 'false']).transform((v) => v === 'true');
const TIPOS = ['ESTUDIANTE', 'EGRESADO', 'DOCENTE', 'ADMINISTRATIVO', 'EXTERNO'];
const consulta = z.object({
  q: z.string().max(100).optional(), seccion: z.enum(['PA', 'SE']).optional(), calificacion: z.enum(['Automática', 'SAP', 'SAN']).optional(),
  tipoUsuario: z.enum(TIPOS).optional(), dependenciaId: z.coerce.number().int().positive().optional(), gratuito: bool.optional(),
  page: z.coerce.number().int().min(1).optional(), limit: z.coerce.number().int().min(1).max(200).optional(),
});
const procedimiento = z.object({
  codigo: z.string().regex(/^(PA|SE)[0-9A-Z]{8}$/, 'Formato: PA/SE + 8 caracteres alfanuméricos'),
  pagina: z.string().max(20).optional(), nombre: z.string().trim().min(5).max(250), descripcion: z.string().trim().min(10).max(600),
  tipoTasa: z.enum(['fixed', 'variable', 'free']), tasaBase: z.number().min(0).max(100000).default(0), etiquetaTasa: z.string().max(200).optional(),
  cantidadMax: z.number().int().min(1).max(100).default(20), plazoDias: z.number().int().min(1).max(120), calificacion: z.enum(['Automática', 'SAP', 'SAN']),
  presentaEn: z.string().max(200), presentaDepId: z.number().int().positive(), apruebaEn: z.string().max(200), apruebaModo: z.enum(['DECANATO', 'DEPENDENCIA']),
  apruebaDepId: z.number().int().positive().optional(), apelacionEn: z.string().max(200).optional(), notaCondicional: z.string().max(800).optional(),
  tiposUsuario: z.array(z.enum(TIPOS)).min(1),
  requisitos: z.array(z.object({ nombre: z.string().trim().min(5).max(250), tipo: z.enum(['fut', 'file', 'internal', 'photo', 'payment']) })).min(1).max(20),
}).refine((p) => p.apruebaModo !== 'DEPENDENCIA' || p.apruebaDepId, { message: 'apruebaDepId es obligatorio cuando apruebaModo=DEPENDENCIA', path: ['apruebaDepId'] })
  .refine((p) => p.tipoTasa === 'free' || p.tasaBase > 0, { message: 'Un procedimiento oneroso requiere tasaBase > 0', path: ['tasaBase'] });
const requisito = z.object({ nombre: z.string().trim().min(5).max(250), tipo: z.enum(['fut', 'file', 'internal', 'photo', 'payment']) });
const admin = [autenticar, requerirRol('ADMIN')];

// ---- Público: consulta de requisitos, costos y plazos (RF-01) ----
r.get('/', validar(consulta, 'query'), async (req, res) => {
  const { page, limit, ...f } = req.query;
  const todos = await tupa.buscar(f);
  const items = limit ? todos.slice(((page || 1) - 1) * limit, (page || 1) * limit) : todos;
  res.setHeader('X-Total-Count', todos.length);
  res.json({ total: todos.length, ...(limit ? { page: page || 1, limit } : {}), items });
});
r.get('/sugerencias', validar(z.object({ q: z.string().min(1).max(60) }), 'query'), async (req, res) =>
  res.json((await tupa.buscar({ q: req.query.q, limite: 8 })).map((p) => ({ codigo: p.codigo, nombre: p.nombre, plazoDias: p.plazoDias, tasaBase: p.tasaBase, tipoTasa: p.tipoTasa }))));
r.get('/:codigo', async (req, res, next) => {
  const p = await tupa.obtener(req.params.codigo);
  p ? res.json(p) : next(notFound(`El procedimiento ${req.params.codigo} no existe`));
});
r.get('/:codigo/requisitos', async (req, res, next) => {
  if (!(await tupa.obtener(req.params.codigo))) return next(notFound('Procedimiento inexistente'));
  res.json(await tupa.listarRequisitos(req.params.codigo));
});

// ---- Mantenimiento (ADMIN) ----
r.post('/', ...admin, validar(procedimiento), async (req, res) => {
  const p = await tupa.crear(req.body);
  await audit.registrar(ctx(req), 'TUPA_CREADO', 'procedimiento', p.codigo, { nombre: p.nombre });
  res.status(201).json(p);
});
r.put('/:codigo', ...admin, validar(procedimiento), async (req, res) => {
  if (req.params.codigo !== req.body.codigo) throw bad('El código del cuerpo no coincide con la URL');
  const p = await tupa.actualizar(req.params.codigo, req.body);
  await audit.registrar(ctx(req), 'TUPA_ACTUALIZADO', 'procedimiento', p.codigo, { nombre: p.nombre });
  res.json(p);
});
r.delete('/:codigo', ...admin, async (req, res, next) => {
  if (!(await tupa.desactivar(req.params.codigo))) return next(notFound('Procedimiento inexistente'));
  await audit.registrar(ctx(req), 'TUPA_DESACTIVADO', 'procedimiento', req.params.codigo);
  res.status(204).end();
});
r.post('/:codigo/requisitos', ...admin, validar(requisito), async (req, res) => {
  const q = await tupa.agregarRequisito(req.params.codigo, req.body);
  await audit.registrar(ctx(req), 'REQUISITO_CREADO', 'procedimiento', req.params.codigo, q);
  res.status(201).json(q);
});
r.put('/:codigo/requisitos/:clave', ...admin, validar(requisito), async (req, res, next) => {
  const q = await tupa.actualizarRequisito(req.params.codigo, req.params.clave, req.body);
  q ? res.json(q) : next(notFound('Requisito inexistente'));
});
r.delete('/:codigo/requisitos/:clave', ...admin, async (req, res, next) => {
  if (!(await tupa.eliminarRequisito(req.params.codigo, req.params.clave))) return next(notFound('Requisito inexistente'));
  res.status(204).end();
});
module.exports = r;
