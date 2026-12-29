'use strict';
/** Genera docs/diccionario-datos.md (DER Mermaid + diccionario + índices + rutinas) leyendo INFORMATION_SCHEMA de la base real. */
const fs = require('node:fs');
const path = require('node:path');
const env = require('../src/config/env');
const { query, cerrar } = require('../src/db/pool');

const esc = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
async function main() {
  const db = env.db.name;
  const tablas = await query(`SELECT TABLE_NAME t FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_TYPE = 'BASE TABLE' AND TABLE_NAME <> 'schema_migrations' ORDER BY TABLE_NAME`, [db]);
  const cols = await query(`SELECT TABLE_NAME t, COLUMN_NAME c, COLUMN_TYPE ty, IS_NULLABLE n, COLUMN_KEY k, COLUMN_DEFAULT d, EXTRA e, COLUMN_COMMENT cm FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? ORDER BY TABLE_NAME, ORDINAL_POSITION`, [db]);
  const fks = await query(`SELECT TABLE_NAME t, COLUMN_NAME c, REFERENCED_TABLE_NAME rt, REFERENCED_COLUMN_NAME rc, CONSTRAINT_NAME n FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = ? AND REFERENCED_TABLE_NAME IS NOT NULL ORDER BY TABLE_NAME, CONSTRAINT_NAME`, [db]);
  const idx = await query(`SELECT TABLE_NAME t, INDEX_NAME i, NON_UNIQUE nu, GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX) cs FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = ? AND INDEX_NAME <> 'PRIMARY' GROUP BY TABLE_NAME, INDEX_NAME, NON_UNIQUE ORDER BY TABLE_NAME, INDEX_NAME`, [db]);
  const rut = await query(`SELECT ROUTINE_TYPE ty, ROUTINE_NAME n FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA = ? ORDER BY ROUTINE_TYPE, ROUTINE_NAME`, [db]);
  const trg = await query(`SELECT TRIGGER_NAME n, EVENT_OBJECT_TABLE t, ACTION_TIMING a, EVENT_MANIPULATION e FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA = ? ORDER BY EVENT_OBJECT_TABLE, TRIGGER_NAME`, [db]);
  const vistas = await query(`SELECT TABLE_NAME n FROM information_schema.VIEWS WHERE TABLE_SCHEMA = ? ORDER BY TABLE_NAME`, [db]);

  const o = [];
  o.push('# Modelo de datos PLADDES v3.0 (MySQL 8)\n\n> Generado automáticamente con `npm run db:diccionario` desde la base real. No editar a mano.\n');
  o.push('## Diagrama entidad–relación\n\n```mermaid\nerDiagram');
  for (const f of fks) o.push(`  ${f.rt} ||--o{ ${f.t} : "${f.c}"`);
  for (const t of tablas) {
    o.push(`  ${t.t} {`);
    cols.filter((c) => c.t === t.t && (c.k === 'PRI' || c.k === 'MUL' || c.k === 'UNI')).forEach((c) => o.push(`    ${c.ty.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 18)} ${c.c} ${c.k === 'PRI' ? 'PK' : c.k === 'UNI' ? 'UK' : 'FK'}`));
    o.push('  }');
  }
  o.push('```\n');
  o.push(`## Resumen\n\n- ${tablas.length} tablas · ${fks.length} claves foráneas · ${idx.length} índices secundarios · ${vistas.length} vistas · ${rut.filter((r) => r.ty === 'FUNCTION').length} funciones · ${rut.filter((r) => r.ty === 'PROCEDURE').length} procedimientos · ${trg.length} triggers\n`);
  o.push('## Diccionario de datos\n');
  for (const t of tablas) {
    o.push(`### ${t.t}\n\n| Columna | Tipo | Nulo | Clave | Por defecto | Notas |\n|---|---|---|---|---|---|`);
    cols.filter((c) => c.t === t.t).forEach((c) => {
      const fk = fks.find((f) => f.t === t.t && f.c === c.c);
      o.push(`| ${c.c} | ${esc(c.ty)} | ${c.n} | ${c.k || ''} | ${esc(c.d)} | ${esc([c.e, fk ? `→ ${fk.rt}.${fk.rc}` : '', c.cm].filter(Boolean).join(' · '))} |`);
    });
    o.push('');
  }
  o.push('## Índices secundarios\n\n| Tabla | Índice | Único | Columnas |\n|---|---|---|---|');
  idx.forEach((i) => o.push(`| ${i.t} | ${i.i} | ${i.nu ? 'no' : 'sí'} | ${i.cs} |`));
  o.push('\n## Vistas\n\n' + vistas.map((v) => `- \`${v.n}\``).join('\n'));
  o.push('\n## Funciones y procedimientos almacenados\n\n' + rut.map((r) => `- ${r.ty === 'FUNCTION' ? 'función' : 'procedimiento'} \`${r.n}\``).join('\n'));
  o.push('\n## Triggers\n\n| Trigger | Tabla | Momento | Evento |\n|---|---|---|---|');
  trg.forEach((x) => o.push(`| ${x.n} | ${x.t} | ${x.a} | ${x.e} |`));
  fs.writeFileSync(path.join(__dirname, '..', 'docs', 'diccionario-datos.md'), `${o.join('\n')}\n`);
  console.log(`docs/diccionario-datos.md (${tablas.length} tablas, ${fks.length} FK, ${idx.length} índices)`);
}
main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(cerrar);
