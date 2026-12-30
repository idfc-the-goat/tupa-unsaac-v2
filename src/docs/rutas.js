'use strict';
/**
 * Tabla única de endpoints (fuente de OpenAPI y de la colección Postman).
 * auth: 'public' | 'user' (cualquier sesión) | 'SOLICITANTE' | 'staff' (OPERADOR/ADMIN) | 'ADMIN'
 */
const PAG = [['page', 'Página (1..)', 'integer'], ['limit', 'Tamaño (1..200)', 'integer'], ['q', 'Texto de búsqueda', 'string'], ['sort', 'Campo de orden', 'string'], ['order', 'asc | desc', 'string']];
const RANGO = [['desde', 'Fecha inicial YYYY-MM-DD', 'string'], ['hasta', 'Fecha final YYYY-MM-DD', 'string'], ['formato', 'json | csv (exportable)', 'string']];

const procBody = { codigo: 'SE5100AB12', pagina: 'Pág. 150', nombre: 'Constancia de ejemplo', descripcion: 'Descripción del procedimiento del TUPA', tipoTasa: 'fixed', tasaBase: 15,
  plazoDias: 3, calificacion: 'Automática', presentaEn: 'UTD - Unidad de Trámite Documentario', presentaDepId: 1, apruebaEn: 'Decanato de la Facultad', apruebaModo: 'DECANATO',
  tiposUsuario: ['ESTUDIANTE'], requisitos: [{ nombre: '1. Solicitud dirigida al Rector (FUT)', tipo: 'fut' }, { nombre: '2. Comprobante de pago', tipo: 'payment' }] };

module.exports = [
  // Sistema y sesión
  { m: 'get', p: '/health', tag: 'Sistema', s: 'Estado del servicio y de la base de datos', auth: 'public' },
  { m: 'post', p: '/auth/login', tag: 'Autenticación', s: 'Inicia sesión y devuelve un JWT', auth: 'public', body: { codigo: 'DEMO001', password: 'unsaac2026' } },
  { m: 'post', p: '/auth/demo', tag: 'Autenticación', s: 'Sesión demo sin contraseña (solo si ALLOW_DEMO_LOGIN=true)', auth: 'public', body: { rol: 'SOLICITANTE', codigo: 'DEMO001' } },
  { m: 'get', p: '/auth/me', tag: 'Autenticación', s: 'Perfil de la sesión', auth: 'user' },
  {"m":"post","p":"/auth/registro","tag":"Autenticación","s":"Crear una cuenta de solicitante","auth":"public","body":{"tipoUsuario":"EXTERNO","nombres":"Ana Pérez","documento":"79000000","correo":"ana@example.org","password":"Prueba1234"}},
  {"m":"get","p":"/auth/opciones","tag":"Autenticación","s":"Disponibilidad del acceso de demostración","auth":"public"},
  {"m":"post","p":"/auth/recuperar","tag":"Autenticación","s":"Restablecer con clave de un solo uso","auth":"public","body":{"codigo":"EXT-79000000","recuperacion":"Clave guardada","password":"NuevaClave123"}},
  {"m":"patch","p":"/auth/perfil","tag":"Autenticación","s":"Actualizar contacto","auth":"user","body":{"correo":"ana@example.org","telefono":"987654321","actual":"Contraseña actual"}},
  {"m":"post","p":"/auth/seguridad","tag":"Autenticación","s":"Renovar clave de recuperación y opcionalmente cambiar contraseña","auth":"user","body":{"actual":"Contraseña actual","password":"OtraClave123"}},
  {"m":"post","p":"/auth/vinculo","tag":"Autenticación","s":"Corregir vínculo observado","auth":"SOLICITANTE","body":{"tipoUsuario":"ESTUDIANTE","facultadId":1,"escuelaId":1}},
  {"m":"get","p":"/auth/revisiones","tag":"Autenticación","s":"Revisar vínculos institucionales","auth":"ADMIN"},
  {"m":"post","p":"/auth/revisiones/{id}","tag":"Autenticación","s":"Resolver solicitud de vínculo","auth":"ADMIN","body":{"estado":"APROBADO","matriculaVigente":false}},
  // TUPA
  { m: 'get', p: '/procedimientos', tag: 'Procedimientos TUPA', s: 'Catálogo y buscador inteligente (RF-01)', auth: 'public',
    q: [['q', 'Palabras clave (sin tildes)', 'string'], ['seccion', 'PA | SE', 'string'], ['calificacion', 'Automática | SAP | SAN', 'string'], ['tipoUsuario', 'ESTUDIANTE | EGRESADO | DOCENTE | ADMINISTRATIVO | EXTERNO', 'string'], ['gratuito', 'true | false', 'string'], ['dependenciaId', 'Id de dependencia', 'integer'], ['page', 'Página', 'integer'], ['limit', 'Tamaño', 'integer']] },
  { m: 'get', p: '/procedimientos/sugerencias', tag: 'Procedimientos TUPA', s: 'Sugerencias predictivas (máx. 8)', auth: 'public', q: [['q', 'Texto parcial', 'string']] },
  { m: 'get', p: '/procedimientos/{codigo}', tag: 'Procedimientos TUPA', s: 'Ficha de un procedimiento', auth: 'public' },
  { m: 'post', p: '/procedimientos', tag: 'Procedimientos TUPA', s: 'Crea un procedimiento con sus requisitos', auth: 'ADMIN', body: procBody },
  { m: 'put', p: '/procedimientos/{codigo}', tag: 'Procedimientos TUPA', s: 'Actualiza un procedimiento', auth: 'ADMIN', body: procBody },
  { m: 'delete', p: '/procedimientos/{codigo}', tag: 'Procedimientos TUPA', s: 'Desactiva un procedimiento', auth: 'ADMIN' },
  { m: 'get', p: '/procedimientos/{codigo}/requisitos', tag: 'Procedimientos TUPA', s: 'Requisitos del procedimiento', auth: 'public' },
  { m: 'post', p: '/procedimientos/{codigo}/requisitos', tag: 'Procedimientos TUPA', s: 'Agrega un requisito', auth: 'ADMIN', body: { nombre: '3. Copia simple del DNI', tipo: 'file' } },
  { m: 'put', p: '/procedimientos/{codigo}/requisitos/{clave}', tag: 'Procedimientos TUPA', s: 'Actualiza un requisito', auth: 'ADMIN', body: { nombre: '3. Copia simple del DNI', tipo: 'file' } },
  { m: 'delete', p: '/procedimientos/{codigo}/requisitos/{clave}', tag: 'Procedimientos TUPA', s: 'Elimina un requisito', auth: 'ADMIN' },
  // Catálogos
  ...[['facultades', 'Facultades', { nombre: 'Facultad de Ciencias de ejemplo', sigla: 'FCE' }], ['escuelas', 'Escuelas', { facultadId: 1, nombre: 'Ingeniería de ejemplo' }],
    ['dependencias', 'Dependencias', { nombre: 'Oficina de Cotizaciones', sigla: 'COT', tipo: 'OFICINA' }], ['sedes', 'Sedes', { nombre: 'Filial La Convención' }]].flatMap(([r, t, b]) => [
    { m: 'get', p: `/${r}`, tag: t, s: `Lista ${r} (paginada)`, auth: 'public', q: PAG },
    { m: 'get', p: `/${r}/{id}`, tag: t, s: `Obtiene un registro de ${r}`, auth: 'public' },
    { m: 'post', p: `/${r}`, tag: t, s: `Crea en ${r} (valida calidad de datos RNF-02)`, auth: 'ADMIN', body: b },
    { m: 'put', p: `/${r}/{id}`, tag: t, s: `Actualiza en ${r}`, auth: 'ADMIN', body: b },
    { m: 'delete', p: `/${r}/{id}`, tag: t, s: `Elimina (lógico) en ${r}`, auth: 'ADMIN' }]),
  { m: 'get', p: '/feriados', tag: 'Feriados', s: 'Lista de feriados (afectan el cálculo de plazos)', auth: 'public', q: PAG },
  { m: 'put', p: '/feriados/{fecha}', tag: 'Feriados', s: 'Crea o actualiza un feriado', auth: 'ADMIN', body: { descripcion: 'Feriado regional' } },
  { m: 'delete', p: '/feriados/{fecha}', tag: 'Feriados', s: 'Elimina un feriado', auth: 'ADMIN' },
  { m: 'get', p: '/tipos-documento', tag: 'Catálogos', s: 'Tipos de documento de identidad', auth: 'public' },
  { m: 'get', p: '/periodos-academicos', tag: 'Catálogos', s: 'Periodos académicos', auth: 'public' },
  { m: 'get', p: '/solicitantes/{identificador}', tag: 'Catálogos', s: 'Autocompleta datos por código o DNI (RF-02)', auth: 'user' },
  // Usuarios
  { m: 'get', p: '/usuarios', tag: 'Usuarios', s: 'Lista de usuarios', auth: 'ADMIN', q: [...PAG, ['rol', 'SOLICITANTE | OPERADOR | ADMIN', 'string']] },
  { m: 'get', p: '/usuarios/{id}', tag: 'Usuarios', s: 'Obtiene un usuario', auth: 'ADMIN' },
  { m: 'post', p: '/usuarios', tag: 'Usuarios', s: 'Crea un usuario', auth: 'ADMIN', body: { codigo: '240001', nombres: 'APELLIDOS NOMBRES', correo: '240001@unsaac.edu.pe', rol: 'SOLICITANTE', tipoUsuario: 'ESTUDIANTE', facultadId: 1, escuelaId: 1, password: 'ClaveSegura123' } },
  { m: 'put', p: '/usuarios/{id}', tag: 'Usuarios', s: 'Actualiza un usuario', auth: 'ADMIN', body: { codigo: '240001', nombres: 'APELLIDOS NOMBRES', correo: '240001@unsaac.edu.pe', rol: 'SOLICITANTE', tipoUsuario: 'ESTUDIANTE' } },
  { m: 'delete', p: '/usuarios/{id}', tag: 'Usuarios', s: 'Desactiva un usuario', auth: 'ADMIN' },
  // Expedientes
  { m: 'get', p: '/expedientes', tag: 'Expedientes', s: 'Mis trámites con búsqueda flexible (RF-05)', auth: 'SOLICITANTE', q: [['q', 'Palabra clave del asunto/trámite', 'string'], ['estado', 'EN EVALUACIÓN | OBSERVADO | EMITIDO | PLAZO VENCIDO', 'string'], ['desde', 'YYYY-MM-DD', 'string'], ['hasta', 'YYYY-MM-DD', 'string'], ['codigoTupa', 'Código TUPA', 'string'], ['page', 'Página', 'integer'], ['limit', 'Tamaño', 'integer']] },
  { m: 'post', p: '/expedientes', tag: 'Expedientes', s: 'Registra un expediente (multipart: un archivo por requisito `req_<clave>`) (RF-03/04)', auth: 'SOLICITANTE', multipart: { procedimiento: 'SE510073ED', asunto: 'SOLICITO CONSTANCIA DE TERCIO SUPERIOR', sede: 'Ciudad Universitaria - Cusco', reciboNumero: 'REC-2026-88420' } },
  { m: 'get', p: '/expedientes/{nro}', tag: 'Expedientes', s: 'Detalle: línea de tiempo, requisitos, semáforo de plazo', auth: 'user' },
  { m: 'get', p: '/expedientes/{nro}/cargo', tag: 'Expedientes', s: 'Cargo de recepción imprimible con QR', auth: 'user' },
  { m: 'get', p: '/expedientes/{nro}/requisitos/{clave}/archivo', tag: 'Expedientes', s: 'Visor documental: archivo vigente del requisito', auth: 'user' },
  { m: 'post', p: '/expedientes/{nro}/subsanar', tag: 'Expedientes', s: 'Subsana el requisito observado (multipart: campo `archivo`) (RF-06)', auth: 'SOLICITANTE', multipart: { clave: 'r2' } },
  { m: 'post', p: '/expedientes/{nro}/recursos', tag: 'Expedientes', s: 'Presenta reconsideración/apelación', auth: 'SOLICITANTE', body: { tipo: 'PA5100D04B — Recurso de Reconsideración', fundamento: 'Presento nueva prueba documental que acredita lo solicitado.' } },
  { m: 'post', p: '/expedientes/{nro}/observar', tag: 'Acciones de oficina', s: 'Observa el expediente (pausa el plazo)', auth: 'staff', body: { observacion: 'La constancia de pago no es legible.', requisitoClave: 'r3' } },
  { m: 'post', p: '/expedientes/{nro}/requisitos/{clave}/validar', tag: 'Acciones de oficina', s: 'Valida un requisito', auth: 'staff' },
  { m: 'post', p: '/expedientes/{nro}/derivar', tag: 'Acciones de oficina', s: 'Deriva a otra dependencia', auth: 'staff', body: { dependenciaId: 8, comentario: 'Para emisión' } },
  { m: 'post', p: '/expedientes/{nro}/aprobar', tag: 'Acciones de oficina', s: 'Emite la resolución/constancia', auth: 'staff', body: { comentario: 'Conforme.', validarPendientes: true } },
  { m: 'get', p: '/verificar/{nro}', tag: 'Expedientes', s: 'Verificación pública del cargo QR (requiere ?t=token)', auth: 'public', q: [['t', 'Token del QR', 'string']] },
  // Pagos, bandeja, notificaciones
  { m: 'post', p: '/recibos/verificacion', tag: 'Pagos', s: 'Verifica un recibo de Caja (RF-04)', auth: 'user', body: { reciboNumero: 'REC-2026-88420', procedimiento: 'SE510073ED', cantidad: 1 } },
  { m: 'get', p: '/bandeja', tag: 'Bandeja de oficinas', s: 'Bandeja priorizada por vencimiento + KPIs (RF-08)', auth: 'staff', q: [['oficina', 'Filtro por oficina', 'string'], ['estado', 'Estado', 'string'], ['semaforo', 'EN_PLAZO | POR_VENCER | VENCIDO | PAUSADO | ATENDIDO', 'string'], ['q', 'Texto', 'string'], ['page', 'Página', 'integer'], ['limit', 'Tamaño', 'integer']] },
  { m: 'get', p: '/notificaciones', tag: 'Notificaciones', s: 'Mis notificaciones (RF-07)', auth: 'user', q: [['soloNoLeidas', 'true | false', 'string'], ['limit', 'Tamaño', 'integer']] },
  { m: 'post', p: '/notificaciones/leer-todas', tag: 'Notificaciones', s: 'Marca todas como leídas', auth: 'user' },
  { m: 'patch', p: '/notificaciones/{id}/leer', tag: 'Notificaciones', s: 'Marca una como leída', auth: 'user' },
  // Reportes, auditoría, admin
  ...['resumen', 'por-dependencia', 'por-facultad', 'por-procedimiento', 'por-periodo', 'cuellos-botella'].map((x) => ({ m: 'get', p: `/reportes/${x}`, tag: 'Reportes', s: `Reporte ${x} (JSON o CSV) (RF-09)`, auth: 'staff', q: RANGO })),
  { m: 'get', p: '/auditoria', tag: 'Auditoría', s: 'Consulta la bitácora inmutable (RNF-03)', auth: 'ADMIN', q: [['entidad', 'p. ej. expediente', 'string'], ['entidadId', 'p. ej. 26089105', 'string'], ['usuario', 'Código de usuario', 'string'], ['accion', 'p. ej. EXPEDIENTE_CREADO', 'string'], ['limit', 'Tamaño', 'integer']] },
  { m: 'get', p: '/auditoria/verificar', tag: 'Auditoría', s: 'Verifica la cadena de hashes', auth: 'ADMIN' },
  { m: 'get', p: '/admin/correos', tag: 'Administración', s: 'Cola de correos', auth: 'ADMIN' },
  { m: 'post', p: '/admin/jobs/plazos', tag: 'Administración', s: 'Ejecuta ahora la revisión de plazos TUPA', auth: 'ADMIN' },
];
