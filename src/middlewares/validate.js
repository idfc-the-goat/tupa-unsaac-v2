'use strict';
const { bad } = require('../utils/errors');
/** Valida req[fuente] con un esquema zod y reemplaza el valor por el dato ya normalizado. */
const validar = (schema, fuente = 'body') => (req, _res, next) => {
  const r = schema.safeParse(req[fuente]);
  if (!r.success) {
    return next(bad('Datos inválidos', r.error.issues.map((i) => ({ campo: i.path.join('.'), mensaje: i.message }))));
  }
  Object.defineProperty(req, fuente, { value: r.data, writable: true, configurable: true });
  next();
};
module.exports = { validar };
