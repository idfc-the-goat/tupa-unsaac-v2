-- GENERADO por database/tools/build-seed.js — no editar a mano.
-- DATOS DE DEMOSTRACIÓN (usuarios, recibos, expedientes). DNIs y recibos FICTICIOS. Omitir en producción con SKIP_DEMO=true.
SET NAMES utf8mb4;

INSERT INTO usuarios (id, codigo, tipo_documento_id, documento, nombres, correo, rol_id, tipo_usuario, facultad_id, escuela_id, dependencia_id, matricula_vigente, password_hash) VALUES
  (1, 'DEMO001', 1, '70000001', 'LLACTAHUAMANI AYALA, ADRIEL ALFREDO', 'demo001@example.invalid', 1, 'ESTUDIANTE', 1, 1, NULL, 1, '$2b$10$aNhsUbLFZfXRpxFJw/uncOuOMw049qD/PovLygbm2GyXzpsfIpFk6'),
  (2, 'DEMO002', 1, '70000002', 'AYTE NOA, ALVARO ALONSO', 'demo002@example.invalid', 1, 'ESTUDIANTE', 1, 1, NULL, 1, '$2b$10$aNhsUbLFZfXRpxFJw/uncOuOMw049qD/PovLygbm2GyXzpsfIpFk6'),
  (3, 'DEMO003', 1, '70000003', 'SUCA HILARES, GABRIEL CALEB', 'demo003@example.invalid', 1, 'ESTUDIANTE', 1, 1, NULL, 1, '$2b$10$aNhsUbLFZfXRpxFJw/uncOuOMw049qD/PovLygbm2GyXzpsfIpFk6'),
  (4, 'utd01', 1, NULL, 'Mesa de Partes UTD', 'utd@unsaac.edu.pe', 2, 'ADMINISTRATIVO', NULL, NULL, 1, 0, '$2b$10$aNhsUbLFZfXRpxFJw/uncOuOMw049qD/PovLygbm2GyXzpsfIpFk6'),
  (5, 'decano.fieeim', 1, NULL, 'Decanato FIEEIM', 'decanato.fieeim@unsaac.edu.pe', 2, 'ADMINISTRATIVO', NULL, NULL, 2, 0, '$2b$10$aNhsUbLFZfXRpxFJw/uncOuOMw049qD/PovLygbm2GyXzpsfIpFk6'),
  (6, 'cc01', 1, NULL, 'Centro de Cómputo', 'computo@unsaac.edu.pe', 2, 'ADMINISTRATIVO', NULL, NULL, 7, 0, '$2b$10$aNhsUbLFZfXRpxFJw/uncOuOMw049qD/PovLygbm2GyXzpsfIpFk6'),
  (7, 'drsa01', 1, NULL, 'Registro y Servicios Académicos', 'drsa@unsaac.edu.pe', 2, 'ADMINISTRATIVO', NULL, NULL, 8, 0, '$2b$10$aNhsUbLFZfXRpxFJw/uncOuOMw049qD/PovLygbm2GyXzpsfIpFk6'),
  (8, 'admin', 1, NULL, 'Administrador PLADDES', 'admin.pladdes@unsaac.edu.pe', 3, 'ADMINISTRATIVO', NULL, NULL, 1, 0, '$2b$10$aNhsUbLFZfXRpxFJw/uncOuOMw049qD/PovLygbm2GyXzpsfIpFk6');

INSERT INTO recibos_pago (numero, monto, concepto, fecha) VALUES
  ('REC-2026-88412', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88413', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88414', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88415', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88416', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88417', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88418', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88419', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88420', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88421', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88422', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88423', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88424', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88425', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88426', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88427', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88428', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88429', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88430', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88431', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88432', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88433', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88434', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88435', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88436', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88437', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88438', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88439', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88440', 500, 'Recibo de demostración', '2026-10-01'),
  ('REC-2026-88441', 500, 'Recibo de demostración', '2026-10-01');

INSERT INTO expedientes (id, nro_exp, fecha_registro, periodo_id, procedimiento_codigo, solicitante_id, sede_id, oficina_origen_id, oficina_actual_id, asunto, cantidad, monto, plazo_max_dias, calificacion, estado, stage_index, observacion, fecha_observacion, alerta_por_vencer, alerta_vencido) VALUES
  (1, '26042239', '2026-05-05 22:13:00.000', 1, 'SE510073ED', 1, 1, 1, 2, 'CONSTANCIA DE TERCIO, QUINTO Y DÉCIMO SUPERIOR', 1, 15, 3, 'Automática', 'EN EVALUACIÓN', 2, NULL, NULL, 1, 1),
  (2, '26015875', '2026-02-20 14:30:00.000', 1, 'SE5100E38E', 1, 1, 1, 7, 'ACTUALIZACIÓN DE CÓDIGO CICLO I (SOLICITUD VALORADA 15869)', 1, 12, 5, 'Automática', 'OBSERVADO', 3, 'El archivo adjunto de la Ficha de Matrícula presenta baja resolución en el sello. Por favor adjunte el PDF digital descargado del sistema académico para proceder con la emisión.', '2026-10-25 21:40:00.000', 0, 0),
  (3, '26089104', '2026-10-25 15:15:00.000', 2, 'PA5100AFC2', 2, 1, 1, 2, 'MATRÍCULA EN 02 CURSOS DIRIGIDOS SEMESTRE 2026-2', 2, 50, 2, 'SAP', 'EN EVALUACIÓN', 2, NULL, NULL, 0, 0);

INSERT INTO expediente_requisitos (expediente_id, clave, nombre, tipo, estado, observacion, actualizado) VALUES
  (1, 'r1', '1. Solicitud dirigida al Rector (FUT autogenerado)', 'fut', 'VALIDADO', NULL, '2026-05-05 22:13:00.000'),
  (1, 'r2', '2. Informe del Centro de Cómputo del Cuadro de Promedio Aritmético', 'internal', 'VALIDADO', NULL, '2026-05-05 22:13:00.000'),
  (1, 'r3', '3. Comprobante de pago por derecho de constancia (S/ 15.00)', 'payment', 'VALIDADO', NULL, '2026-05-05 22:13:00.000'),
  (2, 'r1', '1. Solicitud dirigida al Rector (FUT autogenerado)', 'fut', 'VALIDADO', NULL, '2026-02-20 14:30:00.000'),
  (2, 'r2', '2. Ficha de Matrícula en PDF digital descargada del sistema académico', 'file', 'OBSERVADO', 'El archivo adjunto de la Ficha de Matrícula presenta baja resolución en el sello. Por favor adjunte el PDF digital descargado del sistema académico para proceder con la emisión.', '2026-02-20 14:30:00.000'),
  (2, 'r3', '3. Comprobante de pago por derecho de rectificación (S/ 12.00)', 'payment', 'VALIDADO', NULL, '2026-02-20 14:30:00.000'),
  (3, 'r1', '1. Solicitud dirigida al Rector (FUT autogenerado)', 'fut', 'VALIDADO', NULL, '2026-10-25 15:15:00.000'),
  (3, 'r2', '2. Ficha de Seguimiento Académico (Verificación interna Centro de Cómputo)', 'internal', 'VALIDADO', NULL, '2026-10-25 15:15:00.000'),
  (3, 'r3', '3. Formato de matrícula de curso dirigido firmado por el Director de Escuela', 'file', 'VALIDADO', NULL, '2026-10-25 15:15:00.000'),
  (3, 'r4', '4. Pago por derecho de curso dirigido (S/ 25.00 por asignatura)', 'payment', 'VALIDADO', NULL, '2026-10-25 15:15:00.000');

INSERT INTO historial (expediente_id, fecha, oficina, detalle) VALUES
  (1, '2026-05-05 22:13:00.000', 'Portal Virtual UNSAAC', 'Registro de Solicitud Valorada N° 42233 por el estudiante (1 folio).'),
  (1, '2026-05-06 13:30:00.000', 'UTD - Unidad de Trámite Documentario', 'Recepción en bandeja UTD. En el sistema anterior (PLADDES v2.0.1) quedó estancado como ''PENDIENTE'' sin alerta de plazo.'),
  (1, '2026-10-26 14:00:00.000', 'Motor de Control TUPA v3.0', 'ALERTA ROJA: Plazo legal de 3 días hábiles (Pág. 120 TUPA) excedido. Priorizado en bandeja de Decanato para emisión inmediata.'),
  (2, '2026-02-20 14:30:00.000', 'Portal Virtual UNSAAC', 'Registro inicial de Solicitud Valorada 15869.'),
  (2, '2026-10-24 16:15:00.000', 'UTD - Unidad de Trámite Documentario', 'Derivado a Dirección de Sistemas de Información según ruta oficial pág. 153 del TUPA.'),
  (2, '2026-10-25 21:40:00.000', 'Dirección de Sistemas de Información', 'OBSERVADO: Se solicita subsanar en línea el documento de respaldo sin perder el N° de expediente.'),
  (3, '2026-10-25 15:15:00.000', 'Portal Virtual UNSAAC', 'Solicitud registrada con validación individual de los 4 requisitos del código PA5100AFC2.'),
  (3, '2026-10-25 16:00:00.000', 'UTD - Unidad de Trámite Documentario', 'Requisitos conformes. Derivado automáticamente al Decanato de la FIEEIM.'),
  (3, '2026-10-26 13:20:00.000', 'Decanato de la Facultad (FIEEIM)', 'En evaluación por el Decano (Día 1 de 2 días hábiles — En plazo legal).');

INSERT INTO secuencias (nombre, valor) VALUES
  ('exp-26', 89104);

INSERT INTO notificaciones (usuario_id, expediente_id, tipo, titulo, mensaje, leido, fecha) VALUES
  (1, 2, 'OBSERVACION', '⚠️ Requisito observado en Exp. N° 26015875 — Subsanación en línea habilitada', 'La Dirección de Sistemas de Información observó el archivo adjunto en tu trámite ''Actualización de Código Ciclo I''. Puedes subir el documento corregido desde aquí sin acudir a ventanilla.', 0, '2026-10-25 21:41:00.000'),
  (1, 1, 'ALERTA_PLAZO', '⏰ Alerta de Plazo TUPA excedido en Exp. N° 26042239 (SE510073ED)', 'Tu trámite ''Constancia de Tercio, Quinto y Décimo Superior'' tiene un plazo legal máximo de 3 días hábiles según la pág. 120 del TUPA. Se ha enviado alerta prioritaria al Decanato.', 0, '2026-10-26 14:00:00.000'),
  (2, 3, 'DERIVACION', '✅ Expediente N° 26089104 derivado automáticamente al Decanato FIEEIM', 'La UTD validó tus 4 requisitos de ''Matrícula en Cursos Dirigidos (PA5100AFC2)''. El trámite se encuentra en el Día 1 de 2 días hábiles (Silencio Administrativo Positivo).', 0, '2026-10-25 16:00:00.000');

CALL sp_auditar(NULL, 'sistema', 'SEED', 'sistema', NULL, NULL, JSON_OBJECT('nota', 'Carga inicial desde prototipo'));
