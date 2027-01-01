// Main-menu preview: the real park, drawn by its own view through a dedicated
// camera. No scene, model, renderer or request belongs to this file. The still
// (assets/TitleBackdrop.jpg) is this exact shot at t=0, in the same cover crop.
const still=matchMedia('(prefers-reduced-motion: reduce)');
// Park-local metres. fov is the vertical field of the full 16:9 frame.
export const shot={eye:[0,14.5,44],look:[-9,10,0],focus:[4,8,8],fov:45};
const HOLD=1.1,EASE=4,PERIOD=64,SWING=.05,RISE=.5;

// Same relation as CSS "background-size:cover" on the 1600x900 still.
export function crop(w,h){
  const k=Math.max(w/16,h/9),W=16*k,H=9*k;
  return [W,H,(W-w)*(h>w?.72:.5),(H-h)*.5,w,h];
}
export function pose(t){
  const q=Math.max(0,t-HOLD),u=q<EASE?q*q/(2*EASE):q-EASE/2,a=2*Math.PI*u/PERIOD;
  const [ex,ey,ez]=shot.eye,[lx,ly,lz]=shot.look,yaw=SWING*Math.sin(a),c=Math.cos(yaw),n=Math.sin(yaw);
  const dx=ex-lx,dz=ez-lz;
  return {...shot,eye:[lx+dx*c+dz*n,ey+RISE*(1-Math.cos(a))/2,lz+dz*c-dx*n]};
}

export function titleStage({view,clock,allowed}){
  let session=null;
  const {menu}=view,canvas=menu.canvas;
  // An older cached asset loader has no counter; fall back to a quiet network.
  const loads=()=>globalThis.joelParkAssets??{pending:0,done:performance.getEntriesByType('resource').length};

  function present(run,full){
    const {width:w,height:h}=canvas;
    run.w=w;run.h=h;
    return menu.draw({...pose(run.clock),crop:crop(w,h),base:run.base,time:run.base+run.clock},full);
  }
  function draw(full=true){
    if(session?.live)present(session,full);
  }
  function start({live,failed}){
    if(session)return;
    const run=session={clock:0,base:clock(),frame:0,timer:0,last:0,live:false};
    const over=()=>session!==run;
    const fail=error=>{if(over())return;console.warn('Keeping the still title backdrop',error);stop();failed?.()};
    const lost=()=>fail(Error('WebGL context lost'));
    canvas.addEventListener('webglcontextlost',lost,{once:true});
    run.off=()=>canvas.removeEventListener('webglcontextlost',lost);
    const tick=now=>{
      if(over())return;
      run.frame=requestAnimationFrame(tick);
      const resized=canvas.width!==run.w||canvas.height!==run.h;
      const {pending,done}=loads(),arrived=!pending&&done!==run.done;
      if(still.matches){if(!resized&&!arrived)return}
      // A slow drift needs no more than about 30 frames a second.
      else if(!resized&&now-run.last<30)return;
      if(!still.matches&&run.last)run.clock+=Math.min(.05,(now-run.last)/1000);
      run.last=now;
      try{if(arrived)run.done=done;draw(arrived)}catch(error){fail(error)}
    };
    // Draw once behind the opaque still so anything this view asks for can
    // arrive, then go live on a complete frame. Never holds up the menu.
    let seen=-1,since=0,primed=false;
    const wait=()=>{
      if(over())return;
      run.timer=setTimeout(wait,200);
      if(document.hidden||!allowed())return;
      const now=performance.now(),{pending,done}=loads();
      if(pending||done!==seen){seen=done;since=now;return}
      if(now-since<(globalThis.joelParkAssets?600:1800))return;
      try{
        if(!present(run,true)){since=now;return}
        if(!primed){primed=true;since=now;return}
        clearTimeout(run.timer);run.done=done;run.live=true;live?.();
        run.frame=requestAnimationFrame(tick);
      }catch(error){fail(error)}
    };
    wait();
  }
  function stop(){
    const run=session;if(!run)return;
    session=null;run.off();cancelAnimationFrame(run.frame);clearTimeout(run.timer);
  }
  return {start,stop,draw,get live(){return !!session?.live},get clock(){return session?.clock??0}};
}
