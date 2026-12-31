// Opt-in local performance display. ?analytics=true is a convenience alias for ?perf&bench; it does not track users.
// One factor at a time, read once at load:  ?perf  (baseline overlay only)
//   &pr=1 | &pr=0.75      backing pixel ratio instead of min(devicePixelRatio, 1.5); HUD is CSS and unaffected
//   &aa=0                 no MSAA (antialias is fixed at context creation)
//   &shadow=off | hard    shadows off, or PCF (hard) instead of PCF soft
// Overlay: frame interval median/p95 (true on-device frame pacing), render() submit median (CPU wall time around
// renderer.render, NOT GPU time; iOS Safari has no GPU timer query), draw calls, triangles, pixel ratio, backing size.
const q=new URLSearchParams(location.search);
const analytics=q.get('analytics')==='true';
export const perf={on:q.has('perf')||analytics||q.get('outfitBench')==='1'};
if(perf.on){
  const pr=parseFloat(q.get('pr'));
  if(pr>0&&pr<=3)perf.pr=pr;
  if(q.get('aa')==='0')perf.aa=false;
  if(['off','hard'].includes(q.get('shadow')))perf.shadow=q.get('shadow');
}
export function perfRenderer(renderer){
  // A manual recording can attach later. The ordinary render path stays untouched.
  perf.renderer=renderer;
  if(!perf.on)return;
  // Both entry points expose the same manual Start button; neither starts the benchmark on load.
  if(globalThis.joelDev?.active&&(q.has('bench')||analytics)){
    import('./perf-bench.js?v=0.1612.0-dev&pause=1&stall=1').then(m=>m.installBench(perf)).catch(e=>{
      console.warn('perf bench',e);
      globalThis.joelDev.active.append('Could not load diagnostics.');
    });
  }
  const gaps=[],subs=[],calls=[],tris=[];let last=0,shown=0,box;
  const render=renderer.render.bind(renderer);
  const flags=['pr='+(perf.pr??'default'),'aa='+(perf.aa===false?'off':'on'),'shadow='+(perf.shadow||'soft')].join(' ');
  renderer.render=(scene,camera)=>{
    const t0=performance.now();
    if(last)gaps.push(t0-last);last=t0;
    render(scene,camera);
    subs.push(performance.now()-t0);calls.push(renderer.info.render.calls);tris.push(renderer.info.render.triangles);
    for(const a of [gaps,subs,calls,tris])if(a.length>240)a.shift();
    if(t0-shown<500||gaps.length<10||perf.benchActive)return;
    shown=t0;
    if(!box){box=document.createElement('div');box.id='perf-diag';
      box.style.cssText='position:fixed;left:4px;bottom:4px;z-index:99999;pointer-events:none;font:11px/1.3 ui-monospace,monospace;color:#fff;background:rgba(0,0,0,.62);padding:4px 6px;border-radius:6px;white-space:pre';
      document.body.appendChild(box)}
    const pick=(a,f)=>{const s=[...a].sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(f*s.length))]};
    const g=renderer.getContext(),i={calls:pick(calls,.5),triangles:pick(tris,.5),callsMax:pick(calls,1),trisMax:pick(tris,1)},m=pick(gaps,.5);
    box.textContent=`perf ${flags}\nframe ${m.toFixed(1)} ms (${(1000/m).toFixed(0)} fps)  p95 ${pick(gaps,.95).toFixed(1)}\n`+
      `render() submit ${pick(subs,.5).toFixed(1)} ms (CPU, not GPU)\ncalls ${i.calls} (max ${i.callsMax})  tris ${(i.triangles/1000).toFixed(0)}k (max ${(i.trisMax/1000).toFixed(0)}k), main render; shadow pass separate\n`+
      `pr ${renderer.getPixelRatio()}  dpr ${devicePixelRatio}  backing ${g.drawingBufferWidth}x${g.drawingBufferHeight}`;
    globalThis.__perfStats={frame:m,p95:pick(gaps,.95),submit:pick(subs,.5),calls:i.calls,tris:i.triangles,callsMax:i.callsMax,trisMax:i.trisMax,pr:renderer.getPixelRatio(),buf:[g.drawingBufferWidth,g.drawingBufferHeight],flags};
  };
}
