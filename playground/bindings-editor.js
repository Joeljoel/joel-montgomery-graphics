// The Edit bindings page. It owns raw input only while it is waiting for a new binding,
// so the press being recorded can never reach the game or the menu behind it.
globalThis.bindingsEditor=function({page,prefs,padName,padConnected,changed}){
 const B=JoelBindings,WAIT=12;
 const el=(tag,props,...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n};
 const $=s=>page.querySelector(s);
 const rows=$('#bind-rows'),listView=$('#bind-list'),ask=$('#bind-ask'),title=$('#bind-ask-title'),text=$('#bind-ask-text'),zone=$('#bind-mouse');
 const status=$('#bind-status'),swap=$('#bind-swap'),replace=$('#bind-replace'),drop=$('#bind-remove'),cancelButton=$('#bind-cancel'),resetButton=$('#bind-reset');
 const tabs={keyboard:$('#bind-keyboard'),pad:$('#bind-pad')};
 let device='keyboard',job=null,timer=0,confirmReset=false,mouseDown=null,touched=false;
 const swallow=new Set();
 const sourceName=s=>device==='pad'?padName(s):B.keyName(s,true);
 const label=a=>B.ACTIONS[a].label;
 const current=()=>B.list(device,prefs());
 const only=action=>action==='pause'&&current().pause.length<2;
 function say(message){status.textContent=message}
 function chip(action,index,name){
  const add=name===null;
  const b=el('button',{type:'button',className:'bind-chip'+(add?' bind-add':''),textContent:add?'+':name,onclick:()=>listen(action,index)});
  b.dataset.action=action;b.dataset.index=index;
  b.setAttribute('aria-label',add?'Add another binding for '+label(action):label(action)+', '+name+'. Change');
  return b;
 }
 function draw(){
  for(const [k,b] of Object.entries(tabs))b.setAttribute('aria-pressed',String(k===device));
  const table=current();
  rows.replaceChildren(...B.actionsFor(device).map(action=>{
   const list=table[action],cells=list.map((s,i)=>chip(action,i,sourceName(s)));
   if(!list.length)cells.push(el('span',{className:'bind-none',textContent:'Not set'}));
   if(list.length<B.MAX)cells.push(chip(action,list.length,null));
   const row=el('div',{className:'bind-row'},el('span',{className:'bind-name',textContent:label(action)}),el('span',{className:'bind-chips'},...cells));
   row.setAttribute('role','group');row.setAttribute('aria-label',label(action));
   return row;
  }));
  resetButton.textContent=confirmReset?'Press again to reset':'Reset to defaults';
 }
 function show(asking){listView.hidden=asking;resetButton.hidden=asking;ask.hidden=!asking}
 function focusChip(action,index){
  const chips=[...rows.querySelectorAll('[data-action="'+action+'"]')];
  (chips[Math.min(index,chips.length-1)]||tabs[device]).focus();
 }
 function listen(action,index){
  if(device==='pad'&&!padConnected()){say('Connect a controller and press any button on it first.');return}
  confirmReset=false;job={action,index,phase:'listen',left:WAIT,problem:''};
  show(true);title.textContent=label(action);say('');
  zone.hidden=device==='pad';swap.hidden=replace.hidden=true;
  drop.hidden=index>=current()[action].length||only(action);
  clearInterval(timer);
  timer=setInterval(()=>{if(--job.left<=0)finish('No input. Nothing changed.');else explain()},1000);
  explain();cancelButton.focus();
 }
 function explain(){
  text.textContent=(job.problem?job.problem+'. ':'')+(device==='pad'?'Press the controller button to use.':'Press the key to use.')+' Cancels in '+job.left+' s.';
 }
 function retry(problem){job.problem=problem;job.left=WAIT;explain()}
 function finish(message){
  if(!job)return;
  const {action,index}=job;job=null;mouseDown=null;clearInterval(timer);timer=0;
  show(false);draw();say(message);
  if(!page.hidden)focusChip(action,index);
 }
 function offer(source){
  const {action,index}=job,why=B.refuse(device,action,source);
  if(why){retry(why);return}
  const clash=B.conflict(device,prefs(),action,index,source);
  if(!clash){commit(source);return}
  clearInterval(timer);timer=0;job.phase='conflict';job.source=source;
  const theirs=label(clash.other),old=current()[action][index];
  zone.hidden=drop.hidden=true;swap.hidden=!clash.swap;replace.hidden=!clash.replace;
  text.textContent=sourceName(source)+' is already used for '+theirs+'.'+(clash.swap||clash.replace?'':' It is the only Pause binding, so give Pause another one first.');
  if(clash.swap)swap.textContent='Swap: '+theirs+' gets '+sourceName(old);
  if(clash.replace)replace.textContent='Replace: take it from '+theirs;
  (clash.swap?swap:clash.replace?replace:cancelButton).focus();
 }
 function commit(source,how){
  const {action,index}=job;
  if(!B.assign(device,prefs(),action,index,source,how)){finish('That could not be saved. Nothing changed.');return}
  changed();
  finish(label(action)+' now uses '+sourceName(source)+'.'+(/^F\d/.test(source)?' Some keyboards and browsers use function keys themselves.':'')+
   (B.stored?'':' This browser would not store it, so it lasts until you close the page.'));
 }
 function cancel(){if(job)finish('Nothing changed.')}
 swap.onclick=()=>commit(job.source,'swap');
 replace.onclick=()=>commit(job.source,'replace');
 cancelButton.onclick=cancel;
 drop.onclick=()=>{
  B.remove(device,prefs(),job.action,job.index);changed();finish('Removed from '+label(job.action)+'.');
 };
 resetButton.onclick=()=>{
  if(!confirmReset){confirmReset=true;draw();say(device==='pad'?'This removes your custom controller layout.':'This resets every keyboard and mouse binding.');return}
  confirmReset=false;B.reset(device);changed();draw();say('Defaults restored.');
 };
 for(const [k,b] of Object.entries(tabs))b.onclick=()=>{device=k;confirmReset=false;draw();say('')};

 // Registered on window capture so nothing else sees a press that is being recorded.
 addEventListener('keydown',e=>{
  if(job?.phase!=='listen'){
   if(!swallow.has(e.code))return;
   if(e.repeat){e.preventDefault();e.stopImmediatePropagation()}else swallow.delete(e.code);
   return;
  }
  e.preventDefault();e.stopImmediatePropagation();
  if(e.repeat)return;
  // macOS never reports the release of a key pressed with Command.
  if(!e.metaKey)swallow.add(e.code);
  if(e.code==='Escape'&&(job.action!=='pause'||device==='pad')){cancel();return}
  if(device==='pad')return;
  if(e.metaKey||e.altKey){retry('Command and Option shortcuts can’t be used');return}
  offer(e.code);
 },true);
 addEventListener('keyup',e=>{if(swallow.delete(e.code)){e.preventDefault();e.stopImmediatePropagation()}},true);
 addEventListener('blur',()=>{swallow.clear();cancel()});
 // A mouse button is only recorded inside the marked area, so Cancel stays clickable.
 zone.addEventListener('pointerdown',e=>{touched=e.pointerType!=='mouse'});
 zone.addEventListener('mousedown',e=>{e.preventDefault();mouseDown=touched?null:e.button});
 zone.addEventListener('mouseup',e=>{
  e.preventDefault();const b=mouseDown;mouseDown=null;
  if(job?.phase==='listen'&&b===e.button)offer('Mouse'+b);
 });
 for(const type of ['contextmenu','auxclick'])page.addEventListener(type,e=>e.preventDefault());

 return {
  get busy(){return !!job},
  get listening(){return job?.phase==='listen'},
  open(which){device=which;confirmReset=false;show(false);draw();say('')},
  cancel,
  // Fresh controller presses only, while listening.
  padPress(edges){
   if(job?.phase!=='listen'||!edges.length)return;
   if(device==='pad')offer(edges[0]);else if(edges.includes(1)||edges.includes(9))cancel();
  }
 };
};
