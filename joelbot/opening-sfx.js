// Edited Foley for the opening. Uses the existing SFX mixer and no dialogue or score.
// start is a storyboard age; offsets are relative to the source shot, not play time.
// Hall cues are gated independently so a stalled/in-flight frame cannot play a pull or
// near-lens contact ahead of the corresponding authored visual event.
const shots={
  1:[0,3.30,[2.26]],2:[6.6,8.46],3:[8.46,10.98],4:[10.98,12.68],
  5:[12.68,14.8],6:[14.8,18.86,[16.775,17.015,17.205,18.12]],7:[18.86,21.6,[19.316,19.626,19.886,20.025,21.32]],
  8:[21.6,23.25],9:[23.25,26.52,[23.98,25.55]],10:[27.34,30.98,[28.54,29.90]],
  // The happy park shots, on the picture clock. Marks are their cuts, then the bucket's landing.
  13:[3.30,10.052,[4.642,5.908,7.174,8.440,9.284]],
  // Joelbot looks round the plaza.
  14:[10.052,11.740]
};
export function createOpeningSfx(ctx,bus) {
  const files=new Map(),loading=new Map();
  let queue,here=null,active=null,observed=false,waitFirstBed=false;
  function acquire(shot){
    if(files.has(shot))return Promise.resolve();
    if(loading.has(shot))return loading.get(shot);
    const leaf=shot===13?'opening-sfx/opening-park.wav':shot===14?'opening-sfx/opening-wonder.wav':'opening-sfx/opening-shot-'+String(shot).padStart(2,'0')+(shot===9?'-v6':shot===4?'-v5':[1,3,5,6,7].includes(shot)?'-v4':'')+'.wav';
    const run=fetch(new URL(leaf,import.meta.url))
      .then(r=>{if(!r.ok)throw new Error('Opening Foley '+r.status);return r.arrayBuffer()})
      .then(bytes=>ctx.decodeAudioData(bytes))
      .then(buffer=>{files.set(shot,buffer)})
      .catch(()=>{}) // Failure for a shot means silence, never a delayed replay.
      .finally(()=>loading.delete(shot));
    loading.set(shot,run);
    return run;
  }
  function prepare(){
    if(!queue){
      let i=0;
      const keys=Object.keys(shots).map(Number);
      async function next(){while(i<keys.length)await acquire(keys[i++])}
      queue=Promise.all([next(),next()]);
    }
    return queue;
  }
  function cut(){
    if(!active)return;
    const {node,gain}=active;active=null;
    try{node.stop()}catch{}
    node.disconnect();gain.disconnect();
  }
  function stop(){
    cut();here=null;observed=false;waitFirstBed=false;
  }
  function step(age,id,previousAge){
    if(!Number.isFinite(age)||ctx.state!=='running'){stop();return}
    // Caller also stops on explicit Skip, preview, loading or a non-cinematic reset.
    // This guard handles externally jumped clocks without emitting any dropped beat.
    if(Number.isFinite(previousAge)&&(
      age<previousAge-.001||age-previousAge>.20&&
      !((id===2&&previousAge<=3.301)||(id===10&&previousAge<=26.521))
    )){cut();here=null;observed=true;return}
    const shot=shots[id];
    if(!shot||age<shot[0]-.001||age>=shot[1]+.001){cut();here=null;observed=true;return}
    const [start,end,marks=[],sourceStart=start]=shot;
    let segment=0;
    while(segment<marks.length&&age>=marks[segment])segment++;
    const first=segment===0?start:marks[segment-1],last=marks[segment]??end;
    const key=id+':'+segment;
    if(here===key&&(!waitFirstBed||!files.has(id)))return;
    cut();here=key;waitFirstBed=false;
    // A cold decode within this segment has no side effects. Enter a later segment
    // only when its real clock arrives; never restart a missed one at age zero.
    const buffer=files.get(id);
    const crossed=observed&&previousAge!=null&&previousAge<=first&&age-first<.15;
    observed=true;
    if(!buffer){
      // At the cold open the water-only bed can join at current time (no attack
      // to replay). The later rider splash has its own committed segment.
      waitFirstBed=id===1&&segment===0;return;
    }
    if(age>=last)return;
    const skip=Math.max(0,(crossed?first:age)-sourceStart);
    const length=Math.min(last-sourceStart,buffer.duration)-skip;
    if(length<.009)return;
    const node=ctx.createBufferSource(),gain=ctx.createGain(),now=ctx.currentTime;
    const fade=Math.min(.005,length*.2);
    gain.gain.setValueAtTime(0,now);
    gain.gain.linearRampToValueAtTime(1,now+fade);
    gain.gain.setValueAtTime(1,now+length-fade);
    gain.gain.linearRampToValueAtTime(0,now+length);
    node.buffer=buffer;node.connect(gain);gain.connect(bus);
    active={node,gain};
    node.onended=()=>{
      if(active?.node===node){active=null;node.disconnect();gain.disconnect()}
    };
    node.start(now,skip,length);
  }
  return {prepare,step,stop};
}
