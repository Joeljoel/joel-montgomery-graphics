const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const page=fs.readFileSync('joelbot/index.html','utf8');
assert.match(page, /id="health" role="img"/);
assert.match(page, /#health\{[^}]*--ring:radial-gradient\(circle closest-side,transparent [\d.]+%,black [\d.]+%\)[^}]*mask-image:var\(--ring\)/);
const nodes=new Map();
function querySelector(id){
  if(!nodes.has(id))nodes.set(id,{style:{},setAttribute(k,v){this[k]=v}});
  return nodes.get(id);
}
const sandbox={assert,console,document:{querySelector,querySelectorAll:()=>[],addEventListener(){}},
  URLSearchParams,location:{search:'?map=playground'},devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){}};
vm.runInNewContext(fs.readFileSync('joelbot/game.js','utf8')+`
function checkMeter(n){
  const fill=healthMeter.style.background;
  assert.equal(healthMeter['aria-label'],n+' of 3 health');
  assert.equal(retry.hidden,n>0);
  assert.equal(fill.split('transparent').length-1,3);
  assert.equal(fill.split('#fc4561').length-1,n);
  assert.equal(fill.split('#8199ae').length-1,3-n);
}
checkMeter(3);
for(let n=2;n>=0;n--){
  protection=0;
  damage(player.x+1,player.z);
  checkMeter(n);
  damage(player.x+1,player.z);
  checkMeter(n);
}
press('Space');
checkMeter(3);
`,sandbox);
console.log('Health ring, hit protection, empty state and retry passed');
