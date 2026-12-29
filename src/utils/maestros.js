'use strict';
const { bad } = require('./errors');
/**
 * RNF-02: reglas de calidad de datos maestros. Impide volver a registrar basura como
 * 'CARRERA FANTASMA2', 'd1' o dependencias con nombres de personas ('JSG - Asistente 2 - URZULA').
 * La jerarquía institucional se modela con facultad_id/padre_id, no con guiones en el nombre.
 */
function validarNombreMaestro(nombre, campo = 'nombre') {
  const n = String(nombre || '').trim();
  if (n.length < 5) throw bad(`${campo}: debe tener al menos 5 caracteres`);
  if (/fantasma|prueba|\btest\b|lorem|asdf|xxx/i.test(n)) throw bad(`${campo}: parece un registro de prueba ("${n}")`);
  if (/^[a-z]\d+$/i.test(n) || /^\d+$/.test(n)) throw bad(`${campo}: valor residual no permitido ("${n}")`);
  if (/\s-\s/.test(n)) {
    throw bad(`${campo}: no uses guiones para mezclar oficina y persona/cargo ("${n}"); modela la jerarquía con facultad/dependencia padre`);
  }
  return n.replace(/\s+/g, ' ');
}
module.exports = { validarNombreMaestro };
