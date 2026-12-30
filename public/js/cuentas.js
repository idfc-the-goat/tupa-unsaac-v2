'use strict';
const Cuentas = (() => {
  const $ = id => document.getElementById(id);
  const tipos = {ESTUDIANTE:'Estudiante',EGRESADO:'Egresado',DOCENTE:'Docente',ADMINISTRATIVO:'Personal administrativo',EXTERNO:'Usuario externo'};
  const texto = s => String(s ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const boton = (id,label,clase='') => `<button type="button" class="${clase}" id="${id}">${label}</button>`;
  const enviar = label => `<button class="principal" type="submit">${label}</button>`;
  const campo = (nombre,label,extra='',value='') => `<label>${label}<input name="${nombre}" value="${texto(value)}" ${extra} required></label>`;
  const actual = () => campo('actual','Contraseña actual','type="password" autocomplete="current-password"');
  const identificador = codigo => campo('codigo','Código o correo electrónico','autocomplete="username" maxlength="120"',codigo);
  const contacto = (u={}) => campo('correo','Correo electrónico','type="email" autocomplete="email" maxlength="120"',u.correo)+
    campo('telefono','Teléfono (opcional)','type="tel" autocomplete="tel" pattern="[+]?[0-9]{7,15}"',u.telefono).replace(' required','');
  const claves = () => campo('password','Nueva contraseña','type="password" minlength="8" autocomplete="new-password"')+
    '<small>Usa al menos 8 caracteres y una contraseña que no uses en otro sitio.</small><meter min="0" max="4" value="0" aria-label="Fortaleza de contraseña"></meter>'+
    campo('confirmacion','Repetir contraseña','type="password" autocomplete="new-password"');
  const dialog = document.createElement('dialog');
  dialog.id = 'cuentaDialog';
  dialog.setAttribute('aria-labelledby','cuentaTitulo');
  document.body.append(dialog);
  let api, usuario, demo, catalogos, protegida=false;
  const peticion = (ruta,json,method='POST') => api('/api/v1/auth/'+ruta,{json,method});
  function salir(){ sessionStorage.removeItem('pladdes.token'); location.reload(); }
  function error(e){
    const campo = e.detalles?.[0]?.campo;
    const mensajes = {correo:'Revisa el formato del correo.',documento:'Ingresa los 8 números de tu DNI.',nombres:'Escribe tus nombres y apellidos, sin números.',codigo:'Revisa el código o correo.',password:'Revisa la contraseña y su longitud.',recuperacion:'Copia la clave de recuperación completa, incluidos los guiones.',motivo:'Revisa el motivo. Evita los signos < y >.'};
    $('cuentaError').textContent = mensajes[campo] || (e.status===409 && e.message.includes('registro con esos datos') ? 'El código, DNI o correo ya está registrado. Intenta iniciar sesión.' : e.message);
    $('cuentaError').scrollIntoView({block:'nearest'});
  }
  dialog.oncancel = e => { if(protegida)e.preventDefault(); };
  dialog.onclose = () => {dialog.replaceChildren();};
  function pantalla(titulo,contenido,accion,paso='TUPA DIGITAL  /  UNSAAC',bloquear=false){
    protegida=bloquear;
    dialog.innerHTML=`<form><div class="encabezado"><small>${paso}</small>${bloquear?'':boton('cerrarCuenta','Cerrar ×')}</div>
      <h2 id="cuentaTitulo">${titulo}</h2>${contenido}
      <p id="cuentaError" role="alert"></p></form>`;
    const f=dialog.querySelector('form');
    if(!bloquear)$('cerrarCuenta').onclick=()=>dialog.close();
    const passwords=f.querySelectorAll('input[type=password]');
    if(passwords.length){
      passwords[passwords.length-1].parentElement.insertAdjacentHTML('afterend','<label class="check"><input type="checkbox" id="verClave">Mostrar contraseña</label>');
      $('verClave').onchange=e=>passwords.forEach(p=>p.type=e.target.checked?'text':'password');
    }
    const meter=f.querySelector('meter');
    if(meter) f.elements.password.oninput=e=>{
      const p=e.target.value;
      meter.value=Number(p.length>=8)+Number(p.length>=12)+Number(/\d/.test(p)&&/\D/.test(p))+Number(/[^a-z0-9]/i.test(p));
    };
    f.onsubmit=async e=>{
      e.preventDefault();
      if(f.ariaBusy==='true'||!accion)return;
      const d=Object.fromEntries(new FormData(f));
      if(d.confirmacion!==undefined){
        if(d.password!==d.confirmacion)return error(new Error('Las contraseñas no coinciden.'));
        if(new TextEncoder().encode(d.password).length>72)return error(new Error('La contraseña supera el máximo de 72 bytes.'));
        delete d.confirmacion;
      }
      f.ariaBusy='true';
      $('cuentaError').textContent='';
      try{await accion(d,e.submitter?.value);}
      catch(err){if(f.isConnected)error(err);}
      finally{f.ariaBusy='false';}
    };
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
    (f.querySelector('input,select') || f.querySelector('.principal') || f.querySelector('button'))?.focus({preventScroll:true});
    return f;
  }
  function sesion(s){sessionStorage.setItem('pladdes.token',s.token);location.reload();}
  function login(codigo=''){
    pantalla('Iniciar sesión',identificador(codigo)+campo('password','Contraseña','type="password" autocomplete="current-password"')+
      boton('olvido','Olvidé mi contraseña')+enviar('Ingresar')+boton('nuevo','¿Sin cuenta? Regístrate')+
      (demo?'<hr>'+boton('demo','Explorar como estudiante de prueba'):''),
      async d=>sesion(await peticion('login',d)));
    $('nuevo').onclick=()=>registro();
    $('olvido').onclick=()=>pantalla('Recuperar acceso',identificador('')+
      campo('recuperacion','Clave de recuperación','autocomplete="off" maxlength="41"')+
      '<p>Usa la clave que guardaste al crear tu cuenta. Si la perdiste y no tienes una sesión abierta, solicita ayuda al administrador.</p>'+
      claves()+enviar('Restablecer contraseña'),async d=>guardar(await peticion('recuperar',d)));
    if(demo)$('demo').onclick=async()=>{try{sesion(await peticion('demo',{rol:'SOLICITANTE'}));}catch(e){error(e);}};
  }
  function guardar(r,alta=false){
    sessionStorage.removeItem('pladdes.token');
    pantalla(alta?'Cuenta creada':'Seguridad actualizada',
      `<p>Tu código de acceso es <strong>${texto(r.codigo)}</strong>. También puedes ingresar con tu correo.</p>
      ${r.revision?'<p>Ya puedes realizar trámites externos. Un administrador revisará tu vínculo con la UNSAAC.</p>':''}
      <h3>Guarda tu clave de recuperación</h3><output>${texto(r.recuperacion)}</output>
      <p>Solo se muestra ahora. Guárdala en un lugar seguro. Sirve una vez para restablecer tu contraseña y reemplaza cualquier clave anterior.</p>
      ${boton('copiar','Copiar clave')}<label class="check"><input required type="checkbox">Ya guardé mi clave</label>${enviar('Ir a iniciar sesión')}`,
      ()=>usuario?salir():login(r.codigo),'ACCESO  /  CLAVE PERSONAL',true);
    $('copiar').onclick=async()=>{try{await navigator.clipboard.writeText(r.recuperacion);$('copiar').textContent='Clave copiada';}catch{error(new Error('Selecciona la clave y cópiala manualmente.'));}};
  }
  function registro(d={},corregir=false){
    const opciones=Object.entries(tipos).filter(([k])=>!corregir||k!=='EXTERNO').map(([k,v])=>
      `<label class="opcion"><input type="radio" required name="tipoUsuario" value="${k}" ${d.tipoUsuario===k?'checked':''}>${v}</label>`).join('');
    pantalla(corregir?'Corregir vínculo':'Crear cuenta','<p>¿Cuál es tu vínculo con la UNSAAC?</p>'+opciones+
      '<p>Las cuentas son de solicitante. El acceso a trámites institucionales requiere aprobación.</p>'+enviar('Continuar'),
      async ({tipoUsuario})=>{
        if(tipoUsuario!=='EXTERNO'&&!catalogos){
          const listas=await Promise.all(['facultades','escuelas','dependencias'].map(async nombre=>{
            const items=[];
            for(let page=1;;page++){
              const lista=await api(`/api/v1/${nombre}?limit=200&page=${page}`);
              items.push(...lista.items);
              if(items.length>=lista.total||!lista.items.length)return items;
            }
          }));
          catalogos={facultades:listas[0],escuelas:listas[1],dependencias:listas[2]};
        }
        if(dialog.open)datos({...d,codigo:d.tipoUsuario===tipoUsuario?d.codigo:'',tipoUsuario},corregir);
      },corregir?'CORRECCIÓN  /  1 DE 2':'PASO 1 DE 3  /  PERFIL');
  }
  function datos(d,corregir){
    const t=d.tipoUsuario;
    const longitud = {ESTUDIANTE:6, DOCENTE:5}[t];
    const numerico = n => `inputmode="numeric" pattern="[0-9]{${n}}" minlength="${n}" maxlength="${n}" title="Ingresa exactamente ${n} dígitos" data-digitos="${n}"`;
    const select=(name,label)=>`<label>${label}<select name="${name}" required></select></label>`;
    const carrera=['ESTUDIANTE','EGRESADO'].includes(t);
    const f=pantalla(tipos[t],
      (corregir?'<p>Corrige los datos institucionales indicados en la observación.</p>':
        campo('nombres','Nombres y apellidos','autocomplete="name" minlength="3" maxlength="150"',d.nombres)+
        campo('documento','DNI (8 dígitos)',numerico(8),d.documento)+
        (t==='EXTERNO'?'<p>Tu código será EXT- seguido de tu DNI.</p>':longitud?campo('codigo','Código de '+tipos[t].toLowerCase()+' ('+longitud+' dígitos)',numerico(longitud),d.codigo):campo('codigo','Código institucional','pattern="[A-Za-z0-9][A-Za-z0-9._\\-]{2,39}" maxlength="40"',d.codigo))+
        contacto(d))+
      (carrera||t==='DOCENTE'?select('facultadId','Facultad'):'')+
      (carrera?select('escuelaId','Escuela profesional'):'')+
      (t==='ADMINISTRATIVO'?select('dependenciaId','Dependencia'):'')+
      enviar(corregir?'Enviar corrección':'Continuar')+boton('volver','Volver'),
      async values=>{
        const payload={tipoUsuario:t,...values};
        for(const k of ['facultadId','escuelaId','dependenciaId'])if(values[k])payload[k]=Number(values[k]);
        if(corregir){await peticion('vinculo',payload);location.reload();return;}
        pantalla('Protege tu cuenta',`<p>${texto(payload.nombres)} · ${texto(payload.correo)}</p>`+
          claves()+enviar('Crear cuenta')+boton('volver','Volver'),
          async values=>guardar(await peticion('registro',{...payload,...values}),true),'PASO 3 DE 3  /  SEGURIDAD');
        $('volver').onclick=()=>datos(payload,false);
      },corregir?'CORRECCIÓN  /  2 DE 2':'PASO 2 DE 3  /  DATOS');
    f.querySelectorAll('[data-digitos]').forEach(input=>{
      const limpiar=()=>{input.value=input.value.replace(/[^0-9]/g,'').slice(0,Number(input.dataset.digitos));};
      input.oninput=limpiar;
      if(input.value && !input.validity.valid)input.value='';
    });
    $('volver').onclick=()=>registro({...d,...Object.fromEntries(new FormData(f))},corregir);
    function llenar(k,lista){
      const sel=f.elements[k];
      sel.replaceChildren(new Option('Selecciona una opción',''),...lista.map(x=>new Option(x.nombre,String(x.id))));
      if(lista.some(x=>x.id===Number(d[k])))sel.value=d[k];
    }
    if(f.elements.facultadId)llenar('facultadId',catalogos.facultades);
    if(carrera){
      const filtrar=()=>llenar('escuelaId',catalogos.escuelas.filter(x=>x.facultadId===Number(f.elements.facultadId.value)));
      f.elements.facultadId.onchange=filtrar;
      filtrar();
    }
    if(f.elements.dependenciaId)llenar('dependenciaId',catalogos.dependencias);
  }
  function perfil(u){
    pantalla('Mi perfil',`<h3>${texto(u.nombres)}</h3><p>${texto(u.codigo)} · ${tipos[u.tipoSolicitado||u.tipoUsuario]}</p>
      <p>${texto([u.facultad,u.escuela,u.dependencia].filter(Boolean).join(' · '))}</p>
      ${u.revision?`<p>Vínculo: <strong>${u.revision}</strong> ${texto(u.motivo)}</p>`:''}
      ${u.revision==='OBSERVADO'?boton('corregir','Corregir solicitud'):''}
      ${boton('seguridad','Cambiar contraseña')+boton('renovar','Generar otra clave de recuperación')}
      <hr><h3>Datos de contacto</h3>${contacto(u)+actual()+enviar('Guardar contacto')}`,
      async d=>{await peticion('perfil',d,'PATCH');location.reload();});
    if($('corregir'))$('corregir').onclick=()=>registro({...u,tipoUsuario:u.tipoSolicitado},true);
    for(const key of ['seguridad','renovar']){
      const cambiar=key==='seguridad';
      $(key).onclick=()=>pantalla(cambiar?'Cambiar contraseña':'Renovar clave de recuperación',
        '<p>Se cerrarán las sesiones abiertas y recibirás una nueva clave de recuperación.</p>'+actual()+(cambiar?claves():'')+enviar('Confirmar'),
        async d=>guardar(await peticion('seguridad',d)));
    }
  }
  async function revisiones(){
    pantalla('Vínculos institucionales','<p>Cargando solicitudes…</p>');
    try{
      const lista=await api('/api/v1/auth/revisiones');
      if(!dialog.open)return;
      pantalla('Vínculos institucionales',`<p>${lista.filter(x=>x.revision==='PENDIENTE').length} pendientes de revisión</p>`+
        lista.map(x=>`<button type="button" class="opcion" data-revisar="${x.id}">${texto(x.codigo)} · ${texto(x.nombres)} · ${tipos[x.tipoUsuario]}<small>${x.revision}</small></button>`).join(''));
      dialog.querySelectorAll('[data-revisar]').forEach(b=>b.onclick=()=>revisar(lista.find(x=>x.id===Number(b.dataset.revisar))));
    }catch(e){error(e);}
  }
  function revisar(x){
    const pendiente=x.revision==='PENDIENTE';
    pantalla(tipos[x.tipoUsuario],`<h3>${texto(x.nombres)}</h3><p>Código ${texto(x.codigo)} · DNI ${texto(x.documento)}</p>
      <p>${texto(x.correo)}</p><p>${texto([x.facultad,x.escuela,x.dependencia].filter(Boolean).join(' · '))}</p>`+
      (pendiente?`<p>Contrasta la identidad y el vínculo con los registros de la universidad antes de aprobar.</p>
      <label>Decisión<select name="estado" required><option value="">Selecciona una opción</option><option value="APROBADO">Aprobar</option><option value="OBSERVADO">Observar para corrección</option><option value="RECHAZADO">Rechazar</option></select></label>
      ${x.tipoUsuario==='ESTUDIANTE'?'<label class="check"><input type="checkbox" name="matriculaVigente">He comprobado la matrícula vigente</label>':''}
      <label>Motivo obligatorio al observar o rechazar<textarea name="motivo" maxlength="400"></textarea></label>${enviar('Guardar decisión')}`:
      `<p>${x.revision} · ${texto(x.motivo)}</p>`)+boton('volver','Volver a la lista'),
      async d=>{await peticion('revisiones/'+x.id,{...d,matriculaVigente:!!d.matriculaVigente});await revisiones();});
    $('volver').onclick=revisiones;
  }
  async function iniciar(cliente,token){
    api=cliente;
    expedientes=[];notificaciones=[];
    usuario=token?await api('/api/v1/auth/me'):null;
    const u=usuario;
    const personal=u&&u.rol!=='SOLICITANTE';
    document.querySelectorAll('.nav-tab-btn').forEach(b=>{
      if(b.dataset.view==='admin'?!personal:personal&&['registro','seguimiento','recursos'].includes(b.dataset.view))b.hidden=true;
    });
    document.addEventListener('click',e=>{
      if(!usuario&&e.target.closest('.nav-tab-btn:not([data-view=catalogo]),.start-proc-btn')){
        e.stopImmediatePropagation();e.preventDefault();login();
      }
    },true);
    if(!u){
      $('cuentaBar').innerHTML=boton('inicio','Iniciar sesión')+boton('alta','Registrarse','destacado');
      $('inicio').onclick=()=>login();
      $('alta').onclick=()=>registro();
      $('sideExpCount').textContent='0';
      demo=(await api('/api/v1/auth/opciones')).demo;
      return null;
    }
    // Al volver desde otra pestaña, refleja decisiones administrativas y sesiones revocadas.
    document.addEventListener('visibilitychange',async()=>{
      if(document.hidden || protegida)return;
      try{
        const actual=await api('/api/v1/auth/me');
        if(actual.revision!==u.revision || actual.tipoUsuario!==u.tipoUsuario)location.reload();
      }catch(e){if(e.status===401)salir();}
    });
    currentRole=personal?'admin':'student';
    $('cuentaBar').innerHTML=(u.rol==='ADMIN'?boton('revisar','Revisar vínculos','destacado'):'')+boton('perfil','Mi perfil')+boton('salir','Cerrar sesión');
    $('salir').onclick=salir;
    $('perfil').onclick=()=>perfil(u);
    if($('revisar'))$('revisar').onclick=revisiones;
    $('accionesCuenta').classList.add('conSesion');
    $('activeUserName').textContent=u.nombres;
    const etiqueta = personal ? u.rol : u.revision==='PENDIENTE'
      ? tipos[u.tipoSolicitado]+' · Pendiente de aprobación' : tipos[u.tipoUsuario];
    $('activeUserRole').textContent=etiqueta+' · '+u.codigo;
    $('activeUserInitials').textContent=u.nombres.split(/\s+/).slice(0,2).map(s=>s[0]).join('');
    $('cuentaPanel').innerHTML=`<div><strong>${texto(u.nombres)}</strong> · ${etiqueta}
      ${u.revision==='PENDIENTE'?'<p>Un administrador debe aprobar tu vínculo. Mientras tanto puedes realizar trámites de usuario externo.</p>':u.revision?`<p>Vínculo de ${tipos[u.tipoSolicitado].toLowerCase()}: <b>${u.revision}</b>. ${texto(u.motivo)}
      ${u.revision!=='APROBADO'?'Puedes realizar trámites de usuario externo.':''}</p>`:''}</div>${boton('detallePerfil',u.revision==='OBSERVADO'?'Corregir vínculo':'Ver perfil')}`;
    $('detallePerfil').onclick=()=>perfil(u);
    if(!personal){
      for(const [k,v] of Object.entries({TipoUsuario:tipos[u.tipoUsuario],CodigoInput:u.codigo,NombresInput:u.nombres,FacultadSelect:u.facultad,EscuelaSelect:u.escuela,CorreoInput:u.correo,CelularInput:u.telefono})){
        const el=$('reg'+k);
        if(el.tagName==='SELECT')el.replaceChildren(new Option(v||'No aplica',v||'No aplica'));
        else el.value=v||'';
        el.disabled=true;
      }
    }
    return u;
  }
  function personalizar(u,items){
    const habilitado=code=>u.rol==='SOLICITANTE'&&items.find(p=>p.codigo===code)?.tiposUsuario.includes(u.tipoUsuario);
    const disponibles=items.filter(p=>habilitado(p.codigo)).length;
    if(u.rol==='SOLICITANTE'){
      const info=$('cuentaPanel').firstElementChild;
      let infoTramites=$('infoTramites');
      if(!infoTramites){infoTramites=document.createElement('p');infoTramites.id='infoTramites';info.append(infoTramites);}
      infoTramites.textContent=disponibles===1?'1 trámite para tu perfil, al inicio del catálogo.':disponibles+' trámites para tu perfil, al inicio del catálogo.';
    }
    const marcar=()=>document.querySelectorAll('.start-proc-btn').forEach(b=>{
      if(!habilitado(b.dataset.startproc)){b.disabled=true;b.textContent=u.rol==='SOLICITANTE'?'Requiere otro perfil':'Solo solicitantes';}
    });
    marcar();
    if(!window.catalogoObservado){
      window.catalogoObservado=true;
      const grid=$('tupaCardsGrid');
      if(grid)new MutationObserver(marcar).observe(grid,{childList:true});
    }
    const sel=$('regProcSelect');
    for(const opt of sel.options)opt.disabled=!habilitado(opt.value);
    if(!habilitado(sel.value)){
      const opcion=Array.from(sel.options).find(o=>!o.disabled);
      if(opcion){sel.value=opcion.value;selectedProcCode=sel.value;loadProcedureIntoStep2(sel.value);}
      else document.querySelector('[data-view=registro]').hidden=true;
    }
  }
  return {iniciar,salir,personalizar};
})();
