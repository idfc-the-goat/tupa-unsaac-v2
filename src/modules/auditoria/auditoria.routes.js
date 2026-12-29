'use strict';
const { Router } = require('express');
const { z } = require('zod');
const repo = require('../../repositories/auditoria.repo');
const { autenticar, requerirRol } = require('../../middlewares/auth');
const { validar } = require('../../middlewares/validate');

const r = Router();
r.use(autenticar, requerirRol('ADMIN'));
r.get('/', validar(z.object({ entidad: z.string().max(40).optional(), entidadId: z.string().max(40).optional(), usuario: z.string().max(40).optional(),
  accion: z.string().max(40).optional(), limit: z.coerce.number().int().min(1).max(500).default(100) }), 'query'), async (req, res) => res.json(await repo.listar(req.query)));
/** Recalcula la cadena de hashes en MySQL: detecta cualquier alteración de la bitácora. */
r.get('/verificar', async (_req, res) => res.json(await repo.verificar()));
module.exports = r;
