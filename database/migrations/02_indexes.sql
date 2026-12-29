-- =====================================================================================
-- Índices secundarios (Guía 10). Cada uno responde a una consulta concreta del sistema.
-- =====================================================================================
-- "Mis trámites" del solicitante, más recientes primero
CREATE INDEX ix_exp_solicitante_fecha   ON expedientes (solicitante_id, fecha_registro);
-- Bandeja de una oficina filtrada por estado (RF-08)
CREATE INDEX ix_exp_oficina_estado      ON expedientes (oficina_actual_id, estado);
-- Reportes por periodo y por procedimiento (RF-09)
CREATE INDEX ix_exp_periodo             ON expedientes (periodo_id);
CREATE INDEX ix_exp_procedimiento       ON expedientes (procedimiento_codigo);
-- Job de plazos: solo expedientes activos pendientes de alerta
CREATE INDEX ix_exp_alertas             ON expedientes (estado, alerta_por_vencer, alerta_vencido);
-- Línea de tiempo y estados de un expediente
CREATE INDEX ix_historial_exp           ON historial (expediente_id, id);
CREATE INDEX ix_estadolog_exp           ON estado_log (expediente_id, fecha);
-- Campana de notificaciones: no leídas del usuario
CREATE INDEX ix_notif_usuario_leido     ON notificaciones (usuario_id, leido, fecha);
-- Autocompletado por DNI/CE (RF-02)
CREATE INDEX ix_usuarios_documento      ON usuarios (documento);
-- Cola de correo
CREATE INDEX ix_correos_estado          ON correos_salida (estado, id);
-- Consulta de bitácora por entidad
CREATE INDEX ix_auditoria_entidad       ON auditoria (entidad, entidad_id);
CREATE INDEX ix_auditoria_usuario       ON auditoria (usuario, fecha);
-- Catálogo: buscador por sección y calificación
CREATE INDEX ix_proc_filtros            ON procedimientos (activo, seccion, calificacion);
