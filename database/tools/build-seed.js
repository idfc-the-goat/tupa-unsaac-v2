'use strict';
/**
 * Genera database/migrations/07_seed.sql a partir de los datos del prototipo (prototipo-seed.json).
 * Uso:  npm run seed:build     (la contraseña inicial se toma de SEED_PASSWORD, por defecto "unsaac2026")
 */
const fs = require('node:fs');
const path = require('node:path');
const bcrypt = require('bcryptjs');

const P = JSON.parse(fs.readFileSync(path.join(__dirname, 'prototipo-seed.json'), 'utf8'));
const PASSWORD = process.env.SEED_PASSWORD || 'unsaac2026';
const HASH = bcrypt.hashSync(PASSWORD, 10);

const q = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v)
  : `'${String(v).replace(/\\/g, '\\\\').replace(/'/g, "''")}'`);
const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** 'DD/MM/YYYY HH:mm' o 'YYYY-MM-DD HH:mm' (hora de Lima) -> 'YYYY-MM-DD HH:mm:ss.000' UTC */
function utc(s) {
  let m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(s);
  if (!m) { const d = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})/.exec(s); m = [null, d[3], d[2], d[1], d[4], d[5]]; }
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] + 5, +m[5])).toISOString().replace('T', ' ').replace('Z', '').slice(0, 23);
}
const base = []; const demo = []; let out = base;
const ins = (tabla, cols, rows) => {
  if (!rows.length) return;
  out.push(`INSERT INTO ${tabla} (${cols.join(', ')}) VALUES\n${rows.map((r) => `  (${r.map(q).join(', ')})`).join(',\n')};\n`);
};

base.push('-- GENERADO por database/tools/build-seed.js — no editar a mano.\n-- Catálogos base (roles, sedes, periodos, feriados, facultades, escuelas, dependencias, TUPA). Se aplica SIEMPRE, también en producción.\nSET NAMES utf8mb4;\n');
demo.push('-- GENERADO por database/tools/build-seed.js — no editar a mano.\n-- DATOS DE DEMOSTRACIÓN (usuarios, recibos, expedientes). DNIs y recibos FICTICIOS. Omitir en producción con SKIP_DEMO=true.\nSET NAMES utf8mb4;\n');

ins('tipos_documento', ['id', 'nombre'], [[1, 'DNI'], [2, 'Carné de Extranjería'], [3, 'Pasaporte'], [4, 'Código Universitario']]);
ins('roles', ['id', 'codigo', 'descripcion'], [[1, 'SOLICITANTE', 'Estudiante, egresado, docente o ciudadano que presenta trámites'],
  [2, 'OPERADOR', 'Personal de una dependencia: valida, observa, deriva y resuelve'], [3, 'ADMIN', 'Administrador del sistema: catálogos, TUPA, reportes y auditoría']]);
ins('sedes', ['id', 'nombre'], [[1, 'Ciudad Universitaria - Cusco'], [2, 'Paraninfo Universitario - Posgrado']]);
ins('periodos_academicos', ['id', 'codigo', 'fecha_inicio', 'fecha_fin'], [[1, '2026-I', '2026-02-01', '2026-07-31'], [2, '2026-II', '2026-08-01', '2026-12-31']]);

const FAC = [[1, 'Facultad de Ingeniería Eléctrica, Electrónica, Informática y Mecánica', 'FIEEIM'], [2, 'Facultad de Derecho y Ciencias Sociales', 'FDCS'],
  [3, 'Facultad de Ciencias de la Salud (Medicina Humana)', 'FCS'], [4, 'Facultad de Ciencias Administrativas, Contables, Económicas y Turismo', 'FACACET'],
  [5, 'Facultad de Educación y Ciencias de la Comunicación', 'FECC'], [6, 'Escuela de Posgrado UNSAAC', 'POSGRADO']];
ins('facultades', ['id', 'nombre', 'sigla'], FAC);
const ESC = [[1, 1, 'Ingeniería Informática y de Sistemas'], [2, 1, 'Ingeniería Eléctrica'], [3, 1, 'Ingeniería Electrónica'], [4, 1, 'Ingeniería Mecánica'],
  [5, 2, 'Derecho'], [6, 3, 'Medicina Humana'], [7, 4, 'Contabilidad']];
ins('escuelas', ['id', 'facultad_id', 'nombre'], ESC);
const escId = Object.fromEntries(ESC.map((e) => [e[2], e[0]]));

const D = {}; const deps = []; let did = 0;
const dep = (k, nombre, sigla, etiqueta, tipo, fac) => { D[k] = ++did; deps.push([did, nombre, sigla, etiqueta, tipo, fac]); };
dep('UTD', 'Unidad de Trámite Documentario', 'UTD', 'UTD - Unidad de Trámite Documentario', 'CENTRAL', null);
FAC.slice(0, 5).forEach(([id, , s]) => dep(`DEC_${s}`, `Decanato de la Facultad (${s})`, s, `Decanato de la Facultad (${s})`, 'DECANATO', id));
dep('DSI', 'Dirección de Sistemas de Información / Centro de Cómputo', 'DSI', 'Dirección de Sistemas de Información / Centro de Cómputo', 'OFICINA', null);
dep('DRSA', 'Dirección de Registro y Servicios Académicos', 'DRSA', 'Dirección de Registro y Servicios Académicos (DRSA)', 'OFICINA', null);
dep('POS', 'Dirección Escuela de Posgrado', 'EPG', 'Dirección Escuela de Posgrado', 'OFICINA', 6);
dep('DRC', 'Dirección de Red de Comunicaciones', 'DRC', 'Dirección de Red de Comunicaciones', 'OFICINA', null);
dep('VRAC', 'Vicerrectorado Académico', 'VRAC', 'Vicerrectorado Académico (VRAC)', 'ORGANO', null);
dep('CU', 'Consejo Universitario', 'CU', 'Consejo Universitario', 'ORGANO', null);
dep('BIB', 'Unidad de Biblioteca', 'BIB', 'Unidad de Biblioteca', 'OFICINA', null);
dep('DGA', 'Dirección General de Admisión', 'DGA', 'Dirección General de Admisión (DGA)', 'OFICINA', null);
ins('dependencias', ['id', 'nombre', 'sigla', 'etiqueta', 'tipo', 'facultad_id'], deps);
const depPorEtiqueta = Object.fromEntries(deps.map((d) => [d[3], d[0]]));

ins('feriados', ['fecha', 'descripcion'], [['2026-01-01', 'Año Nuevo'], ['2026-04-02', 'Jueves Santo'], ['2026-04-03', 'Viernes Santo'], ['2026-05-01', 'Día del Trabajo'],
  ['2026-06-07', 'Batalla de Arica y Día de la Bandera'], ['2026-06-29', 'San Pedro y San Pablo'], ['2026-07-23', 'Día de la Fuerza Aérea'], ['2026-07-28', 'Fiestas Patrias'],
  ['2026-07-29', 'Fiestas Patrias'], ['2026-08-06', 'Batalla de Junín'], ['2026-08-30', 'Santa Rosa de Lima'], ['2026-10-08', 'Combate de Angamos'], ['2026-11-01', 'Todos los Santos'],
  ['2026-12-08', 'Inmaculada Concepción'], ['2026-12-09', 'Batalla de Ayacucho'], ['2026-12-25', 'Navidad']]);

// Usuarios: 1..3 estudiantes del equipo, 4.. personal
const US = []; let uid = 0;
const USR = {};
Object.entries(P.estudiantes).forEach(([codigo, e], i) => { USR[codigo] = ++uid; US.push([uid, codigo, 1, `7000000${i + 1}`, e.nombres, e.correo, 1, 'ESTUDIANTE', 1, escId[e.escuela], null, 1, HASH]); });
const staff = (codigo, nombres, correo, rol, dep) => { US.push([++uid, codigo, 1, null, nombres, correo, rol, 'ADMINISTRATIVO', null, null, dep, 0, HASH]); };
staff('utd01', 'Mesa de Partes UTD', 'utd@unsaac.edu.pe', 2, D.UTD);
staff('decano.fieeim', 'Decanato FIEEIM', 'decanato.fieeim@unsaac.edu.pe', 2, D.DEC_FIEEIM);
staff('cc01', 'Centro de Cómputo', 'computo@unsaac.edu.pe', 2, D.DSI);
staff('drsa01', 'Registro y Servicios Académicos', 'drsa@unsaac.edu.pe', 2, D.DRSA);
staff('admin', 'Administrador PLADDES', 'admin.pladdes@unsaac.edu.pe', 3, D.UTD);
const insUsuarios = () => ins('usuarios', ['id', 'codigo', 'tipo_documento_id', 'documento', 'nombres', 'correo', 'rol_id', 'tipo_usuario', 'facultad_id', 'escuela_id', 'dependencia_id', 'matricula_vigente', 'password_hash'], US);

const procs = [...P.procedimientos, {
  code: 'SE5100E38E', section: 'SE', page: 'Pág. 153', name: 'Actualización de Código Ciclo I / Rectificación en Base de Datos Centro de Cómputo',
  desc: 'Rectificación del código de ciclo del estudiante en la base de datos académica del Centro de Cómputo.', feeType: 'fixed', baseFee: 12.0,
  unitLabel: 'Derecho de rectificación', plazoDays: 5, calificacion: 'Automática', presentaEn: 'UTD - Unidad de Trámite Documentario',
  apruebaEn: 'Dirección de Sistemas de Información / Centro de Cómputo', apelacionEn: 'Vicerrectorado Académico',
  conditionalNote: 'Registrado a partir del expediente real N° 26015875 (Figura 5 del Plan de Proyecto). Completar con el texto oficial del TUPA.',
  requirements: [{ id: 'r1', name: '1. Solicitud dirigida al Rector (FUT autogenerado)', type: 'fut' },
    { id: 'r2', name: '2. Ficha de Matrícula en PDF digital descargada del sistema académico', type: 'file' },
    { id: 'r3', name: '3. Comprobante de pago por derecho de rectificación (S/ 12.00)', type: 'payment' }],
}];
const depPor = (t) => { const n = norm(t); if (n.includes('drsa') || n.includes('registro y servicios')) return D.DRSA; if (n.includes('red de comunicaciones')) return D.DRC;
  if (n.includes('sistemas de informacion') || n.includes('centro de computo')) return D.DSI; return D.UTD; };
const TIPOS = { SE510073ED: ['ESTUDIANTE', 'EGRESADO'], PA51003F07: ['ESTUDIANTE', 'EGRESADO'], PA51008A2B: ['EGRESADO'], PA5100711B: ['ESTUDIANTE'], PA5100AFC2: ['ESTUDIANTE'],
  SE51004D55: ['ESTUDIANTE', 'EGRESADO'], SE510018CA: ['ESTUDIANTE'], PA5100E965: ['ESTUDIANTE', 'EGRESADO', 'DOCENTE', 'ADMINISTRATIVO', 'EXTERNO'], SE5100E38E: ['ESTUDIANTE'] };
const CANT = { PA5100AFC2: 2, PA5100711B: 20, SE51004D55: 20 };
const modo = (p) => (norm(p.apruebaEn).startsWith('decanato') ? 'DECANATO' : 'DEPENDENCIA');
ins('procedimientos', ['codigo', 'seccion', 'pagina', 'nombre', 'descripcion', 'tipo_tasa', 'tasa_base', 'etiqueta_tasa', 'cantidad_max', 'plazo_dias', 'calificacion',
  'presenta_en', 'presenta_dep_id', 'aprueba_en', 'aprueba_modo', 'aprueba_dep_id', 'apelacion_en', 'nota_condicional'],
procs.map((p) => [p.code, p.section, p.page, p.name, p.desc, p.feeType, p.baseFee, p.unitLabel, CANT[p.code] || 20, p.plazoDays, p.calificacion, p.presentaEn, depPor(p.presentaEn),
  p.apruebaEn, modo(p), modo(p) === 'DEPENDENCIA' ? depPor(p.apruebaEn) : null, p.apelacionEn, p.conditionalNote]));
ins('procedimiento_tipos_usuario', ['procedimiento_codigo', 'tipo_usuario'], procs.flatMap((p) => (TIPOS[p.code] || ['ESTUDIANTE']).map((t) => [p.code, t])));
ins('requisitos', ['procedimiento_codigo', 'clave', 'orden', 'nombre', 'tipo'], procs.flatMap((p) => p.requirements.map((r, i) => [p.code, r.id, i + 1, r.name, r.type])));

out = demo; insUsuarios();
const rec = []; for (let n = 88412; n <= 88441; n++) rec.push([`REC-2026-${n}`, 500, 'Recibo de demostración', '2026-10-01']);
ins('recibos_pago', ['numero', 'monto', 'concepto', 'fecha'], rec);

// Expedientes reales de las capturas 5 y 6 del Plan de Proyecto
const periodo = (iso) => (iso < '2026-08-01' ? 1 : 2);
const E = []; const ER = []; const H = []; let eid = 0; let maxSeq = 0;
for (const e of P.expedientes) {
  eid++;
  const proc = procs.find((p) => p.code === e.codigoTupa); const obs = e.estado === 'OBSERVADO'; const venc = e.estado === 'PLAZO VENCIDO';
  const cod = /Cód\. ([A-Za-z0-9]+)/.exec(e.solicitante)[1]; const f = utc(e.fecha);
  E.push([eid, e.nroExp, f, periodo(f), e.codigoTupa, USR[cod], 1, depPorEtiqueta[e.oficinaOrigen], depPorEtiqueta[e.oficinaActual], e.asunto,
    parseInt(/\((\d+) cursos\)/.exec(e.montoPagado)?.[1] || '1', 10), parseFloat(/[\d.]+/.exec(e.montoPagado)[0]), e.plazoMaxDias, e.calificacion,
    venc ? 'EN EVALUACIÓN' : e.estado, e.stageIndex, e.observacion, obs ? utc(e.historial.at(-1).fecha) : null, venc ? 1 : 0, venc ? 1 : 0]);
  proc.requirements.forEach((r) => { const o = obs && r.type === 'file';
    ER.push([eid, r.id, r.name, r.type, o ? 'OBSERVADO' : 'VALIDADO', o ? e.observacion : null, f]); });
  e.historial.forEach((h) => H.push([eid, utc(h.fecha), h.oficina, h.detalle]));
  maxSeq = Math.max(maxSeq, parseInt(e.nroExp.slice(2), 10));
}
ins('expedientes', ['id', 'nro_exp', 'fecha_registro', 'periodo_id', 'procedimiento_codigo', 'solicitante_id', 'sede_id', 'oficina_origen_id', 'oficina_actual_id', 'asunto', 'cantidad', 'monto',
  'plazo_max_dias', 'calificacion', 'estado', 'stage_index', 'observacion', 'fecha_observacion', 'alerta_por_vencer', 'alerta_vencido'], E);
ins('expediente_requisitos', ['expediente_id', 'clave', 'nombre', 'tipo', 'estado', 'observacion', 'actualizado'], ER);
ins('historial', ['expediente_id', 'fecha', 'oficina', 'detalle'], H);
ins('secuencias', ['nombre', 'valor'], [['exp-26', maxSeq]]);

const fechasNotif = { n1: '25/10/2026 16:41', n2: '26/10/2026 09:00', n3: '25/10/2026 11:00' };
const N = P.notificaciones.map((n) => { const idx = P.expedientes.findIndex((e) => e.nroExp === n.nroExp);
  return [USR[/Cód\. ([A-Za-z0-9]+)/.exec(P.expedientes[idx].solicitante)[1]], idx + 1, n.tipo, n.titulo, n.mensaje, 0, utc(fechasNotif[n.id])]; });
ins('notificaciones', ['usuario_id', 'expediente_id', 'tipo', 'titulo', 'mensaje', 'leido', 'fecha'], N);

out.push("CALL sp_auditar(NULL, 'sistema', 'SEED', 'sistema', NULL, NULL, JSON_OBJECT('nota', 'Carga inicial desde prototipo'));\n");
const dir = path.join(__dirname, '..', 'migrations');
fs.rmSync(path.join(dir, '07_seed.sql'), { force: true });
fs.writeFileSync(path.join(dir, '07_catalogos.sql'), base.join('\n'));
fs.writeFileSync(path.join(dir, '08_demo.sql'), demo.join('\n'));
console.log('07_catalogos.sql y 08_demo.sql generados');
