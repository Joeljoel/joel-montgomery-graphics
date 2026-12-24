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
export function bendPlanting(mesh,isles,bed){
  const p=mesh.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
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
function pieces(p,index){
  const seen=new Map(),up=new Int32Array(p.count);
  for(let i=0;i<p.count;i++){
    const key=Math.round(p.getX(i)*1e3)+','+Math.round(p.getY(i)*1e3)+','+Math.round(p.getZ(i)*1e3);
    if(!seen.has(key))seen.set(key,i);up[i]=seen.get(key);
  }
  const root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
  for(let t=0;t<index.count;t+=3){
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
export function bendIsles(mesh,isles,bed,ridge){
  const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color,index=g.index;
  const root=pieces(p,index),box=new Map();
  for(let i=0;i<p.count;i++){
    const r=root(i),b=box.get(r)||{n:0,x:0,z:0,low:99,high:-99};box.set(r,b);
    b.n++;b.x+=p.getX(i);b.z+=p.getZ(i);b.low=Math.min(b.low,p.getY(i));b.high=Math.max(b.high,p.getY(i));
  }
  // The authored islands reach from the floor to the flat top. Shore rocks and the ridge do neither.
  const old=new Set();
  for(const [r,b] of box)if(b.low<18.6&&b.high<22.1&&isles.some(s=>Math.hypot(b.x/b.n-s.x,b.z/b.n-s.z)<.5*s.radius))old.add(r);
  const P=[],N=[],C=[],rock=[],out=[],at=new Int32Array(p.count).fill(-1);
  for(let i=0;i<p.count;i++){
    if(old.has(root(i)))continue;
    const s=slide(isles,p,i),x=p.getX(i),z=p.getZ(i);at[i]=P.length;
    P.push([x,p.getY(i)+(s?.rise?s.lift(x,z):0),z]);N.push([n.getX(i),n.getY(i),n.getZ(i)]);C.push([c.getX(i),c.getY(i),c.getZ(i)]);rock.push(c.getX(i)>c.getY(i));
  }
  for(let t=0;t<index.count;t+=3){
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
      const [a,b,d]=[P[out[t]],P[out[t+1]],P[out[t+2]]],u=[0,1,2].map(k=>b[k]-a[k]),v=[0,1,2].map(k=>d[k]-a[k]);
      const w=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      for(let k=0;k<3;k++)for(let e=0;e<3;e++)N[out[t+k]][e]+=w[e];
    }
    // Where turf meets rock two rings share one line. They keep one shared normal.
    rings.forEach((ring,r)=>{if(ring.twin)for(let i=0;i<m;i++){const a=o+(r-1)*m+i,b=a+m;N[a]=N[a].map((v,k)=>v+N[b][k]);N[b]=[...N[a]]}});
    for(let i=first;i<P.length;i++){const l=Math.hypot(...N[i])||1;N[i]=N[i].map(v=>v/l)}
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
    const big=s.radius>2.5,m=big?48:32,rings=[];
    const top=(f,turf,twin)=>rings.push(marks(Array.from({length:m},(_,i)=>{
      const a=i*2*Math.PI/m,e=turfEdge(s,a),k=turf?f*e:e+(1-e)*f,r=k*s.rim(a),x=s.x+r*Math.cos(a),z=s.z+r*Math.sin(a),t=tone(x,z);
      // Turf dries out towards its edge and the sand beside it holds a little green.
      const c=turf?mix(TURF,STONE,.38*smooth((f-.72)/.28)):mix(STONE,TURF,.3*(1-smooth(f/.6)));
      return {p:[x,22+s.lift(x,z),z],c:c.map(v=>v*t)};
    }),!turf,!!twin));
    for(const f of big?[.2,.42,.64,.84,1]:[.35,.7,1])top(f,true);
    top(0,false,true);for(const f of big?[.3,.62,1]:[.5,1])top(f,false);
    rings.push(...bank(at=>Array.from({length:m},(_,i)=>{
      const a=i*2*Math.PI/m,[d,y]=at(i,m),r=s.rim(a)+d*s.spread(a);return bankAt(s.x+r*Math.cos(a),y,s.z+r*Math.sin(a));
    }),s.seed));
    sheet(rings,{p:[s.x,22+s.lift(s.x,s.z),s.z],c:TURF.map(v=>v*tone(s.x,s.z))});
  }
  // The approved ridge keeps its shape. Only its foot gains the same bank.
  for(const line of ridge){
    let q=line.filter((_,i)=>i%3===0),area=0;
    q.forEach((a,i)=>{const b=q[(i+1)%q.length];area+=a[0]*b[1]-b[0]*a[1]});if(area<0)q.reverse();
    const side=q.map((_,i)=>{const a=q[(i+q.length-1)%q.length],b=q[(i+1)%q.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[1]-a[1])/l,(a[0]-b[0])/l]});
    const ring=at=>q.map((a,i)=>{const [d,y]=at(i,q.length);return bankAt(a[0]+d*side[i][0],y,a[1]+d*side[i][1])});
    sheet([marks(ring(()=>[-.15,21.75]),true),...bank(ring,2).slice(1)]);
  }
  const flat=list=>new T.BufferAttribute(new Float32Array(list.flat()),3);
  g.setAttribute('position',flat(P));g.setAttribute('normal',flat(N));g.setAttribute('color',flat(C));g.setIndex(out);
  g.computeBoundingSphere();g.computeBoundingBox();
  mesh.userData.pondIsles={before:index.count/3,after:out.length/3,replaced:old.size};mesh.userData.rock=rock;
}
// The drawn floor and its growth. Each quarter of the pond is dropped entirely once the camera is
// well away; the plain floor underneath closes the view from there.
export function pondGrowth(reeds,origin){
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
      let x=bed.x0+i*bed.step,z=bed.z0+j*bed.step;const y=grid[j*nx+i],r=Math.hypot(x-SHAFT.x,z-SHAFT.z);
      inside.push(r<SHAFT.r);if(r<SHAFT.r&&r>1){x=SHAFT.x+(x-SHAFT.x)*SHAFT.r/r;z=SHAFT.z+(z-SHAFT.z)*SHAFT.r/r}
      P.push(x,y,z);const w=wave(.7*x,.7*z);
      C.push(...mix(mix(SILT,STONE,.55*smooth((y-18.9)/1.1)),MOSS,.85*smooth((w-.42)/.35)).map(v=>v*(.85+.3*wave(2.3*z,2.3*x))));
    }
    const tri=(a,b,c)=>{if(!(inside[a]&&inside[b]&&inside[c]))I.push(a,b,c)};
    for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i;tri(a,a+nx,a+1);tri(a+1,a+nx,a+nx+1)}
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
    const x=-124+85*random(),z=-114+48*random(),kind=random(),turn=6.283*random(),size=random();
    if(!reeds.water.contains(x+origin,z)||Math.hypot(x-SHAFT.x,z-SHAFT.z)<14||bed.clear(x,z)<.35)continue;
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
  quarter.forEach((data,k)=>put(data,leaf,k&1?-61.5:-104,k&2?-78:-102,48));
  group.userData.pondGrowth=stats;
  return group;
}
