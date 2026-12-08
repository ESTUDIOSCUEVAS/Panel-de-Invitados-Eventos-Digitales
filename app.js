const SUPABASE_URL='https://jjafpdwuxkndrccegdfy.supabase.co';
const SUPABASE_KEY='sb_publishable_UUGeeBHZTSsQUAAywna9ZA_PGetCHV-';
const $=s=>document.querySelector(s);
const login=$('#login'),dash=$('#dashboard'),error=$('#error'),modal=$('#modal');
let state={session:null,event:null,invitations:[],filter:'all',search:'',editing:null,memberDraft:[]};
const codeOf=v=>v.trim().toUpperCase().replace(/\s+/g,'-');
const emailOf=code=>`${code.toLowerCase().replace(/[^a-z0-9-]/g,'')}@eventosdigitales.mx`;
const escapeHTML=v=>String(v??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const personalLink=token=>{
  const base=state.event?.url_invitacion;
  if(!base)throw new Error('Este evento todavía no tiene una URL de invitación configurada.');
  const url=new URL(base);
  if(url.protocol!=='https:')throw new Error('La URL de este evento debe utilizar HTTPS.');
  url.searchParams.set('invitacion',token);
  return url.href;
};
const formatDate=v=>v?new Intl.DateTimeFormat('es-MX',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(`${v}T12:00:00Z`)):'Fecha pendiente';

async function request(url,options={}){
  const response=await fetch(url,options),text=await response.text();let data=null;
  try{data=text?JSON.parse(text):null}catch{data=text}
  if(!response.ok)throw new Error(data?.msg||data?.message||data?.error_description||'No fue posible completar la operación.');
  return data;
}
async function signIn(code,password){
  const data=await request(`${SUPABASE_URL}/auth/v1/token?grant_type=password`,{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({email:emailOf(code),password})});
  state.session={access_token:data.access_token,refresh_token:data.refresh_token,expires_at:Math.floor(Date.now()/1000)+data.expires_in,code};sessionStorage.setItem('edmx-session',JSON.stringify(state.session));
}
async function restoreSession(){
  const saved=JSON.parse(sessionStorage.getItem('edmx-session')||'null');if(!saved)return false;
  if(saved.expires_at>Date.now()/1000+60){state.session=saved;return true}
  try{const data=await request(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`,{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:saved.refresh_token})});state.session={access_token:data.access_token,refresh_token:data.refresh_token,expires_at:Math.floor(Date.now()/1000)+data.expires_in,code:saved.code};sessionStorage.setItem('edmx-session',JSON.stringify(state.session));return true}catch{return false}
}
async function rest(path,options={}){
  if(!state.session||state.session.expires_at<=Date.now()/1000+60){if(!await restoreSession())throw new Error('Tu sesión expiró. Vuelve a ingresar.');}
  return request(`${SUPABASE_URL}/rest/v1/${path}`,{...options,headers:{apikey:SUPABASE_KEY,Authorization:`Bearer ${state.session.access_token}`,'Content-Type':'application/json',...(options.headers||{})}});
}
async function loadData(){
  const data=await rest('rpc/edmx_panel_datos',{method:'POST',body:JSON.stringify({p_codigo:state.session.code})});
  if(!data?.evento)throw new Error('Este usuario todavía no tiene un evento vinculado.');
  state.event=data.evento;state.invitations=Array.isArray(data.invitaciones)?data.invitaciones:[];render();
}
function details(item){const c=Array.isArray(item.confirmaciones)?item.confirmaciones[0]:item.confirmaciones,confirmed=Math.min(Number(c?.cantidad_confirmada||0),Number(item.pases_asignados||0));let status=item.estado;if(status!=='declinada')status=confirmed>=item.pases_asignados?'confirmada':confirmed>0?'parcial':'pendiente';return{...item,confirmed,status,confirmedAt:c?.fecha_confirmacion||null}}
function render(){
  const items=state.invitations.map(details),passes=items.reduce((s,i)=>s+Number(i.pases_asignados||0),0),confirmed=items.reduce((s,i)=>s+i.confirmed,0),pending=Math.max(passes-confirmed,0),percent=passes?Math.round(confirmed/passes*100):0;
  $('#eventName').textContent=state.event.nombre;$('#eventDate').textContent=formatDate(state.event.fecha);$('#metricInvites').textContent=items.length;$('#metricPasses').textContent=passes;$('#metricConfirmed').textContent=confirmed;$('#metricPending').textContent=pending;$('#progressValue').textContent=`${percent}%`;$('#progressConfirmed').textContent=confirmed;$('#progressTotal').textContent=passes;$('#progressRing').style.background=`conic-gradient(#f20adb ${percent}%,#44374f 0)`;
  const term=state.search.toLowerCase(),filtered=items.filter(i=>(i.nombre_invitacion.toLowerCase().includes(term)||(i.integrantes||[]).some(g=>String(g.nombre).toLowerCase().includes(term)))&&(state.filter==='all'||state.filter==='confirmed'&&['confirmada','parcial'].includes(i.status)||state.filter==='pending'&&i.status==='pendiente'||state.filter==='declined'&&i.status==='declinada'));
  $('#guestList').innerHTML=filtered.length?filtered.map(i=>{const label={confirmada:'Confirmada',parcial:'Parcial',pendiente:'Pendiente',declinada:'No asistirá'}[i.status];return `<div class="guest"><b>${escapeHTML(i.nombre_invitacion)}<small>${i.confirmed} de ${i.pases_asignados} confirmados</small>${i.integrantes?.length?`<span class="member-count">${i.integrantes.length} ${i.integrantes.length===1?'integrante':'integrantes'}</span>`:''}</b><span>${i.pases_asignados}</span><span>${i.confirmed}</span><i class="status ${i.status==='confirmada'?'confirmed':i.status}">${label}</i><div class="actions"><button class="icon" data-action="edit" data-id="${escapeHTML(i.id)}" title="Editar invitación" aria-label="Editar invitación">✎</button><button class="icon" data-action="copy" data-token="${escapeHTML(i.enlace_id)}" title="Copiar enlace" aria-label="Copiar enlace">⛓</button><button class="icon" data-action="open" data-token="${escapeHTML(i.enlace_id)}" title="Abrir invitación" aria-label="Abrir invitación">↗</button><button class="icon whatsapp" data-action="whatsapp" data-token="${escapeHTML(i.enlace_id)}" data-name="${escapeHTML(i.nombre_invitacion)}" data-phone="${escapeHTML(i.telefono||'')}" title="Enviar por WhatsApp" aria-label="Compartir por WhatsApp">◉</button></div></div>`}).join(''):'<div class="empty-state">Todavía no hay invitaciones en esta vista.</div>';
  const recent=items.filter(i=>i.confirmedAt).sort((a,b)=>new Date(b.confirmedAt)-new Date(a.confirmedAt)).slice(0,4);$('#recentList').innerHTML=recent.length?recent.map(i=>`<div><span>${escapeHTML(i.nombre_invitacion)}</span><small>${new Intl.DateTimeFormat('es-MX',{day:'numeric',month:'short'}).format(new Date(i.confirmedAt))}</small></div>`).join(''):'<span>Aún no hay confirmaciones</span>';
}
$('#loginForm').addEventListener('submit',async e=>{e.preventDefault();const button=$('#loginButton'),code=codeOf($('#eventCode').value);error.classList.add('hidden');button.disabled=true;button.textContent='Ingresando…';try{await signIn(code,$('#password').value);await loadData();login.classList.add('hidden');dash.classList.remove('hidden')}catch(err){sessionStorage.removeItem('edmx-session');error.textContent=err.message.includes('Invalid login')?'Código o contraseña incorrectos.':err.message;error.classList.remove('hidden')}finally{button.disabled=false;button.textContent='Entrar al panel'}});
function logout(){sessionStorage.removeItem('edmx-session');location.reload()}
$('#logout').onclick=logout;$('#mobileLogout').onclick=logout;
function selectedMembers(){
  return state.memberDraft.filter(g=>g&&String(g.nombre||'').trim())
    .map(g=>({id:g.id||null,nombre:g.nombre.trim()}));
}
function renderMembers(){
  const passes=Math.max(1,Math.min(20,Number($('#invitePasses').value)||1));
  const last=state.memberDraft.reduce((n,g,i)=>String(g?.nombre||'').trim()?i+1:n,0);
  const count=Math.max(passes,last);
  $('#membersInputs').innerHTML=Array.from({length:count},(_,i)=>{
    const member=state.memberDraft[i]||{};
    return `<div><label for="member-${i}">Invitado ${i+1}</label><input id="member-${i}" data-member-index="${i}" maxlength="120" placeholder="Nombre completo (opcional)" value="${escapeHTML(member.nombre||'')}"></div>`;
  }).join('');
  $('#membersHint').textContent=selectedMembers().length>passes
    ?'Hay más nombres que pases. Quita los nombres sobrantes o aumenta los pases.'
    :'Puedes completar hasta '+passes+' '+(passes===1?'nombre':'nombres')+' o dejarlos en blanco.';
}
$('#membersInputs').addEventListener('input',e=>{
  const raw=e.target.dataset.memberIndex;if(raw===undefined)return;
  const i=Number(raw);if(!Number.isInteger(i)||i<0||i>100)return;
  state.memberDraft[i]={...(state.memberDraft[i]||{}),nombre:e.target.value};
  const passes=Number($('#invitePasses').value);
  $('#membersHint').textContent=selectedMembers().length>passes
    ?'Hay más nombres que pases. Quita los nombres sobrantes o aumenta los pases.'
    :'Puedes completar hasta '+passes+' '+(passes===1?'nombre':'nombres')+' o dejarlos en blanco.';
});
$('#invitePasses').addEventListener('change',renderMembers);
$('#invitePasses').addEventListener('input',renderMembers);
function openEditor(item=null){
  state.editing=item?.id||null;
  $('#modalTitle').textContent=item?'Editar invitación':'Nueva invitación';
  $('#inviteName').value=item?.nombre_invitacion||'';
  $('#deleteArea').classList.toggle('hidden',!item);
  $('#invitePasses').value=item?.pases_asignados||1;
  state.memberDraft=Array.isArray(item?.integrantes)?item.integrantes.map(g=>({id:g.id,nombre:g.nombre})):[];
  $('#membersSection').open=state.memberDraft.length>0;
  renderMembers();
  $('#createButton').textContent=item?'Guardar cambios':'Crear invitación';
  $('#editHint').classList.toggle('hidden',!item);
  modal.classList.remove('hidden');$('#inviteName').focus();
}
$('#newInvite').onclick=()=>openEditor();$('#cancel').onclick=()=>{modal.classList.add('hidden');state.editing=null};
$('#inviteForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const button=$('#createButton'),editing=state.editing;
  const name=$('#inviteName').value.trim(),phone=editing?(state.invitations.find(i=>i.id===editing)?.telefono||null):null,passes=Number($('#invitePasses').value);
  if(!name||!Number.isInteger(passes)||passes<1||passes>20){alert('Revisa el nombre y los pases.');return}
  const integrantes=selectedMembers();
  if(integrantes.length>passes){alert('No puedes agregar más nombres que pases asignados.');return}
  button.disabled=true;$('#cancel').disabled=true;$('#deleteInvite').disabled=true;button.textContent='Guardando…';
  try{
    if(editing){
      const result=await rest('rpc/edmx_editar_con_integrantes',{method:'POST',body:JSON.stringify({p_id:editing,p_nombre:name,p_telefono:phone,p_pases:passes,p_integrantes:integrantes})});
      if(result?.ok!==true)throw new Error('No fue posible guardar los cambios.');
    }else{
      const result=await rest('rpc/edmx_crear_con_integrantes',{method:'POST',body:JSON.stringify({p_evento_id:state.event.id,p_nombre:name,p_telefono:phone,p_pases:passes,p_integrantes:integrantes})});
      if(result?.ok!==true)throw new Error('No fue posible crear la invitación.');
    }
    modal.classList.add('hidden');state.editing=null;await loadData();alert(editing?'Invitación actualizada. El enlace se conserva.':'Invitación creada correctamente.');
  }catch(err){alert(err.message)}finally{button.disabled=false;$('#cancel').disabled=false;$('#deleteInvite').disabled=false;button.textContent=editing?'Guardar cambios':'Crear invitación'}
});
$('#deleteInvite').onclick=async()=>{
  const id=state.editing, item=state.invitations.find(i=>i.id===id);
  if(!item||$('#createButton').disabled||$('#deleteInvite').disabled)return;
  if(!confirm('¿Eliminar definitivamente la invitación de '+item.nombre_invitacion+'?\n\nSe quitarán sus '+item.pases_asignados+' pases asignados, integrantes y confirmaciones. Su enlace dejará de funcionar. No podrás deshacer esta acción.'))return;
  const button=$('#deleteInvite');
  button.disabled=true;$('#createButton').disabled=true;$('#cancel').disabled=true;
  button.textContent='Eliminando…';
  try{
    const result=await rest('rpc/edmx_eliminar_invitacion',{method:'POST',body:JSON.stringify({p_evento_id:state.event.id,p_id:id,p_confirmar:'ELIMINAR'})});
    if(result?.ok!==true)throw new Error('No se pudo confirmar la eliminación.');
    state.invitations=state.invitations.filter(i=>i.id!==id);
    state.editing=null;modal.classList.add('hidden');render();
    alert('Invitación eliminada correctamente.');
    try{await loadData()}catch(_){}
  }catch(err){alert(err.message+' Actualiza la lista antes de intentarlo de nuevo.')}
  finally{button.disabled=false;$('#createButton').disabled=false;$('#cancel').disabled=false;button.textContent='Eliminar invitación'}
};
$('#search').addEventListener('input',e=>{state.search=e.target.value;render()});document.querySelectorAll('.filter').forEach(b=>b.onclick=()=>{document.querySelectorAll('.filter').forEach(x=>x.classList.remove('active'));b.classList.add('active');state.filter=b.dataset.filter;render()});
$('#guestList').addEventListener('click',async e=>{
  const b=e.target.closest('[data-action]');if(!b)return;
  try{
    if(b.dataset.action==='edit'){const item=state.invitations.find(i=>i.id===b.dataset.id);if(item)openEditor(item);return;}
    const link=personalLink(b.dataset.token);
    if(b.dataset.action==='copy'){
      if(navigator.clipboard?.writeText){try{await navigator.clipboard.writeText(link);alert('Enlace copiado.');return}catch(_){}}
      prompt('Copia el enlace personalizado:',link);
    }
    if(b.dataset.action==='open')window.open(link,'_blank','noopener,noreferrer');
    if(b.dataset.action==='whatsapp'){
      let phone=b.dataset.phone.replace(/\D/g,'');if(phone.length===10)phone='52'+phone;
      const message=`Hola ${b.dataset.name}, tenemos una invitación especial para ti:\n${link}`;
      window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`,'_blank','noopener,noreferrer');
    }
  }catch(err){alert(err.message)}
});
let refreshing=false;
async function refreshPanel(manual=false){
  if(refreshing||!state.event||!modal.classList.contains('hidden')||dash.classList.contains('hidden'))return;
  refreshing=true;$('#refreshPanel').disabled=true;
  try{await loadData()}catch(err){if(manual)alert(err.message)}finally{refreshing=false;$('#refreshPanel').disabled=false}
}
$('#refreshPanel').onclick=()=>refreshPanel(true);
setInterval(()=>{if(!document.hidden)refreshPanel()},20000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshPanel()});
document.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('[data-nav]').forEach(x=>x.classList.toggle('active',x.dataset.nav===b.dataset.nav));
  if(b.dataset.nav==='settings'){alert('Código: '+state.event.codigo+'\nInvitación: '+(state.event.url_invitacion||'Sin configurar'));return}
  const filter=b.dataset.nav==='confirmed'?'confirmed':'all';
  document.querySelector('.filter[data-filter="'+filter+'"]').click();
  document.getElementById(b.dataset.nav==='summary'?'metrics':'guestCard').scrollIntoView({behavior:'smooth'});
});
(async()=>{if(await restoreSession())try{await loadData();login.classList.add('hidden');dash.classList.remove('hidden')}catch{sessionStorage.removeItem('edmx-session')}})();
