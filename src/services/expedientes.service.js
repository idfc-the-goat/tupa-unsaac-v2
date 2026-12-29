'use strict';
const crypto = require('node:crypto');
const env = require('../config/env');
const repo = require('../repositories/expedientes.repo');
const tupa = require('../repositories/tupa.repo');
const storage = require('./storage');
const archivos = require('./archivos');
const academico = require('./academico');
const mail = require('./mail');
const { notFound, unprocessable, conflict } = require('../utils/errors');
const { money } = require('../utils/text');

const devolver = async (nro) => repo.detalle(await repo.porNro(nro));
const hmac = (nro) => crypto.createHmac('sha256', env.jwtSecret).update(String(nro)).digest('hex').slice(0, 12);

/**
 * RF-03 / RF-04. Node valida lo que depende del archivo (firma, peso, dimensiones) y de sistemas externos
 * (académico); MySQL (sp_registrar_expediente) valida y persiste TODO el resto de forma atómica.
 */
async function crear(user, input, files, ip) {
  const proc = await tupa.obtener(input.procedimiento);
  if (!proc) throw notFound(`El procedimiento ${input.procedimiento} no existe o no está vigente`);
  if (!proc.tiposUsuario.includes(user.tipo_usuario)) throw unprocessable(`Este procedimiento no está habilitado para usuarios tipo ${user.tipo_usuario}.`);

  const reqs = []; const guardados = [];
  try {
    for (const r of proc.requisitos) {
      if (r.tipo === 'file' || r.tipo === 'photo') {
        const f = files[`req_${r.clave}`];
        const tipo = archivos.validar(f, r);
        const ruta = storage.guardar(f.buffer, tipo.ext); guardados.push(ruta);
        reqs.push({ clave: r.clave, estado: 'VALIDADO', ruta, nombre: f.originalname, mime: tipo.mime, size: f.size });
      } else if (r.tipo === 'internal') {
        const v = academico.verificarRequisitoInterno(r, user);
        if (!v.ok) throw unprocessable(v.motivo, { requisito: r.clave });
        reqs.push({ clave: r.clave, estado: 'VALIDADO', detalle: v.detalle });
      } else if (r.tipo === 'payment') {
        reqs.push({ clave: r.clave, estado: 'VALIDADO', detalle: input.reciboNumero ? `Recibo ${String(input.reciboNumero).toUpperCase()} verificado en Caja` : 'Sin costo' });
      } else {
        reqs.push({ clave: r.clave, estado: 'VALIDADO', detalle: 'FUT autogenerado y prellenado' });
      }
    }
    const nro = await repo.registrar(user, input, reqs, ip);
    mail.despachar();
    return await devolver(nro);
  } catch (e) {
    guardados.forEach((g) => { try { storage.borrar(g); } catch { /* ya no existe */ } });
    throw e;
  }
}

/** RF-06: valida el archivo contra el requisito objetivo y delega la reactivación al procedimiento almacenado. */
async function subsanar(nro, user, { clave }, file, ip) {
  const row = await repo.cargarAcceso(nro, user);
  if (row.estado !== 'OBSERVADO') throw conflict('El expediente no tiene observaciones pendientes.');
  const objetivo = await repo.requisitoSubsanable(row.id, clave);
  if (!objetivo) throw unprocessable('El trámite no tiene un requisito documental que se pueda subsanar en línea.');
  const tipo = archivos.validar(file, objetivo);
  const ruta = storage.guardar(file.buffer, tipo.ext);
  try {
    await repo.subsanar(nro, user, objetivo.clave, { ruta, nombre: file.originalname, mime: tipo.mime, size: file.size }, ip);
  } catch (e) { storage.borrar(ruta); throw e; }
  mail.despachar();
  return devolver(nro);
}

const acciones = {
  async observar(nro, u, d, ip) { await repo.observar(nro, u, d, ip); mail.despachar(); return devolver(nro); },
  async validarRequisito(nro, u, clave, ip) { await repo.validarRequisito(nro, u, clave, ip); return devolver(nro); },
  async derivar(nro, u, d, ip) { await repo.derivar(nro, u, d, ip); mail.despachar(); return devolver(nro); },
  async emitir(nro, u, d, ip) { await repo.emitir(nro, u, d, ip); mail.despachar(); return devolver(nro); },
  async recurso(nro, u, d, ip) { await repo.recurso(nro, u, d, ip); return devolver(nro); },
};

async function archivoRequisito(nro, clave, user) {
  const row = await repo.cargarAcceso(nro, user);
  const a = await repo.archivoVigente(row.id, clave);
  if (!a) throw notFound('Este requisito no tiene archivo almacenado');
  return { abs: storage.rutaAbs(a.ruta), mime: a.mime, nombre: a.nombre };
}
module.exports = { crear, subsanar, acciones, archivoRequisito, devolver, tokenVerificacion: hmac, money };
