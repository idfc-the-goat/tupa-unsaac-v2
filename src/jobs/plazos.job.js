'use strict';
const { call } = require('../db/pool');
const mail = require('../services/mail');

/** RF-07 / RF-08: sp_revisar_plazos emite UNA alerta por umbral (por vencer / vencido) al solicitante y a la oficina. */
async function revisarPlazos() {
  const [r] = await call('sp_revisar_plazos');
  if (r.alertasPorVencer + r.alertasVencido) mail.despachar();
  return { revisados: r.revisados, alertasPorVencer: r.alertasPorVencer, alertasVencido: r.alertasVencido };
}
let timer = null;
function iniciar(minutos) {
  if (!minutos || minutos <= 0) return;
  const correr = () => revisarPlazos().then((r) => { if (r.alertasPorVencer + r.alertasVencido) console.log('[plazos]', r); }).catch((e) => console.error('[plazos]', e.message));
  setTimeout(correr, 3000).unref();
  timer = setInterval(correr, minutos * 60_000); timer.unref();
}
const detener = () => timer && clearInterval(timer);
module.exports = { revisarPlazos, iniciar, detener };
