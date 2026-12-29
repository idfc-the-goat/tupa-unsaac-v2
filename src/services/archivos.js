'use strict';
const { imageSize } = require('image-size');
const env = require('../config/env');
const { unprocessable } = require('../utils/errors');

/** Firma binaria real del archivo (no se confía en la extensión ni en el Content-Type). */
function detectar(buf) {
  if (buf.length > 4 && buf.subarray(0, 4).toString('latin1') === '%PDF') return { mime: 'application/pdf', ext: 'pdf' };
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' };
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: 'image/png', ext: 'png' };
  return null;
}

/** Lee la densidad declarada en el encabezado JFIF (px/pulgada). null si no está declarada. */
function dpiJfif(buf) {
  if (buf.subarray(6, 10).toString('latin1') !== 'JFIF') return null;
  const units = buf[13]; const x = buf.readUInt16BE(14);
  return units === 1 ? x : null;
}

/**
 * RF-03: valida formato, firma, peso y —para la fotografía del carné— 240x288 px, 300 dpi y < 50 KB.
 * Devuelve {mime, ext}. Lanza 422 con el motivo exacto para mostrarlo al usuario en tiempo real.
 */
function validar(file, requisito) {
  const nombre = requisito.nombre.replace(/^\d+\.\s*/, '');
  if (!file) throw unprocessable(`Falta adjuntar: ${nombre}`, { requisito: requisito.clave });
  const tipo = detectar(file.buffer);
  if (!tipo) throw unprocessable(`"${file.originalname}": formato no permitido (solo PDF, JPG o PNG).`, { requisito: requisito.clave });
  if (file.size > env.maxFileBytes) {
    throw unprocessable(`"${file.originalname}" supera el máximo de ${env.maxFileBytes / 1048576} MB.`, { requisito: requisito.clave });
  }
  if (requisito.tipo === 'photo') {
    const errs = [];
    if (tipo.mime !== 'image/jpeg') errs.push('debe ser .jpg');
    else {
      let dim; try { dim = imageSize(file.buffer); } catch { errs.push('imagen ilegible'); }
      if (dim && (dim.width !== 240 || dim.height !== 288)) errs.push(`debe medir 240x288 px (actual ${dim.width}x${dim.height})`);
      const dpi = dpiJfif(file.buffer);
      if (dpi !== null && dpi !== 300) errs.push(`debe ser de 300 dpi (actual ${dpi})`);
    }
    if (file.size >= 50 * 1024) errs.push('debe pesar menos de 50 KB');
    if (errs.length) throw unprocessable(`Fotografía inválida: ${errs.join('; ')}.`, { requisito: requisito.clave });
  }
  return tipo;
}

module.exports = { validar, detectar };
