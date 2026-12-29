'use strict';
/** PDF mínimo válido (firma %PDF). */
const pdf = (n = 'x') => Buffer.from(`%PDF-1.4\n% ${n}\n%%EOF`);
/** JPEG sintético con cabecera JFIF (densidad dpi) y SOF0 (ancho x alto): suficiente para validar dimensiones/dpi/peso. */
function jpeg(w, h, dpi = 300, pad = 2000) {
  const app0 = Buffer.from([0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x01, dpi >> 8, dpi & 255, dpi >> 8, dpi & 255, 0, 0]);
  const sof = Buffer.from([0xff, 0xc0, 0x00, 0x11, 0x08, h >> 8, h & 255, w >> 8, w & 255, 0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01]);
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app0, sof, Buffer.alloc(pad), Buffer.from([0xff, 0xd9])]);
}
module.exports = { pdf, jpeg };
