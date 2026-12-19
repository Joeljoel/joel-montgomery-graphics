// Short, locally synthesised cues. Create the graph on the first user gesture.
(() => {
  const button=document.querySelector('#sound');
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context){button.hidden=document.querySelector('#music').hidden=true;return}
  let ctx,bus,scoreBus,noise,muted=false,lastCoin=-10,note=0;
  const last=new Map();
  let paused=false;
  function pause(value){
    paused=value;
    if(!ctx)return;
    if(value)ctx.suspend?.().catch(()=>{});
    else if(!muted)ctx.resume?.().catch(()=>{});
  }
  function unlock(){
    if(muted)return;
    if(!ctx){
      try{ctx=new Context()}catch{
        button.hidden=music.hidden=true;return;
      }
      bus=ctx.createGain();bus.gain.value=.45;bus.connect(ctx.destination);
      scoreBus=ctx.createGain();scoreBus.gain.value=musicOn?1:0;scoreBus.connect(bus);
      noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.5),ctx.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    }
    if(musicOn&&timer==null){
      timer=setInterval(sequence,49);
      sequence();
    }
    if(!paused&&ctx.state==='suspended')ctx.resume().catch(()=>{});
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
  function voice(from,to,length,level,delay=0,type='sine',output=bus){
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
    if(output===scoreBus&&!hiss&&length>.22&&!western){
      amp.gain.linearRampToValueAtTime(level*.51,start+length*.33);
    }
    amp.gain.exponentialRampToValueAtTime(.0001,end);
    filter.connect(amp);amp.connect(output);
    src.start(start);src.stop(end+.005);
  }
  function air(from,to,length,level,delay){voice(from,to,length,level,delay,'noise')}
  function play(name){
    if(paused||!ctx||muted||ctx.state==='closed')return;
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
      case 'welcome':case 'frontier':{
        // Shared fanfare rhythm, with a bell answer at the pool and a twang in the west.
        const west=name==='frontier';
        const notes=west?[392,494,587,784,740,988]:[523,659,784,1047,988,1319];
        notes.forEach((f,i)=>{
          const at=[0,.105,.21,.38,.52,.68][i],length=i===5?.86:.33;
          voice(f*(west?1.045:.973),f,length,.18,at,'triangle');
          voice(f*2.005,f*2,length*.84,.063,at+.013);
          if(west)voice(f*.5,f*.496,length*.9,.09,at+.032,'sawtooth');
        });
        for(const f of [notes[0],notes[2]])voice(f*.5,f*.5,.78,.17,.68,'triangle');
        air(1400,6900,.32,.075,.56);break;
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
      case 'overload':
        for(let i=0;i<5;i++){
          air(7600,1050,.11,.26,i*.065);
          voice(1540-i*170,125,.105,.095,i*.065,'sawtooth');
        }
        voice(180,38,.66,.22,.18,'triangle');break;
      case 'hurt':voice(245,62,.34,.24,0,'triangle');voice(155,75,.21,.16,.063);break;
      case 'rail':case 'boost':
        air(4600,1260,.2,.25);voice(960,740,.135,.1);
        if(name==='boost'){voice(145,55,.18,.34);voice(330,1360,.26,.17,.032,'triangle')}
        break;
      case 'iceCrack':
        air(8200,1270,.088,.28);voice(1540,370,.078,.11,0,'triangle');
        voice(2310,1460,.124,.07,.038);break;
      case 'iceTap':voice(1050,946,.15,.13);voice(2110,1940,.072,.085);break;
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
  function tone(from,to,length,level,at,type='sine'){
    voice(from,to,length,level,at,type,scoreBus);
  }
  function noiseHit(from,to,length,level,at){tone(from,to,length,level,at,'noise')}
  const hz=n=>146.8324*2**(n/12);
  let musicOn=true,nextBeat=0,beat=0,timer,drive=0,danger=0,bpm=112;
  let coast=0,alertHold=0;
  let western=false;
  // Plucked strings use a short, bright attack and a darker resonant tail.
  // Cache one waveform per pitch so the chord strokes don't allocate per beat.
  const strings=new Map();
  function pick(n,at,level,length=.53,bend=0){
    const f=hz(n);
    if(!ctx.createBufferSource||!ctx.sampleRate){
      tone(f*(1+bend),f,length,level,at,'triangle');return;
    }
    if(!strings.has(n)){
      const rate=ctx.sampleRate;
      const sample=ctx.createBuffer(1,Math.ceil(rate*.97),rate),data=sample.getChannelData(0);
      // Unequal partial decay and a tiny amount of string stiffness.
      for(let k=1;k<=10&&k*f<rate*.45;k++){
        const amp=.73*Math.sin(k*.87)/k;
        const w=2*Math.PI*k*f*(1+.000056*k*k)/rate;
        const decay=Math.exp(-(3.9+k*k*.39)/rate);
        // Damped sinusoid recurrence keeps a first chord inexpensive on phones.
        const c=2*decay*Math.cos(w),r=decay*decay;
        let prev=0,value=amp*decay*Math.sin(w);
        for(let i=1;i<data.length;i++){
          data[i]+=value;
          const next=c*value-r*prev;prev=value;value=next;
        }
      }
      strings.set(n,sample);
    }
    const src=ctx.createBufferSource(),gain=ctx.createGain(),t=ctx.currentTime+at;
    src.buffer=strings.get(n);
    src.playbackRate.setValueAtTime(1+bend,t);
    src.playbackRate.exponentialRampToValueAtTime(1,t+.068);
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(level,t+.003);
    gain.gain.setValueAtTime(level,t+length*.64);
    gain.gain.exponentialRampToValueAtTime(.0001,t+length);
    src.connect(gain);gain.connect(scoreBus);
    src.start(t);src.stop(t+length+.003);
  }
  const changes=[0,0,5,7,0,9,5,7,2,5,0,9,5,7,0,7];
  // Two eight-bar phrases. Leave space for the strums between lead lines.
  const licks=[
    [7,,9,12,,9,7,4],[,,2,4,7,,,],[9,,12,,14,12,9,],[11,9,7,,,2,4,],
    [7,,,9,12,16,,14],[12,9,,,4,7,9,],[5,,9,12,,9,5,2],[4,2,,7,,,11,],
    [14,,17,,14,12,9,],[12,14,12,,9,,,],[16,,14,12,,7,9,],[12,9,,4,,7,9,],
    [12,,14,17,,16,14,],[11,9,7,,2,4,7,],[4,,2,0,,,,],[,,2,4,7,,11,9]
  ];
  function canyonBar(bar,slot,tick,delay,energy){
    const root=changes[bar],minor=root===9||root===2;
    const t=delay+(slot%4===2?.21*tick:0);
    const full=bar>=4||energy>.35;
    if(slot%4===0){
      const bass=root-12+(slot%8===0?0:root>=5?-5:7);
      pick(bass,t,.33,.44,.016);
      tone(hz(bass),hz(bass),.4,.11,t);
      if(slot%8===0)tone(127,43,.16,.13,t);
    }
    if(slot%4===2||full&&slot===15){
      const up=slot===15;
      const chord=[root,root+(minor?3:4),root+7,root+12];
      if(up)chord.reverse();
      chord.forEach((n,i)=>pick(n,t+i*.011,up?.044:.082,up?.11:.24,.008));
      noiseHit(6400,2600,.062,.047,t);
    }
    if(slot===4||slot===12){
      for(const dt of [0,.012,.027])noiseHit(1900,1070,.073,.073,t+dt);
      if(full){noiseHit(3600,1400,.17,.07,t+.03);tone(202,143,.1,.066,t)}
    }
    if(slot%2===0||energy>.55)noiseHit(7800,4500,.05,.021+energy*.032,t);
    if(slot%2===0){
      const n=licks[bar][slot/2];
      if(n!=null){
        const lead=n+12;
        pick(lead,t,.225,.76,slot===0?-.069:.011);
        pick(lead,t+.124,.048,.43);
        if(bar>=8||energy>.65){
          const f=hz(lead);
          tone(f*.978,f,tick*3,.048,t+.012,'triangle');
          tone(f*2,f*2,.24,.018,t+.016);
        }
      }
    }
    if(danger>.15&&[3,7,11,14,15].includes(slot)){
      tone(178,73,.13,.11*danger,t,'triangle');noiseHit(2100,720,.085,.053*danger,t);
    }
  }
  // D major. A short A–B–D, F#–E call, then room for a reply.
  // Each column is a sixteenth. Leave pickups and empty beats intact.
  const hooks=[
    {0:19,3:21,6:24,10:16,12:14}, {2:16,5:19,8:21,14:19},
    {0:19,3:21,6:24,10:28,12:26}, {2:23,6:19,12:14},
    {0:19,3:21,6:24,10:16,12:14}, {2:17,5:21,8:24,11:21,14:19},
    {0:16,3:19,6:21,10:14}, {0:19,5:14,8:12,14:16}
  ];
  // Different silhouettes for the two fights: grouped wood knocks and
  // descending minor thirds, versus a chromatic, climbing piston figure.
  const canopyCalls=[
    {0:12,3:15,6:19,10:15,12:12},{0:10,3:14,6:17,12:14,14:10},
    {0:8,3:12,6:15,10:19,12:20},{0:19,6:16,10:13,14:16}
  ];
  const chaseCalls=[
    {0:14,2:15,4:14,7:21,11:20},{0:14,2:15,4:14,10:9,12:11},
    {0:14,2:15,4:14,7:23,11:21},{0:20,4:17,8:15,10:14,14:9}
  ];
  let area='park',pendingArea=area,areaAge=0,attackAge=0,fightHold=0;
  let request='park',part='park',phase=0,partStart=0,launchEnd=0;
  function resetScore(){
    drive=danger=coast=alertHold=attackAge=fightHold=areaAge=phase=launchEnd=0;
    area=pendingArea=request=part='park';partStart=beat;
  }
  function score(speed,enemy,dt,west=false,scene='park',stage=0){
    if(paused)return;
    if(western!==west){
      western=west;beat=partStart=0;fightHold=attackAge=0;
      if(ctx)nextBeat=ctx.currentTime+.12;
    }
    dt=Math.min(.1,Math.max(0,dt));
    const target=Math.min(1,Math.max(0,(speed-1)/10));
    coast=target>=drive?1.65:Math.max(0,coast-dt);
    alertHold=enemy?2:Math.max(0,alertHold-dt);
    const follow=(n,x)=>n+(x-n)*(1-Math.exp(-dt*(x>n?1.18:.48)));
    if(target>=drive||!coast)drive=follow(drive,target);
    if(enemy||!alertHold)danger=follow(danger,enemy?1:0);

    if(scene==='park'||scene==='palm'||scene==='works'){
      if(scene!==pendingArea){pendingArea=scene;areaAge=0}
      if((areaAge+=dt)>.32)area=scene;
    }
    // Don't promote a near miss to a fight. Latch a confirmed encounter
    // through dodges, but never carry ordinary aggro into a scripted cue.
    const setPiece=scene==='canopy'||scene==='chase'||scene==='ride'||scene==='splash';
    attackAge=enemy?attackAge+dt:0;
    fightHold=attackAge>.16?1.55:Math.max(0,fightHold-dt);
    if(setPiece||west||scene==='quiet'){fightHold=attackAge=0}
    phase=stage;
    request=west?'west':setPiece?scene:fightHold?'combat':scene==='quiet'?'park':area;
  }

  // A round fundamental with a very short non-harmonic pan strike.
  function mallet(n,t,level,duration,steel=false){
    const f=hz(n);
    tone(f*1.009,f,duration,level,t,steel?'triangle':'sine');
    tone(f*(steel?3.02:2.013),f*(steel?3:2),.092,level*.34,t);
  }
  function backbeat(k,t,strong){
    if(k===0||k===8||strong&&(k===6||k===11)){
      tone(153,42,.235,.215,t);tone(744,82,.035,.066,t);
    }
    if(k===4||k===12){
      noiseHit(2650,1250,.13,.113,t);noiseHit(4600,1960,.115,.089,t+.014);
      tone(204,141,.113,.087,t,'triangle');
    }
    if(k%4===2)noiseHit(8350,5100,k===14?.124:.076,.069,t);
    if(strong&&k%2)noiseHit(7150,5400,.066,k%4===3?.043:.024,t);
  }
  function splashBar(bar,k,t,tick,energy){
    const riding=part==='ride',fight=part==='combat',palm=part==='palm',works=part==='works';
    const chord=chords[bar%8],root=chord[0],busy=riding||fight||energy>.48;
    if(part==='splash'){
      if(k===0)noiseHit(5200,830,.55,.086,t);
      if(k%2===0&&k<=8)mallet([28,24,21,19,12][k/2],t,.122,.52);
      if(k===8)for(const n of [0,7,16])tone(hz(n),hz(n),.98,.073,t,'triangle');
      if(k===10||k===14)mallet(k===10?16:19,t,.066,.46);
      if(k===12)noiseHit(1250,3700,.47,.055,t);
      return;
    }
    backbeat(k,t,fight||riding);
    if(k===0||k===6||k===10||k===13||busy&&(k===3||k===8)||fight&&k===15){
      const f=hz(root-12+(k===13?7:k===6||k===15?12:0));
      tone(f*1.047,f,tick*(k===0?3.3:2.17),.21,t,'triangle');
      tone(f*2.01,f*2,.126,.072,t);
    }
    if(k===2||k===10||busy&&k===14){
      for(let j=1;j<4;j++){
        const f=hz(chord[j]+(riding?12:0));
        tone(f*.996,f,(fight?1.5:2.6)*tick,.044,t+j*.006,'triangle');
      }
    }
    const n=hooks[bar%8][k];
    if(n!=null){
      const lead=n+(riding&&k>=8?12:0);
      mallet(lead,t,fight?.135:.15,(fight?2.5:3.75)*tick,works||fight);
      if(!fight)tone(hz(lead),hz(lead),.255,.027,t+tick*2.96);
      if(riding||palm)tone(hz(lead+12)*.985,hz(lead+12),.226,.043,t+.011);
    }
    if(busy&&k%4===3)mallet(chord[(k>>2)%4]+12,t,.059,.135);
    if(riding&&(k===2||k===8||k===13)){
      const f=hz(chord[k===8?2:1]+12);
      tone(f*.86,f,.18,.088,t,'triangle');
    }
    if(fight&&[3,6,11,14,15].includes(k)){
      tone(185,67,.169,.15,t,'triangle');noiseHit(1750,640,.109,.1,t);
    }
    if(palm&&(k===1||k===7||k===12))mallet(root+(k===7?19:12),t,.077,.23);
    if(works&&(k===3||k===7||k===11||k===15)){
      mallet(root+(k===7?19:12),t,.091,.245,true);
      noiseHit(3120,1130,.124,.085,t);
    }
  }
  function bossBar(bar,k,t,tick){
    const pump=part==='chase',b=bar%4,n=(pump?chaseCalls:canopyCalls)[b][k];
    const root=(pump?[2,2,5,3]:[0,-2,-4,-5])[b];
    const urgent=phase>=2;
    backbeat(k,t,urgent);
    if((pump?k%2===0:[0,3,6,8,11,14].includes(k))||urgent&&k===15){
      const f=hz(root-12+(k%8===6?7:0));
      tone(f*1.03,f,tick*2.75,.235,t,'triangle');
      tone(f*2,f*2,.146,.085,t);
    }
    if(n!=null){
      if(pump){
        const f=hz(n);
        tone(f*.962,f,tick*3.7,.15,t,'triangle');
        tone(f*1.5,f*1.5,tick*2,.066,t+.016,'triangle');
        noiseHit(2450,990,.11,.08,t);
      }else{
        mallet(n,t,.182,.48);mallet(n+12,t+.024,.068,.215);
        tone(197,83,.19,.118,t,'triangle');
      }
    }
    if(phase>0&&k%4===3)mallet(root+(k===7?19:12),t,.085,.16,pump);
    if(urgent&&(k===1||k===9||k===13))noiseHit(4400,1320,.146,.098,t);
  }
  // Fired once by the actual lip, independently of the Western region.
  // Leave the transport running underneath, with space for the fanfare.
  function launch(){
    if(!ctx||!musicOn||muted||paused||ctx.state!=='running'||ctx.currentTime<launchEnd)return;
    const step=15/bpm;
    launchEnd=ctx.currentTime+step*10;
    [7,12,16,19,21,26].forEach((n,i)=>mallet(n,.008+i*step,.153,i===5?.81:.32));
    tone(hz(0),hz(12),step*7,.14,.008,'triangle');
    noiseHit(720,5400,step*5,.086,.02);
  }
  function sequence(){
    if(paused||!musicOn||muted||document.hidden||ctx.state!=='running')return;
    if(nextBeat<ctx.currentTime)nextBeat=ctx.currentTime+.018;
    while(nextBeat<ctx.currentTime+.12){
      const slot=beat%16,bar=Math.floor(beat/16);
      if(beat%4===0&&request!==part){
        part=request;partStart=beat;
      }
      const energy=Math.min(1,drive+.7*danger);
      const boss=part==='canopy'||part==='chase';
      const tempo=western?102+30*energy+8*danger:boss?129+phase*4:
        part==='ride'?137:part==='combat'?133:part==='splash'?117:112+13*drive;
      bpm+=(tempo-bpm)*.082;
      const tick=15/bpm,delay=nextBeat-ctx.currentTime+(slot%2?.105*tick:0);
      const local=(beat-partStart+256)%256;
      if(nextBeat>=launchEnd){
        if(western)canyonBar(bar,slot,tick,delay,energy);
        else if(boss)bossBar(local>>4,local%16,delay,tick);
        else if(part==='splash'){if(local<16)splashBar(0,local,delay,tick,energy)}
        else splashBar(bar,slot,delay,tick,energy);
      }
      beat=(beat+1)%256;nextBeat+=tick;
    }
  }
  music.onclick=()=>{
    musicOn=!musicOn;
    if(musicOn){
      nextBeat=0;
      if(ctx)scoreBus.gain.setTargetAtTime(1,ctx.currentTime,.015);
      if(muted)toggle();else unlock();
    }else{
      clearInterval(timer);timer=null;
      if(ctx)scoreBus.gain.setTargetAtTime(0,ctx.currentTime,.008);
    }
    music.textContent=musicOn?'Music on':'Music off';
    music.setAttribute('aria-pressed',String(musicOn));music.blur();
  };
  window.joelAudio={play,step,grind,score,pause,launch,resetScore};
})();
