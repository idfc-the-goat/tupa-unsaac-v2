/* =====================================================================================
 * PUENTE PROTOTIPO ⇄ API  (PLADDES v3.0)
 * Se carga DESPUÉS del script original y NO modifica su lógica: reemplaza los datos en
 * memoria por los de la API y redirige las acciones de escritura (registrar, subsanar,
 * observar, aprobar, recurso, notificaciones) interceptando el clic en fase de captura.
 * Las funciones de render del prototipo (renderCatalogo, switchView...) se reutilizan tal cual.
 * ===================================================================================== */
(function () {
  'use strict';
  const TOKEN_KEY = 'pladdes.token';
  const bridgeFiles = {}; // reqId -> File (requisitos documentales del Paso 2)
  let token = sessionStorage.getItem(TOKEN_KEY);
  let rol = 'SOLICITANTE';

  /* ------------------------------ utilidades HTTP ------------------------------ */
  async function api(path, { method = 'GET', json, form } = {}) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    let body;
    if (json) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(json); }
    if (form) body = form;
    const res = await fetch(path, { method, headers, body });
    const data = res.headers.get('content-type')?.includes('json') ? await res.json() : null;
    if (!res.ok) {
      const e = new Error(data?.error?.mensaje || `Error ${res.status}`);
      e.status = res.status; e.detalles = data?.error?.detalles; throw e;
    }
    return data;
  }
  const falla = (e) => (e.status === 401 && token ? cerrarSesion() : showToast(e.message, '❌'));
  const $ = (id) => document.getElementById(id);

  function pedirArchivo(accept = '.pdf,.jpg,.jpeg,.png') {
    return new Promise((resolve) => {
      const i = document.createElement('input');
      i.type = 'file'; i.accept = accept;
      i.onchange = () => resolve(i.files[0] || null);
      i.oncancel = () => resolve(null);
      i.click();
    });
  }

  /* ------------------------------ sesión ------------------------------ */
  function cerrarSesion() { sessionStorage.removeItem(TOKEN_KEY); location.reload(); } // recargar limpia los datos en memoria

  // Ajusta cabecera y menú según el rol que devuelve el servidor
  function aplicarUsuario(u) {
    rol = u.rol;
    const personal = rol !== 'SOLICITANTE';
    currentRole = personal ? 'admin' : 'student';
    currentView = personal ? 'admin' : 'catalogo';
    $('activeUserName').textContent = u.nombres;
    $('activeUserRole').textContent = personal ? (u.dependencia || rol) : `Estudiante · Cód. ${u.codigo}`;
    $('activeUserInitials').textContent = u.nombres.split(/[\s,]+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
    $('roleStudentBtn').parentElement.classList.add('hidden'); // el rol ya no se elige: viene de la cuenta
    const ocultas = personal ? ['registro', 'seguimiento', 'recursos'] : ['admin'];
    document.querySelectorAll('.nav-tab-btn').forEach((b) => { b.style.display = ocultas.includes(b.dataset.view) ? 'none' : ''; }); // switchView reescribe las clases
  }

  async function entrar(u) {
    aplicarUsuario(u);
    await cargarDatos();
    $('loginOverlay').classList.add('hidden');
    if (rol === 'SOLICITANTE') await autocompletar(u.codigo);
  }

  async function mostrarLogin() {
    $('loginOverlay').classList.remove('hidden');
    $('loginCodigo').focus();
    try { $('loginPruebas').classList.toggle('hidden', !(await api('/api/v1/auth/config')).cuentasPrueba); } catch { /* opcional */ }
  }

  function prepararLogin() {
    $('btnLogout').addEventListener('click', cerrarSesion);
    $('loginPruebas').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-cuenta]');
      if (!b) return;
      $('loginCodigo').value = b.dataset.cuenta; $('loginPassword').focus();
    });
    $('loginForm').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const codigo = $('loginCodigo').value.trim(); const password = $('loginPassword').value;
      $('loginError').textContent = '';
      if (!codigo || !password) { $('loginError').textContent = 'Completa el usuario y la contraseña.'; return; }
      $('loginSubmit').disabled = true;
      try {
        const s = await api('/api/v1/auth/login', { method: 'POST', json: { codigo, password } });
        token = s.token; sessionStorage.setItem(TOKEN_KEY, token); $('loginPassword').value = '';
        await entrar(s.usuario);
      } catch (e) { $('loginError').textContent = e.message; }
      finally { $('loginSubmit').disabled = false; }
    });
  }

  /* ------------------------------ carga de datos ------------------------------ */
  const mapProc = (p) => ({
    code: p.codigo, section: p.seccion, page: p.pagina, name: p.nombre, desc: p.descripcion,
    feeType: p.tipoTasa, baseFee: p.tasaBase, unitLabel: p.etiquetaTasa, plazoDays: p.plazoDias,
    calificacion: p.calificacion, presentaEn: p.presentaEn, apruebaEn: p.apruebaEn, apelacionEn: p.apelacionEn,
    conditionalNote: p.notaCondicional, requirements: p.requisitos.map((r) => ({ id: r.clave, name: r.nombre, type: r.tipo })),
  });
  const mapExp = (e, det) => ({ ...e, estado: e.estadoVista, historial: det ? det.historial.map((h) => ({ fecha: h.fecha, oficina: h.oficina, detalle: h.detalle })) : (e.historial || []) });

  async function cargarDatos() {
    const cat = await api('/api/v1/procedimientos');
    TUPA_PROCEDURES.splice(0, TUPA_PROCEDURES.length, ...cat.items.map(mapProc));
    if (!TUPA_PROCEDURES.some((p) => p.code === selectedProcCode)) selectedProcCode = TUPA_PROCEDURES[0].code;

    if (rol === 'SOLICITANTE') {
      const lista = (await api('/api/v1/expedientes?limit=200')).items;
      const dets = await Promise.all(lista.map((e) => api(`/api/v1/expedientes/${e.nroExp}`)));
      expedientes = lista.map((e, i) => mapExp(e, dets[i]));
    } else {
      expedientes = (await api('/api/v1/bandeja?limit=500')).items.map((e) => mapExp(e));
    }
    const n = await api('/api/v1/notificaciones');
    notificaciones = n.items;
    if (!expedientes.some((e) => e.nroExp === selectedTimelineExp)) selectedTimelineExp = expedientes[0]?.nroExp;

    populateProcSelect(); renderCatalogo(); updateNotifBadges(); switchView(currentView);
  }
  async function refrescar() { try { await cargarDatos(); } catch (e) { falla(e); } }

  /* ------------------------------ acciones interceptadas ------------------------------ */
  const procActual = () => TUPA_PROCEDURES.find((p) => p.code === selectedProcCode) || TUPA_PROCEDURES[0];

  const acciones = {
    // RF-03/04: registro con archivos por requisito + verificación de recibo
    '#btnSubmitExpediente': async () => {
      const p = procActual();
      const form = new FormData();
      form.append('procedimiento', p.code);
      form.append('asunto', $('regAsuntoInput').value);
      form.append('sede', $('regSedeSelect').value);
      if (p.feeType === 'variable') form.append('cantidad', $('regVarQtyInput').value || '1');
      form.append('reciboNumero', $('regReciboNro').value);
      p.requirements.forEach((r) => { if (bridgeFiles[r.id]) form.append(`req_${r.id}`, bridgeFiles[r.id]); });
      const e = await api('/api/v1/expedientes', { method: 'POST', form });
      Object.keys(bridgeFiles).forEach((k) => delete bridgeFiles[k]);
      const m = /^(.*?)(\d+)$/.exec($('regReciboNro').value); // siguiente recibo demo
      if (m) $('regReciboNro').value = m[1] + String(Number(m[2]) + 1);
      selectedTimelineExp = e.nroExp;
      await cargarDatos(); switchView('seguimiento');
      showToast(`¡Expediente N° ${e.nroExp} registrado con Cargo QR y enrutado a ${e.oficinaActual}!`, '🎉');
    },
    '#btnVerifyReceipt': async () => {
      const p = procActual();
      const r = await api('/api/v1/recibos/verificacion', { method: 'POST', json: { reciboNumero: $('regReciboNro').value, procedimiento: p.code, cantidad: Number($('regVarQtyInput').value || 1) } });
      showToast(r.ok ? `Recibo verificado en Caja UNSAAC (S/ ${r.montoRecibo.toFixed(2)} ≥ S/ ${r.montoRequerido.toFixed(2)}).` : r.motivo, r.ok ? '💳' : '❌');
    },
    // RF-06: subsanar SOLO el archivo observado
    '#btnConfirmSubsanar': async () => {
      const f = await pedirArchivo();
      if (!f) return showToast('Selecciona el archivo corregido para continuar.', 'ℹ️');
      const form = new FormData(); form.append('archivo', f);
      await api(`/api/v1/expedientes/${activeSubsanarExp}/subsanar`, { method: 'POST', form });
      closeSubsanarModal(); await cargarDatos();
      showToast("Documento subsanado en línea. El trámite volvió al estado 'EN EVALUACIÓN'.", '✅');
    },
    '#btnSubmitRecurso': async () => {
      const nro = $('recExpSelect').value;
      await api(`/api/v1/expedientes/${nro}/recursos`, { method: 'POST', json: { tipo: $('recTipoSelect').value, fundamento: $('recFundamentoInput').value } });
      selectedTimelineExp = nro; await cargarDatos(); switchView('seguimiento');
      showToast(`${$('recTipoSelect').value} registrado sobre el Expediente N° ${nro}.`, '⚖️');
    },
    '#btnMarkAllRead': async () => {
      await api('/api/v1/notificaciones/leer-todas', { method: 'POST' });
      notificaciones.forEach((n) => { n.leido = true; }); renderNotifications();
      showToast('Todas las notificaciones marcadas como leídas.', '✓');
    },
    // RF-08: acciones de la bandeja administrativa
    '.admin-approve-btn': async (btn) => {
      const nro = btn.dataset.approveexp;
      await api(`/api/v1/expedientes/${nro}/aprobar`, { method: 'POST', json: { validarPendientes: true } });
      await cargarDatos(); showToast(`Expediente ${nro} aprobado y notificado al estudiante.`, '🎉');
    },
    '.admin-obs-btn': async (btn) => {
      const nro = btn.dataset.obsexp;
      await api(`/api/v1/expedientes/${nro}/observar`, { method: 'POST', json: { observacion: 'Se requiere adjuntar el requisito con firma o visado legible según ficha del TUPA.' } });
      await cargarDatos(); showToast(`Observación enviada al estudiante para el Exp. ${nro}.`, '⚠️');
    },
    // RF-02: autocompletado desde la base académica
    '#btnBuscarCodigo': async () => autocompletar($('regCodigoInput').value.trim()),
    '.quick-fill-btn': async (btn) => { $('regCodigoInput').value = btn.dataset.fillcode; await autocompletar(btn.dataset.fillcode); },
  };

  async function autocompletar(codigo) {
    const s = await api(`/api/v1/solicitantes/${encodeURIComponent(codigo)}`);
    $('regCodigoInput').value = s.codigo; $('regNombresInput').value = s.nombres; $('regCorreoInput').value = s.correo;
    if (s.facultad && $('regFacultadSelect')) $('regFacultadSelect').value = s.facultad;
    if (s.escuela) $('regEscuelaSelect').value = s.escuela;
    showToast(`Código universitario ${s.codigo} verificado en base de datos UNSAAC.`, '✅');
  }

  // Captura: se ejecuta antes que los manejadores originales y los reemplaza
  document.addEventListener('click', (ev) => {
    // Carga real de archivos para requisitos documentales (el prototipo los simulaba)
    const rb = ev.target.closest('.req-action-btn');
    if (rb && ['file', 'photo'].includes(rb.dataset.reqtype)) {
      ev.stopImmediatePropagation(); ev.preventDefault();
      pedirArchivo(rb.dataset.reqtype === 'photo' ? '.jpg,.jpeg' : '.pdf,.jpg,.jpeg,.png').then((f) => {
        if (!f) return;
        bridgeFiles[rb.dataset.reqid] = f;
        regRequirementState[rb.dataset.reqid] = { done: true, fileName: f.name };
        renderStep2Requirements(procActual());
      });
      return;
    }
    for (const [sel, fn] of Object.entries(acciones)) {
      const el = ev.target.closest(sel);
      if (!el) continue;
      ev.stopImmediatePropagation(); ev.preventDefault();
      fn(el).catch(falla);
      return;
    }
  }, true);

  // Al cambiar de procedimiento se descartan los archivos elegidos
  document.addEventListener('change', (e) => { if (e.target.id === 'regProcSelect') Object.keys(bridgeFiles).forEach((k) => delete bridgeFiles[k]); });
  document.addEventListener('click', (e) => { if (e.target.closest('.start-proc-btn')) Object.keys(bridgeFiles).forEach((k) => delete bridgeFiles[k]); });

  // Botón "Cargo QR": se añade al detalle del timeline sin tocar su render
  new MutationObserver(() => {
    const card = $('timelineDetailCard');
    if (!card || card.querySelector('#btnCargoQr') || !selectedTimelineExp || rol !== 'SOLICITANTE') return;
    const bar = card.querySelector('#btnTimelineImpugnar')?.parentElement;
    if (!bar) return;
    const a = document.createElement('button');
    a.id = 'btnCargoQr'; a.type = 'button';
    a.className = 'px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold border border-slate-300';
    a.textContent = '🧾 Cargo QR';
    a.onclick = async () => {
      try { // el cargo requiere Authorization: se descarga y se abre como blob
        const r = await fetch(`/api/v1/expedientes/${selectedTimelineExp}/cargo`, { headers: { Authorization: `Bearer ${token}` } });
        window.open(URL.createObjectURL(new Blob([await r.text()], { type: 'text/html' })), '_blank');
      } catch (err) { falla(err); }
    };
    bar.prepend(a);
  }).observe(document.body, { childList: true, subtree: true });

  /* ------------------------------ arranque ------------------------------ */
  window.addEventListener('DOMContentLoaded', async () => {
    prepararLogin();
    if (!token) return mostrarLogin();
    try { await entrar(await api('/api/v1/auth/me')); }
    catch (e) {
      if (e.status === 401) { sessionStorage.removeItem(TOKEN_KEY); token = null; await mostrarLogin(); }
      else falla(e);
    }
  });
})();
