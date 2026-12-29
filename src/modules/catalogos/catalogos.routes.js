'use strict';
const { Router } = require('express');
const { z } = require('zod');
const cat = require('../../repositories/catalogos.repo');
const usuarios = require('../../repositories/usuarios.repo');
const audit = require('../../repositories/auditoria.repo');
const env = require('../../config/env');
const { autenticar, requerirRol, esPersonal, ctx } = require('../../middlewares/auth');
const { validar } = require('../../middlewares/validate');
const { notFound } = require('../../utils/errors');
const { lista, responder } = require('../../utils/paginacion');

const admin = [autenticar, requerirRol('ADMIN')];
const id = z.coerce.number().int().positive();

/** Monta GET (público) y POST/PUT/DELETE (ADMIN) de un catálogo. */
function montar(router, ruta, repo, entidad, schema, extraQuery = z.object({})) {
  router.get(`/${ruta}`, validar(lista.extend(extraQuery.shape), 'query'), async (req, res) => {
    const { page, limit, q, sort, order, ...extra } = req.query;
    responder(res, await repo.listar({ page, limit, q, sort, order, extra }));
  });
  router.get(`/${ruta}/:id`, async (req, res, next) => {
    const x = await repo.obtener(req.params.id);
    x ? res.json(x) : next(notFound(`${entidad} no encontrado`));
  });
  router.post(`/${ruta}`, ...admin, validar(schema), async (req, res) => {
    const x = await repo.crear(req.body);
    await audit.registrar(ctx(req), `${entidad.toUpperCase()}_CREADO`, ruta, req.body.fecha ?? x.id, req.body);
    res.status(201).json(x);
  });
  router.put(`/${ruta}/:id`, ...admin, validar(schema), async (req, res, next) => {
    const antes = await repo.obtener(req.params.id);
    if (!antes) return next(notFound(`${entidad} no encontrado`));
    const x = await repo.actualizar(req.params.id, req.body);
    await audit.registrar(ctx(req), `${entidad.toUpperCase()}_ACTUALIZADO`, ruta, req.params.id, req.body);
    res.json(x);
  });
  router.delete(`/${ruta}/:id`, ...admin, async (req, res, next) => {
    const ok = await repo.eliminar(req.params.id);
    if (!ok) return next(notFound(`${entidad} no encontrado`));
    await audit.registrar(ctx(req), `${entidad.toUpperCase()}_ELIMINADO`, ruta, req.params.id);
    res.status(204).end();
  });
}

const r = Router();
montar(r, 'facultades', cat.facultades, 'Facultad', z.object({ nombre: z.string().trim().min(5).max(150), sigla: z.string().max(12).optional() }));
montar(r, 'escuelas', cat.escuelas, 'Escuela', z.object({ facultadId: z.number().int().positive(), nombre: z.string().trim().min(5).max(150) }),
  z.object({ facultadId: z.coerce.number().int().positive().optional() }));
montar(r, 'dependencias', cat.dependencias, 'Dependencia', z.object({
  nombre: z.string().trim().min(5).max(150), sigla: z.string().max(12).optional(), etiqueta: z.string().max(200).optional(),
  tipo: z.enum(['CENTRAL', 'DECANATO', 'ESCUELA', 'OFICINA', 'ORGANO']), facultadId: z.number().int().positive().optional() }),
  z.object({ tipo: z.enum(['CENTRAL', 'DECANATO', 'ESCUELA', 'OFICINA', 'ORGANO']).optional(), facultadId: z.coerce.number().int().positive().optional() }));
montar(r, 'sedes', cat.sedes, 'Sede', z.object({ nombre: z.string().trim().min(5).max(80) }));

// feriados: la clave es la fecha (YYYY-MM-DD)
r.get('/feriados', async (req, res) => responder(res, await cat.feriados.listar({ ...req.query, page: Number(req.query.page) || 1, limit: Number(req.query.limit) || 100 })));
r.put('/feriados/:fecha', ...admin, validar(z.object({ descripcion: z.string().trim().min(3).max(100) })), async (req, res) => {
  const f = z.iso.date().parse(req.params.fecha);
  const { query } = require('../../db/pool');
  await query('INSERT INTO feriados (fecha, descripcion) VALUES (?, ?) ON DUPLICATE KEY UPDATE descripcion = VALUES(descripcion)', [f, req.body.descripcion]);
  await audit.registrar(ctx(req), 'FERIADO_GUARDADO', 'feriados', f, req.body);
  res.status(200).json({ fecha: f, descripcion: req.body.descripcion });
});
r.delete('/feriados/:fecha', ...admin, async (req, res, next) => {
  const ok = await cat.feriados.eliminar(z.iso.date().parse(req.params.fecha));
  if (!ok) return next(notFound('Feriado no encontrado'));
  await audit.registrar(ctx(req), 'FERIADO_ELIMINADO', 'feriados', req.params.fecha);
  res.status(204).end();
});
r.get('/tipos-documento', async (_req, res) => res.json(await cat.tiposDocumento()));
r.get('/periodos-academicos', async (_req, res) => res.json(await cat.periodos()));

/**
 * RF-02: autocompletado por código universitario o documento. Privacidad: el estudiante solo resuelve SUS datos;
 * el personal puede consultar a cualquiera (y en modo demo los estudiantes semilla).
 */
r.get('/solicitantes/:identificador', autenticar, async (req, res, next) => {
  const u = await usuarios.solicitantePorIdentificador(String(req.params.identificador).trim());
  const permitido = u && (esPersonal(req.user) || u.id === req.user.id || env.allowDemoLogin);
  if (!permitido) return next(notFound('No se encontró un solicitante con ese código o documento'));
  res.json({ id: u.id, codigo: u.codigo, documento: u.documento, nombres: u.nombres, correo: u.correo, telefono: u.telefono, tipoUsuario: u.tipo_usuario, facultad: u.facultad, escuela: u.escuela });
});
module.exports = r;
