// Bomb detonations, shared by the little Thrower's ball and the Canopy boss bombs. View only.
// A compact relative of the carrier's fireball (canopy-boss-wreck.js): flash, layered toon fire, hot
// streaks, shell fragments, shock ring and a short smoke tail. Every pose is a pure function of the
// blast's age, so a pause holds it, and an emptied list (reset, exit) removes it at once.
import * as T from './vendor/three.module.min.js';

const LIFE=.98,FIRE=.44,SMOKE=.74,SPARKS=10,SHARDS=6;
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const rand=(id,i)=>{const s=Math.sin(id*78.233+i*12.9898)*43758.5453;return s-Math.floor(s)};
const glow=(()=>{
  const c=document.createElement('canvas');c.width=c.height=64;
  const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,226,150,.75)');g.addColorStop(1,'rgba(255,140,40,0)');
  x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c);
})();
const ballGeo=new T.IcosahedronGeometry(1,1),ringGeo=new T.RingGeometry(.78,1,36);
// colour, centre above a ground burst, radius, delay. Unit scale is a boss bomb.
const PUFFS=[[0xfff1a0,0,.62,0,.84,0],[0xffd23a,-.56,.6,.3,.74,.02],[0xffd23a,.42,.5,.45,.66,.03],[0xff8a1e,.62,.95,-.2,.8,.05],
  [0xff8a1e,-.2,1.4,-.25,.76,.07],[0xff4a1a,.22,1.68,.25,.62,.1],[0x4a4046,-.46,1.7,.1,.68,.22],[0x5b4f54,.42,2.05,-.1,.62,.28]];
const Z=new T.Vector3(0,0,1),out=new T.Vector3(),v=new T.Vector3(),side=new T.Vector3(),rise=new T.Vector3(),corner=new T.Vector3(),turn=new T.Euler();

// One dynamic mesh per kind of particle, so a blast costs two calls rather than sixteen.
function swarm(parent,count,verts,faces,color){
  const geo=new T.BufferGeometry(),index=[];
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(count*verts*3),3).setUsage(T.DynamicDrawUsage));
  for(let i=0;i<count;i++)for(const f of faces)index.push(f+i*verts);
  geo.setIndex(index);
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}));
  m.frustumCulled=false;parent.add(m);return m;
}
const STREAK=[0,1,2,0,2,3,0,3,1,4,2,1,4,3,2,4,1,3],CHIP=[0,1,2,0,2,3,0,3,1,1,3,2];
const CHIPS=[[1,.2,-.6],[-.8,.5,-.5],[-.1,-.9,-.2],[0,.1,.9]];

function blast(scene,size){
  const root=new T.Group();root.name='Bomb blast';root.visible=false;scene.add(root);
  // Pooled blasts have no visible descendants while hidden. Resume the
  // ordinary complete world update whenever a real event wakes the pool.
  root.updateMatrixWorld=function(force){if(this.visible)T.Group.prototype.updateMatrixWorld.call(this,force)};
  const flash=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));root.add(flash);
  const puffs=PUFFS.map(([c,x,y,z,r,delay])=>{
    const m=new T.Mesh(ballGeo,new T.MeshBasicMaterial({color:c,transparent:true,depthWrite:false}));
    m.userData={x,y,z,r,delay,smoke:c<0x800000};root.add(m);return m;
  });
  const ring=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:0xffb45a,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}));root.add(ring);
  const sparks=swarm(root,SPARKS,5,STREAK,0xffe27a),shards=swarm(root,SHARDS,4,CHIP,0x5c2a4a);
  return {hide(){root.visible=false},draw(e,age){
    // Air bursts spread evenly and open toward the side the bomb came from.
    const air=!e.ground;
    root.visible=true;root.position.set(e.x,e.y,e.z);root.scale.setScalar(size);
    out.set(-(e.dx||0),0,-(e.dz||0));
    const floor=(e.floor-e.y)/size,facing=air&&out.lengthSq()>.5;
    const f=clamp(age/.13);
    flash.visible=f<1;flash.position.set(0,air?0:.6,0).addScaledVector(out,.8);
    flash.scale.setScalar(2.6+2.4*f);flash.material.opacity=1-f*f;
    for(const m of puffs){
      const u=m.userData,k=(age-u.delay)/(u.smoke?SMOKE-.04:FIRE);
      m.visible=k>0&&k<1;if(!m.visible)continue;
      const grow=1-Math.pow(1-clamp(k*2.3),3);
      m.scale.setScalar(u.r*(.25+.8*grow)*(u.smoke?1:1-ease((k-.5)/.5))+.001);
      m.position.set(u.x*(.35+.8*grow),(air?u.y-1:u.y)*(.5+.55*grow)+(u.smoke?.75*k:0),u.z*(.35+.8*grow)).addScaledVector(out,.35*grow);
      m.material.opacity=u.smoke?.8*(1-k*k):1-ease((k-.72)/.28);
    }
    const r=clamp(age/.38);ring.visible=r<1&&(e.ground||facing);
    if(ring.visible){
      ring.scale.setScalar(.35+2.15*(1-(1-r)*(1-r)));ring.material.opacity=.85*(1-r);
      ring.position.set(0,air?0:.07/size,0).addScaledVector(out,.5);
      if(air)ring.quaternion.setFromUnitVectors(Z,out);else ring.rotation.set(-Math.PI/2,0,0);
    }
    const a=clamp(age/.52);sparks.visible=a<1;
    if(sparks.visible){
      const p=sparks.geometry.attributes.position;
      for(let i=0;i<SPARKS;i++){
        const w=(i+rand(e.id,i))/SPARKS*Math.PI*2,sp=8.6+5*rand(e.id,i+20),up=air?-4+10*rand(e.id,i+40):4+7*rand(e.id,i+40);
        const slow=Math.exp(-3.2*age),travel=(1-slow)/3.2;
        v.set(Math.cos(w)*sp,up,Math.sin(w)*sp).addScaledVector(out,3);
        const x=v.x*travel,y=(air?0:.45)+v.y*travel-3.4*age*age,z=v.z*travel;
        v.multiplyScalar(slow);v.y-=6.8*age;v.normalize();
        side.crossVectors(v,Z);if(side.lengthSq()<.01)side.set(1,0,0);
        side.normalize();rise.crossVectors(side,v);
        const len=.78*(1-a*.65),b=.125*(1-a*.8),n=i*5;
        const put=(j,l,s,q)=>p.setXYZ(n+j,x+v.x*l+side.x*s+rise.x*q,Math.max(floor+.03,y+v.y*l+side.y*s+rise.y*q),z+v.z*l+side.z*s+rise.z*q);
        put(0,len*.35,0,0);put(1,0,b,0);put(2,0,-b*.5,b*.87);put(3,0,-b*.5,-b*.87);put(4,-len,0,0);
      }
      p.needsUpdate=true;sparks.material.opacity=1-a*a*a;
    }
    const d=clamp(age/.86);shards.visible=d<1;
    if(shards.visible){
      const p=shards.geometry.attributes.position;
      for(let i=0;i<SHARDS;i++){
        const w=(i+.8*rand(e.id,i+60))/SHARDS*Math.PI*2,sp=2.1+1.9*rand(e.id,i+70),up=(air?1.2:3.4)+2.6*rand(e.id,i+80);
        const s=(.15+.09*rand(e.id,i+90))*(1-ease((d-.7)/.3)),q=age*(7+6*rand(e.id,i+95));
        const x=(Math.cos(w)*sp+out.x*1.8)*age,z=(Math.sin(w)*sp+out.z*1.8)*age,y=Math.max(floor+s,(air?0:.4)+up*age-7*age*age);
        turn.set(q+i,q*.7,i);
        for(let j=0;j<4;j++){corner.set(...CHIPS[j]).multiplyScalar(s).applyEuler(turn);p.setXYZ(i*4+j,x+corner.x,y+corner.y,z+corner.z)}
      }
      p.needsUpdate=true;shards.material.opacity=1-ease((d-.75)/.25);
    }
  }};
}

// `size`: 1 for a boss bomb. The list belongs to the encounter; `at` is on the same clock as t.
export function bombBlasts(scene,count,size){
  const pool=Array.from({length:count},()=>blast(scene,size));
  return (t,list)=>{
    for(const p of pool)p.hide();
    for(const e of list){const age=t-e.at;if(age>=0&&age<LIFE)pool[e.id%count].draw(e,age)}
  };
}
