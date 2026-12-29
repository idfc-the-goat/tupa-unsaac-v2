'use strict';
/**
 * Adaptador de verificación académica interna (requisitos tipo "internal": matrícula vigente,
 * ficha de seguimiento, informe del Centro de Cómputo...). Sustituible por el SIGA/Centro de Cómputo.
 */
const { normalize } = require('../utils/text');

function verificarRequisitoInterno(requisito, usuario) {
  const n = normalize(requisito.nombre);
  const academico = ['ESTUDIANTE', 'EGRESADO'].includes(usuario.tipo_usuario);
  if (n.includes('matricula vigente')) {
    return usuario.matricula_vigente
      ? { ok: true, detalle: 'Matrícula vigente verificada en el semestre actual' }
      : { ok: false, motivo: 'No se encontró matrícula vigente en el semestre actual.' };
  }
  if (n.includes('medio de entrega')) return { ok: true, detalle: 'Entrega por correo electrónico (S/ 0.00)' };
  if (n.includes('ficha de seguimiento') || n.includes('centro de computo') || n.includes('sistemas de informacion')) {
    return academico
      ? { ok: true, detalle: 'Verificado con la base de datos académica (Centro de Cómputo)' }
      : { ok: false, motivo: 'Este requisito solo aplica a estudiantes o egresados con registro académico.' };
  }
  return { ok: true, detalle: 'Verificado internamente' };
}
module.exports = { verificarRequisitoInterno };
