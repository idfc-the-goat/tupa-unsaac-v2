'use strict';
const { randomBytes, createHash } = require('node:crypto');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const { dni, validarCodigo } = require('../../utils/identidad');
const { query, one, tx, call } = require('../../db/pool');
const usuarios = require('../../repositories/usuarios.repo');
const { autenticar, requerirRol } = require('../../middlewares/auth');
const { validar } = require('../../middlewares/validate');
const { bad, conflict } = require('../../utils/errors');

const clave = z.string().min(8).refine(v => Buffer.byteLength(v) <= 72, 'Máximo 72 bytes');
const contacto = {
  correo: z.email().max(120).toLowerCase(),
  telefono: z.string().trim().regex(/^(\+?[0-9]{7,15})?$/).default('')
};
const id = z.number().int().positive();
const vinculo = z.strictObject({
  tipoUsuario: z.enum(['ESTUDIANTE','EGRESADO','DOCENTE','ADMINISTRATIVO','EXTERNO']),
  facultadId: id.optional(), escuelaId: id.optional(), dependenciaId: id.optional()
});
const registro = vinculo.extend({
  ...contacto, password: clave,
  nombres: z.string().trim().min(3).max(150).regex(/^[\p{L}\p{M} .,'’-]+$/u),
  documento: dni,
  codigo: z.string().regex(/^[a-z0-9][a-z0-9._-]{2,39}$/i).optional()
});
const nueva = () => randomBytes(18).toString('hex').match(/.{6}/g).join('-');
const digest = value => createHash('sha256').update(value).digest('hex');
const auditar = (c, req, accion, uid, datos = null) => call('sp_auditar',
  [req.user?.id ?? uid, req.user?.codigo ?? 'cuenta', accion, 'usuario', String(uid), req.ip, datos && JSON.stringify(datos)], c);

async function validarVinculo(d) {
  const carrera = ['ESTUDIANTE','EGRESADO'].includes(d.tipoUsuario);
  if (!!d.facultadId !== (carrera || d.tipoUsuario === 'DOCENTE') ||
      !!d.escuelaId !== carrera || !!d.dependenciaId !== (d.tipoUsuario === 'ADMINISTRATIVO'))
    throw bad('Completa los datos correspondientes al tipo de usuario.');
  if (d.facultadId && !await one('SELECT id FROM facultades WHERE id=? AND activo=1',[d.facultadId]))
    throw bad('Selecciona una facultad activa.');
  if (carrera && !await one('SELECT id FROM escuelas WHERE id=? AND facultad_id=? AND activo=1',[d.escuelaId,d.facultadId]))
    throw bad('La escuela no pertenece a la facultad seleccionada.');
  if (d.dependenciaId && !await one('SELECT id FROM dependencias WHERE id=? AND activo=1',[d.dependenciaId]))
    throw bad('Selecciona una dependencia activa.');
}

async function comprobar(u, password) {
  if (!await bcrypt.compare(password, u.password_hash)) throw bad('La contraseña actual no es correcta.');
}

module.exports = function cuentas(r, limite) {
  r.use((_req,res,next) => { res.set('Cache-Control','no-store'); next(); });
  r.post('/registro', limite, validar(registro), async (req,res) => {
    const d = req.body;
    validarCodigo(d.tipoUsuario, d.codigo);
    const externo = d.tipoUsuario === 'EXTERNO';
    if (externo === !!d.codigo) throw bad('Solo los miembros de la UNSAAC deben indicar su código.');
    await validarVinculo(d);
    const codigo = externo ? 'EXT-' + d.documento : d.codigo;
    if (!externo && /^(ext-|admin$|demo00[123]$)/i.test(codigo)) throw conflict('Código reservado o registrado.');
    const recuperacion = nueva();
    const hash = await bcrypt.hash(d.password,10);
    const revision = externo ? null : 'PENDIENTE';
    await tx(async c => {
      const [result] = await c.query(
        "INSERT INTO usuarios (codigo,tipo_documento_id,documento,nombres,correo,telefono,rol_id,tipo_usuario,facultad_id,escuela_id,dependencia_id,password_hash,tipo_solicitado,revision,recuperacion_hash) VALUES (?,1,?,?,?,?,(SELECT id FROM roles WHERE codigo='SOLICITANTE'),'EXTERNO',?,?,?,?,?,?,?)",
        [codigo,d.documento,d.nombres,d.correo,d.telefono,d.facultadId??null,d.escuelaId??null,d.dependenciaId??null,hash,d.tipoUsuario,revision,digest(recuperacion)]);
      await auditar(c,req,'REGISTRO',result.insertId,{ tipo: d.tipoUsuario });
    });
    res.status(201).json({codigo,recuperacion,revision});
  });

  r.post('/recuperar', limite, validar(z.strictObject({
    codigo:z.string().trim().min(2).max(120), recuperacion:z.string().trim().length(41), password:clave
  })), async (req,res) => {
    const u = await usuarios.porIdentificador(req.body.codigo);
    const key = digest(req.body.recuperacion);
    if (!u || u.recuperacion_hash !== key) throw bad('Identificador o clave de recuperación incorrectos.');
    const recuperacion = nueva();
    const hash = await bcrypt.hash(req.body.password,10);
    await tx(async c => {
      const [result] = await c.query('UPDATE usuarios SET password_hash=?,recuperacion_hash=?,version_sesion=version_sesion+1 WHERE id=? AND recuperacion_hash=? AND activo=1',
        [hash,digest(recuperacion),u.id,key]);
      if (!result.affectedRows) throw conflict('Clave ya utilizada.');
      await auditar(c,req,'RECUPERACION',u.id);
    });
    res.json({codigo:u.codigo,recuperacion});
  });

  r.patch('/perfil', autenticar, limite, validar(z.strictObject({...contacto,actual:z.string().min(1)})), async (req,res) => {
    await comprobar(req.user,req.body.actual);
    await tx(async c => {
      const [result] = await c.query('UPDATE usuarios SET correo=?,telefono=? WHERE id=? AND version_sesion=?',
        [req.body.correo,req.body.telefono,req.user.id,req.user.version_sesion]);
      if (!result.affectedRows) throw conflict('Vuelve a iniciar sesión.');
      await auditar(c,req,'CONTACTO',req.user.id);
    });
    res.json(usuarios.perfil(await usuarios.porId(req.user.id)));
  });

  r.post('/seguridad', autenticar, limite, validar(z.strictObject({actual:z.string().min(1),password:clave.optional()})), async (req,res) => {
    const u = req.user;
    await comprobar(u,req.body.actual);
    const recuperacion = nueva();
    const hash = req.body.password ? await bcrypt.hash(req.body.password,10) : u.password_hash;
    await tx(async c => {
      const [result] = await c.query('UPDATE usuarios SET password_hash=?,recuperacion_hash=?,version_sesion=version_sesion+1 WHERE id=? AND version_sesion=?',
        [hash,digest(recuperacion),u.id,u.version_sesion]);
      if (!result.affectedRows) throw conflict('Vuelve a iniciar sesión.');
      await auditar(c,req,'SEGURIDAD',u.id);
    });
    res.json({codigo:u.codigo,recuperacion});
  });

  r.post('/vinculo', autenticar, requerirRol('SOLICITANTE'), validar(vinculo), async (req,res) => {
    const d = req.body;
    validarCodigo(d.tipoUsuario, req.user.codigo);
    if (d.tipoUsuario === 'EXTERNO') throw bad('Selecciona un vínculo institucional.');
    await validarVinculo(d);
    await tx(async c => {
      const [result] = await c.query("UPDATE usuarios SET tipo_solicitado=?,facultad_id=?,escuela_id=?,dependencia_id=?,revision='PENDIENTE',motivo_revision=NULL WHERE id=? AND revision='OBSERVADO'",
        [d.tipoUsuario,d.facultadId??null,d.escuelaId??null,d.dependenciaId??null,req.user.id]);
      if (!result.affectedRows) throw conflict('Solo puedes corregir una solicitud observada.');
      await auditar(c,req,'VINCULO_CORREGIDO',req.user.id);
    });
    res.json({ok:true});
  });

  const admin = [autenticar,requerirRol('ADMIN')];
  r.get('/revisiones', ...admin, async (_req,res) => {
    res.json(await query("SELECT u.id,u.codigo,u.nombres,u.documento,u.correo,u.tipo_solicitado AS tipoUsuario,u.revision,u.motivo_revision AS motivo,f.nombre AS facultad,e.nombre AS escuela,d.etiqueta AS dependencia FROM usuarios u LEFT JOIN facultades f ON f.id=u.facultad_id LEFT JOIN escuelas e ON e.id=u.escuela_id LEFT JOIN dependencias d ON d.id=u.dependencia_id WHERE u.revision IS NOT NULL AND u.activo=1 ORDER BY u.revision,u.id DESC"));
  });
  r.post('/revisiones/:id', ...admin, validar(z.strictObject({
    estado:z.enum(['APROBADO','OBSERVADO','RECHAZADO']),
    motivo:z.string().trim().max(400).regex(/^[^<>]*$/).default(''), matriculaVigente:z.boolean().default(false)
  })), async (req,res) => {
    const uid = id.parse(Number(req.params.id));
    const {estado,motivo,matriculaVigente} = req.body;
    if (estado !== 'APROBADO' && !motivo) throw bad('Indica un motivo para el solicitante.');
    await tx(async c => {
      const [[u]] = await c.query("SELECT codigo,tipo_solicitado FROM usuarios WHERE id=? AND activo=1 AND revision='PENDIENTE' FOR UPDATE",[uid]);
      if (!u) throw conflict('La solicitud ya no está pendiente.');
      const tipo = estado === 'APROBADO' ? u.tipo_solicitado : 'EXTERNO';
      validarCodigo(tipo, u.codigo);
      if (matriculaVigente && tipo !== 'ESTUDIANTE') throw bad('Solo se puede confirmar la matrícula de un estudiante aprobado.');
      await c.query('UPDATE usuarios SET revision=?,motivo_revision=?,tipo_usuario=?,matricula_vigente=? WHERE id=?',[estado,motivo,tipo,matriculaVigente,uid]);
      await c.query("INSERT INTO notificaciones(usuario_id,tipo,titulo,mensaje,fecha) VALUES (?,'VINCULO',?,?,UTC_TIMESTAMP(3))",
        [uid,'Vínculo institucional · '+estado,motivo || 'Tu perfil se ha actualizado. Consulta los trámites disponibles.']);
      await auditar(c,req,'VINCULO_'+estado,uid,{tipo,matriculaVigente});
    });
    res.json({ok:true});
  });
};
