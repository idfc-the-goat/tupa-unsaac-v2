'use strict';
const multer = require('multer');
const env = require('../config/env');
const { HttpError } = require('../utils/errors');

const notFoundApi = (req, _res, next) => next(new HttpError(404, `Ruta no encontrada: ${req.method} ${req.originalUrl}`, 'RUTA_NO_ENCONTRADA'));

// Errores de negocio lanzados por los procedimientos almacenados (SIGNAL ... MYSQL_ERRNO)
const SP_ERRORS = { 45001: [404, 'NO_ENCONTRADO'], 45002: [422, 'REGLA_DE_NEGOCIO'], 45003: [409, 'CONFLICTO'], 45004: [403, 'PROHIBIDO'], 45005: [409, 'INMUTABLE'] };

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  let status = err.status || 500;
  let code = err.code || 'ERROR_INTERNO';
  let message = err.message || 'Error interno del servidor';

  if (SP_ERRORS[err.errno]) {
    [status, code] = SP_ERRORS[err.errno]; message = err.sqlMessage || message;
  } else if (err instanceof multer.MulterError) {
    status = 422; code = 'ARCHIVO_INVALIDO';
    message = err.code === 'LIMIT_FILE_SIZE' ? `Un archivo supera el máximo de ${env.maxFileBytes / 1048576} MB.` : `Carga inválida: ${err.message}`;
  } else if (err.name === 'ZodError') {
    status = 400; code = 'VALIDACION'; message = 'Datos inválidos';
    err.details = err.issues.map((i) => ({ campo: i.path.join('.'), mensaje: i.message }));
  } else if (err.type === 'entity.parse.failed') {
    status = 400; code = 'JSON_INVALIDO'; message = 'El cuerpo de la petición no es JSON válido.';
  } else if (err.errno === 1062) {
    status = 409; code = 'DUPLICADO'; message = 'Ya existe un registro con esos datos.';
  } else if (err.errno === 1451) {
    status = 409; code = 'EN_USO'; message = 'No se puede eliminar: el registro está siendo usado por otros datos.';
  } else if (err.errno === 1452) {
    status = 422; code = 'REFERENCIA_INVALIDA'; message = 'Una referencia (id) indicada no existe.';
  } else if (err.errno === 3819) {
    status = 422; code = 'RESTRICCION_BD'; message = 'Un dato no cumple las reglas de integridad.';
  }
  if (status >= 500) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
    if (env.isProd) message = 'Error interno del servidor';
  }
  res.status(status).json({ error: { codigo: code, mensaje: message, detalles: err.details } });
}
module.exports = { notFoundApi, errorHandler };
