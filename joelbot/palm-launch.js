// Palm River dispatch. All measurements in station coordinates except
// the wet extension, which shares the live flume's world-space material.
import * as T from './vendor/three.module.min.js';
import {group,part,box,bake} from './models.js?v=0.1731.0-dev';
import {parkAsset} from './park-assets.js?v=0.1731.0-dev';
import {finishShader} from './park-finishes.js?v=0.1731.0-dev';

const steel=0x99bdd1,navy=0x174078,cream=0xfff7df,gold=0xffbe19;
const mix=T.MathUtils.lerp, ease=x=>x*x*(3-2*x);

// Loft the entry shoe up to the actual swept cross section. No extra
// route stations: the launch camera, rider and film still start at s=0.
export function launchShoe(root,tray,course,O,film,first){
  const w=course.widthScale,H=tray.h,X=tray.x-O,Z=tray.z-tray.d/2,end=Z+tray.d;
  const shell=course.shellColor,body=group(root),wings=group(root),water=[],uv=[],indices=[];
  const A=course.track[0],sea=film.parent;
  function point(p,x,y){
    return [p.x-O+x*Math.cos(p.face),p.y+y+x*.26*p.bank,p.z-x*Math.sin(p.face)];
  }
  function strip(rows,col,parent=body){
    const a=[],k=[];
    for(const row of rows){
      const n=a.length/3;
      for(const p of row)a.push(...p);
      if(!n)continue;
      for(let j=1;j<row.length;j++){
        const i=n+j,l=i-row.length;
        k.push(l-1,i-1,i,l-1,i,l);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(a,3));
    geo.setIndex(k);geo.computeVertexNormals();
    part(parent,geo,col);
  }
  const stations=Array.from({length:15},(_,i)=>i/14);
  function pos(t,x,y,fromX,fromH){
    const q=point(A,x*w,y),a=ease(t);
    return [mix(X+fromX,q[0],a),mix(H+fromH,q[1],a),mix(Z,q[2],t)];
  }
  // The very same six profile points, including bank and oblique seam.
  const row=(t,p)=>[-1,1].flatMap(s=>{
    const side=p.map(([x,y,l,h])=>pos(t,s*x,y,s*l,h));
    return s<0?side.reverse():side;
  });
  const top=[[1,-.09,.96,.006],[1.42,.25,1.15,.009],[1.96,1.13,1.46,.013]];
  const base=[[1.08,-.39,.96,-.4],[1.7,.07,1.25,-.38],[1.96,1.13,1.46,.013]];
  strip(stations.map(t=>row(t,top)),shell);
  strip(stations.map(t=>row(t,base)),navy);
  for(const s of [-1,1]){
    const stripe=(t,x)=>pos(t,s*x,-.065,s*x*.96,.014);
    strip(stations.map(t=>[stripe(t,.81),stripe(t,.986)]),cream);
    // Ramp the grab bead in from a rounded toe. Its last ring meets
    // the cream cap and coloured rail on the live course.
    for(const [c,r,y] of [[shell,.235,0],[cream,.089,.225]]){
      const path=stations.map(t=>pos(t,s*1.92,1.13+y*w,s*1.44,-.145+y*w));
      const curve=new T.CatmullRomCurve3(path.map(q=>new T.Vector3(...q)));
      part(body,new T.TubeGeometry(curve,16,r*w,8,false),c);
    }
    // Side decks run only as far as the outside cheek. The old full
    // width tray and transverse girder would cross the descending floor.
    // Cut at the actual outer hull / deck intersection. Inset the edge
    // into the shell so the oblique cheek doesn't reveal a slit of sky.
    function cheek([a,b,c]){
      const [lo,hi]=b[1]<H?[b,c]:[a,b];
      const u=(H-lo[1])/(hi[1]-lo[1]);
      return [mix(lo[0],hi[0],u)-s*.032,H,mix(lo[2],hi[2],u)];
    }
    const edges=stations.map(t=>cheek(base.map(([x,y,l,h])=>pos(t,s*x,y,s*l,h))));
    for(let i=1;i<course.track.length&&edges.at(-1)[2]<end;i++){
      const q=cheek(base.map(([x,y])=>point(course.track[i],s*x*w,y))),last=edges.at(-1);
      if(q[2]>end){q[0]=mix(last[0],q[0],(end-last[2])/(q[2]-last[2]));q[2]=end}
      edges.push(q);
    }
    const flange=(rows,c)=>strip(rows,c,wings);
    const out=X+s*tray.w/2;
    const deck=(a,b,h,c)=>flange(edges.map(([x,,z])=>[[mix(x,out,a),H+h,z],[mix(x,out,b),H+h,z]]),c);
    deck(0,.58,0,shell);deck(.58,.68,0,cream);deck(.68,1,0,steel);
    if(s===1||first)flange(edges.map(([, ,z])=>[[out,H,z],[out,H-.4,z]]),navy);
    flange(edges.map(([x,,z])=>[[x,H,z],[x,H-.4,z]]),navy);
    flange(edges.map(([x,,z])=>[[x,H-.4,z],[out,H-.4,z]]),navy);
    const tip=edges.at(-1)[0];
    flange([tip,out].map(x=>[[x,H,end],[x,H-.4,end]]),steel);
  }
  box(wings,gold,X,H+.013,Z-.18,3.65,.03,.14);
  const apron=bake(wings);apron.material=apron.material.clone();apron.material.side=T.DoubleSide;
  const deck=bake(body);
  deck.material=deck.material.clone();deck.material.side=T.DoubleSide;
  deck.name='Launch shoe '+course.shellColor;
  // A short wetted cradle. Zero at the sill, registered at the exact
  // UVs of the first film row. The main wet group owns visibility.
  const wet=[[1,.05,.96,.006],[1.42,.25,1.15,.009]];
  for(const t of stations.slice(1)){
    const n=water.length/3;
    row(t,wet).forEach(([x,y,z],i)=>{
      water.push(x+O,y,z);uv.push([0,.5-1/2.84,.5+1/2.84,1][i],(t-1)*tray.d/18);
      if(n&&i){const j=n+i;indices.push(j-5,j-4,j,j-5,j,j-1)}
    });
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(water,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  const pool=new T.Mesh(geo,film.material);pool.name='Launch water';sea.add(pool);
  return ()=>{body.visible=pool.visible=false};
}

// Metalness and roughness for the named Blender slots.
const shutterMR={
  'Ivory enamel':[0,.4],
  'Powder • midnight':[0,.58],
  Galvanized:[.7,.39],
  'Pool blue':[0,.46],
  Amber:[0,.44],
  Rubber:[0,.84]
};
function shutterFinish(values){
  return new T.Uint8BufferAttribute(values.map(v=>Math.round(v*255)),2,true);
}

// Flatten the kit's finish slots once. Four instanced draws drive all
// three lanes, including the linked safety slats and double-sided shoes.
function component(node){
  const pos=[],nor=[],col=[],mr=[];
  node.traverse(m=>{
    if(!m.isMesh)return;
    const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
    g.applyMatrix4(m.matrixWorld);const {position,normal}=g.attributes;
    pos.push(...position.array);nor.push(...normal.array);
    const mat=m.material,pair=shutterMR[mat.name]??[mat.metalness,mat.roughness];
    for(let i=0;i<position.count;i++){
      mat.color.toArray(col,col.length);mr.push(...pair);
    }
    g.dispose();
  });
  if(!pos.length)throw Error('Empty shutter part');
  const geo=new T.BufferGeometry();
  for(const [name,a] of [['position',pos],['normal',nor],['color',col]])geo.setAttribute(name,new T.Float32BufferAttribute(a,3));
  geo.setAttribute('parkMR',shutterFinish(mr));
  return geo;
}
export function palmShutters(live,d,label,finishAsset){
  const trays=d.staff.trays,xs=trays.map(b=>b.x-d.origin),z=d.palm.gate.z-d.palm.gate.d/2-.12;
  const frame=group(live,0,trays[0].h,z);frame.name='Palm dispatch';
  const finish=new T.MeshStandardMaterial({
    vertexColors:true,envMap:finishAsset?.existingProbe?.()??null,envMapIntensity:.7
  });
  finish.onBeforeCompile=finishShader;
  finish.customProgramCacheKey=()=>'park-mr-1';
  const parts={},mx=new T.Matrix4();
  function batch(key,n,c,w,h,depth,slot){
    const geo=new T.BoxGeometry(w,h,depth),rgb=[],mr=[];
    for(let i=0;i<geo.attributes.position.count;i++){
      rgb.push(...new T.Color(c).toArray());mr.push(...shutterMR[slot]);
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    geo.setAttribute('parkMR',shutterFinish(mr));
    if(key==='Guide')geo.translate(0,1.82,0);
    if(key==='Hood')geo.translate(0,3.39,0);
    const m=parts[key]=new T.InstancedMesh(geo,finish,n);
    m.name='Palm '+key;m.receiveShadow=m.castShadow=true;frame.add(m);
  }
  batch('Guide',4,navy,.21,3.64,.29,'Powder • midnight');
  batch('Hood',3,navy,3.81,.68,.42,'Powder • midnight');
  batch('Vane',24,0x2285a3,3.8,.24,.09,'Pool blue');
  batch('Latch',3,gold,3.81,.31,.15,'Amber');
  parkAsset('PalmShutter',kit=>{
    kit.updateMatrixWorld(true);
    const next=Object.entries(parts).map(([key,m])=>[m,component(kit.getObjectByName(key))]);
    for(const [m,g] of next){m.geometry.dispose();m.geometry=g;m.boundingSphere=null}
    frame.userData.authored=true;
  },'0.398.0-dev');
  const colors=['#215ead','#127357','#1f6b46'],names=['BLUE RUSH','SEAFOAM','PALM SLIDE'];
  const signals=[],green=new T.MeshPhongMaterial({color:0x46f6c0,emissive:0x0d7558}),red=new T.MeshPhongMaterial({color:0xfb553a,emissive:0x991508});
  for(let j=0;j<4;j++)parts.Guide.setMatrixAt(j,mx.makeTranslation(xs[0]-2+4*j,0,0));
  xs.forEach((x,i)=>{
    parts.Hood.setMatrixAt(i,mx.makeTranslation(x,0,0));
    for(const s of [-1,1]){
      const sign=(msg,color)=>{
        const panel=label(frame,msg,x,3.44,s*.232,3.44,.388,color);
        if(s<0)panel.rotation.y=Math.PI;
        return panel;
      };
      sign(names[i],colors[i]);
    }
    signals.push(box(frame,red,x,3.14,0,.98,.115,.444,.025));
  });
  let previous=-1;
  return (flow,cut,staged)=>{
    const closing=cut?.deck;
    // The cinematic is a preview. During play and on reload the latch
    // always follows the real pump collider, including a skipped shot.
    // Reopening is shared simulation state (palm.clear): the slats ease up while the colliders stay shut.
    const closed=closing!=null?T.MathUtils.smoothstep(closing,.31,1.32):
      staged?0:d.palm.clear.active?1-d.palm.clear.k:d.palm.gate.broken?0:1;
    for(let i=0;i<3;i++)
      signals[i].material=flow&&(staged||closing!=null||d.palm.queue.available(i))?green:red;
    if(closed===previous)return;
    previous=closed;
    const lift=(1-closed)*2.8;
    let count=0;
    for(let i=0;i<3;i++){
      parts.Latch.setMatrixAt(i,mx.makeTranslation(xs[i],.22+lift,0));
      // Each rigid slat rolls out of sight only inside the drum.
      for(let j=0;j<8;j++){
        const h=.575+j*.331+lift;
        if(h<3.24)parts.Vane.setMatrixAt(count++,mx.makeTranslation(xs[i],h,0));
      }
    }
    parts.Vane.count=count;
    for(const m of [parts.Latch,parts.Vane]){
      m.instanceMatrix.needsUpdate=true;m.boundingSphere=null;
    }
  };
}

// The GLB is in deck space. Each datum is the real first flume station.
// Only the last section turns to meet the course. Boarding still happens
// against the existing tray, even when the optional art is not resident.
export function launchBays(root,d){
  const slots=[],names=['BlueRush','Seafoam','PalmSlide','Summit'];
  function bind(course,film,fallback){
    const i=course===d.orange?3:d.palm.courses.indexOf(course);
    slots[i]={course,film,fallback};
  }
  parkAsset('LaunchBays',kit=>{
    const shells=names.map(name=>kit.getObjectByName(name));
    if(!shells.every(m=>m?.isMesh&&m.geometry.attributes.color))throw Error('Launch bay export incomplete');
    for(const [i,shell] of shells.entries()){
      const a=slots[i],summit=i===3,p=a.course.track[0],deck=summit?d.orange.summit.deck:d.staff.trays[i];
      const bay=group(root,p.x,deck.h,p.z);
      // The private climb can now board from the south-facing extension.
      // Its authored bay and feed must share the actual first track tangent.
      bay.rotation.y=summit?(d.summitLayout?.climb?p.face:-Math.PI/2):0;bay.name=names[i]+' bay';
      bay.add(shell);shell.castShadow=true;
      a.tick=feed(bay,a.course,a.film,summit);
      a.fallback?.();
    }
  },'0.572.0-dev-strap878');
  const tail={palm:false,summit:false};
  function update(s,wet,run,age){
    tail.palm=tail.summit=false;
    for(const [i,lane] of slots.entries()){
      const on=i===3?run:wet;
      if(lane.tick?.(s,on,age,i!==3&&d.palm.clear.active?d.palm.clear.age:null))tail[i===3?'summit':'palm']=true;
    }
    return tail;
  }
  return {bind,update};
}

// Use the existing lane material, ripples, wake and cinematic drain.
// A single pair of distances clips the same front across the negative
// approach UVs and station zero, including the first downstream bend.
function feed(bay,course,film,summit){
  const p=course.track[0],w=course.widthScale||1,turn=p.face-bay.rotation.y;
  const length=summit?2.54:1.46,H=p.y-bay.position.y,source=summit?1.76:1.04;
  const vertices=[],uv=[],id=[];
  for(let j=0;j<=22;j++){
    const t=j/22,z=source*(t-1),k=ease(1+z/length);
    const width=mix(summit?1.36:1.07,w,k),centre=mix(.114,H+.05,k);
    const edge=mix(summit?1.615:1.25,1.42*w,k);
    for(const [i,offset] of [-1.42,-1,-.67,0,.67,1,1.42].entries()){
      const outer=Math.abs(offset)>1,x=outer?Math.sign(offset)*edge:offset*width;
      const target=outer?mix(.158,H+.25,k):centre;
      const lip=outer?target:mix(.048,H-.09,k)+.003;
      const y=mix(lip,target,T.MathUtils.smoothstep(t,0,.29));
      const b=vertices.length/3;
      vertices.push(x*mix(1,Math.cos(turn),k),y,z-x*Math.sin(turn)*k);
      uv.push(.5+offset/2.84,z/9);
      if(i&&j)id.push(b-8,b-1,b,b-8,b,b-7);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(id);geometry.computeVertexNormals();
  const mat=film.material,bed=new T.Mesh(geometry,mat);
  bed.name='Run-in';bay.add(bed);
  const span=new T.Vector3(1000,-10,source);
  bed.userData.flow=span;
  const prior=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'-run-in';
  mat.onBeforeCompile=function(shader,renderer){
    prior.call(this,shader,renderer);
    shader.uniforms.uLaunch={value:span};
    shader.fragmentShader='uniform vec3 uLaunch;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float along=vNormalMapUv.y*9.;
      float boundary=along+.066*wave.x+.043*chop.y;
      float delta=min(uLaunch.x-boundary,boundary-uLaunch.y);
      diffuseColor.a*=smoothstep(0.,.145,delta);
      if(along<.9){
        float nearFeed=along+uLaunch.z;
        float a=abs(2.*vNormalMapUv.x-1.);
        float wake=abs(a-.49+nearFeed*.135+wave.x*.21);
        float crest=1.-smoothstep(.045,.34,wake);
        float churn=clamp(.5+wave.y+chop.x,0.,1.);
        float strength=1.-smoothstep(.49,uLaunch.z+.87,nearFeed);
        float tint=strength*(.34+.47*crest*churn);
        outgoingLight=mix(outgoingLight,vec3(.028,.64,.94),tint);
        outgoingLight=mix(outgoingLight,vec3(.83,1.,1.),strength*churn*crest*.82);
        #ifdef PALM_FILM
        tint*=flow;
        #endif
        diffuseColor.a=max(diffuseColor.a,tint*smoothstep(0.,.145,delta));
        diffuseColor.a*=smoothstep(.025,.24,nearFeed-.27*(1.-a)+.136*wave.x);
      }
      #include <opaque_fragment>
    `);
  };
  mat.needsUpdate=true;
  const spout=injectors(summit);
  bay.add(spout);
  let changed,prev,reset;
  return (s,on,age,opening)=>{
    if(reset!==s.resetId||prev===undefined){
      reset=s.resetId;changed=-Infinity;
    }else if(prev!==on)changed=s.time;
    prev=on;
    // Wait for the moving latch to reveal the inlet before it primes.
    // Opening runs on the existing 1.6 second gate clock.
    if(opening!==null)changed=s.time-opening+.36;
    const dt=Math.max(0,s.time-changed);
    const closing=!summit&&age>=21.6;
    // The opening already drives a receding front on Palm River. Avoid
    // sending a second wave through the riders when its shutters close.
    const pressure=closing?1-T.MathUtils.smoothstep(age,22.0,22.52):
      on?T.MathUtils.smoothstep(dt,0,.19):1-T.MathUtils.smoothstep(dt,0,.16);
    const openAge=Math.max(0,dt-.14);
    span.x=on?Math.min(1000,-source+openAge*(2.1+openAge*(2.8+18*openAge))):1000;
    span.y=on||closing?-10:Math.min(1000,-source+dt*(1.1+dt*(3.4+95*dt*dt)));
    spout.material.uniforms.power.value=pressure;
    spout.material.uniforms.clock.value=s.time;
    spout.visible=pressure>0;
    bed.visible=span.x> -source&&span.y<0&&(!closing||age<23.25);
    return !on&&!closing&&span.y<course.length;
  };
}

// Two streams, with a foaming impact fan and entrained drops. Vertices
// follow the port axes in LaunchBays.blend and land on the run-in film.
function injectors(summit){
  const a=[],uv=[],index=[];
  const X=summit?1.68:1.296,Y=summit ? .665:.601,Z=summit?-1.77:-1.045;
  for(const side of [-1,1]){
    for(let i=0;i<=15;i++){
      const t=i/15,x=X-.149-(X-.73)*t,y=Y-(Y-.048)*t*t,z=Z+.028+.414*t;
      for(let j=0;j<=10;j++){
        const angle=j*Math.PI/5,n=a.length/3;
        const r=.119-.035*t+.058*t*t*t;
        a.push(side*(x+r*.48*Math.sin(angle)),y+r*Math.cos(angle),z+r*(1+t*.53)*Math.sin(angle));
        uv.push(t,j/10);
        if(j&&i)index.push(n-12,n-1,n,n-12,n,n-11);
      }
    }
    for(let i=0;i<19;i++){
      const phi=i*2.4,r=.014+.024*(.5+.5*Math.sin(i*8));
      const n=a.length/3;
      for(const [x,y,z] of [[-1,0,0],[1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){
        a.push(side*(.58+.184*Math.cos(phi))+x*r,(summit ? .18:.145)+y*r,Z+.49+.165*Math.sin(phi)+z*r);
        uv.push(i*.317+2,phi);
      }
      for(const j of [0,4,2,2,4,1,1,4,3,3,4,0,0,5,2,2,5,1,1,5,3,3,5,0])index.push(n+j);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
  const m=new T.ShaderMaterial({uniforms:{clock:{value:0},power:{value:0}},side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,
    vertexShader:`uniform float clock,power; varying vec2 v;
      void main(){
        v=uv;vec3 p=position;
        if(v.x>1.){
          float phase=fract(clock*(2.6+.45*sin(v.y))+v.x);
          p.y+=phase*(1.-phase)*(.29+.39*cos(v.y)*cos(v.y));
          p.z+=phase*.24;p.x+=sin(v.y)*phase*.165;
        }else{
          p.y+=.015*sin(v.x*21.-clock*18.+v.y*6.283)*v.x;
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`uniform float clock,power;varying vec2 v;
      void main(){
        float a=v.x>1. ? smoothstep(.83,1.,power):smoothstep(v.x-.01,v.x+.07,power);
        float f=sin(v.x*23.-clock*21.+v.y*6.283);
        float white=v.x>1. ? 1.:clamp(.14+.6*v.x*v.x+.14*f+.18*cos(v.y*31.416+f),0.,1.);
        gl_FragColor=vec4(mix(vec3(.015,.50,.90),vec3(.85,1.,1.),white),a*(.68+.28*white));
        #include <colorspace_fragment>
      }`});
  const wash=new T.Mesh(g,m);wash.name='Twin returns';wash.renderOrder=2;return wash;
}
