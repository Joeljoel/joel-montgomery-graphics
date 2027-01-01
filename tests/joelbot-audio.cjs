const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const nodes=[],events={},param=()=>({setTargetAtTime(value){this.value=value},setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}});
function node(){let n={gain:param(),frequency:param(),playbackRate:param(),Q:{},connect(){},start(){this.live=true},stop(){this.live=false}};nodes.push(n);return n}
class Context{
 sampleRate=24000;
 suspend(){this.state='suspended';return Promise.resolve()}
 resume(){this.state='running';return Promise.resolve()}
 state='running';currentTime=0;createBuffer(channels,n){const data=new Float32Array(n);return {getChannelData:()=>data}}createGain=node;createOscillator=node;createBiquadFilter=node;createBufferSource=node}
const window={AudioContext:Context},document={querySelector:()=>({blur(){},setAttribute(){}}),addEventListener:(e,f)=>events[e]=f};
vm.runInNewContext(fs.readFileSync('joelbot/audio.js','utf8'),{window,document,setInterval:()=>1});
events.pointerdown();const a=window.joelAudio;const beforeStep=nodes.length;a.step(1,6);assert.equal(nodes.slice(beforeStep).filter(n=>n.live===false).length,3);
a.play('overload');
assert.equal(nodes.filter(n=>n.type==='sawtooth'&&n.live===false).length,5);
a.grind(3);const count=nodes.length,r=nodes.find(n=>n.live&&n.type==='triangle'),lo=r.frequency.value;
a.grind(13);assert.equal(nodes.length,count);assert(r.frequency.value>lo);a.grind(0);assert(!nodes.some(n=>n.live));console.log('Footstep voices, continuous pitch ramp and stop pass');

let clock,sequence;
const music={blur(){},setAttribute(){}};
document.querySelector=s=>s==='#music'?music:{};
window.AudioContext=class extends Context{constructor(){super();clock=this}};
const instrumented=fs.readFileSync('joelbot/audio.js','utf8')
 .replace('window.joelAudio={','window.readScore=()=>({drive,danger,bpm});window.joelAudio={');
vm.runInNewContext(instrumented,{window,document,
 setInterval:fn=>{sequence=fn;return 1},clearInterval(){}});
assert.equal(clock,undefined);
events.pointerdown();assert(sequence);
function phrase(speed,enemy,west=false){
 const start=nodes.length;
 for(let i=0;i<240;i++){
  clock.currentTime+=1/30;window.joelAudio.score(speed,enemy,1/30,west);sequence();
 }
 return nodes.length-start;
}
const calm=phrase(0,false),race=phrase(13,false),combat=phrase(13,true);
assert(race>calm&&combat>race);
const peak=window.readScore();
for(let i=0;i<45;i++){clock.currentTime+=1/30;window.joelAudio.score(0,false,1/30);sequence()}
assert.equal(window.readScore().drive,peak.drive);
assert.equal(window.readScore().danger,peak.danger);
phrase(0,false);
assert(window.readScore().drive<.1&&window.readScore().bpm<120);
const western=phrase(0,false,true);assert(western>0&&western!==calm);
music.onclick();assert.equal(phrase(0,false),0);
console.log('Adaptive arrangement passed',{calm,race,combat});

const beforeFanfares=nodes.length;
window.joelAudio.play('welcome');
const poolVoices=nodes.length-beforeFanfares;
window.joelAudio.play('frontier');
assert(poolVoices>10&&nodes.length-beforeFanfares>poolVoices*2);
console.log('Two land fanfares scheduled');

music.onclick();
const scoreOutput=window.joelAudio;
scoreOutput.score(6,false,1/30,true);
phrase(6,false,true);
const string=nodes.find(n=>n.buffer&&n.buffer.getChannelData(0).length===23280);
assert(string&&string.buffer.getChannelData(0).some(v=>Math.abs(v)>.1));
scoreOutput.pause(true);
assert.equal(clock.state,'suspended');
const beforePause=nodes.length;
sequence();scoreOutput.play('jump');
assert.equal(nodes.length,beforePause);
scoreOutput.pause(false);assert.equal(clock.state,'running');
assert(phrase(6,false,true)>0);
console.log('String synthesis, audio pause and resume passed');

// Inspect transport state only in this test. Advance time on a mock graph
// independently of the renderer. A committed change must land on a beat.
const debug=instrumented.replace('({drive,danger,bpm})','({drive,danger,bpm,request,part,beat,partStart,phase,launchEnd,scoreGain:scoreBus.gain.value,master:bus.gain.value})');
window.AudioContext=class extends Context{constructor(){super();clock=this}};
const master={blur(){},setAttribute(){}};
document.querySelector=s=>s==='#music'?music:master;
vm.runInNewContext(debug,{window,document,setInterval:fn=>{sequence=fn;return 1},clearInterval(){}});
events.pointerdown();
const graph=window.joelAudio,read=window.readScore;
function run(n,scene='park',threat=false,phase=0,west=false){
 for(let i=0;i<n;i++){
   const old=read();clock.currentTime+=.05;graph.score(5,threat,.05,west,scene,phase);sequence();
   const s=read();if(s.part!==old.part)assert.equal(s.partStart%4,0);
 }
 return read();
}
assert.equal(run(3,'park',true).request,'park');
assert.equal(run(15,'park',true).part,'combat');
assert.equal(run(23).part,'combat');
assert.equal(run(21).part,'park');
assert.equal(run(5,'palm').request,'park');
assert.equal(run(20,'palm').part,'palm');
assert.equal(run(12,'ride',true).part,'ride');
assert.equal(run(12,'splash',true).part,'splash');
assert.equal(run(24,'works').part,'works');
for(const cue of ['canopy','chase']){
 const a=run(14,cue,true);
 assert.equal(a.part,cue);
 const b=run(14,cue,true,2);
 assert.equal(b.phase,2);assert.equal(a.partStart,b.partStart);
 assert.equal(run(13,'quiet').part,'park');
}
run(12,'ride');graph.launch();
const end=read().launchEnd,countCue=nodes.length;
assert(end>clock.currentTime+1);graph.launch();run(8,'park',true);
assert.equal(nodes.length,countCue);
assert.equal(read().launchEnd,end);
run(24,'park',false,0,true);assert.equal(read().part,'west');assert(nodes.length>countCue);
run(16);assert.equal(read().part,'park');
music.onclick();const off=nodes.length;
assert.equal(read().scoreGain,0);assert.equal(read().master,.45);
graph.launch();run(25,'chase');assert.equal(nodes.length,off);
graph.play('coin');assert(nodes.length>off);
music.onclick();assert.equal(read().scoreGain,1);
master.onclick();assert.equal(read().master,0);
master.onclick();assert.equal(read().master,.45);
graph.resetScore();assert.equal(read().launchEnd,0);assert.equal(read().request,'park');
const absent={window:{},document:{querySelector:()=>({})}};
vm.runInNewContext(debug,absent);assert(!absent.window.joelAudio);
console.log('Beat lock, threat and area holds, boss phases, launch priority, mixer and fallback passed');
