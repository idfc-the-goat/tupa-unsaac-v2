-- GENERADO por database/tools/build-seed.js — no editar a mano.
-- Catálogos base (roles, sedes, periodos, feriados, facultades, escuelas, dependencias, TUPA). Se aplica SIEMPRE, también en producción.
SET NAMES utf8mb4;

INSERT INTO tipos_documento (id, nombre) VALUES
  (1, 'DNI'),
  (2, 'Carné de Extranjería'),
  (3, 'Pasaporte'),
  (4, 'Código Universitario');

INSERT INTO roles (id, codigo, descripcion) VALUES
  (1, 'SOLICITANTE', 'Estudiante, egresado, docente o ciudadano que presenta trámites'),
  (2, 'OPERADOR', 'Personal de una dependencia: valida, observa, deriva y resuelve'),
  (3, 'ADMIN', 'Administrador del sistema: catálogos, TUPA, reportes y auditoría');

INSERT INTO sedes (id, nombre) VALUES
  (1, 'Ciudad Universitaria - Cusco'),
  (2, 'Paraninfo Universitario - Posgrado');

INSERT INTO periodos_academicos (id, codigo, fecha_inicio, fecha_fin) VALUES
  (1, '2026-I', '2026-02-01', '2026-07-31'),
  (2, '2026-II', '2026-08-01', '2026-12-31');

INSERT INTO facultades (id, nombre, sigla) VALUES
  (1, 'Facultad de Ingeniería Eléctrica, Electrónica, Informática y Mecánica', 'FIEEIM'),
  (2, 'Facultad de Derecho y Ciencias Sociales', 'FDCS'),
  (3, 'Facultad de Ciencias de la Salud (Medicina Humana)', 'FCS'),
  (4, 'Facultad de Ciencias Administrativas, Contables, Económicas y Turismo', 'FACACET'),
  (5, 'Facultad de Educación y Ciencias de la Comunicación', 'FECC'),
  (6, 'Escuela de Posgrado UNSAAC', 'POSGRADO');

INSERT INTO escuelas (id, facultad_id, nombre) VALUES
  (1, 1, 'Ingeniería Informática y de Sistemas'),
  (2, 1, 'Ingeniería Eléctrica'),
  (3, 1, 'Ingeniería Electrónica'),
  (4, 1, 'Ingeniería Mecánica'),
  (5, 2, 'Derecho'),
  (6, 3, 'Medicina Humana'),
  (7, 4, 'Contabilidad');

INSERT INTO dependencias (id, nombre, sigla, etiqueta, tipo, facultad_id) VALUES
  (1, 'Unidad de Trámite Documentario', 'UTD', 'UTD - Unidad de Trámite Documentario', 'CENTRAL', NULL),
  (2, 'Decanato de la Facultad (FIEEIM)', 'FIEEIM', 'Decanato de la Facultad (FIEEIM)', 'DECANATO', 1),
  (3, 'Decanato de la Facultad (FDCS)', 'FDCS', 'Decanato de la Facultad (FDCS)', 'DECANATO', 2),
  (4, 'Decanato de la Facultad (FCS)', 'FCS', 'Decanato de la Facultad (FCS)', 'DECANATO', 3),
  (5, 'Decanato de la Facultad (FACACET)', 'FACACET', 'Decanato de la Facultad (FACACET)', 'DECANATO', 4),
  (6, 'Decanato de la Facultad (FECC)', 'FECC', 'Decanato de la Facultad (FECC)', 'DECANATO', 5),
  (7, 'Dirección de Sistemas de Información / Centro de Cómputo', 'DSI', 'Dirección de Sistemas de Información / Centro de Cómputo', 'OFICINA', NULL),
  (8, 'Dirección de Registro y Servicios Académicos', 'DRSA', 'Dirección de Registro y Servicios Académicos (DRSA)', 'OFICINA', NULL),
  (9, 'Dirección Escuela de Posgrado', 'EPG', 'Dirección Escuela de Posgrado', 'OFICINA', 6),
  (10, 'Dirección de Red de Comunicaciones', 'DRC', 'Dirección de Red de Comunicaciones', 'OFICINA', NULL),
  (11, 'Vicerrectorado Académico', 'VRAC', 'Vicerrectorado Académico (VRAC)', 'ORGANO', NULL),
  (12, 'Consejo Universitario', 'CU', 'Consejo Universitario', 'ORGANO', NULL),
  (13, 'Unidad de Biblioteca', 'BIB', 'Unidad de Biblioteca', 'OFICINA', NULL),
  (14, 'Dirección General de Admisión', 'DGA', 'Dirección General de Admisión (DGA)', 'OFICINA', NULL);

INSERT INTO feriados (fecha, descripcion) VALUES
  ('2026-01-01', 'Año Nuevo'),
  ('2026-04-02', 'Jueves Santo'),
  ('2026-04-03', 'Viernes Santo'),
  ('2026-05-01', 'Día del Trabajo'),
  ('2026-06-07', 'Batalla de Arica y Día de la Bandera'),
  ('2026-06-29', 'San Pedro y San Pablo'),
  ('2026-07-23', 'Día de la Fuerza Aérea'),
  ('2026-07-28', 'Fiestas Patrias'),
  ('2026-07-29', 'Fiestas Patrias'),
  ('2026-08-06', 'Batalla de Junín'),
  ('2026-08-30', 'Santa Rosa de Lima'),
  ('2026-10-08', 'Combate de Angamos'),
  ('2026-11-01', 'Todos los Santos'),
  ('2026-12-08', 'Inmaculada Concepción'),
  ('2026-12-09', 'Batalla de Ayacucho'),
  ('2026-12-25', 'Navidad');

INSERT INTO procedimientos (codigo, seccion, pagina, nombre, descripcion, tipo_tasa, tasa_base, etiqueta_tasa, cantidad_max, plazo_dias, calificacion, presenta_en, presenta_dep_id, aprueba_en, aprueba_modo, aprueba_dep_id, apelacion_en, nota_condicional) VALUES
  ('SE510073ED', 'SE', 'Pág. 120', 'Constancia de Tercio, Quinto y Décimo Superior', 'Deja constancia oficial del orden de mérito basado en el promedio aritmético del semestre académico concluido.', 'fixed', 15, 'Pago único', 20, 3, 'Automática', 'UTD - Unidad de Trámite Documentario', 1, 'Decanato de la Facultad', 'DECANATO', NULL, 'Consejo Universitario', 'Verificación automática: El requisito 2 (Informe del Centro de Cómputo del Cuadro de Promedio Aritmético) se solicita internamente con un clic.'),
  ('PA51003F07', 'PA', 'Pág. 37', 'Calificación de Expediente para Optar el Grado Académico de Bachiller y Rotulado de Diploma', 'Procedimiento mediante el cual el egresado solicita ser declarado Apto para optar al Grado Académico de Bachiller.', 'fixed', 415, 'Derecho de bachillerato y rotulado', 20, 20, 'SAN', 'UTD / Secretaría de Filial', 1, 'Decanato de la Facultad', 'DECANATO', NULL, 'Consejo Universitario (Plazo: 15 días hábiles)', 'Nota normativa TUPA: Haber cumplido con el número de créditos exigido en el Plan Curricular. Calificación: Evaluación previa con Silencio Administrativo Negativo (20 días hábiles).'),
  ('PA51008A2B', 'PA', 'Pág. 39', 'Calificación de Expediente para Optar al Título Profesional: Modalidad Sustentación de Tesis', 'El bachiller solicita ser declarado Apto previa calificación de expediente para optar al Título Profesional mediante sustentación de tesis.', 'fixed', 434, 'Derecho de Título por Tesis', 20, 10, 'SAP', 'UTD / Secretaría de Filial', 1, 'Decanato de la Facultad', 'DECANATO', NULL, 'Consejo Universitario', 'Regla condicional por Escuela (Pág. 39 TUPA): Para Medicina Humana se exige constancia de pago a ASPEFAM; para Derecho se exige certificado de SECIGRA o Práctica Forense Externa.'),
  ('PA5100711B', 'PA', 'Pág. 21', 'Convalidación de Asignaturas (Pregrado)', 'Reconocimiento de una o más asignaturas cursadas en otra Facultad, universidad peruana o extranjera.', 'variable', 5, 'S/ 5.00 por cada asignatura a convalidar', 20, 10, 'SAP', 'UTD - Ciudad Universitaria / Filiales', 1, 'Decanato de la Facultad', 'DECANATO', NULL, 'Consejo Universitario', 'Tarifa escalonada según Nota 2 del TUPA (Pág. 21): S/ 5.00 por asignatura. Usa la calculadora superior para ajustar el número de cursos.'),
  ('PA5100AFC2', 'PA', 'Pág. 15', 'Matrícula en Cursos Dirigidos (Estudiantes por Egresar)', 'Facilidad para completar créditos exigidos en ciclo en que no se ofrece la asignatura, en un máximo de dos (2) cursos.', 'variable', 25, 'S/ 25.00 por asignatura (máx. 2 cursos)', 2, 2, 'SAP', 'UTD - Ciudad Universitaria / Filiales', 1, 'Decanato de la Facultad', 'DECANATO', NULL, 'Vicerrectorado Académico (VRAC)', 'Exclusivo para estudiantes en situación por egresar (máximo 2 cursos). Plazo sumarísimo: 2 días hábiles con Silencio Administrativo Positivo.'),
  ('SE51004D55', 'SE', 'Pág. 113', 'Certificado de Estudios de Pregrado (Por Semestre)', 'Documento oficial con los promedios finales de las asignaturas del Plan de Estudios cursadas por semestre académico.', 'variable', 9, 'S/ 9.00 por semestre (desde 1985) | S/ 21.00 (1974-1984)', 20, 2, 'Automática', 'Mesa de Partes de Facultad / Centro de Cómputo', 7, 'Decanato de la Facultad', 'DECANATO', NULL, 'Vicerrectorado Académico', 'Enrutamiento directo: Según la pág. 113 del TUPA, se presenta en Mesa de Partes de la Facultad o Centro de Cómputo (no satura la UTD central).'),
  ('SE510018CA', 'SE', 'Pág. 135', 'Carné Universitario (Emisión Regular DRSA)', 'Entrega del Carné Universitario emitido para alumnos con matrícula vigente a través de la Dirección de Registro y Servicios Académicos.', 'fixed', 12.6, 'Derecho de Carné Universitario', 20, 30, 'Automática', 'Dirección de Registro y Servicios Académicos (DRSA) / Filiales', 8, 'Dirección de Registro y Servicios Académicos (DRSA)', 'DEPENDENCIA', 8, 'Vicerrectorado Académico', 'Mejora clave sobre Pág. 135 del TUPA: El TUPA pedía enviar la foto por correo suelto a servicios.académicos@unsaac.edu.pe. Aquí el validador integrado verifica automáticamente que sea .jpg, 240x288 píxeles, 300 dpi y < 50 KB.'),
  ('PA5100E965', 'PA', 'Pág. 49', 'Acceso a la Información Pública creada u obtenida por la UNSAAC', 'Toda persona solicita información pública sin expresar causa y la recibe de forma gratuita por correo electrónico o pagando costo de reproducción.', 'free', 0, 'Gratuito por correo electrónico (S/ 0.10 hoja A4 | S/ 1.00 CD)', 20, 10, 'SAN', 'UTD - Ciudad Universitaria / Filiales', 1, 'Dirección de Red de Comunicaciones', 'DEPENDENCIA', 10, 'Tribunal de Transparencia y Acceso a la Información Pública', 'Solución a la Nota 1 (Pág. 49 TUPA): El TUPA decía ''El formato N° 1 es proporcionado en ventanilla de la UTD''. Ahora se genera digitalmente aquí con costo S/ 0.00 para entrega por correo.'),
  ('SE5100E38E', 'SE', 'Pág. 153', 'Actualización de Código Ciclo I / Rectificación en Base de Datos Centro de Cómputo', 'Rectificación del código de ciclo del estudiante en la base de datos académica del Centro de Cómputo.', 'fixed', 12, 'Derecho de rectificación', 20, 5, 'Automática', 'UTD - Unidad de Trámite Documentario', 1, 'Dirección de Sistemas de Información / Centro de Cómputo', 'DEPENDENCIA', 7, 'Vicerrectorado Académico', 'Registrado a partir del expediente real N° 26015875 (Figura 5 del Plan de Proyecto). Completar con el texto oficial del TUPA.');

INSERT INTO procedimiento_tipos_usuario (procedimiento_codigo, tipo_usuario) VALUES
  ('SE510073ED', 'ESTUDIANTE'),
  ('SE510073ED', 'EGRESADO'),
  ('PA51003F07', 'ESTUDIANTE'),
  ('PA51003F07', 'EGRESADO'),
  ('PA51008A2B', 'EGRESADO'),
  ('PA5100711B', 'ESTUDIANTE'),
  ('PA5100AFC2', 'ESTUDIANTE'),
  ('SE51004D55', 'ESTUDIANTE'),
  ('SE51004D55', 'EGRESADO'),
  ('SE510018CA', 'ESTUDIANTE'),
  ('PA5100E965', 'ESTUDIANTE'),
  ('PA5100E965', 'EGRESADO'),
  ('PA5100E965', 'DOCENTE'),
  ('PA5100E965', 'ADMINISTRATIVO'),
  ('PA5100E965', 'EXTERNO'),
  ('SE5100E38E', 'ESTUDIANTE');

INSERT INTO requisitos (procedimiento_codigo, clave, orden, nombre, tipo) VALUES
  ('SE510073ED', 'r1', 1, '1. Solicitud dirigida al Rector (FUT autogenerado)', 'fut'),
  ('SE510073ED', 'r2', 2, '2. Informe del Centro de Cómputo del Cuadro de Promedio Aritmético', 'internal'),
  ('SE510073ED', 'r3', 3, '3. Comprobante de pago por derecho de constancia (S/ 15.00)', 'payment'),
  ('PA51003F07', 'r1', 1, '1. Solicitud dirigida al Rector (FUT autogenerado)', 'fut'),
  ('PA51003F07', 'r2', 2, '2. Copia simple de Certificado de Idioma Extranjero y de Computación Básica', 'file'),
  ('PA51003F07', 'r3', 3, '3. Ficha de Seguimiento Académico con conformidad de créditos', 'internal'),
  ('PA51003F07', 'r4', 4, '4. Declaración Jurada de homologación o convalidación (de ser el caso)', 'fut'),
  ('PA51003F07', 'r5', 5, '5. Fotografía digital a color tamaño carné (4x3 cm, terno oscuro, fondo blanco)', 'photo'),
  ('PA51003F07', 'r6', 6, '6. Comprobante de pago por derechos de bachillerato y rotulado (S/ 415.00)', 'payment'),
  ('PA51008A2B', 'r1', 1, '1. Solicitud dirigida al Rector (FUT autogenerado)', 'fut'),
  ('PA51008A2B', 'r2', 2, '2. Copia simple del Diploma de Bachiller', 'file'),
  ('PA51008A2B', 'r3', 3, '3. Declaración Jurada de no tener antecedentes penales ni judiciales', 'fut'),
  ('PA51008A2B', 'r4', 4, '4. Requisito condicional por Escuela (SECIGRA en Derecho / ASPEFAM en Medicina / No aplica en Ingeniería)', 'file'),
  ('PA51008A2B', 'r5', 5, '5. Comprobante de pago por derechos de Título Profesional (S/ 434.00)', 'payment'),
  ('PA5100711B', 'r1', 1, '1. Solicitud dirigida al Rector detallando asignaturas', 'fut'),
  ('PA5100711B', 'r2', 2, '2. Certificado de estudios originales de la universidad/facultad de origen', 'file'),
  ('PA5100711B', 'r3', 3, '3. Sílabos de cada asignatura aprobada visados por el órgano competente', 'file'),
  ('PA5100711B', 'r4', 4, '4. Plan de Estudios autenticado de la Escuela Profesional de origen', 'file'),
  ('PA5100711B', 'r5', 5, '5. Pago por derechos de convalidación (S/ 5.00 x asignatura)', 'payment'),
  ('PA5100AFC2', 'r1', 1, '1. Solicitud dirigida al Rector (FUT autogenerado)', 'fut'),
  ('PA5100AFC2', 'r2', 2, '2. Ficha de Seguimiento Académico (Verificación interna Centro de Cómputo)', 'internal'),
  ('PA5100AFC2', 'r3', 3, '3. Formato de matrícula de curso dirigido firmado por el Director de Escuela', 'file'),
  ('PA5100AFC2', 'r4', 4, '4. Pago por derecho de curso dirigido (S/ 25.00 por asignatura)', 'payment'),
  ('SE51004D55', 'r1', 1, '1. Solicitud dirigida al Rector (FUT autogenerado)', 'fut'),
  ('SE51004D55', 'r2', 2, '2. Fotografía digital tamaño carné a color', 'photo'),
  ('SE51004D55', 'r3', 3, '3. Ficha de Seguimiento Académico (Validación interna)', 'internal'),
  ('SE51004D55', 'r4', 4, '4. Pago por derecho de certificado (S/ 9.00 x semestre)', 'payment'),
  ('SE510018CA', 'r1', 1, '1. Verificación automática de matrícula vigente en el semestre actual', 'internal'),
  ('SE510018CA', 'r2', 2, '2. Fotografía digital .jpg validada (240x288 px, 300 dpi, fondo blanco, < 50 KB)', 'photo'),
  ('SE510018CA', 'r3', 3, '3. Comprobante de pago por derecho de carné universitario (S/ 12.60)', 'payment'),
  ('PA5100E965', 'r1', 1, '1. Formato N° 1 de Acceso a la Información Pública dirigido al Director de Red de Comunicaciones', 'fut'),
  ('PA5100E965', 'r2', 2, '2. Selección de medio de entrega digital por correo electrónico (Gratuito - S/ 0.00)', 'internal'),
  ('SE5100E38E', 'r1', 1, '1. Solicitud dirigida al Rector (FUT autogenerado)', 'fut'),
  ('SE5100E38E', 'r2', 2, '2. Ficha de Matrícula en PDF digital descargada del sistema académico', 'file'),
  ('SE5100E38E', 'r3', 3, '3. Comprobante de pago por derecho de rectificación (S/ 12.00)', 'payment');
