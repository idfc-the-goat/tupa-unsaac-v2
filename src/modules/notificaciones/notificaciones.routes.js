'use strict';
const { Router } = require('express');
const { z } = require('zod');
const repo = require('../../repositories/notificaciones.repo');
const { autenticar } = require('../../middlewares/auth');
const { validar } = require('../../middlewares/validate');
const { notFound } = require('../../utils/errors');

const r = Router();
r.use(autenticar);
r.get('/', validar(z.object({ soloNoLeidas: z.enum(['true', 'false']).transform((v) => v === 'true').optional(), limit: z.coerce.number().int().min(1).max(200).default(100) }), 'query'),
  async (req, res) => res.json(await repo.listar(req.user.id, req.query)));
r.post('/leer-todas', async (req, res) => res.json({ marcadas: await repo.leerTodas(req.user.id), noLeidas: 0 }));
r.patch('/:id/leer', async (req, res, next) => ((await repo.leer(Number(req.params.id), req.user.id)) ? res.json({ ok: true }) : next(notFound('Notificación no encontrada'))));
module.exports = r;
