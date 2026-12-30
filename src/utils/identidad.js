'use strict';
const { z } = require('zod');
const { bad } = require('./errors');

const dni = z.string().regex(/^[0-9]{8}$/, 'El DNI debe tener exactamente 8 dígitos.');
function validarCodigo(tipo, codigo) {
  if (tipo === 'ESTUDIANTE' && !/^[0-9]{6}$/.test(codigo))
    throw bad('El código de estudiante debe tener exactamente 6 dígitos.');
  if (tipo === 'DOCENTE' && !/^[0-9]{5}$/.test(codigo))
    throw bad('El código de docente debe tener exactamente 5 dígitos.');
}
module.exports = { dni, validarCodigo };
