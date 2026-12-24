import * as T from './vendor/three.module.min.js';
// Draws the Battery Pond islands, their underwater banks, the pond floor and what grows on it.
// greybox.js owns every height: pondIslePlan() for the islands and reeds.bed for the floor.
const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
// Linear colours, taken from the authored model where it has them.
const STONE=[.5,.3,.14],TURF=[.22,.33,.05],WET=[.33,.2,.1],MOSS=[.09,.19,.045],SILT=[.2,.18,.1];
const SHAFT={x:-62,z:-92,r:13.42};
const wave=(x,z)=>.5+.27*Math.sin(.83*x+.41*z+.6)+.23*Math.sin(1.07*z-.62*x+2.1);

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
function slide(isles,p,i){
  const x=p.getX(i),z=p.getZ(i),hit=nearest(isles,x,z);if(!hit)return null;
  const {s,a,k}=hit,w=k<1?smooth((k-.3)/.7):1-smooth((k-1.12)/.38),f=1+(s.bend(a)-1)*w;
  p.setX(i,s.x+(x-s.x)*f);p.setZ(i,s.z+(z-s.z)*f);
  return s;
}
// Reeds and ferns keep their feet in the mud and rise with the ground above it.
export async function bendPlanting(mesh,isles,bed,slice){
  let budget=performance.now();
  const p=mesh.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
    if(i%1024===0&&performance.now()-budget>=5){await slice(mesh.name+" bend chunk");budget=performance.now()}
    const s=slide(isles,p,i),foot=p.getY(i);
    // Every stem starts in the bank or the floor below it, not in open water.
    if(foot<21.6&&foot>21.3){p.setY(i,Math.min(foot,bed.at(p.getX(i),p.getZ(i))-.06));continue}
    if(!s?.rise)continue;
    const x=p.getX(i),z=p.getZ(i),k=Math.hypot(x-s.x,z-s.z)/s.rim(Math.atan2(z-s.z,x-s.x));
    p.setY(i,p.getY(i)+s.lift(x,z)*(1-smooth((k-1)/.35))*clamp((p.getY(i)-21.55)/.45));
  }
  p.needsUpdate=true;mesh.geometry.computeBoundingSphere();mesh.geometry.computeBoundingBox();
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
  const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color,index=g.index;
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
    const s=slide(isles,p,i),x=p.getX(i),z=p.getZ(i);at[i]=P.length;
    P.push([x,p.getY(i)+(s?.rise?s.lift(x,z):0),z]);N.push([n.getX(i),n.getY(i),n.getZ(i)]);C.push([c.getX(i),c.getY(i),c.getZ(i)]);rock.push(c.getX(i)>c.getY(i));
  }
  for(let t=0;t<index.count;t+=3){
    if(t%3072===0&&checkpoint.needed())await checkpoint("retained faces");
    const q=[0,1,2].map(k=>at[index.getX(t+k)]);if(q[0]>=0)out.push(...q);
  }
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
  const flat=list=>new T.BufferAttribute(new Float32Array(list.flat()),3);
  g.setAttribute('position',flat(P));g.setAttribute('normal',flat(N));g.setAttribute('color',flat(C));g.setIndex(out);
  g.computeBoundingSphere();g.computeBoundingBox();
  mesh.userData.pondIsles={before:index.count/3,after:out.length/3,replaced:old.size};mesh.userData.rock=rock;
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
    at[i]=P.length/3;P.push(...(moved.get(i)||V(i)));N.push(...soft(i));C.push(...hue(i));if(deep===4)C.push(c.getW(i));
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
  for(const [k,data,size] of [['position',P,3],['normal',N,3],['color',C,deep]])g.setAttribute(k,new T.Float32BufferAttribute(data,size));
  g.setIndex(I);g.computeBoundingSphere();g.computeBoundingBox();
  stats.after=I.length/3;mesh.userData.pondReeds=stats;return stats;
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
    for(const [k,v] of [['position',P],['normal',N],['color',C]])g.setAttribute(k,new T.Float32BufferAttribute(v,3));
    g.setIndex(I);
    const m=new T.Mesh(g,meshes[0].material),lod=new T.LOD();
    m.name='Island grass '+s.seed;m.receiveShadow=meshes[0].receiveShadow;m.castShadow=false;
    lod.position.set(s.x,20,s.z);lod.addLevel(m,0);lod.addLevel(new T.Object3D(),GRASS.far);group.add(lod);
    stats.tufts+=placed.length;stats.triangles+=I.length/3;stats.islands.push([s.seed,placed.length,I.length/3]);
  }
  return group;
}
