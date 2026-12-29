'use strict';
/**
 * Crea (si no existe) el usuario ADMIN inicial. Pensado para PRODUCCIÓN, donde no se cargan los datos demo.
 *   ADMIN_CODIGO=admin ADMIN_PASSWORD='una-clave-larga' ADMIN_CORREO=ti@unsaac.edu.pe npm run admin:crear
 * Si faltan las variables, no hace nada (así puede ir siempre en el arranque).
 */
const bcrypt = require('bcryptjs');
const env = require('../src/config/env');
const { one, query, cerrar } = require('../src/db/pool');

async function main() {
  const { ADMIN_CODIGO: codigo, ADMIN_PASSWORD: password, ADMIN_CORREO: correo, ADMIN_NOMBRES: nombres = 'Administrador PLADDES' } = process.env;
  if (!codigo || !password) { console.log('crear-admin: ADMIN_CODIGO/ADMIN_PASSWORD no definidos, se omite.'); return; }
  if (password.length < 10) throw new Error('ADMIN_PASSWORD debe tener al menos 10 caracteres');
  if (await one('SELECT 1 FROM usuarios WHERE codigo = ?', [codigo])) { console.log(`crear-admin: "${codigo}" ya existe.`); return; }
  const rol = await one(`SELECT id FROM roles WHERE codigo = 'ADMIN'`);
  const dep = await one(`SELECT id FROM dependencias WHERE sigla = 'UTD'`);
  if (!rol || !dep) throw new Error('Faltan catálogos base: ejecuta primero "npm run migrate".');
  await query(`INSERT INTO usuarios (codigo, tipo_documento_id, nombres, correo, rol_id, tipo_usuario, dependencia_id, password_hash)
               VALUES (?, 1, ?, ?, ?, 'ADMINISTRATIVO', ?, ?)`, [codigo, nombres, correo || `${codigo}@unsaac.edu.pe`, rol.id, dep.id, bcrypt.hashSync(password, 12)]);
  console.log(`crear-admin: usuario "${codigo}" creado (${env.db.name}).`);
}
main().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(cerrar);
