const SUPABASE_URL='https://jjafpdwuxkndrccegdfy.supabase.co';
const SUPABASE_KEY='sb_publishable_UUGeeBHZTSsQUAAywna9ZA_PGetCHV-';
const INVITATION_URL='https://13--aniversario-de-nadia-y-johan.pages.dev/';
const $=s=>document.querySelector(s);
const login=$('#login'),dash=$('#dashboard'),error=$('#error'),modal=$('#modal');
let state={session:null,event:null,invitations:[],filter:'all',search:''};
const codeOf=v=>v.trim().toUpperCase().replace(/\s+/g,'-');
const emailOf=code=>`${code.toLowerCase().replace(/[^a-z0-9-]/g,'')}@eventosdigitales.mx`;
const escapeHTML=v=>String(v??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const personalLink=token=>`${INVITATION_URL}?invitacion=${encodeURIComponent(token)}`;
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
  return request(`${SUPABASE_URL}/rest/v1/${path}`,{...options,headers:{apikey:SUPABASE_KEY,Authorization:`Bearer ${state.session.access_token}`,'Content-Type':'application/json',...(options.headers||{})}});
}
async function loadData(){
  const events=await rest(`eventos?select=id,codigo,nombre,fecha&codigo=eq.${encodeURIComponent(state.session.code)}&limit=1`);
  if(!events?.length)throw new Error('Este usuario todavía no tiene un evento vinculado.');
  state.event=events[0];state.invitations=await rest(`invitaciones?select=id,nombre_invitacion,telefono,pases_asignados,enlace_id,estado,created_at,confirmaciones(cantidad_confirmada,fecha_confirmacion)&evento_id=eq.${state.event.id}&order=created_at.desc`)||[];render();
}
function details(item){const c=Array.isArray(item.confirmaciones)?item.confirmaciones[0]:item.confirmaciones,confirmed=Math.min(Number(c?.cantidad_confirmada||0),Number(item.pases_asignados||0));let status=item.estado;if(status!=='declinada')status=confirmed>=item.pases_asignados?'confirmada':confirmed>0?'parcial':'pendiente';return{...item,confirmed,status,confirmedAt:c?.fecha_confirmacion||null}}
function render(){
  const items=state.invitations.map(details),passes=items.reduce((s,i)=>s+Number(i.pases_asignados||0),0),confirmed=items.reduce((s,i)=>s+i.confirmed,0),pending=Math.max(passes-confirmed,0),percent=passes?Math.round(confirmed/passes*100):0;
  $('#eventName').textContent=state.event.nombre;$('#eventDate').textContent=formatDate(state.event.fecha);$('#metricInvites').textContent=items.length;$('#metricPasses').textContent=passes;$('#metricConfirmed').textContent=confirmed;$('#metricPending').textContent=pending;$('#progressValue').textContent=`${percent}%`;$('#progressConfirmed').textContent=confirmed;$('#progressTotal').textContent=passes;$('#progressRing').style.background=`conic-gradient(#f20adb ${percent}%,#44374f 0)`;
  const term=state.search.toLowerCase(),filtered=items.filter(i=>i.nombre_invitacion.toLowerCase().includes(term)&&(state.filter==='all'||state.filter==='confirmed'&&i.status==='confirmada'||state.filter==='pending'&&i.status!=='confirmada'));
  $('#guestList').innerHTML=filtered.length?filtered.map(i=>{const label={confirmada:'Confirmada',parcial:'Parcial',pendiente:'Pendiente',declinada:'No asistirá'}[i.status];return `<div class="guest"><b>${escapeHTML(i.nombre_invitacion)}<small>${i.confirmed} de ${i.pases_asignados} confirmados</small></b><span>${i.pases_asignados}</span><span>${i.confirmed}</span><i class="status ${i.status==='confirmada'?'confirmed':i.status}">${label}</i><div class="actions"><button class="icon" data-action="copy" data-token="${i.enlace_id}" title="Copiar enlace">⛓</button><button class="icon" data-action="open" data-token="${i.enlace_id}" title="Abrir invitación">↗</button><button class="icon whatsapp" data-action="whatsapp" data-token="${i.enlace_id}" data-name="${escapeHTML(i.nombre_invitacion)}" data-phone="${escapeHTML(i.telefono||'')}" title="Enviar por WhatsApp">◉</button></div></div>`}).join(''):'<div class="empty-state">Todavía no hay invitaciones en esta vista.</div>';
  const recent=items.filter(i=>i.confirmedAt).sort((a,b)=>new Date(b.confirmedAt)-new Date(a.confirmedAt)).slice(0,4);$('#recentList').innerHTML=recent.length?recent.map(i=>`<div><span>${escapeHTML(i.nombre_invitacion)}</span><small>${new Intl.DateTimeFormat('es-MX',{day:'numeric',month:'short'}).format(new Date(i.confirmedAt))}</small></div>`).join(''):'<span>Aún no hay confirmaciones</span>';
}
$('#loginForm').addEventListener('submit',async e=>{e.preventDefault();const button=$('#loginButton'),code=codeOf($('#eventCode').value);error.classList.add('hidden');button.disabled=true;button.textContent='Ingresando…';try{await signIn(code,$('#password').value);await loadData();login.classList.add('hidden');dash.classList.remove('hidden')}catch(err){sessionStorage.removeItem('edmx-session');error.textContent=err.message.includes('Invalid login')?'Código o contraseña incorrectos.':err.message;error.classList.remove('hidden')}finally{button.disabled=false;button.textContent='Entrar al panel'}});
$('#logout').onclick=()=>{sessionStorage.removeItem('edmx-session');location.reload()};
$('#newInvite').onclick=()=>modal.classList.remove('hidden');$('#cancel').onclick=()=>modal.classList.add('hidden');
$('#inviteForm').addEventListener('submit',async e=>{e.preventDefault();const button=$('#createButton');button.disabled=true;button.textContent='Creando…';try{await rest('invitaciones',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({evento_id:state.event.id,nombre_invitacion:$('#inviteName').value.trim(),telefono:$('#invitePhone').value.trim()||null,pases_asignados:Number($('#invitePasses').value)})});e.target.reset();$('#invitePasses').value=2;modal.classList.add('hidden');await loadData();alert('Invitación creada correctamente.')}catch(err){alert(err.message)}finally{button.disabled=false;button.textContent='Crear invitación'}});
$('#search').addEventListener('input',e=>{state.search=e.target.value;render()});document.querySelectorAll('.filter').forEach(b=>b.onclick=()=>{document.querySelectorAll('.filter').forEach(x=>x.classList.remove('active'));b.classList.add('active');state.filter=b.dataset.filter;render()});
$('#guestList').addEventListener('click',async e=>{const b=e.target.closest('[data-action]');if(!b)return;const link=personalLink(b.dataset.token);if(b.dataset.action==='copy'){await navigator.clipboard.writeText(link);alert('Enlace copiado.')}if(b.dataset.action==='open')window.open(link,'_blank','noopener');if(b.dataset.action==='whatsapp'){const phone=b.dataset.phone.replace(/\D/g,''),message=`Hola ${b.dataset.name}, tenemos una invitación especial para ti:\n${link}`;window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`,'_blank','noopener')}});
(async()=>{if(await restoreSession())try{await loadData();login.classList.add('hidden');dash.classList.remove('hidden')}catch{sessionStorage.removeItem('edmx-session')}})();
