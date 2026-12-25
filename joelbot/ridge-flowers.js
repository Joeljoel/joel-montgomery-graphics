import * as T from './vendor/three.module.min.js';

// Hibiscus on the striped terrace behind the Sun Wheel. The clumps were bare twenty-sided lumps: long ones for leaves,
// round ones for flowers. Each clump keeps its root, leaf directions, leaf tips, flower places and pigments, as arching
// folded leaves, curved stems and five-petalled flowers. Static, visual only, in the plaza walls' own material.
const mix=T.MathUtils.lerp,UP=new T.Vector3(0,1,0);
const GREENS=[0x126745,0x3d8d37,0x77ad38,0x94bb38];
const PAINT=[{petal:0xf15d2f,throat:0x8f1c22,edge:0xff8a4a},{petal:0xffb627,throat:0xd2431c,edge:0xffd25c}];

// clumps: [{x,y,z,r,leaves:[s,...],flowers:[[x,z],...]}] in the order the terrace seed made them.
export function ridgeFlowerGeometry(clumps,focus){
  const P=[],N=[],C=[],I=[],tone=new T.Color(),other=new T.Color();
  const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const put=(p,n,c,shade=1)=>P.push(p.x,p.y,p.z)&&N.push(n.x,n.y,n.z)&&C.push(c.r*shade,c.g*shade,c.b*shade);
  // Both faces are modelled, because the plaza material is single sided. The back is a little darker.
  function twoSided(points,normals,colors,tris,back){
    for(const s of [1,back]){
      const base=P.length/3;
      points.forEach((p,i)=>put(p,normals[i],colors[i],s));
      for(const [a,b,c] of tris)I.push(...(s===1?[base+a,base+b,base+c]:[base+a,base+c,base+b]));
    }
  }
  function tube(path,r0,r1,color,sides=4){
    const base=P.length/3,m=path.length;
    path.forEach((p,i)=>{
      const t=V().subVectors(path[Math.min(m-1,i+1)],path[Math.max(0,i-1)]).normalize();
      const u=V().crossVectors(t,Math.abs(t.y)>.9?V(1,0,0):UP).normalize(),v=V().crossVectors(t,u);
      const r=mix(r0,r1,i/(m-1));
      for(let k=0;k<sides;k++){
        const a=k/sides*Math.PI*2,n=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a));
        put(p.clone().addScaledVector(n,r),n,color,mix(.7,1.1,i/(m-1)));
      }
    });
    for(let i=1;i<m;i++)for(let k=0;k<sides;k++){
      const a=base+(i-1)*sides+k,b=base+(i-1)*sides+(k+1)%sides;
      I.push(a,b,a+sides,b,b+sides,a+sides);
    }
  }
  // One arching leaf from root to tip, folded down its rib and widest before the middle.
  function leaf(root,tip,half,color,phase){
    const reach=V(tip.x-root.x,0,tip.z-root.z),rise=tip.y-root.y;
    const knee=root.clone().addScaledVector(reach,.36).addScaledVector(UP,rise*.6+.13*reach.length());
    const curve=new T.QuadraticBezierCurve3(root,knee,tip);
    const across=V().crossVectors(UP,reach).normalize();
    const pts=[],nor=[],col=[],tris=[],rows=[[0,.0],[.18,.55],[.42,1],[.7,.74],[1,0]];
    tone.setHex(color);
    rows.forEach(([t,w],i)=>{
      const p=curve.getPoint(t),run=curve.getTangent(t),n=V().crossVectors(run,across).normalize();
      if(n.y<0)n.negate();
      for(const e of w?[-1,0,1]:[0]){
        const wave=e?.3+.12*Math.sin(phase+i*2.1+e):0;
        pts.push(p.clone().addScaledVector(across,e*w*half).addScaledVector(n,wave*w*half));
        nor.push(n.clone().addScaledVector(across,-.45*e).normalize());
        col.push(tone.clone().multiplyScalar(mix(.52,1.12,t)*(e?.94:1.16)));
      }
    });
    // Rows hold 1,3,3,3,1 points. Wound so the upper face is the front.
    tris.push([0,2,1],[0,3,2]);
    for(const a of [1,4])for(const j of [0,1])tris.push([a+j,a+j+1,a+j+3],[a+j+1,a+j+4,a+j+3]);
    tris.push([7,8,10],[8,9,10]);
    // Make the winding agree with the upper normals whichever way the leaf runs.
    const [a,b,c]=tris[4],f=V().crossVectors(pts[b].clone().sub(pts[a]),pts[c].clone().sub(pts[a]));
    const [d,e,g]=tris[0],h=V().crossVectors(pts[e].clone().sub(pts[d]),pts[g].clone().sub(pts[d]));
    const body=f.dot(nor[a])<0,foot=h.dot(nor[2])<0;
    twoSided(pts,nor,col,tris.map((q,i)=>(i<2?foot:body)?[q[0],q[2],q[1]]:q),.66);
  }
  function flower(at,axis,R,paint,spin){
    const u=V().crossVectors(UP,axis).normalize(),v=V().crossVectors(axis,u);
    const petal=new T.Color(paint.petal),throat=new T.Color(paint.throat),edge=new T.Color(paint.edge);
    const place=(a,out,side,h)=>{
      const c=Math.cos(a),s=Math.sin(a);
      return at.clone().addScaledVector(u,R*(out*c-side*s)).addScaledVector(v,R*(out*s+side*c)).addScaledVector(axis,R*h);
    };
    for(let k=0;k<5;k++){
      const a=spin+k*Math.PI*.4,pts=[place(a,.03,0,0)],nor=[axis.clone()],col=[throat.clone()];
      // [distance out, half width, cup height, throat share, light]. The lip rolls back and one edge laps the next petal.
      [[.3,.19,.17,.62,.9],[.72,.47,.33,0,1],[.97,.3,.27,0,1]].forEach(([out,w,h,deep,light],i)=>{
        for(const e of [-1,0,1]){
          const ruffle=e?(i?.07*e+.05*Math.sin(k*2.3+i*1.9+e):.03):-.03*i;
          const p=place(a,out+(i===2&&!e?.07:0),e*w,h+ruffle);
          pts.push(p);
          const away=p.clone().sub(at);away.addScaledVector(axis,-away.dot(axis)).normalize();
          nor.push(axis.clone().addScaledVector(away,i===2?.35:-.25).addScaledVector(v.clone().multiplyScalar(Math.cos(a)).addScaledVector(u,-Math.sin(a)),e*-.25).normalize());
          col.push(petal.clone().lerp(i===2?edge:throat,i===2?.7:deep*(e?.8:1)).multiplyScalar(light*(e||!i?1:.9)));
        }
      });
      const tris=[[0,1,2],[0,2,3]];
      for(const q of [1,4])for(const j of [0,1])tris.push([q+j,q+j+3,q+j+1],[q+j+1,q+j+3,q+j+4]);
      twoSided(pts,nor,col,tris,.72);
    }
    // The long hibiscus column, tipped with pollen, and the green cup behind.
    other.setHex(0xffd76a);
    const tip=at.clone().addScaledVector(axis,R*.78).addScaledVector(UP,R*.06);
    tube([at.clone(),tip],R*.055,R*.04,other);
    other.setHex(paint===PAINT[0]?0xffe07a:0xe8521f);
    const base=P.length/3,k=R*.1;
    for(const d of [u,v,u.clone().negate(),v.clone().negate(),axis,axis.clone().negate()])put(tip.clone().addScaledVector(d,k),d,other);
    for(let j=0;j<4;j++)I.push(base+j,base+(j+1)%4,base+4,base+(j+1)%4,base+j,base+5);
    other.setHex(0x3d8d37);
    tube([at.clone().addScaledVector(axis,-R*.2),at.clone().addScaledVector(axis,R*.12)],R*.05,R*.2,other,5);
  }
  clumps.forEach((q,s)=>{
    const {x,y,z,r}=q,root=V(x,y,z);
    q.leaves.forEach((size,i)=>{
      const a=i*2.4,tilt=.5+i*.09,dir=V(Math.sin(a),0,Math.cos(a));
      const tip=root.clone().addScaledVector(dir,size*(.48+.72*Math.sin(tilt)));tip.y+=size*(.32+.72*Math.cos(tilt));
      leaf(root.clone().addScaledVector(dir,.07*size),tip,.29*size,GREENS[i%4],i+s);
    });
    // Short leaves close the heart, where the old lumps met.
    for(let i=0;i<5;i++){
      const a=i*1.257+s,dir=V(Math.sin(a),0,Math.cos(a));
      leaf(root.clone().addScaledVector(dir,.04*r),root.clone().addScaledVector(dir,.44*r).setY(y+(.5+.05*(i%3))*r),.17*r,GREENS[1+i%3],i*3+s);
    }
    // The seed can drop two flowers on one spot. Part them just enough to read as separate blooms.
    const heads=q.flowers.map(([X,Z])=>V(X,0,Z));
    for(let n=0;n<12;n++)for(let i=0;i<heads.length;i++)for(let j=0;j<i;j++){
      const d=heads[i].clone().sub(heads[j]),l=d.length()||1e-3,gap=.52*r-l;
      if(gap>0){d.multiplyScalar(gap/l/2);heads[i].add(d);heads[j].sub(d)}
    }
    const face=V(focus.x-x,0,focus.z-z).normalize();
    heads.forEach((h,i)=>{
      h.y=y+(.84+.09*Math.sin(i*2.4+s))*r;
      const out=V(h.x-x,0,h.z-z).divideScalar(r),axis=face.clone().multiplyScalar(.75).addScaledVector(out,.9).addScaledVector(UP,.55).normalize();
      const R=.27*r*(1+.08*Math.sin(i*1.7+s)),neck=h.clone().addScaledVector(axis,-.18*R);
      const foot=root.clone().addScaledVector(out,.12*r);
      const stem=new T.CubicBezierCurve3(foot,foot.clone().addScaledVector(UP,.45*r),neck.clone().addScaledVector(axis,-.22*r).addScaledVector(UP,-.12*r),neck);
      other.setHex(0x3d8d37);tube(stem.getPoints(4),.022*r,.014*r,other);
      flower(h,axis,R,PAINT[i%2?1:0],i*1.3+s);
      if(i<2){
        // A furled bud on a side shoot.
        const fork=stem.getPoint(.55),b=fork.clone().addScaledVector(out,.22*r).addScaledVector(UP,.3*r).addScaledVector(face,.1*r);
        other.setHex(0x3d8d37);tube([fork,b],.012*r,.01*r,other,3);
        const lean=b.clone().sub(fork).normalize();
        tube([b,b.clone().addScaledVector(lean,.06*r)],.012*r,.045*r,other,5);
        other.setHex(PAINT[i%2?1:0].petal);
        tube([b.clone().addScaledVector(lean,.055*r),b.clone().addScaledVector(lean,.17*r)],.042*r,.004*r,other,5);
      }
    });
  });
  const geo=new T.BufferGeometry();
  for(const [name,data] of [['position',P],['normal',N],['color',C]])geo.setAttribute(name,new T.Float32BufferAttribute(data,3));
  geo.setIndex(I);geo.computeBoundingBox();geo.computeBoundingSphere();
  return geo;
}

// The two ends of the terrace are culled apart, so either view draws one batch.
export function ridgeFlowers(parent,clumps,walls){
  const middle=-92,focus={x:-23,z:middle};
  for(const [name,set] of [['north',clumps.filter(c=>c.z<middle)],['south',clumps.filter(c=>c.z>=middle)]]){
    if(!set.length)continue;
    const mesh=new T.Mesh(ridgeFlowerGeometry(set,focus),walls.material);
    mesh.name='Sun Wheel ridge flowers '+name;
    mesh.castShadow=walls.castShadow;mesh.receiveShadow=walls.receiveShadow;
    parent.add(mesh);
  }
}
