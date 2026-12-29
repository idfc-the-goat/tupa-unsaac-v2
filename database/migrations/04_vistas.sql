-- =====================================================================================
-- Vistas (Guía 10): seguimiento, bandeja priorizada y catálogo TUPA
-- =====================================================================================
CREATE OR REPLACE VIEW v_expedientes_base AS
SELECT e.id, e.nro_exp, e.fecha_registro, pa.codigo AS periodo,
       e.procedimiento_codigo, p.nombre AS proc_nombre, p.tipo_tasa,
       e.solicitante_id, u.nombres AS sol_nombres, u.codigo AS sol_codigo, u.correo AS sol_correo,
       u.facultad_id, f.nombre AS facultad, s.nombre AS sede,
       e.oficina_origen_id, dor.etiqueta AS oficina_origen,
       e.oficina_actual_id, dac.etiqueta AS oficina_actual,
       e.asunto, e.cantidad, e.monto, e.recibo_numero, e.plazo_max_dias, e.calificacion,
       e.estado, e.stage_index, e.observacion, e.fecha_observacion, e.dias_pausados, e.fecha_fin,
       e.alerta_por_vencer, e.alerta_vencido,
       fn_dias_habiles(e.fecha_registro,
         COALESCE(e.fecha_fin, IF(e.estado = 'OBSERVADO' AND e.fecha_observacion IS NOT NULL, e.fecha_observacion, UTC_TIMESTAMP(3)))
       ) AS dias_brutos
  FROM expedientes e
  JOIN procedimientos p   ON p.codigo = e.procedimiento_codigo
  JOIN usuarios u         ON u.id = e.solicitante_id
  JOIN sedes s            ON s.id = e.sede_id
  JOIN dependencias dor   ON dor.id = e.oficina_origen_id
  JOIN dependencias dac   ON dac.id = e.oficina_actual_id
  LEFT JOIN facultades f  ON f.id = u.facultad_id
  LEFT JOIN periodos_academicos pa ON pa.id = e.periodo_id;

CREATE OR REPLACE VIEW v_expedientes_dias AS
SELECT b.*, GREATEST(0, CAST(b.dias_brutos AS SIGNED) - CAST(b.dias_pausados AS SIGNED)) AS dias_transcurridos
  FROM v_expedientes_base b;

-- Seguimiento (RF-05): días transcurridos/restantes y semáforo calculados en la BD
CREATE OR REPLACE VIEW v_seguimiento AS
SELECT d.*,
       (CAST(d.plazo_max_dias AS SIGNED) - d.dias_transcurridos) AS dias_restantes,
       fn_semaforo(d.estado, d.dias_transcurridos, d.plazo_max_dias) AS semaforo
  FROM v_expedientes_dias d;

-- Bandeja priorizada (RF-08): vencidos primero, luego los más próximos a vencer
CREATE OR REPLACE VIEW v_bandeja_priorizada AS
SELECT s.*,
       (CASE s.semaforo WHEN 'VENCIDO' THEN 0 WHEN 'POR_VENCER' THEN 1 WHEN 'EN_PLAZO' THEN 2 WHEN 'PAUSADO' THEN 3 ELSE 4 END) * 1000
         + GREATEST(0, s.dias_restantes) AS prioridad
  FROM v_seguimiento s;

-- Catálogo TUPA con conteo de requisitos (RF-01)
CREATE OR REPLACE VIEW v_catalogo_tupa AS
SELECT p.codigo, p.seccion, p.nombre, p.tipo_tasa, p.tasa_base, p.plazo_dias, p.calificacion,
       dp.etiqueta AS presenta_dependencia,
       (SELECT COUNT(*) FROM requisitos r WHERE r.procedimiento_codigo = p.codigo) AS total_requisitos,
       (SELECT GROUP_CONCAT(t.tipo_usuario ORDER BY t.tipo_usuario) FROM procedimiento_tipos_usuario t WHERE t.procedimiento_codigo = p.codigo) AS tipos_usuario
  FROM procedimientos p
  JOIN dependencias dp ON dp.id = p.presenta_dep_id
 WHERE p.activo = 1;
