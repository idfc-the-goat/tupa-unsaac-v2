'use strict';
const mysql = require('mysql2/promise');
const env = require('../config/env');

/**
 * Pool de conexiones MySQL (Guía 14). Todas las consultas van PARAMETRIZADAS (?), nunca concatenadas.
 * timezone 'Z' => los DATETIME se leen/escriben en UTC; decimalNumbers => DECIMAL llega como number.
 */
const pool = mysql.createPool({
  ...env.dbConnection(),
  database: env.db.name,
  waitForConnections: true,
  connectionLimit: env.db.pool,
  queueLimit: 0,
  enableKeepAlive: true,
});

/** SELECT/DML -> filas (o ResultSetHeader). */
async function query(sql, params = []) { const [rows] = await pool.query(sql, params); return rows; }
/** Primera fila o null. */
async function one(sql, params = []) { const rows = await query(sql, params); return rows[0] ?? null; }

/** CALL procedimiento(...) -> filas del primer SELECT del procedimiento. */
async function call(nombre, params = [], conn = pool) {
  const [res] = await conn.query(`CALL ${nombre}(${params.map(() => '?').join(', ')})`, params);
  return Array.isArray(res) && Array.isArray(res[0]) ? res[0] : [];
}

/** Ejecuta fn(conn) dentro de una transacción con commit/rollback automático. */
async function tx(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const r = await fn(conn);
    await conn.commit();
    return r;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally { conn.release(); }
}
const cerrar = () => pool.end();

module.exports = { pool, query, one, call, tx, cerrar };
