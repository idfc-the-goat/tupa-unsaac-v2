-- =====================================================================================
-- Procedimientos almacenados (Guía 11)
-- Reglas de negocio ATÓMICAS dentro de MySQL (transacción + SIGNAL). Node valida la entrada y los archivos.
-- Códigos de error personalizados (SQLSTATE 45000):
--   45001 no encontrado (404) · 45002 regla de negocio (422) · 45003 conflicto de estado (409) · 45004 prohibido (403)
-- =====================================================================================
DELIMITER $$

-- ---------------------------------------------------------------- utilitarios ----
CREATE PROCEDURE sp_auditar(IN p_usuario_id BIGINT UNSIGNED, IN p_usuario VARCHAR(40), IN p_accion VARCHAR(40),
    IN p_entidad VARCHAR(40), IN p_entidad_id VARCHAR(40), IN p_ip VARCHAR(45), IN p_datos JSON)
BEGIN
  DECLARE v_prev CHAR(64); DECLARE v_hash CHAR(64); DECLARE v_fecha DATETIME(3);
  SET v_fecha = UTC_TIMESTAMP(3);
  SELECT ultimo_hash INTO v_prev FROM auditoria_cabeza WHERE id = 1 FOR UPDATE;   -- serializa la cadena
  SET v_hash = SHA2(CONCAT(v_prev, '|', fn_auditoria_canon(v_fecha, p_usuario_id, p_usuario, p_accion, p_entidad, p_entidad_id, p_ip, p_datos)), 256);
  INSERT INTO auditoria (fecha, usuario_id, usuario, accion, entidad, entidad_id, ip, datos, prev_hash, hash)
  VALUES (v_fecha, p_usuario_id, IFNULL(p_usuario, 'sistema'), p_accion, p_entidad, p_entidad_id, p_ip, p_datos, v_prev, v_hash);
  UPDATE auditoria_cabeza SET ultimo_hash = v_hash WHERE id = 1;
END$$

CREATE PROCEDURE sp_auditoria_verificar()
BEGIN
  DECLARE done INT DEFAULT 0; DECLARE v_prev CHAR(64) DEFAULT 'GENESIS'; DECLARE v_n INT DEFAULT 0;
  DECLARE v_invalido BIGINT UNSIGNED DEFAULT NULL;
  DECLARE c_id BIGINT UNSIGNED; DECLARE c_fecha DATETIME(3); DECLARE c_uid BIGINT UNSIGNED; DECLARE c_usr VARCHAR(40);
  DECLARE c_accion VARCHAR(40); DECLARE c_ent VARCHAR(40); DECLARE c_eid VARCHAR(40); DECLARE c_ip VARCHAR(45);
  DECLARE c_datos JSON; DECLARE c_prev CHAR(64); DECLARE c_hash CHAR(64);
  DECLARE cur CURSOR FOR SELECT id, fecha, usuario_id, usuario, accion, entidad, entidad_id, ip, datos, prev_hash, hash FROM auditoria ORDER BY id;
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = 1;
  OPEN cur;
  lp: LOOP
    FETCH cur INTO c_id, c_fecha, c_uid, c_usr, c_accion, c_ent, c_eid, c_ip, c_datos, c_prev, c_hash;
    IF done = 1 THEN LEAVE lp; END IF;
    SET v_n = v_n + 1;
    IF c_prev <> v_prev OR c_hash <> SHA2(CONCAT(v_prev, '|', fn_auditoria_canon(c_fecha, c_uid, c_usr, c_accion, c_ent, c_eid, c_ip, c_datos)), 256) THEN
      SET v_invalido = c_id; LEAVE lp;
    END IF;
    SET v_prev = c_hash;
  END LOOP;
  CLOSE cur;
  SELECT (v_invalido IS NULL) AS integra, v_n AS registros, v_invalido AS primerRegistroInvalido;
END$$

CREATE PROCEDURE sp_notificar(IN p_usuario BIGINT UNSIGNED, IN p_exp BIGINT UNSIGNED, IN p_tipo VARCHAR(30),
    IN p_titulo VARCHAR(250), IN p_mensaje TEXT, IN p_correo TINYINT)
BEGIN
  DECLARE v_correo VARCHAR(120) DEFAULT NULL;
  INSERT INTO notificaciones (usuario_id, expediente_id, tipo, titulo, mensaje, leido, fecha)
  VALUES (p_usuario, p_exp, p_tipo, p_titulo, p_mensaje, 0, UTC_TIMESTAMP(3));
  IF p_correo = 1 THEN
    SELECT correo INTO v_correo FROM usuarios WHERE id = p_usuario;
    IF v_correo IS NOT NULL THEN
      INSERT INTO correos_salida (para, asunto, cuerpo, estado, fecha) VALUES (v_correo, p_titulo, p_mensaje, 'PENDIENTE', UTC_TIMESTAMP(3));
    END IF;
  END IF;
END$$

-- Avisa a los operadores de una dependencia
CREATE PROCEDURE sp_notificar_dependencia(IN p_dep INT UNSIGNED, IN p_exp BIGINT UNSIGNED, IN p_tipo VARCHAR(30),
    IN p_titulo VARCHAR(250), IN p_mensaje TEXT, IN p_correo TINYINT)
BEGIN
  INSERT INTO notificaciones (usuario_id, expediente_id, tipo, titulo, mensaje, leido, fecha)
  SELECT u.id, p_exp, p_tipo, p_titulo, p_mensaje, 0, UTC_TIMESTAMP(3)
    FROM usuarios u JOIN roles r ON r.id = u.rol_id
   WHERE r.codigo = 'OPERADOR' AND u.dependencia_id = p_dep AND u.activo = 1;
  IF p_correo = 1 THEN
    INSERT INTO correos_salida (para, asunto, cuerpo, estado, fecha)
    SELECT u.correo, p_titulo, p_mensaje, 'PENDIENTE', UTC_TIMESTAMP(3)
      FROM usuarios u JOIN roles r ON r.id = u.rol_id
     WHERE r.codigo = 'OPERADOR' AND u.dependencia_id = p_dep AND u.activo = 1;
  END IF;
END$$

CREATE PROCEDURE sp_historial(IN p_exp BIGINT UNSIGNED, IN p_oficina VARCHAR(200), IN p_detalle TEXT)
BEGIN
  INSERT INTO historial (expediente_id, fecha, oficina, detalle) VALUES (p_exp, UTC_TIMESTAMP(3), p_oficina, p_detalle);
END$$

-- Solo el ADMIN o el OPERADOR de la bandeja donde está el expediente pueden actuar sobre él
CREATE PROCEDURE sp_asegurar_operador(IN p_exp BIGINT UNSIGNED, IN p_actor BIGINT UNSIGNED)
BEGIN
  DECLARE v_rol VARCHAR(20) DEFAULT NULL; DECLARE v_dep INT UNSIGNED DEFAULT NULL; DECLARE v_actual INT UNSIGNED DEFAULT NULL;
  SELECT r.codigo, u.dependencia_id INTO v_rol, v_dep FROM usuarios u JOIN roles r ON r.id = u.rol_id WHERE u.id = p_actor AND u.activo = 1;
  IF v_rol IS NULL OR v_rol NOT IN ('OPERADOR', 'ADMIN') THEN
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45004, MESSAGE_TEXT = 'No tienes permiso para esta acción';
  END IF;
  IF v_rol = 'OPERADOR' THEN
    SELECT oficina_actual_id INTO v_actual FROM expedientes WHERE id = p_exp;
    IF v_dep IS NULL OR v_actual <> v_dep THEN
      SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45004, MESSAGE_TEXT = 'El expediente no está en tu bandeja (otra oficina lo tiene asignado)';
    END IF;
  END IF;
END$$

-- ---------------------------------------------------------------- pagos (RF-04) ----
CREATE PROCEDURE sp_verificar_recibo(IN p_numero VARCHAR(40), IN p_requerido DECIMAL(10,2))
BEGIN
  DECLARE v_estado VARCHAR(10) DEFAULT NULL; DECLARE v_monto DECIMAL(10,2) DEFAULT NULL;
  SELECT estado, monto INTO v_estado, v_monto FROM recibos_pago WHERE numero = UPPER(TRIM(p_numero));
  SELECT
    (v_estado = 'ACTIVO' AND v_monto >= p_requerido) AS ok,
    CASE WHEN v_estado IS NULL THEN 'El recibo de caja no existe.'
         WHEN v_estado = 'ANULADO' THEN 'El recibo está anulado.'
         WHEN v_estado = 'USADO' THEN 'El recibo ya fue utilizado en otro expediente.'
         WHEN v_monto < p_requerido THEN CONCAT('El monto del recibo (S/ ', FORMAT(v_monto, 2), ') no cubre la tasa (S/ ', FORMAT(p_requerido, 2), ').')
         ELSE NULL END AS motivo,
    v_monto AS montoRecibo, p_requerido AS montoRequerido;
END$$

-- Verifica Y consume el recibo con bloqueo de fila: dos expedientes no pueden usar el mismo recibo.
CREATE PROCEDURE sp_verificar_y_usar_recibo(IN p_numero VARCHAR(40), IN p_requerido DECIMAL(10,2), IN p_exp BIGINT UNSIGNED)
BEGIN
  DECLARE v_msg VARCHAR(255);
  DECLARE v_estado VARCHAR(10) DEFAULT NULL; DECLARE v_monto DECIMAL(10,2) DEFAULT NULL;
  SELECT estado, monto INTO v_estado, v_monto FROM recibos_pago WHERE numero = UPPER(TRIM(p_numero)) FOR UPDATE;
  IF v_estado IS NULL THEN SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45002, MESSAGE_TEXT = 'El recibo de caja no existe.'; END IF;
  IF v_estado = 'ANULADO' THEN SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45002, MESSAGE_TEXT = 'El recibo está anulado.'; END IF;
  IF v_estado = 'USADO' THEN SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45002, MESSAGE_TEXT = 'El recibo ya fue utilizado en otro expediente.'; END IF;
  IF v_monto < p_requerido THEN
    SET v_msg = CONCAT('El monto del recibo (S/ ', FORMAT(v_monto, 2), ') no cubre la tasa (S/ ', FORMAT(p_requerido, 2), ').');
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45002, MESSAGE_TEXT = v_msg;
  END IF;
  UPDATE recibos_pago SET estado = 'USADO', expediente_id = p_exp WHERE numero = UPPER(TRIM(p_numero));
END$$

-- ---------------------------------------------------------------- registro (RF-03) ----
-- p_requisitos: [{"clave":"r1","estado":"VALIDADO","detalle":"..","ruta":"..","nombre":"..","mime":"..","size":123}, ...]
CREATE PROCEDURE sp_registrar_expediente(IN p_usuario BIGINT UNSIGNED, IN p_procedimiento VARCHAR(12), IN p_asunto VARCHAR(300),
    IN p_sede VARCHAR(80), IN p_cantidad INT, IN p_recibo VARCHAR(40), IN p_requisitos JSON, IN p_ip VARCHAR(45))
BEGIN
  DECLARE v_msg VARCHAR(255);
  DECLARE v_rol VARCHAR(20) DEFAULT NULL; DECLARE v_codigo VARCHAR(40); DECLARE v_tipo_usuario VARCHAR(20); DECLARE v_facultad INT UNSIGNED;
  DECLARE v_proc_nombre VARCHAR(250) DEFAULT NULL; DECLARE v_plazo SMALLINT UNSIGNED; DECLARE v_calif VARCHAR(20); DECLARE v_tipo_tasa VARCHAR(10);
  DECLARE v_cant_max SMALLINT UNSIGNED; DECLARE v_presenta INT UNSIGNED; DECLARE v_modo VARCHAR(20); DECLARE v_aprueba INT UNSIGNED;
  DECLARE v_destino INT UNSIGNED DEFAULT NULL; DECLARE v_sede INT UNSIGNED DEFAULT NULL; DECLARE v_monto DECIMAL(10,2);
  DECLARE v_seq INT UNSIGNED; DECLARE v_yy CHAR(2); DECLARE v_nro CHAR(8); DECLARE v_id BIGINT UNSIGNED; DECLARE v_ahora DATETIME(3);
  DECLARE v_falta VARCHAR(10) DEFAULT NULL; DECLARE v_etq_origen VARCHAR(200); DECLARE v_etq_destino VARCHAR(200);
  DECLARE v_nreq INT; DECLARE v_pago INT;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; RESIGNAL; END;

  SELECT r.codigo, u.codigo, u.tipo_usuario, u.facultad_id INTO v_rol, v_codigo, v_tipo_usuario, v_facultad
    FROM usuarios u JOIN roles r ON r.id = u.rol_id WHERE u.id = p_usuario AND u.activo = 1;
  IF v_rol IS NULL THEN SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45001, MESSAGE_TEXT = 'Usuario inexistente o inactivo'; END IF;
  IF v_rol <> 'SOLICITANTE' THEN SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45004, MESSAGE_TEXT = 'Solo un solicitante puede registrar trámites'; END IF;

  SELECT nombre, plazo_dias, calificacion, tipo_tasa, cantidad_max, presenta_dep_id, aprueba_modo, aprueba_dep_id
    INTO v_proc_nombre, v_plazo, v_calif, v_tipo_tasa, v_cant_max, v_presenta, v_modo, v_aprueba
    FROM procedimientos WHERE codigo = p_procedimiento AND activo = 1;
  IF v_proc_nombre IS NULL THEN
    SET v_msg = CONCAT('El procedimiento ', p_procedimiento, ' no existe o no está vigente');
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45001, MESSAGE_TEXT = v_msg;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM procedimiento_tipos_usuario WHERE procedimiento_codigo = p_procedimiento AND tipo_usuario = v_tipo_usuario) THEN
    SET v_msg = CONCAT('Este procedimiento no está habilitado para usuarios tipo ', v_tipo_usuario, '.');
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45002, MESSAGE_TEXT = v_msg;
  END IF;

  SET p_cantidad = IFNULL(p_cantidad, 1);
  IF p_cantidad < 1 THEN SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45002, MESSAGE_TEXT = 'La cantidad debe ser al menos 1.'; END IF;
  IF v_tipo_tasa <> 'variable' AND p_cantidad <> 1 THEN SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45002, MESSAGE_TEXT = 'Este procedimiento no admite cantidades.'; END IF;
  IF p_cantidad > v_cant_max THEN
    SET v_msg = CONCAT('La cantidad máxima para este procedimiento es ', v_cant_max, '.');
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45002, MESSAGE_TEXT = v_msg;
  END IF;
  SET v_monto = fn_calcular_tasa(p_procedimiento, p_cantidad);

  SELECT id INTO v_sede FROM sedes WHERE nombre = p_sede AND activo = 1;
  IF v_sede IS NULL THEN SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45002, MESSAGE_TEXT = 'La sede indicada no existe.'; END IF;

  -- Unidad que resuelve: Decanato de la facultad del solicitante o la dependencia fija del TUPA
  IF v_modo = 'DEPENDENCIA' THEN
    SET v_destino = v_aprueba;
  ELSE
    SELECT id INTO v_destino FROM dependencias WHERE tipo = 'DECANATO' AND facultad_id = v_facultad AND activo = 1 ORDER BY id LIMIT 1;
    IF v_destino IS NULL THEN
      SELECT id INTO v_destino FROM dependencias WHERE facultad_id = v_facultad AND activo = 1 ORDER BY id LIMIT 1;
    END IF;
  END IF;
  IF v_destino IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45002, MESSAGE_TEXT = 'No se pudo determinar la unidad aprobadora: tu perfil no tiene facultad asignada.';
  END IF;

  -- Todos los requisitos del TUPA deben venir en la solicitud
  SELECT r.clave INTO v_falta FROM requisitos r
    LEFT JOIN JSON_TABLE(p_requisitos, '$[*]' COLUMNS (clave VARCHAR(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci PATH '$.clave')) j ON j.clave = r.clave
   WHERE r.procedimiento_codigo = p_procedimiento AND j.clave IS NULL ORDER BY r.orden LIMIT 1;
  IF v_falta IS NOT NULL THEN
    SET v_msg = CONCAT('Falta el requisito ', v_falta);
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45002, MESSAGE_TEXT = v_msg;
  END IF;
  SELECT COUNT(*) INTO v_pago FROM requisitos WHERE procedimiento_codigo = p_procedimiento AND tipo = 'payment';
  IF v_monto > 0 AND v_pago > 0 AND (p_recibo IS NULL OR TRIM(p_recibo) = '') THEN
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45002, MESSAGE_TEXT = 'Ingresa el N° de recibo de Caja UNSAAC.';
  END IF;

  START TRANSACTION;
  SET v_ahora = UTC_TIMESTAMP(3);
  SET v_yy = DATE_FORMAT(fn_dia_lima(v_ahora), '%y');
  INSERT INTO secuencias (nombre, valor) VALUES (CONCAT('exp-', v_yy), 1) ON DUPLICATE KEY UPDATE valor = LAST_INSERT_ID(valor + 1);
  IF ROW_COUNT() = 1 THEN SET v_seq = 1; ELSE SET v_seq = LAST_INSERT_ID(); END IF;
  SET v_nro = CONCAT(v_yy, LPAD(v_seq, 6, '0'));

  INSERT INTO expedientes (nro_exp, fecha_registro, periodo_id, procedimiento_codigo, solicitante_id, sede_id, oficina_origen_id, oficina_actual_id,
                           asunto, cantidad, monto, recibo_numero, plazo_max_dias, calificacion, estado, stage_index)
  VALUES (v_nro, v_ahora, fn_periodo_de(v_ahora), p_procedimiento, p_usuario, v_sede, v_presenta, v_destino,
          p_asunto, p_cantidad, v_monto, NULL, v_plazo, v_calif, 'EN EVALUACIÓN', 2);
  SET v_id = LAST_INSERT_ID();

  IF v_monto > 0 AND v_pago > 0 THEN
    CALL sp_verificar_y_usar_recibo(p_recibo, v_monto, v_id);
    UPDATE expedientes SET recibo_numero = UPPER(TRIM(p_recibo)) WHERE id = v_id;
  END IF;

  INSERT INTO expediente_requisitos (expediente_id, clave, nombre, tipo, estado, detalle, actualizado)
  SELECT v_id, r.clave, r.nombre, r.tipo, IFNULL(j.estado, 'VALIDADO'), j.detalle, v_ahora
    FROM requisitos r
    JOIN JSON_TABLE(p_requisitos, '$[*]' COLUMNS (
           clave   VARCHAR(10)  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci PATH '$.clave',
           estado  VARCHAR(12)  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci PATH '$.estado',
           detalle VARCHAR(250) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci PATH '$.detalle')) j ON j.clave = r.clave
   WHERE r.procedimiento_codigo = p_procedimiento ORDER BY r.orden;

  INSERT INTO requisito_archivos (expediente_requisito_id, version, ruta, nombre_original, mime, size_bytes, subido_por, creado)
  SELECT er.id, 1, j.ruta, j.nombre, j.mime, j.size, p_usuario, v_ahora
    FROM expediente_requisitos er
    JOIN JSON_TABLE(p_requisitos, '$[*]' COLUMNS (
           clave  VARCHAR(10)  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci PATH '$.clave',
           ruta   VARCHAR(300) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci PATH '$.ruta',
           nombre VARCHAR(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci PATH '$.nombre',
           mime   VARCHAR(60)  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci PATH '$.mime',
           size   INT PATH '$.size')) j ON j.clave = er.clave
   WHERE er.expediente_id = v_id AND j.ruta IS NOT NULL;

  SELECT etiqueta INTO v_etq_origen FROM dependencias WHERE id = v_presenta;
  SELECT etiqueta INTO v_etq_destino FROM dependencias WHERE id = v_destino;
  SELECT COUNT(*) INTO v_nreq FROM requisitos WHERE procedimiento_codigo = p_procedimiento;
  CALL sp_historial(v_id, 'Asistente TUPA v3.0', CONCAT('Expediente registrado con ', v_nreq, ' requisitos validados individualmente.'));
  CALL sp_historial(v_id, v_etq_origen, CONCAT('Enrutado automáticamente hacia ', v_etq_destino, ' (Plazo TUPA: ', v_plazo, ' días hábiles · ', v_calif, ').'));

  CALL sp_notificar(p_usuario, v_id, 'REGISTRO', CONCAT('✅ Cargo Digital generado: Expediente N° ', v_nro, ' (', p_procedimiento, ')'),
        CONCAT('Tu solicitud ''', v_proc_nombre, ''' fue enrutada a ', v_etq_destino, '. Plazo máximo: ', v_plazo, ' día(s) hábiles.'), 1);
  CALL sp_notificar_dependencia(v_destino, v_id, 'NUEVO_EXPEDIENTE', CONCAT('📥 Nuevo expediente N° ', v_nro, ' en tu bandeja'),
        CONCAT(v_proc_nombre, ' — plazo ', v_plazo, ' día(s) hábiles.'), 0);
  CALL sp_auditar(p_usuario, v_codigo, 'EXPEDIENTE_CREADO', 'expediente', v_nro, p_ip,
        JSON_OBJECT('procedimiento', p_procedimiento, 'monto', v_monto, 'recibo', p_recibo, 'destino', v_destino));
  COMMIT;
  SELECT v_nro AS nro_exp, v_id AS id;
END$$

-- ---------------------------------------------------------------- acciones de oficina (RF-06 / RF-08) ----
CREATE PROCEDURE sp_observar_expediente(IN p_nro CHAR(8), IN p_actor BIGINT UNSIGNED, IN p_observacion TEXT, IN p_req VARCHAR(10), IN p_ip VARCHAR(45))
BEGIN
  DECLARE v_msg VARCHAR(255);
  DECLARE v_id BIGINT UNSIGNED DEFAULT NULL; DECLARE v_estado VARCHAR(20); DECLARE v_sol BIGINT UNSIGNED; DECLARE v_proc VARCHAR(250);
  DECLARE v_oficina VARCHAR(200); DECLARE v_etq VARCHAR(200); DECLARE v_ahora DATETIME(3); DECLARE v_usr VARCHAR(40);
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; RESIGNAL; END;

  SELECT e.id, e.estado, e.solicitante_id, p.nombre, d.etiqueta INTO v_id, v_estado, v_sol, v_proc, v_oficina
    FROM expedientes e JOIN procedimientos p ON p.codigo = e.procedimiento_codigo JOIN dependencias d ON d.id = e.oficina_actual_id WHERE e.nro_exp = p_nro;
  IF v_id IS NULL THEN SET v_msg = CONCAT('No existe el expediente ', p_nro);
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45001, MESSAGE_TEXT = v_msg; END IF;
  CALL sp_asegurar_operador(v_id, p_actor);
  IF v_estado = 'EMITIDO' THEN SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45003, MESSAGE_TEXT = 'El expediente ya fue emitido/resuelto.'; END IF;
  IF v_estado = 'OBSERVADO' THEN SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45003, MESSAGE_TEXT = 'El expediente ya está observado, esperando la subsanación del solicitante.'; END IF;
  IF p_req IS NOT NULL AND NOT EXISTS (SELECT 1 FROM expediente_requisitos WHERE expediente_id = v_id AND clave = p_req) THEN
    SET v_msg = CONCAT('El expediente no tiene el requisito ', p_req);
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45001, MESSAGE_TEXT = v_msg;
  END IF;

  START TRANSACTION;
  SET v_ahora = UTC_TIMESTAMP(3);
  IF p_req IS NOT NULL THEN
    UPDATE expediente_requisitos SET estado = 'OBSERVADO', observacion = p_observacion, actualizado = v_ahora WHERE expediente_id = v_id AND clave = p_req;
  END IF;
  UPDATE expedientes SET estado = 'OBSERVADO', stage_index = 3, observacion = p_observacion, fecha_observacion = v_ahora WHERE id = v_id;
  SET v_etq = fn_etiqueta_oficina(p_actor, v_id);
  CALL sp_historial(v_id, v_etq, CONCAT('OBSERVADO POR OPERADOR: ', p_observacion, ' Notificado al correo institucional para subsanación en línea.'));
  CALL sp_notificar(v_sol, v_id, 'OBSERVACION', CONCAT('⚠️ Requisito observado en Exp. N° ', p_nro, ' — Subsanación en línea habilitada'),
        CONCAT(v_oficina, ' observó tu trámite ''', v_proc, ''': ', p_observacion, ' Puedes subsanarlo en línea sin perder tu N° de expediente.'), 1);
  SELECT codigo INTO v_usr FROM usuarios WHERE id = p_actor;
  CALL sp_auditar(p_actor, v_usr, 'EXPEDIENTE_OBSERVADO', 'expediente', p_nro, p_ip, JSON_OBJECT('observacion', p_observacion, 'requisitoClave', p_req));
  COMMIT;
  SELECT p_nro AS nro_exp;
END$$

CREATE PROCEDURE sp_validar_requisito(IN p_nro CHAR(8), IN p_actor BIGINT UNSIGNED, IN p_clave VARCHAR(10), IN p_ip VARCHAR(45))
BEGIN
  DECLARE v_msg VARCHAR(255);
  DECLARE v_id BIGINT UNSIGNED DEFAULT NULL; DECLARE v_estado VARCHAR(20); DECLARE v_usr VARCHAR(40);
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; RESIGNAL; END;
  SELECT id, estado INTO v_id, v_estado FROM expedientes WHERE nro_exp = p_nro;
  IF v_id IS NULL THEN SET v_msg = CONCAT('No existe el expediente ', p_nro);
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45001, MESSAGE_TEXT = v_msg; END IF;
  CALL sp_asegurar_operador(v_id, p_actor);
  IF v_estado = 'EMITIDO' THEN SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45003, MESSAGE_TEXT = 'El expediente ya fue emitido/resuelto.'; END IF;
  IF NOT EXISTS (SELECT 1 FROM expediente_requisitos WHERE expediente_id = v_id AND clave = p_clave) THEN
    SET v_msg = CONCAT('El expediente no tiene el requisito ', p_clave);
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45001, MESSAGE_TEXT = v_msg;
  END IF;
  START TRANSACTION;
  UPDATE expediente_requisitos SET estado = 'VALIDADO', observacion = NULL, actualizado = UTC_TIMESTAMP(3) WHERE expediente_id = v_id AND clave = p_clave;
  CALL sp_historial(v_id, fn_etiqueta_oficina(p_actor, v_id), CONCAT('Requisito ', p_clave, ' validado por el operador.'));
  SELECT codigo INTO v_usr FROM usuarios WHERE id = p_actor;
  CALL sp_auditar(p_actor, v_usr, 'REQUISITO_VALIDADO', 'expediente', p_nro, p_ip, JSON_OBJECT('clave', p_clave));
  COMMIT;
  SELECT p_nro AS nro_exp;
END$$

CREATE PROCEDURE sp_derivar_expediente(IN p_nro CHAR(8), IN p_actor BIGINT UNSIGNED, IN p_dependencia INT UNSIGNED, IN p_comentario VARCHAR(500), IN p_ip VARCHAR(45))
BEGIN
  DECLARE v_msg VARCHAR(255);
  DECLARE v_id BIGINT UNSIGNED DEFAULT NULL; DECLARE v_estado VARCHAR(20); DECLARE v_sol BIGINT UNSIGNED; DECLARE v_proc VARCHAR(250);
  DECLARE v_actual INT UNSIGNED; DECLARE v_plazo SMALLINT UNSIGNED; DECLARE v_dest_etq VARCHAR(200) DEFAULT NULL; DECLARE v_dest_tipo VARCHAR(10);
  DECLARE v_usr VARCHAR(40); DECLARE v_etq VARCHAR(200);
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; RESIGNAL; END;

  SELECT e.id, e.estado, e.solicitante_id, p.nombre, e.oficina_actual_id, e.plazo_max_dias INTO v_id, v_estado, v_sol, v_proc, v_actual, v_plazo
    FROM expedientes e JOIN procedimientos p ON p.codigo = e.procedimiento_codigo WHERE e.nro_exp = p_nro;
  IF v_id IS NULL THEN SET v_msg = CONCAT('No existe el expediente ', p_nro);
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45001, MESSAGE_TEXT = v_msg; END IF;
  CALL sp_asegurar_operador(v_id, p_actor);
  IF v_estado = 'EMITIDO' THEN SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45003, MESSAGE_TEXT = 'El expediente ya fue emitido/resuelto.'; END IF;
  IF v_estado = 'OBSERVADO' THEN SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45003, MESSAGE_TEXT = 'No se puede derivar un expediente observado: primero debe subsanarse.'; END IF;
  SELECT etiqueta, tipo INTO v_dest_etq, v_dest_tipo FROM dependencias WHERE id = p_dependencia AND activo = 1;
  IF v_dest_etq IS NULL THEN SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45001, MESSAGE_TEXT = 'La dependencia destino no existe o está inactiva'; END IF;
  IF p_dependencia = v_actual THEN SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45003, MESSAGE_TEXT = 'El expediente ya se encuentra en esa dependencia.'; END IF;

  START TRANSACTION;
  SET v_etq = fn_etiqueta_oficina(p_actor, v_id);
  UPDATE expedientes SET oficina_actual_id = p_dependencia, stage_index = IF(v_dest_tipo = 'CENTRAL', 1, 2) WHERE id = v_id;
  CALL sp_historial(v_id, v_etq, CONCAT('Derivado a ', v_dest_etq, IF(p_comentario IS NULL OR p_comentario = '', '.', CONCAT(': ', p_comentario))));
  CALL sp_notificar(v_sol, v_id, 'DERIVACION', CONCAT('✅ Expediente N° ', p_nro, ' derivado a ', v_dest_etq),
        CONCAT('Tu trámite ''', v_proc, ''' pasó a ', v_dest_etq, '. Plazo máximo TUPA: ', v_plazo, ' día(s) hábiles.'), 1);
  CALL sp_notificar_dependencia(p_dependencia, v_id, 'NUEVO_EXPEDIENTE', CONCAT('📥 Expediente N° ', p_nro, ' derivado a tu bandeja'), v_proc, 0);
  SELECT codigo INTO v_usr FROM usuarios WHERE id = p_actor;
  CALL sp_auditar(p_actor, v_usr, 'EXPEDIENTE_DERIVADO', 'expediente', p_nro, p_ip, JSON_OBJECT('desde', v_actual, 'hacia', p_dependencia, 'comentario', p_comentario));
  COMMIT;
  SELECT p_nro AS nro_exp;
END$$

CREATE PROCEDURE sp_emitir_expediente(IN p_nro CHAR(8), IN p_actor BIGINT UNSIGNED, IN p_comentario VARCHAR(500), IN p_validar_pendientes TINYINT, IN p_ip VARCHAR(45))
BEGIN
  DECLARE v_msg VARCHAR(255);
  DECLARE v_id BIGINT UNSIGNED DEFAULT NULL; DECLARE v_estado VARCHAR(20); DECLARE v_sol BIGINT UNSIGNED; DECLARE v_cod VARCHAR(12);
  DECLARE v_oficina VARCHAR(200); DECLARE v_obs INT; DECLARE v_pend INT; DECLARE v_ahora DATETIME(3); DECLARE v_usr VARCHAR(40);
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; RESIGNAL; END;

  SELECT e.id, e.estado, e.solicitante_id, e.procedimiento_codigo, d.etiqueta INTO v_id, v_estado, v_sol, v_cod, v_oficina
    FROM expedientes e JOIN dependencias d ON d.id = e.oficina_actual_id WHERE e.nro_exp = p_nro;
  IF v_id IS NULL THEN SET v_msg = CONCAT('No existe el expediente ', p_nro);
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45001, MESSAGE_TEXT = v_msg; END IF;
  CALL sp_asegurar_operador(v_id, p_actor);
  IF v_estado = 'EMITIDO' THEN SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45003, MESSAGE_TEXT = 'El expediente ya fue emitido/resuelto.'; END IF;
  SELECT COUNT(*) INTO v_obs FROM expediente_requisitos WHERE expediente_id = v_id AND estado = 'OBSERVADO';
  SELECT COUNT(*) INTO v_pend FROM expediente_requisitos WHERE expediente_id = v_id AND estado <> 'VALIDADO';
  IF v_obs > 0 OR v_estado = 'OBSERVADO' THEN
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45002, MESSAGE_TEXT = 'No se puede emitir: existen requisitos observados pendientes de subsanación.';
  END IF;
  IF v_pend > 0 AND IFNULL(p_validar_pendientes, 0) = 0 THEN
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45002, MESSAGE_TEXT = 'Hay requisitos sin validar. Valídalos o envía validarPendientes=true tras revisarlos en el visor.';
  END IF;

  START TRANSACTION;
  SET v_ahora = UTC_TIMESTAMP(3);
  UPDATE expediente_requisitos SET estado = 'VALIDADO', actualizado = v_ahora WHERE expediente_id = v_id AND estado <> 'VALIDADO';
  UPDATE expedientes SET estado = 'EMITIDO', stage_index = 4, fecha_fin = v_ahora, observacion = NULL WHERE id = v_id;
  CALL sp_historial(v_id, fn_etiqueta_oficina(p_actor, v_id),
        CONCAT('RESOLUCIÓN / CONSTANCIA EMITIDA DIGITALMENTE con firma electrónica y código QR de verificación.', IF(p_comentario IS NULL OR p_comentario = '', '', CONCAT(' ', p_comentario))));
  CALL sp_notificar(v_sol, v_id, 'EMITIDO', CONCAT('🎉 Documento emitido en tu Expediente N° ', p_nro, ' (', v_cod, ')'),
        CONCAT('La unidad aprobadora (', v_oficina, ') ha resuelto y emitido tu documento oficial del TUPA.'), 1);
  SELECT codigo INTO v_usr FROM usuarios WHERE id = p_actor;
  CALL sp_auditar(p_actor, v_usr, 'EXPEDIENTE_EMITIDO', 'expediente', p_nro, p_ip, JSON_OBJECT('comentario', p_comentario));
  COMMIT;
  SELECT p_nro AS nro_exp;
END$$

-- ---------------------------------------------------------------- acciones del titular ----
-- RF-06: reemplaza SOLO el archivo observado (nueva versión); el N° de expediente no cambia.
CREATE PROCEDURE sp_subsanar_requisito(IN p_nro CHAR(8), IN p_actor BIGINT UNSIGNED, IN p_clave VARCHAR(10), IN p_ruta VARCHAR(300),
    IN p_nombre VARCHAR(200), IN p_mime VARCHAR(60), IN p_size INT, IN p_ip VARCHAR(45))
BEGIN
  DECLARE v_msg VARCHAR(255);
  DECLARE v_id BIGINT UNSIGNED DEFAULT NULL; DECLARE v_estado VARCHAR(20); DECLARE v_sol BIGINT UNSIGNED; DECLARE v_fobs DATETIME(3);
  DECLARE v_oficina_id INT UNSIGNED; DECLARE v_req BIGINT UNSIGNED DEFAULT NULL; DECLARE v_ver INT; DECLARE v_pausa INT DEFAULT 0;
  DECLARE v_ahora DATETIME(3); DECLARE v_usr VARCHAR(40); DECLARE v_oficina VARCHAR(200);
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; RESIGNAL; END;

  SELECT e.id, e.estado, e.solicitante_id, e.fecha_observacion, e.oficina_actual_id, d.etiqueta INTO v_id, v_estado, v_sol, v_fobs, v_oficina_id, v_oficina
    FROM expedientes e JOIN dependencias d ON d.id = e.oficina_actual_id WHERE e.nro_exp = p_nro;
  IF v_id IS NULL THEN SET v_msg = CONCAT('No existe el expediente ', p_nro);
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45001, MESSAGE_TEXT = v_msg; END IF;
  IF v_sol <> p_actor THEN SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45004, MESSAGE_TEXT = 'Solo el titular puede subsanar'; END IF;
  IF v_estado <> 'OBSERVADO' THEN SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45003, MESSAGE_TEXT = 'El expediente no tiene observaciones pendientes.'; END IF;

  SELECT id INTO v_req FROM expediente_requisitos
   WHERE expediente_id = v_id AND tipo IN ('file', 'photo') AND (p_clave IS NULL OR clave = p_clave)
   ORDER BY (estado = 'OBSERVADO') DESC, id LIMIT 1;
  IF v_req IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45002, MESSAGE_TEXT = 'El trámite no tiene un requisito documental que se pueda subsanar en línea.';
  END IF;

  START TRANSACTION;
  SET v_ahora = UTC_TIMESTAMP(3);
  SELECT COALESCE(MAX(version), 0) + 1 INTO v_ver FROM requisito_archivos WHERE expediente_requisito_id = v_req;
  INSERT INTO requisito_archivos (expediente_requisito_id, version, ruta, nombre_original, mime, size_bytes, subido_por, creado)
  VALUES (v_req, v_ver, p_ruta, p_nombre, p_mime, p_size, p_actor, v_ahora);
  UPDATE expediente_requisitos SET estado = 'PENDIENTE', observacion = NULL, actualizado = v_ahora WHERE id = v_req;
  IF v_fobs IS NOT NULL THEN SET v_pausa = fn_dias_habiles(v_fobs, v_ahora); END IF;
  UPDATE expedientes SET estado = 'EN EVALUACIÓN', stage_index = 2, observacion = NULL, fecha_observacion = NULL, dias_pausados = dias_pausados + v_pausa WHERE id = v_id;
  CALL sp_historial(v_id, 'Subsanación en Línea (Estudiante)', CONCAT('Archivo subsanado (', p_nombre, '). Expediente reactivado sin perder su numeración.'));
  CALL sp_notificar(v_sol, v_id, 'SUBSANADO', CONCAT('📤 Subsanación recibida para el Expediente N° ', p_nro),
        CONCAT('El documento corregido fue remitido a ', v_oficina, ' para su aprobación final.'), 1);
  CALL sp_notificar_dependencia(v_oficina_id, v_id, 'SUBSANADO', CONCAT('📤 Subsanación recibida en Exp. N° ', p_nro), 'El solicitante reemplazó un requisito. Pendiente de validación.', 0);
  SELECT codigo INTO v_usr FROM usuarios WHERE id = p_actor;
  CALL sp_auditar(p_actor, v_usr, 'EXPEDIENTE_SUBSANADO', 'expediente', p_nro, p_ip, JSON_OBJECT('requisito', v_req, 'version', v_ver, 'archivo', p_nombre));
  COMMIT;
  SELECT p_nro AS nro_exp, v_ver AS version;
END$$

CREATE PROCEDURE sp_registrar_recurso(IN p_nro CHAR(8), IN p_actor BIGINT UNSIGNED, IN p_tipo VARCHAR(80), IN p_fundamento TEXT, IN p_ip VARCHAR(45))
BEGIN
  DECLARE v_msg VARCHAR(255);
  DECLARE v_id BIGINT UNSIGNED DEFAULT NULL; DECLARE v_sol BIGINT UNSIGNED; DECLARE v_dep INT UNSIGNED; DECLARE v_usr VARCHAR(40);
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; RESIGNAL; END;
  SELECT id, solicitante_id, oficina_actual_id INTO v_id, v_sol, v_dep FROM expedientes WHERE nro_exp = p_nro;
  IF v_id IS NULL THEN SET v_msg = CONCAT('No existe el expediente ', p_nro);
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45001, MESSAGE_TEXT = v_msg; END IF;
  IF v_sol <> p_actor THEN SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45004, MESSAGE_TEXT = 'Solo el titular puede presentar recursos'; END IF;
  START TRANSACTION;
  INSERT INTO recursos (expediente_id, tipo, fundamento, fecha) VALUES (v_id, p_tipo, p_fundamento, UTC_TIMESTAMP(3));
  CALL sp_historial(v_id, 'Módulo de Impugnación TUPA', CONCAT('Se registró ', p_tipo, ' conforme a las págs. 81-84 del TUPA UNSAAC (Ley N° 27444).'));
  CALL sp_notificar_dependencia(v_dep, v_id, 'RECURSO', CONCAT('⚖️ ', p_tipo, ' en Exp. N° ', p_nro), LEFT(p_fundamento, 200), 0);
  SELECT codigo INTO v_usr FROM usuarios WHERE id = p_actor;
  CALL sp_auditar(p_actor, v_usr, 'RECURSO_REGISTRADO', 'expediente', p_nro, p_ip, JSON_OBJECT('tipo', p_tipo));
  COMMIT;
  SELECT p_nro AS nro_exp;
END$$

-- ---------------------------------------------------------------- job de plazos (RF-07 / RF-08) ----
-- Una alerta por umbral (por vencer / vencido) al solicitante y a la oficina responsable.
CREATE PROCEDURE sp_revisar_plazos()
BEGIN
  DECLARE done INT DEFAULT 0; DECLARE n_pv INT DEFAULT 0; DECLARE n_v INT DEFAULT 0; DECLARE n_rev INT DEFAULT 0;
  DECLARE c_id BIGINT UNSIGNED; DECLARE c_nro CHAR(8); DECLARE c_sol BIGINT UNSIGNED; DECLARE c_proc VARCHAR(250); DECLARE c_ofi VARCHAR(200);
  DECLARE c_ofi_id INT UNSIGNED; DECLARE c_cod VARCHAR(12); DECLARE c_plazo INT; DECLARE c_dias INT; DECLARE c_sem VARCHAR(12);
  DECLARE cur CURSOR FOR SELECT id, nro_exp, solicitante_id, proc_nombre, oficina_actual, oficina_actual_id, procedimiento_codigo, plazo_max_dias, dias_transcurridos, semaforo FROM tmp_alertas;
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = 1;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; DROP TEMPORARY TABLE IF EXISTS tmp_alertas; RESIGNAL; END;

  SELECT COUNT(*) INTO n_rev FROM expedientes WHERE estado = 'EN EVALUACIÓN';
  DROP TEMPORARY TABLE IF EXISTS tmp_alertas;
  CREATE TEMPORARY TABLE tmp_alertas AS
    SELECT id, nro_exp, solicitante_id, proc_nombre, oficina_actual, oficina_actual_id, procedimiento_codigo, plazo_max_dias, dias_transcurridos, semaforo
      FROM v_seguimiento
     WHERE estado = 'EN EVALUACIÓN' AND ((semaforo = 'POR_VENCER' AND alerta_por_vencer = 0) OR (semaforo = 'VENCIDO' AND alerta_vencido = 0));

  START TRANSACTION;
  OPEN cur;
  lp: LOOP
    FETCH cur INTO c_id, c_nro, c_sol, c_proc, c_ofi, c_ofi_id, c_cod, c_plazo, c_dias, c_sem;
    IF done = 1 THEN LEAVE lp; END IF;
    IF c_sem = 'POR_VENCER' THEN
      UPDATE expedientes SET alerta_por_vencer = 1 WHERE id = c_id;
      CALL sp_notificar(c_sol, c_id, 'ALERTA_PLAZO', CONCAT('⏳ Tu Exp. N° ', c_nro, ' vence pronto'),
            CONCAT('''', c_proc, ''' está en el día ', c_dias, ' de ', c_plazo, ' días hábiles en ', c_ofi, '.'), 1);
      CALL sp_notificar_dependencia(c_ofi_id, c_id, 'ALERTA_PLAZO', CONCAT('⏳ Exp. N° ', c_nro, ' por vencer'), c_proc, 0);
      SET n_pv = n_pv + 1;
    ELSE
      UPDATE expedientes SET alerta_vencido = 1, alerta_por_vencer = 1 WHERE id = c_id;
      CALL sp_historial(c_id, 'Motor de Control TUPA v3.0', CONCAT('ALERTA ROJA: Plazo legal de ', c_plazo, ' días hábiles excedido. Priorizado en bandeja de ', c_ofi, ' para atención inmediata.'));
      CALL sp_notificar(c_sol, c_id, 'ALERTA_PLAZO', CONCAT('⏰ Alerta de Plazo TUPA excedido en Exp. N° ', c_nro, ' (', c_cod, ')'),
            CONCAT('Tu trámite ''', c_proc, ''' tiene un plazo legal máximo de ', c_plazo, ' días hábiles. Se envió alerta prioritaria a ', c_ofi, '.'), 1);
      CALL sp_notificar_dependencia(c_ofi_id, c_id, 'ALERTA_PLAZO', CONCAT('🔴 Exp. N° ', c_nro, ' VENCIDO'), CONCAT(c_proc, ' — ', c_dias, '/', c_plazo, ' días hábiles.'), 1);
      CALL sp_auditar(NULL, 'sistema', 'ALERTA_PLAZO_VENCIDO', 'expediente', c_nro, NULL, JSON_OBJECT('dias', c_dias));
      SET n_v = n_v + 1;
    END IF;
  END LOOP;
  CLOSE cur;
  COMMIT;
  DROP TEMPORARY TABLE IF EXISTS tmp_alertas;
  SELECT n_rev AS revisados, n_pv AS alertasPorVencer, n_v AS alertasVencido;
END$$

-- ---------------------------------------------------------------- reportes (RF-09) ----
CREATE PROCEDURE sp_reporte_resumen(IN p_desde DATE, IN p_hasta DATE, IN p_dep INT UNSIGNED)
BEGIN
  SELECT COUNT(*) AS total,
         IFNULL(SUM(estado = 'EN EVALUACIÓN'), 0) AS enEvaluacion,
         IFNULL(SUM(estado = 'OBSERVADO'), 0) AS observados,
         IFNULL(SUM(estado = 'EMITIDO'), 0) AS emitidos,
         IFNULL(SUM(semaforo = 'VENCIDO'), 0) AS vencidos,
         IFNULL(SUM(semaforo = 'POR_VENCER'), 0) AS porVencer,
         ROUND(100 * SUM(estado = 'EMITIDO' AND dias_transcurridos <= plazo_max_dias) / NULLIF(SUM(estado = 'EMITIDO'), 0), 1) AS pctResueltosEnPlazo,
         IFNULL(ROUND(AVG(CASE WHEN estado = 'EMITIDO' THEN dias_transcurridos END), 1), 0) AS tiempoPromedioAtencionDias
    FROM v_seguimiento
   WHERE (p_desde IS NULL OR fn_dia_lima(fecha_registro) >= p_desde)
     AND (p_hasta IS NULL OR fn_dia_lima(fecha_registro) <= p_hasta)
     AND (p_dep IS NULL OR oficina_actual_id = p_dep);
END$$

CREATE PROCEDURE sp_reporte_por_dependencia(IN p_desde DATE, IN p_hasta DATE, IN p_dep INT UNSIGNED)
BEGIN
  SELECT oficina_actual AS grupo, COUNT(*) AS total,
         IFNULL(SUM(estado = 'EN EVALUACIÓN'), 0) AS enEvaluacion,
         IFNULL(SUM(estado = 'OBSERVADO'), 0) AS observados,
         IFNULL(SUM(estado = 'EMITIDO'), 0) AS emitidos,
         IFNULL(SUM(semaforo = 'VENCIDO'), 0) AS vencidos,
         IFNULL(SUM(semaforo = 'POR_VENCER'), 0) AS porVencer,
         ROUND(100 * SUM(estado = 'EMITIDO' AND dias_transcurridos <= plazo_max_dias) / NULLIF(SUM(estado = 'EMITIDO'), 0), 1) AS pctResueltosEnPlazo,
         IFNULL(ROUND(AVG(CASE WHEN estado = 'EMITIDO' THEN dias_transcurridos END), 1), 0) AS tiempoPromedioAtencionDias,
         ROUND(AVG(plazo_max_dias), 1) AS plazoLegalPromedioDias
    FROM v_seguimiento
   WHERE (p_desde IS NULL OR fn_dia_lima(fecha_registro) >= p_desde)
     AND (p_hasta IS NULL OR fn_dia_lima(fecha_registro) <= p_hasta)
     AND (p_dep IS NULL OR oficina_actual_id = p_dep)
   GROUP BY oficina_actual_id, oficina_actual ORDER BY grupo;
END$$

-- RNF-02: calidad de datos maestros (la usan los triggers de facultades, escuelas y dependencias)
CREATE PROCEDURE sp_validar_nombre_maestro(IN p_nombre VARCHAR(250))
BEGIN
  IF REGEXP_LIKE(p_nombre, 'fantasma|prueba|\\btest\\b|lorem|asdf', 'i') THEN
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45002, MESSAGE_TEXT = 'Nombre inválido: parece un registro de prueba.';
  END IF;
  IF REGEXP_LIKE(p_nombre, '^[A-Za-z]?[0-9]+$') THEN
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45002, MESSAGE_TEXT = 'Nombre inválido: valor residual no permitido.';
  END IF;
  IF p_nombre LIKE '% - %' THEN
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45002, MESSAGE_TEXT = 'Nombre inválido: no mezcles oficina y persona/cargo con guiones; usa la jerarquía institucional.';
  END IF;
END$$

DELIMITER ;
