-- Mantener los identificadores internos y todas las relaciones de las cuentas de ejemplo.
UPDATE usuarios
SET codigo = CONCAT('DEMO00', id),
    correo = CONCAT('demo00', id, '@example.invalid'),
    version_sesion = version_sesion + 1
WHERE tipo_solicitado IS NULL AND tipo_usuario = 'ESTUDIANTE' AND rol_id = 1
  AND (id, codigo, documento, correo) IN (
    (1, '231453', '70000001', '231453@unsaac.edu.pe'),
    (2, '231454', '70000002', '231454@unsaac.edu.pe'),
    (3, '231455', '70000003', '231455@unsaac.edu.pe')
  );
