import * as T from './vendor/three.module.min.js';

// Leaves for the planted lip of the cliff beside the Canopy Court entry. Under every crown canopy-rim.js lays a bare,
// flattened dodecahedron, which from the entry paving reads as a cut green slab hanging over the stone. It is baked
// into the bluff with the rock, so it stays exactly as it is; these overlapping, arched leaves are rooted on its own
// faces and droop past its lower edge. One instanced set in the shared forest material. No colliders, no shadows cast.
export const entryLip=(x,z)=>x>26&&x<50&&z>-80&&z<-40;

const SIZE=[4.8,1.05,3.16];   // the slab's scale in canopy-rim.js; its court side is local -z
const mix=T.MathUtils.lerp,clamp=T.MathUtils.clamp;

export function lipLeaves(distant=false){
  const slab=new T.DodecahedronGeometry(1).scale(...SIZE),faces=slab.attributes.position;
  const rows=distant?[[.45,1]]:[[.2,.72],[.5,1],[.8,.58]];   // [along, width]: ovate, drawn to a point
  const count=distant?52:104,grow=distant?1.3:1;
  const P=[],N=[],U=[],C=[],I=[],V=()=>new T.Vector3();
  const n=V(),dir=V(),down=V(),side=V(),up=V(),at=V(),a=V(),b=V(),c=V(),hit=V(),root=V(),ray=new T.Ray();
  const r=V().fromArray(SIZE),last=rows.length*3+1;
  for(let k=0;k<count;k++){
    // Even scatter along the slab, from its upper front face round to its belly.
    const x=1.9*((k*.618034+.31)%1)-.95,ring=Math.sqrt(1-x*x),turn=mix(1,-1.25,(k+.5)/count);
    dir.set(x,ring*Math.sin(turn),-ring*Math.cos(turn));
    ray.direction.copy(dir).multiply(r).normalize();
    for(let i=0;i<faces.count;i+=3){
      a.fromBufferAttribute(faces,i);b.fromBufferAttribute(faces,i+1);c.fromBufferAttribute(faces,i+2);
      if(ray.intersectTriangle(a,b,c,false,hit)){root.copy(hit).multiplyScalar(.98);break}
    }
    const wild=Math.sin(k*12.9+1.3),age=Math.sin(k*5.7+.4);
    n.copy(dir).divide(r).normalize().addScaledVector(dir,.6).normalize();
    // Outward and down, so each row laps over the next and the belly row reaches past the edge.
    down.set(dir.x*.8,-.75,dir.z);down.addScaledVector(n,-down.dot(n)).normalize();
    side.crossVectors(down,n).normalize();
    down.addScaledVector(side,.45*wild).normalize();side.crossVectors(down,n).normalize();
    const long=(1.24+.2*age)*grow,half=long*(.29+.035*wild),base=P.length/3;
    const sun=clamp(.5+.55*dir.y,0,1),leaf=[mix(.028,.17,sun),mix(.17,.43,sun),mix(.04,.034,sun)];
    const put=(s,u,w)=>{
      // Lifts off the slab, then the tip nods; the margins fold up from the rib.
      at.copy(root).addScaledVector(down,long*s).addScaledVector(side,u*half*w+long*.09*wild*Math.sin(Math.PI*s))
        .addScaledVector(n,long*(.5*s-.5*s*s)+(u?half*w*.26:0));
      at.y-=long*.16*s*s;
      const tint=(1+.13*age)*mix(.55,1.1,Math.min(1,s*1.6))*(u?1:1.14);
      P.push(at.x,at.y,at.z);N.push(0,0,0);U.push(.25+.21*u*w,.98-.46*s);
      C.push(leaf[0]*tint*(1+.25*wild),leaf[1]*tint,leaf[2]*tint);
    };
    put(0,0,0);
    for(const [s,w] of rows)for(const u of [-1,0,1])put(s,u,w);
    put(1,0,0);
    const tris=[[0,1,2],[0,2,3],[last-3,last,last-2],[last-2,last,last-1]];
    for(let q=1;q+3<last;q+=3)tris.push([q,q+3,q+4],[q,q+4,q+1],[q+1,q+4,q+5],[q+1,q+5,q+2]);
    for(const t of tris){
      a.fromArray(P,(base+t[0])*3);b.fromArray(P,(base+t[1])*3);c.fromArray(P,(base+t[2])*3);
      up.crossVectors(b.sub(a),c.sub(a));
      if(up.dot(n)<0){up.negate();t.reverse()}   // outside is the front face
      for(const i of t){const o=(base+i)*3;N[o]+=up.x;N[o+1]+=up.y;N[o+2]+=up.z;I.push(base+i)}
    }
    // Rounded light across the whole lip, with half of each leaf's own fold.
    for(let i=0;i<=last;i++){
      const o=(base+i)*3;
      up.fromArray(N,o).normalize().multiplyScalar(.5).addScaledVector(dir,.45);up.y+=.12;
      up.normalize().toArray(N,o);
    }
  }
  slab.dispose();
  const g=new T.BufferGeometry();
  for(const [name,data,size] of [['position',P,3],['normal',N,3],['uv',U,2],['color',C,3]])
    g.setAttribute(name,new T.Float32BufferAttribute(data,size));
  g.setIndex(I);
  return g;
}
