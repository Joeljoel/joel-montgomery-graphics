// Short, locally synthesised cues. Create the graph on the first user gesture.
(() => {
  const button=document.querySelector('#sound');
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context){button.hidden=document.querySelector('#music').hidden=true;return}
  let ctx,bus,noise,muted=false,lastCoin=-10,note=0;
  const last=new Map();
  function unlock(){
    if(muted)return;
    if(!ctx){
      ctx=new Context();
      bus=ctx.createGain();bus.gain.value=.45;bus.connect(ctx.destination);
      noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.5),ctx.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }
  function toggle(){
    muted=!muted;
    if(muted)grind(0);
    button.textContent=muted?'Sound off':'Sound on';
    button.setAttribute('aria-pressed',String(!muted));
    unlock();
    if(bus)bus.gain.setTargetAtTime(muted?0:.45,ctx.currentTime,.008);
    button.blur();
  }
  button.onclick=toggle;
  document.addEventListener('pointerdown',unlock,{capture:true});
  document.addEventListener('keydown',e=>{
    if(e.code==='KeyM'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey)toggle();
    else unlock();
  },true);

  // A swept sine gives pitch, filtered noise gives friction and air.
  function voice(from,to,length,level,delay=0,type='sine'){
    const start=ctx.currentTime+delay,end=start+length;
    const amp=ctx.createGain();
    const hiss=type==='noise';
    const src=hiss?ctx.createBufferSource():ctx.createOscillator();
    const filter=hiss?ctx.createBiquadFilter():src;
    if(hiss){
      src.buffer=noise;filter.type='bandpass';filter.Q.value=.85;src.connect(filter);
    }else src.type=type;
    filter.frequency.setValueAtTime(from,start);
    filter.frequency.exponentialRampToValueAtTime(to,end);
    amp.gain.setValueAtTime(0,start);
    amp.gain.linearRampToValueAtTime(level,start+Math.min(.012,length*.12));
    amp.gain.exponentialRampToValueAtTime(.0001,end);
    filter.connect(amp);amp.connect(bus);
    src.start(start);src.stop(end+.005);
  }
  function air(from,to,length,level,delay){voice(from,to,length,level,delay,'noise')}
  function play(name){
    if(!ctx||muted||ctx.state==='closed')return;
    const t=ctx.currentTime;
    if(t-(last.get(name)??-10)<.035)return;
    last.set(name,t);
    switch(name){
      case 'coin':{
        note=t-lastCoin<.76?(note+1)%5:0;lastCoin=t;
        const f=[988,1109,1319,1480,1661][note];
        voice(f,f,.13,.21);voice(f*1.5,f*1.5,.28,.17,.046);
        voice(f*3,f*3,.095,.042);break;
      }
      case 'heart':[523,659,784,1047].forEach((f,i)=>voice(f,f,.29,.15,i*.063));break;
      case 'jump':case 'double':case 'kick':case 'rebound':case 'jet':{
        const big=name==='rebound'||name==='jet';
        const f=name==='double'?405:big?170:245;
        voice(f,big?980:f*2.16,big?.27:.155,.14,0,'triangle');
        air(860,2800,.125,.075);break;
      }
      case 'dive':voice(570,125,.235,.135);air(2600,380,.29,.2);break;
      case 'sprint':air(420,3400,.245,.21);voice(95,266,.17,.095);break;
      case 'dash':air(700,5600,.23,.33);voice(430,125,.13,.085);break;
      case 'spin':for(let i=0;i<3;i++)air(2900,540,.135,.25,.044+i*.062);break;
      case 'pop':voice(450,98,.145,.31);voice(710,1260,.12,.11,.043);break;
      case 'hurt':voice(245,62,.34,.24,0,'triangle');voice(155,75,.21,.16,.063);break;
      case 'rail':case 'boost':
        air(4600,1260,.2,.25);voice(960,740,.135,.1);
        if(name==='boost'){voice(145,55,.18,.34);voice(330,1360,.26,.17,.032,'triangle')}
        break;
      case 'slam':voice(183,44,.28,.39);air(1350,135,.22,.42);break;
      case 'land':voice(140,66,.11,.135);air(1600,350,.084,.12);break;
      case 'skim':air(630,2250,.35,.19);break;
      case 'splash':air(580,3200,.38,.36);voice(230,610,.17,.12,.062);break;
    }
  }
  function step(side,speed){
    if(!ctx||muted||ctx.state!=='running')return;
    const force=Math.min(1,speed/8.3),pitch=1+side*.05;
    voice(169*pitch,72*pitch,.079,.074+.055*force);
    air(2400*pitch,740,.058,.07+.065*force);
    voice(720*pitch,430,.036,.029,.008,'triangle');
  }
  let rail;
  function grind(speed){
    if(!ctx)return;
    if(muted||speed<.08){
      if(!rail)return;
      const now=ctx.currentTime;
      rail.gain.gain.setTargetAtTime(0,now,.012);
      rail.src.stop(now+.075);rail.ring.stop(now+.075);
      rail=null;
      return;
    }
    const t=ctx.currentTime,f=Math.min(1,speed/21);
    if(!rail){
      // One continuous friction layer and a pitched metallic resonance.
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
      const ring=ctx.createOscillator(),level=ctx.createGain(),gain=ctx.createGain();
      src.buffer=noise;src.loop=true;
      filter.type='bandpass';filter.Q.value=2;
      ring.type='triangle';level.gain.value=.074;
      gain.gain.value=0;
      src.connect(filter);filter.connect(gain);
      ring.connect(level);level.connect(gain);gain.connect(bus);
      src.start();ring.start();
      rail={src,filter,ring,gain,speed:-1};
    }
    if(Math.abs(rail.speed-speed)<.05)return;
    rail.speed=speed;
    rail.src.playbackRate.setTargetAtTime(.48+1.6*f,t,.035);
    rail.filter.frequency.setTargetAtTime(540+3350*f,t,.038);
    rail.ring.frequency.setTargetAtTime(182+637*f,t,.045);
    rail.gain.gain.setTargetAtTime(.21*Math.sqrt(f),t,.023);
  }
  // Sixteenth-note transport. Layers share one clock, so a chase can start
  // halfway through a phrase without restarting it or pitching the tune up.
  const music=document.querySelector('#music');
  const chords=[[0,4,7,11],[7,11,14,16],[9,12,16,19],[5,9,12,16],
    [2,5,9,12],[4,7,11,14],[5,9,12,14],[7,11,14,17]];
  const hooks=[
    [7,9,,12,,11,9,7], [,4,7,,11,,9,7],
    [12,,9,7,4,,7,9], [5,,9,12,,9,7,],
    [,5,9,12,,14,12,9], [11,7,,4,7,,9,11],
    [12,,14,16,,14,12,9], [7,,11,14,,9,11,]
  ];
  const hz=n=>146.8324*2**(n/12);
  let musicOn=false,nextBeat=0,beat=0,timer,drive=0,danger=0,bpm=112;
  let coast=0,alertHold=0;
  function score(speed,enemy,dt){
    if(!musicOn)return;
    const target=Math.min(1,Math.max(0,(speed-1)/10));
    // Hold the current arrangement through a jump, slam or brief stop.
    dt=Math.min(.1,dt);
    coast=target>=drive?1.65:Math.max(0,coast-dt);
    alertHold=enemy?2:Math.max(0,alertHold-dt);
    const follow=(n,x)=>n+(x-n)*(1-Math.exp(-dt*(x>n?1.18:.48)));
    if(target>=drive||!coast)drive=follow(drive,target);
    if(enemy||!alertHold)danger=follow(danger,enemy?1:0);
  }
  function sequence(){
    if(!musicOn||muted||document.hidden||ctx.state!=='running')return;
    if(nextBeat<ctx.currentTime)nextBeat=ctx.currentTime+.018;
    while(nextBeat<ctx.currentTime+.12){
      const slot=beat%16,bar=Math.floor(beat/16),chord=chords[bar%8];
      const energy=Math.min(1,drive+.7*danger);
      bpm+=(112+30*energy+8*danger-bpm)*.082;
      const tick=15/bpm,delay=nextBeat-ctx.currentTime+(slot%2?.105*tick:0);
      // Rubber kick, claps and shuffled hats. The half-time groove fills in at speed.
      if(slot%8===0||slot%4===0&&energy>.32){
        voice(162,43,.21,.19,delay);voice(1020,68,.049,.063,delay);
      }
      if(slot%8===4){
        air(2600,1350,.146,.108,delay);air(4600,1860,.1,.07,delay+.014);
        voice(215,146,.088,.062,delay);
      }
      if(slot%4===2)air(8400,4700,.07+energy*.055,.056+.041*energy,delay);
      if(slot%2&&energy>.35)air(7300,5800,.052,.051*energy,delay);
      if([0,6,10,13].includes(slot)||energy>.55&&[3,8,15].includes(slot)){
        const root=chord[0],f=hz(root-12+(slot===13?7:slot===6||slot===15?12:0));
        voice(f*1.065,f,2.7*tick,.17,delay,'triangle');
        voice(f*2.01,f*2,.12,.049,delay);
      }
      if(slot===2||slot===10||slot===14&&energy>.35){
        for(const n of chord.slice(1)){
          const f=hz(n+12);
          voice(f*.992,f,tick*2.15,.033,delay,'triangle');
        }
      }
      // A bouncing call and response. The second half answers in a higher register.
      const note=hooks[bar%8][slot>>1];
      if(slot%2===0&&note!=null){
        const f=hz(note+12+(bar>=8&&slot>=8?12:0));
        voice(f*.94,f,tick*2.35,.086,delay,'triangle');
        voice(f*2.016,f*2,tick*1.6,.032,delay);
        voice(f,f,tick*1.8,.022,delay+3*tick);
      }
      if(energy>.32&&[3,7,11,15].includes(slot)){
        const f=hz(chord[(slot>>2)%4]+24);
        voice(f,f,.106,.063*energy,delay);
      }
      if(danger>.08&&[3,6,11,14,15].includes(slot)){
        const f=hz(chord[0]+(slot===15?12:7));
        voice(f*1.45,f,.132,.14*danger,delay,'triangle');
        air(1700,510,.073,.084*danger,delay);
      }
      beat=(beat+1)%256;nextBeat+=tick;
    }
  }
  music.onclick=()=>{
    musicOn=!musicOn;
    if(musicOn&&muted)toggle();
    unlock();clearInterval(timer);
    if(musicOn){nextBeat=0;beat=0;timer=setInterval(sequence,49);sequence()}
    music.textContent=musicOn?'Music on':'Music off';
    music.setAttribute('aria-pressed',String(musicOn));music.blur();
  };
  window.joelAudio={play,step,grind,score};
})();
