-- =====================================================================================
-- Funciones almacenadas (Guía 11). Fuente única de verdad para el cálculo de plazos TUPA.
-- =====================================================================================
DELIMITER $$

-- Perú no usa horario de verano: America/Lima = UTC-5 todo el año.
CREATE FUNCTION fn_dia_lima(p DATETIME) RETURNS DATE
  DETERMINISTIC NO SQL
BEGIN
  RETURN DATE(DATE_SUB(p, INTERVAL 5 HOUR));
END$$

-- Días hábiles transcurridos en el intervalo (desde, hasta]: excluye sábados, domingos y feriados.
-- Aritmética por semanas completas + resto (<= 6 iteraciones): no recorre día por día.
CREATE FUNCTION fn_dias_habiles(p_desde DATETIME, p_hasta DATETIME) RETURNS INT
  READS SQL DATA
BEGIN
  DECLARE d0 DATE; DECLARE fin DATE; DECLARE d DATE;
  DECLARE total INT; DECLARE n INT; DECLARE feriados INT;
  SET d0 = fn_dia_lima(p_desde);
  SET fin = fn_dia_lima(p_hasta);
  SET total = DATEDIFF(fin, d0);
  IF total <= 0 THEN RETURN 0; END IF;
  SET n = (total DIV 7) * 5;
  SET d = DATE_ADD(d0, INTERVAL (total DIV 7) * 7 DAY);
  WHILE d < fin DO
    SET d = DATE_ADD(d, INTERVAL 1 DAY);
    IF DAYOFWEEK(d) NOT IN (1, 7) THEN SET n = n + 1; END IF;
  END WHILE;
  SELECT COUNT(*) INTO feriados FROM feriados f
   WHERE f.fecha > d0 AND f.fecha <= fin AND DAYOFWEEK(f.fecha) NOT IN (1, 7);
  RETURN n - feriados;
END$$

-- Tasa a pagar: gratuito = 0; fijo = tasa; variable = tasa x cantidad.
CREATE FUNCTION fn_calcular_tasa(p_codigo VARCHAR(12), p_cantidad INT) RETURNS DECIMAL(10,2)
  READS SQL DATA
BEGIN
  DECLARE v_tipo VARCHAR(10); DECLARE v_base DECIMAL(10,2);
  SELECT tipo_tasa, tasa_base INTO v_tipo, v_base FROM procedimientos WHERE codigo = p_codigo;
  IF v_tipo IS NULL OR v_tipo = 'free' THEN RETURN 0; END IF;
  RETURN ROUND(v_base * IF(v_tipo = 'variable', p_cantidad, 1), 2);
END$$

-- Semáforo del plazo legal (RF-05 / RF-08). El plazo se PAUSA mientras está OBSERVADO.
CREATE FUNCTION fn_semaforo(p_estado VARCHAR(20), p_dias INT, p_plazo INT) RETURNS VARCHAR(12) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci
  DETERMINISTIC NO SQL
BEGIN
  IF p_estado = 'EMITIDO' THEN RETURN 'ATENDIDO'; END IF;
  IF p_estado = 'OBSERVADO' THEN RETURN 'PAUSADO'; END IF;
  IF p_plazo - p_dias < 0 THEN RETURN 'VENCIDO'; END IF;
  IF p_plazo - p_dias <= 1 THEN RETURN 'POR_VENCER'; END IF;
  RETURN 'EN_PLAZO';
END$$

CREATE FUNCTION fn_periodo_de(p DATETIME) RETURNS INT UNSIGNED
  READS SQL DATA
BEGIN
  DECLARE v INT UNSIGNED DEFAULT NULL;
  SELECT id INTO v FROM periodos_academicos
   WHERE fn_dia_lima(p) BETWEEN fecha_inicio AND fecha_fin ORDER BY fecha_inicio DESC LIMIT 1;
  RETURN v;
END$$

-- Oficina con la que firma una acción: la del actor o, si no tiene, la que tiene el expediente.
CREATE FUNCTION fn_etiqueta_oficina(p_actor BIGINT UNSIGNED, p_exp BIGINT UNSIGNED) RETURNS VARCHAR(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci
  READS SQL DATA
BEGIN
  DECLARE v VARCHAR(200) DEFAULT NULL;
  SELECT d.etiqueta INTO v FROM usuarios u JOIN dependencias d ON d.id = u.dependencia_id WHERE u.id = p_actor;
  IF v IS NULL THEN
    SELECT d.etiqueta INTO v FROM expedientes e JOIN dependencias d ON d.id = e.oficina_actual_id WHERE e.id = p_exp;
  END IF;
  RETURN v;
END$$

-- Cadena canónica que se hashea en la bitácora (la usan sp_auditar y sp_auditoria_verificar).
CREATE FUNCTION fn_auditoria_canon(p_fecha DATETIME(3), p_uid BIGINT UNSIGNED, p_usr VARCHAR(40), p_accion VARCHAR(40),
    p_entidad VARCHAR(40), p_eid VARCHAR(40), p_ip VARCHAR(45), p_datos JSON) RETURNS TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci
  DETERMINISTIC NO SQL
BEGIN
  RETURN CONCAT_WS('|', DATE_FORMAT(p_fecha, '%Y-%m-%d %H:%i:%s.%f'), IFNULL(p_uid, ''), IFNULL(p_usr, ''),
                   p_accion, p_entidad, IFNULL(p_eid, ''), IFNULL(p_ip, ''), IFNULL(CAST(p_datos AS CHAR), ''));
END$$

DELIMITER ;
