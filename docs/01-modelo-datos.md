# 01 · Modelo relacional (Guía 09) y decisiones de diseño

> El **DER y el diccionario de datos completos** están en [`diccionario-datos.md`](diccionario-datos.md) (generado desde la base real con `npm run db:diccionario`). Este documento justifica el diseño.

## 1. Entidades y cardinalidades principales

| Relación | Cardinalidad | Regla |
|---|---|---|
| facultades → escuelas | 1 : N | una escuela pertenece a una facultad |
| facultades → dependencias | 1 : N (opcional) | decanatos y oficinas de una facultad; las oficinas centrales no tienen facultad |
| roles → usuarios | 1 : N | SOLICITANTE, OPERADOR, ADMIN |
| usuarios (solicitante) → expedientes | 1 : N | el titular del trámite |
| procedimientos → requisitos | 1 : N | requisitos definidos por el TUPA |
| procedimientos ↔ tipos de usuario | N : M (`procedimiento_tipos_usuario`) | quién puede iniciar el trámite |
| expedientes → expediente_requisitos | 1 : N | copia de los requisitos al registrar |
| expediente_requisitos → requisito_archivos | 1 : N | **adjuntos versionados** (subsanaciones) |
| expedientes → historial / estado_log / recursos | 1 : N | línea de tiempo, cambios de estado, reconsideración/apelación |
| recibos_pago → expedientes | 1 : 1 | un recibo se consume una sola vez |
| expedientes → dependencias | N : 1 (×2) | oficina de origen y oficina actual |
| usuarios → notificaciones | 1 : N | bandeja y correo |

Se agregaron respecto del modelo del prototipo: **roles**, **sedes**, **periodos_academicos**, **requisito_archivos** (versionado), **estado_log** y **procedimiento_tipos_usuario**.

## 2. Normalización

**1FN — valores atómicos, sin grupos repetidos.** En la versión SQLite los tipos de usuario de un procedimiento estaban en una columna JSON (`'["ESTUDIANTE","EGRESADO"]'`): una lista dentro de una celda. Ahora es la tabla `procedimiento_tipos_usuario(procedimiento_codigo, tipo_usuario)`. Los requisitos nunca fueron columnas repetidas (`req1, req2…`) sino filas de `requisitos`.

**2FN — sin dependencias parciales de una clave compuesta.** En `procedimiento_tipos_usuario` (clave compuesta) no hay más atributos. En `requisito_archivos`, la clave natural `(expediente_requisito_id, version)` determina por completo ruta, nombre, mime, tamaño y autor.

**3FN — sin dependencias transitivas.**
- `expedientes` **no** guarda la facultad ni el nombre del solicitante: se obtienen por `solicitante_id → usuarios → facultades`.
- El texto de la oficina no se repite en cada expediente: `oficina_actual_id → dependencias.etiqueta`.
- El rol es una tabla (`roles`), no un texto repetido en cada usuario.
- Sedes y periodos son catálogos referenciados, no cadenas libres (en el prototipo la sede era texto).

**Desnormalización deliberada (documentada):**
| Columna | Por qué se copia |
|---|---|
| `expedientes.plazo_max_dias`, `calificacion` | el TUPA puede cambiar; el plazo legal aplicable es el **vigente al registrar** (snapshot) |
| `expedientes.monto`, `cantidad` | importe efectivamente pagado, no recalculable si cambian las tasas |
| `expediente_requisitos.nombre/tipo` | idem: el requisito exigido en ese momento |
| `dependencias.etiqueta` | texto oficial que ve el usuario (p. ej. "UTD - Unidad de Trámite Documentario"); `nombre` queda limpio |
| `ENUM` de estado | dominio cerrado de 3 valores y cambio raro; una tabla de estados no aporta |

## 3. Integridad (RNF-02) en la propia base
- Claves foráneas InnoDB en todas las relaciones; `CHECK` en nombres (≥ 5 caracteres), plazos, tasas, `stage_index`.
- Triggers `trg_facultades_*`, `trg_escuelas_*`, `trg_dependencias_*` llaman a `sp_validar_nombre_maestro`: **impiden volver a insertar** `CARRERA FANTASMA2`, `d1`, `Cotizaciones - Doris`, ni nombres con guiones tipo `oficina - persona`, aunque alguien inserte por SQL directo.
- `trg_recibos_no_reuso`: un recibo `USADO` no puede reactivarse.

## 4. Índices (Guía 10)
Cada índice responde a una consulta real (ver `database/migrations/02_indexes.sql`):

| Índice | Consulta que acelera |
|---|---|
| `ix_exp_solicitante_fecha` | "Mis trámites", más recientes primero |
| `ix_exp_oficina_estado` | bandeja de una oficina filtrada por estado (RF-08) |
| `ix_exp_alertas` | job de plazos: solo expedientes activos sin alerta |
| `ix_exp_periodo`, `ix_exp_procedimiento` | reportes por periodo y por procedimiento (RF-09) |
| `ix_historial_exp` | línea de tiempo de un expediente |
| `ix_notif_usuario_leido` | contador de no leídas (campana) |
| `ix_usuarios_documento` | autocompletado por DNI (RF-02) |
| `ix_correos_estado` | cola de correo |
| `ix_auditoria_entidad` / `_usuario` | consulta de bitácora |

## 5. Lógica en la base de datos (Guía 11)
- **Funciones**: `fn_dias_habiles` (feriados incluidos), `fn_calcular_tasa`, `fn_semaforo`, `fn_periodo_de`, `fn_dia_lima`, `fn_etiqueta_oficina`, `fn_auditoria_canon`.
- **Vistas**: `v_expedientes_base → v_expedientes_dias → v_seguimiento → v_bandeja_priorizada`, `v_catalogo_tupa`. Los días transcurridos y el semáforo **se calculan una sola vez, en MySQL**; Node solo los muestra.
- **Procedimientos**: ver la tabla del apartado 4 del README y `database/migrations/05_procedimientos.sql`.
- **Errores de negocio** con `SIGNAL SQLSTATE '45000'` y `MYSQL_ERRNO` propio: `45001` no encontrado (→404), `45002` regla de negocio (→422), `45003` conflicto de estado (→409), `45004` prohibido (→403), `45005` bitácora inmutable (→409).
