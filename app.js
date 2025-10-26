/* Prototipo NEXA BPO - funcionalidad mínima para demo */
(() => {
  /* --- Utils y datos iniciales (persisten en localStorage) --- */
  const DB_KEY = 'nexa_demo_db_v1';

  const defaultState = {
    users: [
      { id: 'u_admin', name: 'Admin NEXA', email: 'admin@nexa.local', role: 'admin' },
      { id: 'u_recruiter', name: 'Reclutador Demo', email: 'reclutador@nexa.local', role: 'recruiter' },
      { id: 'u_manager', name: 'Jefe Demo', email: 'jefe@nexa.local', role: 'manager' },
      { id: 'u_cand', name: 'Candidato Demo', email: 'candidato@nexa.local', role: 'candidate' },
    ],
    vacancies: [
      { id: 'v1', title: 'Asesor Call Center', desc: 'Atención al cliente. Jornada diurna.', req: ['Comunicacion','Secundaria'], createdBy: 'u_recruiter', publishedAt: Date.now() },
      { id: 'v2', title: 'Auxiliar Administrativo', desc: 'Soporte de oficina, manejo de Excel.', req: ['Excel','Organizacion'], createdBy: 'u_recruiter', publishedAt: Date.now() }
    ],
    applications: [
      { id: 'a1', vacId: 'v1', userId: 'u_cand', resume: 'Experiencia en atención', score: null, status: 'Postulado', appliedAt: Date.now() }
    ],
    ucList: [
      ['UC1','Registrarse en el sistema','Candidato','Permite crear una cuenta...','No tener cuenta','Se crea registro'],
      ['UC5','Postularse a vacante','Candidato','Seleccionar vacante y enviar CV','Usuario autenticado y perfil completo','Se almacena la postulación'],
      ['UC6','Consultar estado de postulación','Candidato','Ver etapa de proceso','Existir postulación','Muestra estado'],
      ['UC8','Crear vacante','Reclutador','Registrar nueva vacante','Usuario con rol reclutador','Vacante publicada'],
      ['UC10','Visualizar candidatos postulados','Reclutador','Ver lista por vacante','Vacante activa','Muestra lista filtrada'],
      ['UC11','Evaluar candidatos','Reclutador','Calificar candidatos','Existir postulados','Se actualizan puntuaciones'],
      ['UC14','Consultar candidatos preseleccionados','Jefe de Área','Ver aspirantes recomendados','Preselección por reclutador','Muestra lista por cargo'],
      ['UC15','Aprobar o rechazar candidato','Jefe de Área','Registrar decisión final','Candidato evaluado','Se actualiza estado'],
      ['UC17','Gestionar usuarios','Administrador','Crear/editar/eliminar usuarios','Acceso admin','Cambios reflejados'],
      ['UC19','Copias de seguridad','Administrador','Respaldo periódico BD','Sistema operativo','Copia generada']
    ]
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (!raw) { localStorage.setItem(DB_KEY, JSON.stringify(defaultState)); return JSON.parse(JSON.stringify(defaultState)); }
      return JSON.parse(raw);
    } catch (e) { console.error(e); return JSON.parse(JSON.stringify(defaultState)); }
  }
  function saveState(state){
    localStorage.setItem(DB_KEY, JSON.stringify(state));
  }

  let state = loadState();
  let currentUser = null; // usuario "logueado" (obj) o null

  /* --- DOM referencias --- */
  const roleSwitch = document.getElementById('roleSwitch');
  const btnOpenRegister = document.getElementById('btnOpenRegister');
  const btnOpenLogin = document.getElementById('btnOpenLogin');
  const currentUserChip = document.getElementById('currentUser');
  const navBtns = document.querySelectorAll('.nav-btn');
  const views = document.querySelectorAll('.view');
  const modal = document.getElementById('modal');
  const modalContent = document.getElementById('modalContent');
  const modalClose = document.getElementById('modalClose');
  const ucTableBody = document.getElementById('ucTableBody');

  /* role-based elements */
  function updateRoleVisibility(role){
    document.querySelectorAll('.role-only').forEach(el=>{
      el.classList.add('hidden');
    });
    if(role==='recruiter'){
      document.querySelectorAll('.recruiter').forEach(el=>el.classList.remove('hidden'));
    }
    if(role==='manager'){
      document.querySelectorAll('.manager').forEach(el=>el.classList.remove('hidden'));
    }
    if(role==='admin'){
      document.querySelectorAll('.admin').forEach(el=>el.classList.remove('hidden'));
    }
  }

  /* --- Renderers --- */
  function renderVacancies(){
    const list = document.getElementById('vacanciesList');
    list.innerHTML = '';
    state.vacancies.forEach(v=>{
      const div = document.createElement('div'); div.className='vacancy';
      div.innerHTML = `
        <div class="meta">
          <strong>${v.title}</strong>
          <div style="font-size:13px;color:${'#666'}">${v.desc}</div>
          <small style="color:#888">Requisitos: ${v.req?.join(', ') || '-'}</small>
        </div>
        <div class="actions">
          <button class="btn ghost" data-id="${v.id}" data-action="view">Ver</button>
          <button class="btn primary" data-id="${v.id}" data-action="apply">Postular</button>
        </div>
      `;
      list.appendChild(div);
    });
  }

  function renderMyApplications(){
    const list = document.getElementById('myApplicationsList');
    list.innerHTML='';
    if(!currentUser){ list.innerHTML='<p>Inicia sesión o cámbiate a rol Candidato para probar.</p>'; return; }
    const apps = state.applications.filter(a=>a.userId===currentUser.id);
    if(!apps.length){ list.innerHTML='<p>No tienes postulaciones activas.</p>'; return; }
    apps.forEach(a=>{
      const vac = state.vacancies.find(v=>v.id===a.vacId) || {title:'Vacante eliminada'};
      const el = document.createElement('div'); el.className='vacancy';
      el.innerHTML = `<div class="meta"><strong>${vac.title}</strong><div style="font-size:13px;color:#666">${a.resume}</div><small>${new Date(a.appliedAt).toLocaleString()} - Estado: ${a.status}${a.score ? ' - Puntuación: '+a.score : ''}</small></div>`;
      list.appendChild(el);
    });
  }

  function renderApplicantsView(){
    const container = document.getElementById('applicantsContainer');
    container.innerHTML = '';
    state.vacancies.forEach(v=>{
      const applicants = state.applications.filter(a=>a.vacId===v.id);
      const card = document.createElement('div'); card.style.marginBottom='12px';
      card.innerHTML = `<h4>${v.title} — postulados: ${applicants.length}</h4>`;
      applicants.forEach(a=>{
        const user = state.users.find(u=>u.id===a.userId) || {name:'Usuario eliminado'};
        const row = document.createElement('div'); row.className='vacancy';
        row.innerHTML = `<div class="meta"><strong>${user.name}</strong><div style="font-size:13px">${a.resume}</div><small>Estado: ${a.status} ${a.score ? ' - Punt: '+a.score : ''}</small></div>
          <div class="actions">
            <button class="btn" data-action="view-app" data-id="${a.id}">Ver</button>
            <button class="btn primary" data-action="evaluate" data-id="${a.id}">Evaluar</button>
          </div>`;
        card.appendChild(row);
      });
      container.appendChild(card);
    });
  }

  function renderPreselected(){
    const list = document.getElementById('preselectedList');
    list.innerHTML = '';
    // criterio simple: score >=75
    const pre = state.applications.filter(a=>a.score!==null && a.score>=75);
    if(!pre.length){ list.innerHTML='<p>No hay preseleccionados (score >= 75).</p>'; return; }
    pre.forEach(a=>{
      const user = state.users.find(u=>u.id===a.userId) || {name:'Usuario eliminado'};
      const vac = state.vacancies.find(v=>v.id===a.vacId) || {title:'-'} ;
      const el = document.createElement('div'); el.className='vacancy';
      el.innerHTML = `<div class="meta"><strong>${user.name}</strong><div>${vac.title}</div><small>Puntuación: ${a.score}</small></div>
        <div class="actions">
          <button class="btn primary" data-action="approve" data-id="${a.id}">Aprobar</button>
          <button class="btn" data-action="reject" data-id="${a.id}">Rechazar</button>
        </div>`;
      list.appendChild(el);
    });
  }

  function renderUsers(){
    const list = document.getElementById('usersList');
    list.innerHTML='';
    state.users.forEach(u=>{
      const el=document.createElement('div'); el.className='vacancy';
      el.innerHTML = `<div class="meta"><strong>${u.name}</strong><div>${u.email}</div><small>Rol: ${u.role}</small></div>
        <div class="actions">
          <button class="btn" data-action="edit-user" data-id="${u.id}">Editar</button>
          <button class="btn" data-action="del-user" data-id="${u.id}">Eliminar</button>
        </div>`;
      list.appendChild(el);
    });
  }

  function renderUCs(){
    ucTableBody.innerHTML = '';
    state.ucList.forEach(row=>{
      const tr = document.createElement('tr');
      tr.innerHTML = row.map(c=>`<td>${c}</td>`).join('');
      ucTableBody.appendChild(tr);
    });
  }

  /* --- Navegación y eventos --- */
  navBtns.forEach(btn=>{
    btn.addEventListener('click', ()=>{ switchView(btn.dataset.view); });
  });

  function switchView(viewId){
    views.forEach(v=>v.classList.remove('active'));
    const v = document.getElementById('view-' + viewId);
    if(v) v.classList.add('active');
    // renderers on show
    if(viewId==='vacancies') renderVacancies();
    if(viewId==='myApplications') renderMyApplications();
    if(viewId==='viewApplicants') renderApplicantsView();
    if(viewId==='preselected') renderPreselected();
    if(viewId==='manageUsers') renderUsers();
  }

  /* role switch simulation */
  roleSwitch.addEventListener('change', ()=>{
    const sel = roleSwitch.value;
    // set currentUser to one of demo users to simulate quick testing
    if(sel==='candidate') currentUser = state.users.find(u=>u.role==='candidate') || null;
    else if(sel==='recruiter') currentUser = state.users.find(u=>u.role==='recruiter') || null;
    else if(sel==='manager') currentUser = state.users.find(u=>u.role==='manager') || null;
    else if(sel==='admin') currentUser = state.users.find(u=>u.role==='admin') || null;
    else currentUser = null;
    updateCurrentUserUI();
  });

  function updateCurrentUserUI(){
    if(currentUser){
      currentUserChip.textContent = `${currentUser.name} (${currentUser.role})`;
      currentUserChip.classList.remove('hidden');
      btnOpenLogin.classList.add('hidden');
      btnOpenRegister.classList.add('hidden');
    } else {
      currentUserChip.classList.add('hidden');
      btnOpenLogin.classList.remove('hidden');
      btnOpenRegister.classList.remove('hidden');
    }
    updateRoleVisibility(currentUser? currentUser.role : 'guest');
  }

  /* Modal helpers */
  function openModal(html){
    modalContent.innerHTML = html;
    modal.classList.remove('hidden');
  }
  function closeModal(){ modal.classList.add('hidden'); modalContent.innerHTML=''; }

  modalClose.addEventListener('click', closeModal);
  modal.addEventListener('click', (e)=>{ if(e.target===modal) closeModal(); });

  /* Register & Login (simples) */
  btnOpenRegister.addEventListener('click', ()=>{
    openModal(`
      <h3>Registrar cuenta (Candidato)</h3>
      <form id="registerForm" class="form">
        <label>Nombre <input id="regName" required></label>
        <label>Email <input id="regEmail" type="email" required></label>
        <label>Rol <select id="regRole"><option value="candidate">Candidato</option><option value="recruiter">Reclutador</option></select></label>
        <button type="submit" class="btn primary">Registrar</button>
      </form>
    `);
    document.getElementById('registerForm').addEventListener('submit', e=>{
      e.preventDefault();
      const name = document.getElementById('regName').value.trim();
      const email = document.getElementById('regEmail').value.trim();
      const role = document.getElementById('regRole').value;
      const id = 'u_'+Date.now();
      state.users.push({id,name,email,role});
      saveState(state);
      alert('Usuario registrado (demo). Ahora puedes cambiar rol en el selector superior para simular.');
      closeModal();
      renderUsers();
    });
  });

  btnOpenLogin.addEventListener('click', ()=>{
    openModal(`
      <h3>Iniciar sesión (simulado)</h3>
      <p>Selecciona uno de los usuarios demo:</p>
      <div id="loginList"></div>
    `);
    const loginList = document.getElementById('loginList');
    state.users.forEach(u=>{
      const b = document.createElement('button'); b.className='btn'; b.style.margin='6px';
      b.textContent = `${u.name} — ${u.role}`; b.addEventListener('click', ()=>{
        currentUser = u; updateCurrentUserUI(); closeModal();
      });
      loginList.appendChild(b);
    });
  });

  /* Vacante: crear / postular / ver */
  document.addEventListener('click', (e)=>{
    const action = e.target.dataset.action;
    const id = e.target.dataset.id;
    if(!action) return;
    if(action==='apply'){
      if(!currentUser || currentUser.role!=='candidate'){ alert('Debes estar autenticado como Candidato para postular (usa el selector de roles o Regístrate).'); return; }
      openModal(`<h3>Postular a vacante</h3>
        <form id="applyForm" class="form">
          <label>Hoja de vida / resumen <textarea id="applyResume" required>Interesado en la vacante.</textarea></label>
          <button type="submit" class="btn primary">Enviar postulación</button>
        </form>`);
      document.getElementById('applyForm').addEventListener('submit', (ev)=>{
        ev.preventDefault();
        const resume = document.getElementById('applyResume').value.trim();
        const app = { id:'a'+Date.now(), vacId:id, userId: currentUser.id, resume, score:null, status:'Postulado', appliedAt: Date.now() };
        state.applications.push(app); saveState(state);
        alert('Postulación enviada (demo).');
        closeModal();
        renderMyApplications();
      });
    }
    if(action==='view'){
      const v = state.vacancies.find(x=>x.id===id);
      openModal(`<h3>${v.title}</h3><p>${v.desc}</p><p><strong>Requisitos:</strong> ${v.req.join(', ')}</p>`);
    }
    if(action==='view-app'){
      const a = state.applications.find(x=>x.id===id);
      const u = state.users.find(x=>x.id===a.userId) || {name:'-'};
      openModal(`<h3>Postulación de ${u.name}</h3><p>${a.resume}</p><p>Estado: ${a.status} ${a.score? '- Puntuación: '+a.score : ''}</p>`);
    }
    if(action==='evaluate'){
      // modal con formulario evaluacion
      const a = state.applications.find(x=>x.id===id);
      openModal(`<h3>Evaluar postulación</h3>
        <form id="evalForm" class="form">
          <label>Puntaje (0-100) <input id="evalScore" type="number" min="0" max="100" required></label>
          <label>Comentario <textarea id="evalComment"></textarea></label>
          <button class="btn primary" type="submit">Guardar evaluación</button>
        </form>`);
      document.getElementById('evalForm').addEventListener('submit', (ev)=>{
        ev.preventDefault();
        const s = Number(document.getElementById('evalScore').value);
        a.score = s; a.status = s>=75 ? 'Preseleccionado' : 'Evaluado';
        saveState(state); closeModal(); alert('Evaluación guardada'); renderApplicantsView();
      });
    }
    if(action==='approve' || action==='reject'){
      const a = state.applications.find(x=>x.id===id);
      if(!a){alert('No encontrado'); return;}
      a.status = action==='approve' ? 'Aprobado' : 'Rechazado';
      saveState(state); renderPreselected();
      alert('Estado actualizado: ' + a.status);
    }
    if(action==='edit-user'){
      const u = state.users.find(x=>x.id===id);
      openModal(`<h3>Editar usuario</h3><form id="editUserForm" class="form">
        <label>Nombre <input id="editName" value="${u.name}" required></label>
        <label>Email <input id="editEmail" value="${u.email}" required></label>
        <label>Rol <select id="editRole">
          <option ${u.role==='candidate'?'selected':''} value="candidate">Candidato</option>
          <option ${u.role==='recruiter'?'selected':''} value="recruiter">Reclutador</option>
          <option ${u.role==='manager'?'selected':''} value="manager">Jefe</option>
          <option ${u.role==='admin'?'selected':''} value="admin">Administrador</option>
        </select></label>
        <button class="btn primary" type="submit">Guardar</button>
      </form>`);
      document.getElementById('editUserForm').addEventListener('submit', (ev)=>{
        ev.preventDefault();
        u.name = document.getElementById('editName').value.trim();
        u.email = document.getElementById('editEmail').value.trim();
        u.role = document.getElementById('editRole').value;
        saveState(state); closeModal(); renderUsers(); alert('Usuario actualizado (demo).');
      });
    }
    if(action==='del-user'){
      if(!confirm('Eliminar usuario del prototipo? (solo demo)')) return;
      state.users = state.users.filter(x=>x.id!==id);
      saveState(state); renderUsers(); alert('Usuario eliminado del prototipo.');
    }
  });

  /* Crear vacante - formulario */
  const formCreateVacancy = document.getElementById('formCreateVacancy');
  formCreateVacancy.addEventListener('submit', (e)=>{
    e.preventDefault();
    if(!currentUser || currentUser.role!=='recruiter'){ alert('Solo Reclutador (rol) puede crear vacantes.'); return; }
    const title = document.getElementById('vac-title').value.trim();
    const desc = document.getElementById('vac-desc').value.trim();
    const req = (document.getElementById('vac-req').value || '').split(',').map(s=>s.trim()).filter(Boolean);
    const v = { id:'v'+Date.now(), title, desc, req, createdBy: currentUser.id, publishedAt: Date.now() };
    state.vacancies.push(v); saveState(state);
    alert('Vacante publicada (demo).'); document.getElementById('vac-title').value=''; document.getElementById('vac-desc').value='';
    renderVacancies();
    switchView('vacancies');
  });

  /* Botones principales */
  document.getElementById('btnExport').addEventListener('click', ()=>{
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
    const a = document.createElement('a'); a.href = dataStr; a.download = `nexa_backup_${Date.now()}.json`; a.click();
  });
  document.getElementById('inputImport').addEventListener('change',(e)=>{
    const file = e.target.files[0]; if(!file) return;
    const reader = new FileReader(); reader.onload = (ev)=>{
      try{
        const imported = JSON.parse(ev.target.result);
        if(confirm('Importar datos y reemplazar el estado actual?')){ state = imported; saveState(state); alert('Importado. Recarga si algo no se actualiza visualmente.'); location.reload(); }
      }catch(err){ alert('Archivo no válido'); }
    }; reader.readAsText(file);
  });

  /* Clicks globales para crear vacantes / ver postulantes */
  document.addEventListener('click', (e)=>{
    if(e.target.matches('[data-action="open-applicants"]')){
      switchView('viewApplicants'); renderApplicantsView();
    }
  });

  /* Inicial rendering */
  renderUCs();
  renderVacancies();
  updateCurrentUserUI();

  // Exponer para debugging (opcional)
  window._nexa_demo = { state, save: ()=>{ saveState(state); alert('Guardado'); } };

})();
