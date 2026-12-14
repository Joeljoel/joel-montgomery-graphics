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
vm.runInNewContext(['progress','slide-park','arrival','lands','greybox','game'].map(f=>fs.readFileSync('joelbot/'+f+'.js','utf8')).join('\n')+`
function change(value){
  pauseGame();selector.value=value;selector.onchange({target:selector});
  assert.equal(selector.value,value);assert(!paused)
}
function erase(){
  pauseGame();const b=document.querySelector('#reset');
  b.onclick({currentTarget:b});assert(paused);b.onclick({currentTarget:b});assert(!paused)
}
function ticks(n){while(n-->0)step(1/120)}
const primary='joelbot.splash.v1',alternate='joelbot.greybox-v2.splash.v1';
assert(demo===lands&&selector.value==='park');lands.parkSave.mark('hill4');
const count=platforms.length;
change('greybox');const main=saves.get(primary);assert(main);
assert(demo===greybox&&player.z===74&&!lands.active);
press('KeyW');ticks(480);keys.clear();ticks(45);assert.equal(JSON.parse(saves.get(alternate)).stop,'hub');
change('');ticks(2);assert(!demo.active&&player.x===0&&platforms.length===count);
change('park');assert.equal(lands.parkSave.label,'Basin Plaza');change('greybox');assert.equal(player.z,20);
erase();assert.equal(player.z,74);assert.equal(saves.get(primary),main);
press('KeyW');ticks(480);keys.clear();ticks(45);
pauseGame();document.querySelector('#recover').onclick();assert.equal(player.z,20);
change('park');erase();assert.notEqual(saves.get(primary),main);
const loaded=createGreybox();loaded.parkSave.load();assert.equal(loaded.parkSave.label,'Greybox plaza');
change('greybox');assert.equal(player.z,20);assert.equal(platforms.length,count+greybox.platforms.length);
console.log('Selector, checkpoint, isolated saves, reset and reload passed');
`,sandbox);
