// The one table of physical controls. game.js translates a physical press into its own
// long-standing action tokens here, and every prompt and diagram reads names from here.
// Keyboard and mouse sources are KeyboardEvent.code values or 'Mouse0'..'Mouse4'.
// Controller sources are standard gamepad button numbers.
(function(){
 'use strict';
 const STORE='joelbot.bindings.v2',LEGACY='joelbot.bindings.v1',VERSION=2,MAX=3;
 // token: what the game's press()/release() have always been given for this action.
 const ACTIONS={
  pause:{label:'Pause',token:'Pause',keys:['Escape'],pad:true},
  jump:{label:'Jump',token:'Space',keys:['Space'],pad:true},
  spin:{label:'Spin / hover',token:'KeyF',keys:['Mouse0','KeyF'],pad:true},
  pulse:{label:'Pulse charge',token:'Pulse',keys:['Mouse2'],pad:true},
  wheel:{label:'Ability wheel',token:'AbilityWheel',keys:['KeyQ'],pad:true},
  dive:{label:'Crouch / slide / dive',token:'ControlLeft',keys:['ControlLeft','ControlRight'],pad:true},
  dash:{label:'Sprint / dash',token:'ShiftLeft',keys:['ShiftLeft','ShiftRight'],pad:true},
  use:{label:'Interact',token:'KeyE',keys:['KeyE'],pad:true},
  center:{label:'Centre camera',pad:true},
  forward:{label:'Move forward',token:'KeyW',keys:['KeyW','ArrowUp']},
  left:{label:'Move left',token:'KeyA',keys:['KeyA','ArrowLeft']},
  back:{label:'Move back',token:'KeyS',keys:['KeyS','ArrowDown']},
  right:{label:'Move right',token:'KeyD',keys:['KeyD','ArrowRight']},
  restart:{label:'Restart area',token:'KeyP',keys:['KeyP']}
 };
 const keyActions=Object.keys(ACTIONS).filter(a=>ACTIONS[a].keys),padActions=Object.keys(ACTIONS).filter(a=>ACTIONS[a].pad);
 const actionsFor=device=>device==='pad'?padActions:keyActions;
 const copy=table=>Object.fromEntries(Object.entries(table).map(([k,v])=>[k,v.slice()]));
 const defaultKeys=()=>copy(Object.fromEntries(keyActions.map(a=>[a,ACTIONS[a].keys])));
 // The two built-in controller layouts, including the optional square dash.
 const layout=p=>({pause:[9],jump:p.shoulder?[5,0]:[0],spin:p.shoulder?[7]:[2,7],pulse:[6],wheel:[12],dive:[1],
  dash:p.shoulder&&p.square?[4,10,2]:[4,10],use:[3],center:[11]});

 const CODE=/^(?:Key[A-Z]|Digit\d|Numpad\w+|Arrow(?:Up|Down|Left|Right)|Space|Enter|Backspace|Delete|Insert|Home|End|PageUp|PageDown|Backquote|Minus|Equal|BracketLeft|BracketRight|Backslash|IntlBackslash|Semicolon|Quote|Comma|Period|Slash|ControlLeft|ControlRight|ShiftLeft|ShiftRight|F(?:[1-9]|1\d|20)|Mouse[0-4]|Escape)$/;
 const TAKEN={KeyM:'M turns sound on and off',F5:'F5 belongs to the browser',F11:'F11 belongs to the browser',F12:'F12 belongs to the browser'};
 const MENU=new Set(['Enter','NumpadEnter','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Mouse0']);
 // Returns why a source can't be used for an action, or '' when it can.
 function refuse(device,action,source){
  if(!actionsFor(device).includes(action))return 'That action has no binding here';
  if(device==='pad')return Number.isInteger(source)&&(source>=0&&source<16||source===17)?'':'The controller keeps that button for itself';
  if(typeof source!=='string'||!CODE.test(source))return 'The system or browser keeps that key';
  if(TAKEN[source])return TAKEN[source];
  if(source==='Escape'&&action!=='pause')return 'Esc can only be used for Pause';
  if(action==='pause'&&MENU.has(source))return keyName(source)+' is needed inside menus';
  return '';
 }
 function valid(device,table){
  if(!table||typeof table!=='object'||Array.isArray(table))return false;
  const seen=new Set(),names=actionsFor(device);
  if(Object.keys(table).length!==names.length)return false;
  for(const a of names){
   const list=table[a];
   if(!Array.isArray(list)||list.length>MAX||a==='pause'&&!list.length)return false;
   for(const s of list){if(refuse(device,a,s)||seen.has(s))return false;seen.add(s)}
  }
  return true;
 }

 let keyboard=defaultKeys(),customPad=null,padActive=false,revision=0,lookup=new Map(),persist=true,stored=true;
 function rebuild(){
  revision++;lookup=new Map();
  for(const a of keyActions)for(const s of keyboard[a])lookup.set(s,a);
 }
 // v1 had a keyboard-only turn action. Retire all its sources, then
 // offer the new defaults only where a surviving action doesn't own them.
 function migrate(table,source){
  if(!table||typeof table!=='object'||Array.isArray(table))return null;
  const next={...table};
  delete next.turn;
  next.wheel=Object.values(next).some(list=>Array.isArray(list)&&list.includes(source))?[]:[source];
  return next;
 }
 let pendingMigration=false;
 // Each half is checked alone, so damage to one never discards the other.
 function load(text){
  keyboard=defaultKeys();customPad=null;padActive=false;pendingMigration=false;
  try{
   const data=JSON.parse(text);
   if(data?.v===1){
    data.keyboard=migrate(data.keyboard,'KeyQ');
    data.pad=migrate(data.pad,12);
    pendingMigration=true;
   }
   if(pendingMigration||data?.v===VERSION){
    if(valid('keyboard',data.keyboard))keyboard=copy(data.keyboard);
    if(valid('pad',data.pad)){customPad=copy(data.pad);padActive=data.padActive===true}
   }
  }catch{}
  rebuild();
 }
 function save(){
  rebuild();
  if(!persist)return;
  try{localStorage.setItem(STORE,JSON.stringify({v:VERSION,keyboard,pad:customPad,padActive}));stored=true;pendingMigration=false}catch{stored=false}
 }
 const pad=prefs=>padActive&&customPad?customPad:layout(prefs);
 const table=(device,prefs)=>device==='pad'?pad(prefs):keyboard;
 const owner=(device,prefs,source)=>{const t=table(device,prefs);return Object.keys(t).find(a=>t[a].includes(source))||null};
 // Editing a controller starts from whichever layout is live and becomes the Custom layout.
 function editable(device,prefs){
  if(device!=='pad')return keyboard;
  if(!padActive||!customPad){customPad=copy(layout(prefs));padActive=true}
  return customPad;
 }
 // How a taken source could be resolved. index is the slot being replaced, or the list length to add.
 function conflict(device,prefs,action,index,source){
  const t=table(device,prefs),other=owner(device,prefs,source);
  if(!other||other===action)return null;
  const old=t[action][index];
  return {other,swap:old!==undefined&&!refuse(device,other,old),replace:!(other==='pause'&&t.pause.length<2)};
 }
 function assign(device,prefs,action,index,source,how='replace'){
  if(refuse(device,action,source)||index>=MAX)return false;
  const clash=conflict(device,prefs,action,index,source);
  if(clash&&!clash[how])return false;
  const list=table(device,prefs)[action],twin=list.indexOf(source);
  if(twin>=0&&(twin===index||index>=list.length))return true; // Already on this action.
  const t=editable(device,prefs),mine=t[action],old=mine[index];
  if(clash){
   const theirs=t[clash.other],i=theirs.indexOf(source);
   if(how==='swap')theirs[i]=old;else theirs.splice(i,1);
  }else if(twin>=0)mine[twin]=old; // Trade places rather than list it twice.
  mine[Math.min(index,mine.length)]=source;
  save();return true;
 }
 function remove(device,prefs,action,index){
  if(action==='pause'&&table(device,prefs).pause.length<2)return false;
  editable(device,prefs)[action].splice(index,1);save();return true;
 }
 function reset(device){
  if(device==='pad'){customPad=null;padActive=false}else keyboard=defaultKeys();
  save();
 }
 function usePad(on){padActive=!!(on&&customPad);save()}

 const NAMES={Space:'Space',Escape:'Esc',PageUp:'Page Up',PageDown:'Page Down',
  Backquote:'Backtick',Minus:'Minus',Equal:'=',BracketLeft:'[',BracketRight:']',Backslash:'\\',IntlBackslash:'§',Semicolon:';',Quote:'Quote',Comma:'Comma',Period:'Period',Slash:'/',
  ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',NumpadEnter:'Num Enter',NumpadAdd:'Num +',NumpadSubtract:'Num -',NumpadMultiply:'Num *',NumpadDivide:'Num /',NumpadDecimal:'Num .',NumpadEqual:'Num =',
  Mouse0:'Left mouse',Mouse1:'Middle mouse',Mouse2:'Right mouse',Mouse3:'Mouse back',Mouse4:'Mouse forward'};
 function keyName(source,exact=false){
  const s=String(source),side=/^(Control|Shift)(Left|Right)$/.exec(s);
  if(side){
   // Plain "Ctrl" only while either Ctrl key does the same thing.
   const twin=side[1]+(side[2]==='Left'?'Right':'Left'),mine=lookup.get(s);
   return (!exact&&mine&&mine===lookup.get(twin)?'':side[2]+' ')+(side[1]==='Control'?'Ctrl':'Shift');
  }
  return NAMES[s]||s.replace(/^(?:Key|Digit)/,'').replace(/^Numpad/,'Num ');
 }
 const keyNames=action=>[...new Set((keyboard[action]||[]).map(keyName))];
 const isDefaultKeys=()=>keyActions.every(a=>keyboard[a].join()===ACTIONS[a].keys.join());

 globalThis.JoelBindings={ACTIONS,MAX,STORE,actionsFor,layout,refuse,conflict,assign,remove,reset,load,pad,usePad,keyName,keyNames,isDefaultKeys,
  get revision(){return revision},get keyboard(){return keyboard},get padCustom(){return padActive&&!!customPad},get hasCustomPad(){return !!customPad},
  get stored(){return stored},
  // game.js declares whether this launch may write, after script load.
  set persist(v){persist=v;if(persist&&pendingMigration)save()},
  list:table,
  actionOf:source=>lookup.get(source)||null,
  token:source=>ACTIONS[lookup.get(source)]?.token||null,
  is:(action,source)=>lookup.get(source)===action};
 let text=null;try{text=localStorage.getItem(STORE)??localStorage.getItem(LEGACY)}catch{}
 load(text);
})();
