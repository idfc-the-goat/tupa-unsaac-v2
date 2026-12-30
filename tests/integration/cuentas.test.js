'use strict';
const request = require('supertest');
const {resetDb} = require('../helpers/db');
const db = require('../../src/db/pool');
const api = request(require('../../src/app').crearApp());
const url = '/api/v1/auth/';
const post = (path,body,token='') => api.post(url+path).set('Authorization','Bearer '+token).send(body);
const get = (path,token) => api.get(url+path).set('Authorization','Bearer '+token);
const password = 'Prueba12345';
const base = { nombres:'María Pérez', documento:'71000099', correo:'maria@example.org', tipoUsuario:'EXTERNO',password };
beforeAll(async()=>{await resetDb();});
afterAll(()=>db.cerrar());

test('Registro externo, duplicados, privacidad, perfil, recuperación y revocación',async()=>{
  await post('registro',{...base,rol:'ADMIN'}).expect(400);
  await post('registro',{...base,matriculaVigente:true}).expect(400);
  const {body:r} = await post('registro',base).expect(201);
  expect(r.codigo).toBe('EXT-71000099');
  await post('registro',{...base,documento:'71000098'}).expect(409);
  await post('registro',{...base,correo:'otra@example.org'}).expect(409);
  const {body:s} = await post('login',{codigo:base.correo,password}).expect(200);
  expect(s.usuario.rol).toBe('SOLICITANTE');
  expect(s.usuario).not.toHaveProperty('recuperacion_hash');
  await get('revisiones',s.token).expect(403);
  await post('demo',{rol:'SOLICITANTE',codigo:r.codigo}).expect(403);
  await post('demo',{rol:'ADMIN'}).expect(403);
  await api.patch(url+'perfil').set('Authorization','Bearer '+s.token).send({correo:'nuevo@example.org',actual:password}).expect(200);
  const reset = {codigo:r.codigo,recuperacion:r.recuperacion,password:'Cambio12345'};
  await post('recuperar',reset).expect(200);
  await post('recuperar',reset).expect(400);
  await get('me',s.token).expect(401);
  await post('login',{codigo:r.codigo,password}).expect(401);
  const {body:t} = await post('login',{codigo:'nuevo@example.org',password:reset.password}).expect(200);
  await post('seguridad',{actual:reset.password,password},t.token).expect(200);
  await get('me',t.token).expect(401);
  await post('login',{codigo:r.codigo,password}).expect(200);
});
test('Validación de vínculos, observación, corrección, aprobación y rechazo',async()=>{
  const {body:{token:admin}} = await post('login',{codigo:'admin',password:'unsaac2026'}).expect(200);
  const perfiles = [{tipoUsuario:'ESTUDIANTE',facultadId:1,escuelaId:1},{tipoUsuario:'EGRESADO',facultadId:1,escuelaId:1},{tipoUsuario:'DOCENTE',facultadId:1},{tipoUsuario:'ADMINISTRATIVO',dependenciaId:1}];
  for(const [i,v] of perfiles.entries()){
    const d={...base,...v,codigo:['012345','EG001','01234','ADM01'][i],documento:'7200000'+i,correo:'perfil'+i+'@unsaac.edu.pe'};
    await post('registro',{...d,escuelaId:99999}).expect(400);
    await post('registro',d).expect(201);
    const {body:s}=await post('login',{codigo:d.codigo,password}).expect(200);
    expect(s.usuario.tipoUsuario).toBe('EXTERNO');
    expect(s.usuario.revision).toBe('PENDIENTE');
    const path='revisiones/'+s.usuario.id;
    await post(path,{estado:'APROBADO'},s.token).expect(403);
    expect((await get('revisiones',admin)).body.some(x=>x.codigo===d.codigo)).toBe(true);
    await post(path,{estado:'OBSERVADO'},admin).expect(400);
    await post(path,{estado:'OBSERVADO',motivo:'Revisar datos'},admin).expect(200);
    await post('vinculo',v,s.token).expect(200);
    await post(path,i===1?{estado:'RECHAZADO',motivo:'Sin vínculo'}:{estado:'APROBADO',matriculaVigente:i===0},admin).expect(200);
    await post(path,{estado:'APROBADO'},admin).expect(409);
    const {body:u}=await get('me',s.token);
    expect(u.tipoUsuario).toBe(i===1?'EXTERNO':v.tipoUsuario);
    expect(u.matriculaVigente).toBe(i===0);
    expect(u.rol).toBe('SOLICITANTE');
  }
});

test('Las cuentas nuevas quedan separadas de los expedientes de demostración', async () => {
  for (const [i,codigo] of ['231453','231454','231455'].entries()) {
    const demo = 'DEMO00' + (i+1);
    const {body:ejemplo} = await post('demo',{rol:'SOLICITANTE',codigo:demo}).expect(200);
    expect(ejemplo.usuario.id).toBe(i+1);
    const datos = {...base, codigo, tipoUsuario:'ESTUDIANTE', facultadId:1, escuelaId:1,
      documento:'7300000'+i, correo:codigo+'@unsaac.edu.pe'};
    await post('registro',datos).expect(201);
    await post('demo',{rol:'SOLICITANTE',codigo}).expect(403);
    const {body:real} = await post('login',{codigo,password}).expect(200);
    expect(real.usuario.id).not.toBe(ejemplo.usuario.id);
    const lista = async token => (await api.get('/api/v1/expedientes').set('Authorization','Bearer '+token).expect(200)).body.items;
    expect(await lista(real.token)).toHaveLength(0);
    expect(await lista(ejemplo.token)).toHaveLength([2,1,0][i]);
  }
});

test('El registro rechaza códigos y DNI no numéricos, incompletos o demasiado largos', async()=>{
  for (const documento of ['1234567','123456789','1234567A'])
    await post('registro',{...base,documento}).expect(400);
  for(const codigo of ['12345','1234567','12345A',' 123456'])
    await post('registro',{...base,tipoUsuario:'ESTUDIANTE',codigo,facultadId:1,escuelaId:1}).expect(400);
  for(const codigo of ['1234','123456','1234A'])
    await post('registro',{...base,tipoUsuario:'DOCENTE',codigo,facultadId:1}).expect(400);
});
