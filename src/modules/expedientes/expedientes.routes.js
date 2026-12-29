'use strict';
const { Router } = require('express');
const multer = require('multer');
const QRCode = require('qrcode');
const { z } = require('zod');
const env = require('../../config/env');
const repo = require('../../repositories/expedientes.repo');
const svc = require('../../services/expedientes.service');
const audit = require('../../repositories/auditoria.repo');
const { autenticar, requerirRol, ctx } = require('../../middlewares/auth');
const { validar } = require('../../middlewares/validate');
const { bad, notFound } = require('../../utils/errors');
const { responder } = require('../../utils/paginacion');

const r = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: env.maxFileBytes, files: 12, fields: 30 } });
const mapaArchivos = (files = []) => Object.fromEntries(files.map((f) => [f.fieldname, f]));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const filtros = z.object({
  q: z.string().max(100).optional(), estado: z.string().max(30).optional(), desde: z.iso.date().optional(), hasta: z.iso.date().optional(),
  codigoTupa: z.string().max(12).optional(), page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(200).default(50),
});
const nuevo = z.object({
  procedimiento: z.string().min(6).max(12), asunto: z.string().trim().min(5).max(300), sede: z.string().trim().min(3).max(80),
  cantidad: z.coerce.number().int().min(1).max(50).optional(), reciboNumero: z.string().trim().max(40).optional(),
});
const nro = z.string().regex(/^\d{8}$/, 'El N° de expediente tiene 8 dígitos');
r.param('nro', (req, _res, next, v) => (nro.safeParse(v).success ? next() : next(bad('El N° de expediente tiene 8 dígitos'))));

r.use(autenticar);

// ---- Titular ----
r.get('/', requerirRol('SOLICITANTE'), validar(filtros, 'query'), async (req, res) => responder(res, await repo.listarPropios(req.user, req.query)));

r.post('/', requerirRol('SOLICITANTE'), upload.any(), validar(nuevo), async (req, res) => {
  const dto = await svc.crear(req.user, req.body, mapaArchivos(req.files), req.ip);
  res.status(201).location(`/api/v1/expedientes/${dto.nroExp}`).json({ ...dto, cargoUrl: `/api/v1/expedientes/${dto.nroExp}/cargo` });
});

r.post('/:nro/subsanar', requerirRol('SOLICITANTE'), upload.single('archivo'), validar(z.object({ clave: z.string().max(10).optional() })), async (req, res) => {
  if (!req.file) throw bad('Adjunta el archivo corregido en el campo "archivo".');
  res.json(await svc.subsanar(req.params.nro, req.user, req.body, req.file, req.ip));
});

r.post('/:nro/recursos', requerirRol('SOLICITANTE'), validar(z.object({
  tipo: z.string().trim().min(5).max(80), fundamento: z.string().trim().min(20, 'Fundamenta el recurso (mínimo 20 caracteres)').max(3000),
})), async (req, res) => res.status(201).json(await svc.acciones.recurso(req.params.nro, req.user, req.body, req.ip)));

// ---- Consulta (titular o personal) ----
r.get('/:nro', async (req, res) => res.json(await repo.detalle(await repo.cargarAcceso(req.params.nro, req.user))));

/** Cargo de Recepción imprimible con código QR de verificación pública. */
r.get('/:nro/cargo', async (req, res) => {
  const e = repo.aDTO(await repo.cargarAcceso(req.params.nro, req.user));
  const base = env.publicUrl || `${req.protocol}://${req.get('host')}`;
  const url = `${base}/api/v1/verificar/${e.nroExp}?t=${svc.tokenVerificacion(e.nroExp)}`;
  const qr = await QRCode.toDataURL(url, { margin: 1, width: 180 });
  res.type('html').send(`<!doctype html><html lang="es"><meta charset="utf-8"><title>Cargo de Recepción ${esc(e.nroExp)}</title>
<style>body{font:14px system-ui,sans-serif;max-width:640px;margin:24px auto;color:#1f2937}h1{color:#7a1c1c;font-size:20px}
table{width:100%;border-collapse:collapse}td{padding:6px 8px;border-bottom:1px solid #e5e7eb;vertical-align:top}td:first-child{color:#6b7280;width:38%}
.box{display:flex;gap:16px;align-items:center;border:2px solid #7a1c1c;border-radius:10px;padding:12px;margin-bottom:14px}@media print{button{display:none}}</style>
<h1>UNSAAC · Cargo Digital de Recepción</h1>
<div class="box"><img src="${qr}" width="140" height="140" alt="QR de verificación"><div><b>Expediente N° ${esc(e.nroExp)}</b><br>Registrado: ${esc(e.fecha)}<br>Plazo TUPA: ${e.plazoMaxDias} día(s) hábiles (${esc(e.calificacion)})</div></div>
<table><tr><td>Procedimiento</td><td>${esc(e.codigoTupa)} — ${esc(e.procedimiento)}</td></tr>
<tr><td>Solicitante</td><td>${esc(e.solicitante)}</td></tr><tr><td>Sede</td><td>${esc(e.sede)}</td></tr>
<tr><td>Asunto</td><td>${esc(e.asunto)}</td></tr><tr><td>Presentado en</td><td>${esc(e.oficinaOrigen)}</td></tr>
<tr><td>Unidad que resuelve</td><td>${esc(e.oficinaActual)}</td></tr><tr><td>Derecho pagado</td><td>${esc(e.montoPagado)}${e.reciboNumero ? ` · Recibo ${esc(e.reciboNumero)}` : ''}</td></tr></table>
<p><button onclick="print()">Imprimir / Guardar PDF</button></p></html>`);
});

r.get('/:nro/requisitos/:clave/archivo', async (req, res) => {
  const a = await svc.archivoRequisito(req.params.nro, req.params.clave, req.user);
  await audit.registrar(ctx(req), 'DOCUMENTO_VISUALIZADO', 'expediente', req.params.nro, { clave: req.params.clave });
  res.setHeader('Content-Type', a.mime || 'application/octet-stream');
  res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(a.nombre || 'documento')}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(a.abs);
});

// ---- Acciones de oficina (OPERADOR de la bandeja actual o ADMIN; las autoriza además el procedimiento almacenado) ----
const personal = requerirRol('OPERADOR', 'ADMIN');
r.post('/:nro/observar', personal, validar(z.object({
  observacion: z.string().trim().min(10, 'Describe la observación (mínimo 10 caracteres)').max(1000), requisitoClave: z.string().max(10).optional(),
})), async (req, res) => res.json(await svc.acciones.observar(req.params.nro, req.user, req.body, req.ip)));

r.post('/:nro/requisitos/:clave/validar', personal, async (req, res) => res.json(await svc.acciones.validarRequisito(req.params.nro, req.user, req.params.clave, req.ip)));

r.post('/:nro/derivar', personal, validar(z.object({ dependenciaId: z.number().int().positive(), comentario: z.string().trim().max(500).optional() })),
  async (req, res) => res.json(await svc.acciones.derivar(req.params.nro, req.user, req.body, req.ip)));

r.post('/:nro/aprobar', personal, validar(z.object({ comentario: z.string().trim().max(500).optional(), validarPendientes: z.boolean().default(false) })),
  async (req, res) => res.json(await svc.acciones.emitir(req.params.nro, req.user, req.body, req.ip)));

/** Verificación pública del cargo (sin datos personales). Se monta aparte en /verificar. */
const verificacion = Router();
verificacion.get('/:nro', async (req, res, next) => {
  const row = await repo.porNro(req.params.nro);
  if (!row || req.query.t !== svc.tokenVerificacion(req.params.nro)) return next(notFound('Cargo no válido'));
  const e = repo.aDTO(row);
  res.json({ valido: true, nroExp: e.nroExp, procedimiento: e.procedimiento, fecha: e.fecha, estado: e.estadoVista, unidad: e.oficinaActual });
});
module.exports = { router: r, verificacion };
