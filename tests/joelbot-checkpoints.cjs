const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const canvas={clientWidth:1000,clientHeight:700,getContext:()=>({setTransform(){},createLinearGradient:()=>({addColorStop(){}})})};
const saves=new Map();
const localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const sandbox={saves,localStorage,assert,console,document:{createElement:()=>canvas,querySelector:s=>s==='canvas'?canvas:{style:{},setAttribute(){}},querySelectorAll:()=>[],addEventListener(){}},URLSearchParams,location:{search:'?map=park'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},onkeydown:null,onkeyup:null,onblur:null};
const controls=new Map(),fallback=sandbox.document.querySelector;
sandbox.document.querySelector=q=>{
  if(!controls.has(q))controls.set(q,Object.assign(fallback(q),{blur(){},showModal(){},close(){}}));
  return controls.get(q)
};
const menu=fs.readFileSync('joelbot/index.html','utf8').split('<select id="practice">')[1].split('</select>')[0];
sandbox.locations=Array.from(menu.matchAll(/<option value="([^"]*)"/g),m=>m[1]);
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
function change(value){
  pauseGame();selector.value=value;selector.onchange({target:selector});
  assert.equal(selector.value,value);assert(!paused)
}
function ticks(n){while(n-->0)step(1/120)}
const g=greybox,p=player,key='joelbot.greybox-v2.splash.v1';
change('greybox');g.parkSave.mark('hub');
const normal=saves.get(key);
const starts=['entrance','plaza','staff','rafts','lift','pond','gondola','pump','slide','works','climb','gallery','guard','control','powered','canopy','floats','bank'];
assert.equal(JSON.stringify(locations),JSON.stringify(['greybox',...starts.map(id=>'skip:'+id),'','park']));
for(const id of starts){
 change('skip:'+id);
 const height=p.y;ticks(120);
 assert.equal(g.parkSave.testing,id);assert.equal(health,3);assert.equal(saves.get(key),normal);
 assert(!airborne&&p.y===height&&!g.washing&&!g.zapping&&!g.sliding,id);
 if(id==='staff')assert(!g.staff.open&&!g.service.connected);
 if(id==='rafts')assert(g.staff.open&&!g.connected);
 if(id==='pond')assert(g.connected&&!g.cell.installed);
 if(id==='gondola')assert(g.cell.installed);
 if(id==='slide')assert(g.palm.gate.broken);
 if(id==='works')assert(g.turbineOn&&g.works.snapshot().mask===21);
 if(id==='guard')assert(g.works.tripped&&!g.works.guard.dead&&!g.works.control.broken);
 if(id==='control')assert(g.works.guard.dead&&g.works.control.broken&&!g.works.online);
 if(id==='powered')assert(g.works.online&&g.level===3.75);
 if(id==='floats')assert(g.level===7.9);
}
change('skip:control');press('KeyD');ticks(25);pauseGame();
const b=document.querySelector('#reset');b.onclick({currentTarget:b});
assert.equal(p.x,g.origin+62+g.works.site.dx);assert.equal(p.z,g.works.site.dz);assert.equal(saves.get(key),normal);
change('greybox');assert(!g.parkSave.testing&&p.z===20&&g.pumps===0);
change('skip:works');change('park');change('');change('greybox');
assert(!g.parkSave.testing&&p.z===20&&g.pumps===0&&saves.get(key)===normal);
console.log('All skips, restart, save isolation and map switches passed');
`,sandbox);
