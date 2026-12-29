'use strict';
const { Router } = require('express');
const { z } = require('zod');
const { query, one, call } = require('../../db/pool');
const { autenticar } = require('../../middlewares/auth');
const { validar } = require('../../middlewares/validate');
const { notFound } = require('../../utils/errors');

const r = Router();
/** RF-04: verifica el recibo de Caja DENTRO del flujo de registro, antes de confirmar el expediente. */
const verificar = [autenticar, validar(z.object({
  reciboNumero: z.string().min(3).max(40), procedimiento: z.string().min(6).max(12), cantidad: z.number().int().min(1).max(50).default(1),
})), async (req, res, next) => {
  const p = await one('SELECT codigo FROM procedimientos WHERE codigo = ? AND activo = 1', [req.body.procedimiento]);
  if (!p) return next(notFound('Procedimiento inexistente'));
  const { tasa } = await one('SELECT fn_calcular_tasa(?, ?) AS tasa', [p.codigo, req.body.cantidad]);
  const [v] = await call('sp_verificar_recibo', [req.body.reciboNumero, tasa]);
  res.json({ ok: !!v.ok, motivo: v.motivo, montoRequerido: tasa, montoRecibo: v.montoRecibo });
}];
r.post('/verificacion', ...verificar);
r.post('/verificar', ...verificar); // alias del contrato anterior (/api/pagos/verificar)
module.exports = r;
