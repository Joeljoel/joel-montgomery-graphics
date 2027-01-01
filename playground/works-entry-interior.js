// Filter Works. The air-handling wall, fitted court and hall portal seen when you
// turn back towards the way in. View only: every fitting below head height stays
// within .36 of the wall it is bolted to, and the ducts run above it.
//
// Two static batches (court, return leg), each one PBR draw, one lens draw and one
// additive wash. They replace nine caged lamps that drew separately. The finish
// program and filtered reflection cards are the ones the hall compressors use.
// The light on the steel is painted into COLOR_0, so there is no new scene light.
import * as T from './vendor/three.module.min.js';
import {finishShader} from './park-finishes.js?v=0.1731.0-dev';

const coat=(hex,metal,rough)=>({c:new T.Color(hex),m:Math.round(metal*255),r:Math.round(rough*255)});
const gap=coat(0x0e2030,0,.8),plinth=coat(0x1b3346,.1,.55),fold=coat(0x2b4c60,.12,.5),
  lower=coat(0x1f6c7e,0,.4),lowerRim=coat(0x2b8494,0,.36),
  upper=coat(0x67848f,.08,.46),upperRim=coat(0x8ca6b0,.1,.4),
  frame=coat(0x24566a,.05,.42),aqua=coat(0x1d9aa6,0,.3),duct=coat(0x2f9fae,.04,.34),
  steel=coat(0xb5c7d1,.82,.36),bright=coat(0xdfe8e8,.9,.27),iron=coat(0x4d6475,.6,.48),
  shell=coat(0xc9d6d6,.12,.34),barrel=coat(0x9db3be,.62,.38),throat=coat(0x081622,0,.8),amber=coat(0xffb922,0,.34);

const FLOOR=8,RAIL=11.97,up=new T.Vector3(0,1,0);
const V=(x,y,z)=>new T.Vector3(x,y,z);
// A wall seen face on: a runs along it, y is world height, d comes out of it.
const face=(at,along,out)=>{
  const f=(a,y,d)=>at.clone().addScaledVector(along,a).addScaledVector(up,y).addScaledVector(out,d);
  f.dir=(a,y,d)=>V(0,0,0).addScaledVector(along,a).addScaledVector(up,y).addScaledVector(out,d);
  return f;
};

export {coat,face,fitter};
function fitter(lamps){
  const pos=[],nor=[],rgb=[],mr=[],ix=[];
  const lens={pos:[],rgb:[],ix:[]},wash={pos:[],rgb:[],uv:[],ix:[]};
  const e=V(0,0,0),q=V(0,0,0),h=V(0,0,0);
  // Painted light: a quiet floor-to-ceiling fall, then each fitting's own pool.
  function lit(p,n){
    let k=.70+.14*Math.min(1,Math.max(0,(p.y-FLOOR)/4.5))+.05*n.y;
    for(const l of lamps){
      e.copy(l.at).sub(p);const d2=e.lengthSq();
      if(d2>64)continue;
      const facing=Math.max(0,.45+.55*e.dot(n)/Math.sqrt(d2+.01));
      k+=l.power*facing/(1+.62*d2);
    }
    return k;
  }
  function vertex(c,p,n,t=1){
    const k=lit(p,n)*t;
    pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);
    for(const v of [c.c.r,c.c.g,c.c.b])rgb.push(Math.min(1,v*k));
    mr.push(c.m,c.r);
    return pos.length/3-1;
  }
  const at=(v,i)=>v.set(pos[3*i],pos[3*i+1],pos[3*i+2]);
  // Wind each triangle to its own shading normal. Slivers are dropped.
  function tri(a,b,c){
    at(e,a);at(q,b).sub(e);at(h,c).sub(e);q.cross(h);
    if(q.lengthSq()<1e-14)return;
    if(q.x*(nor[3*a]+nor[3*b]+nor[3*c])+q.y*(nor[3*a+1]+nor[3*b+1]+nor[3*c+1])+q.z*(nor[3*a+2]+nor[3*b+2]+nor[3*c+2])<0)ix.push(a,c,b);
    else ix.push(a,b,c);
  }
  const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)};

  // Outline of a round-cornered plate, inset i, starting at the lower right corner.
  const arcs=3;
  function outline(a0,a1,y0,y1,r,i){
    const k=Math.max(0,r-i),out=[];
    for(const [cx,cy,s] of [[a1-r,y0+r,3],[a1-r,y1-r,0],[a0+r,y1-r,1],[a0+r,y0+r,2]])
      for(let j=0;j<=arcs;j++){
        const t=(s+j/arcs)*Math.PI/2,u=Math.cos(t),v=Math.sin(t);
        const x=i>r?(i-r)*Math.sign(Math.cos((s+.5)*Math.PI/2)):0,y=i>r?(i-r)*Math.sign(Math.sin((s+.5)*Math.PI/2)):0;
        out.push([cx+k*u-x,cy+k*v-y,u,v]);
      }
    return out;
  }
  // Pressed plate or rolled frame: [inset, out, coat, tint] stations over one outline.
  // The coat names the surface that arrives at that station. grid closes the front.
  function plate(f,a0,a1,y0,y1,r,steps,grid){
    r=Math.min(r,(a1-a0)/2,(y1-y0)/2);
    let last=steps[0],ring=outline(a0,a1,y0,y1,r,last[0]);
    for(const s of steps.slice(1)){
      const next=outline(a0,a1,y0,y1,r,s[0]),di=s[0]-last[0],dd=s[1]-last[1],len=Math.hypot(di,dd)||1,n=ring.length;
      const row=[];
      for(let i=0;i<n;i++){
        const N=f.dir(ring[i][2]*dd/len,ring[i][3]*dd/len,di/len);
        row.push(vertex(s[2],f(ring[i][0],ring[i][1],last[1]),N,last[3]??1),vertex(s[2],f(next[i][0],next[i][1],s[1]),N,s[3]??1));
      }
      for(let i=0;i<n;i++){const j=(i+1)%n;quad(row[2*i],row[2*j],row[2*j+1],row[2*i+1])}
      ring=next;last=s;
    }
    if(!grid)return;
    // Nine-slice front, so a broad panel carries a smooth painted gradient.
    const [c,nu,nv]=grid,[i,d]=last,k=Math.max(.001,r-i),N=f.dir(0,0,1);
    const A0=a0+i,A1=a1-i,Y0=y0+i,Y1=y1-i;
    const as=[A0,...Array.from({length:nu+1},(_,j)=>A0+k+(A1-A0-2*k)*j/nu),A1];
    const ys=[Y0,...Array.from({length:nv+1},(_,j)=>Y0+k+(Y1-Y0-2*k)*j/nv),Y1];
    const W=as.length,id=new Map(),get=(x,y)=>{
      const key=y*W+x;if(!id.has(key))id.set(key,vertex(c,f(as[x],ys[y],d),N));return id.get(key);
    };
    for(let y=0;y<ys.length-1;y++)for(let x=0;x<W-1;x++){
      const cx=x===0||x===W-2,cy=y===0||y===ys.length-2;
      if(!(cx&&cy)){quad(get(x,y),get(x+1,y),get(x+1,y+1),get(x,y+1));continue}
      const hx=x?x:1,hy=y?y:1,hub=get(hx,hy),s=(x?(y?0:3):(y?1:2));
      let prev;
      for(let j=0;j<=arcs;j++){
        const t=(s+j/arcs)*Math.PI/2,v=vertex(c,f(as[hx]+k*Math.cos(t),ys[hy]+k*Math.sin(t),d),N);
        if(j)tri(hub,prev,v);prev=v;
      }
    }
  }
  // A constant section [y, out, coat] along the wall. smooth rolls it.
  function rail(f,a0,a1,section,smooth=false,cuts=6,caps=true){
    const S=section.length-1,ns=[];
    for(let i=0;i<S;i++){const [y,d]=section[i],[Y,D]=section[i+1],l=Math.hypot(Y-y,D-d);ns.push([(D-d)/-l,(Y-y)/l])}
    for(let i=0;i<S;i++){
      const c=section[i+1][2],near=smooth&&i?[(ns[i-1][0]+ns[i][0])/2,(ns[i-1][1]+ns[i][1])/2]:ns[i];
      const far=smooth&&i<S-1?[(ns[i][0]+ns[i+1][0])/2,(ns[i][1]+ns[i+1][1])/2]:ns[i];
      let p;
      for(let j=0;j<=cuts;j++){
        const a=a0+(a1-a0)*j/cuts;
        const v=[[section[i],near],[section[i+1],far]].map(([s,n])=>vertex(c,f(a,s[0],s[1]),f.dir(0,n[0],n[1]).normalize()));
        if(j)quad(p[0],v[0],v[1],p[1]);p=v;
      }
    }
    if(caps)for(const [a,n] of [[a0,-Math.sign(a1-a0)],[a1,Math.sign(a1-a0)]]){
      const v=section.map(s=>vertex(s[2]??section[1][2],f(a,s[0],s[1]),f.dir(n,0,0)));
      for(let i=1;i<S;i++)tri(v[0],v[i],v[i+1]);
    }
  }
  // Turned part about an axis: [radius, station, coat, tint]. dome blends its normals.
  function turned(o,axis,steps,n=20,dome=false){
    const side=Math.abs(axis.y)>.9?V(1,0,0):V(0,1,0),b=V(0,0,0).crossVectors(axis,side).normalize();side.crossVectors(b,axis);
    const slope=[];
    for(let i=1;i<steps.length;i++){const dr=steps[i][0]-steps[i-1][0],ds=steps[i][1]-steps[i-1][1],l=Math.hypot(dr,ds)||1;slope.push([ds/l,-dr/l])}
    const mix=(a,c)=>c&&dome?[(a[0]+c[0])/2,(a[1]+c[1])/2]:a;
    for(let i=1;i<steps.length;i++){
      const s=slope[i-1],ends=[[steps[i-1],mix(s,slope[i-2])],[steps[i],mix(s,slope[i])]];
      let p;
      for(let j=0;j<=n;j++){
        const t=2*Math.PI*j/n,u=side.clone().multiplyScalar(Math.cos(t)).addScaledVector(b,Math.sin(t));
        const v=ends.map(([[r,z,,k],N])=>vertex(steps[i][2],o.clone().addScaledVector(axis,z).addScaledVector(u,r),
          u.clone().multiplyScalar(N[0]).addScaledVector(axis,N[1]).normalize(),k??1));
        if(j)quad(p[0],v[0],v[1],p[1]);p=v;
      }
    }
  }
  // Round duct through corner points, each corner a true quarter bend of the given radius.
  function run(c,points,r,bend,n=20,spacing=1.3){
    const path=[],P=points.map(p=>V(...p));
    const line=(a,b)=>{const m=Math.max(1,Math.ceil(a.distanceTo(b)/spacing)),d=b.clone().sub(a).normalize();
      for(let i=0;i<=m;i++)path.push([a.clone().lerp(b,i/m),d])};
    let from=P[0];
    for(let i=1;i<P.length-1;i++){
      const a=P[i].clone().sub(P[i-1]).normalize(),b=P[i+1].clone().sub(P[i]).normalize();
      const s=P[i].clone().addScaledVector(a,-bend),t=P[i].clone().addScaledVector(b,bend),o=s.clone().addScaledVector(b,bend);
      line(from,s);
      for(let j=1;j<8;j++){const w=j/8*Math.PI/2;
        path.push([o.clone().addScaledVector(b,-bend*Math.cos(w)).addScaledVector(a,bend*Math.sin(w)),a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b,Math.sin(w))])}
      from=t;
    }
    line(from,P.at(-1));
    // Carry one frame along the run; every bend lies in a plane, so it never twists.
    let u=Math.abs(path[0][1].y)>.9?V(1,0,0):V(0,1,0),prev;
    for(const [p,d] of path){
      u.addScaledVector(d,-u.dot(d)).normalize();
      const b=V(0,0,0).crossVectors(d,u),row=[];
      for(let j=0;j<=n;j++){
        const t=2*Math.PI*j/n,N=u.clone().multiplyScalar(Math.cos(t)).addScaledVector(b,Math.sin(t));
        row.push(vertex(c,p.clone().addScaledVector(N,r),N,.86+.14*N.y));
      }
      if(prev)for(let j=0;j<n;j++)quad(prev[j],row[j],row[j+1],prev[j+1]);
      prev=row;
    }
  }
  const joint=(p,axis,r,wide=.09)=>turned(V(...p).addScaledVector(axis,-wide),axis,
    [[r,0,steel],[r+.09,0,iron],[r+.09,wide-.012,steel],[r+.06,wide-.012,iron],[r+.06,wide+.012,iron],[r+.09,wide+.012,steel],[r+.09,2*wide,steel],[r,2*wide,iron]],20);
  const bolt=(f,a,y,d)=>turned(f(a,y,d),f.dir(0,0,1),[[.05,0,iron],[.04,.034,steel],[0,.034,steel]],6);

  // Cast bulkhead light: rolled steel bezel round a domed diffuser.
  function light(wall,a,y,w,t,power=1,base=.17){
    const f=(u,v,h)=>wall(u,v,h+base);f.dir=wall.dir;
    const r=Math.min(w,t)/2;
    plate(f,a-w/2-.13,a+w/2+.13,y-t/2-.13,y+t/2+.13,r+.13,[[0,0],[0,.11,frame],[.03,.15,steel],[.085,.15,bright],[.13,.1,iron]]);
    const rows=[[0,.1,.62],[.35*r,.135,.92],[.8*r,.155,1.2]],start=lens.pos.length/3;
    let n;
    for(const [i,d,k] of rows){
      const loop=outline(a-w/2,a+w/2,y-t/2,y+t/2,r,i);n=loop.length;
      for(const [u,v] of loop){const p=f(u,v,d);lens.pos.push(p.x,p.y,p.z);lens.rgb.push(.93*k,1.06*k,1.04*k)}
    }
    const front=f.dir(0,0,1),L=(i,j,k)=>{
      const g=m=>V(...lens.pos.slice(3*m,3*m+3)),o=g(i),x=g(j).sub(o).cross(g(k).sub(o));
      if(x.lengthSq()>1e-14)lens.ix.push(...(x.dot(front)<0?[i,k,j]:[i,j,k]));
    };
    for(let k=0;k<2;k++)for(let i=0;i<n;i++){const j=(i+1)%n,s=start+k*n;L(s+i,s+j,s+n+j);L(s+i,s+n+j,s+n+i)}
    for(let i=1;i<n-1;i++)L(start+2*n,start+2*n+i,start+2*n+i+1);
    glow(f,a,y,.045,w+2.5,t+2.5,.2*power);
  }
  function glow(f,a,y,d,w,h,k,tint=[.72,.95,1]){
    const s=wash.pos.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      const p=f(a+(u-.5)*w,y+(v-.5)*h,d);wash.pos.push(p.x,p.y,p.z);wash.uv.push(u,v);wash.rgb.push(tint[0]*k,tint[1]*k,tint[2]*k);
    }
    const o=V(...wash.pos.slice(3*s,3*s+3)),x=V(...wash.pos.slice(3*s+3,3*s+6)).sub(o).cross(V(...wash.pos.slice(3*s+6,3*s+9)).sub(o));
    wash.ix.push(...(x.dot(f.dir(0,0,1))<0?[s,s+2,s+1,s,s+3,s+2]:[s,s+1,s+2,s,s+2,s+3]));
  }
  // Intake register: rolled surround, dark throat and folded blades.
  function register(f,a,y,w,h,d,rows){
    const l=a-w/2,r=a+w/2,b=y-h/2,t=y+h/2;
    plate(f,l,r,b,t,.16,[[0,d],[0,d+.1,frame],[.035,d+.14,steel],[.11,d+.14,bright],[.15,d+.02,iron,.5]],[throat,1,1]);
    const p=(h-.34)/rows;
    for(let i=0;i<rows;i++){
      const v=b+.17+p*i;
      rail(f,l+.15,r-.15,[[v+.1*p,d+.115,iron],[v+.24*p,d+.128,bright],[v+.92*p,d+.03,steel]],false,1,false);
    }
    for(const u of [l+.075,r-.075])for(const v of [b+.16,t-.16])bolt(f,u,v,d+.135);
  }
  // One length of fitted wall between the given post lines.
  function wall(f,posts,top,d,{low=[],high=true}={}){
    const a=posts[0],b=posts.at(-1);
    rail(f,a,b,[[FLOOR,d+.12,plinth],[FLOOR+.42,d+.12,plinth],[FLOOR+.5,d+.07,steel],[FLOOR+.54,d,iron]],false,posts.length*2);
    for(let i=0;i<posts.length-1;i++){
      const p=posts[i]+.055,q=posts[i+1]-.055,wide=q-p;
      const panel=(y0,y1,c,rim,nv)=>{
        plate(f,p,q,y0,y1,.16,[[0,d,,.6],[0,d+.05,rim,.8],[.035,d+.08,rim]],[c,4,nv]);
        for(const u of [p+.13,q-.13])for(const v of [y0+.13,y1-.13])bolt(f,u,v,d+.08);
      };
      panel(FLOOR+.62,RAIL-.3,lower,lowerRim,4);
      // Pressed field, so a plain bay still turns light at its edge.
      if(!low.includes(i)&&wide>1.2)plate(f,p+.3,q-.3,FLOOR+1,RAIL-.68,.2,[[0,d+.08],[.06,d+.115,lowerRim]],[lower,3,3]);
      if(high)panel(RAIL+.52,top,upper,upperRim,top>16?7:3);
    }
    // One rolled aqua fender under a bright lip, at the height the bare bays had.
    const R=[];for(let j=0;j<=6;j++){const t=-Math.PI/2+j*Math.PI/6;R.push([RAIL+.19*Math.sin(t),d+.09+.13*Math.cos(t),aqua])}
    rail(f,a,b,[[RAIL-.19,d,frame],...R,[RAIL+.19,d,frame]],true,posts.length*3);
    rail(f,a,b,[[RAIL+.29,d,iron],[RAIL+.29,d+.1,iron],[RAIL+.33,d+.13,bright],[RAIL+.41,d+.13,steel],[RAIL+.45,d+.1,bright],[RAIL+.45,d,iron]],false,posts.length*3);
  }
  function build(parent,name,mats){
    const g=new T.Group();g.name=name;
    const add=(suffix,geo,mat)=>{const m=new T.Mesh(geo,mat);m.name=name+suffix;m.castShadow=false;m.receiveShadow=mat===mats.steel;m.updateMatrix();m.matrixAutoUpdate=false;g.add(m);return m};
    const index=(list,count)=>new T.BufferAttribute(count>65535?new Uint32Array(list):new Uint16Array(list),1);
    const s=new T.BufferGeometry();
    s.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    s.setAttribute('normal',new T.BufferAttribute(Int16Array.from(nor,v=>Math.round(v*32767)),3,true));
    s.setAttribute('color',new T.BufferAttribute(Uint16Array.from(rgb,v=>Math.round(v*65535)),3,true));
    s.setAttribute('parkMR',new T.BufferAttribute(new Uint8Array(mr),2,true));
    s.setIndex(index(ix,pos.length/3));add(' steel',s,mats.steel);
    if(!lens.ix.length&&!wash.ix.length&&!mats.lens&&!mats.wash){parent.add(g);return g}
    const l=new T.BufferGeometry();
    l.setAttribute('position',new T.Float32BufferAttribute(lens.pos,3));l.setAttribute('color',new T.Float32BufferAttribute(lens.rgb,3));
    l.setIndex(index(lens.ix,lens.pos.length/3));add(' lenses',l,mats.lens);
    const w=new T.BufferGeometry();
    w.setAttribute('position',new T.Float32BufferAttribute(wash.pos,3));w.setAttribute('uv',new T.Float32BufferAttribute(wash.uv,2));
    w.setAttribute('color',new T.Float32BufferAttribute(wash.rgb,3));w.setIndex(index(wash.ix,wash.pos.length/3));
    add(' light wash',w,mats.wash).renderOrder=2;
    parent.add(g);return g;
  }
  return {plate,rail,turned,run,joint,bolt,light,glow,register,wall,build};
}

// The exact WorksReturn dressing these fittings take over: posts, bands, louvres and
// strip lamps on the west and south faces. The full-height cassettes behind stay.
const RETURN_STEEL=44292,RETURN_LAMPS=1728;
function clearFaces(mesh){
  const p=mesh.geometry.attributes.position,ix=mesh.geometry.index,out=[];
  const inside=(v,b)=>{const x=p.getX(v),y=p.getY(v),z=p.getZ(v);return x>=b[0]&&x<=b[1]&&y>=b[2]&&y<=b[3]&&z>=b[4]&&z<=b[5]};
  const west=[54.055,54.4,7.99,18.46,29.99,48.01],south=[53.99,65.01,7.99,18.46,47.8,47.945];
  const slab=[54.01,54.095,8.02,18.43,30,48];     // the backing cassettes
  for(let i=0;i<ix.count;i+=3){
    const t=[ix.getX(i),ix.getX(i+1),ix.getX(i+2)];
    if(t.every(v=>inside(v,west))&&!t.every(v=>inside(v,slab))||t.every(v=>inside(v,south)))continue;
    out.push(...t);
  }
  const removed=(ix.count-out.length)/3;
  mesh.geometry.setIndex(new T.BufferAttribute(p.count>65535?new Uint32Array(out):new Uint16Array(out),1));
  return removed;
}

export function worksEntryInterior(finishAsset){
  let mats;
  const materials=()=>{
    if(mats)return mats;
    const metal=new T.MeshStandardMaterial({vertexColors:true});
    metal.name='Works entry finish';metal.onBeforeCompile=finishShader;metal.customProgramCacheKey=()=>'park-mr-1';
    finishAsset?.visor?.(metal);metal.envMapIntensity=.9;
    const n=32,data=new Uint8Array(n*n*4).fill(255);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const r=Math.min(1,Math.hypot(i-15.5,j-15.5)/15.5),v=Math.round(255*(1-r*r)**2.2);
      data.fill(v,(j*n+i)*4,(j*n+i)*4+3);
    }
    const map=new T.DataTexture(data,n,n,T.RGBAFormat);map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
    return mats={steel:metal,lens:new T.MeshBasicMaterial({vertexColors:true}),
      wash:new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
        polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4})};
  };
  const lamp=(x,y,z,power=1.3)=>({at:V(x,y,z),power});

  // The first room inside the shutter, x 47.62..64.45, z 20..30, under a 14.6 ceiling.
  function court(parent,{x0,x1,turn,pitch}){
    const north=face(V(0,0,20),V(1,0,0),V(0,0,1)),south=face(V(0,0,30),V(1,0,0),V(0,0,-1)),
      end=face(V(x1+.05,0,0),V(0,0,1),V(-1,0,0));
    // The roof frame lies flat: its second axis is world z.
    const flat=(a,z,d)=>V(a,14.6-d,z);flat.dir=(a,z,d)=>V(a,-d,z);
    const line=k=>turn+k*pitch,wallLights=[-1.5,1.5,3.5].map(line),overhead=[-1.5,.5,2.5].map(line);
    const k=fitter([...wallLights.map(x=>lamp(x,12.95,20.9)),lamp(line(-1.5),12.75,29.1),lamp(x1-.8,12.95,25),
      ...overhead.flatMap(x=>[lamp(x,13.9,23.9,.7),lamp(x,13.9,26.1,.7)])]);
    const top=14.5,d=.07;
    k.wall(north,[x0+.62,line(-2),line(-1),turn,line(1),line(2),line(3),line(4),x1-.02],top,d,{low:[4]});
    k.wall(south,[x0+.62,line(-2),line(-1),turn-.02],top,d);
    k.wall(end,[20.1,22.5,25,27.5,29.9],top,d,{low:[1,2]});
    k.register(north,line(1.5),10.15,1.5,1.7,d+.08,6);
    for(const z of [23.75,26.25])k.register(end,z,10.15,1.8,1.7,d+.08,6);
    for(const x of wallLights)k.light(north,x,12.97,1.25,.3,1,.14);
    k.light(south,line(-1.5),12.8,1.25,.24,1,.14);
    k.light(end,25,12.97,1.6,.3,1,.14);
    // Supply pair: out of the north wall beside the gate, along it, round the corner and out through the turn.
    const zN=20.44,xE=x1-.4;
    k.run(duct,[[x0+.98,13.98,20.05],[x0+.98,13.98,zN],[xE,13.98,zN],[xE,13.98,29.9]],.17,.38,14);
    k.run(steel,[[x0+.98,13.6,20.05],[x0+.98,13.6,zN-.04],[xE+.04,13.6,zN-.04],[xE+.04,13.6,29.9]],.1,.34,12);
    for(const x of [-2,-1,1,3].map(line)){
      k.joint([x,13.98,zN],V(1,0,0),.17,.05);
      k.plate(north,x-.07,x+.07,13.42,14.2,.05,[[0,d],[0,.3,iron],[.02,.32,steel]],[iron,1,1]);
    }
    for(const z of [22.5,27.5]){
      k.joint([xE,13.98,z],V(0,0,1),.17,.05);
      k.plate(end,z-.07,z+.07,13.42,14.2,.05,[[0,d],[0,.3,iron],[.02,.32,steel]],[iron,1,1]);
    }
    // Ceiling luminaires sit between the ribs. Their housings stop level with the rib foot.
    for(const x of overhead){
      k.plate(flat,x-.36,x+.36,22.9,27.1,.2,[[0,0],[0,.12,frame],[.05,.17,frame],[.09,.17,steel]],[fold,1,4]);
      k.light(flat,x,25,.26,3.5,.45,.15);
      const floor=(a,z,h)=>V(a,8.04+h,z);floor.dir=(a,z,h)=>V(a,h,z);
      k.glow(floor,x,25,0,4.1,7.4,.085);
    }
    // Gate surround: rolled guide covers and lintel, wholly outside the clear opening.
    for(const f of [north,south]){
      k.plate(f,x0+.02,x0+.6,FLOOR+.02,14.2,.14,[[0,0],[0,.24,frame],[.05,.31,lowerRim],[.12,.33,frame]],[frame,1,6]);
      k.plate(f,x0+.2,x0+.42,FLOOR+.7,13.3,.11,[[0,.33],[.02,.345,bright],[.05,.335,iron]],[aqua,1,6]);
      k.rail(f,x0+.01,x0+.61,[[FLOOR,.35,plinth],[FLOOR+.46,.35,plinth],[FLOOR+.5,.31,steel],[FLOOR+.5,0,iron]],false,1);
    }
    const lintel=face(V(x0,0,0),V(0,0,1),V(1,0,0));
    k.rail(lintel,20,30,[[14.6,.62,frame],[14.32,.62,frame],[14.24,.56,bright],[14.22,.48,steel],[14.22,.06,iron],[14.3,.02,iron],[14.6,.02,frame]].reverse(),false,10,false);
    return k.build(parent,'Filter Works fitted entry',materials());
  }

  // The turn and the hall portal, x 54..69, z 30..48. Needs the exact WorksReturn export.
  function fitReturn(kit,steelMesh,lampMesh){
    if(steelMesh?.geometry.index?.count!==RETURN_STEEL||lampMesh?.geometry.index?.count!==RETURN_LAMPS)return;
    clearFaces(steelMesh);clearFaces(lampMesh);
    const west=face(V(54,0,0),V(0,0,1),V(1,0,0)),south=face(V(0,0,48),V(1,0,0),V(0,0,-1)),
      header=face(V(0,0,30),V(1,0,0),V(0,0,1));
    const pitch=18/7,z=i=>48-i*pitch,mid=i=>z(i+.5);
    const wall=[1,2,4,6].map(mid),portal=[38,48];
    const k=fitter([...wall.map(v=>lamp(55,14.1,v,1.55)),lamp(59.4,14.1,47.1,1.2),lamp(60,15.3,30.9,1),
      ...portal.flatMap(p=>[10.5,13,15.5].map(y=>lamp(68,y,p+(p<40?.7:-.7),.42)))]);
    const d=.1,top=18.18;
    k.wall(west,[47.86,z(1),z(2),z(3),z(4),z(5),z(6),30.1].reverse(),top,d,{low:[4,5,1]});
    k.wall(south,[54.12,56.81,59.56,62.31,64.94],top,d,{low:[1,2]});
    // Return-air wall: registers below, canister filters on the columns, one header duct above.
    for(const i of [1,2,5])k.register(west,mid(i),10.15,2,1.75,d+.08,6);
    for(const v of wall)k.light(west,v,14.15,.3,1.5,1.15);
    k.light(south,59.56,14.15,1.6,.3);
    const DX=55.02,DY=17.12,R=.66;
    k.run(duct,[[DX,DY,47.92],[DX,DY,31.02],[60.6,DY,31.02],[60.6,DY,29.98]],R,1,28);
    for(const v of [47.5,z(1)+.95,z(3)-.95,z(5)+.1,32.75])k.joint([DX,DY,v],V(0,0,1),R,.07);
    for(const x of [56.7,59.2])k.joint([x,DY,31.02],V(1,0,0),R,.07);
    k.joint([60.6,DY,30.18],V(0,0,1),R,.07);
    // Formed saddles carry the duct back to the wall.
    for(const v of [z(1)+.95,z(3)-.95,z(5)+.1])
      k.plate(west,v-.12,v+.12,16.1,17.95,.08,[[0,d],[0,.42,iron],[.03,.45,steel]],[fold,1,2]);
    for(const i of [1,2,3]){
      const v=z(i),x=55,axis=V(0,1,0),pot=V(x,0,v);
      // Wall shoe, then the pot: dished foot, clamped barrel, domed crown and throat to the header.
      k.plate(west,v-.34,v+.34,13.3,16.1,.14,[[0,d+.06],[0,.3,frame],[.05,.36,lowerRim]],[frame,1,4]);
      k.turned(pot,axis,[[.001,13,lower],[.24,13.02,lower],[.45,13.1,lower],[.6,13.23,lower],[.68,13.42,lower],[.69,13.5,lower]],28,true);
      k.turned(pot,axis,[[.69,13.5,iron],[.78,13.5,iron],[.78,13.57,steel],[.76,13.59,iron],[.76,13.61,iron],[.78,13.63,bright],[.78,13.7,bright],[.69,13.7,iron],[.69,14.98,barrel],
        [.78,14.98,iron],[.78,15.05,steel],[.76,15.07,iron],[.76,15.09,iron],[.78,15.11,bright],[.78,15.18,bright],[.69,15.18,iron]],28);
      k.turned(pot,axis,[[.69,15.18,lower],[.68,15.3,lower],[.6,15.5,lower],[.48,15.63,lower],[.36,15.7,lower]],28,true);
      k.turned(pot,axis,[[.36,15.66,duct],[.36,16.6,duct]],20);
      k.joint([x,15.98,v],axis,.36,.06);
      // Differential gauge on each pot, with a small amber cock beneath it.
      const g=V(x+.66,14.44,v),out=V(1,0,0);
      k.turned(g,out,[[.27,0,iron],[.27,.11,steel],[.23,.14,bright],[.205,.1,iron],[0,.1,shell]],20);
      k.turned(V(x+.66,13.97,v),out,[[.05,0,iron],[.05,.13,steel],[0,.13,steel]],8);
      k.plate(face(V(x+.79,0,v),V(0,0,1),V(1,0,0)),-.17,.17,13.935,14.005,.03,[[0,0],[0,.03,amber]],[amber,1,1]);
    }
    // Header over the low passage: fitted cassettes and a rolled drip edge.
    for(let i=0;i<4;i++){
      const a=54.2+i*2.56,b=a+2.45;
      k.plate(header,a,b,14.62,18.18,.16,[[0,.02,,.6],[0,.09,upperRim,.8],[.035,.12,upperRim]],[upper,4,5]);
      for(const u of [a+.13,b-.13])for(const y of [14.75,18.05])k.bolt(header,u,y,.12);
    }
    k.rail(header,54.1,64.45,[[14.1,.02,iron],[14.1,.16,frame],[14.14,.23,bright],[14.22,.25,aqua],[14.4,.25,aqua],[14.48,.23,aqua],[14.52,.16,bright],[14.52,.02,iron]],false,12);
    k.light(header,59.4,15.35,1.6,.3,1,.11);
    // Short return beside the passage, then plates let in between the ladder wall's own posts.
    k.wall(header,[64.62,66.74],top,.13);
    const ladder=face(V(66.91,0,0),V(0,0,1),V(-1,0,0));
    for(let i=0;i<4;i++)for(const [y0,y1,c,rim,rows] of [[8.7,11.7,lower,lowerRim,4],[12.54,17.7,upper,upperRim,6]])
      k.plate(ladder,30.17+2*i,31.95+2*i,y0,y1,.14,[[0,0],[0,.035,rim,.8],[.035,.06,rim]],[c,3,rows]);
    // Hall portal. One wrapped column each side covers the bare end of the hall wall.
    for(const p of portal){
      const f=face(V(0,0,p),V(1,0,0),V(0,0,p<40?1:-1));
      k.plate(f,66.94,69.2,FLOOR+.02,18.3,.22,[[0,0],[0,.1,frame],[.05,.155,lowerRim],[.12,.17,frame]],[frame,3,14]);
      k.plate(f,67.42,68.72,FLOOR+1,17.7,.3,[[0,.17],[.04,.2,upperRim],[.1,.2,upperRim]],[upper,2,14]);
      k.light(f,68.07,13.3,.13,5.2,.4,.19);
      k.rail(f,66.9,69.24,[[FLOOR,.29,plinth],[FLOOR+.5,.29,plinth],[FLOOR+.58,.22,steel],[FLOOR+.58,0,iron]],false,3);
      for(const a of [67.15,68.99])for(const y of [9.1,11.4,13.7,16,17.8])k.bolt(f,a,y,.17);
    }
    const lintel=face(V(67,0,0),V(0,0,1),V(1,0,0));
    k.plate(lintel,38.1,47.9,18.42,19.9,.22,[[0,0],[0,.24,frame],[.05,.31,lowerRim],[.12,.33,frame]],[frame,10,2]);
    k.plate(lintel,38.9,47.1,18.78,19.54,.2,[[0,.33],[.04,.36,upperRim]],[upper,8,1]);
    return k.build(kit,'Filter Works return air wall',materials());
  }
  // Same powder coats, now with the hall's reflection cards at a low gain.
  function gloss(material,gain){
    if(!material?.isMeshStandardMaterial||!finishAsset?.visor)return;
    finishAsset.visor(material);material.envMapIntensity=gain;
  }
  return {court,fitReturn,gloss};
}
