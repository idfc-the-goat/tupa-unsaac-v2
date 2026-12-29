# 03 · Matriz de trazabilidad RF / RNF → implementación → prueba

| Req. | Tabla / vista | Procedimiento / función | Endpoint (`/api/v1`) | Prueba automatizada |
|---|---|---|---|---|
| **RF-01** Catálogo y buscador | `procedimientos`, `requisitos`, `procedimiento_tipos_usuario`, `v_catalogo_tupa` | — (búsqueda en memoria, O(n·t)) | `GET /procedimientos`, `/sugerencias`, `/{codigo}` | `api.test › RF-01` |
| **RF-02** Autocompletado y datos limpios | `usuarios`, `facultades`, `escuelas`, `dependencias` | `sp_validar_nombre_maestro` (triggers) | `GET /solicitantes/{id}`, `/facultades`, `/escuelas`, `/dependencias` | `api.test › RNF-02`, `crud.test` |
| **RF-03** Carga por requisito | `expediente_requisitos`, `requisito_archivos` | `sp_registrar_expediente` | `POST /expedientes` (multipart) | `api.test › RF-03/04`, `utils.test › archivos` |
| **RF-04** Pago en el flujo | `recibos_pago` | `sp_verificar_recibo`, `sp_verificar_y_usar_recibo`, `fn_calcular_tasa` | `POST /recibos/verificacion` | `api.test`, `sql.test › Recibos` (concurrencia) |
| **RF-05** Seguimiento | `expedientes`, `historial`, `estado_log` | `fn_dias_habiles`, `fn_semaforo` | `GET /expedientes`, `/expedientes/{nro}` | `api.test › RF-05`, `sql.test › Funciones` |
| **RF-06** Subsanación | `requisito_archivos` (versiones) | `sp_observar_expediente`, `sp_subsanar_requisito` | `POST /expedientes/{nro}/observar`, `/subsanar` | `api.test › ciclo completo` |
| **RF-07** Notificaciones | `notificaciones`, `correos_salida` | `sp_notificar*`, `sp_revisar_plazos` | `GET /notificaciones`, `POST /admin/jobs/plazos` | `api.test › RF-07`, `sql.test › job` |
| **RF-08** Bandeja de oficinas | `v_bandeja_priorizada` | `sp_derivar_expediente`, `sp_emitir_expediente`, `sp_validar_requisito`, `sp_asegurar_operador` | `GET /bandeja`, `POST /expedientes/{nro}/{derivar,aprobar,…}` | `api.test › RF-08` |
| **RF-09** Reportes | `v_seguimiento` | `sp_reporte_resumen`, `sp_reporte_por_dependencia` | `GET /reportes/*` (+`?formato=csv`) | `api.test › RF-09`, `sql.test › Reportes` |
| **RNF-01** Consistencia | — | — | mismo flujo para todos los usuarios | humo en navegador |
| **RNF-02** Integridad de datos | FK, `CHECK`, triggers | `sp_validar_nombre_maestro` | `POST /dependencias` rechaza basura | `api.test`, `utils.test` |
| **RNF-03** Auditoría inmutable | `auditoria`, `auditoria_cabeza` | `sp_auditar`, `sp_auditoria_verificar`, triggers `trg_auditoria_*` | `GET /auditoria`, `/auditoria/verificar` | `api.test › auditoría`, `sql.test` |
| **RNF-04** Accesibilidad | — | — | CSS `institucional` (foco visible, saltar al contenido, movimiento reducido) | revisión manual |
| **RNF-05** Modularidad | — | — | módulos `modules/*`, repositorios, servicios, adaptadores | cobertura por módulo |
