'use strict';
const { migrar } = require('../../scripts/migrate');
/** Recrea la base de pruebas desde cero (esquema + funciones + procedimientos + catálogos + datos demo). */
const resetDb = () => migrar({ reset: true, silent: true });
module.exports = { resetDb };
