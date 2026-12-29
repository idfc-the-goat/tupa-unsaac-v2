'use strict';
// Copia Chart.js desde node_modules a public/vendor (se sirve desde el propio dominio: CSP estricta, sin CDN).
const fs = require('node:fs');
const path = require('node:path');
const out = path.join(__dirname, '..', 'public', 'vendor');
fs.mkdirSync(out, { recursive: true });
fs.copyFileSync(path.join(__dirname, '..', 'node_modules', 'chart.js', 'dist', 'chart.umd.js'), path.join(out, 'chart.umd.js'));
console.log('vendor: chart.umd.js copiado');
