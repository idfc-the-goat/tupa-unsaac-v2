# 04 · Resumen para sustentación

## Qué temas del curso se aplican y dónde
| Guía | Evidencia en el proyecto |
|---|---|
| **09** Modelamiento relacional | `docs/01-modelo-datos.md` + `docs/diccionario-datos.md` (DER Mermaid, 24 tablas, 27 FK, normalización 1FN→3FN justificada) |
| **10** Implementación MySQL | `database/migrations/01_schema.sql`, `02_indexes.sql`, `04_vistas.sql`, `07_catalogos.sql`, `08_demo.sql` · ejecutor `scripts/migrate.js` |
| **11** Procedimientos almacenados | `03_funciones.sql` (7 funciones), `05_procedimientos.sql` (19 procedimientos, transacciones, `SIGNAL`, `HANDLER`), `06_triggers.sql` (10 triggers) |
| **12** Backend Node + Express | `src/app.js`, middlewares (JWT, roles, errores), módulos por recurso |
| **13** API REST y CRUD | `/api/v1`, 72 endpoints, paginación/filtros/orden, CRUD de procedimientos, requisitos, facultades, escuelas, dependencias, sedes, usuarios, feriados · Swagger en `/api/docs` · colección Postman |
| **14** Conexión Backend + MySQL | `src/db/pool.js` (mysql2/promise, pool, consultas parametrizadas, transacciones), `src/repositories/*` |
| **15** Testing Jest + Supertest | `tests/` — 96 pruebas, ~98 % de líneas; contra MySQL real; incluye concurrencia y triggers |

## Guion de demostración (5 minutos)
1. **Buscador** (público): escribe "decimo" → encuentra *Constancia de Tercio, Quinto y Décimo Superior* aunque no lleve tilde; muestra requisitos, costo y plazo.
2. **Registro guiado**: elige el trámite, sube el PDF de un requisito, verifica el recibo y confirma → número de expediente + cargo con QR.
3. **Seguimiento**: línea de tiempo y semáforo del plazo (días hábiles calculados por `fn_dias_habiles`).
4. **Vista de oficina**: bandeja ordenada por vencimiento → *Observar* → el estudiante recibe la notificación y **subsana solo ese archivo** (nueva versión del adjunto) sin perder el N°.
5. **Emitir** el documento → notificación + correo (simulado).
6. **Base de datos**: `CALL sp_reporte_por_dependencia(NULL,NULL,NULL);`, intenta `UPDATE auditoria …` (falla: inmutable) y `GET /api/v1/auditoria/verificar`.
7. **Pruebas**: `npm run test:cov`.

## Preguntas probables
- *¿Por qué reglas de negocio en procedimientos almacenados?* Atomicidad (transacción + bloqueo de fila), una sola fuente de verdad (plazos), y la regla se cumple aunque otro cliente toque la base.
- *¿Y por qué Node valida archivos?* Dependen del contenido binario y de sistemas externos (académico), que MySQL no ve.
- *¿Qué pasa si dos personas usan el mismo recibo a la vez?* `sp_verificar_y_usar_recibo` bloquea la fila (`FOR UPDATE`); `sql.test` lo prueba con dos llamadas simultáneas.
- *¿Cómo se evita la manipulación de la bitácora?* Triggers que prohíben UPDATE/DELETE + cadena de hashes SHA‑256 verificable con `sp_auditoria_verificar`.
