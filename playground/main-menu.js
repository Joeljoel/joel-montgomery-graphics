// Title controller is installed before game scripts. On-screen controls,
// save selection and preload state belong to the title, not the simulation.
(()=>{
  const q=new URLSearchParams(location.search),dialog=document.querySelector('#title-menu'),loading=document.querySelector('#loading');
  const direct=['demo','practice','openingReplay','patrolPreview','perf'].some(k=>q.has(k));
  const allowed=!q.has('openingReplay')&&!q.has('demo')&&!q.has('practice')&&(!q.get('map')||q.get('map')==='greybox');
  let active=allowed&&q.get('menu')!=='0'&&(q.get('menu')==='1'||!direct);
  let submenu=false,requested=null,failed=false,start=null,subHooks=null,subPending=null,subOrigin=null,starting=false,clickedAt=0,lastInput=performance.now();
  const status=document.querySelector('#title-status'),retry=document.querySelector('#title-retry');
  const main=document.querySelector('#title-main'),confirm=document.querySelector('#title-confirm');
  const resume=document.querySelector('#title-continue'),newGame=document.querySelector('#title-new');
  let raw=null,saved=null;
  // Solid black LOADING… cover. It answers an accepted New Game or Continue in
  // the same task, then outlives the dialog over the checkpoint's first draw.
  const veil=document.querySelector('#title-veil');
  // Fetch the complete approved painted loop as soon as the title appears.
  // Animated WebP has no video autoplay restrictions. A fresh object URL on
  // each play starts the loop anew without downloading or decoding it in advance.
  const motionURL='./assets/LoadingJoelbot.webp?v=842',posterURL='./assets/LoadingJoelbotStill.jpg?v=840';
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let warmed=null,artNode=null,artObjectURL=null,artGeneration=0;
  const warmArt=()=>warmed??=(fetch(motionURL,{priority:'high'}).then(r=>r.ok?r.blob():null).catch(()=>null));
  if(active)warmArt();
  function stopArt(){
    artGeneration++;
    if(artNode){if(artNode.tagName==='VIDEO')artNode.pause();artNode.remove();artNode=null}
    if(artObjectURL){URL.revokeObjectURL(artObjectURL);artObjectURL=null}
  }
  function fallbackVideo(run){
    if(run!==artGeneration||!artNode)return;
    const v=document.createElement('video');v.id='title-loading-art';v.muted=true;v.defaultMuted=true;v.playsInline=true;v.loop=true;v.preload='auto';v.setAttribute('playsinline','');v.setAttribute('aria-hidden','true');v.poster=posterURL;v.src='./assets/LoadingJoelbot.mp4?v=840';
    artNode.replaceWith(v);artNode=v;v.play().catch(()=>{});
  }
  globalThis.joelLoadingArt={
    play(){
      stopArt();const run=artGeneration;
      const im=document.createElement('img');im.id='title-loading-art';im.alt='';im.setAttribute('aria-hidden','true');im.src=posterURL;im.decoding='async';im.fetchPriority='high';veil.prepend(im);artNode=im;
      if(reduce.matches)return;
      warmArt().then(blob=>{if(run!==artGeneration||artNode!==im)return;
        im.onerror=()=>fallbackVideo(run);
        if(blob)artObjectURL=URL.createObjectURL(blob);
        im.src=artObjectURL||motionURL;
      });
    },
    stop:stopArt
  };
  function art(call){try{globalThis.joelLoadingArt?.[call]?.()}catch(e){console.warn('Loading art',e)}}
  // Live hero: optional, and always behind the still until its first frame.
  let stage=null,openStage=null,veilTimer=0;
  function startStage(){
    if(!active||requested||submenu||subPending)return;
    if(!stage){
      const open=openStage;if(!open)return;
      openStage=null;
      open().then(s=>{stage=s;startStage()}).catch(e=>console.warn('Keeping the still title backdrop',e));
      return;
    }
    stage.start({live(){if(active)document.body.classList.add('title-live')},failed(){document.body.classList.remove('title-live')}});
  }
  function readSave(){
    raw=saved=null;try{raw=localStorage.getItem('joelbot.greybox-v2.splash.v1')}catch{}
    if(raw==='entry'||raw==='hub')saved={stop:raw,pumps:0};
    else try{const s=JSON.parse(raw);if(s&&['entry','hub','palm','meadow','outlet','terrace','overlook','works','coolant','canopy','bank'].includes(s.stop)&&[0,1,2].includes(s.pumps)&&!(s.stop==='bank'&&s.pumps<2))saved=s}catch{}
  }
  const warm=new Map(),warmBase=new URL('./soundtrack/',location.href);
  function fetchWarm(url){
    const key=new URL(url,location.href).href;if(warm.has(key))return warm.get(key);
    const pending=fetch(key,{priority:'low'}).then(async r=>r.ok?{bytes:await r.arrayBuffer(),headers:[...r.headers]}:null).catch(()=>null);
    warm.set(key,pending);return pending;
  }
  function fetchScore(url,opts){
    const key=new URL(url,location.href).href,pending=warm.get(key);
    if(!pending)return fetch(url,opts);
    warm.delete(key);
    return pending.then(r=>r?new Response(r.bytes,{status:200,headers:r.headers}):fetch(url,opts));
  }
  const idle=()=>active&&!submenu&&!requested&&!document.hidden&&performance.now()-lastInput>450;
  // The title has first claim on the main thread. Background parsing/fetching
  // can begin, but synchronous game construction waits for a click or genuine
  // menu inactivity. Early clicks do not wait for the idle timeout.
  function buildSlot(ms=2800,menuBindings=false){
    return new Promise(resolve=>{
      // Options may need the existing menu handlers, but never the 3D world.
      // Once a submenu is open, leave synchronous scene creation waiting.
      const check=()=>{if(!active||requested||failed||(menuBindings&&subPending)||(!submenu&&!subPending&&!document.hidden&&performance.now()-lastInput>=ms))resolve();else setTimeout(check,35)};
      check();
    });
  }
  function preloadScores(){
    const run=async()=>{
      if(!idle())return;
      const cat=await fetchWarm(new URL('catalog.txt?v=soundtrack-675',warmBase));
      if(!cat||!active)return;
      let tracks;try{tracks=JSON.parse(new TextDecoder().decode(cat.bytes)).tracks}catch{return}
      const region={entry:['tutorial','tutorial-combat'],hub:['hub-main','hub-combat'],palm:['palm','palm-combat'],meadow:['palm','palm-combat'],outlet:['pond','pond-combat'],terrace:['pond','pond-combat'],overlook:['palm','palm-combat'],works:['filter','filter-combat'],coolant:['filter','crawler'],canopy:['canopy','canopy-combat'],bank:['summit','summit-combat']};
      for(const id of region[saved?.stop||'entry']||region.entry){
        if(!active||requested||document.hidden||!tracks?.[id])break;
        await fetchWarm(new URL(id+'.mp3?v=soundtrack-'+(tracks[id].v??1),warmBase));
        await new Promise(r=>setTimeout(r,120));
      }
    };
    setTimeout(()=>{if(window.requestIdleCallback)requestIdleCallback(run,{timeout:1200});else run()},650);
  }
  function message(s){status.textContent=s||'';status.hidden=!s}
  function fit(){const portrait=innerHeight>innerWidth,scale=Math.max(.45,Math.min(1.5,(innerHeight-24)/(portrait?660:505),(innerWidth*(portrait?.88:.48))/420));dialog.style.setProperty('--title-scale',String(scale))}
  function items(){return [...dialog.querySelectorAll('section:not([hidden]) button:not([disabled]):not([hidden])')].filter(b=>b.getClientRects().length)}
  function mark(){for(const c of dialog.querySelectorAll('.pause-cap.selected'))c.classList.remove('selected');const b=document.activeElement;if(dialog.contains(b)&&!b.disabled)b.closest('.pause-cap')?.classList.add('selected')}
  function focus(b){b?.focus({preventScroll:true});mark()}
  function move(n){const v=items(),i=v.indexOf(document.activeElement);if(v.length)focus(v[(i<0?0:(i+n+v.length)%v.length)])}
  function page(which){main.hidden=which!=='main';confirm.hidden=which!=='confirm';focus(which==='main'?(resume.disabled?newGame:resume):document.querySelector('#title-cancel'))}
  function back(){if(!confirm.hidden)page('main')}
  function commit(){
    if(!active||!requested||!start||starting||failed)return;
    starting=true;stage?.stop();
    const choice=requested;
    async function reveal(){
      if(failed)return false;
      document.body.append(veil);
      active=false;
      document.body.classList.remove('title-active','title-submenu','title-live');
      dialog.close();loading.hidden=true;
      veil.classList.remove('covered');
      await new Promise(resolve=>{clearTimeout(veilTimer);veilTimer=setTimeout(resolve,340)});
      art('stop');starting=false;return true;
    }
    Promise.resolve().then(()=>start(choice,{clickedAt,reveal})).catch(error=>{
      if(active){globalThis.joelTitle.fail(error);return}
      console.error(error);loading.hidden=false;document.querySelector('#park-phase').textContent='Couldn’t start the game. Reload to try again.';document.querySelector('#park-retry').hidden=false;starting=false;
    });
  }
  function play(choice){
    if(requested||starting)return;
    if(failed){focus(retry);return}
    requested=choice;clickedAt=lastInput=performance.now();message('');
    clearTimeout(veilTimer);dialog.append(veil);veil.classList.add('covered');
    stage?.stop();art('play');
    for(const b of dialog.querySelectorAll('button'))if(b!==retry)b.disabled=true;
    if(start)leave();
  }
  // Let the black cover reach the screen before the first game frame blocks.
  // Hidden tabs get no animation frames, so a short timer backs them up.
  function leave(){
    requestAnimationFrame(()=>requestAnimationFrame(commit));
    setTimeout(commit,120);
  }
  function openSubs(page,origin){
    if(requested||submenu)return;
    subOrigin=origin;stage?.stop();
    if(!subHooks){subPending=page;message('Preparing menu…');return}
    submenu=true;document.body.classList.add('title-submenu');
    subHooks.open(page);
  }
  globalThis.joelTitle={
    get active(){return active},get settling(){return starting},buildSlot,get allowed(){return allowed},get submenu(){return submenu},get idle(){return idle()},
    enter(){if(!allowed||active||!start)return false;showTitle();return true},
    progress(){if(active&&!requested&&!start&&!submenu)message('Preparing Splash Heights…')},
    bindStage(open){openStage=open;startStage()},
    redraw(){if(active)stage?.draw()},
    get stage(){return stage},
    ready(fn){start=fn;if(!active)return;if(requested)leave();else{message('');preloadScores()}},
    fail(error){if(!active)return;console.error(error);failed=true;veil.classList.add('failed');art('stop');message('Couldn’t load the park. Try again.');retry.hidden=false;retry.disabled=false;focus(retry)},
    bindSubmenus(hooks){subHooks=hooks;if(active&&subPending){const p=subPending;subPending=null;openSubs(p,subOrigin)}},
    returnFromSubmenu(){submenu=false;document.body.classList.remove('title-submenu');lastInput=performance.now();message(start?'':'Preparing Splash Heights…');focus(subOrigin||newGame);startStage()},
    fetchScore
  };
  function showTitle(){
    active=true;requested=null;starting=false;submenu=false;subPending=null;subOrigin=null;pressed=false;
    oldPad=null;last=[];lastAxis=0;repeat=0;stamp=lastInput=performance.now();readSave();
    for(const b of dialog.querySelectorAll('button'))b.disabled=false;
    resume.disabled=!saved;retry.hidden=true;
    document.body.classList.remove('title-submenu','title-live');document.body.classList.add('title-active');
    clearTimeout(veilTimer);veil.classList.remove('covered');
    loading.hidden=true;dialog.hidden=false;fit();if(!dialog.open)dialog.showModal();
    page('main');message(start?'':'Preparing Splash Heights…');
    requestAnimationFrame(poll);
    if(start)preloadScores();
    startStage();
  }
  addEventListener('resize',fit);
  dialog.addEventListener('focusin',mark);
  dialog.addEventListener('pointerover',e=>{const b=e.target.closest('button');if(e.pointerType==='mouse'&&b&&!b.disabled){lastInput=performance.now();focus(b)}});
  dialog.addEventListener('pointerdown',()=>lastInput=performance.now());
  let pressed=false;
  dialog.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b||b.disabled)return;
    if(b===retry){location.reload();return}
    if(requested||pressed)return;
    lastInput=performance.now();focus(b);
    const c=b.closest('.pause-cap');
    // Starting a game answers at once: a timer could sit behind scene building.
    const choice=b===resume?'continue':b.id==='title-confirm-new'||b===newGame&&raw===null?'new':null;
    if(choice){play(choice);return}
    pressed=true;c?.classList.add('pressing');
    setTimeout(()=>{
      pressed=false;c?.classList.remove('pressing');
      if(!active)return;
      if(b===newGame)page('confirm');
      else if(b.id==='title-cancel')page('main');
      else if(b.id==='title-options')openSubs('options',b);
      else if(b.id==='title-credits')openSubs('credits',b);
    },matchMedia('(prefers-reduced-motion: reduce)').matches?0:85)
  });
  dialog.addEventListener('cancel',e=>{e.preventDefault();back()});
  window.addEventListener('keydown',e=>{
    if(!active||submenu||e.metaKey||e.altKey||e.ctrlKey)return;
    if(requested&&e.code!=='Tab'&&!(failed&&['Enter','Space','NumpadEnter'].includes(e.code))){e.preventDefault();e.stopImmediatePropagation();return}
    lastInput=performance.now();
    globalThis.joelAudio?.menuUnlock?.();
    e.stopImmediatePropagation();
    if(e.code==='Tab')return;
    if(['ArrowUp','ArrowLeft','KeyW','KeyA'].includes(e.code)){e.preventDefault();move(-1)}
    else if(['ArrowDown','ArrowRight','KeyS','KeyD'].includes(e.code)){e.preventDefault();move(1)}
    else if(['Enter','NumpadEnter','Space','KeyE'].includes(e.code)){e.preventDefault();if(!e.repeat)document.activeElement?.click?.()}
    else if(e.code==='Escape'){e.preventDefault();if(!e.repeat)back()}
  },true);
  let oldPad=null,last=[],lastAxis=0,repeat=0,stamp=performance.now();
  function poll(now){
    if(!active)return;
    const dt=Math.min(.05,Math.max(0,(now-stamp)/1000));stamp=now;
    let pad;try{pad=[...(navigator.getGamepads?.()||[])].find(p=>p&&p.connected!==false)}catch{}
    const buttons=pad?Array.from(pad.buttons,b=>!!b.pressed||b.value>.5):[],axis=pad?(buttons[12]||pad.axes[1]<-.55?-1:buttons[13]||pad.axes[1]>.55?1:0):0;
    if(submenu){subHooks?.poll(dt);oldPad=pad?.index??null;last=buttons;lastAxis=axis;requestAnimationFrame(poll);return}
    if(pad&&pad.index===oldPad){
      const edge=i=>buttons[i]&&!last[i];repeat=Math.max(0,repeat-dt);
      if(axis&&(axis!==lastAxis||repeat===0)){move(axis);lastInput=now;repeat=axis!==lastAxis ? .27 : .14}
      if(edge(0)){lastInput=now;document.activeElement?.click?.()}
      if(edge(1)||edge(9)){lastInput=now;back()}
    }
    oldPad=pad?.index??null;last=buttons;lastAxis=axis;requestAnimationFrame(poll)
  }
  if(active)showTitle();
})();
