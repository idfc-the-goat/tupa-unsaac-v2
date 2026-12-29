'use strict';
const { Router } = require('express');
const { z } = require('zod');
const repo = require('../../repositories/expedientes.repo');
const { autenticar, requerirRol } = require('../../middlewares/auth');
const { validar } = require('../../middlewares/validate');
const { responder } = require('../../utils/paginacion');

const r = Router();
/** RF-08: bandeja priorizada por vencimiento TUPA (OPERADOR: su oficina · ADMIN: todas). */
r.get('/', autenticar, requerirRol('OPERADOR', 'ADMIN'), validar(z.object({
  oficina: z.string().max(120).optional(), estado: z.string().max(30).optional(),
  semaforo: z.enum(['EN_PLAZO', 'POR_VENCER', 'VENCIDO', 'PAUSADO', 'ATENDIDO']).optional(),
  q: z.string().max(100).optional(), desde: z.iso.date().optional(), hasta: z.iso.date().optional(),
  page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(500).default(200),
}), 'query'), async (req, res) => responder(res, await repo.bandeja(req.user, req.query)));
module.exports = r;
