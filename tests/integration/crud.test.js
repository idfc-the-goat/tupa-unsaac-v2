'use strict';
const request = require('supertest');
const { resetDb } = require('../helpers/db');

let app; let api; let db; let admin; let est;
const auth = (t) => ({ Authorization: `Bearer ${t}` });
const demo = async (rol, codigo) => rol === 'ADMIN' ? (await api.post('/api/v1/auth/login').send({codigo:'admin',password:'unsaac2026'})).body.token : (await api.post('/api/v1/auth/demo').send({ rol, codigo })).body.token;

beforeAll(async () => {
  await resetDb();
  db = require('../../src/db/pool');
  app = require('../../src/app').crearApp();
  api = request(app);
  admin = await demo('ADMIN'); est = await demo('SOLICITANTE', 'DEMO001');
});
afterAll(async () => { await db.cerrar(); });

describe('CRUD de catálogos (facultades, escuelas, dependencias, sedes)', () => {
  test('ciclo completo con paginación, filtros, orden y auditoría', async () => {
    const c = await api.post('/api/v1/facultades').set(auth(admin)).send({ nombre: 'Facultad de Ciencias Agrarias', sigla: 'FCA' });
    expect(c.status).toBe(201);
    const id = c.body.id;
    expect((await api.get(`/api/v1/facultades/${id}`)).body.sigla).toBe('FCA');
    const lista = await api.get('/api/v1/facultades?q=agrarias&sort=nombre&order=desc');
    expect(lista.body.items.map((f) => f.id)).toEqual([id]);
    expect(lista.headers['x-total-count']).toBe('1');
    expect((await api.put(`/api/v1/facultades/${id}`).set(auth(admin)).send({ nombre: 'Facultad de Ciencias Agrarias y Forestales', sigla: 'FCAF' })).body.sigla).toBe('FCAF');
    // escuela hija + filtro por facultad
    const e = await api.post('/api/v1/escuelas').set(auth(admin)).send({ facultadId: id, nombre: 'Ingeniería Agronómica' });
    expect(e.status).toBe(201);
    expect((await api.get(`/api/v1/escuelas?facultadId=${id}`)).body.items).toHaveLength(1);
    // no se puede borrar una facultad con escuelas? el borrado es lógico: desaparece del listado
    expect((await api.delete(`/api/v1/escuelas/${e.body.id}`).set(auth(admin))).status).toBe(204);
    expect((await api.delete(`/api/v1/facultades/${id}`).set(auth(admin))).status).toBe(204);
    expect((await api.get('/api/v1/facultades?q=agrarias')).body.total).toBe(0);
    const aud = (await api.get('/api/v1/auditoria?entidad=facultades').set(auth(admin))).body;
    expect(aud.map((a) => a.accion)).toEqual(expect.arrayContaining(['FACULTAD_CREADO', 'FACULTAD_ACTUALIZADO', 'FACULTAD_ELIMINADO']));
  });
  test('validaciones: sin sesión 401, estudiante 403, datos inválidos 400, inexistente 404, duplicado 409', async () => {
    const b = { nombre: 'Facultad Duplicada Uno', sigla: 'FDU' };
    expect((await api.post('/api/v1/facultades').send(b)).status).toBe(401);
    expect((await api.post('/api/v1/facultades').set(auth(est)).send(b)).status).toBe(403);
    expect((await api.post('/api/v1/facultades').set(auth(admin)).send({ nombre: 'x' })).status).toBe(400);
    expect((await api.post('/api/v1/facultades').set(auth(admin)).send(b)).status).toBe(201);
    expect((await api.post('/api/v1/facultades').set(auth(admin)).send(b)).status).toBe(409);
    expect((await api.get('/api/v1/facultades/99999')).status).toBe(404);
    expect((await api.put('/api/v1/facultades/99999').set(auth(admin)).send(b)).status).toBe(404);
    expect((await api.delete('/api/v1/facultades/99999').set(auth(admin))).status).toBe(404);
    expect((await api.post('/api/v1/escuelas').set(auth(admin)).send({ facultadId: 9999, nombre: 'Escuela sin facultad' })).status).toBe(422);
  });
  test('dependencias y sedes', async () => {
    const d = await api.post('/api/v1/dependencias').set(auth(admin)).send({ nombre: 'Oficina de Cotizaciones', sigla: 'COT', tipo: 'OFICINA' });
    expect(d.status).toBe(201);
    expect(d.body.etiqueta).toBe('COT - Oficina de Cotizaciones');
    expect((await api.get('/api/v1/dependencias?tipo=DECANATO&limit=100')).body.items.every((x) => x.tipo === 'DECANATO')).toBe(true);
    expect((await api.post('/api/v1/sedes').set(auth(admin)).send({ nombre: 'Filial La Convención' })).status).toBe(201);
    expect((await api.get('/api/v1/sedes')).body.total).toBe(3);
    expect((await api.get('/api/v1/tipos-documento')).body).toHaveLength(4);
    expect((await api.get('/api/v1/periodos-academicos')).body.map((p) => p.codigo)).toEqual(['2026-I', '2026-II']);
  });
});

describe('CRUD de feriados (afectan el cálculo de plazos)', () => {
  test('crear, listar, actualizar y eliminar', async () => {
    expect((await api.put('/api/v1/feriados/2026-06-24').set(auth(admin)).send({ descripcion: 'Día del Cusco (regional)' })).status).toBe(200);
    const l = await api.get('/api/v1/feriados?q=cusco');
    expect(l.body.items).toEqual([{ fecha: '2026-06-24', descripcion: 'Día del Cusco (regional)' }]);
    await api.put('/api/v1/feriados/2026-06-24').set(auth(admin)).send({ descripcion: 'Inti Raymi' });
    expect((await api.get('/api/v1/feriados?q=inti')).body.total).toBe(1);
    expect((await api.put('/api/v1/feriados/no-es-fecha').set(auth(admin)).send({ descripcion: 'Malo' })).status).toBe(400);
    expect((await api.delete('/api/v1/feriados/2026-06-24').set(auth(admin))).status).toBe(204);
    expect((await api.delete('/api/v1/feriados/2026-06-24').set(auth(admin))).status).toBe(404);
  });
  test('un feriado cambia el cálculo de días hábiles en la vista', async () => {
    const antes = (await db.one(`SELECT fn_dias_habiles('2026-10-26 14:00:00','2026-10-30 14:00:00') n`)).n;
    await api.put('/api/v1/feriados/2026-10-28').set(auth(admin)).send({ descripcion: 'Feriado de prueba' });
    expect((await db.one(`SELECT fn_dias_habiles('2026-10-26 14:00:00','2026-10-30 14:00:00') n`)).n).toBe(antes - 1);
    await api.delete('/api/v1/feriados/2026-10-28').set(auth(admin));
  });
});

describe('CRUD de usuarios', () => {
  const nuevo = { codigo: '240001', documento: '70112233', nombres: 'QUISPE MAMANI, ANA', correo: '240001@unsaac.edu.pe', rol: 'SOLICITANTE', tipoUsuario: 'ESTUDIANTE', facultadId: 1, escuelaId: 1, matriculaVigente: true, password: 'ClaveSegura123' };
  test('ciclo completo; la contraseña nunca se devuelve y el nuevo usuario puede entrar', async () => {
    const c = await api.post('/api/v1/usuarios').set(auth(admin)).send(nuevo);
    expect(c.status).toBe(201);
    expect(c.body).not.toHaveProperty('password');
    expect(c.body).not.toHaveProperty('password_hash');
    expect((await api.post('/api/v1/auth/login').send({ codigo: '240001', password: 'ClaveSegura123' })).status).toBe(200);
    expect((await api.get('/api/v1/usuarios?rol=SOLICITANTE&q=quispe').set(auth(admin))).body.total).toBe(1);
    const { password, ...sinClave } = nuevo;
    const u = await api.put(`/api/v1/usuarios/${c.body.id}`).set(auth(admin)).send({ ...sinClave, nombres: 'QUISPE MAMANI, ANA MARIA' });
    expect(u.body.nombres).toMatch(/ANA MARIA/);
    expect((await api.delete(`/api/v1/usuarios/${c.body.id}`).set(auth(admin))).status).toBe(204);
    expect((await api.post('/api/v1/auth/login').send({ codigo: '240001', password: 'ClaveSegura123' })).status).toBe(401); // desactivado
  });
  test('reglas: contraseña obligatoria al crear, operador con bandeja, código único', async () => {
    const { password, ...sinClave } = nuevo;
    expect((await api.post('/api/v1/usuarios').set(auth(admin)).send({ ...sinClave, codigo: '240002' })).status).toBe(400);
    expect((await api.post('/api/v1/usuarios').set(auth(admin)).send({ ...nuevo, codigo: '240003', rol: 'OPERADOR' })).status).toBe(400);
    expect((await api.post('/api/v1/usuarios').set(auth(admin)).send({ ...nuevo, tipoUsuario:'EXTERNO', codigo: 'DEMO001', documento:'78123456', correo:'otra@example.com' })).status).toBe(409);
    expect((await api.get('/api/v1/usuarios/9999').set(auth(admin))).status).toBe(404);
    expect((await api.get('/api/v1/usuarios?limit=3').set(auth(admin))).body.items).toHaveLength(3);
  });
});

describe('CRUD de procedimientos TUPA y requisitos', () => {
  const proc = { codigo: 'SE5100AB12', pagina: 'Pág. 150', nombre: 'Constancia de práctica pre profesional', descripcion: 'Constancia que acredita la práctica pre profesional.',
    tipoTasa: 'fixed', tasaBase: 20, plazoDias: 4, calificacion: 'Automática', presentaEn: 'UTD - Unidad de Trámite Documentario', presentaDepId: 1,
    apruebaEn: 'Decanato de la Facultad', apruebaModo: 'DECANATO', tiposUsuario: ['ESTUDIANTE', 'EGRESADO'],
    requisitos: [{ nombre: '1. Solicitud dirigida al Rector (FUT)', tipo: 'fut' }, { nombre: '2. Comprobante de pago S/ 20.00', tipo: 'payment' }] };
  test('crear → aparece en el buscador → actualizar → desactivar', async () => {
    const c = await api.post('/api/v1/procedimientos').set(auth(admin)).send(proc);
    expect(c.status).toBe(201);
    expect(c.body.requisitos).toHaveLength(2);
    expect((await api.get('/api/v1/procedimientos?q=practica pre profesional')).body.items[0].codigo).toBe('SE5100AB12');
    expect((await api.post('/api/v1/procedimientos').set(auth(admin)).send(proc)).status).toBe(409);
    const u = await api.put('/api/v1/procedimientos/SE5100AB12').set(auth(admin)).send({ ...proc, plazoDias: 6, requisitos: [...proc.requisitos, { nombre: '3. Informe del jefe de práctica', tipo: 'file' }] });
    expect(u.body).toMatchObject({ plazoDias: 6 });
    expect(u.body.requisitos).toHaveLength(3);
    expect((await api.put('/api/v1/procedimientos/SE5100AB99').set(auth(admin)).send(proc)).status).toBe(400);
    expect((await api.delete('/api/v1/procedimientos/SE5100AB12').set(auth(admin))).status).toBe(204);
    expect((await api.get('/api/v1/procedimientos/SE5100AB12')).status).toBe(404);
    expect((await api.delete('/api/v1/procedimientos/SE5100AB12').set(auth(admin))).status).toBe(204); // idempotente a nivel BD
  });
  test('validaciones de negocio (zod + CHECK de MySQL)', async () => {
    const mal = (cambio) => api.post('/api/v1/procedimientos').set(auth(admin)).send({ ...proc, codigo: 'SE5100AB13', ...cambio });
    expect((await mal({ codigo: 'XX123' })).status).toBe(400);
    expect((await mal({ tipoTasa: 'fixed', tasaBase: 0 })).status).toBe(400);
    expect((await mal({ apruebaModo: 'DEPENDENCIA' })).status).toBe(400);
    expect((await mal({ nombre: 'PRUEBA fantasma de trámite' })).status).toBe(400);
    expect((await mal({ presentaDepId: 9999 })).status).toBe(400);
    expect((await mal({ requisitos: [] })).status).toBe(400);
  });
  test('subrecurso /requisitos', async () => {
    expect((await api.get('/api/v1/procedimientos/SE510073ED/requisitos')).body).toHaveLength(3);
    expect((await api.get('/api/v1/procedimientos/NOEXISTE00/requisitos')).status).toBe(404);
    const c = await api.post('/api/v1/procedimientos/SE510073ED/requisitos').set(auth(admin)).send({ nombre: '4. Copia simple del DNI', tipo: 'file' });
    expect(c.status).toBe(201);
    expect(c.body.clave).toBe('r4');
    expect((await api.put('/api/v1/procedimientos/SE510073ED/requisitos/r4').set(auth(admin)).send({ nombre: '4. Copia del DNI ampliada', tipo: 'file' })).body.nombre).toMatch(/ampliada/);
    expect((await api.put('/api/v1/procedimientos/SE510073ED/requisitos/r9').set(auth(admin)).send({ nombre: '9. No existe en el TUPA', tipo: 'file' })).status).toBe(404);
    expect((await api.delete('/api/v1/procedimientos/SE510073ED/requisitos/r4').set(auth(admin))).status).toBe(204);
    expect((await api.delete('/api/v1/procedimientos/SE510073ED/requisitos/r4').set(auth(admin))).status).toBe(404);
    expect((await api.post('/api/v1/procedimientos/NOEXISTE00/requisitos').set(auth(admin)).send({ nombre: '1. Requisito suelto', tipo: 'file' })).status).toBe(404);
  });
});
