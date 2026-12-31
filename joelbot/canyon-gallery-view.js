// The Shootin' Gallery booth. One static mesh, six mechanical targets and one
// batch of bulbs. canyon-gallery.js owns every position, hit and timer.
import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.1609.0-dev';

import {dressShop} from './canyon-finishes.js';
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
// Hinged plates drop, bounce once and stay down. The disc turns its star to
// the front, the wheel spins out and the hat hops. raise runs them back up.
export function targetPose(id,dead,age,FALL=.62,RAISE=.5){
  const up=dead?0:1-smooth(age/RAISE),t=dead?Math.min(1,age/FALL):1,k=dead?1:up;
  if(id==='disc'){
    const s=dead?Math.min(1,age/1.5):1,swing=dead?.62*Math.exp(-2.6*age)*Math.sin(7.5*age):0;
    return {x:-swing,y:Math.PI*(dead?5*(1-(1-s)**3):k),z:0,dy:0};
  }
  if(id==='wheel'){
    const s=dead?Math.min(1,age/2.6):1;
    return {x:0,y:0,z:-k*(dead?Math.PI*5.25*(1-(1-s)**3):Math.PI*1.25),dy:0};
  }
  if(id==='hat'){
    const s=dead?Math.min(1,age/.7):1;
    return {x:-.5*k*smooth(s),y:dead?Math.PI*2*smooth(s):0,z:.52*k*smooth(s),dy:dead?2.6*s*(1-s)*.42-.03*smooth(s):-.03*k};
  }
  const drop=t<.62?(t/.62)**2:1-.12*Math.sin(Math.PI*(t-.62)/.38);
  return {x:-1.5*(dead?drop:up),y:0,z:0,dy:0};
}
// Bulbs: one in each target, six over the counter and a run along the crest.
export function bulbSpots(crest){
  const score=Array.from({length:6},(_,i)=>[(i-2.5)*.7,3.55,.235]);
  const marquee=Array.from({length:17},(_,i)=>{const u=(i-8)*.4;return [u,crest(u)-.1,.3]});
  return {score,marquee};
}
// The colours and two shapes of the secret-item burst, out in the park.
const PAPER=[0xffe28c,0xfd94dd,0xfffdf0,0x73eced,0xffd673];
export function confetti(i,t){
  const n=q=>{const v=Math.sin(i*127.1+q*311.7)*43758.5453;return v-Math.floor(v)};
  const side=i>>1&1?1:-1,a=t-.16*n(1);
  if(a<=0)return null;
  const burst=(1-Math.exp(-2.7*a))/2.7,drift=.16*Math.sin(3.1*a+i);
  const u=side*3.76+burst*(-side*(1.2+5.4*n(2)))+drift,v=.42+burst*(1.6+4.6*n(3));
  const y=1.62+burst*(5.2+4.6*n(4))-1.05*a*a/(1+.62*a);
  const floor=v<2.31?.36:.025,rest=y<floor;
  return {u,v,y:Math.max(floor,y),size:(.075+.05*n(5))*(1-smooth((a-2.35)/.6)),
    x:rest?Math.PI/2:a*(4+5*n(6)),z:rest?i:a*(2+4*n(7)),color:PAPER[i%5]};
}

export function canyonGallery(live,d){
  const G=d.canyon.gallery;if(!G)return null;
  const root=new T.Group(),parts=new Map();root.name='Shootin gallery';
  root.position.set(G.site.x,d.orange.pad.h,G.site.z);root.rotation.y=G.site.yaw;
  const {crest}=globalThis.CanyonGallery,{score,marquee}=bulbSpots(crest);
  const pose=new T.Object3D(),spot=new T.Vector3(),color=new T.Color();
  const count=G.targets.length+score.length+marquee.length;
  const bulbs=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({toneMapped:false}),count);
  const star=new T.Shape();
  for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?.34:1;star[i?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a))}
  const paper=[new T.ShapeGeometry(star),new T.PlaneGeometry(1.04,2)].map(g=>{
    const m=new T.InstancedMesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}),40);
    m.name='Gallery confetti';m.visible=false;m.boundingSphere=new T.Sphere(new T.Vector3(0,3,2),9);root.add(m);return m;
  });
  bulbs.name='Gallery bulbs';bulbs.boundingSphere=new T.Sphere(new T.Vector3(0,4,-1),5.5);root.add(bulbs);
  const calm=globalThis.matchMedia?.('(prefers-reduced-motion:reduce)');
  let mounted=false;
  const done=parkAsset('CanyonGallery',asset=>{
    for(const t of G.targets){
      const o=asset.getObjectByName('Target_'+t.id);
      if(!o)throw Error('Gallery target missing: '+t.id);
      o.rotation.order='YXZ';parts.set(t.id,o);
    }
    asset.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});
    dressShop(T,asset,'Gallery');
    root.add(asset);live.add(root);mounted=true;
  },'92af429fb1c9').then(()=>{
    // As for the town: no art, no invisible walls and nothing to shoot at.
    for(const b of G.solids)b.broken=!mounted;
    G.ready=mounted;
  });
  function bulb(i,x,y,z,size,hex,glow=1){
    pose.position.set(x,y,z);pose.rotation.set(0,0,0);pose.scale.setScalar(size);pose.updateMatrix();
    bulbs.setMatrixAt(i,pose.matrix);bulbs.setColorAt(i,color.setHex(hex).multiplyScalar(glow));
  }
  let last='';
  function draw(time,player){
    if(!mounted)return;
    const active=G.cheer!==null,moving=active||G.targets.some(t=>t.age<3);
    // The idle bulbs breathe at a few steps a second. Skip untouched frames.
    const far=player&&Math.hypot(player.x-d.origin-G.site.x,player.z-G.site.z)>60;
    const key=moving?null:G.down+':'+(far?'far':Math.floor(time*8));
    if(key&&key===last)return;last=key;
    G.targets.forEach((t,i)=>{
      const o=parts.get(t.id),q=targetPose(t.id,t.dead,t.age,G.FALL,G.RAISE);
      o.rotation.set(q.x,q.y,q.z);o.position.y=t.pivot+q.dy;o.updateMatrix();
      spot.set(...t.bulb);
      // The disc carries a second bulb seat on its star side.
      if(t.id==='disc'&&Math.cos(q.y)<0)spot.z*=-1;
      spot.applyMatrix4(o.matrix);
      const wait=.86+.14*Math.sin(time*3.2+i*1.1);
      bulb(i,spot.x,spot.y,spot.z,t.dead?.062:.05,t.dead?0x7dffd2:0xff8a2b,t.dead?1:wait);
      const [u,y,v]=score[i];bulb(6+i,u,y,v,t.dead?.105:.09,t.dead?0xffe48a:0x5a3826);
    });
    marquee.forEach(([u,y,v],i)=>{
      const lit=active?(i+Math.floor(G.cheer*9))%3!==0:true;
      bulb(12+i,u,y,v,.062,lit?0xffd98a:0x7a4a28);
    });
    bulbs.instanceMatrix.needsUpdate=bulbs.instanceColor.needsUpdate=true;
    const show=active&&!calm?.matches;
    paper.forEach((m,k)=>{
      m.visible=show;if(!show)return;
      m.count=0;
      for(let j=0;j<40;j++){
        const c=confetti(j*2+k,G.cheer);if(!c||c.size<.004)continue;
        pose.position.set(c.u,c.y,c.v);pose.rotation.set(c.x,0,c.z);pose.scale.setScalar(c.size*(k?.62:1));pose.updateMatrix();
        m.setColorAt(m.count,color.setHex(c.color));m.setMatrixAt(m.count++,pose.matrix);
      }
      m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;
    });
  }
  draw.ready=done;draw.root=root;draw.parts=parts;
  return draw;
}
