// Short, locally synthesised cues. Create the graph on the first user gesture.
(() => {
  const button=document.querySelector('#sound');
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context){button.hidden=true;return}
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
  window.joelAudio={play,step,grind};
})();
