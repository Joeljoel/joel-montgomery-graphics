// Palm River dispatch. All measurements in station coordinates except
// the wet extension, which shares the live flume's world-space material.
import * as T from './vendor/three.module.min.js';
import {group,part,box,bake} from './models.js?v=0.10.0';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';

const steel=0x99bdd1,navy=0x174078,cream=0xfff7df,gold=0xffbe19;
const mix=T.MathUtils.lerp, ease=x=>x*x*(3-2*x);

// Loft the entry shoe up to the actual swept cross section. No extra
// route stations: the launch camera, rider and film still start at s=0.
export function launchShoe(root,tray,course,O,film,first){
  const w=course.widthScale,H=tray.h,X=tray.x-O,Z=tray.z-tray.d/2,end=Z+tray.d;
  const shell=course.shellColor,body=group(root),water=[],uv=[],indices=[];
  const A=course.track[0],sea=film.parent;
  function point(p,x,y){
    return [p.x-O+x*Math.cos(p.face),p.y+y+x*.26*p.bank,p.z-x*Math.sin(p.face)];
  }
  function strip(rows,col){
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
    part(body,geo,col);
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
    const out=X+s*tray.w/2;
    const deck=(a,b,h,c)=>strip(edges.map(([x,,z])=>[[mix(x,out,a),H+h,z],[mix(x,out,b),H+h,z]]),c);
    deck(0,.58,0,shell);deck(.58,.68,0,cream);deck(.68,1,0,steel);
    if(s===1||first)strip(edges.map(([, ,z])=>[[out,H,z],[out,H-.4,z]]),navy);
    strip(edges.map(([x,,z])=>[[x,H,z],[x,H-.4,z]]),navy);
    strip(edges.map(([x,,z])=>[[x,H-.4,z],[out,H-.4,z]]),navy);
    const tip=edges.at(-1)[0];
    strip([tip,out].map(x=>[[x,H,end],[x,H-.4,end]]),steel);
  }
  box(body,gold,X,H+.013,Z-.18,3.65,.03,.14);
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
}

// Flatten the kit's paint slots once. Four instanced draws drive all
// three lanes, including the linked safety slats and double-sided shoes.
function component(node){
  const pos=[],nor=[],col=[];
  node.traverse(m=>{
    if(!m.isMesh)return;
    const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
    g.applyMatrix4(m.matrixWorld);const {position,normal}=g.attributes;
    pos.push(...position.array);nor.push(...normal.array);
    for(let i=0;i<position.count;i++)m.material.color.toArray(col,col.length);
    g.dispose();
  });
  if(!pos.length)throw Error('Empty shutter part');
  const geo=new T.BufferGeometry();
  for(const [name,a] of [['position',pos],['normal',nor],['color',col]])geo.setAttribute(name,new T.Float32BufferAttribute(a,3));
  return geo;
}
export function palmShutters(live,d,label){
  const trays=d.staff.trays,xs=trays.map(b=>b.x-d.origin),z=d.palm.gate.z-d.palm.gate.d/2-.12;
  const frame=group(live,0,trays[0].h,z);frame.name='Palm dispatch';
  const finish=new T.MeshPhongMaterial({vertexColors:true,shininess:32,specular:0x363a3f});
  const parts={},mx=new T.Matrix4();
  function batch(key,n,c,w,h,depth){
    const geo=new T.BoxGeometry(w,h,depth),rgb=[];
    for(let i=0;i<geo.attributes.position.count;i++)rgb.push(...new T.Color(c).toArray());
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    if(key==='Guide')geo.translate(0,1.82,0);
    if(key==='Hood')geo.translate(0,3.39,0);
    const m=parts[key]=new T.InstancedMesh(geo,finish,n);
    m.name='Palm '+key;m.receiveShadow=m.castShadow=true;frame.add(m);
  }
  batch('Guide',4,navy,.21,3.64,.29);
  batch('Hood',3,navy,3.81,.68,.42);
  batch('Vane',24,0x2285a3,3.8,.24,.09);
  batch('Latch',3,gold,3.81,.31,.15);
  parkAsset('PalmShutter',kit=>{
    kit.updateMatrixWorld(true);
    const next=Object.entries(parts).map(([key,m])=>[m,component(kit.getObjectByName(key))]);
    for(const [m,g] of next){m.geometry.dispose();m.geometry=g;m.boundingSphere=null}
    frame.userData.authored=true;
  },'0.398.0-dev');
  const colors=['#215ead','#127357','#1f6b46'],names=['BLUE RUSH','SEAFOAM','PALM SLIDE'];
  const dry=[],wet=[],signals=[],green=new T.MeshPhongMaterial({color:0x46f6c0,emissive:0x0d7558}),red=new T.MeshPhongMaterial({color:0xfb553a,emissive:0x991508});
  for(let j=0;j<4;j++)parts.Guide.setMatrixAt(j,mx.makeTranslation(xs[0]-2+4*j,0,0));
  xs.forEach((x,i)=>{
    parts.Hood.setMatrixAt(i,mx.makeTranslation(x,0,0));
    for(const s of [-1,1]){
      const sign=(msg,color)=>{
        const panel=label(frame,msg,x,3.44,s*.232,3.44,.388,color);
        if(s<0)panel.rotation.y=Math.PI;
        return panel;
      };
      wet.push(sign(names[i]+(s<0?' ↓':''),colors[i]));
      if(i===2)dry.push(sign('SLIDE DRY · PUMP 1','#862e20'));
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
    for(const panel of dry)panel.visible=closed===1;
    wet[4].visible=wet[5].visible=closed!==1;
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
