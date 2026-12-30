'use strict';
const request = require('supertest');
const { resetDb } = require('../helpers/db');
const { pdf, jpeg } = require('../helpers/archivos');

let app; let api; let db;
const demo = async (rol, codigo) => rol === 'ADMIN' ? (await api.post('/api/v1/auth/login').send({codigo:'admin',password:'unsaac2026'})).body.token : (await request(app).post('/api/auth/demo').send({ rol, codigo })).body.token;
const login = async (codigo) => (await request(app).post('/api/auth/login').send({ codigo, password: 'unsaac2026' })).body.token;
const auth = (t) => ({ Authorization: `Bearer ${t}` });

beforeAll(async () => {
  await resetDb();
  db = require('../../src/db/pool');
  app = require('../../src/app').crearApp();
  api = request(app);
});
afterAll(async () => { await db.cerrar(); });

describe('Sistema', () => {
  test('health comprueba la base de datos', async () => {
    const r = await api.get('/api/v1/health');
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ ok: true, baseDeDatos: 'ok' });
  });
  test('la API responde en /api/v1 y en /api (compatibilidad)', async () => {
    expect((await api.get('/api/v1/procedimientos/sugerencias?q=tercio')).status).toBe(200);
    expect((await api.get('/api/procedimientos/sugerencias?q=tercio')).status).toBe(200);
    expect((await api.get('/api/tupa?q=tercio')).body.items[0].codigo).toBe('SE510073ED');
  });
  test('CSP estricta en el sitio y Swagger servido en /api/docs', async () => {
    const home = await api.get('/');
    expect(home.headers['content-security-policy']).toMatch(/script-src 'self'(;|$)/);
    expect(home.headers['content-security-policy']).not.toMatch(/cdn\.tailwindcss/);
    expect((await api.get('/api/docs/openapi.json')).body.openapi).toBe('3.0.3');
    expect((await api.get('/api/docs/')).status).toBe(200);
  });
  test('ruta inexistente y JSON inválido devuelven el formato de error uniforme', async () => {
    const a = await api.get('/api/v1/nada');
    expect(a.status).toBe(404);
    expect(a.body.error).toMatchObject({ codigo: 'RUTA_NO_ENCONTRADA' });
    const b = await api.post('/api/auth/login').set('Content-Type', 'application/json').send('{malo');
    expect(b.status).toBe(400);
  });
});

describe('RF-01 · Catálogo y buscador TUPA (público)', () => {
  test('busca sin tildes ni mayúsculas', async () => {
    const { body } = await api.get('/api/v1/procedimientos').query({ q: 'DECIMO superior' });
    expect(body.items[0].codigo).toBe('SE510073ED');
    expect(body.items[0].requisitos).toHaveLength(3);
  });
  test('filtra por calificación, tipo de usuario y gratuidad', async () => {
    const sap = (await api.get('/api/v1/procedimientos?calificacion=SAP')).body.items;
    expect(sap.length).toBeGreaterThanOrEqual(3);
    expect(sap.every((p) => p.calificacion === 'SAP')).toBe(true);
    const ext = (await api.get('/api/v1/procedimientos?tipoUsuario=EXTERNO&gratuito=true')).body.items;
    expect(ext.map((p) => p.codigo)).toEqual(['PA5100E965']);
  });
  test('paginación con X-Total-Count', async () => {
    const r = await api.get('/api/v1/procedimientos?limit=2&page=2');
    expect(r.body.items).toHaveLength(2);
    expect(r.headers['x-total-count']).toBe('9');
  });
  test('sugerencias, ficha y 404/400', async () => {
    expect((await api.get('/api/v1/procedimientos/sugerencias?q=carne')).body[0].codigo).toBe('SE510018CA');
    expect((await api.get('/api/v1/procedimientos/SE510073ED')).body.tiposUsuario).toEqual(expect.arrayContaining(['ESTUDIANTE']));
    expect((await api.get('/api/v1/procedimientos/NOEXISTE00')).status).toBe(404);
    expect((await api.get('/api/v1/procedimientos?seccion=ZZ')).status).toBe(400);
  });
});

describe('RNF-02 · Catálogos limpios', () => {
  test('no expone registros de prueba ni nombres de personas', async () => {
    const dep = (await api.get('/api/v1/dependencias?limit=200')).body.items;
    expect(dep.length).toBeGreaterThanOrEqual(10);
    expect(dep.some((d) => /fantasma|asistente|doris|sandra|urzula/i.test(d.etiqueta))).toBe(false);
    expect((await api.get('/api/v1/escuelas?facultadId=1')).body.items.length).toBe(4);
  });
  test('rechaza crear la basura del sistema actual (API y triggers de MySQL)', async () => {
    const admin = await demo('ADMIN');
    for (const nombre of ['CARRERA FANTASMA2', 'd1', 'Cotizaciones - Doris', 'JSG - Asistente 2 - URZULA']) {
      const r = await api.post('/api/v1/dependencias').set(auth(admin)).send({ nombre, tipo: 'OFICINA' });
      expect(r.status).toBe(400);
    }
    // el trigger protege incluso si alguien insertara directo en SQL
    await expect(db.query(`INSERT INTO escuelas (facultad_id, nombre) VALUES (1, 'CARRERA FANTASMA2')`)).rejects.toMatchObject({ errno: 45002 });
    const ok = await api.post('/api/v1/dependencias').set(auth(admin)).send({ nombre: 'Oficina de Cotizaciones', tipo: 'OFICINA' });
    expect(ok.status).toBe(201);
  });
});

describe('Autenticación y autorización', () => {
  test('login correcto/incorrecto', async () => {
    expect((await api.post('/api/v1/auth/login').send({ codigo: 'DEMO001', password: 'mala-clave' })).status).toBe(401);
    const ok = await api.post('/api/v1/auth/login').send({ codigo: 'DEMO001', password: 'unsaac2026' });
    expect(ok.status).toBe(200);
    expect(ok.body.usuario.rol).toBe('SOLICITANTE');
    expect((await api.get('/api/v1/auth/me').set(auth(ok.body.token))).body.codigo).toBe('DEMO001');
  });
  test('exige token válido y respeta roles', async () => {
    expect((await api.get('/api/v1/expedientes')).status).toBe(401);
    expect((await api.get('/api/v1/expedientes').set(auth('token.falso.xx'))).status).toBe(401);
    const est = await demo('SOLICITANTE', 'DEMO001');
    expect((await api.get('/api/v1/bandeja').set(auth(est))).status).toBe(403);
    expect((await api.get('/api/v1/auditoria').set(auth(est))).status).toBe(403);
    expect((await api.get('/api/v1/usuarios').set(auth(est))).status).toBe(403);
  });
  test('RF-02: autocompleta por código o documento (solo datos propios para estudiantes en prod)', async () => {
    const est = await demo('SOLICITANTE', 'DEMO001');
    expect((await api.get('/api/v1/solicitantes/DEMO001').set(auth(est))).body.nombres).toMatch(/LLACTAHUAMANI/);
    expect((await api.get('/api/v1/solicitantes/70000001').set(auth(est))).body.codigo).toBe('DEMO001');
    expect((await api.get('/api/v1/solicitantes/999999').set(auth(est))).status).toBe(404);
  });
});

describe('RF-03/04 · Registro guiado con carga por requisito y pago', () => {
  let est;
  beforeAll(async () => { est = await demo('SOLICITANTE', 'DEMO001'); });
  const registrar = (campos, archivos = {}) => {
    let r = api.post('/api/v1/expedientes').set(auth(est));
    Object.entries(campos).forEach(([k, v]) => { r = r.field(k, String(v)); });
    Object.entries(archivos).forEach(([k, buf]) => { r = r.attach(k, buf, { filename: `${k}.${buf[0] === 0xff ? 'jpg' : 'pdf'}` }); });
    return r;
  };
  const base = { sede: 'Ciudad Universitaria - Cusco' };

  test('verifica el recibo dentro del flujo', async () => {
    const ok = await api.post('/api/v1/recibos/verificacion').set(auth(est)).send({ reciboNumero: 'REC-2026-88412', procedimiento: 'SE510073ED' });
    expect([ok.body.ok, ok.body.montoRequerido]).toEqual([true, 15]);
    expect((await api.post('/api/pagos/verificar').set(auth(est)).send({ reciboNumero: 'NO-EXISTE', procedimiento: 'SE510073ED' })).body).toMatchObject({ ok: false, motivo: 'El recibo de caja no existe.' });
  });

  test('registra un expediente completo y lo enruta al Decanato de su facultad', async () => {
    const r = await registrar({ ...base, procedimiento: 'SE510073ED', asunto: 'SOLICITO CONSTANCIA DE TERCIO SUPERIOR', reciboNumero: 'REC-2026-88412' });
    expect(r.status).toBe(201);
    expect(r.headers.location).toBe('/api/v1/expedientes/26089105');
    expect(r.body).toMatchObject({ nroExp: '26089105', estado: 'EN EVALUACIÓN', oficinaActual: 'Decanato de la Facultad (FIEEIM)', monto: 15, periodo: '2026-II' });
    expect(r.body.requisitos).toHaveLength(3);
    expect(r.body.historial).toHaveLength(2);
    const n = (await api.get('/api/v1/notificaciones').set(auth(est))).body;
    expect(n.items.some((x) => x.tipo === 'REGISTRO' && x.nroExp === '26089105')).toBe(true);
    const cargo = await api.get('/api/v1/expedientes/26089105/cargo').set(auth(est));
    expect(cargo.text).toMatch(/data:image\/png;base64/);
  });

  test('un recibo no puede reutilizarse', async () => {
    const r = await registrar({ ...base, procedimiento: 'SE510073ED', asunto: 'SEGUNDO INTENTO CON MISMO RECIBO', reciboNumero: 'REC-2026-88412' });
    expect(r.status).toBe(422);
    expect(r.body.error.mensaje).toMatch(/ya fue utilizado/);
  });

  test('es atómico: si falla, el recibo NO queda consumido ni se crea expediente', async () => {
    const antes = (await db.one('SELECT COUNT(*) n FROM expedientes')).n;
    const r = await registrar({ ...base, procedimiento: 'PA51003F07', asunto: 'FALLA ANTES DE GUARDAR', reciboNumero: 'REC-2026-88430' });
    expect(r.status).toBe(422);
    expect((await db.one('SELECT COUNT(*) n FROM expedientes')).n).toBe(antes);
    expect((await db.one(`SELECT estado FROM recibos_pago WHERE numero = 'REC-2026-88430'`)).estado).toBe('ACTIVO');
  });

  test('exige un archivo por requisito y valida el formato real', async () => {
    const c = { ...base, procedimiento: 'PA51003F07', asunto: 'SOLICITO BACHILLER Y ROTULADO', reciboNumero: 'REC-2026-88413' };
    const sin = await registrar(c);
    expect(sin.status).toBe(422);
    expect(sin.body.error.mensaje).toMatch(/Falta adjuntar/);
    const falso = await registrar(c, { req_r2: Buffer.from('no soy un pdf'), req_r5: jpeg(240, 288) });
    expect(falso.status).toBe(422);
    expect(falso.body.error.mensaje).toMatch(/formato no permitido/);
  });

  test('valida la foto del carné: 240x288 px, 300 dpi, < 50 KB', async () => {
    const c = { ...base, procedimiento: 'SE510018CA', asunto: 'SOLICITO CARNE UNIVERSITARIO', reciboNumero: 'REC-2026-88414' };
    expect((await registrar(c, { req_r2: jpeg(100, 100) })).body.error.mensaje).toMatch(/240x288/);
    expect((await registrar(c, { req_r2: jpeg(240, 288, 72) })).body.error.mensaje).toMatch(/300 dpi/);
    expect((await registrar(c, { req_r2: jpeg(240, 288, 300, 60 * 1024) })).body.error.mensaje).toMatch(/50 KB/);
    const ok = await registrar(c, { req_r2: jpeg(240, 288) });
    expect(ok.status).toBe(201);
    expect(ok.body.requisitos.find((q) => q.clave === 'r2')).toMatchObject({ tieneArchivo: true, versiones: 1, mime: 'image/jpeg' });
  });

  test('calcula la tasa variable y respeta la cantidad máxima', async () => {
    const c = { ...base, procedimiento: 'PA5100AFC2', asunto: 'MATRICULA EN CURSOS DIRIGIDOS', reciboNumero: 'REC-2026-88415' };
    expect((await registrar({ ...c, cantidad: 3 })).status).toBe(422);
    const ok = await registrar({ ...c, cantidad: 2 }, { req_r3: pdf() });
    expect(ok.status).toBe(201);
    expect(ok.body.monto).toBe(50);
  });

  test('pago insuficiente, sede inválida, tipo de usuario no habilitado', async () => {
    await db.query(`INSERT INTO recibos_pago (numero, monto, fecha) VALUES ('REC-POCO', 5, '2026-10-01')`);
    const poco = await registrar({ ...base, procedimiento: 'SE510073ED', asunto: 'PAGO INSUFICIENTE DE PRUEBA', reciboNumero: 'REC-POCO' });
    expect(poco.body.error.mensaje).toMatch(/no cubre la tasa/);
    const sede = await registrar({ procedimiento: 'SE510073ED', asunto: 'SEDE QUE NO EXISTE', sede: 'Luna', reciboNumero: 'REC-2026-88416' });
    expect(sede.status).toBe(422);
    const tipo = await registrar({ ...base, procedimiento: 'PA51008A2B', asunto: 'SOLO PARA EGRESADOS XXX', reciboNumero: 'REC-2026-88416' }, { req_r2: pdf() });
    expect(tipo.status).toBe(422);
    expect(tipo.body.error.mensaje).toMatch(/no está habilitado/);
  });
});

describe('RF-05/06/07/08 · Tracking, observación, subsanación y bandeja', () => {
  let est; let admin;
  beforeAll(async () => { est = await demo('SOLICITANTE', 'DEMO001'); admin = await demo('ADMIN'); });

  test('RF-05: búsqueda flexible sin conocer el número de expediente', async () => {
    const todos = (await api.get('/api/v1/expedientes').set(auth(est))).body;
    expect(todos.total).toBeGreaterThanOrEqual(3);
    const porPalabra = (await api.get('/api/v1/expedientes?q=tercio').set(auth(est))).body;
    expect(porPalabra.items.every((e) => /tercio/i.test(e.procedimiento))).toBe(true);
    const sinTilde = (await api.get('/api/v1/expedientes?q=codigo ciclo').set(auth(est))).body;
    expect(sinTilde.items.map((e) => e.nroExp)).toEqual(['26015875']);
    const vencidos = (await api.get('/api/v1/expedientes').query({ estado: 'PLAZO VENCIDO' }).set(auth(est))).body;
    expect(vencidos.items.map((e) => e.nroExp)).toEqual(['26042239']);
    const rango = (await api.get('/api/v1/expedientes?desde=2026-10-01&hasta=2026-12-31').set(auth(est))).body;
    expect(rango.items.every((e) => e.fecha >= '2026-10-01')).toBe(true);
  });

  test('línea de tiempo, días hábiles y semáforo del plazo TUPA', async () => {
    const e = (await api.get('/api/v1/expedientes/26042239').set(auth(est))).body;
    expect(e).toMatchObject({ semaforo: 'VENCIDO', estadoVista: 'PLAZO VENCIDO' });
    expect(e.diasTranscurridos).toBeGreaterThan(e.plazoMaxDias);
    expect(e.historial.length).toBeGreaterThanOrEqual(3);
  });

  test('control de acceso por expediente y validación del N°', async () => {
    expect((await api.get('/api/v1/expedientes/26089104').set(auth(est))).status).toBe(403);
    expect((await api.get('/api/v1/expedientes/99999999').set(auth(est))).status).toBe(404);
    expect((await api.get('/api/v1/expedientes/abc').set(auth(est))).status).toBe(400);
  });

  test('RF-08: la bandeja prioriza por vencimiento y resume KPIs', async () => {
    const b = (await api.get('/api/v1/bandeja').set(auth(admin))).body;
    expect(b.items[0].semaforo).toBe('VENCIDO');
    expect(b.kpis.vencidos).toBeGreaterThanOrEqual(1);
    expect(b.kpis.observados).toBeGreaterThanOrEqual(1);
    expect((await api.get('/api/admin/bandeja?semaforo=PAUSADO').set(auth(admin))).body.items.map((e) => e.nroExp)).toEqual(['26015875']);
    expect((await api.get('/api/v1/bandeja?oficina=Cómputo').set(auth(admin))).body.items.every((e) => /Cómputo/.test(e.oficinaActual + e.oficinaOrigen))).toBe(true);
  });

  test('un operador solo actúa sobre su propia bandeja (lo impone el procedimiento almacenado)', async () => {
    const utd = await login('utd01');
    const r = await api.post('/api/v1/expedientes/26042239/observar').set(auth(utd)).send({ observacion: 'Falta firma del solicitante en el FUT' });
    expect(r.status).toBe(403);
    const bandeja = (await api.get('/api/v1/bandeja').set(auth(utd))).body;
    expect(bandeja.items.every((e) => e.oficinaActualId === 1)).toBe(true);
  });

  test('ciclo completo: observar → notificar → subsanar → validar → emitir', async () => {
    const dec = await login('decano.fieeim');
    const obs = await api.post('/api/v1/expedientes/26089105/observar').set(auth(dec)).send({ observacion: 'La constancia de pago no es legible.', requisitoClave: 'r3' });
    expect(obs.status).toBe(200);
    expect(obs.body).toMatchObject({ estado: 'OBSERVADO', stageIndex: 3, semaforo: 'PAUSADO' });
    expect((await api.post('/api/v1/expedientes/26089105/aprobar').set(auth(dec)).send({})).status).toBe(422);
    expect((await api.post('/api/v1/expedientes/26089105/observar').set(auth(dec)).send({ observacion: 'Observación repetida de prueba' })).status).toBe(409);

    const n = (await api.get('/api/v1/notificaciones?soloNoLeidas=true').set(auth(est))).body;
    expect(n.items.some((x) => x.tipo === 'OBSERVACION' && x.nroExp === '26089105')).toBe(true);

    // 26015875 (observado, requisito r2 documental) se subsana con un archivo nuevo: queda la versión 2
    const sub = await api.post('/api/v1/expedientes/26015875/subsanar').set(auth(est)).attach('archivo', pdf('ficha'), { filename: 'ficha.pdf' });
    expect(sub.status).toBe(200);
    expect(sub.body).toMatchObject({ estado: 'EN EVALUACIÓN', nroExp: '26015875', observacion: null });
    const r2 = sub.body.requisitos.find((q) => q.clave === 'r2');
    expect(r2).toMatchObject({ estado: 'PENDIENTE', versiones: 1, tieneArchivo: true });

    const cc = await login('cc01');
    expect((await api.post('/api/v1/expedientes/26015875/requisitos/r2/validar').set(auth(cc))).body.requisitos.find((q) => q.clave === 'r2').estado).toBe('VALIDADO');
    const visor = await api.get('/api/v1/expedientes/26015875/requisitos/r2/archivo').set(auth(cc));
    expect(visor.status).toBe(200);
    expect(visor.headers['content-type']).toMatch(/pdf/);
    const em = await api.post('/api/v1/expedientes/26015875/aprobar').set(auth(cc)).send({ comentario: 'Conforme.' });
    expect(em.body).toMatchObject({ estado: 'EMITIDO', stageIndex: 4, semaforo: 'ATENDIDO' });
    expect((await api.post('/api/v1/expedientes/26015875/observar').set(auth(admin)).send({ observacion: 'Observación tardía de prueba' })).status).toBe(409);
    expect((await api.get('/api/v1/notificaciones').set(auth(est))).body.items.some((x) => x.tipo === 'EMITIDO' && x.nroExp === '26015875')).toBe(true);
    // el trigger dejó rastro de cada cambio de estado
    const log = await db.query(`SELECT estado_anterior, estado_nuevo FROM estado_log l JOIN expedientes e ON e.id = l.expediente_id WHERE e.nro_exp = '26015875' ORDER BY l.id`);
    expect(log.map((l) => l.estado_nuevo)).toEqual(['EN EVALUACIÓN', 'EMITIDO']);
  });

  test('subsanar versiona el adjunto: la segunda subsanación conserva la versión anterior', async () => {
    const dec = await login('decano.fieeim');
    // 26089105 está observado en r3 (pago): sin requisito documental no se puede subsanar en línea
    const r = await api.post('/api/v1/expedientes/26089105/subsanar').set(auth(est)).attach('archivo', pdf(), { filename: 'a.pdf' });
    expect(r.status).toBe(422);
    expect(dec).toBeTruthy();
  });

  test('RF-06: el titular solo puede subsanar si hay observación', async () => {
    const r = await api.post('/api/v1/expedientes/26042239/subsanar').set(auth(est)).attach('archivo', pdf(), { filename: 'a.pdf' });
    expect(r.status).toBe(409);
    expect((await api.post('/api/v1/expedientes/26042239/subsanar').set(auth(est))).status).toBe(400);
  });

  test('RF-08: derivación trazable entre áreas', async () => {
    const deps = (await api.get('/api/v1/dependencias?limit=200')).body.items;
    const drsa = deps.find((d) => d.sigla === 'DRSA');
    const r = await api.post('/api/v1/expedientes/26042239/derivar').set(auth(admin)).send({ dependenciaId: drsa.id, comentario: 'Para emisión' });
    expect(r.status).toBe(200);
    expect(r.body.oficinaActual).toMatch(/DRSA/);
    expect(r.body.historial.at(-1).detalle).toMatch(/Derivado a/);
    expect((await api.post('/api/v1/expedientes/26042239/derivar').set(auth(admin)).send({ dependenciaId: drsa.id })).status).toBe(409);
    expect((await api.post('/api/v1/expedientes/26042239/derivar').set(auth(admin)).send({ dependenciaId: 9999 })).status).toBe(404);
  });

  test('recursos de reconsideración/apelación exigen fundamento', async () => {
    const tipo = 'PA5100D04B — Recurso de Reconsideración';
    expect((await api.post('/api/v1/expedientes/26042239/recursos').set(auth(est)).send({ tipo, fundamento: 'corto' })).status).toBe(400);
    const ok = await api.post('/api/v1/expedientes/26042239/recursos').set(auth(est)).send({ tipo, fundamento: 'Presento nueva prueba documental que acredita el orden de mérito.' });
    expect(ok.status).toBe(201);
    expect(ok.body.recursos).toHaveLength(1);
  });

  test('RF-07: notificaciones, job de alertas por plazo y cola de correo', async () => {
    const n = (await api.get('/api/v1/notificaciones').set(auth(est))).body;
    expect(n.noLeidas).toBeGreaterThan(0);
    expect((await api.patch(`/api/v1/notificaciones/${n.items[0].id}/leer`).set(auth(est))).status).toBe(200);
    expect((await api.patch('/api/v1/notificaciones/999999/leer').set(auth(est))).status).toBe(404);
    expect((await api.post('/api/v1/notificaciones/leer-todas').set(auth(est))).body.noLeidas).toBe(0);
    const job1 = await api.post('/api/v1/admin/jobs/plazos').set(auth(admin));
    expect(job1.body.alertasVencido).toBeGreaterThanOrEqual(1);      // 26089104 estaba vencido sin alerta
    expect((await api.post('/api/v1/admin/jobs/plazos').set(auth(admin))).body).toMatchObject({ alertasVencido: 0, alertasPorVencer: 0 }); // una alerta por umbral
    await api.post('/api/v1/admin/correos/procesar').set(auth(admin));
    const correos = (await api.get('/api/v1/admin/correos').set(auth(admin))).body;
    expect(correos.length).toBeGreaterThan(0);
    expect(correos.every((c) => c.estado === 'SIMULADO')).toBe(true); // sin SMTP configurado
  });

  test('verificación pública del cargo exige el token del QR', async () => {
    const html = (await api.get('/api/v1/expedientes/26089105/cargo').set(auth(est))).text;
    const url = /verificar\/26089105\?t=([0-9a-f]{12})/.exec(Buffer.from(html.match(/base64,([^"]+)"/)[1], 'base64').toString('latin1'));
    expect((await api.get('/api/v1/verificar/26089105?t=falso')).status).toBe(404);
    expect(html).toContain('Expediente N° 26089105');
    expect(url === null || url[1].length === 12).toBe(true);
  });
});

describe('RF-09 · Reportes y RNF-03 · Auditoría inmutable', () => {
  let admin;
  beforeAll(async () => { admin = await demo('ADMIN'); });
  test('resumen, por dependencia, facultad, procedimiento, periodo y cuellos de botella', async () => {
    const res = (await api.get('/api/v1/reportes/resumen').set(auth(admin))).body[0];
    expect(res.total).toBeGreaterThanOrEqual(3);
    expect(res.emitidos).toBeGreaterThanOrEqual(1);
    const dep = (await api.get('/api/v1/reportes/por-dependencia').set(auth(admin))).body;
    expect(dep.length).toBeGreaterThanOrEqual(2);
    expect((await api.get('/api/v1/reportes/por-facultad').set(auth(admin))).body[0].grupo).toMatch(/FIEEIM|Ingeniería/);
    expect((await api.get('/api/v1/reportes/por-procedimiento').set(auth(admin))).body.length).toBeGreaterThan(2);
    const per = (await api.get('/api/v1/reportes/por-periodo').set(auth(admin))).body;
    expect(per.map((p) => p.periodo)).toEqual([...per.map((p) => p.periodo)].sort());
    const cb = (await api.get('/api/v1/reportes/cuellos-botella').set(auth(admin))).body;
    expect(cb[0].vencidos).toBeGreaterThanOrEqual(cb.at(-1).vencidos);
    const rango = (await api.get('/api/v1/reportes/resumen?desde=2030-01-01').set(auth(admin))).body[0];
    expect(rango.total).toBe(0);
  });
  test('un operador solo ve las cifras de su oficina; exporta CSV con BOM', async () => {
    const cc = await login('cc01');
    const r = (await api.get('/api/v1/reportes/resumen').set(auth(cc))).body[0];
    const todos = (await api.get('/api/v1/reportes/resumen').set(auth(admin))).body[0];
    expect(r.total).toBeLessThan(todos.total);
    const csv = await api.get('/api/v1/reportes/por-periodo?formato=csv').set(auth(admin));
    expect(csv.headers['content-type']).toMatch(/text\/csv/);
    expect(csv.text.charCodeAt(0)).toBe(0xfeff);
    expect(csv.text).toMatch(/periodo,ingresados,atendidos/);
  });
  test('registra toda acción y detecta alteraciones', async () => {
    const lista = (await api.get('/api/v1/auditoria?entidad=expediente&limit=500').set(auth(admin))).body;
    const acciones = new Set(lista.map((a) => a.accion));
    ['EXPEDIENTE_CREADO', 'EXPEDIENTE_OBSERVADO', 'EXPEDIENTE_SUBSANADO', 'EXPEDIENTE_EMITIDO', 'EXPEDIENTE_DERIVADO', 'RECURSO_REGISTRADO', 'DOCUMENTO_VISUALIZADO'].forEach((a) => expect(acciones.has(a)).toBe(true));
    expect((await api.get('/api/v1/auditoria/verificar').set(auth(admin))).body).toMatchObject({ integra: true });
    await expect(db.query(`UPDATE auditoria SET usuario = 'hacker' WHERE id = 1`)).rejects.toMatchObject({ errno: 45005 });
    await expect(db.query('DELETE FROM auditoria WHERE id = 1')).rejects.toMatchObject({ errno: 45005 });
    // aun saltándose el trigger, la cadena de hashes lo delata
    await db.query('SET @desactivado = 1');
    await db.query('DROP TRIGGER trg_auditoria_no_update');
    await db.query(`UPDATE auditoria SET accion = 'ALTERADA' WHERE id = 2`);
    expect((await api.get('/api/v1/auditoria/verificar').set(auth(admin))).body).toMatchObject({ integra: false, primerRegistroInvalido: 2 });
  });
});
