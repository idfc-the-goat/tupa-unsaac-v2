-- El tipo efectivo sigue siendo EXTERNO hasta que se acredite el vínculo.
ALTER TABLE usuarios
  ADD UNIQUE KEY uq_cuenta_correo (correo),
  ADD UNIQUE KEY uq_cuenta_documento (tipo_documento_id, documento),
  ADD COLUMN tipo_solicitado ENUM('ESTUDIANTE','EGRESADO','DOCENTE','ADMINISTRATIVO','EXTERNO') NULL,
  ADD COLUMN revision ENUM('PENDIENTE','APROBADO','OBSERVADO','RECHAZADO') NULL,
  ADD COLUMN motivo_revision VARCHAR(400) NULL,
  ADD COLUMN recuperacion_hash CHAR(64) NULL,
  ADD COLUMN version_sesion INT UNSIGNED NOT NULL DEFAULT 0,
  ADD INDEX ix_revision (revision, id);
