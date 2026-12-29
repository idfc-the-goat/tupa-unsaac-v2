-- =====================================================================================
-- PLADDES v3.0 · Esquema relacional (MySQL 8 · InnoDB · utf8mb4)            Guías 09 y 10
-- Normalizado hasta 3FN. Ver docs/01-modelo-datos.md para el DER y el diccionario.
-- =====================================================================================
SET NAMES utf8mb4;

-- ---------- Catálogos institucionales (RNF-02) ----------
CREATE TABLE facultades (
  id      INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre  VARCHAR(150) NOT NULL,
  sigla   VARCHAR(12)  NULL,
  activo  TINYINT(1)   NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_facultades_nombre (nombre),
  CONSTRAINT ck_facultades_nombre CHECK (CHAR_LENGTH(nombre) >= 5)
) ENGINE=InnoDB;

CREATE TABLE escuelas (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  facultad_id  INT UNSIGNED NOT NULL,
  nombre       VARCHAR(150) NOT NULL,
  activo       TINYINT(1)   NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_escuelas_fac_nombre (facultad_id, nombre),
  CONSTRAINT fk_escuelas_facultad FOREIGN KEY (facultad_id) REFERENCES facultades (id),
  CONSTRAINT ck_escuelas_nombre CHECK (CHAR_LENGTH(nombre) >= 5)
) ENGINE=InnoDB;

-- Jerarquía institucional: Facultad -> Decanato / Oficinas (nunca nombres de personas)
CREATE TABLE dependencias (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre       VARCHAR(150) NOT NULL,
  sigla        VARCHAR(12)  NULL,
  etiqueta     VARCHAR(200) NOT NULL COMMENT 'Texto que ve el usuario, p. ej. "UTD - Unidad de Trámite Documentario"',
  tipo         ENUM('CENTRAL','DECANATO','ESCUELA','OFICINA','ORGANO') NOT NULL,
  facultad_id  INT UNSIGNED NULL,
  activo       TINYINT(1)   NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_dependencias_nombre (nombre),
  CONSTRAINT fk_dependencias_facultad FOREIGN KEY (facultad_id) REFERENCES facultades (id),
  CONSTRAINT ck_dependencias_nombre CHECK (CHAR_LENGTH(nombre) >= 5)
) ENGINE=InnoDB;

CREATE TABLE tipos_documento (
  id      TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre  VARCHAR(40) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_tipos_documento_nombre (nombre)
) ENGINE=InnoDB;

CREATE TABLE sedes (
  id      INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre  VARCHAR(80) NOT NULL,
  activo  TINYINT(1)  NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sedes_nombre (nombre)
) ENGINE=InnoDB;

CREATE TABLE periodos_academicos (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  codigo        VARCHAR(10) NOT NULL COMMENT 'p. ej. 2026-II',
  fecha_inicio  DATE NOT NULL,
  fecha_fin     DATE NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_periodos_codigo (codigo),
  CONSTRAINT ck_periodos_rango CHECK (fecha_fin > fecha_inicio)
) ENGINE=InnoDB;

CREATE TABLE feriados (
  fecha        DATE NOT NULL,
  descripcion  VARCHAR(100) NOT NULL,
  PRIMARY KEY (fecha)
) ENGINE=InnoDB;

-- ---------- Seguridad ----------
CREATE TABLE roles (
  id           TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  codigo       VARCHAR(20) NOT NULL,
  descripcion  VARCHAR(120) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_roles_codigo (codigo)
) ENGINE=InnoDB;

CREATE TABLE usuarios (
  id                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  codigo             VARCHAR(40)  NOT NULL COMMENT 'Código universitario o usuario interno',
  tipo_documento_id  TINYINT UNSIGNED NULL,
  documento          VARCHAR(20)  NULL,
  nombres            VARCHAR(150) NOT NULL,
  correo             VARCHAR(120) NOT NULL,
  telefono           VARCHAR(20)  NULL,
  rol_id             TINYINT UNSIGNED NOT NULL,
  tipo_usuario       ENUM('ESTUDIANTE','EGRESADO','DOCENTE','ADMINISTRATIVO','EXTERNO') NOT NULL,
  facultad_id        INT UNSIGNED NULL,
  escuela_id         INT UNSIGNED NULL,
  dependencia_id     INT UNSIGNED NULL COMMENT 'Solo operadores: su bandeja',
  matricula_vigente  TINYINT(1)   NOT NULL DEFAULT 0,
  password_hash      CHAR(60)     NOT NULL,
  activo             TINYINT(1)   NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuarios_codigo (codigo),
  CONSTRAINT fk_usuarios_tipodoc FOREIGN KEY (tipo_documento_id) REFERENCES tipos_documento (id),
  CONSTRAINT fk_usuarios_rol FOREIGN KEY (rol_id) REFERENCES roles (id),
  CONSTRAINT fk_usuarios_facultad FOREIGN KEY (facultad_id) REFERENCES facultades (id),
  CONSTRAINT fk_usuarios_escuela FOREIGN KEY (escuela_id) REFERENCES escuelas (id),
  CONSTRAINT fk_usuarios_dependencia FOREIGN KEY (dependencia_id) REFERENCES dependencias (id)
) ENGINE=InnoDB;

-- ---------- Catálogo TUPA ----------
CREATE TABLE procedimientos (
  codigo            VARCHAR(12)  NOT NULL,
  seccion           ENUM('PA','SE') NOT NULL,
  pagina            VARCHAR(20)  NULL,
  nombre            VARCHAR(250) NOT NULL,
  descripcion       TEXT         NOT NULL,
  tipo_tasa         ENUM('fixed','variable','free') NOT NULL,
  tasa_base         DECIMAL(10,2) NOT NULL DEFAULT 0,
  etiqueta_tasa     VARCHAR(200) NULL,
  cantidad_max      SMALLINT UNSIGNED NOT NULL DEFAULT 20,
  plazo_dias        SMALLINT UNSIGNED NOT NULL,
  calificacion      ENUM('Automática','SAP','SAN') NOT NULL,
  presenta_en       VARCHAR(200) NOT NULL COMMENT 'Texto oficial del TUPA',
  presenta_dep_id   INT UNSIGNED NOT NULL,
  aprueba_en        VARCHAR(200) NOT NULL COMMENT 'Texto oficial del TUPA',
  aprueba_modo      ENUM('DECANATO','DEPENDENCIA') NOT NULL,
  aprueba_dep_id    INT UNSIGNED NULL,
  apelacion_en      VARCHAR(200) NULL,
  nota_condicional  TEXT NULL,
  activo            TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (codigo),
  CONSTRAINT fk_proc_presenta FOREIGN KEY (presenta_dep_id) REFERENCES dependencias (id),
  CONSTRAINT fk_proc_aprueba FOREIGN KEY (aprueba_dep_id) REFERENCES dependencias (id),
  CONSTRAINT ck_proc_nombre CHECK (CHAR_LENGTH(nombre) >= 5),
  CONSTRAINT ck_proc_plazo CHECK (plazo_dias > 0),
  CONSTRAINT ck_proc_tasa CHECK (tasa_base >= 0 AND (tipo_tasa = 'free' OR tasa_base > 0)),
  CONSTRAINT ck_proc_aprueba CHECK (aprueba_modo <> 'DEPENDENCIA' OR aprueba_dep_id IS NOT NULL)
) ENGINE=InnoDB;

-- 3FN: la lista de tipos de usuario habilitados es una relación N:M, no un campo JSON
CREATE TABLE procedimiento_tipos_usuario (
  procedimiento_codigo  VARCHAR(12) NOT NULL,
  tipo_usuario          ENUM('ESTUDIANTE','EGRESADO','DOCENTE','ADMINISTRATIVO','EXTERNO') NOT NULL,
  PRIMARY KEY (procedimiento_codigo, tipo_usuario),
  CONSTRAINT fk_ptu_proc FOREIGN KEY (procedimiento_codigo) REFERENCES procedimientos (codigo) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE requisitos (
  id                    INT UNSIGNED NOT NULL AUTO_INCREMENT,
  procedimiento_codigo  VARCHAR(12) NOT NULL,
  clave                 VARCHAR(10) NOT NULL,
  orden                 TINYINT UNSIGNED NOT NULL,
  nombre                VARCHAR(250) NOT NULL,
  tipo                  ENUM('fut','file','internal','photo','payment') NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_requisitos_proc_clave (procedimiento_codigo, clave),
  CONSTRAINT fk_requisitos_proc FOREIGN KEY (procedimiento_codigo) REFERENCES procedimientos (codigo) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------- Pagos ----------
CREATE TABLE recibos_pago (
  numero         VARCHAR(40)  NOT NULL,
  monto          DECIMAL(10,2) NOT NULL,
  concepto       VARCHAR(150) NULL,
  fecha          DATE NOT NULL,
  estado         ENUM('ACTIVO','USADO','ANULADO') NOT NULL DEFAULT 'ACTIVO',
  expediente_id  BIGINT UNSIGNED NULL,
  PRIMARY KEY (numero),
  CONSTRAINT ck_recibos_monto CHECK (monto >= 0)
) ENGINE=InnoDB;

-- ---------- Expedientes ----------
CREATE TABLE secuencias (
  nombre  VARCHAR(20) NOT NULL,
  valor   INT UNSIGNED NOT NULL,
  PRIMARY KEY (nombre)
) ENGINE=InnoDB;

CREATE TABLE expedientes (
  id                    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nro_exp               CHAR(8) NOT NULL COMMENT 'AA + correlativo de 6 dígitos',
  fecha_registro        DATETIME(3) NOT NULL COMMENT 'UTC',
  periodo_id            INT UNSIGNED NULL,
  procedimiento_codigo  VARCHAR(12) NOT NULL,
  solicitante_id        BIGINT UNSIGNED NOT NULL,
  sede_id               INT UNSIGNED NOT NULL,
  oficina_origen_id     INT UNSIGNED NOT NULL,
  oficina_actual_id     INT UNSIGNED NOT NULL,
  asunto                VARCHAR(300) NOT NULL,
  cantidad              SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  monto                 DECIMAL(10,2) NOT NULL DEFAULT 0,
  recibo_numero         VARCHAR(40) NULL,
  plazo_max_dias        SMALLINT UNSIGNED NOT NULL COMMENT 'Copia del plazo TUPA al registrar (snapshot)',
  calificacion          ENUM('Automática','SAP','SAN') NOT NULL,
  estado                ENUM('EN EVALUACIÓN','OBSERVADO','EMITIDO') NOT NULL,
  stage_index           TINYINT UNSIGNED NOT NULL,
  observacion           TEXT NULL,
  fecha_observacion     DATETIME(3) NULL COMMENT 'Inicio de la pausa del plazo',
  dias_pausados         INT UNSIGNED NOT NULL DEFAULT 0,
  fecha_fin             DATETIME(3) NULL,
  alerta_por_vencer     TINYINT(1) NOT NULL DEFAULT 0,
  alerta_vencido        TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_expedientes_nro (nro_exp),
  CONSTRAINT fk_exp_periodo FOREIGN KEY (periodo_id) REFERENCES periodos_academicos (id),
  CONSTRAINT fk_exp_proc FOREIGN KEY (procedimiento_codigo) REFERENCES procedimientos (codigo),
  CONSTRAINT fk_exp_solicitante FOREIGN KEY (solicitante_id) REFERENCES usuarios (id),
  CONSTRAINT fk_exp_sede FOREIGN KEY (sede_id) REFERENCES sedes (id),
  CONSTRAINT fk_exp_origen FOREIGN KEY (oficina_origen_id) REFERENCES dependencias (id),
  CONSTRAINT fk_exp_actual FOREIGN KEY (oficina_actual_id) REFERENCES dependencias (id),
  CONSTRAINT fk_exp_recibo FOREIGN KEY (recibo_numero) REFERENCES recibos_pago (numero),
  CONSTRAINT ck_exp_stage CHECK (stage_index BETWEEN 0 AND 4),
  CONSTRAINT ck_exp_asunto CHECK (CHAR_LENGTH(asunto) >= 5)
) ENGINE=InnoDB;

ALTER TABLE recibos_pago
  ADD CONSTRAINT fk_recibos_expediente FOREIGN KEY (expediente_id) REFERENCES expedientes (id);

CREATE TABLE expediente_requisitos (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  expediente_id  BIGINT UNSIGNED NOT NULL,
  clave          VARCHAR(10) NOT NULL,
  nombre         VARCHAR(250) NOT NULL,
  tipo           ENUM('fut','file','internal','photo','payment') NOT NULL,
  estado         ENUM('PENDIENTE','VALIDADO','OBSERVADO') NOT NULL DEFAULT 'PENDIENTE',
  detalle        VARCHAR(250) NULL COMMENT 'Texto de verificación para requisitos sin archivo',
  observacion    TEXT NULL,
  actualizado    DATETIME(3) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_expreq_exp_clave (expediente_id, clave),
  CONSTRAINT fk_expreq_exp FOREIGN KEY (expediente_id) REFERENCES expedientes (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Adjuntos VERSIONADOS: una subsanación agrega la versión n+1 y conserva la anterior (evidencia)
CREATE TABLE requisito_archivos (
  id                      BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  expediente_requisito_id BIGINT UNSIGNED NOT NULL,
  version                 SMALLINT UNSIGNED NOT NULL,
  ruta                    VARCHAR(300) NOT NULL,
  nombre_original         VARCHAR(200) NOT NULL,
  mime                    VARCHAR(60)  NOT NULL,
  size_bytes              INT UNSIGNED NOT NULL,
  subido_por              BIGINT UNSIGNED NULL,
  creado                  DATETIME(3) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_reqarch_version (expediente_requisito_id, version),
  CONSTRAINT fk_reqarch_req FOREIGN KEY (expediente_requisito_id) REFERENCES expediente_requisitos (id) ON DELETE CASCADE,
  CONSTRAINT fk_reqarch_user FOREIGN KEY (subido_por) REFERENCES usuarios (id)
) ENGINE=InnoDB;

CREATE TABLE historial (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  expediente_id  BIGINT UNSIGNED NOT NULL,
  fecha          DATETIME(3) NOT NULL,
  oficina        VARCHAR(200) NOT NULL,
  detalle        TEXT NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_historial_exp FOREIGN KEY (expediente_id) REFERENCES expedientes (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE estado_log (
  id               BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  expediente_id    BIGINT UNSIGNED NOT NULL,
  estado_anterior  VARCHAR(20) NOT NULL,
  estado_nuevo     VARCHAR(20) NOT NULL,
  fecha            DATETIME(3) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_estadolog_exp FOREIGN KEY (expediente_id) REFERENCES expedientes (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE recursos (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  expediente_id  BIGINT UNSIGNED NOT NULL,
  tipo           VARCHAR(80) NOT NULL,
  fundamento     TEXT NOT NULL,
  fecha          DATETIME(3) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_recursos_exp FOREIGN KEY (expediente_id) REFERENCES expedientes (id)
) ENGINE=InnoDB;

-- ---------- Notificaciones y correo (RF-07) ----------
CREATE TABLE notificaciones (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id     BIGINT UNSIGNED NOT NULL,
  expediente_id  BIGINT UNSIGNED NULL,
  tipo           VARCHAR(30)  NOT NULL,
  titulo         VARCHAR(250) NOT NULL,
  mensaje        TEXT NOT NULL,
  leido          TINYINT(1) NOT NULL DEFAULT 0,
  fecha          DATETIME(3) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_notif_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id),
  CONSTRAINT fk_notif_exp FOREIGN KEY (expediente_id) REFERENCES expedientes (id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE correos_salida (
  id      BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  para    VARCHAR(120) NOT NULL,
  asunto  VARCHAR(250) NOT NULL,
  cuerpo  TEXT NOT NULL,
  estado  ENUM('PENDIENTE','ENVIADO','SIMULADO','ERROR') NOT NULL DEFAULT 'PENDIENTE',
  error   VARCHAR(300) NULL,
  fecha   DATETIME(3) NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

-- ---------- Auditoría inmutable con cadena de hashes (RNF-03) ----------
CREATE TABLE auditoria (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  fecha       DATETIME(3) NOT NULL,
  usuario_id  BIGINT UNSIGNED NULL,
  usuario     VARCHAR(40)  NOT NULL,
  accion      VARCHAR(40)  NOT NULL,
  entidad     VARCHAR(40)  NOT NULL,
  entidad_id  VARCHAR(40)  NULL,
  ip          VARCHAR(45)  NULL,
  datos       JSON NULL,
  prev_hash   CHAR(64) NOT NULL,
  hash        CHAR(64) NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

CREATE TABLE auditoria_cabeza (
  id           TINYINT UNSIGNED NOT NULL,
  ultimo_hash  CHAR(64) NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB;
INSERT INTO auditoria_cabeza (id, ultimo_hash) VALUES (1, 'GENESIS');
