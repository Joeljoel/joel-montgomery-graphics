// v0.328 Canopy carrier wreck effects (view only, no gameplay): world-space debris that leaves the
// carrier and settles on its own, a fixed pool of small fragments, and a cartoon fireball burst.
// Everything lives in one group per station; clear() puts it all back for area exit or reset.
import * as T from './vendor/three.module.min.js';

const G=17,tmpM=new T.Matrix4(),inv=new T.Matrix4(),v3=new T.Vector3(),q1=new T.Quaternion(),q2=new T.Quaternion(),ax=new T.Vector3();
const X=new T.Vector3(1,0,0),Z=new T.Vector3(0,0,1);
const ease=x=>T.MathUtils.smoothstep(x,0,1);
// Up to n vertices of a geometry (local space) plus their centroid, for ground contact and settling.
function samples(geo,n=40){
  const p=geo.attributes.position,step=Math.max(1,Math.floor(p.count/n)),out=[],c=new T.Vector3();
  for(let i=0;i<p.count;i+=step){const v=new T.Vector3().fromBufferAttribute(p,i);out.push(v);c.add(v)}
  return {pts:out,mid:c.multiplyScalar(1/Math.max(1,out.length))};
}
export function wreckFx(parent,groundAt,colors){
  const group=new T.Group();group.name='Carrier wreck';parent.add(group);
  const big=[],dyn=[];
  // Lowest sampled point and centroid height for an object at its current transform.
  function low(o,s){
    o.updateMatrix();let m=Infinity;const e=o.matrix.elements;
    for(const p of s.pts)m=Math.min(m,e[1]*p.x+e[5]*p.y+e[9]*p.z+e[13]);
    const c=s.mid,cy=e[1]*c.x+e[5]*c.y+e[9]*c.z+e[13];
    return [m,cy];
  }
  function track(o,s,v,w,heavy){
    const d={o,s,v:v.clone(),w:w.clone(),heavy,rest:false,age:0};dyn.push(d);return d;
  }
  // Small fragments: shards, bolts, chips and plates in the carrier's palette. Reused oldest-first.
  const geos=[new T.BoxGeometry(.3,.07,.2),new T.CylinderGeometry(.055,.055,.18,8),new T.TetrahedronGeometry(.15),new T.BoxGeometry(.17,.17,.05),new T.TorusGeometry(.09,.03,6,10)];
  const mats=colors.map(c=>new T.MeshStandardMaterial({color:c,roughness:.55,metalness:.15}));
  const pool=Array.from({length:40},(_,i)=>{
    const o=new T.Mesh(geos[i%geos.length],mats[i%mats.length]);o.visible=false;o.castShadow=true;group.add(o);o.updateMatrix();o.matrixAutoUpdate=false;
    o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;
    const pts=[];for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])pts.push(new T.Vector3(x,y,z));
    return {o,s:{pts,mid:new T.Vector3()},d:null,used:-1};
  });
  let stamp=0;
  function spray(n,at,power=1,dir=null){
    for(let i=0;i<n;i++){
      const f=pool.reduce((a,b)=>b.used<a.used?b:a);
      if(f.d){const k=dyn.indexOf(f.d);if(k>=0)dyn.splice(k,1)}
      f.used=++stamp;f.o.visible=true;f.o.matrixAutoUpdate=true;f.o.position.copy(at).add(v3.set((Math.random()-.5)*.6,(Math.random()-.5)*.5,(Math.random()-.5)*.6));
      f.o.rotation.set(Math.random()*6,Math.random()*6,Math.random()*6);f.o.scale.setScalar(.8+Math.random()*.6);
      const a=Math.random()*Math.PI*2,sp=(2+Math.random()*3.2)*power;
      const v=new T.Vector3(Math.cos(a)*sp,(4+Math.random()*4)*Math.min(1.4,power),Math.sin(a)*sp);
      if(dir)v.addScaledVector(dir,2.2*power);
      f.d=track(f.o,f.s,v,new T.Vector3((Math.random()-.5)*14,(Math.random()-.5)*14,(Math.random()-.5)*14),false);
    }
  }
  // Re-home a carrier mesh (and its children) as a free piece with the same world transform.
  function detach(mesh,v,w,dim=.82){
    if(big.length>=12)return; // Five removable panels and seven burst assemblies per carrier.
    mesh.updateWorldMatrix(true,true);group.updateWorldMatrix(true,false);
    const c=mesh.clone(true);
    c.traverse(o=>{if(o.isSprite)o.visible=false;if(o.isMesh){o.material=o.material.clone();if(o.material.color)o.material.color.multiplyScalar(dim);if(o.material.emissive)o.material.emissiveIntensity=0;o.castShadow=true}});
    tmpM.multiplyMatrices(inv.copy(group.matrixWorld).invert(),mesh.matrixWorld);tmpM.decompose(c.position,c.quaternion,c.scale);
    c.visible=true;group.add(c);big.push(c);
    return track(c,samples(mesh.geometry),v,w,true);
  }
  // Cartoon fireball: layered toon balls (yellow core, orange, red rim) that bloom and roll up into
  // dark puffs, a flat ground ring, all over about a second.
  const fire=new T.Group();fire.visible=false;group.add(fire);
  const ballGeo=new T.IcosahedronGeometry(1,1);
  const balls=[[0xfff1a0,0,1.5,0,1.5,0],[0xffd23a,-.9,1.2,.5,1.4,.04],[0xffd23a,.9,1.4,.4,1.3,.06],[0xff8a1e,-1.4,2.2,-.2,1.5,.08],[0xff8a1e,1.3,2.4,.1,1.45,.1],
    [0xff8a1e,0,2.9,.6,1.6,.12],[0xff4a1a,-.5,3.6,-.4,1.2,.18],[0xff4a1a,.7,3.3,-.6,1.1,.2],[0x3c3036,-.8,4.4,0,1.3,.42],[0x3c3036,.9,4.8,.3,1.2,.48],[0x4a4046,0,5.4,-.2,1.5,.55]]
    .map(([c,x,y,z,r,delay])=>{const o=new T.Mesh(ballGeo,new T.MeshBasicMaterial({color:c,transparent:true,depthWrite:false}));o.userData={x,y,z,r,delay,smoke:c<0x500000};fire.add(o);return o});
  const ring=new T.Mesh(new T.RingGeometry(.8,1,40),new T.MeshBasicMaterial({color:0xff9a3a,transparent:true,depthWrite:false,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;fire.add(ring);
  let fireT=-1;
  function burst(at){fire.visible=true;fire.position.copy(at);fireT=0}
  function stepFire(dt){
    if(fireT<0)return;fireT+=dt;
    for(const o of fire.children){
      if(o===ring)continue;const u=o.userData,k=(fireT-u.delay)/(u.smoke?1.1:.75);
      o.visible=k>0&&k<1;if(!o.visible)continue;
      const grow=1-Math.pow(1-Math.min(1,k*2.2),3),shrink=k>.55?1-ease((k-.55)/.45):1;
      o.scale.setScalar(u.r*(.25+.85*grow)*(u.smoke?1:shrink)+.001);
      o.position.set(u.x*(.4+.7*grow),u.y*(.55+.45*grow)+(u.smoke?1.2*k:0),u.z*(.4+.7*grow));
      o.material.opacity=u.smoke?.75*(1-k):1-ease((k-.7)/.3);
    }
    const r=Math.min(1,fireT/.5);ring.visible=fireT<.7;ring.scale.setScalar(.5+6.5*(1-Math.pow(1-r,2)));ring.material.opacity=.8*(1-fireT/.7);ring.position.y=.06;
    if(fireT>1.8){fireT=-1;fire.visible=false}
  }
  function step(dt){
    if(!dt)return;dt=Math.min(dt,1/30);
    stepFire(dt);
    for(let i=dyn.length-1;i>=0;i--){
      const d=dyn[i],o=d.o;d.age+=dt;
      d.v.y-=G*dt;o.position.addScaledVector(d.v,dt);
      const wl=d.w.length();if(wl>1e-4){q1.setFromAxisAngle(ax.copy(d.w).multiplyScalar(1/wl),wl*dt);o.quaternion.premultiply(q1)}
      const g=groundAt(o.position.x,o.position.z);
      if(g<-50||o.position.y<-12){o.visible=false;dyn.splice(i,1);continue}
      let [m,cy]=low(o,d.s);
      if(m<g){
        o.position.y+=g-m;
        if(d.v.y<0)d.v.y*=d.heavy?-.18:-.32;
        d.v.x*=.55;d.v.z*=.55;d.w.multiplyScalar(.5);
        // Tip toward the flattest pose: try small tilts about world X and Z, keep any that lowers
        // the centroid over the contact point. Heavy panels settle; fragments just come to rest.
        if(Math.hypot(d.v.x,d.v.y,d.v.z)<1.4){
          let best=cy-m,pick=null;
          for(const a of [X,Z])for(const s of [-.07,.07]){
            q2.copy(o.quaternion);o.quaternion.premultiply(q1.setFromAxisAngle(a,s));
            const [m2,c2]=low(o,d.s);if(c2-m2<best-.002){best=c2-m2;pick=[a,s]}
            o.quaternion.copy(q2);
          }
          if(pick){o.quaternion.premultiply(q1.setFromAxisAngle(pick[0],pick[1]));[m]=low(o,d.s);o.position.y+=g-m}
          else if(Math.hypot(d.v.x,d.v.y,d.v.z)<.25||d.age>6){d.rest=true;dyn.splice(i,1)}
        }
      }
    }
  }
  // Only the court has a pipe reveal. A loose shell can settle directly
  // over the lens after the explosion. Fade its cloned material while it
  // crosses the sightline, without touching the carrier or the simulation.
  const ray=new T.Vector3(),delta=new T.Vector3(),bound=new T.Sphere();
  let faded=false;
  function clearView({camera,mouth,o}){
    if(!big.length)return;
    const eye=camera.position;
    ray.subVectors(mouth,eye);
    const len=ray.length();
    const near=o.jam>0&&len<39&&len>.001;
    if(!near&&!faded)return;
    const weight=near?ease((39-len)/7)*ease(o.jam/.09):0;
    if(near)ray.multiplyScalar(1/len);
    faded=false;
    for(const piece of big){
      let alpha=1;
      if(near){
        piece.updateWorldMatrix(true,false);
        const geo=piece.geometry;
        if(!geo.boundingSphere)geo.computeBoundingSphere();
        bound.copy(geo.boundingSphere).applyMatrix4(piece.matrixWorld);
        delta.subVectors(bound.center,eye);
        const u=Math.max(0,Math.min(len,delta.dot(ray)));
        const margin=delta.addScaledVector(ray,-u).length()-bound.radius;
        alpha=1-(delta.copy(bound.center).distanceTo(eye)<bound.radius+.25?1:weight)*(1-ease((margin+.24)/(.97+u*.057)));
      }
      const prev=piece.userData.courtAlpha??1;
      if(alpha!==prev){
        piece.userData.courtAlpha=alpha;
        piece.traverse(child=>{
          if(!child.isMesh)return;
          const mat=child.material;
          child.userData.courtFinish??=[mat.opacity,mat.transparent,mat.depthWrite];
          const [max,glass,write]=child.userData.courtFinish;
          mat.opacity=max*alpha;mat.transparent=glass||alpha<1;mat.depthWrite=write&&alpha===1;
          if((prev===1)!==(alpha===1))mat.needsUpdate=true;
        });
      }
      faded||=alpha<1;
    }
  }
  function clear(){
    for(const c of big){group.remove(c);c.traverse(o=>{if(o.isMesh)o.material.dispose()})}
    big.length=0;dyn.length=0;
    for(const f of pool){f.o.visible=false;f.d=null;f.used=-1;f.o.updateMatrix();f.o.matrixAutoUpdate=false}
    fireT=-1;fire.visible=false;
  }
  return {group,detach,spray,burst,step,clear,clearView,get moving(){return dyn.length},get pieces(){return big.length},get fragments(){return pool.filter(f=>f.o.visible).length}};
}
