'use strict';
/**
 * Almacenamiento de adjuntos. Hoy: disco (carpeta UPLOAD_DIR, que en producción debe ser un VOLUMEN
 * persistente). La interfaz (guardar/rutaAbs/borrar) permite cambiar a almacenamiento de objetos (S3/R2)
 * sin tocar el resto del código.
 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const env = require('../config/env');

function guardar(buffer, ext) {
  const rel = path.join(String(new Date().getUTCFullYear()), `${crypto.randomUUID()}.${ext}`);
  const abs = path.join(env.uploadDir, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, buffer);
  return rel.split(path.sep).join('/');
}
function rutaAbs(rel) {
  const abs = path.resolve(env.uploadDir, rel);
  if (!abs.startsWith(path.resolve(env.uploadDir) + path.sep)) throw new Error('Ruta inválida');
  return abs;
}
const borrar = (rel) => fs.rmSync(rutaAbs(rel), { force: true });
module.exports = { guardar, rutaAbs, borrar };
