const doc=document;
const api='/api/admin/';
let state={authenticated:false,configured:false};
let dialog,toggle,code,status,locking=false,authRevision=0;
const dashboard=doc.body.classList.contains('admin-dashboard');
const syncKey='jm-admin-session-changed';
const notifyTabs=()=>{try{localStorage.setItem(syncKey,String(Date.now()));}catch{}};
async function request(action,method='GET',body){
  const options={method,credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(16000)};
  if(body!==undefined){options.headers={'Content-Type':'application/json'};options.body=JSON.stringify(body);}
  const response=await fetch(api+action,options);
  const data=await response.json().catch(()=>null);
  if(!response.ok){const error=Error(data?.error||'unavailable');error.status=response.status;throw error;}
  return data;
}
function style(){
  if(doc.querySelector('link[href="/tools/shared/utilities-admin.css"]'))return;
  const link=doc.createElement('link');link.rel='stylesheet';link.href='/tools/shared/utilities-admin.css';doc.head.append(link);
}
function entry(target,side){
  if(!target)return;
  let link=target.querySelector(':scope > .utilities-admin-entry');
  if(!state.authenticated){link?.remove();return;}
  if(!link){link=doc.createElement('a');link.className='utilities-admin-entry';link.href='/tools/admin/';if(side){const img=doc.createElement('img');img.src='/tools/assets/icons/admin-dashboard.webp';img.alt='';img.width=img.height=42;const name=doc.createElement('span');name.className='utilities-name';name.textContent='Admin Dashboard';link.append(img,name);}else{link.textContent='Admin Dashboard';}target.append(link);}
}
function render(){
  if(!toggle)return;
  toggle.setAttribute('aria-label',state.authenticated?'Lock admin dashboard':'Unlock admin dashboard');
  toggle.title=state.authenticated?'Lock dashboard':'Unlock admin';
  toggle.setAttribute('aria-pressed',String(state.authenticated));
  toggle.dataset.unlocked=String(state.authenticated);
  for(const menu of doc.querySelectorAll('.utilities-sidebar .utilities-menu'))entry(menu,true);
  for(const header of doc.querySelectorAll('main.card > header'))if(!doc.body.classList.contains('admin-dashboard'))entry(header,false);
}
async function refreshState(){
  const revision=++authRevision;
  let next;try{next=await request('status');}catch{next={authenticated:false,configured:false};}
  if(revision!==authRevision||locking)return;
  state=next;render();
  if(dashboard&&!state.authenticated){doc.getElementById('admin-usage').hidden=true;location.replace('/tools/');}
}
function makeDialog(){
  dialog=doc.createElement('dialog');dialog.className='utilities-admin-dialog';dialog.setAttribute('aria-labelledby','admin-unlock-title');
  dialog.innerHTML='<form><h2 id="admin-unlock-title">Admin access</h2><label for="admin-code">Access code</label><input id="admin-code" type="password" autocomplete="current-password" required maxlength="256"><p role="status" class="admin-login-status"></p><div class="admin-dialog-actions"><button type="button" class="admin-action" data-cancel>Cancel</button><button class="admin-action primary" type="submit">Unlock</button></div></form>';
  const form=dialog.querySelector('form');code=dialog.querySelector('input');status=dialog.querySelector('[role=status]');
  dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
  form.onsubmit=async event=>{
    event.preventDefault();const submit=form.querySelector('[type=submit]');submit.disabled=true;status.textContent='Checking…';
    try{
      await request('login','POST',{code:code.value});code.value='';
      await refreshState();if(!state.authenticated)throw Error('unavailable');
      notifyTabs();dialog.close();
    }catch(error){status.textContent=error.message==='invalid_code'?'Incorrect code.':error.message==='rate_limited'?'Too many attempts. Try again later.':error.message==='not_configured'?'Admin access has not been configured.':'Could not unlock the dashboard.';}
    finally{submit.disabled=false;}
  };
  dialog.addEventListener('close',()=>{code.value='';status.textContent='';toggle.focus({preventScroll:true});});
  doc.body.append(dialog);
}
async function lock(){
  if(locking)return;
  locking=true;authRevision++;toggle.disabled=true;
  try{await request('logout','POST');state={...state,authenticated:false};render();notifyTabs();if(dashboard){doc.getElementById('admin-usage').hidden=true;location.replace('/tools/');}}
  catch{const s=doc.querySelector('#admin-status');if(s)s.textContent='Could not lock the dashboard. Try again.';else toggle.title='Could not lock dashboard. Try again.';}
  finally{locking=false;toggle.disabled=false;}
}
function setup(){
  style();toggle=doc.createElement('button');toggle.type='button';toggle.className='utilities-theme-toggle utilities-admin-toggle';
  toggle.innerHTML='<svg class="admin-locked-icon" aria-hidden="true" viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><path d="M12 14v3"/></svg><svg class="admin-unlocked-icon" aria-hidden="true" viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7.8-1.2"/><path d="M12 14v3"/></svg>';
  toggle.onclick=async()=>{await refreshState();if(state.authenticated){await lock();return;}if(!dialog)makeDialog();status.textContent=state.configured?'':'Admin access has not been configured.';dialog.showModal();code.focus();};
  doc.body.append(toggle);render();refreshState();
  // The persistent utilities shell can recreate its sidebar/overview.
  const observer=new MutationObserver(()=>render());
  observer.observe(doc.body,{childList:true,subtree:true});
  window.addEventListener('pageshow',refreshState);
  window.addEventListener('storage',event=>{if(event.key===syncKey)refreshState();});
  doc.addEventListener('visibilitychange',()=>{if(doc.visibilityState==='visible')refreshState();});
  if(doc.body.classList.contains('admin-dashboard'))setupDashboard();
}
const fmt=value=>new Intl.NumberFormat('en-AU',{maximumFractionDigits:1}).format(value);
function showUsage(data){
  const put=(id,value)=>doc.getElementById(id).textContent=value;
  put('admin-remaining',fmt(data.remaining));put('admin-used',fmt(data.used));put('admin-requests',fmt(data.requests));
  const percentage=data.used/data.allowance*100;
  const meter=doc.querySelector('.admin-meter');meter.setAttribute('aria-valuenow',String(Math.min(100,percentage)));meter.firstElementChild.style.width=Math.min(100,percentage)+'%';meter.classList.toggle('near-limit',percentage>=90);
  put('admin-percent',fmt(percentage)+'% of '+fmt(data.allowance)+' free neurons');
  const reset=new Date(data.resetAt);
  put('admin-reset','Resets '+new Intl.DateTimeFormat('en-AU',{timeZone:'Australia/Brisbane',weekday:'short',hour:'numeric',minute:'2-digit'}).format(reset)+' AEST');
  const tbody=doc.getElementById('admin-models');tbody.replaceChildren();
  for(const model of data.models){
    const tr=doc.createElement('tr');
    for(const value of [model.model.replace(/^@cf\//,''),fmt(model.requests),fmt(model.neurons)]){const td=doc.createElement('td');td.textContent=value;tr.append(td);}
    tbody.append(tr);
  }
  if(!data.models.length){const tr=doc.createElement('tr'),td=doc.createElement('td');td.colSpan=3;td.textContent='No model usage reported today.';tr.append(td);tbody.append(tr);}
  const history=doc.getElementById('admin-history');history.replaceChildren();
  const max=Math.max(data.allowance,...data.history.map(d=>d.neurons));
  for(const day of data.history){
    const row=doc.createElement('div');row.className='admin-history-row';const label=doc.createElement('span');label.textContent=new Intl.DateTimeFormat('en-AU',{month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(day.date+'T00:00:00Z'));const track=doc.createElement('div');track.className='admin-history-track';const bar=doc.createElement('span');bar.style.width=(day.neurons/max*100)+'%';track.append(bar);const value=doc.createElement('span');value.textContent=fmt(day.neurons);row.append(label,track,value);history.append(row);
  }
  doc.getElementById('admin-usage').hidden=false;
  put('admin-status',(data.preview?'Sample data · ':'Cloudflare analytics · ')+'Updated '+new Intl.DateTimeFormat('en-AU',{timeZone:'Australia/Brisbane',hour:'numeric',minute:'2-digit',second:'2-digit'}).format(new Date(data.fetchedAt))+' AEST');
}
function setupDashboard(){
  const refresh=doc.getElementById('admin-refresh'),s=doc.getElementById('admin-status');
  doc.getElementById('admin-lock').onclick=lock;
  async function load(){
    refresh.disabled=true;s.textContent='Loading usage…';
    try{const data=await request('usage');if(!locking&&state.authenticated)showUsage(data);else if(!locking){await refreshState();if(state.authenticated)showUsage(data);}}
    catch(error){if(error.status===401){doc.getElementById('admin-usage').hidden=true;location.replace('/tools/?admin=unlock');return;}doc.getElementById('admin-usage').hidden=true;s.textContent=error.message==='analytics_not_configured'?'Cloudflare analytics credentials are not configured.':'Cloudflare analytics are temporarily unavailable. Try refreshing.';}
    finally{refresh.disabled=false;}
  }
  refresh.onclick=load;load();
  doc.addEventListener('visibilitychange',()=>{if(doc.visibilityState==='visible')load();});
}
setup();
if(!dashboard&&new URLSearchParams(location.search).has('admin'))refreshState().then(()=>{if(!state.authenticated)toggle.click();});
