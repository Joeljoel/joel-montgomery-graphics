import * as T from './vendor/three.module.min.js';
import {clearArm,freePivot,lensRadius} from './camera-boom.js?v=0.1424.0-dev';
// Renderer half of the death screen: an authored collapse with sprung limbs, and the push-in.
// Both run on `s.death.t`, the presentation's own clock, while the simulation stands still.
const mix=(a,b,k)=>a+(b-a)*k;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const glide=x=>{x=clamp(x);return x*x*x*(x*(6*x-15)+10)};
const near=a=>Math.atan2(Math.sin(a),Math.cos(a));
// Seconds from touchdown to his back meeting the floor. game.js times the dust and the menu from the same beat.
const FLOP=.72;

export function deathView(camera,game){
  let run=null;
  const last={eye:new T.Vector3(),turn:new T.Quaternion(),fov:45,live:false};
  const eye=new T.Vector3(),aim=new T.Vector3(),pivot=new T.Vector3(),probe=new T.Vector3(),look=new T.Quaternion();

  // --- Body -------------------------------------------------------------------------------------
  function pose(rig,solve){
    const {root,pivot:hip,body,head,eyes,limbs}=rig;
    const parts=[hip,body,head,...limbs.flatMap(l=>[l.arm,l.elbow,l.leg,l.knee,l.ankle])];
    // Points that can rest on the floor: joint, local offset, radius. Hands may hang free.
    const feet=limbs.flatMap(l=>[[l.ankle,0,-.06,.10,.06],[l.ankle,0,-.06,-.08,.06]]);
    const contacts=[[head,0,0,0,.2],[body,0,.13,0,.15],...feet];
    let act=null;
    return (p,s,smooth)=>{
      const d=s.death;
      if(!d){
        if(act){
          // Put back every channel, including the few the ordinary solver never writes.
          for(const [o,r] of act.rest){o.position.copy(r.position);o.rotation.copy(r.rotation);o.scale.copy(r.scale)}
          act=null;rig.dead=null;
        }
        return solve(p,s,smooth);
      }
      const frame=solve(p,s,smooth);
      if(act?.id!==d.id)act={id:d.id,t:0,springs:new Map(),kicked:false,
        rest:act?.rest||parts.map(o=>[o,{position:o.position.clone(),rotation:o.rotation.clone(),scale:o.scale.clone()}])};
      const t=d.t,dt=clamp(t-act.t,0,.1),steps=Math.max(1,Math.ceil(dt*120));act.t=t;
      // Limbs chase their mark on loose, underdamped springs, so they trail, slap down and settle.
      const swing=(o,axis,goal,w=13,z=.36,kick=0)=>{
        const id=o.uuid+axis;let q=act.springs.get(id);
        if(!q)act.springs.set(id,q={v:near(o.rotation[axis]),d:0});
        q.d+=kick;
        for(let i=0,h=dt/steps;i<steps;i++){q.d+=((goal-q.v)*w*w-2*z*w*q.d)*h;q.v+=q.d*h}
        o.rotation[axis]=q.v;
      };
      const u=t-d.land,wet=d.water,side=run?.side||1;
      const down=wet?0:ease(u/.34)*(1-ease((u-.38)/.34)); // knees give way, then the legs shoot out
      const q=wet?ease((t-.05)/(d.land+.75)):clamp((u-.2)/(FLOP-.2)),tip=wet?q:q**2.1;
      const after=Math.max(0,u-FLOP),bounce=wet||!after?0:Math.exp(-6.5*after)*Math.abs(Math.sin(11.5*after));
      const hit=!wet&&u>=FLOP&&!act.kicked?1:0;if(hit)act.kicked=true;
      const air=t<d.land?1:0,settled=ease(tip);

      if(run?.heading!=null)root.rotation.y+=near(run.heading-root.rotation.y)*glide(t/(d.land+FLOP*.86));
      hip.scale.set(1,1,1);
      swing(hip,'x',mix(air?-.26:.15*down,wet?-1.44:-1.34,tip)+.13*bounce,tip>.02?60:16,1);
      swing(hip,'y',0,16,1);
      swing(hip,'z',mix(.09*Math.sin(9*u)*down,.11*side,tip),18,.7);
      hip.position.x*=1-ease(t/.2);hip.position.z=mix(hip.position.z*(1-ease(t/.2)),-.24,settled);
      swing(body,'x',.34*down+.03*tip,14,.6);swing(body,'y',.16*side*tip,12,.6);swing(body,'z',.06*side*down,12,.6);
      // The heavy helmet lags the fall, cracks back on landing and rolls to rest towards the lens.
      const falling=tip*(1-ease(after/.12));
      swing(head,'x',mix(air?.24:.55*down,.34,tip)+.42*falling,12,.4,-5*hit);
      swing(head,'y',(run?.glance||0)*tip,9,.55,1.6*side*hit);
      swing(head,'z',mix(.16*side*down,.17*side,tip),10,.42,2.2*side*hit);
      for(const {side:i,arm,elbow,leg,knee,ankle} of limbs){
        const a=i===side;
        // Shoulder z opens the arm, x lifts it. They fly up as he drops and flop out on the floor.
        swing(arm,'x',mix(air?-.62:-.12*down,wet?-.05:a?.37:.56,tip)-.95*falling,12,.34,(a?-7:-5)*hit);
        swing(arm,'y',0,14,.6);
        swing(arm,'z',i*(mix(air?1.35:.5,a?1.52:1.02,tip)+.32*falling),11,.36);
        swing(elbow,'x',mix(-.5*air-.1,a?-.04:-.12,tip),13,.32,-4*hit);
        swing(elbow,'y',0,14,.6);swing(elbow,'z',0,14,.6);
        swing(leg,'x',mix(air?(a?-.5:.12):-1.02*down,a?-.66:-.2,tip)-.3*falling,14,.42,-3*hit);
        swing(leg,'y',0,14,.6);swing(leg,'z',i*mix(.08,a?.34:.2,tip),12,.45);
        swing(knee,'x',mix(air?.7:1.78*down,a?.92:.14,tip),15,.4,3*hit);
        swing(knee,'y',0,14,.6);swing(knee,'z',0,14,.6);
        swing(ankle,'x',mix(-.6*down,a?-.05:.38,tip),12,.35);
        swing(ankle,'y',0,14,.6);swing(ankle,'z',i*.14*tip,12,.4);
      }
      // Rest whatever is lowest on the real floor: soles, then seat, then back and helmet.
      if(wet)hip.position.y=mix(hip.position.y,.42+.022*Math.sin(1.8*t),q);
      else{
        const base=hip.position.y,touch=ease((t-d.land+.1)/.16);
        if(touch){
          hip.position.y=.65;root.updateWorldMatrix(true,true);
          let low=Infinity;
          for(const [o,x,y,z,r] of contacts)low=Math.min(low,probe.set(x,y,z).applyMatrix4(o.matrixWorld).y-r);
          hip.position.y=mix(base,.65-(low-root.position.y)+.045*bounce,touch);
        }
      }
      // Eyes: startled, fluttering, out on impact, a last flicker, then two strokes draw each X.
      const e=wet?t-.55:u,x=e-FLOP;
      const lid=x<0?1.28-1.17*Math.max(0,Math.sin(e*21))*ease(e/.3):.11;
      for(const o of eyes)o.scale.set(1,Math.max(.11,lid),1);
      const dark=x>=0&&!(x<.24&&Math.sin(x*78)>.35);
      const gap=x>.86&&x<.93;
      rig.dead=dark?[gap?0:clamp((x-.32)/.17),gap?0:clamp((x-.5)/.17)]:null;
      rig.lamp.material.color.multiplyScalar(x<0?.75+.25*Math.sin(e*40):Math.max(.1,.6*Math.exp(-3*x)));
      return frame;
    };
  }

  // --- Lens -------------------------------------------------------------------------------------
  const pad=()=>lensRadius(camera.near,Math.max(1,camera.aspect),44);
  function reach(from,to){
    const d=game.demo;
    if(d?.greybox){
      const r=pad(),free=clearArm(d,from,to,r);
      if(free)return free;
      pivot.copy(from);return freePivot(d,pivot,r)?clearArm(d,pivot,to,r):0;
    }
    for(let i=1;i<=32;i++){
      probe.lerpVectors(from,to,i/32);const {x,y,z}=probe;
      if(game.platforms.some(b=>!b.broken&&y<(b.topAt?b.topAt(x,z):b.h)+.16&&y>b.h-(b.thickness||1.6)&&
        (b.contains?b.contains(x,z):Math.abs(x-b.x)<b.w/2+.14&&Math.abs(z-b.z)<b.d/2+.14)))return (i-1)/32;
    }
    return 1;
  }
  function overWater(at){
    const w=game.demo?.waterAt?.(at);
    if(w&&at.y>w.surface-4)at.y=Math.max(at.y,w.surface+.5);
    return at;
  }
  // Anyone standing between the lens and Joelbot would hide him.
  function crowding(from,to){
    const d=game.demo,list=game.enemies.filter(e=>!e.dead&&!e.cleared).map(e=>[e.x,e.y+.5,e.z,.8]);
    const b=d?.bruiser;if(b&&(b.fighting||b.pending))list.push([d.origin+b.x,b.y+1.3,b.z,1.9]);
    for(const st of [game.bossStation,...(d?.canopy?.outlets||[]).map(o=>o.station)])
      if(st?.active&&st.boss.state!=='dead')list.push([st.boss.x,st.boss.y+1.6,st.boss.z,2.6]);
    const dir=probe.copy(to).sub(from),n=dir.lengthSq();let hits=0;
    for(const [x,y,z,r] of list){
      const k=clamp(((x-from.x)*dir.x+(y-from.y)*dir.y+(z-from.z)*dir.z)/n,.22,1.12);
      if(Math.hypot(from.x+dir.x*k-x,from.y+dir.y*k-y,from.z+dir.z*k-z)<r)hits++;
    }
    return hits;
  }
  const range=()=>{const a=camera.aspect;return a<1?Math.max(3.6,2.75/a):Math.max(2.95,5.6/a)};
  const orbit=(out,at,yaw,lift,r)=>out.set(at.x+r*Math.cos(lift)*Math.sin(yaw),at.y+r*Math.sin(lift),at.z+r*Math.cos(lift)*Math.cos(yaw));
  function plan(d,player){
    const from=d.cut||!last.live?{eye:camera.position,turn:camera.quaternion,fov:camera.fov}:last;
    run={id:d.id,turn:from.turn.clone(),fov:from.fov,pull:1,t:0,at:new T.Vector3(),rot:new T.Quaternion()};
    aim.set(player.x,player.y+.75,player.z);
    const off=from.eye.clone().sub(aim),flat=Math.hypot(off.x,off.z);
    run.yaw=Math.atan2(off.x,off.z);run.lift=Math.atan2(off.y,flat);run.r=off.length();
    run.open=reach(aim,from.eye)>.97;
    const rest=new T.Vector3(d.rest.x,d.rest.y+.42,d.rest.z),r=range(),low=clamp(run.lift,.48,.72);
    let best=Infinity;
    // Stay on the present bearing unless something is in the way there.
    for(const turn of [0,.4,-.4,.8,-.8,1.3,-1.3,1.9,-1.9,2.6,-2.6])for(const lift of [low,low+.22,1]){
      orbit(eye,rest,run.yaw+turn,lift,r);
      const cost=.35*Math.abs(turn)+.5*(lift-low)+4*(1-reach(rest,eye))+1.3*crowding(rest,eye);
      if(cost<best-1e-6){best=cost;run.toYaw=turn;run.toLift=lift}
    }
    // Land feet-first towards the lens at a three-quarter angle, wherever head and boots both have floor.
    const lens=run.yaw+run.toYaw,now=player.face;let pick=Infinity;
    for(const a of [.75,-.75,1.1,-1.1,.4,-.4,1.5,-1.5,0,2.2,-2.2,Math.PI]){
      const h=lens+a,x=Math.sin(h),z=Math.cos(h);
      const loose=d.water?0:+!d.support(d.rest.x-.78*x,d.rest.z-.78*z)+ +!d.support(d.rest.x+.42*x,d.rest.z+.42*z);
      const cost=2.5*loose+.55*Math.abs(Math.abs(a)-.75)+.12*Math.abs(near(h-now));
      if(cost<pick){pick=cost;run.heading=h;run.side=a>0?-1:1;run.glance=clamp(-near(a),-.42,.42)}
    }
  }
  // Put this frame's lens in place before the world culls and picks detail for it.
  function ready(s){
    if(!s.death||run?.id!==s.death.id||!run.t)return;
    camera.position.copy(run.at);camera.quaternion.copy(run.rot);camera.updateMatrixWorld();
  }
  function stage(s,player,w,h){
    const d=s.death;
    if(!d){
      run=null;last.live=!s.free;
      last.eye.copy(camera.position);last.turn.copy(camera.quaternion);last.fov=camera.fov;
      return;
    }
    if(run?.id!==d.id)plan(d,player);
    const dt=clamp(d.t-run.t,0,.1),k=glide((d.t-.1)/(d.land+2.05)),lying=ease((d.t-d.land)/.8);run.t=Math.max(d.t,1e-4);
    aim.set(player.x,player.y+mix(.75,.36,lying),player.z);
    orbit(eye,aim,run.yaw+run.toYaw*k,mix(run.lift,run.toLift,k),mix(run.r,range(),k));
    if(k>0)overWater(eye);
    // The opening shot may already look through a cut-away wall; bring collision in as the lens moves.
    const free=mix(1,reach(aim,eye),run.open?1:ease(k*2.5));
    run.pull+=(free-run.pull)*(1-Math.exp(-dt*(free<run.pull?26:4)));
    camera.position.lerpVectors(aim,eye,run.pull);
    camera.lookAt(aim);look.copy(camera.quaternion);
    camera.quaternion.copy(run.turn).slerp(look,1-(1-k)**3);
    const x=d.t-d.land-FLOP;
    if(!d.water&&x>0&&!matchMedia('(prefers-reduced-motion: reduce)').matches)camera.rotateZ(.009*Math.exp(-8*x)*Math.sin(x*52));
    camera.fov=mix(run.fov,38,k);
    // Leave the menu its side (or the lower half of a tall screen) and keep him clear of it.
    const tall=camera.aspect<1;
    camera.setViewOffset(w,h,tall?0:-.18*w*k,tall?.2*h*k:.02*h*k,w,h);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    run.at.copy(camera.position);run.rot.copy(camera.quaternion);
  }
  return {pose,ready,stage,get run(){return run}};
}
