import {copyDiagnostic} from './perf-copy.js?v=0.855.0-dev';
import {perf as childPerf} from './perf-diag.js?v=0.1623.0-dev&pause=1&stall=1';

const sets=[
  ['Default',Object.freeze({head:0,torso:0,feet:0})],
  ['Arabian',Object.freeze({head:4,torso:4,feet:5})],
  ['Nightshift',Object.freeze({head:5,torso:5,feet:4})]
];
const WARM=16,SAMPLE=48;
const order=[
  [0,0],[1,0],[2,0],[2,1],[1,1],[0,1],
  [2,0],[0,0],[1,0],[1,1],[0,1],[2,1]
];
const point=(a,p)=>{const s=[...a].sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(s.length*p))]};
const round=v=>Math.round(v*100)/100;
function note(parent,tag,value){
  const el=document.createElement(tag);if(value!=null)el.textContent=value;
  parent.append(el);return el;
}
function action(parent,text,fn){
  const b=note(parent,'button',text);b.type='button';b.onclick=fn;
  b.style.cssText='min-height:44px;margin:4px;padding:8px 14px;border-radius:9px;border:1px solid #a4ddf5;background:#163f5d;color:white;font:600 14px system-ui';
  return b;
}

export function installOutfitRunner(draw){
  document.title='Joelbot · Outfit Benchmark';
  const panel=note(document.body,'section');
  panel.id='outfit-benchmark-runner';panel.setAttribute('aria-label','Outfit Benchmark');
  panel.style.cssText='position:fixed;z-index:9;inset:0 0 auto;max-height:100dvh;overflow:auto;padding:8px 14px;background:#0c2944ef;color:#fff;box-sizing:border-box;font:15px system-ui';
  note(document.head,'style',
    'body.outfit-bench-runner :is(header,footer,#fps,#version,#pause,#pad-hint,output,#perf-diag,#retry,#camera-control){display:none!important}');
  note(panel,'strong','Outfit benchmark');
  const status=note(panel,'p','Default, Arabian and Nightshift · Keep this tab in front while measuring. This test does not read or change your save.');
  status.setAttribute('role','status');
  const reportPanel=note(panel,'div');
  const pad=globalThis.joelDev.runnerPad(panel);
  let controller;
  const run=action(panel,'Start outfit test',async()=>{
    if(controller)return;
    if(document.visibilityState!=='visible'||!document.hasFocus()){status.textContent='Bring this tab to the front to start.';return}
    pad(false);controller=new AbortController();const signal=controller.signal;
    delete globalThis.__outfitBenchResults;reportPanel.replaceChildren();run.disabled=true;stop.hidden=false;
    const leave=()=>{if(document.visibilityState!=='visible'||!document.hasFocus())controller?.abort()};
    addEventListener('blur',leave);document.addEventListener('visibilitychange',leave);
    try{
      const report=await sampleOutfits(draw,signal,progress=>{status.textContent=progress});
      status.textContent='Complete · copy the report or return to the regular game.';
      renderReport(reportPanel,report);
    }catch(e){status.textContent=signal.aborted?'Stopped. Bring this tab to the front and start again.':e.message}
    finally{
      removeEventListener('blur',leave);document.removeEventListener('visibilitychange',leave);
      controller=null;run.disabled=false;run.textContent='Run again';stop.hidden=true;pad(true);
    }
  });
  const stop=action(panel,'Cancel',()=>controller?.abort());stop.hidden=true;
  action(panel,'Return to regular game',globalThis.joelDev.exit);pad(true);
}

function renderReport(panel,data){
  globalThis.__outfitBenchResults=data;
  panel.style.maxHeight='100%';panel.style.overflow='auto';
  note(panel,'p','Basin Plaza · '+data.backing+' · fixed pose. Frame and CPU times in ms; not GPU time.');
  const table=note(panel,'table');
  table.style.cssText='border-collapse:collapse;width:max-content;min-width:100%;text-align:left;font:12px system-ui';
  const row=(vals,tag)=>{const tr=note(table,'tr');for(const v of vals){const c=note(tr,tag,String(v));c.style.cssText='padding:4px 6px;border-bottom:1px solid #497389;white-space:nowrap'}};
  row(['Outfit','Motion','Trial','Frame p50 / p95','Draws','Triangles','Render CPU','Cloth CPU / meshes'],'th');
  for(const r of data.windows)row([r.outfit,r.motion,r.trial,r.frameMedMs+' / '+r.frameP95Ms,
    r.drawCalls,r.triangles,r.renderCpuMedMs,r.clothCpuMeanMs+' / '+r.clothPieces],'td');
  action(panel,'Copy JSON',async e=>{
    const txt=JSON.stringify(data,null,2),button=e.currentTarget;
    await copyDiagnostic(txt,button,panel);
  });
}

async function sampleOutfits(draw,signal,progress){
  const frame=()=>new Promise((resolve,reject)=>{
    if(signal.aborted){reject(Error('Stopped'));return}
    let id,timer;
    const end=(err,t)=>{clearTimeout(timer);cancelAnimationFrame(id);signal.removeEventListener('abort',abort);err?reject(err):resolve(t)};
    const abort=()=>end(Error('Stopped'));
    id=requestAnimationFrame(t=>{
      if(document.visibilityState!=='visible'||!document.hasFocus())end(Error('Bring this tab to the front and start again.'));
      else end(null,t);
    });
    timer=setTimeout(()=>end(Error('No visible frame clock. Bring this tab to the front and retry.')),7000);
    signal.addEventListener('abort',abort,{once:true});
  });
  let reset=0,last=0;
  const R=childPerf.renderer,render=R.render,gl=R.getContext();
  const priorActive=childPerf.benchActive;childPerf.benchActive=true;
  let renderMs=0,drawCount=0,triCount=0;
  R.render=function(...args){const t=performance.now();render.apply(this,args);renderMs+=performance.now()-t;drawCount+=R.info.render.calls;triCount+=R.info.render.triangles};
  async function pose(i,stride,n){
    const stamp=await frame();
    const prior=last;last=stamp;
    renderMs=drawCount=triCount=0;
    const p={clothMs:0,clothParts:0,avatar:false,fitted:false};
    globalThis.__outfitProbe=p;
    draw(sets[i][1],!!stride,12+n/60,reset);
    return {...p,clock:stamp-prior,renderMs,drawCount,triCount};
  }
  try{
    // Await actual fitted geometry and shader warm-up, not just asset fetch start.
    for(let i=0;i<sets.length;i++){
      progress('Warming '+sets[i][0]+'…');
      const timeout=performance.now()+21000;let p;
      reset--;
      do{
        p=await pose(i,0,0);
        if(performance.now()>timeout)throw Error(sets[i][0]+' could not load its fitted model.');
      }while(!p.avatar||!p.fitted||i>0&&!p.clothParts);
      for(const stride of [0,1]){
        reset--;
        for(let n=0;n<WARM;n++)await pose(i,stride,n);
      }
    }
    const windows=[],repeats={};
    for(const [i,stride] of order){
      const name=sets[i][0],motion=stride?'Jog in place':'Idle';
      reset--;
      progress(name+' · '+motion+' · '+(windows.length+1)+'/'+order.length);
      for(let n=0;n<WARM;n++)await pose(i,stride,n);
      const rows=[];
      for(let n=0;n<SAMPLE;n++){
        const p=await pose(i,stride,n+WARM);rows.push(p);
        if(!p.avatar||!p.fitted||i>0&&!p.clothParts)throw Error('Missing fitted '+name+' mesh');
      }
      const key=name+motion,trial=(repeats[key]||0)+1;repeats[key]=trial;
      const f=k=>rows.map(r=>r[k]),q=(k,p=.5)=>round(point(f(k),p));
      const mean=k=>round(f(k).reduce((a,c)=>a+c,0)/rows.length);
      windows.push({outfit:name,motion,trial,samples:SAMPLE,frameMedMs:q('clock'),frameP95Ms:q('clock',.95),
        drawCalls:q('drawCount'),triangles:q('triCount'),renderCpuMedMs:q('renderMs'),
        clothCpuMeanMs:mean('clothMs'),clothCpuP95Ms:q('clothMs',.95),clothPieces:q('clothParts')});
    }
    return {schema:'joelbot-outfit-bench-v1',build:buildVersion,viewport:innerWidth+'x'+innerHeight,
      devicePixelRatio,pr:R.getPixelRatio(),backing:gl.drawingBufferWidth+'x'+gl.drawingBufferHeight,
      ua:navigator.userAgent,settings:{antialias:gl.getContextAttributes()?.antialias,shadow:childPerf.shadow||'default'},
      scene:'Basin Plaza · fixed rooted character and camera, isolated gameplay simulation',
      warmFrames:WARM,elapsedAnimationStepMs:1000/60,windows,
      note:'Frame cadence and renderer CPU wall time (not GPU). Cloth CPU accumulates fitted drape, robe/coat, sleeve and panel routines only. GPU buffers/upload, drawing and normal gameplay simulation are not cloth CPU.'};
  }finally{delete globalThis.__outfitProbe;R.render=render;childPerf.benchActive=priorActive}
}
