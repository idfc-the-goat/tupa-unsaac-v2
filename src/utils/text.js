'use strict';
/** Minúsculas y sin tildes: "Constancia de Décimo Superior" -> "constancia de decimo superior". */
const normalize = (s) =>
  String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const tokens = (s) => normalize(s).split(/[^a-z0-9ñ]+/).filter(Boolean);
const money = (n) => `S/ ${Number(n).toFixed(2)}`;
module.exports = { normalize, tokens, money };
