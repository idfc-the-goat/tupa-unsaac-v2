'use strict';
const { Router } = require('express');
const { z } = require('zod');
const repo = require('../../repositories/reportes.repo');
const { autenticar, requerirRol } = require('../../middlewares/auth');
const { validar } = require('../../middlewares/validate');

const r = Router();
r.use(autenticar, requerirRol('OPERADOR', 'ADMIN'));
const q = z.object({ desde: z.iso.date().optional(), hasta: z.iso.date().optional(), formato: z.enum(['json', 'csv']).default('json') });

function responder(res, formato, nombre, filas) {
  if (formato !== 'csv') return res.json(filas);
  const cols = filas.length ? Object.keys(filas[0]) : [];
  const celda = (v) => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = [cols.join(','), ...filas.map((f) => cols.map((c) => celda(f[c])).join(','))].join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${nombre}.csv"`);
  return res.send(`\uFEFF${csv}`); // BOM: Excel abre bien las tildes
}
const ruta = (path, nombre, fn) => r.get(path, validar(q, 'query'), async (req, res) => responder(res, req.query.formato, nombre, await fn(req.user, req.query)));

// RF-09 / OE-07: cuadros exportables (?formato=csv)
ruta('/resumen', 'resumen', repo.resumen);
ruta('/por-dependencia', 'por-dependencia', repo.porDependencia);
ruta('/por-facultad', 'por-facultad', repo.porFacultad);
ruta('/por-procedimiento', 'por-procedimiento', repo.porProcedimiento);
ruta('/por-periodo', 'por-periodo', repo.porPeriodo);
ruta('/cuellos-botella', 'cuellos-de-botella', repo.cuellosBotella);
module.exports = r;
