'use strict';
// Perú no usa horario de verano: America/Lima = UTC-5 todo el año.
const TZ = 'America/Lima';
const nowIso = () => new Date().toISOString();

const parts = (iso) => {
  const f = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(new Date(iso));
  const o = Object.fromEntries(f.map((p) => [p.type, p.value]));
  if (o.hour === '24') o.hour = '00';
  return o;
};
/** 'YYYY-MM-DD' en hora de Lima */
const dayKey = (iso) => { const p = parts(iso); return `${p.year}-${p.month}-${p.day}`; };
/** '05/05/2026 17:13' (formato del historial) */
const fmtHist = (iso) => { const p = parts(iso); return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`; };
/** '2026-05-05 17:13' (formato de la tabla de seguimiento) */
const fmtTabla = (iso) => { const p = parts(iso); return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`; };
/** Convierte 'YYYY-MM-DD HH:mm' o 'DD/MM/YYYY HH:mm' (hora Lima) a ISO UTC. */
const limaToIso = (s) => {
  let m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(s);
  if (!m) { const d = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})/.exec(s); if (!d) return null; m = [null, d[3], d[2], d[1], d[4], d[5]]; }
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] + 5, +m[5])).toISOString();
};

const isWeekend = (key) => { const d = new Date(`${key}T12:00:00Z`).getUTCDay(); return d === 0 || d === 6; };
const addDays = (key, n) => new Date(new Date(`${key}T12:00:00Z`).getTime() + n * 86400000).toISOString().slice(0, 10);

/** Días hábiles transcurridos en el intervalo (desde, hasta] — excluye sábados, domingos y feriados. */
function diasHabilesEntre(desdeIso, hastaIso, feriados = new Set()) {
  let d = dayKey(desdeIso);
  const fin = dayKey(hastaIso);
  let n = 0;
  while (d < fin) {
    d = addDays(d, 1);
    if (!isWeekend(d) && !feriados.has(d)) n++;
  }
  return n;
}
module.exports = { TZ, nowIso, dayKey, fmtHist, fmtTabla, limaToIso, diasHabilesEntre, addDays };
