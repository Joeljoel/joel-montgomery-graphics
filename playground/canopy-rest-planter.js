import * as T from './vendor/three.module.min.js';

// The timber box round the rest pavilion's shade tree. The kit's rim is eight flat boards on a plain skirt. This keeps
// the kit's skirt boards and soil bed, and swaps the rim for a rounded cap, a paler inner seat board and a dark liner
// that meets the earth, over corner posts and rails. It stays in the pavilion mesh and its cedar atlas, so there is no
// extra draw, and inside the 3.6 m by .48 m block that the collider already uses.
const X=103.9,Z=-72.1,H=24.2;            // planter centre and deck height, as in restPavilion()
const RIM=[3024,3168],TRIS=3434,VERTS=6860;   // kit rim triangles; anything else is a different bake
const LIGHT=8,CAP=[9,12,9,12],SEAT=[1,4,3,6],FRAME=9,POST=11,EARTH=14,IRON=15;

export function restPlanter(source){
  const a=source.attributes;
  if(source.index?.count!==3*TRIS||a.position?.count!==VERTS||!a.normal||!a.uv)return source;
  const P=[],N=[],U=[],I=[];
  // Side k faces out along n; s runs along the side.
  const side=k=>{const c=[1,0,-1,0][k],d=[0,1,0,-1][k];return (out,s,y)=>[X+c*out-d*s,H+y,Z+d*out+c*s]};
  const turn=(k,out,s,y)=>{const c=[1,0,-1,0][k],d=[0,1,0,-1][k];return [c*out-d*s,y,d*out+c*s]};
  const uv=(u,band,f)=>[u,(band+.08+.84*f)/16];
  function face(points,normals,uvs){
    const first=P.length/3,[p,q,r]=points.map(v=>new T.Vector3(...v));
    points.forEach((v,i)=>{P.push(...v);N.push(...(normals[i]||normals[0]));U.push(...uvs[i])});
    const flip=q.sub(p).cross(r.sub(p)).dot(new T.Vector3(...normals[0]))<0;
    for(let i=2;i<points.length;i++)I.push(first,first+(flip?i:i-1),first+(flip?i-1:i));
  }
  // Mitred moulding: [half width, height] from the outside underneath, over the top and in. Soft bends share normals.
  function moulding(profile,bands){
    const seg=profile.slice(1).map(([h,y],i)=>{const dh=h-profile[i][0],dy=y-profile[i][1],L=Math.hypot(dh,dy);return [dy/L,-dh/L,L]});
    const total=seg.reduce((n,v)=>n+v[2],0);
    const soft=(p,q)=>{
      if(!q||p[0]*q[0]+p[1]*q[1]<.5)return p;
      const x=p[0]+q[0],y=p[1]+q[1],L=Math.hypot(x,y);return [x/L,y/L];
    };
    for(let k=0;k<4;k++){
      const at=side(k),band=bands[k]??bands[0];let run=0;
      seg.forEach((n,i)=>{
        const [h0,y0]=profile[i],[h1,y1]=profile[i+1],f=run/total,g=(run+=n[2])/total;
        const n0=soft(n,seg[i-1]),n1=soft(n,seg[i+1]),A=turn(k,n0[0],0,n0[1]),B=turn(k,n1[0],0,n1[1]);
        face([at(h0,-h0,y0),at(h0,h0,y0),at(h1,h1,y1),at(h1,-h1,y1)],[A,A,B,B],
          [uv(.5-h0/3.8,band,f),uv(.5+h0/3.8,band,f),uv(.5+h1/3.8,band,g),uv(.5-h1/3.8,band,g)]);
      });
    }
  }
  moulding([[1.7,.395],[1.785,.395],[1.8,.41],[1.8,.446],[1.791,.466],[1.768,.476],[1.502,.476],[1.49,.466],[1.49,.44]],CAP);
  moulding([[1.49,.44],[1.47,.44]],[EARTH]);
  moulding([[1.47,.44],[1.47,.466],[1.458,.476],[1.15,.476],[1.122,.468],[1.106,.45]],SEAT);
  moulding([[1.106,.45],[1.062,.45],[1.05,.442],[1.05,.4]],[POST]);
  // Plinth and head rail hold the skirt boards.
  moulding([[1.755,0],[1.755,.068],[1.74,.082],[1.705,.082]],[FRAME]);
  moulding([[1.705,.315],[1.742,.315],[1.755,.327],[1.755,.396]],[FRAME]);

  for(let k=0;k<4;k++){
    const at=side(k),n=(o,s,y=0)=>turn(k,o,s,y);
    // Dark backing, so the lawn below does not show through the skirt joints.
    face([at(1.645,-1.645,0),at(1.645,1.645,0),at(1.645,1.645,.4),at(1.645,-1.645,.4)],[n(1,0)],
      [uv(.05,EARTH,0),uv(.95,EARTH,0),uv(.95,EARTH,1),uv(.05,EARTH,1)]);
    // Centre stile over the middle joint.
    for(const [o0,s0,o1,s1,no,ns] of [[1.705,-.065,1.745,-.055,.24,-.97],[1.745,-.055,1.745,.055,1,0],[1.745,.055,1.705,.065,.24,.97]])
      face([at(o0,s0,.08),at(o1,s1,.08),at(o1,s1,.318),at(o0,s0,.318)],[n(no,ns)],
        [uv(.4,FRAME,.5+4*s0),uv(.4,FRAME,.5+4*s1),uv(.47,FRAME,.5+4*s1),uv(.47,FRAME,.5+4*s0)]);
    // Corner post with an eased arris. Each side draws its own face, the near return and one corner.
    const e=1.775,b=1.595,c=.022,r=Math.SQRT1_2;
    const post=(p,q,m,f,g)=>face([at(...p,0),at(...q,0),at(...q,.396),at(...p,.396)],[m],
      [uv(.1+.2*k,POST,f),uv(.1+.2*k,POST,g),uv(.21+.2*k,POST,g),uv(.21+.2*k,POST,f)]);
    post([e,b],[e,e-c],n(1,0),0,.8);post([e,e-c],[e-c,e],n(r,r),.8,1);post([e,-b],[e,c-e],n(1,0),0,.8);
    post([1.7,b],[e,b],n(0,-1),0,.3);post([1.7,-b],[e,-b],n(0,1),0,.3);
    // Iron bolt heads.
    for(const s of [-1.68,1.68])for(const y of [.1,.3]){
      const rim=Array.from({length:6},(_,i)=>[s+.019*Math.cos(i*Math.PI/3),y+.019*Math.sin(i*Math.PI/3)]);
      face(rim.map(([u,v])=>at(e+.004,u,v)),[n(1,0)],rim.map(([u,v])=>uv(.5+u-s,IRON,.5+8*(v-y))));
    }
    // A butterfly key ties each cap mitre.
    const m=1.638,key=(l,w)=>at(m+r*(w+l),m+r*(w-l),.48);
    for(const d of [-1,1])face([key(0,-.02),key(0,.02),key(d*.1,.048),key(d*.1,-.048)],[[0,1,0]],
      [uv(.5,LIGHT,.3),uv(.5,LIGHT,.7),uv(.5+d*.03,LIGHT,.95),uv(.5+d*.03,LIGHT,.05)]);
    // Earth packed unevenly against the liner, running out on the kit's bed.
    const steps=10,bed=[];
    for(let i=0;i<=steps;i++){
      const t=2*i/steps-1,end=i===0||i===steps,j=end?0:Math.sin(7.3*i+2.9*k),q=end?0:Math.sin(4.1*i+5.7*k+1);
      bed.push([at(1.052,1.052*t,.43+.007*j),at(.88+.05*q,(.88+(end?0:.05*q))*t,.402)]);
    }
    for(let i=0;i<steps;i++){
      const [p,q]=bed[i],[v,w]=bed[i+1],u=.1+.08*i;
      face([p,v,w,q],[n(-.16,0,.987)],[uv(u,EARTH,.2),uv(u+.08,EARTH,.2),uv(u+.08,EARTH,.8),uv(u,EARTH,.8)]);
    }
  }

  // Join on to the kit mesh, leaving out its flat rim.
  const g=new T.BufferGeometry(),keep=a.position.count;
  for(const [name,own,size] of [['position',P,3],['normal',N,3],['uv',U,2]]){
    const out=new Float32Array(keep*size+own.length);
    for(let i=0;i<keep;i++)for(let c=0;c<size;c++)out[i*size+c]=a[name].getComponent(i,c);
    out.set(own,keep*size);g.setAttribute(name,new T.BufferAttribute(out,size));
  }
  const index=[];
  for(let i=0;i<source.index.count;i++)if(i<3*RIM[0]||i>=3*RIM[1])index.push(source.index.getX(i));
  for(const i of I)index.push(i+keep);
  g.setIndex(index);g.computeBoundingBox();g.computeBoundingSphere();
  return g;
}
