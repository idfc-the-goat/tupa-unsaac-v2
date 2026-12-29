'use strict';
const express = require('express');
const swaggerUi = require('swagger-ui-express');
const { construir } = require('./openapi');

const spec = construir();
const router = express.Router();
router.get('/openapi.json', (_req, res) => res.json(spec));
router.use('/', swaggerUi.serve, swaggerUi.setup(spec, { customSiteTitle: 'PLADDES v3.0 · API', swaggerOptions: { persistAuthorization: true } }));

/** Swagger UI usa scripts inline: CSP propia y SOLO para /api/docs. */
const cspDocs = (_req, res, next) => {
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'self'");
  next();
};
module.exports = { router, cspDocs, spec };
