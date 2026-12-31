import {exactStaticTransform} from './exact-static-transform.js?v=0.1222.0-dev';
import {groundIndex} from './plant-ground-index.js?v=0.888.0-dev';
import {loadCliffGarden} from './shared-cliff-garden.js?v=0.1513.0-dev';
import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {paint} from './models.js?v=0.1628.0-dev';
import {ROCK,stoneSkin} from './splash-sandstone.js?v=0.1513.0-dev';

// Battery Pond entrance. The deck edge, divider path and divider crest come from
// d.hillside.entrance in greybox.js, so the stone and its collision share one plan.
// Every rock is a closed or wall-backed cushion set into the next one: joints are
// real overlaps, never painted lines, and no course runs the length of the face.
const mix=(a,b,t)=>a+(b-a)*t,clamp=t=>Math.max(0,Math.min(1,t));
const ROWS=[[0,.34,.46],[.05,.14,.62],[.17,.04,.86],[.38,0,1],[.64,.01,1.02],[.84,.07,1.05],[.95,.19,1.1],[1,.4,1.12]];

// Cross-section samples are independent of stone, ring height and yaw.
// Preserve the original Double arithmetic and calculation order.
const quarryRings=new Map();
function quarryRing(n){
  let q=quarryRings.get(n);if(q)return q;
  const a=new Float64Array(n),u=new Float64Array(n),w=new Float64Array(n),lit=new Float64Array(n),e=2/3.4;
  for(let i=0;i<n;i++){
    const t=2*Math.PI*i/n,c=Math.cos(t),s=Math.sin(t);
    a[i]=t;u[i]=Math.sign(c)*Math.abs(c)**e;w[i]=Math.sign(s)*Math.abs(s)**e;lit[i]=Math.abs(c)>.93?.84:1;
  }
  q={a,u,w,lit};quarryRings.set(n,q);return q;
}
export function quarry(){
  const P=[],C=[],I=[],tint=new T.Color();
  let seed=40961;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const pigments=[0xb98058,0xb27850,0xc08860,0xb47c56,0xbc845a,0xad754e];
  // Local x runs along the face, local z points out of it. `wall` drops the buried back.
  function stone(x,y,z,yaw,l,h,d,wall=false){
    const n=Math.max(16,Math.min(34,2*Math.round((l+d)/.56))),base=P.length/3,p=3.4;
    const cs=Math.cos(yaw),sn=Math.sin(yaw),phase=rand()*6.28,tilt=(rand()-.5)*.075,soft=Math.min(1,h/1.15);
    const lean=(rand()-.5)*.12,shade=.93+.14*rand();
    tint.setHex(pigments[Math.floor(rand()*pigments.length)]).multiplyScalar(shade);
    const put=(u,v,w,light)=>{
      const X=x+u*cs+w*sn,Z=z-u*sn+w*cs;
      const wave=.17*Math.sin(X*.47+Z*.41)+.07*Math.sin(X*1.13+Z*.9+1)+.05*Math.sin(u*1.7+phase);
      P.push(X,y+v+tilt*u+wave,Z);
      C.push(tint.r*light,tint.g*light,tint.b*light);
    };
    const local=[];
    const ring=quarryRing(n),baseBulge=new Float64Array(n),phase5=new Float64Array(n);
    for(let i=0;i<n;i++){const a=ring.a[i];baseBulge[i]=1+.035*Math.sin(3*a+phase);phase5[i]=5*a+phase*2.1}
    for(const [v,inset,light] of ROWS){
      const halfL=l/2-inset*soft,halfD=d/2-inset*soft,leanRow=lean*(v-.5)*h,vh=v*h;
      for(let i=0;i<n;i++){
        const bulge=baseBulge[i]+.025*Math.sin(phase5[i]+v*2);
        const u=ring.u[i]*halfL*bulge,w=ring.w[i]*halfD*bulge+leanRow;
        local.push(w);put(u,vh,w,light*ring.lit[i]);
      }
    }
    const m=ROWS.length,cut=-.12*d;
    const tri=(a,b,c)=>{if(!(wall&&local[a]<cut&&local[b]<cut&&local[c]<cut))I.push(base+a,base+b,base+c)};
    for(let j=1;j<m;j++)for(let i=0;i<n;i++){
      const k=(i+1)%n,a=(j-1)*n+i,b=(j-1)*n+k,c=j*n+i,e=j*n+k;
      tri(a,c,b);tri(b,c,e);
    }
    const low=P.length/3-base;put(0,0,0,.42);local.push(d);
    const high=P.length/3-base;put(0,h+.05,0,1.12);local.push(d);
    for(let i=0;i<n;i++){
      const k=(i+1)%n;
      I.push(base+low,base+i,base+k,base+high,base+(m-1)*n+k,base+(m-1)*n+i);
    }
  }
  function mesh(name,parent){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(P,3));
    g.setAttribute('color',new T.Float32BufferAttribute(C,3));
    g.setIndex(I);g.computeVertexNormals();
    return finish(g,name,parent);
  }
  // Private walls only. Their fitted positions or clipped indices would
  // invalidate the original normals. Reserve the slot in attribute order;
  // stoneSkin uses zero softening here, so it does not read those normals.
  async function meshForFit(name,parent,work,phase){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(P,3));
    if(work.needed())await work(phase);
    g.setAttribute('color',new T.Float32BufferAttribute(C,3));
    if(work.needed())await work(phase);
    g.setIndex(I);
    g.setAttribute('normal',new T.BufferAttribute(new Float32Array(P.length),3));
    if(work.needed())await work(phase);
    return finish(g,name,parent);
  }
  function finish(g,name,parent){
    const o=new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true,shininess:4,specular:0x111111}));
    stoneSkin(o,ROCK.natural,name,undefined,0,true);
    o.name=name;o.castShadow=o.receiveShadow=true;parent.add(o);
    return o;
  }
  return {stone,mesh,meshForFit,rand};
}

// Share one deadline across the phases of each private wall. Only slice()
// posts a task; checking a batch never queues a microtask on the fast path.
export function pondWork(slice){
  let start=performance.now();
  const work=async name=>{await slice(name);start=performance.now()};
  work.needed=()=>performance.now()-start>=2;
  // Keep the hot per-item arithmetic synchronous, including early rejects.
  work.scan=async(count,stride,batch,name,visit)=>{
    for(let i=0;i<count;){
      if(work.needed())await work(name);
      const end=Math.min(i+stride*batch,count);
      for(;i<end;i+=stride)visit(i);
    }
  };
  return work;
}

// Indexed Float32 quarry meshes only. Match r160's (C-B) x (A-B),
// Float32 stores after each face, then reciprocal-length multiplication.
// The normal buffer is fresh and zero-filled. Each stone owns its vertices.
export async function quarryNormals(g,work,name){
  const p=g.attributes.position.array,I=g.index.array;
  const normal=g.attributes.normal,n=normal.array;
  await work.scan(I.length,3,256,name,t=>{
    const a=3*I[t],b=3*I[t+1],c=3*I[t+2];
    const x=p[c]-p[b],y=p[c+1]-p[b+1],z=p[c+2]-p[b+2];
    const u=p[a]-p[b],v=p[a+1]-p[b+1],w=p[a+2]-p[b+2];
    const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
    n[a]+=nx;n[a+1]+=ny;n[a+2]+=nz;
    n[b]+=nx;n[b+1]+=ny;n[b+2]+=nz;
    n[c]+=nx;n[c+1]+=ny;n[c+2]+=nz;
  });
  await work.scan(n.length,3,512,name,i=>{
    const x=n[i],y=n[i+1],z=n[i+2],inv=1/(Math.sqrt(x*x+y*y+z*z)||1);
    n[i]=x*inv;n[i+1]=y*inv;n[i+2]=z*inv;
  });
  normal.needsUpdate=true;
}

// Walks the shared path by arc length.
function walk(path){
  const at=[0];
  for(let i=1;i<path.length;i++)at.push(at[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
  return {length:at.at(-1),point(s){
    let i=1;while(i<path.length-1&&at[i]<s)i++;
    const t=clamp((s-at[i-1])/(at[i]-at[i-1])),a=path[i-1],b=path[i],l=at[i]-at[i-1];
    return {x:mix(a[0],b[0],t),z:mix(a[1],b[1],t),top:mix(a[2],b[2],t),
      dx:(b[0]-a[0])/l,dz:(b[1]-a[1])/l};
  }};
}

export function pondEntrance(live,d,palmStone){
  const E=d.hillside.entrance,h=E.deck.h;
  // Paving: same running bond and tint as the terrace it continues.
  const plan=E.outline.map(([x,z])=>new T.Vector2(x,z));
  for(const f of T.ShapeUtils.triangulateShape(plan,[])){
    const q=f.map(i=>E.outline[i]),[a,b,c]=q;
    const up=(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1])>0;
    palmStone.triangle(...(up?q:[a,c,b]),h,0xe7bb89);
  }

  // Divider: stepped courses along the path, tall where they leave the cliff.
  const divider=quarry(),line=walk(E.path),{rand}=divider;
  const ridge=E.path[2][2];
  for(let k=0,y=20.55;y<ridge;k++){
    const rise=.86+.42*rand();
    let s=k%2?-.9:-.2;
    while(s<line.length-.2){
      const len=2.2+2.3*rand(),q=line.point(Math.min(line.length,s+len/2)),room=Math.min(q.top,ridge)-y;
      if(room>.42){
        const tall=Math.min(rise*(1.08+.12*rand()),Math.max(.6,room+.08));
        const deep=1.62-.045*k+.16*(rand()-.5),off=(rand()-.5)*.14;
        divider.stone(q.x-q.dz*off,y+(rand()-.5)*.12,q.z+q.dx*off,Math.atan2(-q.dz,q.dx),len*1.16,tall,deep);
      }
      s+=len;
    }
    y+=rise;
  }
  // Sheer buttress where the divider meets the cliff.
  for(let y=20.6,k=0;y<30.6;k++){
    const q=line.point(1.22+(k%2?.12:-.12)),rise=Math.min(1.05+.75*rand(),31.1-y);
    divider.stone(q.x,y,q.z,Math.atan2(-q.dz,q.dx)+(rand()-.5)*.1,3.05+.3*rand(),rise*1.16,1.72+.14*rand());
    y+=rise;
  }
  // Pond edge of the new paving: laid blocks down to the bed, closing the open strip.
  const edge=h-.012;
  for(const [x0,x1,y0,y1,z0] of [[-100,-91.9,18.1,edge-.2,-65],[-100,-91.9,edge-.2,edge,-65]]){
    const m=new T.Mesh(new T.BoxGeometry(x1-x0,y1-y0,-64.9-z0),paint(y1===edge?0xd49a68:0xb9804f));
    m.position.set((x0+x1)/2,(y0+y1)/2,(z0-64.9)/2);m.name='Pond entrance · paved edge';m.receiveShadow=true;live.add(m);
  }
  // Pack the old slit between the lift wall's planter and the divider.
  for(const [z,l] of [[-48.6,2.2],[-46.9,2.4],[-45.3,2]])for(const y of [18.9,20.3])
    divider.stone(-96.3,y,z,Math.PI/2,l,1.75,1.05);
  divider.mesh('Pond entrance · sandstone divider',live);

  // Upper Food Court face: overlapping cushions in front of the flat old plane.
  const cliff=quarry(),r=cliff.rand;
  const crest=x=>mix(30.75+.38*Math.sin(.41*x)+.24*Math.sin(1.13*x+1),33.9,clamp((-87.6-x)/2.4))-2.6*clamp((x+50.5)/4);
  const face=(x,y)=>mix(-63.98,-64.78,clamp((y-22)/8))+.17*Math.sin(.31*x+.5*y)+.12*Math.sin(.77*x-.8*y);
  for(let k=0,y=21.25;y<34;k++){
    const rise=.82+.86*r();
    let x=-93.1-1.4*r();
    while(x<-47.6){
      let len=3.6+5.6*r()**1.3;
      // The end that turns to the pond is seen from behind: keep those blocks whole and in line.
      const end=x<-91;if(end){len=Math.max(3.4,x+len+92.45);x=-92.45}
      const cx=x+len/2,room=crest(cx)-y;
      if(room>.45){
        // Some blocks stand through two courses and break the bed line.
        const tall=Math.min(rise*(1.12+.16*r())*(r()<.24?1.7:1),room+.15);
        const front=Math.min(-63.86,face(cx,y+tall/2)+.5*(r()-.5)),back=-66.15;
        cliff.stone(cx,y+(r()-.5)*.34,(front+back)/2,0,len*(end?1.08:1.24),tall*1.06,front-back,!end);
      }
      x+=len;
    }
    y+=rise;
  }
  // Four broken buttresses carry the upper rock down over the old rim and into the lower wall.
  for(const [x,y0,w] of [[-86.2,15.4,6.4],[-74.4,17.6,8.2],[-62.6,14.8,7],[-53.6,17,5.6]]){
    let y=y0,k=0;
    while(y<25.2){
      const t=(y-y0)/(25.2-y0),rise=1+.55*r(),wide=w*(.62+.5*Math.sin(Math.PI*Math.min(1,.25+t*.7)))*(.88+.24*r());
      const front=mix(-61.95,-63.55,clamp((y-20.4)/4.6))-(k?0:.95),cx=x+(r()-.5)*2.2;
      cliff.stone(cx,y,(front-65.6)/2,(r()-.5)*.09,wide,rise*1.16,front+65.6,true);
      if(r()<.6)cliff.stone(cx+(r()<.5?-1:1)*wide*.55,y+.3*rise,(front-.3-65.6)/2,0,wide*.6,rise,front-.3+65.6,true);
      y+=rise;k++;
    }
  }
  cliff.mesh('Food Court · upper sandstone relief',live);

  // Planting: roots sit on real tops, trails hang down the court side.
  loadCliffGarden(kit=>{
    const requests=[],rocks=live.children.filter(o=>/^(Pond entrance|Food Court · upper)/.test(o.name));
    function plant(key,x,z,yaw,s,drop=s){requests.push([key,x,z,yaw,s,drop])}
    const count=Math.round(line.length/1.25);
    for(let i=0;i<=count;i++){
      const q=line.point(.7+(line.length-1)*i/count),out=Math.atan2(-q.dz,q.dx)+Math.PI;
      const nx=Math.sin(out),nz=Math.cos(out),side=nx>0?1:-1,yaw=side>0?out:out+Math.PI;
      const jig=.16*Math.sin(i*2.4);
      plant(i%4===1?'Bloom':i%3?'Clump':'Brake',q.x+jig,q.z,i*2.1,1.02+.2*Math.sin(i*1.9));
      if(i%2===0)plant(i%4?'Trail0':'Trail1',q.x+side*nx*.42,q.z+side*nz*.42,yaw,.95,1.05+.25*Math.sin(i));
      if(i%3===1)plant('Trail0',q.x-side*nx*.42,q.z-side*nz*.42,yaw+Math.PI,.8,.8);
    }
    for(const [x,z,s] of [[-86.4,-63.05,1],[-74,-63.1,1.1],[-62.7,-63.05,1],[-53.2,-63.1,.95]]){
      plant('Bloom',x,z,x,s);plant('Trail1',x+.9,z+.2,0,s);plant('Clump',x-1.1,z,x*2,s*.9);
    }
    // Keep the exact same surface rays and planting order, but don't spend a
    // whole asset-install frame intersecting the new stone geometry. Publish
    // the entire planting only after every placement has been resolved.
    const trace=globalThis.__assetTrace;
    if(trace)trace.pending++;
    const parent=live.parent,assets=rocks.map(o=>[o,o.geometry,o.geometry.attributes.position.version]);
    const current=()=>live.parent===parent&&assets.every(([o,g,v])=>o.parent===live&&o.geometry===g&&g.attributes.position.version===v);
    void (async()=>{
      const parts=[],pose=new T.Object3D(),ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),start=new T.Vector3();
      let started=performance.now();
      const mark=()=>{const end=performance.now();if(trace){trace.events.push({name:'Pond entrance planting',phase:'install',start:started,end,ms:end-started});if(trace.events.length>600)trace.events.shift()}};
      const yieldSlice=async()=>{mark();await new Promise(r=>setTimeout(r,0));started=performance.now()};
      try{
        await yieldSlice();
        if(!current())return;
        live.updateWorldMatrix(true,false);
        for(const o of rocks)o.updateWorldMatrix(false,false);
        const O=live.matrixWorld.elements[12];
        const ground=await groundIndex(rocks,requests,O,current,yieldSlice);
        if(!current())return;
        for(const [key,x,z,yaw,s,drop] of requests){
          if(performance.now()-started>=4){await yieldSlice();if(!current())return}
          let y=ground?.(x,z);
          if(y===undefined){ray.set(start.set(O+x,40,z),down);ray.far=24;y=ray.intersectObjects(rocks,false)[0]?.point.y??null}
          if(y===null)continue;pose.position.set(x,y-.05,z);pose.rotation.y=yaw;pose.scale.set(s,drop,s);pose.updateMatrix();
          parts.push(exactStaticTransform(kit.getObjectByName(key).geometry.clone(),pose.matrix));
        }
        if(performance.now()-started>=4)await yieldSlice();
        if(!current()||!parts.length)return;
        const geo=mergeGeometries(parts);if(!geo)throw Error('Incompatible pond planting');
        const m=new T.Mesh(geo,kit.getObjectByName('Clump').material);
        m.name='Pond entrance · divider planting';m.receiveShadow=true;live.add(m);
      }finally{for(const p of parts)p.dispose();mark();if(trace)trace.pending--}
    })().catch(error=>{if(trace)trace.failures.push({name:'Pond entrance planting',error:String(error).slice(0,120)});console.warn('Pond entrance planting',error)});
  });
}
