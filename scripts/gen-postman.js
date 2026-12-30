'use strict';
// Genera docs/postman_collection.json desde la misma tabla de rutas que OpenAPI.  npm run docs:postman
const fs = require('node:fs');
const path = require('node:path');
const rutas = require('../src/docs/rutas');

const tags = [...new Set(rutas.map((r) => r.tag))];
const item = (r) => {
  const url = `{{baseUrl}}${r.p.replace(/\{(\w+)\}/g, '{{$1}}')}`;
  const req = { method: r.m.toUpperCase(), header: [], url: { raw: url, host: ['{{baseUrl}}'], path: r.p.replace(/\{(\w+)\}/g, '{{$1}}').split('/').filter(Boolean),
    query: (r.q || []).map(([key, description]) => ({ key, value: '', description, disabled: true })) } };
  if (r.auth !== 'public') req.auth = { type: 'bearer', bearer: [{ key: 'token', value: '{{token}}', type: 'string' }] };
  if (r.body) { req.header.push({ key: 'Content-Type', value: 'application/json' }); req.body = { mode: 'raw', raw: JSON.stringify(r.body, null, 2) }; }
  if (r.multipart) req.body = { mode: 'formdata', formdata: Object.entries(r.multipart).map(([key, value]) => ({ key, value, type: 'text' })) };
  const ev = r.p === '/auth/login' || r.p === '/auth/demo'
    ? [{ listen: 'test', script: { type: 'text/javascript', exec: ['const j = pm.response.json(); if (j.token) pm.collectionVariables.set("token", j.token);'] } }] : undefined;
  return { name: `${r.m.toUpperCase()} ${r.p} — ${r.s}`, request: req, event: ev };
};
const col = {
  info: { name: 'PLADDES v3.0 — API TUPA UNSAAC', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
  variable: [{ key: 'baseUrl', value: 'http://localhost:3000/api/v1' }, { key: 'token', value: '' }, { key: 'nro', value: '26089104' }, { key: 'codigo', value: 'SE510073ED' },
    { key: 'clave', value: 'r2' }, { key: 'id', value: '1' }, { key: 'fecha', value: '2026-12-31' }, { key: 'identificador', value: 'DEMO001' }],
  item: tags.map((t) => ({ name: t, item: rutas.filter((r) => r.tag === t).map(item) })),
};
fs.writeFileSync(path.join(__dirname, '..', 'docs', 'postman_collection.json'), JSON.stringify(col, null, 2));
console.log(`Colección generada: ${rutas.length} peticiones`);
