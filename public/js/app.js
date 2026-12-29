      // =========================================================================
      // BASE DE DATOS EN MEMORIA DE PROCEDIMIENTOS OFICIALES DEL TUPA UNSAAC
      // Extraídos fielmente de TUPAUNSAAC_NuevoFormato2021.pdf (R.R. CU-520-2024)
      // =========================================================================
      const TUPA_PROCEDURES = [
        {
          code: "SE510073ED",
          section: "SE",
          page: "Pág. 120",
          name: "Constancia de Tercio, Quinto y Décimo Superior",
          desc: "Deja constancia oficial del orden de mérito basado en el promedio aritmético del semestre académico concluido.",
          feeType: "fixed",
          baseFee: 15.0,
          unitLabel: "Pago único",
          plazoDays: 3,
          calificacion: "Automática",
          presentaEn: "UTD - Unidad de Trámite Documentario",
          apruebaEn: "Decanato de la Facultad",
          apelacionEn: "Consejo Universitario",
          conditionalNote:
            "Verificación automática: El requisito 2 (Informe del Centro de Cómputo del Cuadro de Promedio Aritmético) se solicita internamente con un clic.",
          requirements: [
            {
              id: "r1",
              name: "1. Solicitud dirigida al Rector (FUT autogenerado)",
              type: "fut",
            },
            {
              id: "r2",
              name: "2. Informe del Centro de Cómputo del Cuadro de Promedio Aritmético",
              type: "internal",
            },
            {
              id: "r3",
              name: "3. Comprobante de pago por derecho de constancia (S/ 15.00)",
              type: "payment",
            },
          ],
        },
        {
          code: "PA51003F07",
          section: "PA",
          page: "Pág. 37",
          name: "Calificación de Expediente para Optar el Grado Académico de Bachiller y Rotulado de Diploma",
          desc: "Procedimiento mediante el cual el egresado solicita ser declarado Apto para optar al Grado Académico de Bachiller.",
          feeType: "fixed",
          baseFee: 415.0,
          unitLabel: "Derecho de bachillerato y rotulado",
          plazoDays: 20,
          calificacion: "SAN",
          presentaEn: "UTD / Secretaría de Filial",
          apruebaEn: "Decanato de la Facultad",
          apelacionEn: "Consejo Universitario (Plazo: 15 días hábiles)",
          conditionalNote:
            "Nota normativa TUPA: Haber cumplido con el número de créditos exigido en el Plan Curricular. Calificación: Evaluación previa con Silencio Administrativo Negativo (20 días hábiles).",
          requirements: [
            {
              id: "r1",
              name: "1. Solicitud dirigida al Rector (FUT autogenerado)",
              type: "fut",
            },
            {
              id: "r2",
              name: "2. Copia simple de Certificado de Idioma Extranjero y de Computación Básica",
              type: "file",
            },
            {
              id: "r3",
              name: "3. Ficha de Seguimiento Académico con conformidad de créditos",
              type: "internal",
            },
            {
              id: "r4",
              name: "4. Declaración Jurada de homologación o convalidación (de ser el caso)",
              type: "fut",
            },
            {
              id: "r5",
              name: "5. Fotografía digital a color tamaño carné (4x3 cm, terno oscuro, fondo blanco)",
              type: "photo",
            },
            {
              id: "r6",
              name: "6. Comprobante de pago por derechos de bachillerato y rotulado (S/ 415.00)",
              type: "payment",
            },
          ],
        },
        {
          code: "PA51008A2B",
          section: "PA",
          page: "Pág. 39",
          name: "Calificación de Expediente para Optar al Título Profesional: Modalidad Sustentación de Tesis",
          desc: "El bachiller solicita ser declarado Apto previa calificación de expediente para optar al Título Profesional mediante sustentación de tesis.",
          feeType: "fixed",
          baseFee: 434.0,
          unitLabel: "Derecho de Título por Tesis",
          plazoDays: 10,
          calificacion: "SAP",
          presentaEn: "UTD / Secretaría de Filial",
          apruebaEn: "Decanato de la Facultad",
          apelacionEn: "Consejo Universitario",
          conditionalNote:
            "Regla condicional por Escuela (Pág. 39 TUPA): Para Medicina Humana se exige constancia de pago a ASPEFAM; para Derecho se exige certificado de SECIGRA o Práctica Forense Externa.",
          requirements: [
            {
              id: "r1",
              name: "1. Solicitud dirigida al Rector (FUT autogenerado)",
              type: "fut",
            },
            {
              id: "r2",
              name: "2. Copia simple del Diploma de Bachiller",
              type: "file",
            },
            {
              id: "r3",
              name: "3. Declaración Jurada de no tener antecedentes penales ni judiciales",
              type: "fut",
            },
            {
              id: "r4",
              name: "4. Requisito condicional por Escuela (SECIGRA en Derecho / ASPEFAM en Medicina / No aplica en Ingeniería)",
              type: "file",
            },
            {
              id: "r5",
              name: "5. Comprobante de pago por derechos de Título Profesional (S/ 434.00)",
              type: "payment",
            },
          ],
        },
        {
          code: "PA5100711B",
          section: "PA",
          page: "Pág. 21",
          name: "Convalidación de Asignaturas (Pregrado)",
          desc: "Reconocimiento de una o más asignaturas cursadas en otra Facultad, universidad peruana o extranjera.",
          feeType: "variable",
          baseFee: 5.0,
          unitLabel: "S/ 5.00 por cada asignatura a convalidar",
          plazoDays: 10,
          calificacion: "SAP",
          presentaEn: "UTD - Ciudad Universitaria / Filiales",
          apruebaEn: "Decanato de la Facultad",
          apelacionEn: "Consejo Universitario",
          conditionalNote:
            "Tarifa escalonada según Nota 2 del TUPA (Pág. 21): S/ 5.00 por asignatura. Usa la calculadora superior para ajustar el número de cursos.",
          requirements: [
            {
              id: "r1",
              name: "1. Solicitud dirigida al Rector detallando asignaturas",
              type: "fut",
            },
            {
              id: "r2",
              name: "2. Certificado de estudios originales de la universidad/facultad de origen",
              type: "file",
            },
            {
              id: "r3",
              name: "3. Sílabos de cada asignatura aprobada visados por el órgano competente",
              type: "file",
            },
            {
              id: "r4",
              name: "4. Plan de Estudios autenticado de la Escuela Profesional de origen",
              type: "file",
            },
            {
              id: "r5",
              name: "5. Pago por derechos de convalidación (S/ 5.00 x asignatura)",
              type: "payment",
            },
          ],
        },
        {
          code: "PA5100AFC2",
          section: "PA",
          page: "Pág. 15",
          name: "Matrícula en Cursos Dirigidos (Estudiantes por Egresar)",
          desc: "Facilidad para completar créditos exigidos en ciclo en que no se ofrece la asignatura, en un máximo de dos (2) cursos.",
          feeType: "variable",
          baseFee: 25.0,
          unitLabel: "S/ 25.00 por asignatura (máx. 2 cursos)",
          plazoDays: 2,
          calificacion: "SAP",
          presentaEn: "UTD - Ciudad Universitaria / Filiales",
          apruebaEn: "Decanato de la Facultad",
          apelacionEn: "Vicerrectorado Académico (VRAC)",
          conditionalNote:
            "Exclusivo para estudiantes en situación por egresar (máximo 2 cursos). Plazo sumarísimo: 2 días hábiles con Silencio Administrativo Positivo.",
          requirements: [
            {
              id: "r1",
              name: "1. Solicitud dirigida al Rector (FUT autogenerado)",
              type: "fut",
            },
            {
              id: "r2",
              name: "2. Ficha de Seguimiento Académico (Verificación interna Centro de Cómputo)",
              type: "internal",
            },
            {
              id: "r3",
              name: "3. Formato de matrícula de curso dirigido firmado por el Director de Escuela",
              type: "file",
            },
            {
              id: "r4",
              name: "4. Pago por derecho de curso dirigido (S/ 25.00 por asignatura)",
              type: "payment",
            },
          ],
        },
        {
          code: "SE51004D55",
          section: "SE",
          page: "Pág. 113",
          name: "Certificado de Estudios de Pregrado (Por Semestre)",
          desc: "Documento oficial con los promedios finales de las asignaturas del Plan de Estudios cursadas por semestre académico.",
          feeType: "variable",
          baseFee: 9.0,
          unitLabel: "S/ 9.00 por semestre (desde 1985) | S/ 21.00 (1974-1984)",
          plazoDays: 2,
          calificacion: "Automática",
          presentaEn: "Mesa de Partes de Facultad / Centro de Cómputo",
          apruebaEn: "Decanato de la Facultad",
          apelacionEn: "Vicerrectorado Académico",
          conditionalNote:
            "Enrutamiento directo: Según la pág. 113 del TUPA, se presenta en Mesa de Partes de la Facultad o Centro de Cómputo (no satura la UTD central).",
          requirements: [
            {
              id: "r1",
              name: "1. Solicitud dirigida al Rector (FUT autogenerado)",
              type: "fut",
            },
            {
              id: "r2",
              name: "2. Fotografía digital tamaño carné a color",
              type: "photo",
            },
            {
              id: "r3",
              name: "3. Ficha de Seguimiento Académico (Validación interna)",
              type: "internal",
            },
            {
              id: "r4",
              name: "4. Pago por derecho de certificado (S/ 9.00 x semestre)",
              type: "payment",
            },
          ],
        },
        {
          code: "SE510018CA",
          section: "SE",
          page: "Pág. 135",
          name: "Carné Universitario (Emisión Regular DRSA)",
          desc: "Entrega del Carné Universitario emitido para alumnos con matrícula vigente a través de la Dirección de Registro y Servicios Académicos.",
          feeType: "fixed",
          baseFee: 12.6,
          unitLabel: "Derecho de Carné Universitario",
          plazoDays: 30,
          calificacion: "Automática",
          presentaEn:
            "Dirección de Registro y Servicios Académicos (DRSA) / Filiales",
          apruebaEn: "Dirección de Registro y Servicios Académicos (DRSA)",
          apelacionEn: "Vicerrectorado Académico",
          conditionalNote:
            "Mejora clave sobre Pág. 135 del TUPA: El TUPA pedía enviar la foto por correo suelto a servicios.académicos@unsaac.edu.pe. Aquí el validador integrado verifica automáticamente que sea .jpg, 240x288 píxeles, 300 dpi y < 50 KB.",
          requirements: [
            {
              id: "r1",
              name: "1. Verificación automática de matrícula vigente en el semestre actual",
              type: "internal",
            },
            {
              id: "r2",
              name: "2. Fotografía digital .jpg validada (240x288 px, 300 dpi, fondo blanco, < 50 KB)",
              type: "photo",
            },
            {
              id: "r3",
              name: "3. Comprobante de pago por derecho de carné universitario (S/ 12.60)",
              type: "payment",
            },
          ],
        },
        {
          code: "PA5100E965",
          section: "PA",
          page: "Pág. 49",
          name: "Acceso a la Información Pública creada u obtenida por la UNSAAC",
          desc: "Toda persona solicita información pública sin expresar causa y la recibe de forma gratuita por correo electrónico o pagando costo de reproducción.",
          feeType: "free",
          baseFee: 0.0,
          unitLabel:
            "Gratuito por correo electrónico (S/ 0.10 hoja A4 | S/ 1.00 CD)",
          plazoDays: 10,
          calificacion: "SAN",
          presentaEn: "UTD - Ciudad Universitaria / Filiales",
          apruebaEn: "Dirección de Red de Comunicaciones",
          apelacionEn:
            "Tribunal de Transparencia y Acceso a la Información Pública",
          conditionalNote:
            "Solución a la Nota 1 (Pág. 49 TUPA): El TUPA decía 'El formato N° 1 es proporcionado en ventanilla de la UTD'. Ahora se genera digitalmente aquí con costo S/ 0.00 para entrega por correo.",
          requirements: [
            {
              id: "r1",
              name: "1. Formato N° 1 de Acceso a la Información Pública dirigido al Director de Red de Comunicaciones",
              type: "fut",
            },
            {
              id: "r2",
              name: "2. Selección de medio de entrega digital por correo electrónico (Gratuito - S/ 0.00)",
              type: "internal",
            },
          ],
        },
      ];

      // =========================================================================
      // ESTADO EN MEMORIA DE EXPEDIENTES (INCLUYE LOS CASOS REALES DE CAPTURA 5)
      // =========================================================================
      let expedientes = [
        {
          nroExp: "26042239",
          fecha: "2026-05-05 17:13",
          codigoTupa: "SE510073ED",
          procedimiento: "Constancia de Tercio, Quinto y Décimo Superior",
          solicitante: "LLACTAHUAMANI AYALA, ADRIEL ALFREDO (Cód. 231453)",
          sede: "Ciudad Universitaria - Cusco",
          oficinaOrigen: "UTD - Unidad de Trámite Documentario",
          oficinaActual: "Decanato de la Facultad (FIEEIM)",
          asunto: "CONSTANCIA DE TERCIO, QUINTO Y DÉCIMO SUPERIOR",
          plazoMaxDias: 3,
          diasTranscurridos: 118,
          calificacion: "Automática",
          estado: "PLAZO VENCIDO",
          stageIndex: 2, // 0: Registrado, 1: UTD, 2: En Unidad Aprobadora, 3: Observado, 4: Emitido
          observacion: null,
          montoPagado: "S/ 15.00",
          historial: [
            {
              fecha: "05/05/2026 17:13",
              oficina: "Portal Virtual UNSAAC",
              detalle:
                "Registro de Solicitud Valorada N° 42233 por el estudiante (1 folio).",
            },
            {
              fecha: "06/05/2026 08:30",
              oficina: "UTD - Unidad de Trámite Documentario",
              detalle:
                "Recepción en bandeja UTD. En el sistema anterior (PLADDES v2.0.1) quedó estancado como 'PENDIENTE' sin alerta de plazo.",
            },
            {
              fecha: "26/10/2026 09:00",
              oficina: "Motor de Control TUPA v3.0",
              detalle:
                "ALERTA ROJA: Plazo legal de 3 días hábiles (Pág. 120 TUPA) excedido. Priorizado en bandeja de Decanato para emisión inmediata.",
            },
          ],
        },
        {
          nroExp: "26015875",
          fecha: "2026-02-20 09:30",
          codigoTupa: "SE5100E38E",
          procedimiento:
            "Actualización de Código Ciclo I / Rectificación en Base de Datos Centro de Cómputo",
          solicitante: "LLACTAHUAMANI AYALA, ADRIEL ALFREDO (Cód. 231453)",
          sede: "Ciudad Universitaria - Cusco",
          oficinaOrigen: "UTD - Unidad de Trámite Documentario",
          oficinaActual:
            "Dirección de Sistemas de Información / Centro de Cómputo",
          asunto: "ACTUALIZACIÓN DE CÓDIGO CICLO I (SOLICITUD VALORADA 15869)",
          plazoMaxDias: 5,
          diasTranscurridos: 4,
          calificacion: "Automática",
          estado: "OBSERVADO",
          stageIndex: 3,
          observacion:
            "El archivo adjunto de la Ficha de Matrícula presenta baja resolución en el sello. Por favor adjunte el PDF digital descargado del sistema académico para proceder con la emisión.",
          montoPagado: "S/ 12.00",
          historial: [
            {
              fecha: "20/02/2026 09:30",
              oficina: "Portal Virtual UNSAAC",
              detalle: "Registro inicial de Solicitud Valorada 15869.",
            },
            {
              fecha: "24/10/2026 11:15",
              oficina: "UTD - Unidad de Trámite Documentario",
              detalle:
                "Derivado a Dirección de Sistemas de Información según ruta oficial pág. 153 del TUPA.",
            },
            {
              fecha: "25/10/2026 16:40",
              oficina: "Dirección de Sistemas de Información",
              detalle:
                "OBSERVADO: Se solicita subsanar en línea el documento de respaldo sin perder el N° de expediente.",
            },
          ],
        },
        {
          nroExp: "26089104",
          fecha: "2026-10-25 10:15",
          codigoTupa: "PA5100AFC2",
          procedimiento:
            "Matrícula en Cursos Dirigidos (Estudiantes por Egresar)",
          solicitante: "AYTE NOA, ALVARO ALONSO (Cód. 231454)",
          sede: "Ciudad Universitaria - Cusco",
          oficinaOrigen: "UTD - Unidad de Trámite Documentario",
          oficinaActual: "Decanato de la Facultad (FIEEIM)",
          asunto: "MATRÍCULA EN 02 CURSOS DIRIGIDOS SEMESTRE 2026-2",
          plazoMaxDias: 2,
          diasTranscurridos: 1,
          calificacion: "SAP",
          estado: "EN EVALUACIÓN",
          stageIndex: 2,
          observacion: null,
          montoPagado: "S/ 50.00 (2 cursos)",
          historial: [
            {
              fecha: "25/10/2026 10:15",
              oficina: "Portal Virtual UNSAAC",
              detalle:
                "Solicitud registrada con validación individual de los 4 requisitos del código PA5100AFC2.",
            },
            {
              fecha: "25/10/2026 11:00",
              oficina: "UTD - Unidad de Trámite Documentario",
              detalle:
                "Requisitos conformes. Derivado automáticamente al Decanato de la FIEEIM.",
            },
            {
              fecha: "26/10/2026 08:20",
              oficina: "Decanato de la Facultad (FIEEIM)",
              detalle:
                "En evaluación por el Decano (Día 1 de 2 días hábiles — En plazo legal).",
            },
          ],
        },
      ];

      let notificaciones = [
        {
          id: "n1",
          fecha: "Hace 10 minutos",
          nroExp: "26015875",
          tipo: "OBSERVACION",
          titulo:
            "⚠️ Requisito observado en Exp. N° 26015875 — Subsanación en línea habilitada",
          mensaje:
            "La Dirección de Sistemas de Información observó el archivo adjunto en tu trámite 'Actualización de Código Ciclo I'. Puedes subir el documento corregido desde aquí sin acudir a ventanilla.",
          leido: false,
        },
        {
          id: "n2",
          fecha: "Hoy, 09:00",
          nroExp: "26042239",
          tipo: "ALERTA_PLAZO",
          titulo:
            "⏰ Alerta de Plazo TUPA excedido en Exp. N° 26042239 (SE510073ED)",
          mensaje:
            "Tu trámite 'Constancia de Tercio, Quinto y Décimo Superior' tiene un plazo legal máximo de 3 días hábiles según la pág. 120 del TUPA. Se ha enviado alerta prioritaria al Decanato.",
          leido: false,
        },
        {
          id: "n3",
          fecha: "Ayer, 11:00",
          nroExp: "26089104",
          tipo: "DERIVACION",
          titulo:
            "✅ Expediente N° 26089104 derivado automáticamente al Decanato FIEEIM",
          mensaje:
            "La UTD validó tus 4 requisitos de 'Matrícula en Cursos Dirigidos (PA5100AFC2)'. El trámite se encuentra en el Día 1 de 2 días hábiles (Silencio Administrativo Positivo).",
          leido: false,
        },
      ];

      let currentView = "catalogo";
      let currentRole = "student";
      let selectedProcCode = "SE510073ED";
      let regRequirementState = {};
      let selectedTimelineExp = "26042239";
      let activeSubsanarExp = null;
      let officeChartInstance = null;
      let statusChartInstance = null;

      // Datos de los 3 integrantes para autocompletado rápido
      const TEAM_STUDENTS = {
        231453: {
          nombres: "LLACTAHUAMANI AYALA, ADRIEL ALFREDO",
          facultad:
            "Facultad de Ingeniería Eléctrica, Electrónica, Informática y Mecánica",
          escuela: "Ingeniería Informática y de Sistemas",
          correo: "231453@unsaac.edu.pe",
        },
        231454: {
          nombres: "AYTE NOA, ALVARO ALONSO",
          facultad:
            "Facultad de Ingeniería Eléctrica, Electrónica, Informática y Mecánica",
          escuela: "Ingeniería Informática y de Sistemas",
          correo: "231454@unsaac.edu.pe",
        },
        231455: {
          nombres: "SUCA HILARES, GABRIEL CALEB",
          facultad:
            "Facultad de Ingeniería Eléctrica, Electrónica, Informática y Mecánica",
          escuela: "Ingeniería Informática y de Sistemas",
          correo: "231455@unsaac.edu.pe",
        },
      };

      // =========================================================================
      // UTILIDADES VISUALES Y TOAST
      // =========================================================================
      function showToast(msg, icon = "✅") {
        const banner = document.getElementById("toastBanner");
        document.getElementById("toastIcon").textContent = icon;
        document.getElementById("toastMessage").textContent = msg;
        banner.classList.remove("hidden");
        if (window._toastTimer) clearTimeout(window._toastTimer);
        window._toastTimer = setTimeout(() => {
          banner.classList.add("hidden");
        }, 3800);
      }

      function switchView(viewName) {
        currentView = viewName;
        document
          .querySelectorAll(".view-panel")
          .forEach((el) => el.classList.add("hidden"));
        const target = document.getElementById("view-" + viewName);
        if (target) target.classList.remove("hidden");

        document.querySelectorAll(".nav-tab-btn").forEach((btn) => {
          if (btn.dataset.view === viewName) {
            btn.className =
              "nav-tab-btn w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition bg-rose-900 text-white shadow-sm";
          } else {
            btn.className =
              "nav-tab-btn w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition text-slate-700 hover:bg-slate-100";
          }
        });

        if (viewName === "seguimiento") {
          renderTrackingTable();
          renderTimelineDetail(selectedTimelineExp);
        } else if (viewName === "notificaciones") {
          renderNotifications();
        } else if (viewName === "recursos") {
          populateRecursosSelect();
        } else if (viewName === "admin") {
          renderAdminInbox();
          renderAdminCharts();
        }
      }

      // =========================================================================
      // VISTA 1: RENDERIZADO DEL CATÁLOGO TUPA Y CALCULADORA
      // =========================================================================
      function renderCatalogo() {
        const q = document
          .getElementById("tupaSearchInput")
          .value.trim()
          .toLowerCase();
        const sec = document.getElementById("tupaSectionFilter").value;
        const cal = document.getElementById("tupaCalifFilter").value;
        const grid = document.getElementById("tupaCardsGrid");

        const filtered = TUPA_PROCEDURES.filter((item) => {
          const matchQ =
            !q ||
            item.code.toLowerCase().includes(q) ||
            item.name.toLowerCase().includes(q) ||
            item.desc.toLowerCase().includes(q);
          const matchSec = sec === "ALL" || item.section === sec;
          const matchCal = cal === "ALL" || item.calificacion === cal;
          return matchQ && matchSec && matchCal;
        });

        if (filtered.length === 0) {
          grid.innerHTML = `<div class="col-span-2 bg-white rounded-xl p-8 text-center border border-slate-200 text-xs text-slate-500">No se encontraron procedimientos con ese filtro. Intenta buscar otra palabra clave o código PA/SE.</div>`;
          return;
        }

        grid.innerHTML = filtered
          .map((item) => {
            const calBadge =
              item.calificacion === "Automática"
                ? `<span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">Aprobación Automática</span>`
                : item.calificacion === "SAP"
                  ? `<span class="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-bold text-[10px]">Silencio Positivo (SAP)</span>`
                  : `<span class="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">Silencio Negativo (SAN)</span>`;

            const feeText =
              item.feeType === "free"
                ? "Gratuito (S/ 0.00)"
                : item.feeType === "variable"
                  ? `S/ ${item.baseFee.toFixed(2)} (Escalonado)`
                  : `S/ ${item.baseFee.toFixed(2)}`;

            const reqHtml = item.requirements
              .map(
                (r) =>
                  `<li class="text-[11px] text-slate-600 flex items-start gap-1.5"><span class="text-rose-800 font-bold">•</span><span>${r.name}</span></li>`,
              )
              .join("");

            return `
          <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col justify-between gap-3 hover:border-rose-300 transition">
            <div class="space-y-2">
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <span class="px-2.5 py-0.5 rounded-md bg-rose-900 text-white font-extrabold text-xs">${item.code} · ${item.page}</span>
                <div class="flex items-center gap-1.5">
                  <span class="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-bold text-[10px]">⏱ Plazo: ${item.plazoDays} día(s) hábiles</span>
                  ${calBadge}
                </div>
              </div>
              <h3 class="text-sm font-extrabold text-slate-900 leading-snug">${item.name}</h3>
              <p class="text-xs text-slate-600 leading-relaxed">${item.desc}</p>

              <div class="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                <div class="text-[11px] font-bold text-slate-700">Requisitos Oficiales del TUPA (${item.requirements.length}):</div>
                <ul class="space-y-0.5">${reqHtml}</ul>
              </div>

              <div class="grid grid-cols-2 gap-2 text-[11px] pt-1">
                <div class="p-2 rounded bg-slate-50 border border-slate-100">
                  <span class="text-slate-400 font-semibold block">Presentación:</span>
                  <span class="font-bold text-slate-700">${item.presentaEn}</span>
                </div>
                <div class="p-2 rounded bg-slate-50 border border-slate-100">
                  <span class="text-slate-400 font-semibold block">Unidad que Aprueba:</span>
                  <span class="font-bold text-slate-700">${item.apruebaEn}</span>
                </div>
              </div>
            </div>

            <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <div>
                <div class="text-[10px] font-bold uppercase text-slate-400">${item.unitLabel}</div>
                <div class="text-sm font-extrabold text-rose-900">${feeText}</div>
              </div>
              <button type="button" data-startproc="${item.code}" class="start-proc-btn px-3.5 py-2 rounded-lg bg-rose-900 text-white text-xs font-bold hover:bg-rose-800 transition shadow-sm">
                Iniciar este Trámite →
              </button>
            </div>
          </div>
        `;
          })
          .join("");

        grid.querySelectorAll(".start-proc-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            const code = btn.dataset.startproc;
            selectedProcCode = code;
            document.getElementById("regProcSelect").value = code;
            loadProcedureIntoStep2(code);
            switchView("registro");
            setRegistrationStep(1);
            showToast(
              `Procedimiento ${code} precargado en el asistente guiado.`,
              "📝",
            );
          });
        });
      }

      // =========================================================================
      // VISTA 2: ASISTENTE DE REGISTRO EN 3 PASOS
      // =========================================================================
      function populateProcSelect() {
        const sel = document.getElementById("regProcSelect");
        sel.innerHTML = TUPA_PROCEDURES.map(
          (p) =>
            `<option value="${p.code}">${p.code} — ${p.name} (${p.plazoDays} días hábiles)</option>`,
        ).join("");
        sel.value = selectedProcCode;
        loadProcedureIntoStep2(selectedProcCode);
      }

      function setRegistrationStep(stepNum) {
        document
          .getElementById("regStep1Panel")
          .classList.toggle("hidden", stepNum !== 1);
        document
          .getElementById("regStep2Panel")
          .classList.toggle("hidden", stepNum !== 2);
        document
          .getElementById("regStep3Panel")
          .classList.toggle("hidden", stepNum !== 3);

        document.querySelectorAll(".reg-step-indicator").forEach((ind) => {
          const s = parseInt(ind.dataset.step, 10);
          if (s === stepNum) {
            ind.className =
              "reg-step-indicator flex items-center gap-2 p-2.5 rounded-lg border text-left transition step-active";
          } else if (s < stepNum) {
            ind.className =
              "reg-step-indicator flex items-center gap-2 p-2.5 rounded-lg border text-left transition step-done";
          } else {
            ind.className =
              "reg-step-indicator flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-600 text-left transition";
          }
        });

        if (stepNum === 3) {
          renderStep3Summary();
        }
      }

      function getCalculatedFee(proc) {
        if (proc.feeType === "free") return 0;
        if (proc.feeType === "variable") {
          const qty = Math.max(
            1,
            parseInt(
              document.getElementById("regVarQtyInput").value || "1",
              10,
            ),
          );
          return proc.baseFee * qty;
        }
        return proc.baseFee;
      }

      function loadProcedureIntoStep2(code) {
        const proc =
          TUPA_PROCEDURES.find((p) => p.code === code) || TUPA_PROCEDURES[0];
        selectedProcCode = proc.code;

        document.getElementById("regAutoRouteText").textContent =
          `${proc.presentaEn} ➔ ${proc.apruebaEn}`;
        document.getElementById("regAutoPlazoText").textContent =
          `Plazo TUPA: ${proc.plazoDays} día(s) hábiles · Calificación: ${proc.calificacion}`;
        document.getElementById("regConditionalNoteBox").textContent =
          proc.conditionalNote;
        document.getElementById("regAsuntoInput").value =
          `SOLICITO ${proc.name.toUpperCase()} (${proc.code})`;

        const varBox = document.getElementById("regVariableFeeBox");
        if (proc.feeType === "variable") {
          varBox.classList.remove("hidden");
          document.getElementById("regVarHint").textContent = proc.unitLabel;
        } else {
          varBox.classList.add("hidden");
        }

        updateFeeBadges(proc);

        regRequirementState = {};
        proc.requirements.forEach((r) => {
          regRequirementState[r.id] = { done: false, fileName: "" };
        });
        renderStep2Requirements(proc);
      }

      function updateFeeBadges(proc) {
        const total = getCalculatedFee(proc);
        const totalStr =
          total === 0 ? "Gratuito (S/ 0.00)" : `S/ ${total.toFixed(2)}`;
        document.getElementById("regCalculatedTotalBadge").textContent =
          totalStr;
        document.getElementById("regFeeDisplayBadge").textContent =
          `Derecho TUPA: ${totalStr}`;
      }

      function renderStep2Requirements(proc) {
        const container = document.getElementById("regRequirementsList");
        container.innerHTML = proc.requirements
          .map((r) => {
            const st = regRequirementState[r.id] || {
              done: false,
              fileName: "",
            };
            const badgeHtml = st.done
              ? `<span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">✓ Validado: ${st.fileName}</span>`
              : `<span class="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">Obligatorio TUPA</span>`;

            let actionBtnText = "📎 Adjuntar PDF Digital";
            if (r.type === "fut")
              actionBtnText = "⚡ Autogenerar Formato Prellenado";
            if (r.type === "internal")
              actionBtnText = "🔄 Verificar con BD UNSAAC";
            if (r.type === "photo")
              actionBtnText = "📷 Validar Foto (240x288 px, 300 dpi)";
            if (r.type === "payment")
              actionBtnText = "💳 Vincular Recibo Caja UNSAAC";

            return `
          <div class="p-3 rounded-xl border ${st.done ? "border-emerald-300 bg-emerald-50/40" : "border-slate-200 bg-white"} flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div class="space-y-0.5">
              <div class="text-xs font-bold text-slate-800">${r.name}</div>
              <div>${badgeHtml}</div>
            </div>
            <button type="button" data-reqid="${r.id}" data-reqtype="${r.type}" class="req-action-btn px-3 py-1.5 rounded-lg text-xs font-semibold transition shrink-0 ${st.done ? "bg-emerald-700 text-white" : "bg-slate-100 hover:bg-rose-900 hover:text-white text-slate-800 border border-slate-300"}">
              ${st.done ? "✓ Requisito Completado" : actionBtnText}
            </button>
          </div>
        `;
          })
          .join("");

        container.querySelectorAll(".req-action-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            const rId = btn.dataset.reqid;
            const rType = btn.dataset.reqtype;
            let sampleFile = "Requisito_Validado_231453.pdf";
            if (rType === "fut")
              sampleFile = "FUT_Solicitud_Rector_Autogenerada.pdf";
            if (rType === "internal")
              sampleFile = "Verificado_Centro_Computo_UNSAAC_OK";
            if (rType === "photo")
              sampleFile = "231453.jpg (240x288px, 300dpi, 38KB - OK)";
            if (rType === "payment")
              sampleFile =
                document.getElementById("regReciboNro").value ||
                "REC-2026-88412";

            regRequirementState[rId] = { done: true, fileName: sampleFile };
            renderStep2Requirements(proc);
            showToast(`Requisito validado: ${sampleFile}`, "✅");
          });
        });
      }

      function renderStep3Summary() {
        const proc =
          TUPA_PROCEDURES.find((p) => p.code === selectedProcCode) ||
          TUPA_PROCEDURES[0];
        const total = getCalculatedFee(proc);
        const nombres = document.getElementById("regNombresInput").value;
        const codigo = document.getElementById("regCodigoInput").value;
        const escuela = document.getElementById("regEscuelaSelect").value;
        const sede = document.getElementById("regSedeSelect").value;
        const asunto = document.getElementById("regAsuntoInput").value;

        document.getElementById("confirmPlazoBadge").textContent =
          `${proc.plazoDays} día(s) hábiles (${proc.calificacion})`;
        document.getElementById("regConfirmSummaryCard").innerHTML = `
        <div><span class="text-slate-400 font-semibold block">Solicitante Validado:</span><span class="font-bold text-slate-900">${nombres} (Cód. ${codigo})</span></div>
        <div><span class="text-slate-400 font-semibold block">Escuela Profesional y Sede:</span><span class="font-bold text-slate-900">${escuela} · ${sede}</span></div>
        <div><span class="text-slate-400 font-semibold block">Procedimiento TUPA:</span><span class="font-bold text-rose-900">${proc.code} — ${proc.name}</span></div>
        <div><span class="text-slate-400 font-semibold block">Ruta Oficial Automática:</span><span class="font-bold text-slate-900">${proc.presentaEn} ➔ ${proc.apruebaEn}</span></div>
        <div><span class="text-slate-400 font-semibold block">Asunto / Sumilla:</span><span class="font-bold text-slate-900">${asunto}</span></div>
        <div><span class="text-slate-400 font-semibold block">Derecho Pagado / Validado:</span><span class="font-bold text-emerald-700">S/ ${total.toFixed(2)} (Recibo ${document.getElementById("regReciboNro").value})</span></div>
      `;
      }

      // =========================================================================
      // VISTA 3: TABLA DE SEGUIMIENTO Y LÍNEA DE TIEMPO VISUAL
      // =========================================================================
      function renderTrackingTable() {
        const q = document
          .getElementById("trackSearchInput")
          .value.trim()
          .toLowerCase();
        const stFilter = document.getElementById("trackStatusFilter").value;
        const tbody = document.getElementById("trackingTableBody");
        document.getElementById("sideExpCount").textContent = String(
          expedientes.length,
        );

        const filtered = expedientes.filter((e) => {
          const matchQ =
            !q ||
            e.nroExp.toLowerCase().includes(q) ||
            e.codigoTupa.toLowerCase().includes(q) ||
            e.procedimiento.toLowerCase().includes(q) ||
            e.asunto.toLowerCase().includes(q);
          const matchSt = stFilter === "ALL" || e.estado === stFilter;
          return matchQ && matchSt;
        });

        tbody.innerHTML = filtered
          .map((e) => {
            const isSelected = e.nroExp === selectedTimelineExp;
            let semHtml = "";
            if (e.estado === "PLAZO VENCIDO") {
              semHtml = `<span class="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[11px]">🔴 Vencido (${e.diasTranscurridos}d / Máx ${e.plazoMaxDias}d TUPA)</span>`;
            } else if (e.estado === "OBSERVADO") {
              semHtml = `<span class="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[11px]">🟡 Pausado por Observación (${e.diasTranscurridos}d / ${e.plazoMaxDias}d)</span>`;
            } else if (e.estado === "EMITIDO") {
              semHtml = `<span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[11px]">🟢 Atendido en plazo (${e.diasTranscurridos}d / ${e.plazoMaxDias}d)</span>`;
            } else {
              semHtml = `<span class="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-bold text-[11px]">🟢 En plazo legal (Día ${e.diasTranscurridos} de ${e.plazoMaxDias}d · ${e.calificacion})</span>`;
            }

            let stBadge = `<span class="px-2.5 py-0.5 rounded-full font-extrabold text-[10px] bg-blue-100 text-blue-900">${e.estado}</span>`;
            if (e.estado === "PLAZO VENCIDO")
              stBadge = `<span class="px-2.5 py-0.5 rounded-full font-extrabold text-[10px] bg-rose-100 text-rose-900">PLAZO TUPA VENCIDO</span>`;
            if (e.estado === "OBSERVADO")
              stBadge = `<span class="px-2.5 py-0.5 rounded-full font-extrabold text-[10px] bg-amber-100 text-amber-900">OBSERVADO · SUBSANAR</span>`;
            if (e.estado === "EMITIDO")
              stBadge = `<span class="px-2.5 py-0.5 rounded-full font-extrabold text-[10px] bg-emerald-100 text-emerald-900">RESUELTO / EMITIDO</span>`;

            return `
          <tr class="${isSelected ? "bg-rose-50/70" : "hover:bg-slate-50"} transition">
            <td class="py-3 px-3 font-extrabold text-rose-950">
              <div>Exp. ${e.nroExp}</div>
              <div class="text-[10px] font-normal text-slate-500">${e.fecha}</div>
            </td>
            <td class="py-3 px-3">
              <div class="font-bold text-slate-900">${e.codigoTupa} — ${e.procedimiento}</div>
              <div class="text-[11px] text-slate-500 truncate max-w-xs">${e.asunto}</div>
            </td>
            <td class="py-3 px-3">
              <div class="text-[11px] font-semibold text-slate-700">${e.oficinaOrigen}</div>
              <div class="text-[11px] text-rose-900 font-bold">➔ ${e.oficinaActual}</div>
            </td>
            <td class="py-3 px-3">${semHtml}</td>
            <td class="py-3 px-3">${stBadge}</td>
            <td class="py-3 px-3 text-right space-x-1 whitespace-nowrap">
              <button type="button" data-selectexp="${e.nroExp}" class="select-exp-btn px-2.5 py-1 rounded bg-slate-800 text-white font-semibold text-[11px] hover:bg-slate-700">
                Ver Tracking
              </button>
              ${e.estado === "OBSERVADO" ? `<button type="button" data-subexp="${e.nroExp}" class="open-sub-btn px-2.5 py-1 rounded bg-amber-500 text-slate-950 font-bold text-[11px] hover:bg-amber-400">Subsanar</button>` : ""}
            </td>
          </tr>
        `;
          })
          .join("");

        tbody.querySelectorAll(".select-exp-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            selectedTimelineExp = btn.dataset.selectexp;
            renderTrackingTable();
            renderTimelineDetail(selectedTimelineExp);
          });
        });

        tbody.querySelectorAll(".open-sub-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            openSubsanarModal(btn.dataset.subexp);
          });
        });
      }

      function renderTimelineDetail(nroExp) {
        const exp =
          expedientes.find((e) => e.nroExp === nroExp) || expedientes[0];
        const container = document.getElementById("timelineDetailCard");
        if (!exp) return;

        const stages = [
          { title: "1. Registrado", sub: "Requisitos TUPA validados" },
          { title: "2. Mesa de Partes", sub: exp.oficinaOrigen },
          { title: "3. Unidad Aprobadora", sub: exp.oficinaActual },
          {
            title: "4. Validación / Obs.",
            sub:
              exp.estado === "OBSERVADO"
                ? "Subsanación requerida"
                : "Sin observaciones",
          },
          { title: "5. Documento Emitido", sub: "Resolución / Constancia QR" },
        ];

        const stagesHtml = stages
          .map((st, idx) => {
            let circleClass = "bg-slate-200 text-slate-600";
            if (exp.estado === "EMITIDO" || idx < exp.stageIndex) {
              circleClass = "bg-emerald-600 text-white";
            } else if (idx === exp.stageIndex) {
              circleClass =
                exp.estado === "OBSERVADO"
                  ? "bg-amber-500 text-slate-950 ring-4 ring-amber-100"
                  : "bg-rose-900 text-white ring-4 ring-rose-100";
            }
            return `
          <div class="flex-1 flex flex-col items-center text-center relative">
            <div class="w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-xs ${circleClass}">
              ${idx + 1}
            </div>
            <div class="text-xs font-bold text-slate-800 mt-1.5">${st.title}</div>
            <div class="text-[10px] text-slate-500 leading-tight">${st.sub}</div>
          </div>
        `;
          })
          .join("");

        const histHtml = exp.historial
          .map(
            (h) => `
        <div class="flex items-start gap-3 text-xs border-l-2 border-rose-800 pl-3 py-1">
          <span class="font-bold text-slate-500 shrink-0 w-32">${h.fecha}</span>
          <div>
            <span class="font-bold text-rose-950">${h.oficina}:</span>
            <span class="text-slate-700"> ${h.detalle}</span>
          </div>
        </div>
      `,
          )
          .join("");

        container.innerHTML = `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <span class="text-[11px] font-bold uppercase text-rose-800">Línea de Tiempo Detallada · Expediente N° ${exp.nroExp}</span>
            <h3 class="text-base font-extrabold text-slate-900">${exp.codigoTupa} — ${exp.procedimiento}</h3>
            <p class="text-xs text-slate-500">Solicitante: ${exp.solicitante} · Sede: ${exp.sede}</p>
          </div>
          <div class="flex gap-2">
            ${exp.estado === "OBSERVADO" ? `<button type="button" id="btnTimelineSubsanar" class="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-extrabold hover:bg-amber-400">📤 Subsanar Requisito Ahora</button>` : ""}
            <button type="button" id="btnTimelineImpugnar" class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold border border-slate-300">⚖️ Reconsideración / Apelación</button>
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-5 gap-3 py-3 bg-slate-50 rounded-xl px-3 border border-slate-200">
          ${stagesHtml}
        </div>

        <div class="space-y-2">
          <div class="text-xs font-bold uppercase tracking-wider text-slate-500">Bitácora de Trazabilidad y Movimientos entre Oficinas (Ley N° 27444):</div>
          <div class="space-y-1.5">${histHtml}</div>
        </div>
      `;

        const btnSub = document.getElementById("btnTimelineSubsanar");
        if (btnSub) {
          btnSub.addEventListener("click", () => openSubsanarModal(exp.nroExp));
        }
        const btnImp = document.getElementById("btnTimelineImpugnar");
        if (btnImp) {
          btnImp.addEventListener("click", () => {
            switchView("recursos");
            document.getElementById("recExpSelect").value = exp.nroExp;
          });
        }
      }

      // =========================================================================
      // VISTA 4: NOTIFICACIONES Y MODAL DE SUBSANACIÓN EN LÍNEA
      // =========================================================================
      function updateNotifBadges() {
        const unread = notificaciones.filter((n) => !n.leido).length;
        document.getElementById("notifBadgeCount").textContent = String(unread);
        document.getElementById("sideNotifCount").textContent = String(unread);
      }

      function renderNotifications() {
        updateNotifBadges();
        const container = document.getElementById("notificationsListContainer");
        container.innerHTML = notificaciones
          .map(
            (n) => `
        <div class="p-4 rounded-xl border ${n.leido ? "border-slate-200 bg-white" : "border-amber-300 bg-amber-50/50"} flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="space-y-1">
            <div class="flex items-center gap-2">
              <span class="text-xs font-extrabold text-slate-900">${n.titulo}</span>
              <span class="text-[11px] text-slate-400 font-medium">${n.fecha}</span>
            </div>
            <p class="text-xs text-slate-700">${n.mensaje}</p>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            ${n.tipo === "OBSERVACION" ? `<button type="button" data-subexp="${n.nroExp}" class="notif-sub-btn px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400">Subsanar Archivo</button>` : ""}
            <button type="button" data-viewexp="${n.nroExp}" class="notif-track-btn px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-semibold hover:bg-slate-700">Ver Expediente</button>
          </div>
        </div>
      `,
          )
          .join("");

        container.querySelectorAll(".notif-sub-btn").forEach((btn) => {
          btn.addEventListener("click", () =>
            openSubsanarModal(btn.dataset.subexp),
          );
        });
        container.querySelectorAll(".notif-track-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            selectedTimelineExp = btn.dataset.viewexp;
            switchView("seguimiento");
          });
        });
      }

      function openSubsanarModal(nroExp) {
        const exp = expedientes.find((e) => e.nroExp === nroExp);
        if (!exp) return;
        activeSubsanarExp = exp.nroExp;
        document.getElementById("subModalTitle").textContent =
          `Subsanar Expediente N° ${exp.nroExp} (${exp.codigoTupa})`;
        document.getElementById("subModalObsText").textContent =
          exp.observacion ||
          "El documento adjunto requiere subsanación de legibilidad conforme al TUPA.";
        const modal = document.getElementById("modalSubsanar");
        modal.classList.remove("hidden");
        modal.classList.add("flex");
      }

      function closeSubsanarModal() {
        const modal = document.getElementById("modalSubsanar");
        modal.classList.add("hidden");
        modal.classList.remove("flex");
      }

      // =========================================================================
      // VISTA 5: RECURSOS DE RECONSIDERACIÓN Y APELACIÓN
      // =========================================================================
      function populateRecursosSelect() {
        const sel = document.getElementById("recExpSelect");
        sel.innerHTML = expedientes
          .map(
            (e) =>
              `<option value="${e.nroExp}">Exp. ${e.nroExp} — ${e.codigoTupa} (${e.procedimiento})</option>`,
          )
          .join("");
      }

      // =========================================================================
      // VISTA 6: BANDEJA ADMINISTRATIVA (OPERADOR UTD / DECANATO) Y GRÁFICOS
      // =========================================================================
      function renderAdminInbox() {
        const officeFilter = document.getElementById("adminOfficeFilter").value;
        const tbody = document.getElementById("adminInboxTableBody");

        document.getElementById("kpiTotalExp").textContent = String(
          expedientes.length,
        );
        document.getElementById("kpiOverdueExp").textContent = String(
          expedientes.filter((e) => e.estado === "PLAZO VENCIDO").length,
        );
        document.getElementById("kpiObservedExp").textContent = String(
          expedientes.filter((e) => e.estado === "OBSERVADO").length,
        );

        const filtered = expedientes.filter((e) => {
          if (officeFilter === "ALL") return true;
          return (
            e.oficinaActual.includes(officeFilter) ||
            e.oficinaOrigen.includes(officeFilter)
          );
        });

        tbody.innerHTML = filtered
          .map(
            (e) => `
        <tr class="hover:bg-slate-50">
          <td class="py-3 px-3">
            <div class="font-extrabold text-slate-900">Exp. ${e.nroExp}</div>
            <div class="text-[11px] text-slate-500">${e.solicitante}</div>
          </td>
          <td class="py-3 px-3">
            <div class="font-bold text-rose-900">${e.codigoTupa}</div>
            <div class="text-[11px] text-slate-700">${e.procedimiento}</div>
          </td>
          <td class="py-3 px-3 text-[11px]">
            <div class="font-semibold text-slate-800">${e.oficinaActual}</div>
            <div class="text-slate-500">${e.sede}</div>
          </td>
          <td class="py-3 px-3 text-[11px]">
            <div class="font-bold">${e.diasTranscurridos} de ${e.plazoMaxDias} días hábiles</div>
            <div class="text-slate-500">Calificación: ${e.calificacion}</div>
          </td>
          <td class="py-3 px-3">
            <span class="px-2 py-0.5 rounded font-bold text-[10px] ${e.estado === "EMITIDO" ? "bg-emerald-100 text-emerald-800" : e.estado === "PLAZO VENCIDO" ? "bg-rose-100 text-rose-800" : e.estado === "OBSERVADO" ? "bg-amber-100 text-amber-800" : "bg-blue-100 text-blue-800"}">${e.estado}</span>
          </td>
          <td class="py-3 px-3 text-right space-x-1 whitespace-nowrap">
            <button type="button" data-approveexp="${e.nroExp}" class="admin-approve-btn px-2.5 py-1 rounded bg-emerald-700 text-white font-bold text-[11px] hover:bg-emerald-600">
              ✓ Aprobar y Emitir
            </button>
            <button type="button" data-obsexp="${e.nroExp}" class="admin-obs-btn px-2.5 py-1 rounded bg-amber-500 text-slate-950 font-bold text-[11px] hover:bg-amber-400">
              Observar
            </button>
          </td>
        </tr>
      `,
          )
          .join("");

        tbody.querySelectorAll(".admin-approve-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            const nro = btn.dataset.approveexp;
            const exp = expedientes.find((x) => x.nroExp === nro);
            if (!exp) return;
            exp.estado = "EMITIDO";
            exp.stageIndex = 4;
            exp.historial.push({
              fecha: "26/10/2026 Ahora",
              oficina: exp.oficinaActual,
              detalle:
                "RESOLUCIÓN / CONSTANCIA EMITIDA DIGITALMENTE con firma electrónica y código QR de verificación.",
            });
            notificaciones.unshift({
              id: "n" + Date.now(),
              fecha: "Ahora mismo",
              nroExp: exp.nroExp,
              tipo: "EMITIDO",
              titulo: `🎉 Documento emitido en tu Expediente N° ${exp.nroExp} (${exp.codigoTupa})`,
              mensaje: `La unidad aprobadora (${exp.oficinaActual}) ha resuelto y emitido tu documento oficial del TUPA.`,
              leido: false,
            });
            updateNotifBadges();
            renderAdminInbox();
            renderAdminCharts();
            showToast(
              `Expediente ${nro} aprobado y notificado al estudiante.`,
              "🎉",
            );
          });
        });

        tbody.querySelectorAll(".admin-obs-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            const nro = btn.dataset.obsexp;
            const exp = expedientes.find((x) => x.nroExp === nro);
            if (!exp) return;
            exp.estado = "OBSERVADO";
            exp.stageIndex = 3;
            exp.observacion =
              "Se requiere adjuntar el requisito con firma o visado legible según ficha del TUPA.";
            exp.historial.push({
              fecha: "26/10/2026 Ahora",
              oficina: exp.oficinaActual,
              detalle:
                "OBSERVADO POR OPERADOR: Notificado al correo institucional para subsanación en línea.",
            });
            notificaciones.unshift({
              id: "n" + Date.now(),
              fecha: "Ahora mismo",
              nroExp: exp.nroExp,
              tipo: "OBSERVACION",
              titulo: `⚠️ Observación registrada en Expediente N° ${exp.nroExp}`,
              mensaje: `Puedes subsanar el requisito observado directamente en línea sin perder tu número de expediente.`,
              leido: false,
            });
            updateNotifBadges();
            renderAdminInbox();
            renderAdminCharts();
            showToast(
              `Observación enviada al estudiante para el Exp. ${nro}.`,
              "⚠️",
            );
          });
        });
      }

      function renderAdminCharts() {
        if (typeof Chart === "undefined") return;
        const ctx1 = document.getElementById("officeChartCanvas");
        const ctx2 = document.getElementById("statusChartCanvas");
        if (!ctx1 || !ctx2) return;

        if (officeChartInstance) officeChartInstance.destroy();
        if (statusChartInstance) statusChartInstance.destroy();

        officeChartInstance = new Chart(ctx1, {
          type: "bar",
          data: {
            labels: [
              "UTD Central",
              "Decanatos Facultad",
              "Centro Cómputo",
              "DRSA (Carné)",
              "Escuela Posgrado",
            ],
            datasets: [
              {
                label: "Plazo Legal TUPA (días hábiles)",
                data: [3, 5, 2, 10, 7],
                backgroundColor: "#7A1C1C",
              },
              {
                label: "Tiempo Promedio Optimizado (días)",
                data: [1.2, 2.8, 1.0, 4.5, 3.2],
                backgroundColor: "#059669",
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                position: "bottom",
                labels: { boxWidth: 12, font: { size: 11 } },
              },
            },
          },
        });

        const countEmitido = expedientes.filter(
          (e) => e.estado === "EMITIDO",
        ).length;
        const countEval = expedientes.filter(
          (e) => e.estado === "EN EVALUACIÓN",
        ).length;
        const countObs = expedientes.filter(
          (e) => e.estado === "OBSERVADO",
        ).length;
        const countVenc = expedientes.filter(
          (e) => e.estado === "PLAZO VENCIDO",
        ).length;

        statusChartInstance = new Chart(ctx2, {
          type: "doughnut",
          data: {
            labels: [
              "En Evaluación (En plazo)",
              "Observados (Subsanación)",
              "Plazo Vencido",
              "Emitidos / Resueltos",
            ],
            datasets: [
              {
                data: [countEval, countObs, countVenc, countEmitido],
                backgroundColor: ["#2563eb", "#f59e0b", "#be123c", "#059669"],
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                position: "bottom",
                labels: { boxWidth: 12, font: { size: 11 } },
              },
            },
          },
        });
      }

      // =========================================================================
      // INICIALIZACIÓN DE EVENTOS
      // =========================================================================
      window.addEventListener("DOMContentLoaded", () => {
        // Navegación lateral
        document.querySelectorAll(".nav-tab-btn").forEach((btn) => {
          btn.addEventListener("click", () => switchView(btn.dataset.view));
        });

        // Menú móvil
        document
          .getElementById("btnMobileMenu")
          .addEventListener("click", () => {
            document.getElementById("sidebarNav").classList.toggle("hidden");
          });

        // Cambio de rol Solicitante / Oficina
        document
          .getElementById("roleStudentBtn")
          .addEventListener("click", () => {
            currentRole = "student";
            document.getElementById("roleStudentBtn").className =
              "px-2.5 py-1 rounded-md font-semibold transition bg-white text-rose-950 shadow-sm";
            document.getElementById("roleAdminBtn").className =
              "px-2.5 py-1 rounded-md font-semibold transition text-rose-100 hover:text-white";
            document.getElementById("activeUserName").textContent =
              "Adriel A. Llactahuamani";
            document.getElementById("activeUserRole").textContent =
              "Estudiante · Cód. 231453 (EP IIS)";
            document.getElementById("activeUserInitials").textContent = "AL";
            switchView("catalogo");
            showToast("Modo Solicitante (Estudiante UNSAAC) activado.", "🎓");
          });

        document
          .getElementById("roleAdminBtn")
          .addEventListener("click", () => {
            currentRole = "admin";
            document.getElementById("roleAdminBtn").className =
              "px-2.5 py-1 rounded-md font-semibold transition bg-white text-rose-950 shadow-sm";
            document.getElementById("roleStudentBtn").className =
              "px-2.5 py-1 rounded-md font-semibold transition text-rose-100 hover:text-white";
            document.getElementById("activeUserName").textContent =
              "Mesa de Partes UTD / Decanato";
            document.getElementById("activeUserRole").textContent =
              "Operador Administrativo UNSAAC";
            document.getElementById("activeUserInitials").textContent = "UT";
            switchView("admin");
            showToast(
              "Modo Operador Administrativo (UTD / Decanato) activado.",
              "🏛️",
            );
          });

        // Selector de Sede en barra lateral
        document
          .getElementById("sedeGlobalSelect")
          .addEventListener("change", (e) => {
            document.getElementById("sedeScheduleInfo").textContent =
              `Sede seleccionada: ${e.target.value} · Canal virtual habilitado 24/7.`;
          });

        // Filtros de Catálogo TUPA
        document
          .getElementById("tupaSearchInput")
          .addEventListener("input", renderCatalogo);
        document
          .getElementById("tupaSectionFilter")
          .addEventListener("change", renderCatalogo);
        document
          .getElementById("tupaCalifFilter")
          .addEventListener("change", renderCatalogo);

        // Stepper del Asistente de Registro
        document.querySelectorAll(".reg-step-indicator").forEach((btn) => {
          btn.addEventListener("click", () =>
            setRegistrationStep(parseInt(btn.dataset.step, 10)),
          );
        });
        document
          .getElementById("btnToStep2")
          .addEventListener("click", () => setRegistrationStep(2));
        document
          .getElementById("btnBackToStep1")
          .addEventListener("click", () => setRegistrationStep(1));
        document
          .getElementById("btnToStep3")
          .addEventListener("click", () => setRegistrationStep(3));
        document
          .getElementById("btnBackToStep2")
          .addEventListener("click", () => setRegistrationStep(2));

        // Autocompletado de integrantes del equipo
        document.querySelectorAll(".quick-fill-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            const code = btn.dataset.fillcode;
            document.getElementById("regCodigoInput").value = code;
            const st = TEAM_STUDENTS[code];
            if (st) {
              document.getElementById("regNombresInput").value = st.nombres;
              document.getElementById("regCorreoInput").value = st.correo;
              showToast(`Datos autocompletados: ${st.nombres}`, "⚡");
            }
          });
        });

        document
          .getElementById("btnBuscarCodigo")
          .addEventListener("click", () => {
            const code = document.getElementById("regCodigoInput").value.trim();
            const st = TEAM_STUDENTS[code];
            if (st) {
              document.getElementById("regNombresInput").value = st.nombres;
              document.getElementById("regCorreoInput").value = st.correo;
              showToast(
                `Código universitario ${code} verificado en base de datos UNSAAC.`,
                "✅",
              );
            } else {
              document.getElementById("regNombresInput").value =
                `ESTUDIANTE VERIFICADO (CÓD. ${code || "202600"})`;
              showToast(
                "Identidad validada con padrón académico UNSAAC.",
                "✅",
              );
            }
          });

        // Cambio de procedimiento en Paso 2 y calculadora
        document
          .getElementById("regProcSelect")
          .addEventListener("change", (e) => {
            loadProcedureIntoStep2(e.target.value);
          });
        document
          .getElementById("regVarQtyInput")
          .addEventListener("input", () => {
            const proc =
              TUPA_PROCEDURES.find((p) => p.code === selectedProcCode) ||
              TUPA_PROCEDURES[0];
            updateFeeBadges(proc);
          });
        document
          .getElementById("btnSimulateAllUploads")
          .addEventListener("click", () => {
            const proc =
              TUPA_PROCEDURES.find((p) => p.code === selectedProcCode) ||
              TUPA_PROCEDURES[0];
            proc.requirements.forEach((r) => {
              regRequirementState[r.id] = {
                done: true,
                fileName: `${r.id}_${proc.code}_Validado.pdf`,
              };
            });
            renderStep2Requirements(proc);
            showToast(
              "Todos los requisitos del procedimiento TUPA han sido cargados y validados.",
              "⚡",
            );
          });
        document
          .getElementById("btnVerifyReceipt")
          .addEventListener("click", () => {
            showToast(
              "Recibo de Caja UNSAAC verificado en línea correctamente.",
              "💳",
            );
          });

        // Envío de nuevo expediente en Paso 3
        document
          .getElementById("btnSubmitExpediente")
          .addEventListener("click", () => {
            const proc =
              TUPA_PROCEDURES.find((p) => p.code === selectedProcCode) ||
              TUPA_PROCEDURES[0];
            const total = getCalculatedFee(proc);
            const newExpNum = "260" + Math.floor(50000 + Math.random() * 49000);
            const solicitante = `${document.getElementById("regNombresInput").value} (Cód. ${document.getElementById("regCodigoInput").value})`;
            const sede = document.getElementById("regSedeSelect").value;
            const asunto = document.getElementById("regAsuntoInput").value;

            const nuevo = {
              nroExp: newExpNum,
              fecha: "2026-10-26 Ahora",
              codigoTupa: proc.code,
              procedimiento: proc.name,
              solicitante: solicitante,
              sede: sede,
              oficinaOrigen: proc.presentaEn,
              oficinaActual: proc.apruebaEn,
              asunto: asunto,
              plazoMaxDias: proc.plazoDays,
              diasTranscurridos: 0,
              calificacion: proc.calificacion,
              estado: "EN EVALUACIÓN",
              stageIndex: 2,
              observacion: null,
              montoPagado: `S/ ${total.toFixed(2)}`,
              historial: [
                {
                  fecha: "26/10/2026 Ahora",
                  oficina: "Asistente TUPA v3.0",
                  detalle: `Expediente registrado con ${proc.requirements.length} requisitos validados individualmente.`,
                },
                {
                  fecha: "26/10/2026 Ahora",
                  oficina: proc.presentaEn,
                  detalle: `Enrutado automáticamente hacia ${proc.apruebaEn} (Plazo TUPA: ${proc.plazoDays} días hábiles · ${proc.calificacion}).`,
                },
              ],
            };

            expedientes.unshift(nuevo);
            selectedTimelineExp = newExpNum;

            notificaciones.unshift({
              id: "n" + Date.now(),
              fecha: "Ahora mismo",
              nroExp: newExpNum,
              tipo: "REGISTRO",
              titulo: `✅ Cargo Digital generado: Expediente N° ${newExpNum} (${proc.code})`,
              mensaje: `Tu solicitud '${proc.name}' fue enrutada a ${proc.apruebaEn}. Plazo máximo: ${proc.plazoDays} día(s) hábiles.`,
              leido: false,
            });

            updateNotifBadges();
            switchView("seguimiento");
            showToast(
              `¡Expediente N° ${newExpNum} registrado con Cargo QR y enrutado a ${proc.apruebaEn}!`,
              "🎉",
            );
          });

        // Filtros de Seguimiento
        document
          .getElementById("trackSearchInput")
          .addEventListener("input", renderTrackingTable);
        document
          .getElementById("trackStatusFilter")
          .addEventListener("change", renderTrackingTable);

        // Notificaciones y Modal de Subsanación
        document
          .getElementById("btnTopNotif")
          .addEventListener("click", () => switchView("notificaciones"));
        document
          .getElementById("btnMarkAllRead")
          .addEventListener("click", () => {
            notificaciones.forEach((n) => {
              n.leido = true;
            });
            renderNotifications();
            showToast("Todas las notificaciones marcadas como leídas.", "✓");
          });
        document
          .getElementById("btnCloseSubModal")
          .addEventListener("click", closeSubsanarModal);
        document
          .getElementById("btnCancelSubModal")
          .addEventListener("click", closeSubsanarModal);
        document
          .getElementById("btnConfirmSubsanar")
          .addEventListener("click", () => {
            const exp = expedientes.find((e) => e.nroExp === activeSubsanarExp);
            if (exp) {
              exp.estado = "EN EVALUACIÓN";
              exp.stageIndex = 2;
              exp.observacion = null;
              exp.historial.push({
                fecha: "26/10/2026 Ahora",
                oficina: "Subsanación en Línea (Estudiante)",
                detalle: `Archivo subsanado (${document.getElementById("subModalFileInput").value}). Expediente reactivado sin perder su numeración.`,
              });
              notificaciones.unshift({
                id: "n" + Date.now(),
                fecha: "Ahora mismo",
                nroExp: exp.nroExp,
                tipo: "SUBSANADO",
                titulo: `📤 Subsanación recibida para el Expediente N° ${exp.nroExp}`,
                mensaje: `El documento corregido fue remitido a ${exp.oficinaActual} para su aprobación final.`,
                leido: false,
              });
            }
            closeSubsanarModal();
            updateNotifBadges();
            if (currentView === "seguimiento") {
              renderTrackingTable();
              renderTimelineDetail(selectedTimelineExp);
            } else if (currentView === "notificaciones") {
              renderNotifications();
            }
            showToast(
              "Documento subsanado en línea. El trámite volvió al estado 'EN EVALUACIÓN'.",
              "✅",
            );
          });

        // Envío de Recurso de Reconsideración / Apelación
        document
          .getElementById("btnSubmitRecurso")
          .addEventListener("click", () => {
            const nro = document.getElementById("recExpSelect").value;
            const tipo = document.getElementById("recTipoSelect").value;
            const exp = expedientes.find((e) => e.nroExp === nro);
            if (exp) {
              exp.estado = "EN EVALUACIÓN";
              exp.historial.push({
                fecha: "26/10/2026 Ahora",
                oficina: "Módulo de Impugnación TUPA",
                detalle: `Se registró ${tipo} conforme a las págs. 81-84 del TUPA UNSAAC (Ley N° 27444).`,
              });
            }
            selectedTimelineExp = nro;
            switchView("seguimiento");
            showToast(
              `${tipo} registrado sobre el Expediente N° ${nro}.`,
              "⚖️",
            );
          });

        // Filtro de oficina en vista Admin
        document
          .getElementById("adminOfficeFilter")
          .addEventListener("change", renderAdminInbox);

        // Modal Sección N° 3 Formularios
        const modalForm = document.getElementById("modalFormularios");
        document
          .getElementById("btnOpenFormRepo")
          .addEventListener("click", () => {
            modalForm.classList.remove("hidden");
            modalForm.classList.add("flex");
          });
        document
          .getElementById("btnCloseFormRepo")
          .addEventListener("click", () => {
            modalForm.classList.add("hidden");
            modalForm.classList.remove("flex");
          });
        document.querySelectorAll(".dl-template-btn").forEach((btn) => {
          btn.addEventListener("click", () => {
            modalForm.classList.add("hidden");
            modalForm.classList.remove("flex");
            showToast(
              `Formato '${btn.dataset.template}' prellenado con tus datos académicos.`,
              "📄",
            );
          });
        });

        // Modal Comparativo Antes vs Ahora
        const modalComp = document.getElementById("modalCompare");
        document
          .getElementById("btnCompareChanges")
          .addEventListener("click", () => {
            modalComp.classList.remove("hidden");
            modalComp.classList.add("flex");
          });
        document
          .getElementById("btnCloseCompare")
          .addEventListener("click", () => {
            modalComp.classList.add("hidden");
            modalComp.classList.remove("flex");
          });

        // Render inicial
        populateProcSelect();
        renderCatalogo();
        updateNotifBadges();
      });
