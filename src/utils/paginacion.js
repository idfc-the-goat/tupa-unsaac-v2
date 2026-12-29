'use strict';
const { z } = require('zod');
/** Esquema común de paginación/ordenamiento: ?page=1&limit=50&q=texto&sort=campo&order=asc|desc */
const lista = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  q: z.string().max(100).optional(),
  sort: z.string().max(30).optional(),
  order: z.enum(['asc', 'desc']).default('asc'),
});
/** Cabeceras REST estándar de la lista paginada. */
const responder = (res, data) => { res.setHeader('X-Total-Count', data.total); return res.json(data); };
module.exports = { lista, responder };
