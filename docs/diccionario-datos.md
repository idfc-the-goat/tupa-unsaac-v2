# Modelo de datos PLADDES v3.0 (MySQL 8)

> Generado automáticamente con `npm run db:diccionario` desde la base real. No editar a mano.

## Diagrama entidad–relación

```mermaid
erDiagram
  facultades ||--o{ dependencias : "facultad_id"
  facultades ||--o{ escuelas : "facultad_id"
  expedientes ||--o{ estado_log : "expediente_id"
  expedientes ||--o{ expediente_requisitos : "expediente_id"
  dependencias ||--o{ expedientes : "oficina_actual_id"
  dependencias ||--o{ expedientes : "oficina_origen_id"
  periodos_academicos ||--o{ expedientes : "periodo_id"
  procedimientos ||--o{ expedientes : "procedimiento_codigo"
  recibos_pago ||--o{ expedientes : "recibo_numero"
  sedes ||--o{ expedientes : "sede_id"
  usuarios ||--o{ expedientes : "solicitante_id"
  expedientes ||--o{ historial : "expediente_id"
  expedientes ||--o{ notificaciones : "expediente_id"
  usuarios ||--o{ notificaciones : "usuario_id"
  procedimientos ||--o{ procedimiento_tipos_usuario : "procedimiento_codigo"
  dependencias ||--o{ procedimientos : "aprueba_dep_id"
  dependencias ||--o{ procedimientos : "presenta_dep_id"
  expedientes ||--o{ recibos_pago : "expediente_id"
  expedientes ||--o{ recursos : "expediente_id"
  expediente_requisitos ||--o{ requisito_archivos : "expediente_requisito_id"
  usuarios ||--o{ requisito_archivos : "subido_por"
  procedimientos ||--o{ requisitos : "procedimiento_codigo"
  dependencias ||--o{ usuarios : "dependencia_id"
  escuelas ||--o{ usuarios : "escuela_id"
  facultades ||--o{ usuarios : "facultad_id"
  roles ||--o{ usuarios : "rol_id"
  tipos_documento ||--o{ usuarios : "tipo_documento_id"
  auditoria {
    bigint_unsigned id PK
    varchar_40_ usuario FK
    varchar_40_ entidad FK
  }
  auditoria_cabeza {
    tinyint_unsigned id PK
  }
  correos_salida {
    bigint_unsigned id PK
    enum__PENDIENTE___ estado FK
  }
  dependencias {
    int_unsigned id PK
    varchar_150_ nombre UK
    int_unsigned facultad_id FK
  }
  escuelas {
    int_unsigned id PK
    int_unsigned facultad_id FK
  }
  estado_log {
    bigint_unsigned id PK
    bigint_unsigned expediente_id FK
  }
  expediente_requisitos {
    bigint_unsigned id PK
    bigint_unsigned expediente_id FK
  }
  expedientes {
    bigint_unsigned id PK
    char_8_ nro_exp UK
    int_unsigned periodo_id FK
    varchar_12_ procedimiento_codigo FK
    bigint_unsigned solicitante_id FK
    int_unsigned sede_id FK
    int_unsigned oficina_origen_id FK
    int_unsigned oficina_actual_id FK
    varchar_40_ recibo_numero FK
    enum__EN_EVALUACI_ estado FK
  }
  facultades {
    int_unsigned id PK
    varchar_150_ nombre UK
  }
  feriados {
    date fecha PK
  }
  historial {
    bigint_unsigned id PK
    bigint_unsigned expediente_id FK
  }
  notificaciones {
    bigint_unsigned id PK
    bigint_unsigned usuario_id FK
    bigint_unsigned expediente_id FK
  }
  periodos_academicos {
    int_unsigned id PK
    varchar_10_ codigo UK
  }
  procedimiento_tipos_usuario {
    varchar_12_ procedimiento_codigo PK
    enum__ESTUDIANTE__ tipo_usuario PK
  }
  procedimientos {
    varchar_12_ codigo PK
    int_unsigned presenta_dep_id FK
    int_unsigned aprueba_dep_id FK
    tinyint_1_ activo FK
  }
  recibos_pago {
    varchar_40_ numero PK
    bigint_unsigned expediente_id FK
  }
  recursos {
    bigint_unsigned id PK
    bigint_unsigned expediente_id FK
  }
  requisito_archivos {
    bigint_unsigned id PK
    bigint_unsigned expediente_requisito_id FK
    bigint_unsigned subido_por FK
  }
  requisitos {
    int_unsigned id PK
    varchar_12_ procedimiento_codigo FK
  }
  roles {
    tinyint_unsigned id PK
    varchar_20_ codigo UK
  }
  secuencias {
    varchar_20_ nombre PK
  }
  sedes {
    int_unsigned id PK
    varchar_80_ nombre UK
  }
  tipos_documento {
    tinyint_unsigned id PK
    varchar_40_ nombre UK
  }
  usuarios {
    bigint_unsigned id PK
    varchar_40_ codigo UK
    tinyint_unsigned tipo_documento_id FK
    varchar_20_ documento FK
    tinyint_unsigned rol_id FK
    int_unsigned facultad_id FK
    int_unsigned escuela_id FK
    int_unsigned dependencia_id FK
  }
```

## Resumen

- 24 tablas · 27 claves foráneas · 40 índices secundarios · 5 vistas · 7 funciones · 19 procedimientos · 10 triggers

## Diccionario de datos

### auditoria

| Columna | Tipo | Nulo | Clave | Por defecto | Notas |
|---|---|---|---|---|---|
| id | bigint unsigned | NO | PRI |  | auto_increment |
| fecha | datetime(3) | NO |  |  |  |
| usuario_id | bigint unsigned | YES |  |  |  |
| usuario | varchar(40) | NO | MUL |  |  |
| accion | varchar(40) | NO |  |  |  |
| entidad | varchar(40) | NO | MUL |  |  |
| entidad_id | varchar(40) | YES |  |  |  |
| ip | varchar(45) | YES |  |  |  |
| datos | json | YES |  |  |  |
| prev_hash | char(64) | NO |  |  |  |
| hash | char(64) | NO |  |  |  |

### auditoria_cabeza

| Columna | Tipo | Nulo | Clave | Por defecto | Notas |
|---|---|---|---|---|---|
| id | tinyint unsigned | NO | PRI |  |  |
| ultimo_hash | char(64) | NO |  |  |  |

### correos_salida

| Columna | Tipo | Nulo | Clave | Por defecto | Notas |
|---|---|---|---|---|---|
| id | bigint unsigned | NO | PRI |  | auto_increment |
| para | varchar(120) | NO |  |  |  |
| asunto | varchar(250) | NO |  |  |  |
| cuerpo | text | NO |  |  |  |
| estado | enum('PENDIENTE','ENVIADO','SIMULADO','ERROR') | NO | MUL | PENDIENTE |  |
| error | varchar(300) | YES |  |  |  |
| fecha | datetime(3) | NO |  |  |  |

### dependencias

| Columna | Tipo | Nulo | Clave | Por defecto | Notas |
|---|---|---|---|---|---|
| id | int unsigned | NO | PRI |  | auto_increment |
| nombre | varchar(150) | NO | UNI |  |  |
| sigla | varchar(12) | YES |  |  |  |
| etiqueta | varchar(200) | NO |  |  | Texto que ve el usuario, p. ej. "UTD - Unidad de Trámite Documentario" |
| tipo | enum('CENTRAL','DECANATO','ESCUELA','OFICINA','ORGANO') | NO |  |  |  |
| facultad_id | int unsigned | YES | MUL |  | → facultades.id |
| activo | tinyint(1) | NO |  | 1 |  |

### escuelas

| Columna | Tipo | Nulo | Clave | Por defecto | Notas |
|---|---|---|---|---|---|
| id | int unsigned | NO | PRI |  | auto_increment |
| facultad_id | int unsigned | NO | MUL |  | → facultades.id |
| nombre | varchar(150) | NO |  |  |  |
| activo | tinyint(1) | NO |  | 1 |  |

### estado_log

| Columna | Tipo | Nulo | Clave | Por defecto | Notas |
|---|---|---|---|---|---|
| id | bigint unsigned | NO | PRI |  | auto_increment |
| expediente_id | bigint unsigned | NO | MUL |  | → expedientes.id |
| estado_anterior | varchar(20) | NO |  |  |  |
| estado_nuevo | varchar(20) | NO |  |  |  |
| fecha | datetime(3) | NO |  |  |  |

### expediente_requisitos

| Columna | Tipo | Nulo | Clave | Por defecto | Notas |
|---|---|---|---|---|---|
| id | bigint unsigned | NO | PRI |  | auto_increment |
| expediente_id | bigint unsigned | NO | MUL |  | → expedientes.id |
| clave | varchar(10) | NO |  |  |  |
| nombre | varchar(250) | NO |  |  |  |
| tipo | enum('fut','file','internal','photo','payment') | NO |  |  |  |
| estado | enum('PENDIENTE','VALIDADO','OBSERVADO') | NO |  | PENDIENTE |  |
| detalle | varchar(250) | YES |  |  | Texto de verificación para requisitos sin archivo |
| observacion | text | YES |  |  |  |
| actualizado | datetime(3) | NO |  |  |  |

### expedientes

| Columna | Tipo | Nulo | Clave | Por defecto | Notas |
|---|---|---|---|---|---|
| id | bigint unsigned | NO | PRI |  | auto_increment |
| nro_exp | char(8) | NO | UNI |  | AA + correlativo de 6 dígitos |
| fecha_registro | datetime(3) | NO |  |  | UTC |
| periodo_id | int unsigned | YES | MUL |  | → periodos_academicos.id |
| procedimiento_codigo | varchar(12) | NO | MUL |  | → procedimientos.codigo |
| solicitante_id | bigint unsigned | NO | MUL |  | → usuarios.id |
| sede_id | int unsigned | NO | MUL |  | → sedes.id |
| oficina_origen_id | int unsigned | NO | MUL |  | → dependencias.id |
| oficina_actual_id | int unsigned | NO | MUL |  | → dependencias.id |
| asunto | varchar(300) | NO |  |  |  |
| cantidad | smallint unsigned | NO |  | 1 |  |
| monto | decimal(10,2) | NO |  | 0.00 |  |
| recibo_numero | varchar(40) | YES | MUL |  | → recibos_pago.numero |
| plazo_max_dias | smallint unsigned | NO |  |  | Copia del plazo TUPA al registrar (snapshot) |
| calificacion | enum('Automática','SAP','SAN') | NO |  |  |  |
| estado | enum('EN EVALUACIÓN','OBSERVADO','EMITIDO') | NO | MUL |  |  |
| stage_index | tinyint unsigned | NO |  |  |  |
| observacion | text | YES |  |  |  |
| fecha_observacion | datetime(3) | YES |  |  | Inicio de la pausa del plazo |
| dias_pausados | int unsigned | NO |  | 0 |  |
| fecha_fin | datetime(3) | YES |  |  |  |
| alerta_por_vencer | tinyint(1) | NO |  | 0 |  |
| alerta_vencido | tinyint(1) | NO |  | 0 |  |

### facultades

| Columna | Tipo | Nulo | Clave | Por defecto | Notas |
|---|---|---|---|---|---|
| id | int unsigned | NO | PRI |  | auto_increment |
| nombre | varchar(150) | NO | UNI |  |  |
| sigla | varchar(12) | YES |  |  |  |
| activo | tinyint(1) | NO |  | 1 |  |

### feriados

| Columna | Tipo | Nulo | Clave | Por defecto | Notas |
|---|---|---|---|---|---|
| fecha | date | NO | PRI |  |  |
| descripcion | varchar(100) | NO |  |  |  |

### historial

| Columna | Tipo | Nulo | Clave | Por defecto | Notas |
|---|---|---|---|---|---|
| id | bigint unsigned | NO | PRI |  | auto_increment |
| expediente_id | bigint unsigned | NO | MUL |  | → expedientes.id |
| fecha | datetime(3) | NO |  |  |  |
| oficina | varchar(200) | NO |  |  |  |
| detalle | text | NO |  |  |  |

### notificaciones

| Columna | Tipo | Nulo | Clave | Por defecto | Notas |
|---|---|---|---|---|---|
| id | bigint unsigned | NO | PRI |  | auto_increment |
| usuario_id | bigint unsigned | NO | MUL |  | → usuarios.id |
| expediente_id | bigint unsigned | YES | MUL |  | → expedientes.id |
| tipo | varchar(30) | NO |  |  |  |
| titulo | varchar(250) | NO |  |  |  |
| mensaje | text | NO |  |  |  |
| leido | tinyint(1) | NO |  | 0 |  |
| fecha | datetime(3) | NO |  |  |  |

### periodos_academicos

| Columna | Tipo | Nulo | Clave | Por defecto | Notas |
|---|---|---|---|---|---|
| id | int unsigned | NO | PRI |  | auto_increment |
| codigo | varchar(10) | NO | UNI |  | p. ej. 2026-II |
| fecha_inicio | date | NO |  |  |  |
| fecha_fin | date | NO |  |  |  |

### procedimiento_tipos_usuario

| Columna | Tipo | Nulo | Clave | Por defecto | Notas |
|---|---|---|---|---|---|
| procedimiento_codigo | varchar(12) | NO | PRI |  | → procedimientos.codigo |
| tipo_usuario | enum('ESTUDIANTE','EGRESADO','DOCENTE','ADMINISTRATIVO','EXTERNO') | NO | PRI |  |  |

### procedimientos

| Columna | Tipo | Nulo | Clave | Por defecto | Notas |
|---|---|---|---|---|---|
| codigo | varchar(12) | NO | PRI |  |  |
| seccion | enum('PA','SE') | NO |  |  |  |
| pagina | varchar(20) | YES |  |  |  |
| nombre | varchar(250) | NO |  |  |  |
| descripcion | text | NO |  |  |  |
| tipo_tasa | enum('fixed','variable','free') | NO |  |  |  |
| tasa_base | decimal(10,2) | NO |  | 0.00 |  |
| etiqueta_tasa | varchar(200) | YES |  |  |  |
| cantidad_max | smallint unsigned | NO |  | 20 |  |
| plazo_dias | smallint unsigned | NO |  |  |  |
| calificacion | enum('Automática','SAP','SAN') | NO |  |  |  |
| presenta_en | varchar(200) | NO |  |  | Texto oficial del TUPA |
| presenta_dep_id | int unsigned | NO | MUL |  | → dependencias.id |
| aprueba_en | varchar(200) | NO |  |  | Texto oficial del TUPA |
| aprueba_modo | enum('DECANATO','DEPENDENCIA') | NO |  |  |  |
| aprueba_dep_id | int unsigned | YES | MUL |  | → dependencias.id |
| apelacion_en | varchar(200) | YES |  |  |  |
| nota_condicional | text | YES |  |  |  |
| activo | tinyint(1) | NO | MUL | 1 |  |

### recibos_pago

| Columna | Tipo | Nulo | Clave | Por defecto | Notas |
|---|---|---|---|---|---|
| numero | varchar(40) | NO | PRI |  |  |
| monto | decimal(10,2) | NO |  |  |  |
| concepto | varchar(150) | YES |  |  |  |
| fecha | date | NO |  |  |  |
| estado | enum('ACTIVO','USADO','ANULADO') | NO |  | ACTIVO |  |
| expediente_id | bigint unsigned | YES | MUL |  | → expedientes.id |

### recursos

| Columna | Tipo | Nulo | Clave | Por defecto | Notas |
|---|---|---|---|---|---|
| id | bigint unsigned | NO | PRI |  | auto_increment |
| expediente_id | bigint unsigned | NO | MUL |  | → expedientes.id |
| tipo | varchar(80) | NO |  |  |  |
| fundamento | text | NO |  |  |  |
| fecha | datetime(3) | NO |  |  |  |

### requisito_archivos

| Columna | Tipo | Nulo | Clave | Por defecto | Notas |
|---|---|---|---|---|---|
| id | bigint unsigned | NO | PRI |  | auto_increment |
| expediente_requisito_id | bigint unsigned | NO | MUL |  | → expediente_requisitos.id |
| version | smallint unsigned | NO |  |  |  |
| ruta | varchar(300) | NO |  |  |  |
| nombre_original | varchar(200) | NO |  |  |  |
| mime | varchar(60) | NO |  |  |  |
| size_bytes | int unsigned | NO |  |  |  |
| subido_por | bigint unsigned | YES | MUL |  | → usuarios.id |
| creado | datetime(3) | NO |  |  |  |

### requisitos

| Columna | Tipo | Nulo | Clave | Por defecto | Notas |
|---|---|---|---|---|---|
| id | int unsigned | NO | PRI |  | auto_increment |
| procedimiento_codigo | varchar(12) | NO | MUL |  | → procedimientos.codigo |
| clave | varchar(10) | NO |  |  |  |
| orden | tinyint unsigned | NO |  |  |  |
| nombre | varchar(250) | NO |  |  |  |
| tipo | enum('fut','file','internal','photo','payment') | NO |  |  |  |

### roles

| Columna | Tipo | Nulo | Clave | Por defecto | Notas |
|---|---|---|---|---|---|
| id | tinyint unsigned | NO | PRI |  | auto_increment |
| codigo | varchar(20) | NO | UNI |  |  |
| descripcion | varchar(120) | NO |  |  |  |

### secuencias

| Columna | Tipo | Nulo | Clave | Por defecto | Notas |
|---|---|---|---|---|---|
| nombre | varchar(20) | NO | PRI |  |  |
| valor | int unsigned | NO |  |  |  |

### sedes

| Columna | Tipo | Nulo | Clave | Por defecto | Notas |
|---|---|---|---|---|---|
| id | int unsigned | NO | PRI |  | auto_increment |
| nombre | varchar(80) | NO | UNI |  |  |
| activo | tinyint(1) | NO |  | 1 |  |

### tipos_documento

| Columna | Tipo | Nulo | Clave | Por defecto | Notas |
|---|---|---|---|---|---|
| id | tinyint unsigned | NO | PRI |  | auto_increment |
| nombre | varchar(40) | NO | UNI |  |  |

### usuarios

| Columna | Tipo | Nulo | Clave | Por defecto | Notas |
|---|---|---|---|---|---|
| id | bigint unsigned | NO | PRI |  | auto_increment |
| codigo | varchar(40) | NO | UNI |  | Código universitario o usuario interno |
| tipo_documento_id | tinyint unsigned | YES | MUL |  | → tipos_documento.id |
| documento | varchar(20) | YES | MUL |  |  |
| nombres | varchar(150) | NO |  |  |  |
| correo | varchar(120) | NO |  |  |  |
| telefono | varchar(20) | YES |  |  |  |
| rol_id | tinyint unsigned | NO | MUL |  | → roles.id |
| tipo_usuario | enum('ESTUDIANTE','EGRESADO','DOCENTE','ADMINISTRATIVO','EXTERNO') | NO |  |  |  |
| facultad_id | int unsigned | YES | MUL |  | → facultades.id |
| escuela_id | int unsigned | YES | MUL |  | → escuelas.id |
| dependencia_id | int unsigned | YES | MUL |  | → dependencias.id · Solo operadores: su bandeja |
| matricula_vigente | tinyint(1) | NO |  | 0 |  |
| password_hash | char(60) | NO |  |  |  |
| activo | tinyint(1) | NO |  | 1 |  |

## Índices secundarios

| Tabla | Índice | Único | Columnas |
|---|---|---|---|
| auditoria | ix_auditoria_entidad | no | entidad,entidad_id |
| auditoria | ix_auditoria_usuario | no | usuario,fecha |
| correos_salida | ix_correos_estado | no | estado,id |
| dependencias | fk_dependencias_facultad | no | facultad_id |
| dependencias | uq_dependencias_nombre | sí | nombre |
| escuelas | uq_escuelas_fac_nombre | sí | facultad_id,nombre |
| estado_log | ix_estadolog_exp | no | expediente_id,fecha |
| expediente_requisitos | uq_expreq_exp_clave | sí | expediente_id,clave |
| expedientes | fk_exp_origen | no | oficina_origen_id |
| expedientes | fk_exp_recibo | no | recibo_numero |
| expedientes | fk_exp_sede | no | sede_id |
| expedientes | ix_exp_alertas | no | estado,alerta_por_vencer,alerta_vencido |
| expedientes | ix_exp_oficina_estado | no | oficina_actual_id,estado |
| expedientes | ix_exp_periodo | no | periodo_id |
| expedientes | ix_exp_procedimiento | no | procedimiento_codigo |
| expedientes | ix_exp_solicitante_fecha | no | solicitante_id,fecha_registro |
| expedientes | uq_expedientes_nro | sí | nro_exp |
| facultades | uq_facultades_nombre | sí | nombre |
| historial | ix_historial_exp | no | expediente_id,id |
| notificaciones | fk_notif_exp | no | expediente_id |
| notificaciones | ix_notif_usuario_leido | no | usuario_id,leido,fecha |
| periodos_academicos | uq_periodos_codigo | sí | codigo |
| procedimientos | fk_proc_aprueba | no | aprueba_dep_id |
| procedimientos | fk_proc_presenta | no | presenta_dep_id |
| procedimientos | ix_proc_filtros | no | activo,seccion,calificacion |
| recibos_pago | fk_recibos_expediente | no | expediente_id |
| recursos | fk_recursos_exp | no | expediente_id |
| requisito_archivos | fk_reqarch_user | no | subido_por |
| requisito_archivos | uq_reqarch_version | sí | expediente_requisito_id,version |
| requisitos | uq_requisitos_proc_clave | sí | procedimiento_codigo,clave |
| roles | uq_roles_codigo | sí | codigo |
| sedes | uq_sedes_nombre | sí | nombre |
| tipos_documento | uq_tipos_documento_nombre | sí | nombre |
| usuarios | fk_usuarios_dependencia | no | dependencia_id |
| usuarios | fk_usuarios_escuela | no | escuela_id |
| usuarios | fk_usuarios_facultad | no | facultad_id |
| usuarios | fk_usuarios_rol | no | rol_id |
| usuarios | fk_usuarios_tipodoc | no | tipo_documento_id |
| usuarios | ix_usuarios_documento | no | documento |
| usuarios | uq_usuarios_codigo | sí | codigo |

## Vistas

- `v_bandeja_priorizada`
- `v_catalogo_tupa`
- `v_expedientes_base`
- `v_expedientes_dias`
- `v_seguimiento`

## Funciones y procedimientos almacenados

- función `fn_auditoria_canon`
- función `fn_calcular_tasa`
- función `fn_dias_habiles`
- función `fn_dia_lima`
- función `fn_etiqueta_oficina`
- función `fn_periodo_de`
- función `fn_semaforo`
- procedimiento `sp_asegurar_operador`
- procedimiento `sp_auditar`
- procedimiento `sp_auditoria_verificar`
- procedimiento `sp_derivar_expediente`
- procedimiento `sp_emitir_expediente`
- procedimiento `sp_historial`
- procedimiento `sp_notificar`
- procedimiento `sp_notificar_dependencia`
- procedimiento `sp_observar_expediente`
- procedimiento `sp_registrar_expediente`
- procedimiento `sp_registrar_recurso`
- procedimiento `sp_reporte_por_dependencia`
- procedimiento `sp_reporte_resumen`
- procedimiento `sp_revisar_plazos`
- procedimiento `sp_subsanar_requisito`
- procedimiento `sp_validar_nombre_maestro`
- procedimiento `sp_validar_requisito`
- procedimiento `sp_verificar_recibo`
- procedimiento `sp_verificar_y_usar_recibo`

## Triggers

| Trigger | Tabla | Momento | Evento |
|---|---|---|---|
| trg_auditoria_no_delete | auditoria | BEFORE | DELETE |
| trg_auditoria_no_update | auditoria | BEFORE | UPDATE |
| trg_dependencias_bi | dependencias | BEFORE | INSERT |
| trg_dependencias_bu | dependencias | BEFORE | UPDATE |
| trg_escuelas_bi | escuelas | BEFORE | INSERT |
| trg_escuelas_bu | escuelas | BEFORE | UPDATE |
| trg_expedientes_estado | expedientes | AFTER | UPDATE |
| trg_facultades_bi | facultades | BEFORE | INSERT |
| trg_facultades_bu | facultades | BEFORE | UPDATE |
| trg_recibos_no_reuso | recibos_pago | BEFORE | UPDATE |
