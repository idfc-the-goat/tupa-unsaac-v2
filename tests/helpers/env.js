'use strict';
// Entorno de pruebas: base MySQL dedicada (se BORRA y recrea en cada archivo de prueba).
const os = require('node:os');
const path = require('node:path');
process.env.NODE_ENV = 'test';
process.env.DB_NAME = process.env.TEST_DB_NAME || 'pladdes_test';
process.env.DB_HOST = process.env.TEST_DB_HOST || process.env.DB_HOST || '127.0.0.1';
process.env.DB_USER = process.env.TEST_DB_USER || process.env.DB_USER || 'pladdes';
process.env.DB_PASSWORD = process.env.TEST_DB_PASSWORD || process.env.DB_PASSWORD || 'pladdes';
process.env.JWT_SECRET = 'secreto-de-pruebas';
process.env.PLAZOS_JOB_MINUTES = '0';
process.env.ALLOW_DEMO_LOGIN = 'true';
process.env.UPLOAD_DIR = path.join(os.tmpdir(), `pladdes-uploads-${process.pid}`);
