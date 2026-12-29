-- =====================================================================================
-- Triggers (Guía 11): auditoría inmutable (RNF-03), log de estados y calidad de datos (RNF-02)
-- =====================================================================================
DELIMITER $$

CREATE TRIGGER trg_auditoria_no_update BEFORE UPDATE ON auditoria FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45005, MESSAGE_TEXT = 'La bitácora de auditoría es inmutable';
END$$

CREATE TRIGGER trg_auditoria_no_delete BEFORE DELETE ON auditoria FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45005, MESSAGE_TEXT = 'La bitácora de auditoría es inmutable';
END$$

-- Cada cambio de estado del expediente queda registrado automáticamente
CREATE TRIGGER trg_expedientes_estado AFTER UPDATE ON expedientes FOR EACH ROW
BEGIN
  IF OLD.estado <> NEW.estado THEN
    INSERT INTO estado_log (expediente_id, estado_anterior, estado_nuevo, fecha) VALUES (NEW.id, OLD.estado, NEW.estado, UTC_TIMESTAMP(3));
  END IF;
END$$

-- Un recibo USADO no puede volver a ACTIVO
CREATE TRIGGER trg_recibos_no_reuso BEFORE UPDATE ON recibos_pago FOR EACH ROW
BEGIN
  IF OLD.estado = 'USADO' AND NEW.estado <> 'USADO' THEN
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO = 45002, MESSAGE_TEXT = 'Un recibo utilizado no puede reactivarse.';
  END IF;
END$$

CREATE TRIGGER trg_facultades_bi BEFORE INSERT ON facultades FOR EACH ROW BEGIN CALL sp_validar_nombre_maestro(NEW.nombre); END$$
CREATE TRIGGER trg_facultades_bu BEFORE UPDATE ON facultades FOR EACH ROW BEGIN CALL sp_validar_nombre_maestro(NEW.nombre); END$$
CREATE TRIGGER trg_escuelas_bi BEFORE INSERT ON escuelas FOR EACH ROW BEGIN CALL sp_validar_nombre_maestro(NEW.nombre); END$$
CREATE TRIGGER trg_escuelas_bu BEFORE UPDATE ON escuelas FOR EACH ROW BEGIN CALL sp_validar_nombre_maestro(NEW.nombre); END$$
CREATE TRIGGER trg_dependencias_bi BEFORE INSERT ON dependencias FOR EACH ROW BEGIN CALL sp_validar_nombre_maestro(NEW.nombre); END$$
CREATE TRIGGER trg_dependencias_bu BEFORE UPDATE ON dependencias FOR EACH ROW BEGIN CALL sp_validar_nombre_maestro(NEW.nombre); END$$

DELIMITER ;
