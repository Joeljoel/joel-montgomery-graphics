import * as T from './vendor/three.module.min.js';

// The low shrub clump behind the north-east boardwalk. The kit Bush is five bare faceted lobes with a few loose
// leaves on top, so close to the walk it reads as stacked green stones. Same five lobes, same loose leaves and same
// distant landing surface; each lobe is now a shaded core under overlapping, arched leaves that hang to the turf.
// Built once at install and merged into the existing planting cell.
const CLUMP=[[98.153,-128.836],[100.312,-128.776],[112,-44.5],[109,-46]];
export const clumpShrub=it=>it.key==='Bush'&&it.src!=='hedge'&&CLUMP.some(([x,z])=>Math.hypot(it.x-x,it.z-z)<.1);

const LOBES=5,LOBE=96,mix=T.MathUtils.lerp,clamp=T.MathUtils.clamp;
const ROWS=[.24,.52,.8],WIDE=[.74,1,.6];   // ovate: full below the middle, drawn to a point
const FLOOR=.07;                            // the kit seats a shrub this far below the turf

export function courtShrub(source){
  const {position,normal,color,_far:landing}=source.attributes;
  const P=[],N=[],C=[],F=[],I=[];
  const v=new T.Vector3(),n=new T.Vector3(),dir=new T.Vector3(),down=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3();
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),hit=new T.Vector3(),bary=new T.Vector3(),ray=new T.Ray();
  const lobes=Array.from({length:LOBES},(_,k)=>{
    const box=new T.Box3(),tone=[0,0,0];
    for(let i=k*LOBE;i<(k+1)*LOBE;i++){
      box.expandByPoint(v.fromBufferAttribute(position,i));
      for(let q=0;q<3;q++)tone[q]+=color.getComponent(i,q)/LOBE;
    }
    return {first:k*LOBE,centre:box.getCenter(new T.Vector3()),r:box.getSize(new T.Vector3()).multiplyScalar(.5),tone};
  });
  const inside=(p,l)=>Math.hypot((p.x-l.centre.x)/l.r.x,(p.y-l.centre.y)/l.r.y,(p.z-l.centre.z)/l.r.z);
  // Where a close point settles on the distant lobe: straight out through the kit facet in front of it.
  const land=(p,l)=>{
    ray.origin.copy(l.centre);ray.direction.copy(p).sub(l.centre).normalize();
    for(let i=l.first;i<l.first+LOBE;i+=3){
      a.fromBufferAttribute(position,i);b.fromBufferAttribute(position,i+1);c.fromBufferAttribute(position,i+2);
      if(!ray.intersectTriangle(a,b,c,false,hit))continue;
      T.Triangle.getBarycoord(hit,a,b,c,bary);
      return [0,1,2].map(q=>bary.x*landing.getComponent(i,q)+bary.y*landing.getComponent(i+1,q)+bary.z*landing.getComponent(i+2,q));
    }
    // A ray along a facet edge can slip through: take the kit corner nearest to it.
    let best=l.first,near=-Infinity;
    for(let i=l.first;i<l.first+LOBE;i++){
      const facing=a.fromBufferAttribute(position,i).sub(l.centre).normalize().dot(ray.direction);
      if(facing>near){near=facing;best=i}
    }
    return [landing.getX(best),landing.getY(best),landing.getZ(best)];
  };
  // Rounded light: mostly the lobe's own dome, partly the whole plant.
  const dome=(out,p,l)=>{
    out.copy(p).sub(l.centre).divide(l.r).normalize();
    return out.addScaledVector(v.set(p.x,p.y+.35,p.z).normalize(),.45).normalize();
  };

  // Shaded cores, a little inside the leaves.
  const at=new T.Vector3();
  for(const l of lobes)for(let i=l.first;i<l.first+LOBE;i++){
    at.fromBufferAttribute(position,i).sub(l.centre).multiplyScalar(.86).add(l.centre);
    dome(n,at,l);
    P.push(at.x,at.y,at.z);N.push(n.x,n.y,n.z);
    F.push(landing.getX(i),landing.getY(i),landing.getZ(i));
    const shade=mix(.34,.62,clamp(at.y,0,1));
    C.push(l.tone[0]*shade,l.tone[1]*shade,l.tone[2]*shade);
    I.push(I.length);
  }

  const leaf=(l,k,seed)=>{
    // Even spiral from the crown of the lobe to its skirt.
    const y=.93-1.42*(k+.5)/l.count,ring=Math.sqrt(Math.max(0,1-y*y)),turn=k*2.39996+seed*1.7;
    dir.set(Math.cos(turn)*ring,y,Math.sin(turn)*ring);
    const root=dir.clone().multiply(l.r).multiplyScalar(.9).add(l.centre);
    if(root.y<FLOOR-.02||lobes.some(o=>o!==l&&inside(root,o)<.84))return;
    const wild=Math.sin(k*12.9+seed*7.3),age=Math.sin(k*5.7+seed*3.1);
    n.copy(dir).divide(l.r).normalize();
    // Leaves run outward and down from the crown, so each row laps over the next.
    down.set(dir.x,-.35-ring*.5,dir.z).addScaledVector(n,-down.dot(n)).normalize();
    side.crossVectors(down,n).normalize();
    down.addScaledVector(side,.42*wild).normalize();side.crossVectors(down,n).normalize();
    const size=Math.cbrt(l.r.x*l.r.y*l.r.z),long=(.62+.09*age)*Math.min(.62,.3+size*.6)*1.22,half=long*(.3+.035*wild);
    const base=P.length/3,sun=clamp(n.y*.65+.35,0,1)*clamp(.45+root.y*.7,0,1);
    const put=(s,u,w)=>{
      // Lifts off the lobe, then the tip nods; the margins fold up from the rib.
      const rise=long*(.52*s-.62*s*s)+(u?half*w*.3:0);
      at.copy(root).addScaledVector(down,long*s).addScaledVector(side,u*half*w+long*.09*wild*Math.sin(Math.PI*s)).addScaledVector(n,rise);
      at.y=Math.max(at.y,FLOOR+.015*(1+u));
      P.push(at.x,at.y,at.z);F.push(...land(at,l));N.push(0,0,0);
      const tint=(1+.13*age)*mix(.5,1.12,Math.min(1,s*1.7))*(u?1:1.22);
      const warm=[.105,.35,.032];
      for(let q=0;q<3;q++)C.push(mix(l.tone[q]*1.12,warm[q],.12+.55*sun)*tint*(q?1:1+.18*wild));
    };
    put(0,0,0);
    ROWS.forEach((s,r)=>{for(const u of [-1,0,1])put(s,u,WIDE[r])});
    put(1,0,0);
    const tris=[[0,1,2],[0,2,3]];
    for(let r=0;r<2;r++){const q=1+r*3;tris.push([q,q+3,q+4],[q,q+4,q+1],[q+1,q+4,q+5],[q+1,q+5,q+2])}
    tris.push([7,10,8],[8,10,9]);
    const get=(o,i)=>o.fromArray(P,(base+i)*3);
    for(const t of tris){
      get(a,t[0]);get(b,t[1]);get(c,t[2]);
      up.crossVectors(b.sub(a),c.sub(a));
      if(up.dot(n)<0){up.negate();t.reverse()}   // outside is the front face
      for(const i of t){const o=(base+i)*3;N[o]+=up.x;N[o+1]+=up.y;N[o+2]+=up.z;I.push(base+i)}
    }
    for(let i=0;i<11;i++){
      const o=(base+i)*3;up.fromArray(N,o).normalize();get(at,i);dome(hit,at,l);
      up.multiplyScalar(.5).addScaledVector(hit,.5).normalize().toArray(N,o);
    }
  };
  lobes.forEach((l,seed)=>{
    l.count=seed?27:44;
    for(let k=0;k<l.count;k++)leaf(l,k,seed);
  });

  // The kit's own loose leaves stay exactly where they were.
  const shift=P.length/3-LOBES*LOBE;
  for(let i=LOBES*LOBE;i<position.count;i++)for(let q=0;q<3;q++){
    P.push(position.getComponent(i,q));N.push(normal.getComponent(i,q));C.push(color.getComponent(i,q));F.push(landing.getComponent(i,q));
  }
  for(let i=0;i<source.index.count;i++){const q=source.index.getX(i);if(q>=LOBES*LOBE)I.push(q+shift)}
  const g=new T.BufferGeometry();
  for(const [name,data] of [['position',P],['normal',N],['color',C],['_far',F]])g.setAttribute(name,new T.Float32BufferAttribute(data,3));
  g.setIndex(I);
  return g;
}
