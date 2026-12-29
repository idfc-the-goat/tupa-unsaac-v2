'use strict';
const { normalize, tokens, money } = require('../../src/utils/text');
const { validarNombreMaestro } = require('../../src/utils/maestros');
const { diasHabilesEntre, limaToIso, fmtHist, fmtTabla, dayKey, addDays } = require('../../src/utils/dates');
const archivos = require('../../src/services/archivos');
const { verificarRequisitoInterno } = require('../../src/services/academico');
const { dividir } = require('../../scripts/migrate');
const { construir } = require('../../src/docs/openapi');
const { pdf, jpeg } = require('../helpers/archivos');

describe('texto', () => {
  test('normaliza tildes y mayúsculas', () => expect(normalize('Constancia de DÉCIMO Superior')).toBe('constancia de decimo superior'));
  test('tokeniza por palabras', () => expect(tokens('Tercio, Quinto  y Décimo')).toEqual(['tercio', 'quinto', 'y', 'decimo']));
  test('formatea soles', () => expect(money(15)).toBe('S/ 15.00'));
});

describe('RNF-02 · calidad de datos maestros', () => {
  test.each(['CARRERA FANTASMA2', 'd1', 'Cotizaciones - Doris', 'JSG - Asistente 2 - URZULA', 'abc', '12345'])('rechaza "%s"', (n) => {
    expect(() => validarNombreMaestro(n)).toThrow();
  });
  test('acepta nombres institucionales y normaliza espacios', () => expect(validarNombreMaestro('Oficina  de   Cotizaciones')).toBe('Oficina de Cotizaciones'));
});

describe('fechas y días hábiles (hora de Lima)', () => {
  test('lun→vie = 4, vie→lun = 1', () => {
    expect(diasHabilesEntre(limaToIso('2026-10-26 09:00'), limaToIso('2026-10-30 09:00'))).toBe(4);
    expect(diasHabilesEntre(limaToIso('2026-10-30 09:00'), limaToIso('2026-11-02 09:00'))).toBe(1);
  });
  test('descuenta feriados', () => expect(diasHabilesEntre(limaToIso('2026-10-26 09:00'), limaToIso('2026-11-02 09:00'), new Set(['2026-10-28']))).toBe(4));
  test('formatos', () => {
    const iso = limaToIso('05/05/2026 17:13');
    expect(iso).toBe('2026-05-05T22:13:00.000Z');
    expect(fmtHist(iso)).toBe('05/05/2026 17:13');
    expect(fmtTabla(iso)).toBe('2026-05-05 17:13');
    expect(dayKey(iso)).toBe('2026-05-05');
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
  });
  test('formato inválido', () => expect(limaToIso('hola')).toBeNull());
});

describe('RF-03 · validación de archivos', () => {
  const f = (buf, name = 'a.pdf') => ({ buffer: buf, size: buf.length, originalname: name });
  const req = (tipo) => ({ clave: 'r2', nombre: '2. Documento', tipo });
  test('PDF válido', () => expect(archivos.validar(f(pdf()), req('file')).mime).toBe('application/pdf'));
  test('rechaza firma falsa aunque diga .pdf', () => expect(() => archivos.validar(f(Buffer.from('no soy pdf')), req('file'))).toThrow(/formato no permitido/));
  test('exige archivo', () => expect(() => archivos.validar(undefined, req('file'))).toThrow(/Falta adjuntar/));
  test('foto: 240x288, 300 dpi, <50 KB', () => {
    expect(archivos.validar(f(jpeg(240, 288), 'f.jpg'), req('photo')).mime).toBe('image/jpeg');
    expect(() => archivos.validar(f(jpeg(100, 100)), req('photo'))).toThrow(/240x288/);
    expect(() => archivos.validar(f(jpeg(240, 288, 72)), req('photo'))).toThrow(/300 dpi/);
    expect(() => archivos.validar(f(jpeg(240, 288, 300, 60 * 1024)), req('photo'))).toThrow(/50 KB/);
    expect(() => archivos.validar(f(pdf()), req('photo'))).toThrow(/jpg/);
  });
  test('detecta png', () => expect(archivos.detectar(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]))).toEqual({ mime: 'image/png', ext: 'png' }));
});

describe('verificación académica (adaptador)', () => {
  const est = { tipo_usuario: 'ESTUDIANTE', matricula_vigente: 1 };
  test('matrícula vigente', () => {
    expect(verificarRequisitoInterno({ nombre: 'Matrícula vigente' }, est).ok).toBe(true);
    expect(verificarRequisitoInterno({ nombre: 'Matrícula vigente' }, { ...est, matricula_vigente: 0 }).ok).toBe(false);
  });
  test('requisitos que solo aplican a estudiantes/egresados', () => {
    expect(verificarRequisitoInterno({ nombre: 'Ficha de seguimiento' }, { tipo_usuario: 'EXTERNO' }).ok).toBe(false);
    expect(verificarRequisitoInterno({ nombre: 'Medio de entrega' }, { tipo_usuario: 'EXTERNO' }).ok).toBe(true);
    expect(verificarRequisitoInterno({ nombre: 'Otro requisito' }, est).ok).toBe(true);
  });
});

describe('ejecutor de migraciones', () => {
  test('respeta DELIMITER y comentarios', () => {
    const sql = `-- comentario;\nCREATE TABLE a (x INT);\nDELIMITER $$\nCREATE PROCEDURE p()\nBEGIN\n  SELECT 1;\n  SELECT 2;\nEND$$\nDELIMITER ;\nSELECT 3;`;
    const s = dividir(sql);
    expect(s).toHaveLength(3);
    expect(s[1]).toMatch(/SELECT 1;\n\s+SELECT 2;\nEND$/);
  });
});

describe('OpenAPI', () => {
  const spec = construir();
  test('documenta los recursos principales', () => {
    ['/expedientes', '/procedimientos', '/bandeja', '/reportes/resumen', '/auditoria/verificar'].forEach((p) => expect(spec.paths[p]).toBeDefined());
    expect(spec.paths['/expedientes'].post.requestBody.content['multipart/form-data']).toBeDefined();
    expect(spec.paths['/usuarios'].get.security).toEqual([{ bearerAuth: [] }]);
    expect(spec.paths['/procedimientos'].get.security).toBeUndefined();
  });
});
