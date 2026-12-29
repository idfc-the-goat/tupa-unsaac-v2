'use strict';
class HttpError extends Error {
  constructor(status, message, code, details) {
    super(message);
    this.status = status;
    this.code = code || `E${status}`;
    this.details = details;
  }
}
const bad = (m, d) => new HttpError(400, m, 'VALIDACION', d);
const unauthorized = (m = 'No autenticado') => new HttpError(401, m, 'NO_AUTENTICADO');
const forbidden = (m = 'No tienes permiso para esta acción') => new HttpError(403, m, 'PROHIBIDO');
const notFound = (m = 'Recurso no encontrado') => new HttpError(404, m, 'NO_ENCONTRADO');
const conflict = (m, d) => new HttpError(409, m, 'CONFLICTO', d);
const unprocessable = (m, d) => new HttpError(422, m, 'REGLA_DE_NEGOCIO', d);
module.exports = { HttpError, bad, unauthorized, forbidden, notFound, conflict, unprocessable };
