'use strict';
// Simulation only. The view follows these cups, never chooses hits.
function createPopStar({player,enemies,guests,refreshGuest,aim,wall,eligible,blocked,hit,launch,cue,clock,boothPresent,heading}){
  const marks=[],generations=new Map(),waiting=[],cups=[],range=9.5,interval=.05;
  const lodgeTime=1.5,shrinkTime=.14;
  const lodged=Array.from({length:24},()=>({until:0,target:null,body:null}));
  const surface={};
  let lodgeCount=0;
  let delay=0,scan=0,kick=0,aimAt=null,owner=null;
  let level=0,peak=0,launched=0,spares=0;
  function prime(){
    level=peak=launched=spares=0;owner=null;
    cue('prime',0);
    select(0);
  }
  const capacity=held=>Math.min(6,1+Math.floor((held+1e-7)/.15));
  const centre=e=>e.y+(e.height||.9)*.59;
  function clear(a,b){
    const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,d=Math.hypot(x,y,z);
    return d<.001||wall(a,x/d,y/d,z/d,d,.095)>=d;
  }
  function origin(yaw){
    const x=-Math.cos(yaw),z=Math.sin(yaw);
    const a={x:player.x,y:player.y+.86,z:player.z};
    const offset=Math.max(0,wall(a,x,0,z,.46,.105)-.02);
    a.x+=x*offset;a.z+=z*offset;
    return a;
  }
  function visible(e,a){
    return clear(a,{x:e.x,y:centre(e),z:e.z});
  }
  function inRange(e){
    const x=e.x-player.x,z=e.z-player.z;
    return x*x+z*z<=range*range&&Math.abs(centre(e)-player.y-.86)<3.2;
  }
  function valid(e,generation){
    if(e.guest)return refreshGuest(e)&&inRange(e);
    return e.generation===generation&&eligible(e)&&enemies.includes(e);
  }
  function select(held){
    const yaw=aim(),fx=Math.sin(yaw),fz=Math.cos(yaw),a=origin(yaw);
    const sorted=[],limit=capacity(held);
    function consider(e){
      if(!inRange(e)||!e.guest&&!eligible(e))return;
      const x=e.x-player.x,z=e.z-player.z,d=Math.hypot(x,z),along=x*fx+z*fz;
      if(d<.8||along<.42*d)return;
      // Prefer nearby bots in front. Stable sort uses roster order for ties.
      sorted.push({e,score:d+4*(1-along/d)});
    }
    for(const e of enemies)consider(e);
    guests(consider,range);
    sorted.sort((a,b)=>a.score-b.score);
    marks.length=0;generations.clear();
    for(const {e} of sorted){
      if(marks.includes(e)||!visible(e,a))continue;
      marks.push(e);generations.set(e,e.generation);
      if(marks.length===limit)break;
    }
    // One tick per newly filled slot. Reordering a near tie or briefly
    // losing sight of a marked bot must not retrigger the same note.
    while(peak<marks.length)cue('mark',level,++peak);
    scan=.05;
  }
  // Alternate sides and widen the fan. Try a shorter landing on narrow
  // decks; over a genuine drop the cup simply flies out of range.
  function scatter(a,yaw){
    const i=spares++,angle=yaw+(i%2?1:-1)*(.21+.28*Math.floor(i/2));
    const x=Math.sin(angle),z=Math.cos(angle),slope=.18+.025*i;
    const d=Math.hypot(1,slope);
    const drop=wall(a,x/d,-slope/d,z/d,6,.095)<6?slope:.55;
    return {x:a.x+4*x,y:a.y-4*drop,z:a.z+4*z};
  }
  function fire(){
    const lock=waiting.shift(),yaw=aim(),a=origin(yaw);
    const e=lock&&valid(lock.e,lock.generation)&&inRange(lock.e)&&visible(lock.e,a)?lock.e:null;
    aimAt=e?{x:e.x,y:centre(e),z:e.z}:scatter(a,yaw);
    const cup={...a,index:++launched,age:0,pop:0,dx:aimAt.x-a.x,dy:aimAt.y-a.y,dz:aimAt.z-a.z};
    if(e)Object.assign(cup,lock);
    cups.push(cup);kick=1;delay=interval;
    launch();cue('launch',level,cup.index);
  }
  function release(source,held){
    // Prime selects synchronously, even for a tap between physics steps.
    // Only fire at the marked generation. Never substitute a seventh bot.
    owner=source;level=Math.min(1,held/.75);cue('release',level);
    for(let i=0,n=capacity(held);i<n;i++){
      const e=marks[i];
      waiting.push(e?{e,generation:generations.get(e)}:null);
    }
    marks.length=0;generations.clear();
    fire();
    return true;
  }
  function contact(c){
    c.pop=.001;
    cue('hit',level,c.index);
  }
  function dropLodged(m){
    m.until=0;m.target=m.body=null;lodgeCount--;
  }
  function clearLodged(){
    for(const m of lodged)if(m.until)dropLodged(m);
  }
  function lodge(c,x,y,z,dx,dy,dz,e=null,body=null){
    // Reuse a free slot, or replace the earliest expiry if all are occupied.
    let m=lodged[0];
    for(const slot of lodged){
      if(!slot.until){m=slot;break}
      if(slot.until<m.until)m=slot;
    }
    if(!m.until)lodgeCount++;
    m.until=clock()+lodgeTime+shrinkTime;m.scale=1;
    m.x=x;m.y=y;m.z=z;m.dx=dx;m.dy=dy;m.dz=dz;
    m.target=e;m.body=body;m.generation=c.generation;
    if(e){
      const pivot=e.booth?.place(e.u,e.v,e.pivot);
      m.ox=x-e.x;m.oy=y-(pivot?.y??centre(e));m.oz=z-e.z;
      m.pivotY=pivot?.y;
    }
    c.lodged=true;
    return m;
  }
  function updateLodged(now){
    if(!lodgeCount)return;
    for(const m of lodged){
      if(!m.until)continue;
      const e=m.target;
      if(now>=m.until||m.body?.broken){
        dropLodged(m);continue;
      }
      m.scale=Math.min(1,(m.until-now)/shrinkTime);
      if(!e)continue;
      // The gallery plates stay mounted while down. Retire the cup if a
      // plate resets, or if the booth, guest or combat actor goes away.
      if(e.booth){
        if(!e.dead||!boothPresent(e.booth))dropLodged(m);
        continue;
      }
      if(e.dead||e.cleared||e.entering||
         (e.guest?!refreshGuest(e):e.generation!==m.generation||!enemies.includes(e))||
         !Number.isFinite(e.x+e.y+e.z)){
        dropLodged(m);continue;
      }
      const turn=heading(e)-m.yaw,cs=Math.cos(turn),sn=Math.sin(turn);
      m.x=e.x+m.ox*cs+m.oz*sn;m.y=centre(e)+m.oy;m.z=e.z+m.oz*cs-m.ox*sn;
      m.dx=m.ix*cs+m.iz*sn;m.dz=m.iz*cs-m.ix*sn;
    }
  }
  // Free cups only sweep terrain. A rebound leaves its burst on the
  // shield and has no further contact events, even if the guard opens.
  function freeFlight(c,dt){
    const bounce=!!c.rebound;
    if(bounce){
      c.pop+=dt;
      if(c.pop>=.28)return false;
      c.dy-=40*dt;
    }
    const d=Math.hypot(c.dx,c.dy,c.dz),x=c.dx/d,y=c.dy/d,z=c.dz/d;
    const step=dt*(bounce?d:22);
    surface.body=null;
    const travel=wall(c,x,y,z,step,.095,bounce?null:surface);
    c.x+=travel*x;c.y+=travel*y;c.z+=travel*z;
    if(travel<step){
      if(bounce)return false;
      contact(c);
      if(surface.body)lodge(c,surface.x,surface.y,surface.z,surface.dx,surface.dy,surface.dz,null,surface.body);
      surface.body=null;
    }
    return bounce||c.pop>0||c.age<.3;
  }
  function advance(c,dt){
    if(c.pop&&!c.rebound){c.pop+=dt;return c.pop<.16}
    c.age+=dt;
    if(!c.e)return freeFlight(c,dt);
    if(!valid(c.e,c.generation))return false;
    const {e}=c,x=e.x-c.x,y=centre(e)-c.y,z=e.z-c.z,d=Math.hypot(x,y,z);
    if(c.age>.36||!Number.isFinite(d))return false;
    // Stop at the shield face even when a step would reach the bot's centre.
    const shield=blocked(e),radius=shield ? .58 : .36;
    const step=Math.min(shield?Math.max(0,d-radius):d,dt*39),k=step/(d||1);
    const next={x:c.x+x*k,y:c.y+y*k,z:c.z+z*k};
    const distance=Math.hypot(next.x-c.x,next.y-c.y,next.z-c.z);
    if(distance>=.001){
      surface.body=null;
      if(wall(c,(next.x-c.x)/distance,(next.y-c.y)/distance,(next.z-c.z)/distance,distance,.095,surface)<distance){
        // Occluded locks already end here without a burst or a target hit.
        if(surface.body)lodge(c,surface.x,surface.y,surface.z,surface.dx,surface.dy,surface.dz,null,surface.body);
        surface.body=null;
        return false;
      }
    }
    const priorLength=d?1:Math.hypot(c.dx,c.dy,c.dz)||1;
    const nx=d?x/d:c.dx/priorLength,ny=d?y/d:c.dy/priorLength,nz=d?z/d:c.dz/priorLength;
    Object.assign(c,next,{dx:x,dy:y,dz:z});
    if(d-step<=radius+1e-7){
      // A moving guest can step behind a thin wall inside the last contact radius.
      if(e.guest&&!visible(e,c))return false;
      contact(c);
      const yaw=Math.atan2(x,z);
      if(shield){
        c.rebound=next;c.e=null;
        const back=yaw+(c.index%2 ? .52 : -.52);
        c.dx=-5*Math.sin(back);c.dy=5.6;c.dz=-5*Math.cos(back);
      }else{
        // Use the entry into the target shell, even when this step goes
        // past it. The burst keeps its original simulation position.
        const reach=radius-(d-step);
        const hx=c.x-nx*reach,hy=c.y-ny*reach,hz=c.z-nz*reach;
        // Keep the offsets from the pre-hit pose: the reaction can move it.
        const ox=e.x,oy=centre(e),oz=e.z,face=e.booth?0:heading(e);
        const landed=hit(e,yaw);
        if(e.booth?landed&&e.dead:!e.dead&&!e.cleared&&!e.entering){
          const m=lodge(c,hx,hy,hz,nx,ny,nz,e);
          if(!e.booth){
            m.ox=hx-ox;m.oy=hy-oy;m.oz=hz-oz;
            m.yaw=face;m.ix=nx;m.iz=nz;
          }
        }
      }
    }
    return true;
  }
  function tick(dt,charging,held){
    if(charging){
      if(scan<=dt+1e-7&&level<1){
        level=Math.min(1,held/.75);cue('hold',level);
      }
      scan-=dt;
      if(scan<=1e-7||capacity(held)!==capacity(held-dt))select(held);
      else for(let i=marks.length-1;i>=0;i--){
        const e=marks[i];
        if(!valid(e,generations.get(e)))marks.splice(i,1);
      }
    }
    kick=Math.max(0,kick-dt/.23);
    if(!kick)aimAt=null;
    for(let i=cups.length-1;i>=0;i--)if(!advance(cups[i],dt))cups.splice(i,1);
    if(waiting.length&&(delay-=dt)<=1e-7)fire();
  }
  function cancel(){
    cue('cancel',level);
    marks.length=waiting.length=cups.length=0;
    kick=delay=scan=0;aimAt=owner=null;generations.clear();
  }
  return {marks,cups,lodged,blocked,prime,release,tick,cancel,clearLodged,updateLodged,get kick(){return kick},get owner(){return owner},
    get aimAt(){
      const e=marks[0];
      return e&&(e.guest||eligible(e))?{x:e.x,y:centre(e),z:e.z}:aimAt;
    },get active(){return !!(kick||waiting.length||cups.length)}};
}
