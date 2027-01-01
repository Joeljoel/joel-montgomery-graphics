import * as T from './vendor/three.module.min.js';
// Draws the Battery Pond islands, their underwater banks, the pond floor and what grows on it.
// greybox.js owns every height: pondIslePlan() for the islands and reeds.bed for the floor.
const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
// Linear colours, taken from the authored model where it has them.
const STONE=[.5,.3,.14],TURF=[.22,.33,.05],WET=[.33,.2,.1],MOSS=[.09,.19,.045],SILT=[.2,.18,.1];
const SHAFT={x:-62,z:-92,r:13.42};
const wave=(x,z)=>.5+.27*Math.sin(.83*x+.41*z+.6)+.23*Math.sin(1.07*z-.62*x+2.1);

// Static local island plan envelope: keep original ordered exact tests and
// omit only plans whose bounding squares cannot touch this cell.
function nearestCells(isles){
  const cell=4,eps=1e-8;
  if(!isles.length||isles.some(s=>![s.x,s.z,s.radius].every(Number.isFinite)||s.radius<0))return ()=>isles;
  const x0=Math.floor(Math.min(...isles.map(s=>s.x-1.7*s.radius-eps))/cell),x1=Math.floor(Math.max(...isles.map(s=>s.x+1.7*s.radius+eps))/cell);
  const z0=Math.floor(Math.min(...isles.map(s=>s.z-1.7*s.radius-eps))/cell),z1=Math.floor(Math.max(...isles.map(s=>s.z+1.7*s.radius+eps))/cell),W=x1-x0+1,H=z1-z0+1;
  if(W*H>10000)return ()=>isles;
  const grid=Array.from({length:W*H},()=>[]),empty=[];
  for(const s of isles)for(let z=Math.floor((s.z-1.7*s.radius-eps)/cell);z<=Math.floor((s.z+1.7*s.radius+eps)/cell);z++)
    for(let x=Math.floor((s.x-1.7*s.radius-eps)/cell);x<=Math.floor((s.x+1.7*s.radius+eps)/cell);x++)grid[(z-z0)*W+x-x0].push(s);
  return (x,z)=>{const i=Math.floor(x/cell)-x0,j=Math.floor(z/cell)-z0;return !Number.isFinite(i)||!Number.isFinite(j)?isles:i<0||i>=W||j<0||j>=H?empty:grid[j*W+i]};
}
function nearest(isles,x,z){
  let best=null,edge=1.5;
  for(const s of isles){
    const dx=x-s.x,dz=z-s.z;if(Math.abs(dx)>1.7*s.radius||Math.abs(dz)>1.7*s.radius)continue;
    const a=Math.atan2(dz,dx),k=Math.hypot(dx,dz)/s.base(a);
    if(k<edge){edge=k;best={s,a,k}}
  }
  return best;
}
// The middle and anything well offshore hold still. The rim follows the new outline.
function slide(candidates,p,i){
  const x=p.getX(i),z=p.getZ(i),hit=nearest(candidates(x,z),x,z);if(!hit)return null;
  const {s,a,k}=hit,w=k<1?smooth((k-.3)/.7):1-smooth((k-1.12)/.38),f=1+(s.bend(a)-1)*w;
  p.setX(i,s.x+(x-s.x)*f);p.setZ(i,s.z+(z-s.z)*f);
  return s;
}
// Static pond meshes only. r160 scans positions twice for the sphere and
// again for the box. Share the box pass, then use the same centre and
// maximum squared distance, including unused vertices and Float32 rounding.
export async function pondBounds(g,p,needed,work){
  const a=p.array,box=new T.Box3(),sphere=new T.Sphere();
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
  for(let i=0;i<a.length;){
    if(needed())await work("box");
    const end=Math.min(a.length,i+3072);
    for(;i<end;i+=3){
      const x=a[i],y=a[i+1],z=a[i+2];
      x0=Math.min(x0,x);y0=Math.min(y0,y);z0=Math.min(z0,z);
      x1=Math.max(x1,x);y1=Math.max(y1,y);z1=Math.max(z1,z);
    }
  }
  box.min.set(x0,y0,z0);box.max.set(x1,y1,z1);
  const center=box.getCenter(sphere.center);
  let max=0;
  for(let i=0;i<a.length;){
    if(needed())await work("sphere");
    const end=Math.min(a.length,i+3072);
    for(;i<end;i+=3){
      const x=center.x-a[i],y=center.y-a[i+1],z=center.z-a[i+2];
      max=Math.max(max,x*x+y*y+z*z);
    }
  }
  sphere.radius=Math.sqrt(max);
  (g.boundingBox??=new T.Box3()).copy(box);
  (g.boundingSphere??=new T.Sphere()).copy(sphere);
}

// Generated, tightly packed XYZ with no morph targets. Keep the old streams
// together until all conversions finish. 65535 is reserved by r160.
export async function finishPlanting(g,P,N,C,deep,I,needed,work){
  const p=new T.Float32BufferAttribute(P,3);
  if(needed())await work("positions");
  const n=new T.Float32BufferAttribute(N,3);
  if(needed())await work("normals");
  const c=new T.Float32BufferAttribute(C,deep);
  if(needed())await work("colours");
  const index=p.count<=65535?new T.Uint16BufferAttribute(I,1):I;
  await pondBounds(g,p,needed,work);
  g.setAttribute('position',p);g.setAttribute('normal',n);g.setAttribute('color',c);g.setIndex(index);
}
// Reeds and ferns keep their feet in the mud and rise with the ground above it.
export async function bendPlanting(mesh,isles,bed,slice){
  let budget=performance.now();
  const needed=()=>performance.now()-budget>=5;
  const work=async name=>{await slice(mesh.name+" bend "+name);budget=performance.now()};
  const g=mesh.geometry,p=g.attributes.position,candidates=nearestCells(isles);
  if(!bed.grid&&bed.buildSteps)for(const _ of bed.buildSteps()){
    if(needed())await work("bed rows");
  }
  for(let i=0;i<p.count;i++){
    if(i%128===0&&needed())await work("chunk");
    const s=slide(candidates,p,i),foot=p.getY(i);
    // Every stem starts in the bank or the floor below it, not in open water.
    if(foot<21.6&&foot>21.3){p.setY(i,Math.min(foot,bed.at(p.getX(i),p.getZ(i))-.06));continue}
    if(!s?.rise)continue;
    const x=p.getX(i),z=p.getZ(i),k=Math.hypot(x-s.x,z-s.z)/s.rim(Math.atan2(z-s.z,x-s.x));
    p.setY(i,p.getY(i)+s.lift(x,z)*(1-smooth((k-1)/.35))*clamp((p.getY(i)-21.55)/.45));
  }
  p.needsUpdate=true;
  if(p.itemSize===3&&!p.normalized&&!p.isInterleavedBufferAttribute&&!g.morphAttributes.position)
    await pondBounds(g,p,needed,work);
  else{g.computeBoundingSphere();g.computeBoundingBox()}
}
// Connected pieces of the authored mesh, joined across split normals.
async function pieces(p,index,checkpoint){
  const seen=new Map(),up=new Int32Array(p.count);
  for(let i=0;i<p.count;i++){
    if(i%1024===0&&checkpoint.needed())await checkpoint("weld vertices");
    const key=Math.round(p.getX(i)*1e3)+','+Math.round(p.getY(i)*1e3)+','+Math.round(p.getZ(i)*1e3);
    if(!seen.has(key))seen.set(key,i);up[i]=seen.get(key);
  }
  const root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
  for(let t=0;t<index.count;t+=3){
    if(t%3072===0&&checkpoint.needed())await checkpoint("weld faces");
    const a=root(index.getX(t));up[root(index.getX(t+1))]=a;up[root(index.getX(t+2))]=root(a);
  }
  return root;
}
// Turf covers the crown and ends on one wandering curve, with a sandy bay on one side. The mesh has
// a ring on that curve, so its edge is as smooth as the shoreline.
function turfEdge(s,a){
  const off=a-2.3*s.seed;
  return .74+.07*Math.sin(2*a+s.seed)+.05*Math.sin(3*a-1.3*s.seed)-.27*Math.exp(-((Math.atan2(Math.sin(off),Math.cos(off))/.5)**2));
}
const tone=(x,z)=>.86+.28*wave(1.9*x,1.9*z);
function bankColour(x,y,z){
  const moss=smooth((21.1-y)/.9)*(.35+.65*smooth((wave(1.3*x+5,1.3*z)-.25)/.5));
  return mix(mix(mix(STONE,WET,smooth((21.95-y)/.5)),MOSS,.92*moss),SILT,.5*smooth((19.5-y)/1));
}
export async function bendIsles(mesh,isles,bed,ridge,slice){
  let budget=performance.now();const checkpoint=async name=>{await slice(mesh.name+" bend "+name);budget=performance.now()};checkpoint.needed=()=>performance.now()-budget>=5;
  const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color,index=g.index,candidates=nearestCells(isles);
  const root=await pieces(p,index,checkpoint),box=new Map();
  for(let i=0;i<p.count;i++){
    if(i%1024===0&&checkpoint.needed())await checkpoint("survey");
    const r=root(i),b=box.get(r)||{n:0,x:0,z:0,low:99,high:-99};box.set(r,b);
    b.n++;b.x+=p.getX(i);b.z+=p.getZ(i);b.low=Math.min(b.low,p.getY(i));b.high=Math.max(b.high,p.getY(i));
  }
  // The authored islands reach from the floor to the flat top. Shore rocks and the ridge do neither.
  const old=new Set();
  for(const [r,b] of box)if(b.low<18.6&&b.high<22.1&&isles.some(s=>Math.hypot(b.x/b.n-s.x,b.z/b.n-s.z)<.5*s.radius))old.add(r);
  const P=[],N=[],C=[],rock=[],out=[],at=new Int32Array(p.count).fill(-1);
  for(let i=0;i<p.count;i++){
    if(i%1024===0&&checkpoint.needed())await checkpoint("retained vertices");
    if(old.has(root(i)))continue;
    const s=slide(candidates,p,i),x=p.getX(i),z=p.getZ(i);at[i]=P.length;
    P.push([x,p.getY(i)+(s?.rise?s.lift(x,z):0),z]);N.push([n.getX(i),n.getY(i),n.getZ(i)]);C.push([c.getX(i),c.getY(i),c.getZ(i)]);rock.push(c.getX(i)>c.getY(i));
  }
  for(let t=0;t<index.count;t+=3){
    if(t%3072===0&&checkpoint.needed())await checkpoint("retained faces");
    const q=[0,1,2].map(k=>at[index.getX(t+k)]);if(q[0]>=0)out.push(...q);
  }
  const firstIsland=P.length;
  // Rings from the inside out, sewn into one sheet with soft normals.
  const sheet=(rings,centre)=>{
    const first=P.length,m=rings[0].length;
    if(centre)P.push(centre.p),C.push(centre.c),rock.push(false);
    const o=P.length;for(const ring of rings)for(const v of ring)P.push(v.p),C.push(v.c),rock.push(ring.rock);
    const from=out.length;
    for(let i=0;i<m;i++){
      const j=(i+1)%m;if(centre)out.push(first,o+j,o+i);
      for(let r=1;r<rings.length;r++){if(rings[r].twin)continue;const a=o+(r-1)*m,b=o+r*m;out.push(a+i,a+j,b+i,a+j,b+j,b+i)}
    }
    for(let i=first;i<P.length;i++)N[i]=[0,0,0];
    for(let t=from;t<out.length;t+=3){
      const a=P[out[t]],b=P[out[t+1]],d=P[out[t+2]],ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];
      const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
      for(let k=0;k<3;k++){const n=N[out[t+k]];n[0]+=x;n[1]+=y;n[2]+=z;}
    }
    // Where turf meets rock two rings share one line. They keep one shared normal.
    rings.forEach((ring,r)=>{if(ring.twin)for(let i=0;i<m;i++){const a=o+(r-1)*m+i,b=a+m;N[a]=N[a].map((v,k)=>v+N[b][k]);N[b]=[...N[a]]}});
    for(let i=first;i<P.length;i++){const l=Math.hypot(...N[i])||1;N[i]=N[i].map(v=>v/l)}
  };
  // Cut everything sewn since `from` along the paved edge, so island and paving share one line.
  const trim=(from,edge)=>{
    const cut=out.splice(from),made=new Map();
    const cross=(a,b)=>{
      if(a>b)[a,b]=[b,a];const key=a+','+b;if(made.has(key))return made.get(key);
      const t=(edge-P[a][2])/(P[b][2]-P[a][2]),k=P.length,q=mix(P[a],P[b],t),v=mix(N[a],N[b],t),l=Math.hypot(...v)||1;
      q[2]=edge;P.push(q);N.push(v.map(e=>e/l));C.push(mix(C[a],C[b],t));rock.push(rock[a]);made.set(key,k);return k;
    };
    for(let t=0;t<cut.length;t+=3){
      const kept=[];
      for(let k=0;k<3;k++){
        const a=cut[t+k],b=cut[t+(k+1)%3],A=P[a][2]<=edge,B=P[b][2]<=edge;
        if(A)kept.push(a);if(A!==B)kept.push(cross(a,b));
      }
      for(let k=2;k<kept.length;k++)out.push(kept[0],kept[k-1],kept[k]);
    }
  };
  const bankAt=(x,y,z)=>{
    // Never through the wall of the dry shaft.
    const dx=x-SHAFT.x,dz=z-SHAFT.z,r=Math.hypot(dx,dz);
    if(r<SHAFT.r){x=SHAFT.x+dx*SHAFT.r/r;z=SHAFT.z+dz*SHAFT.r/r}
    return {p:[x,y,z],c:bankColour(x,y,z)};
  };
  const marks=(ring,rock,twin=false)=>Object.assign(ring,{rock,twin});
  // Rock shows down to a wavering moss line, then soft mud and moss run on to the floor.
  const bank=(ring,seed)=>[[.1,1],[.34,1],[.62,1],[.62,0,1],[1.1,0],[1.75,0],[2.7,0]].map(([d,rock,twin],k)=>
    marks(ring((i,m)=>{
      const e=d===.62?.62+.2*Math.sin(i*8*Math.PI/m+seed)+.1*Math.sin(i*14*Math.PI/m-seed):d;return [e,bed.bankY(e)];
    }),!!rock,!!twin));
  for(const s of isles){
    if(checkpoint.needed())await checkpoint("island rings");
    const big=s.radius>2.5,m=big?48:32,rings=[];
    // Every concentric ring samples exactly these same angles. All plan functions
    // are pure; reuse their values without changing the arithmetic of the vertices.
    const angles=Array.from({length:m},(_,i)=>{const a=i*2*Math.PI/m;return {e:turfEdge(s,a),rim:s.rim(a),spread:s.spread(a),cos:Math.cos(a),sin:Math.sin(a)}});
    const top=(f,turf,twin)=>rings.push(marks(Array.from({length:m},(_,i)=>{
      const {e,rim,cos,sin}=angles[i],k=turf?f*e:e+(1-e)*f,r=k*rim,x=s.x+r*cos,z=s.z+r*sin,t=tone(x,z);
      // Turf dries out towards its edge and the sand beside it holds a little green.
      const c=turf?mix(TURF,STONE,.38*smooth((f-.72)/.28)):mix(STONE,TURF,.3*(1-smooth(f/.6)));
      return {p:[x,22+s.lift(x,z),z],c:c.map(v=>v*t)};
    }),!turf,!!twin));
    for(const f of big?[.2,.42,.64,.84,1]:[.35,.7,1])top(f,true);
    top(0,false,true);for(const f of big?[.3,.62,1]:[.5,1])top(f,false);
    rings.push(...bank(at=>Array.from({length:m},(_,i)=>{
      const {rim,spread,cos,sin}=angles[i],[d,y]=at(i,m),r=rim+d*spread;return bankAt(s.x+r*cos,y,s.z+r*sin);
    }),s.seed));
    const from=out.length;
    sheet(rings,{p:[s.x,22+s.lift(s.x,s.z),s.z],c:TURF.map(v=>v*tone(s.x,s.z))});
    if(s.seam!==undefined)trim(from,s.seam);
  }
  // The approved ridge keeps its shape. Only its foot gains the same bank.
  for(const line of ridge){
    if(checkpoint.needed())await checkpoint("ridge rings");
    let q=line.filter((_,i)=>i%3===0),area=0;
    q.forEach((a,i)=>{const b=q[(i+1)%q.length];area+=a[0]*b[1]-b[0]*a[1]});if(area<0)q.reverse();
    const side=q.map((_,i)=>{const a=q[(i+q.length-1)%q.length],b=q[(i+1)%q.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[1]-a[1])/l,(a[0]-b[0])/l]});
    const ring=at=>q.map((a,i)=>{const [d,y]=at(i,q.length);return bankAt(a[0]+d*side[i][0],y,a[1]+d*side[i][1])});
    sheet([marks(ring(()=>[-.15,21.75]),true),...bank(ring,2).slice(1)]);
  }
  if(checkpoint.needed())await checkpoint('mesh finish');
  // Write the three triples directly instead of flattening into three
  // temporary JS arrays before conversion.
  const pos=new Float32Array(3*P.length),norm=new Float32Array(pos.length),col=new Float32Array(pos.length);
  for(let i=0;i<P.length;i++){
    if(i%1024===0&&checkpoint.needed())await checkpoint('mesh finish');
    const j=i*3,q=P[i],m=N[i],h=C[i];
    pos[j]=q[0];pos[j+1]=q[1];pos[j+2]=q[2];
    norm[j]=m[0];norm[j+1]=m[1];norm[j+2]=m[2];
    col[j]=h[0];col[j+1]=h[1];col[j+2]=h[2];
  }
  const position=new T.BufferAttribute(pos,3);
  await pondBounds(g,position,checkpoint.needed,checkpoint);
  g.setAttribute('position',position);g.setAttribute('normal',new T.BufferAttribute(norm,3));
  g.setAttribute('color',new T.BufferAttribute(col,3));g.setIndex(out);
  mesh.userData.pondIsles={before:index.count/3,after:out.length/3,replaced:old.size,firstIsland};mesh.userData.rock=rock;
}
// The drawn floor and its growth. Each quarter of the pond is dropped entirely once the camera is
// well away; the plain floor underneath closes the view from there.
export async function pondGrowth(reeds,origin,slice){
  let budget=performance.now();const checkpoint=async name=>{await slice("pondGrowth "+name);budget=performance.now()};const needed=()=>performance.now()-budget>=5;
  const bed=reeds.bed,group=new T.Group(),grid=bed.grid||bed.build();group.name='Pond floor and growth';
  const ground=new T.MeshLambertMaterial({vertexColors:true}),leaf=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const stats={bed:0,plants:0,triangles:0};
  const put=(data,material,x,z,far)=>{
    if(!data.I.length)return;
    const g=new T.BufferGeometry();
    for(const [k,v] of [['position',data.P],['normal',data.N],['color',data.C]])g.setAttribute(k,new T.Float32BufferAttribute(v,3));
    g.setIndex(data.I);g.translate(-x,-20,-z);if(!data.N.length)g.computeVertexNormals();
    const m=new T.Mesh(g,material),lod=new T.LOD();m.receiveShadow=material===ground;
    lod.position.set(x,20,z);lod.addLevel(m,0);lod.addLevel(new T.Object3D(),far);group.add(lod);
    stats.triangles+=data.I.length/3;
  };
  {
    const P=[],C=[],I=[],{nx,nz}=bed,inside=[];
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      if((j*nx+i)%1024===0&&needed())await checkpoint("bed vertices");
      let x=bed.x0+i*bed.step,z=bed.z0+j*bed.step;const y=grid[j*nx+i],r=Math.hypot(x-SHAFT.x,z-SHAFT.z);
      inside.push(r<SHAFT.r);if(r<SHAFT.r&&r>1){x=SHAFT.x+(x-SHAFT.x)*SHAFT.r/r;z=SHAFT.z+(z-SHAFT.z)*SHAFT.r/r}
      P.push(x,y,z);const w=wave(.7*x,.7*z);
      C.push(...mix(mix(SILT,STONE,.55*smooth((y-18.9)/1.1)),MOSS,.85*smooth((w-.42)/.35)).map(v=>v*(.85+.3*wave(2.3*z,2.3*x))));
    }
    const tri=(a,b,c)=>{if(!(inside[a]&&inside[b]&&inside[c]))I.push(a,b,c)};
    for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i;tri(a,a+nx,a+1);tri(a+1,a+nx,a+nx+1)}
    if(needed())await checkpoint("bed faces");
    stats.bed=I.length/3;const g={P,C,I,N:[]};
    // Normals need the finished sheet, so the bed stays one piece.
    const h=new T.BufferGeometry();h.setAttribute('position',new T.Float32BufferAttribute(P,3));h.setIndex(I);h.computeVertexNormals();g.N=Array.from(h.attributes.normal.array);h.dispose();
    put(g,ground,-81.5,-89.5,75);
  }
  let seed=7;const random=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const quarter=[0,1,2,3].map(()=>({P:[],N:[],C:[],I:[]}));
  // A tapered ribbon, rooted just under the bed and leaning over towards its tip.
  const ribbon=(data,x,y,z,height,width,lean,turn,low,high,steps)=>{
    const o=data.P.length/3,c=Math.cos(turn),s=Math.sin(turn);
    for(let k=0;k<=steps;k++){
      const t=k/steps,sway=lean*t*t+.09*height*Math.sin(5*t+turn)*t,w=width*(1-t)**.6*(.75+.6*t)+.006;
      const X=x+c*sway,Z=z+s*sway,Y=y+height*t;
      data.P.push(X-s*w,Y,Z+c*w,X+s*w,Y,Z-c*w);
      const col=mix(low,high,t);data.C.push(...col,...col);data.N.push(.4*c,.8,.4*s,.4*c,.8,.4*s);
      if(k<steps){const a=o+2*k;data.I.push(a,a+1,a+2,a+1,a+3,a+2)}
    }
  };
  for(let i=0;i<3000;i++){
    if(i%64===0&&needed())await checkpoint("floor growth");
    const x=-124+85*random(),z=-114+48*random(),kind=random(),turn=6.283*random(),size=random();
    // The strip of water along the entrance paving stays open.
    if(x>=-100&&z>-66||!reeds.water.contains(x+origin,z)||Math.hypot(x-SHAFT.x,z-SHAFT.z)<14||bed.clear(x,z)<.35)continue;
    // Beds of growth with open floor between them.
    if(wave(.55*x+9,.55*z)<.36+.16*random())continue;
    const y=bed.at(x,z);if(y>20.9)continue;
    const data=quarter[(x> -84?1:0)+(z> -90?2:0)],room=21.55-y;
    if(kind<.38){
      const n=3+Math.floor(3*size),tint=.8+.45*size;
      for(let k=0;k<n;k++){
        const a=turn+k*2.4,r=.07+.16*random(),X=x+r*Math.cos(a),Z=z+r*Math.sin(a),h=Math.min(room,.8+1.5*random());
        ribbon(data,X,bed.at(X,Z)-.06,Z,h,.05+.05*random(),.22*h,a,[.03*tint,.09*tint,.03*tint],[.13*tint,.3*tint,.07*tint],5);
      }
    }else{
      // Low moss and eelgrass tufts.
      const n=5,red=kind>.92;
      for(let k=0;k<n;k++){
        const a=turn+k*1.2566,h=Math.min(room,.16+.3*random());
        ribbon(data,x+.05*Math.cos(a),y-.05,z+.05*Math.sin(a),h,.055,.8*h,a,[.05,.11,.03],red?[.34,.12,.07]:[.2,.36,.08],2);
      }
    }
    stats.plants++;
  }
  for(const [k,data] of quarter.entries()){if(needed())await checkpoint("growth quadrant");put(data,leaf,k&1?-61.5:-104,k&2?-78:-102,48);}
  group.userData.pondGrowth=stats;
  return group;
}
// The authored reeds are flat three-triangle strips and their seed heads four-sided spindles. Close to
// the islands each leaf is redrawn where it stands as a folded blade that arches over and tapers,
// and each head as a rounder one that leans with its stalk. Same mesh and material, built once.
// Distant plants and everything else in the mesh keep their authored triangles, in their old order.
// Runs after isleGrass, which reads the authored blades.
const REED={water:21.55,near:1.6,sides:6,leaf:[[.28,1],[.56,.88],[.82,.55]],head:[[.13,.97],[.87,.93]]};
export async function roundReeds(mesh,isles,slice){
  let budget=performance.now();const work=async name=>{await slice(mesh.name+" round "+name);budget=performance.now()};const needed=()=>performance.now()-budget>=5;
  const g=mesh.geometry,{position:p,normal:n,color:c}=g.attributes,index=g.index,deep=c.itemSize;
  const P=[],N=[],C=[],I=[],stats={leaves:0,heads:0,before:index.count/3,after:0,kept:0};
  const V=i=>[p.getX(i),p.getY(i),p.getZ(i)],hue=i=>[c.getX(i),c.getY(i),c.getZ(i)],soft=i=>[n.getX(i),n.getY(i),n.getZ(i)];
  const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],mid=(a,b)=>mix(a,b,.5);
  const unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const put=(q,m,h)=>{P.push(...q);N.push(...unit(m));C.push(...h);if(deep===4)C.push(1);return P.length/3-1};
  const close=q=>isles.some(s=>Math.hypot(q[0]-s.x,q[2]-s.z)<s.radius+REED.near);
  // Repeatable variation from where a plant stands.
  const chance=(q,k)=>{const v=Math.sin(q[0]*127.1+q[2]*311.7+k*74.7)*43758.5453;return v-Math.floor(v)};
  const up=new Int32Array(p.count).map((_,i)=>i),root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
  for(let t=0;t<index.count;t+=3){
    if(t%3072===0&&needed())await work("connect");
    const a=root(index.getX(t));up[root(index.getX(t+1))]=a;up[root(index.getX(t+2))]=a;
  }
  const parts=new Map(),faces=new Map();
  for(let i=0;i<p.count;i++){if(i%2048===0&&needed())await work("components");const r=root(i);if(!parts.has(r))parts.set(r,[]);parts.get(r).push(i)}
  for(let t=0;t<index.count;t+=3){if(t%3072===0&&needed())await work("faces");const r=root(index.getX(t));faces.set(r,(faces.get(r)||0)+1)}
  const heads=[],stalks=[],leaves=[],gone=new Set(),moved=new Map();
  let component=0;for(const [r,v] of parts){
    if(component++%128===0&&needed())await work("classify");
    const count=faces.get(r),[red,green]=hue(v[0]);
    if(v.length===10&&count===16&&red>2*green){heads.push({r,v,low:V(v[0]),high:V(v[9])});continue}
    if(v.length!==5||count!==3||p.getY(v[0])>=21.6)continue;
    const q=v.map(V),blade={r,v,q,foot:mid(q[0],q[1]),middle:mid(q[2],q[3]),tip:q[4],wide:Math.hypot(...add(q[0],q[1],-1))};
    if(close(blade.foot))(blade.wide<.075?stalks:leaves).push(blade);
  }
  // A stalk keeps its strip and leans a little. The head whose middle holds its tip goes with it.
  const paired=[],spare=new Set(heads),bins=new Map(),size=.12,key=(x,z)=>x+','+z;
  for(let i=0;i<heads.length;i++){
    const e=heads[i],k=key(Math.floor(e.low[0]/size),Math.floor(e.low[2]/size));
    if(!bins.has(k))bins.set(k,[]);bins.get(k).push(i);
  }
  let stalk=0;for(const b of stalks){
    if(stalk++%32===0&&needed())await work("pair heads");
    let h=null,gap=.12;
    // Every candidate strictly closer than .12 lies in this conservative
    // neighborhood; preserve original head ordering for exact tie breaks.
    const x=Math.floor(b.tip[0]/size),z=Math.floor(b.tip[2]/size),near=[];
    for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++)for(const i of bins.get(key(x+dx,z+dz))||[])near.push(i);
    near.sort((a,b)=>a-b);
    for(const i of near){const e=heads[i];if(!spare.has(e))continue;
      const d=Math.hypot(e.low[0]-b.tip[0],e.low[2]-b.tip[2]);
      if(d<gap&&b.tip[1]>e.low[1]-.1&&b.tip[1]<e.high[1]+.1){gap=d;h=e}
    }
    if(!h)continue;
    spare.delete(h);gone.add(h.r);
    const a=6.2832*chance(b.foot,1),lean=.07*(b.tip[1]-REED.water)*chance(b.foot,2),off=[Math.cos(a)*lean,0,Math.sin(a)*lean];
    for(const [k,w] of [[2,.3],[3,.3],[4,1]])moved.set(b.v[k],add(b.q[k],off,w));
    const tip=add(b.tip,off),way=unit(add(tip,add(b.middle,off,.3),-1));
    paired.push({h,way,low:add(tip,way,h.low[1]-b.tip[1])});
  }
  for(const b of leaves)gone.add(b.r);
  // Copy what stays: same vertex order, same triangle order.
  const at=new Int32Array(p.count).fill(-1);
  for(let i=0;i<p.count;i++){
    if(i%1024===0&&needed())await work("copy vertices");
    if(gone.has(root(i)))continue;
    at[i]=P.length/3;
    const q=moved.get(i);if(q)P.push(...q);else P.push(p.getX(i),p.getY(i),p.getZ(i));
    N.push(n.getX(i),n.getY(i),n.getZ(i));C.push(c.getX(i),c.getY(i),c.getZ(i));if(deep===4)C.push(c.getW(i));
  }
  for(let t=0;t<index.count;t++){if(t%4096===0&&needed())await work("copy indices");const i=at[index.getX(t)];if(i>=0)I.push(i)}
  stats.kept=I.length/3;
  let leaf=0;for(const b of leaves){
    if(leaf++%16===0&&needed())await work("fold leaves");
    // The foot drops straight to the bed. The curve starts at the waterline, where the water hides the join.
    const from=b.middle[1]>REED.water+.3&&b.foot[1]<REED.water?[b.foot[0],REED.water,b.foot[2]]:b.foot;
    const tall=b.tip[1]-from[1],r=k=>chance(b.foot,k),side=unit([b.q[1][0]-b.q[0][0],0,b.q[1][2]-b.q[0][2]]);
    const run=[b.tip[0]-from[0],0,b.tip[2]-from[2]],reach=Math.hypot(...run);
    // Some tips nod well over, others stand almost as they were, and each drifts a little sideways.
    const nod=r(1)**2,out=reach>.01?.16*nod*tall/reach:0;
    const tip=add(add(add(b.tip,run,out),side,.12*tall*(r(2)-.5)),[0,-1,0],.09*nod*tall);
    // One smooth line through the authored middle.
    const m=.58,k=2*m*(1-m),bow=from.map((v,e)=>(b.middle[e]-(1-m)**2*v-m*m*tip[e])/k);
    const line=u=>from.map((v,e)=>(1-u)**2*v+2*u*(1-u)*bow[e]+u*u*tip[e]);
    const course=u=>unit(from.map((v,e)=>(1-u)*(bow[e]-v)+u*(tip[e]-bow[e])));
    const twist=1.1*(r(3)-.5),fold=.2+.16*r(4),light=.92+.16*r(5),shade=b.v.map(hue),face=soft(b.v[2]);
    const tint=u=>(u<m?mix(shade[0],shade[2],u/m):mix(shade[2],shade[4],(u-m)/(1-m))).map(v=>v*light);
    let last=[-1,1].map(e=>put(add(b.foot,side,e*.36*b.wide),face,tint(0)));
    for(const [u,w] of REED.leaf){
      const way=course(u),a=twist*u,s=add(side.map(v=>v*Math.cos(a)),unit(cross(side,way)),Math.sin(a)),out=unit(cross(s,way)),q=line(u),h=tint(u),wide=w*b.wide;
      const edge=e=>put(add(q,s,e*wide/2),add(face,s,.42*e),h.map(v=>v*.93));
      const now=[edge(-1),put(add(q,out,-fold*wide),face,h.map(v=>v*1.1)),edge(1)];
      if(last.length===2)I.push(last[0],last[1],now[1],last[0],now[1],now[0],last[1],now[2],now[1]);
      else for(const e of [0,1])I.push(last[e],last[e+1],now[e+1],last[e],now[e+1],now[e]);
      last=now;
    }
    const end=put(tip,face,tint(1));I.push(last[0],last[1],end,last[1],last[2],end);stats.leaves++;
  }
  let head=0;for(const {h,way,low} of paired){
    if(head++%16===0&&needed())await work("round heads");
    const r=k=>chance(h.low,k),light=.9+.2*r(7),girth=.06*(.93+.2*r(8)),long=(h.high[1]-h.low[1])*(.94+.16*r(9)),m=REED.sides;
    const tint=u=>mix(hue(h.v[0]),hue(h.v[9]),u).map(v=>v*light*(.84+.24*u)),u=unit(cross(way,[.31,0,.95])),w=cross(u,way);
    const foot=put(low,way.map(v=>-v),tint(0)),first=foot+1;
    for(const [t,wide] of REED.head)for(let i=0;i<m;i++){
      const a=i*2*Math.PI/m,d=add(u.map(v=>v*Math.cos(a)),w,Math.sin(a));put(add(add(low,way,t*long),d,wide*girth),add(d,way,1.2*(t-.5)),tint(t));
    }
    const top=put(add(low,way,long),way,tint(1)),rim=first+(REED.head.length-1)*m;
    for(let i=0;i<m;i++){
      const j=(i+1)%m;I.push(foot,first+i,first+j);
      for(let a=first;a<rim;a+=m)I.push(a+i,a+m+i,a+j,a+j,a+m+i,a+m+j);
      I.push(top,rim+j,rim+i);
    }
    stats.heads++;
  }
  if(needed())await work("assemble");
  await finishPlanting(g,P,N,C,deep,I,needed,work);
  stats.after=I.length/3;mesh.userData.pondReeds=stats;return stats;
}
// The clumps along the ridge's cable gate are seen from right above. There each plant is one unbroken
// growth from the pond bed to its tip: narrow creased blades that arch and nod, round stalks, full heads.
const byGate=q=>q[0]>-93.2&&q[0]<-90.4&&q[2]>-110&&q[2]<-93.3;
const GATE={rings:[.0,.16,.36,.56,.74,.89],girth:[.62,.86,1,.9,.66,.36],sides:5,head:[[0,.5],[.07,.92],[.5,1],[.93,.9],[1,.45]],round:7};
function* gateReeds(blades,{put,add,mid,unit,cross,hue,soft,chance,I}){
  const clumps=[],up=[0,1,0];
  for(const b of blades){
    let c=clumps.find(c=>Math.hypot(c.x-b.foot[0],c.z-b.foot[2])<.75);
    if(!c)clumps.push(c={x:b.foot[0],z:b.foot[2],all:[]});c.all.push(b);
  }
  const cubic=(a,b,c,d,t)=>a.map((v,k)=>(1-t)**3*v+3*(1-t)**2*t*b[k]+3*(1-t)*t*t*c[k]+t**3*d[k]);
  // Below the waterline a stem closes in on the crown of its clump; both halves share a tangent at the surface.
  const course=(c,b,tip,way,droop)=>{
    const water=[b.foot[0],Math.max(REED.water,b.foot[1]+.05),b.foot[2]],deep=water[1]-b.foot[1],tall=tip[1]-water[1];
    const bed=[water[0]+(c.x-water[0])*.5,b.foot[1],water[2]+(c.z-water[2])*.5];
    const low=t=>cubic(bed,add(bed,up,.4*deep),add(water,way,-.35*deep),water,t);
    const high=t=>cubic(water,add(water,way,.42*tall),add(tip,droop,-.36*tall),tip,t);
    return {low,high,deep,tall};
  };
  const ring=(q,way,side,r,m,h,flat=0)=>{
    const u=unit(cross(way,side)),w=cross(u,way),first=[];
    for(let i=0;i<m;i++){const a=i*2*Math.PI/m,d=add(u.map(v=>v*Math.cos(a)),w,Math.sin(a));first.push(put(add(q,d,r),add(d,way,flat),h))}
    return first;
  };
  const join=(a,b)=>{const m=a.length;for(let i=0;i<m;i++){const j=(i+1)%m;I.push(a[i],b[i],a[j],a[j],b[i],b[j])}};
  for(const c of clumps){c.x=c.all.reduce((s,b)=>s+b.foot[0],0)/c.all.length;c.z=c.all.reduce((s,b)=>s+b.foot[2],0)/c.all.length}
  for(const c of clumps)for(const b of c.all){
    const r=k=>chance(b.q[4],k),shade=b.v.map(hue),face=soft(b.v[2]);
    if(b.wide<.075){
      yield()=>{
        const a=6.2832*r(1),lean=.05*(b.tip[1]-REED.water)*r(2),tip=add(b.tip,[Math.cos(a)*lean,0,Math.sin(a)*lean]);
        const way=unit([.1*Math.cos(a+2),1,.1*Math.sin(a+2)]),end=unit([.13*Math.cos(a),1,.13*Math.sin(a)]);
        const {low,high}=course(c,b,tip,way,end),path=[low(0),low(.5),high(0),high(.35),high(.7),tip];
        let last=null;path.forEach((q,k)=>{
          const t=k/(path.length-1),dir=unit(add(path[Math.min(k+1,path.length-1)],path[Math.max(k-1,0)],-1));
          const now=ring(q,dir,[.31,0,.95],.021-.008*t,GATE.sides,mix(shade[0],shade[4],t).map(v=>v*(.9+.3*t)));if(last)join(last,now);last=now;
        });
        const h=b.head;if(!h)return;
        const long=(h.high[1]-h.low[1])*(.92+.14*r(3)),girth=.056*(.92+.18*r(4)),light=.92+.16*r(5),base=add(tip,end,h.low[1]-b.tip[1]);
        last=null;for(const [t,wide] of GATE.head){
          const now=ring(add(base,end,t*long),end,[.31,0,.95],wide*girth,GATE.round,mix(hue(h.v[0]),hue(h.v[9]),t).map(v=>v*light*(.86+.2*t)),2.2*(t-.5)**3*4);
          if(last)join(last,now);last=now;
        }
        // The bare spike that a ripe head carries above it.
        const spike=put(add(base,end,long+.13+.07*r(6)),end,shade[4].map(v=>v*1.5));for(let i=0;i<last.length;i++)I.push(last[i],spike,last[(i+1)%last.length]);
      };
      continue;
    }
    // Two narrower blades grow where one broad strip stood; the second is shorter and set around the crown.
    for(const twin of [0,1])yield()=>{
      const k=10*twin,out=[b.tip[0]-b.foot[0],0,b.tip[2]-b.foot[2]],turn=twin?(r(k)<.5?-1:1)*(.45+.7*r(k+1)):.24*(r(k+1)-.5);
      const cs=Math.cos(turn),sn=Math.sin(turn),run=[out[0]*cs-out[2]*sn,0,out[0]*sn+out[2]*cs],reach=Math.hypot(...run)||.01,dir=run.map(v=>v/reach);
      const rise=(b.tip[1]-REED.water)*(twin?.62+.24*r(k+2):1),nod=r(k+3)**1.6;
      const root={foot:twin?add(b.foot,[-dir[2],0,dir[0]],.05*(r(k+4)-.5)):b.foot};
      const spread=reach*(twin?.8:1)+.12*nod*rise,tip=[root.foot[0]+dir[0]*spread,REED.water+rise*(1-.13*nod),root.foot[2]+dir[2]*spread];
      const way=unit(add(up,dir,.12+.1*r(k+5))),droop=unit([dir[0],1.25-1.75*nod,dir[2]]);
      const {low,high}=course(c,root,tip,way,droop),wide=b.wide*(twin?.5:.62)*(.88+.24*r(k+6)),twist=1.5*(r(k+7)-.5),light=.88+.26*r(k+8);
      const tint=u=>(u<.5?mix(shade[0],shade[2],2*u):mix(shade[2],shade[4],2*u-1)).map(v=>v*light);
      const side=[-dir[2],0,dir[0]],rows=[[low(0),.42,0],[low(.5),.5,0],...GATE.rings.map((u,i)=>[high(u),GATE.girth[i],u])];
      let last=null;rows.forEach(([q,w,u],i)=>{
        const dirn=unit(add(i+1<rows.length?rows[i+1][0]:tip,rows[Math.max(i-1,0)][0],-1)),a=twist*u,s=add(side.map(v=>v*Math.cos(a)),unit(cross(side,dirn)),Math.sin(a));
        const back=unit(cross(s,dirn)),h=tint(u).map(v=>v*(i<2?.8:1)),half=w*wide/2;
        const now=[put(add(q,s,-half),add(face,s,-.42),h.map(v=>v*.92)),put(add(q,back,-.3*half),face,h.map(v=>v*1.12)),put(add(q,s,half),add(face,s,.42),h.map(v=>v*.92))];
        if(last)for(const e of [0,1])I.push(last[e],last[e+1],now[e+1],last[e],now[e+1],now[e]);last=now;
      });
      const end=put(tip,face,tint(1).map(v=>v*1.05));I.push(last[0],last[1],end,last[1],last[2],end);
    };
  }
}
// Broad vine leaves lay heaped on the water in the middle of the nearest clump. Only their triangles go.
const HEAP={x:-91,z:-107.6,reach:1.75,low:21.3,high:23.4};
async function clearHeap(mesh,needed,work){
  const p=mesh.geometry.attributes.position,index=mesh.geometry.index,up=new Map(),near=[];
  const within=(i,extra)=>p.getY(i)>HEAP.low-extra&&p.getY(i)<HEAP.high+extra&&Math.hypot(p.getX(i)-HEAP.x,p.getZ(i)-HEAP.z)<HEAP.reach+extra;
  const root=i=>{while(up.get(i)!==i)i=up.get(i);return i};
  for(let t=0;t<index.count;t+=3){
    if(t%3072===0&&needed())await work("heap survey");
    const i=index.getX(t),j=index.getX(t+1),k=index.getX(t+2);
    if(!within(i,1)&&!within(j,1)&&!within(k,1))continue;
    const v=[i,j,k];
    near.push(t);for(const i of v)if(!up.has(i))up.set(i,i);
    const a=root(v[0]);up.set(root(v[1]),a);up.set(root(v[2]),a);
  }
  const parts=new Map();for(const i of up.keys()){const r=root(i);if(!parts.has(r))parts.set(r,[]);parts.get(r).push(i)}
  const leaves=new Map([...parts].filter(([,v])=>v.length<=12&&v.every(i=>within(i,0))));
  const drop=new Set(near.filter(t=>leaves.has(root(index.getX(t))))),I=[];
  for(let t=0;t<index.count;t+=3){
    if(t%3072===0&&needed())await work("heap triangles");
    if(!drop.has(t))I.push(index.getX(t),index.getX(t+1),index.getX(t+2));
  }
  if(drop.size)mesh.geometry.setIndex(I);
  const middles=[...leaves.values()].map(v=>v.reduce((m,i)=>[m[0]+p.getX(i)/v.length,m[1]+p.getY(i)/v.length,m[2]+p.getZ(i)/v.length],[0,0,0]));
  return {middles,triangles:drop.size,left:[...parts].filter(([r,v])=>!leaves.has(r)&&v.some(i=>within(i,0))).length};
}
export async function roundGateReeds(mesh,slice,vines){
  let budget=performance.now();const work=async name=>{await slice(mesh.name+" gate "+name);budget=performance.now()};const needed=()=>performance.now()-budget>=5;
  const g=mesh.geometry,{position:p,normal:n,color:c}=g.attributes,index=g.index,deep=c.itemSize;
  const P=[],N=[],C=[],I=[],V=i=>[p.getX(i),p.getY(i),p.getZ(i)],hue=i=>[c.getX(i),c.getY(i),c.getZ(i)],soft=i=>[n.getX(i),n.getY(i),n.getZ(i)];
  const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const put=(q,m,h)=>{P.push(...q);N.push(...unit(m));C.push(...h);if(deep===4)C.push(1);return P.length/3-1};
  const chance=(q,k)=>{const v=Math.sin(q[0]*127.1+q[2]*311.7+k*74.7)*43758.5453;return v-Math.floor(v)};
  const up=new Int32Array(p.count).map((_,i)=>i),root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
  for(let t=0;t<index.count;t+=3){
    if(t%3072===0&&needed())await work("connect");
    const a=root(index.getX(t));up[root(index.getX(t+1))]=a;up[root(index.getX(t+2))]=a;
  }
  const parts=new Map(),faces=new Map(),blades=[],heads=new Set(),gone=new Set();
  for(let i=0;i<p.count;i++){if(i%1024===0&&needed())await work("components");if(!byGate(V(i)))continue;const r=root(i);if(!parts.has(r))parts.set(r,[]);parts.get(r).push(i)}
  for(let t=0;t<index.count;t+=3){if(t%3072===0&&needed())await work("faces");const r=root(index.getX(t));if(parts.has(r))faces.set(r,(faces.get(r)||0)+1)}
  for(const [r,v] of parts){
    const count=faces.get(r),[red,green]=hue(v[0]);
    if(v.length===10&&count===16&&red>2*green)heads.add({r,v,low:V(v[0]),high:V(v[9])});
    else if(v.length===5&&count===3&&p.getY(v[0])<21.6){
      const q=v.map(V);blades.push({r,v,q,foot:mix(q[0],q[1],.5),tip:q[4],wide:Math.hypot(...add(q[0],q[1],-1))});
    }
  }
  if(!blades.length)return null;
  // Every other leaf of the heap becomes a blade of the clump it lay in, leaning the way the leaf lay.
  const heap=vines?await clearHeap(vines,needed,work):null,sown=blades.filter(b=>b.wide>=.075);
  if(heap)await work("heap");
  if(heap&&sown.length)heap.middles.forEach((m,i)=>{
    if(i%2)return;
    const d=b=>Math.hypot(b.foot[0]-m[0],b.foot[2]-m[2]),b=sown.reduce((a,e)=>d(e)<d(a)?e:a),far=d(b)||1;
    const way=[(m[0]-b.foot[0])/far,(m[2]-b.foot[2])/far],step=Math.min(.22,.4*far),reach=step+.3+.35*chance(m,1);
    const foot=[b.foot[0]+way[0]*step,b.foot[1],b.foot[2]+way[1]*step],tip=[b.foot[0]+way[0]*reach,22.5+.95*chance(m,2),b.foot[2]+way[1]*reach];
    blades.push({r:b.r,v:b.v,q:[foot,foot,mix(foot,tip,.5),mix(foot,tip,.5),tip],foot,tip,wide:.17});
  });
  // Each stalk keeps the head that stands on it.
  for(const b of blades){
    gone.add(b.r);if(b.wide>=.075)continue;
    let gap=.12;for(const e of heads){
      const d=Math.hypot(e.low[0]-b.tip[0],e.low[2]-b.tip[2]);
      if(d<gap&&b.tip[1]>e.low[1]-.1&&b.tip[1]<e.high[1]+.1){gap=d;b.head=e}
    }
    if(b.head){heads.delete(b.head);gone.add(b.head.r)}
  }
  // Everything else keeps its vertices and triangles, in order.
  const at=new Int32Array(p.count).fill(-1);
  for(let i=0;i<p.count;i++){
    if(i%1024===0&&needed())await work("copy vertices");
    if(gone.has(root(i)))continue;
    at[i]=P.length/3;P.push(p.getX(i),p.getY(i),p.getZ(i));
    N.push(n.getX(i),n.getY(i),n.getZ(i));C.push(c.getX(i),c.getY(i),c.getZ(i));if(deep===4)C.push(c.getW(i));
  }
  for(let t=0;t<index.count;t++){if(t%4096===0&&needed())await work("copy indices");const i=at[index.getX(t)];if(i>=0)I.push(i)}
  const stats={heap:heap&&{leaves:heap.middles.length,triangles:heap.triangles,left:heap.left},blades:blades.length,heads:blades.filter(b=>b.head).length,before:index.count/3,kept:I.length/3,after:0};
  for(const job of gateReeds(blades,{put,add,unit,cross,hue,soft,chance,I})){if(needed())await work("grow");job()}
  if(needed())await work("assemble");
  await finishPlanting(g,P,N,C,deep,I,needed,work);
  stats.after=I.length/3;mesh.userData.gateReeds=stats;return stats;
}
// Grass on the island crowns. The tufts are copies of the authored ones on the bounce landing, in
// the same material, turned, scaled and set down on each island's own ground. One merged mesh per
// island, so a hidden or distant island costs nothing. Nothing here moves or collides.
const GRASS={reach:.24,low:.1,high:.95,far:46};
function inside(line,x,z){
  let hit=false;
  for(let i=0,j=line.length-1;i<line.length;j=i++){
    const [a,b]=line[i],[c,d]=line[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit;
  }
  return hit;
}
// Whole blades rooted on the landing, gathered into the tufts they grow in.
function* grassTuftSteps(meshes,line){
  const blades=[];
  const xs=line.map(q=>q[0]),zs=line.map(q=>q[1]),x0=Math.min(...xs)-1,x1=Math.max(...xs)+1,z0=Math.min(...zs)-1,z1=Math.max(...zs)+1;
  for(const mesh of meshes){
    const {position:p,normal:n,color:c}=mesh.geometry.attributes,index=mesh.geometry.index,up=new Map(),weld=new Map(),tris=[];
    const root=i=>{while(up.get(i)!==i)i=up.get(i);return i};
    const add=i=>{
      if(up.has(i))return;up.set(i,i);
      const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e3)).join();
      if(weld.has(key))up.set(i,root(weld.get(key)));else weld.set(key,i);
    };
    for(let t=0;t<index.count;t+=3){
      if(t%3072===0)yield;
      const a=index.getX(t),x=p.getX(a),z=p.getZ(a);if(x<x0||x>x1||z<z0||z>z1||p.getY(a)<21.6)continue;
      const q=[a,index.getX(t+1),index.getX(t+2)];q.forEach(add);tris.push(q);
      up.set(root(q[1]),root(q[0]));up.set(root(q[2]),root(q[0]));
    }
    yield;const all=new Map();
    for(const q of tris){const r=root(q[0]);if(!all.has(r))all.set(r,[]);all.get(r).push(q)}
    let lists=0;for(const list of all.values()){
      if(lists++%128===0)yield;
      const ids=[...new Set(list.flat())],low=Math.min(...ids.map(i=>p.getY(i))),high=Math.max(...ids.map(i=>p.getY(i)));
      const feet=ids.filter(i=>p.getY(i)<low+.02),mean=(f,of)=>of.reduce((s,i)=>s+f(i),0)/of.length;
      const x=mean(i=>p.getX(i),feet),z=mean(i=>p.getZ(i),feet),green=mean(i=>c.getY(i),ids);
      if(low<21.8||low>22.2||high-low<GRASS.low||high-low>GRASS.high)continue;
      if(green<=mean(i=>c.getX(i),ids)||green<=mean(i=>c.getZ(i),ids)||!inside(line,x,z))continue;
      blades.push({x,z,low,high,list,ids,p,n,c});
    }
  }
  // Keep exact distance checks and original blade order, but enumerate only
  // potentially adjacent cells instead of every blade pair.
  const cell=GRASS.reach, bins=new Map(), key=(x,z)=>x+','+z;
  for(let i=0;i<blades.length;i++){
    if(i%128===0)yield;
    const b=blades[i],k=key(Math.floor(b.x/cell),Math.floor(b.z/cell));
    if(!bins.has(k))bins.set(k,[]);bins.get(k).push(i);
  }
  const neighbors=b=>{
    const x=Math.floor(b.x/cell),z=Math.floor(b.z/cell),ids=[];
    for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)for(const i of bins.get(key(x+dx,z+dz))||[]){
      const q=blades[i];if(Math.hypot(q.x-b.x,q.z-b.z)<GRASS.reach)ids.push(i);
    }
    ids.sort((a,b)=>a-b);return ids.map(i=>blades[i]);
  };
  const tufts=[],left=new Set(blades),near=new Map();
  for(let i=0;i<blades.length;i++){if(i%128===0)yield;const b=blades[i];near.set(b,neighbors(b))}
  const degrees=new Map(blades.map(b=>[b,near.get(b).length]));
  while(left.size){
    yield;
    // Counts are updated as a tuft is removed. Iteration order and strict
    // greater-than tie break preserve the exact original selection.
    let best=null,most=0;for(const b of left){const n=degrees.get(b);if(n>most){most=n;best=b}}
    best=near.get(best).filter(b=>left.has(b));best.forEach(b=>left.delete(b));
    for(const b of best)for(const q of near.get(b))if(left.has(q))degrees.set(q,degrees.get(q)-1);
    const x=best.reduce((s,b)=>s+b.x,0)/best.length,z=best.reduce((s,b)=>s+b.z,0)/best.length,t={P:[],N:[],C:[],I:[],blades:best.length,height:0};
    for(const b of best){
      const at=new Map();
      for(const i of b.ids){
        at.set(i,t.P.length/3);t.P.push(b.p.getX(i)-x,b.p.getY(i)-b.low,b.p.getZ(i)-z);
        t.N.push(b.n.getX(i),b.n.getY(i),b.n.getZ(i));t.C.push(b.c.getX(i),b.c.getY(i),b.c.getZ(i));
      }
      for(const q of b.list)t.I.push(...q.map(i=>at.get(i)));
      t.height=Math.max(t.height,b.high-b.low);
    }
    tufts.push(t);
  }
  return tufts;
}
export function grassTufts(meshes,line){const steps=grassTuftSteps(meshes,line);let q;do{q=steps.next()}while(!q.done);return q.value}
// Terminal lawn and the facing bank only. Shape copies after placement has
// been decided, never the landing, occupancy samples or shared marsh material.
function lawnWriter(s,P,N,C,I){
  const edge=new T.Vector3(),course=new T.Vector3(),normal=new T.Vector3(),q=new T.Vector3();
  // Keep normal and linear colour data to six bytes per vertex.
  const pack=v=>N.push(Math.round(v.x*127),Math.round(v.y*127),Math.round(v.z*127));
  // Smooth the turn along the fitted strip. A slight roll across the edges
  // gives the blade a soft channel without another row of vertices.
  function shade(start,end){
    for(let i=start;i<end;i+=2){
      edge.fromArray(P,3*i+3).sub(q.fromArray(P,3*i)).normalize();
      const low=Math.max(start,i-2),high=Math.min(end,i+2);
      course.fromArray(P,3*high).add(q.fromArray(P,3*Math.min(high+1,end)))
        .sub(q.fromArray(P,3*low)).sub(q.fromArray(P,3*low+3));
      normal.crossVectors(edge,course).normalize();
      for(let side=-1;side<=1;side+=2){
        q.copy(normal).addScaledVector(edge,-side*.34).normalize();
        pack(q);
      }
    }
    pack(normal);
  }
  return function write(t,x,z,c,d,tall,tint){
    // The donor has broad two-face blades and fine single triangles.
    // A few fine leaves have the single point at the foot instead.
    const p=t.P,patch=wave(x*1.9,z*1.9),phase=3*x-5*z;
    for(let j=0;j<t.I.length;){
      const i=t.I[j]*3,broad=t.I[j+3]===t.I[j],tip=i+(broad?9:6);
      j+=broad?6:3;
      const flip=p[i+1]>p[tip+1],sign=flip?-1:1;
      const mx=(p[i]+p[i+3])*.5,mz=(p[i+2]+p[i+5])*.5;
      const bx=flip?p[tip]:mx,bz=flip?p[tip+2]:mz;
      const dx=(p[tip]-mx)*sign,dz=(p[tip+2]-mz)*sign,h=(p[tip+1]-p[i+1])*sign;
      // Each fan has its own centre, .04 behind its broad roots along
      // the donor rays. Draw the stems partway in, then bow out to reach.
      const reach=Math.hypot(dx,dz),rx=dx/reach,rz=dz/reach;
      const turn=Math.sin(phase+83*bx+57*bz+19*h);
      const lean=clamp((reach/h-.22)*1.75);
      const bend=clamp(.14+.75*lean+.28*Math.cos(phase+31*h+17*dx));
      const gather=broad?Math.min(.026,.13*h):0;
      const width=Math.hypot(p[i+3]-p[i],p[i+5]-p[i+2]);
      // Narrow the stocky blades by height. Support the long, originally
      // single-triangle leaves through the bend so they never end in a thread.
      const span=broad?Math.min(.52*width,h*(.19+.023*turn)):(flip ? .93 : .78)*width;
      const warm=.38*patch+.42*(broad?clamp((t.C[tip]-.2)*10):.24)+.10*(1+turn);
      const compact=h*tall<.16&&bend<(s.rise ? .24 : .44);
      const steps=broad?(compact?4:5):6;
      for(let k=0;k<=steps;k++){
        // Concentrate samples at the turn, especially on upright blades.
        const f=k/steps,u=f+.48*(1-lean)*f*f*(1-f),v=1-u,at=P.length/3;
        // Cubic profile with a higher shoulder on the nodding leaves.
        const rise=h*tall*u*(1.5*v*v+3*(.88+.31*bend)*u*v+(1-.105*bend)*u*u);
        const out=broad?reach*u*u*(.68+.32*u)-6.75*gather*u*v*v:reach*u*(1-.8*v*v);
        const sweep=turn*span*u*v*(.62+u);
        const roll=turn*(.52*u-.14);
        const taper=broad?1-(.34-.29*lean)*smooth((u-.38)/.55):1+.25*u;
        const half=.5*span*v*(.74+2.0*u+.22*u*u)*taper;
        const across=half/Math.sqrt(1+roll*roll);
        const light=u*(1.34-.34*u);
        for(let e=k===steps?0:-1;e<=1;e+=2){
          const a=out-e*across*roll,b=sweep+e*across;
          const U=bx+rx*a-rz*b,V=bz+rz*a+rx*b;
          const X=x+U*c-V*d,Z=z+U*d+V*c;
          P.push(X-s.x,2+s.lift(X,Z)-.035+rise,Z-s.z);
          // Olive shade, fresh green and warmer sunlit ends. Tint varies
          // both across the bank and between leaves of a single crown.
          const gain=255*tint*(1+e*(.055+.03*turn)*v);
          C.push(Math.round(gain*(.058+.04*warm+light*(.13+.16*warm))),
            Math.round(gain*(.173+.055*warm+light*(.308+.084*warm))),
            Math.round(gain*(.043+.054*light-.018*warm)));
        }
        if(k){
          I.push(at-2,at-1,at);
          if(k<steps)I.push(at,at-1,at+1);
        }
      }
      const end=P.length/3-1;
      shade(end-2*steps,end);
    }
  };
}
export async function isleGrass(root,reeds,origin,slice){
  let budget=performance.now();const work=async name=>{await slice(name);budget=performance.now()};const needed=()=>performance.now()-budget>=5;
  const group=new T.Group(),meshes=[],stats={tufts:0,triangles:0,islands:[]};
  group.name='Pond island grass';group.userData.isleGrass=stats;
  root.traverse(m=>{if(m.isMesh&&/^Planting/.test(m.name))meshes.push(m)});
  const steps=grassTuftSteps(meshes,reeds.lowLanding.outline);let q;do{q=steps.next();if(!q.done&&needed())await work("isleGrass gather")}while(!q.done);const kinds=q.value;stats.kinds=kinds.length;
  // A lone blade is not a tuft.
  const full=kinds.filter(t=>t.blades>2||t.I.length>=36),pool=full.length?full:kinds;if(!pool.length)return group;
  // Ground that is already planted keeps what it has.
  const cell=.3,taken=new Set(),spot=(x,z)=>Math.round(x/cell)*4096+Math.round(z/cell);
  for(const {geometry:{attributes:{position:p}}} of meshes)for(let i=0;i<p.count;i++){if(i%2048===0&&needed())await work("isleGrass occupancy");if(p.getY(i)>21.95&&p.getY(i)<24.2)taken.add(spot(p.getX(i),p.getZ(i)))}
  // Clear of trunks, terminals, the battery and the straight run of both loose cables.
  const {slot,first,second}=reeds.relay,local=(q,r)=>[q.x-origin,q.z,r];
  const keep=[...reeds.trunks.map(b=>local(b,b.r+.3)),local(reeds.pedestal,.85),local(reeds.seed,.85),
    ...[slot,first,second].flatMap(u=>[local(u.bank,.8),local(u.outlet,.8)])];
  const runs=[first,second].map(u=>[...local(u.bank,0),...local(u.outlet,0)]);
  const clear=(x,z)=>keep.every(([X,Z,r])=>Math.hypot(x-X,z-Z)>r)&&runs.every(([ax,az,,bx,bz])=>{
    const dx=bx-ax,dz=bz-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz));return Math.hypot(x-ax-t*dx,z-az-t*dz)>.4;
  });
  for(const {plan:s} of reeds.route){
    if(!s)continue;
    let seed=9001+s.seed*733;const random=()=>(seed=(seed*16807)%2147483647)/2147483647;
    const P=[],N=[],C=[],I=[],placed=[],area=Math.PI*s.radius*s.radius,want=Math.round(Math.min(64,2.1*area));
    const lawn=s.seed===0||s.seed===3?lawnWriter(s,P,N,C,I):null;
    for(let tries=0;tries<want*14&&placed.length<want;tries++){
      if(tries%8===0&&needed())await work("isleGrass planting");
      const a=6.2832*random(),k=.9*Math.sqrt(random()),r=k*s.rim(a),x=s.x+r*Math.cos(a),z=s.z+r*Math.sin(a);
      // Thick drifts with open turf between, and only a few strays out on the sand.
      const drift=wave(1.6*x+3,1.6*z),edge=turfEdge(s,a),chance=random();
      if(k>edge-.03?chance>.05:chance>.12+1.5*smooth((drift-.34)/.4))continue;
      const size=(k>edge-.03?.62:.72+.4*smooth((drift-.4)/.4))*(.85+.3*random()),gap=.24+.16*size;
      if(!clear(x,z)||taken.has(spot(x,z))||placed.some(q=>Math.hypot(q[0]-x,q[1]-z)<gap))continue;
      placed.push([x,z]);
      const t=pool[Math.floor(random()*pool.length)],turn=6.2832*random(),c=size*Math.cos(turn),d=size*Math.sin(turn),tall=size*(.85+.35*random()),tint=.88+.24*random(),o=P.length/3;
      // None on the paving.
      if(z>(s.seam??Infinity)-.1)continue;
      if(lawn){
        if(needed())await work("isleGrass leaves");
        lawn(t,x,z,c,d,tall,tint);
        continue;
      }
      for(let i=0;i<t.P.length;i+=3){
        const X=x+t.P[i]*c-t.P[i+2]*d,Z=z+t.P[i]*d+t.P[i+2]*c;
        P.push(X-s.x,2+s.lift(X,Z)-.035+t.P[i+1]*tall,Z-s.z);
        N.push((t.N[i]*c-t.N[i+2]*d)/size,t.N[i+1],(t.N[i]*d+t.N[i+2]*c)/size);
        C.push(t.C[i]*tint,t.C[i+1]*tint,t.C[i+2]*tint);
      }
      for(const i of t.I)I.push(o+i);
    }
    if(!I.length)continue;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(P,3));
    g.setAttribute('normal',lawn?new T.Int8BufferAttribute(N,3,true):new T.Float32BufferAttribute(N,3));
    g.setAttribute('color',lawn?new T.Uint8BufferAttribute(C,3,true):new T.Float32BufferAttribute(C,3));
    g.setIndex(I);
    const m=new T.Mesh(g,meshes[0].material),lod=new T.LOD();
    m.name='Island grass '+s.seed;m.receiveShadow=meshes[0].receiveShadow;m.castShadow=false;
    lod.position.set(s.x,20,s.z);lod.addLevel(m,0);lod.addLevel(new T.Object3D(),GRASS.far);group.add(lod);
    stats.tufts+=placed.length;stats.triangles+=I.length/3;stats.islands.push([s.seed,placed.length,I.length/3]);
  }
  return group;
}
