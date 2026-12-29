'use strict';
const rutas = require('./rutas');

const ERR = { description: 'Error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } };
const AUTH_TXT = { public: 'Público', user: 'Requiere sesión (JWT)', SOLICITANTE: 'Rol SOLICITANTE', staff: 'Rol OPERADOR o ADMIN', ADMIN: 'Rol ADMIN' };

function construir() {
  const paths = {};
  for (const r of rutas) {
    const params = [...(r.p.match(/\{(\w+)\}/g) || []).map((x) => ({ name: x.slice(1, -1), in: 'path', required: true, schema: { type: 'string' } })),
      ...(r.q || []).map(([name, description, type]) => ({ name, in: 'query', description, schema: { type } }))];
    const op = {
      tags: [r.tag], summary: r.s, description: `**Acceso:** ${AUTH_TXT[r.auth]}`, parameters: params,
      responses: { 200: { description: 'OK' }, 400: { ...ERR, description: 'Datos inválidos' }, 404: { ...ERR, description: 'No encontrado' }, 422: { ...ERR, description: 'Regla de negocio' } },
    };
    if (r.auth !== 'public') { op.security = [{ bearerAuth: [] }]; op.responses[401] = { ...ERR, description: 'No autenticado' }; op.responses[403] = { ...ERR, description: 'Sin permiso' }; }
    if (r.m === 'post' && r.p === '/expedientes') op.responses[201] = { description: 'Expediente creado' };
    if (r.body) op.requestBody = { required: true, content: { 'application/json': { schema: { type: 'object' }, example: r.body } } };
    if (r.multipart) op.requestBody = { required: true, content: { 'multipart/form-data': { schema: { type: 'object', additionalProperties: { type: 'string', format: 'binary' }, properties: Object.fromEntries(Object.keys(r.multipart).map((k) => [k, { type: 'string', example: r.multipart[k] }])) } } } };
    (paths[r.p] ||= {})[r.m] = op;
  }
  return {
    openapi: '3.0.3',
    info: { title: 'PLADDES v3.0 — API del TUPA UNSAAC', version: '1.0.0',
      description: 'Plataforma Web para la Optimización de la Gestión del TUPA de la UNSAAC.\n\nBase canónica: `/api/v1` (también disponible en `/api`).\nAutenticación: `POST /auth/login` → usar el token como `Authorization: Bearer <token>`.\nErrores: `{ "error": { "codigo", "mensaje", "detalles" } }`.\nListas paginadas: `{ total, page, limit, items }` + cabecera `X-Total-Count`.' },
    servers: [{ url: '/api/v1' }],
    tags: [...new Set(rutas.map((r) => r.tag))].map((name) => ({ name })),
    paths,
    components: {
      securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
      schemas: { Error: { type: 'object', properties: { error: { type: 'object', properties: { codigo: { type: 'string' }, mensaje: { type: 'string' }, detalles: {} } } } } },
    },
  };
}
module.exports = { construir };
