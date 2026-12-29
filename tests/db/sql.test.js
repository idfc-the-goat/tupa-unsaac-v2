'use strict';
const { resetDb } = require('../helpers/db');
const { diasHabilesEntre, limaToIso } = require('../../src/utils/dates');

let db;
beforeAll(async () => { await resetDb(); db = require('../../src/db/pool'); });
afterAll(async () => { await db.cerrar(); });

const req = (...claves) => JSON.stringify(claves.map((c) => ({ clave: c, estado: 'VALIDADO', detalle: 'ok' })));
const registrar = (usuario, proc, asunto, recibo, claves = ['r1', 'r2', 'r3']) =>
  db.call('sp_registrar_expediente', [usuario, proc, asunto, 'Ciudad Universitaria - Cusco', 1, recibo, req(...claves), null]);

describe('Funciones almacenadas', () => {
  test('fn_dias_habiles coincide con la implementación JS en muchas parejas de fechas', async () => {
    const feriados = new Set((await db.query('SELECT fecha FROM feriados')).map((f) => f.fecha.toISOString().slice(0, 10)));
    let semilla = 12345; const rnd = () => (semilla = (semilla * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let i = 0; i < 40; i++) {
      const a = new Date(Date.UTC(2026, 0, 1) + Math.floor(rnd() * 330) * 86400000 + Math.floor(rnd() * 86400000));
      const b = new Date(a.getTime() + Math.floor(rnd() * 120) * 86400000);
      const f = (d) => d.toISOString().slice(0, 19).replace('T', ' ');
      const { n } = await db.one('SELECT fn_dias_habiles(?, ?) AS n', [f(a), f(b)]);
      expect(n).toBe(diasHabilesEntre(a.toISOString(), b.toISOString(), feriados));
    }
  });
  test('fn_dias_habiles: caso base, feriados y intervalo invertido', async () => {
    const r = await db.one(`SELECT fn_dias_habiles('2026-10-26 14:00:00','2026-10-30 14:00:00') a, fn_dias_habiles('2026-10-30 14:00:00','2026-11-02 14:00:00') b,
      fn_dias_habiles('2026-12-07 14:00:00','2026-12-11 14:00:00') c, fn_dias_habiles('2026-11-05 14:00:00','2026-11-01 14:00:00') d`);
    expect(r).toEqual({ a: 4, b: 1, c: 2, d: 0 }); // 8 y 9 de diciembre son feriados
  });
  test('fn_calcular_tasa: gratis, fija y variable', async () => {
    const r = await db.one(`SELECT fn_calcular_tasa('PA5100E965', 1) g, fn_calcular_tasa('SE510073ED', 1) f, fn_calcular_tasa('PA5100AFC2', 2) v, fn_calcular_tasa('NOEXISTE', 1) n`);
    expect(r).toEqual({ g: 0, f: 15, v: 50, n: 0 });
  });
  test.each([['EMITIDO', 9, 3, 'ATENDIDO'], ['OBSERVADO', 99, 3, 'PAUSADO'], ['EN EVALUACIÓN', 1, 3, 'EN_PLAZO'], ['EN EVALUACIÓN', 2, 3, 'POR_VENCER'],
    ['EN EVALUACIÓN', 3, 3, 'POR_VENCER'], ['EN EVALUACIÓN', 4, 3, 'VENCIDO']])('fn_semaforo(%s, %i/%i) = %s', async (e, d, p, esperado) => {
    expect((await db.one('SELECT fn_semaforo(?, ?, ?) AS s', [e, d, p])).s).toBe(esperado);
  });
  test('fn_periodo_de usa la hora de Lima', async () => {
    const r = await db.one(`SELECT fn_periodo_de('2026-02-20 14:30:00') a, fn_periodo_de('2026-10-25 15:15:00') b, fn_periodo_de('2030-01-01 00:00:00') c`);
    expect(r).toEqual({ a: 1, b: 2, c: null });
  });
});

describe('Vistas', () => {
  test('v_seguimiento calcula días y semáforo; v_bandeja_priorizada ordena por urgencia', async () => {
    const filas = await db.query('SELECT nro_exp, semaforo, prioridad FROM v_bandeja_priorizada ORDER BY prioridad, nro_exp');
    expect(filas[0].semaforo).toBe('VENCIDO');
    expect(filas.at(-1)).toMatchObject({ nro_exp: '26015875', semaforo: 'PAUSADO' });
  });
  test('v_catalogo_tupa', async () => {
    const c = await db.query('SELECT * FROM v_catalogo_tupa ORDER BY codigo');
    expect(c).toHaveLength(9);
    expect(c.find((x) => x.codigo === 'SE510073ED')).toMatchObject({ total_requisitos: 3, presenta_dependencia: 'UTD - Unidad de Trámite Documentario' });
  });
});

describe('Procedimientos almacenados: errores de negocio (SQLSTATE 45000)', () => {
  const falla = (p, errno, msg) => expect(p).rejects.toMatchObject({ errno, sqlMessage: expect.stringMatching(msg) });
  test('registrar: procedimiento inexistente (45001), actor no solicitante (45004), usuario inexistente (45001)', async () => {
    await falla(registrar(1, 'NOEXISTE00', 'ASUNTO DE PRUEBA', null), 45001, /no existe o no está vigente/);
    await falla(registrar(8, 'SE510073ED', 'ASUNTO DE PRUEBA', 'REC-2026-88420'), 45004, /Solo un solicitante/);
    await falla(registrar(9999, 'SE510073ED', 'ASUNTO DE PRUEBA', 'REC-2026-88420'), 45001, /inexistente/);
  });
  test('registrar: recibo faltante, requisito faltante y cantidad inválida (45002)', async () => {
    await falla(registrar(1, 'SE510073ED', 'ASUNTO DE PRUEBA', ''), 45002, /recibo de Caja/);
    await falla(registrar(1, 'SE510073ED', 'ASUNTO DE PRUEBA', 'REC-2026-88420', ['r1']), 45002, /Falta el requisito r2/);
    await falla(db.call('sp_registrar_expediente', [1, 'SE510073ED', 'ASUNTO DE PRUEBA', 'Ciudad Universitaria - Cusco', 0, 'REC-2026-88420', req('r1', 'r2', 'r3'), null]), 45002, /al menos 1/);
    await falla(db.call('sp_registrar_expediente', [1, 'SE510073ED', 'ASUNTO DE PRUEBA', 'Ciudad Universitaria - Cusco', 2, 'REC-2026-88420', req('r1', 'r2', 'r3'), null]), 45002, /no admite cantidades/);
  });
  test('acciones: expediente inexistente (45001), operador ajeno (45004), actor inválido', async () => {
    await falla(db.call('sp_observar_expediente', ['00000000', 8, 'Observación de prueba larga', null, null]), 45001, /No existe el expediente/);
    await falla(db.call('sp_observar_expediente', ['26042239', 4, 'Observación de prueba larga', null, null]), 45004, /no está en tu bandeja/);
    await falla(db.call('sp_observar_expediente', ['26042239', 1, 'Observación de prueba larga', null, null]), 45004, /No tienes permiso/);
    await falla(db.call('sp_emitir_expediente', ['26015875', 8, null, 1, null]), 45002, /observados pendientes/);
    await falla(db.call('sp_validar_requisito', ['26042239', 8, 'r9', null]), 45001, /no tiene el requisito r9/);
    await falla(db.call('sp_subsanar_requisito', ['26015875', 2, 'r2', 'x', 'x', 'x', 1, null]), 45004, /Solo el titular/);
    await falla(db.call('sp_registrar_recurso', ['26015875', 2, 'Recurso de Apelación', 'x'.repeat(30), null]), 45004, /Solo el titular/);
  });
});

describe('Recibos: verificación y consumo atómico', () => {
  test('sp_verificar_recibo informa el motivo', async () => {
    await db.query(`INSERT INTO recibos_pago (numero, monto, fecha) VALUES ('REC-ANULADO', 50, '2026-10-01'), ('REC-5', 5, '2026-10-01')`);
    await db.query(`UPDATE recibos_pago SET estado = 'ANULADO' WHERE numero = 'REC-ANULADO'`);
    const v = async (n, m) => (await db.call('sp_verificar_recibo', [n, m]))[0];
    expect(await v('rec-2026-88420', 15)).toMatchObject({ ok: 1, motivo: null }); // insensible a mayúsculas
    expect((await v('REC-ANULADO', 15)).motivo).toMatch(/anulado/);
    expect((await v('REC-5', 15)).motivo).toMatch(/S\/ 5.00.*S\/ 15.00/);
    expect((await v('NO-EXISTE', 15)).motivo).toMatch(/no existe/);
  });
  test('dos usos simultáneos del MISMO recibo: solo uno gana (bloqueo de fila)', async () => {
    const r = await Promise.allSettled([registrar(1, 'SE510073ED', 'USO SIMULTANEO DEL RECIBO A', 'REC-2026-88431'), registrar(2, 'SE510073ED', 'USO SIMULTANEO DEL RECIBO B', 'REC-2026-88431')]);
    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    expect(r.find((x) => x.status === 'rejected').reason.sqlMessage).toMatch(/ya fue utilizado/);
  });
  test('un recibo usado no puede reactivarse (trigger)', async () => {
    await expect(db.query(`UPDATE recibos_pago SET estado = 'ACTIVO' WHERE numero = 'REC-2026-88431'`)).rejects.toMatchObject({ errno: 45002 });
  });
});

describe('Numeración de expedientes bajo concurrencia', () => {
  test('8 registros simultáneos reciben números distintos y consecutivos', async () => {
    const antes = (await db.one(`SELECT valor FROM secuencias WHERE nombre = 'exp-26'`)).valor;
    const rs = await Promise.all(Array.from({ length: 8 }, (_, i) => registrar(1, 'SE510073ED', `REGISTRO CONCURRENTE ${i}`, `REC-2026-884${32 + i}`)));
    const nros = rs.map((x) => Number(x[0].nro_exp.slice(2))).sort((a, b) => a - b);
    expect(new Set(nros).size).toBe(8);
    expect(nros[0]).toBeGreaterThan(antes);
    expect(nros.at(-1) - nros[0]).toBe(7);
  });
});

describe('Triggers y job', () => {
  test('trg_expedientes_estado registra cada cambio de estado', async () => {
    const [{ nro_exp: nro }] = await registrar(2, 'SE510073ED', 'TRIGGER DE ESTADOS', 'REC-2026-88440');
    await db.call('sp_observar_expediente', [nro, 5, 'Observación de prueba larga', 'r3', null]);
    await db.call('sp_validar_requisito', [nro, 8, 'r3', null]).catch(() => {});
    const log = await db.query(`SELECT estado_anterior a, estado_nuevo n FROM estado_log l JOIN expedientes e ON e.id = l.expediente_id WHERE e.nro_exp = ? ORDER BY l.id`, [nro]);
    expect(log).toEqual([{ a: 'EN EVALUACIÓN', n: 'OBSERVADO' }]);
  });
  test('la auditoría es inmutable y su cadena íntegra tras todas las operaciones', async () => {
    await expect(db.query('DELETE FROM auditoria')).rejects.toMatchObject({ errno: 45005 });
    const [v] = await db.call('sp_auditoria_verificar');
    expect(v.integra).toBe(1);
    expect(v.registros).toBeGreaterThan(10);
  });
  test('sp_revisar_plazos alerta una sola vez por umbral y deja correos pendientes', async () => {
    const [a] = await db.call('sp_revisar_plazos');
    expect(a.alertasVencido + a.alertasPorVencer).toBeGreaterThan(0);
    const [b] = await db.call('sp_revisar_plazos');
    expect(b.alertasVencido + b.alertasPorVencer).toBe(0);
    expect((await db.one(`SELECT COUNT(*) n FROM correos_salida WHERE estado = 'PENDIENTE'`)).n).toBeGreaterThan(0);
  });
});

describe('Reportes', () => {
  test('sp_reporte_resumen respeta el alcance por dependencia', async () => {
    const [todo] = await db.call('sp_reporte_resumen', [null, null, null]);
    const [uno] = await db.call('sp_reporte_resumen', [null, null, 7]);
    expect(todo.total).toBeGreaterThan(uno.total);
    expect(uno.total).toBe(1); // Centro de Cómputo: el expediente 26015875
    const [vacio] = await db.call('sp_reporte_resumen', ['2031-01-01', null, null]);
    expect(vacio).toMatchObject({ total: 0, emitidos: 0, pctResueltosEnPlazo: null });
  });
  test('sp_reporte_por_dependencia agrupa por oficina', async () => {
    const filas = await db.call('sp_reporte_por_dependencia', [null, null, null]);
    expect(filas.map((f) => f.grupo)).toEqual(expect.arrayContaining(['Decanato de la Facultad (FIEEIM)']));
    expect(filas.reduce((s, f) => s + f.total, 0)).toBeGreaterThan(5);
  });
});

describe('Utilidades de la capa de datos', () => {
  test('tx hace rollback ante error y commit si todo sale bien', async () => {
    await expect(db.tx(async (c) => { await c.query(`INSERT INTO sedes (nombre) VALUES ('Sede temporal')`); throw new Error('boom'); })).rejects.toThrow('boom');
    expect(await db.one(`SELECT 1 FROM sedes WHERE nombre = 'Sede temporal'`)).toBeNull();
    await db.tx((c) => c.query(`INSERT INTO sedes (nombre) VALUES ('Sede confirmada')`));
    expect(await db.one(`SELECT 1 x FROM sedes WHERE nombre = 'Sede confirmada'`)).toEqual({ x: 1 });
  });
  test('call devuelve [] si el procedimiento no hace SELECT', async () => {
    expect(await db.call('sp_historial', [1, 'Oficina de prueba', 'detalle'])).toEqual([]);
  });
  test('limaToIso se corresponde con la zona horaria de la BD', async () => {
    const { d } = await db.one(`SELECT fn_dia_lima(?) AS d`, ['2026-05-05 22:13:00']);
    expect(d.toISOString().slice(0, 10)).toBe('2026-05-05');
    expect(limaToIso('2026-05-05 17:13')).toBe('2026-05-05T22:13:00.000Z');
  });
});
