import {indexStaticStone} from './exact-static-index.js?v=0.1731.0-dev';
import {loadPowerHardware,powerSeatTilt,powerLocator,dockIndicators} from './power-hardware.js?v=0.1513.0-dev';
import {filmMap,flowingSurface,jetPockets,portStations} from './slide-flow.js?v=0.1731.0-dev';
import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {group,box,rod,part,ring,ball,bake,tube,paint} from './models.js?v=0.1731.0-dev';

const navy=0x174078,blue=0x117ddd,aqua=0x19d9df,cream=0xfff7df,yellow=0xffbe19,
  coral=0xf93b35,lime=0x57ed84;
// Bounded static rail reduction: keep exact original circular cross-sections and normals;
// remove longitudinal rings only where the original vertex path differs from interpolation by <=2mm.
const railParams=new URLSearchParams(location.search);
const railPilotEnabled=!(railParams.has('bench')&&railParams.get('rails')==='original');
function* railTube(g,c,points,r){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),geo=new T.TubeGeometry(path,points.length*5,r,10,false);
  const p=geo.attributes.position,n=geo.attributes.normal,u=geo.attributes.uv,I=geo.index,rows=p.count/11,keep=new Uint8Array(rows),normalLimit=Math.cos(Math.PI/180),tol2=.002*.002;
  if(!Number.isInteger(rows)||rows<3||[0,11,1,11,12,1].some((v,j)=>I.getX(j)!==v))return part(g,geo,c);
  function* simplifyFast(keep){
    keep[0]=keep[rows-1]=1;
    const pa=p.array,na=n.array,stack=[[0,rows-1]],den=1-normalLimit;
    while(stack.length){yield;
      const [a,b]=stack.pop();if(b-a<2)continue;let worst=1,split=-1;
      for(let i=a+1;i<b;i++){if((i-a)%64===0)yield;
        const t=(i-a)/(b-a),u=1-t;let err=0;
        for(let j=0;j<11;j++){
          const q=(a*11+j)*3,w=(b*11+j)*3,k=(i*11+j)*3;
          const dx=pa[k]-(u*pa[q]+t*pa[w]),dy=pa[k+1]-(u*pa[q+1]+t*pa[w+1]),dz=pa[k+2]-(u*pa[q+2]+t*pa[w+2]);
          const nx=u*na[q]+t*na[w],ny=u*na[q+1]+t*na[w+1],nz=u*na[q+2]+t*na[w+2];
          err=Math.max(err,(dx*dx+dy*dy+dz*dz)/tol2);
          // A normal error below the current split threshold cannot affect
          // this decision. Only avoid exact Math.hypot when a conservative
          // approximate angle is clearly below it; uncertain cases retain
          // the original arithmetic and bit-identical winning error.
          const target=1-Math.max(worst,err)*den,dot0=nx*na[k]+ny*na[k+1]+nz*na[k+2],l2=nx*nx+ny*ny+nz*nz;
          // For a nonnegative numerator the sign test is exact. Otherwise
          // compare squared positive terms with a wide roundoff guard.
          if(l2>1e-12&&dot0>=0&&(target< -1e-10||target>=0&&dot0*dot0>(target+1e-10)**2*l2)){continue;}
          const l=Math.hypot(nx,ny,nz)||1,dot=dot0/l;
          err=Math.max(err,(1-dot)/den);
        }
        if(err>worst){worst=err;split=i}
      }
      if(split>=0){keep[split]=1;stack.push([a,split],[split,b])}
    }
  }
  yield* simplifyFast(keep);
  const positions=[],normals=[],uv=[],idx=[];let count=0;
  for(let i=0;i<rows;i++)if(keep[i]){positions.push(...p.array.subarray(i*33,(i+1)*33));normals.push(...n.array.subarray(i*33,(i+1)*33));uv.push(...u.array.subarray(i*22,(i+1)*22));if(count)for(let j=0;j<10;j++){const a=(count-1)*11+j,b=count*11+j;idx.push(a,b,a+1,b,b+1,a+1)}count++}
  if(count===rows)return part(g,geo,c);
  const reduced=new T.BufferGeometry();reduced.setAttribute('position',new T.Float32BufferAttribute(positions,3));reduced.setAttribute('normal',new T.Float32BufferAttribute(normals,3));reduced.setAttribute('uv',new T.Float32BufferAttribute(uv,2));reduced.setIndex(idx);
  (globalThis.__railBoundPilot??=[]).push({rows,kept:count,r,triBefore:geo.index.count/3,triAfter:idx.length/3});geo.dispose();return part(g,reduced,c);
}
const flatRing=(g,c,x,y,z,r,t)=>{const m=ring(g,c,x,y,z,r,t);m.rotation.x=Math.PI/2;return m};

// Static slide rails contain many smooth indexed tubes. Preserve their authored
// index order and exact vertex attributes instead of expanding every face.
function bakeRailFrameLegacy(g){
  const parts=[],meshes=[];
  for(const m of [...g.children]){
    if(!m.isMesh||m.material.map||m.material.isMeshBasicMaterial)continue;
    m.updateMatrix();const geo=m.geometry.clone();geo.deleteAttribute('uv');geo.applyMatrix4(m.matrix);
    const n=geo.attributes.position.count;
    if(!geo.index){const ix=new Uint32Array(n);for(let i=0;i<n;i++)ix[i]=i;geo.setIndex(new T.BufferAttribute(ix,1));}
    const colors=new Float32Array(n*3);for(let i=0;i<colors.length;i+=3)m.material.color.toArray(colors,i);
    geo.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(geo);meshes.push(m);
  }
  if(!parts.length)return;
  const merged=mergeGeometries(parts);for(const g of parts)g.dispose();
  if(!merged)return bake(g);
  for(const m of meshes)g.remove(m);
  return part(g,merged,new T.MeshPhongMaterial({vertexColors:true,shininess:50,specular:0x444444}));
}

// Assemble the indexed rail buffers directly. Transforms and Float32 rounding
// match the original clone/apply/merge operations, including index order.
function directRailGeometry(sources){
  if(!sources.length)return null;
  const plain=a=>a&&!a.isInterleavedBufferAttribute&&!a.normalized&&a.itemSize===3&&a.array instanceof Float32Array;
  if(!sources.every(m=>{
    const geo=m.geometry,a=geo.attributes;
    return plain(a.position)&&plain(a.normal)&&a.position.count===a.normal.count&&
      !Object.keys(geo.morphAttributes).length&&Object.keys(a).every(k=>['position','normal','uv','color'].includes(k))&&
      (!geo.index||!geo.index.normalized&&!geo.index.isInterleavedBufferAttribute)&&m.material.color?.isColor;
  }))return null;
  let vertices=0,indices=0,maxIndex=-1;
  for(const m of sources){
    const geo=m.geometry,n=geo.attributes.position.count,ix=geo.index;
    if(ix){for(let i=0;i<ix.count;i++)maxIndex=Math.max(maxIndex,vertices+ix.getX(i));indices+=ix.count}
    else {maxIndex=Math.max(maxIndex,vertices+n-1);indices+=n}
    vertices+=n;
  }
  const position=new Float32Array(vertices*3),normal=new Float32Array(vertices*3),color=new Float32Array(vertices*3),
    index=maxIndex>=65535?new Uint32Array(indices):new Uint16Array(indices);
  const v=new T.Vector3(),n=new T.Vector3(),matrix=new T.Matrix3();
  let off=0,at=0,base=0;
  for(const m of sources){
    m.updateMatrix();const geo=m.geometry,p=geo.attributes.position,q=geo.attributes.normal,ix=geo.index,tint=m.material.color;
    matrix.getNormalMatrix(m.matrix);
    for(let j=0;j<p.count;j++){
      v.fromBufferAttribute(p,j).applyMatrix4(m.matrix);
      n.fromBufferAttribute(q,j).applyNormalMatrix(matrix);
      position[off]=v.x;normal[off]=n.x;color[off++]=tint.r;
      position[off]=v.y;normal[off]=n.y;color[off++]=tint.g;
      position[off]=v.z;normal[off]=n.z;color[off++]=tint.b;
    }
    const length=ix?.count??p.count;
    for(let j=0;j<length;j++)index[at++]=base+(ix?ix.getX(j):j);
    base+=p.count;
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(position,3));geo.setAttribute('normal',new T.BufferAttribute(normal,3));geo.setAttribute('color',new T.BufferAttribute(color,3));geo.setIndex(new T.BufferAttribute(index,1));return geo;
}
function bakeRailFrame(g){
  const sources=g.children.filter(m=>m.isMesh&&!m.material.map&&!m.material.isMeshBasicMaterial);
  const merged=directRailGeometry(sources);
  if(!merged)return bakeRailFrameLegacy(g);
  for(const m of sources)g.remove(m);
  return part(g,merged,new T.MeshPhongMaterial({vertexColors:true,shininess:50,specular:0x444444}));
}
// Sweep both the shell and the moving water along the same line as the ride.
export const flumeFilmProfile=[[-1.42,.25],[-1,.05],[1,.05],[1.42,.25]];
const legacyFilm=[[-1.5,.48],[-1,.05],[1,.05],[1.5,.48]];
export function flume(...args){const build=flumeSteps(...args);for(;;){const next=build.next();if(next.done)return next.value}}
// Ordered construction; the full park builder can yield without changing the synchronous demo API.
export function* flumeSteps(root,d,waterKey,jets,phase=0,palm=null){
  const map=waterKey&&filmMap(waterKey);
  const fixed=group(root),wet=group(root);
  const width=d.widthScale??1,shell=d.shellColor??coral;
  // The custom bowl owns the connection between these exact track rings.
  const first=d.bowlFloor?d.bowlCut:0,last=d.bowlInlet?d.bowlCut:d.track.length-1;
  const waterTint=d.nearMouthWater?new T.Color(0xffb86d):null;
  const ordinaryWater=new T.Color(d.waterColor??aqua);
  const paintColor=new T.Color();
  function* sweep(parent,color,profile,section=d.track){
    const points=[],indices=[],tints=[],stride=profile.length;
    const flowUV=parent===wet&&map?[]:null;
    const banks=!!(flowUV&&map.userData.flowTime&&(palm||jets));
    const tint=!flowUV&&parent===wet&&waterTint;
    for(let i=0;i<section.length;i++){if(i%32===0)yield;
      const p=section[i];
      for(const [offset,y] of profile){
        const x=offset*width;
        const px=p.x+x*Math.cos(p.face),pz=p.z-x*Math.sin(p.face);
        const level=p.y+y+x*.26*p.bank;
        if(p.roll)points.push(...d.section(p,x,y));
        else points.push(px,level,pz);
        if(flowUV)flowUV.push(.5+offset/2.84,(phase+i*d.length/(section.length-1))/9);
        if(tint){
          const u=i/(section.length-1),distance=(d.nearMouthWater<0?1-u:u)*d.length;
          const fraction=T.MathUtils.smoothstep(distance,0,Math.abs(d.nearMouthWater));
          paintColor.copy(tint).lerp(ordinaryWater,fraction);
          tints.push(paintColor.r,paintColor.g,paintColor.b);
        }
      }
      if(i&&(section!==d.track||(i>first&&i<=last))&&(d.short||i<=140||i>164))for(let j=1;j<stride;j++){
        const b=i*stride+j;
        indices.push(b-stride-1,b-stride,b,b-stride-1,b,b-1);
        if(banks&&j===stride-1){
          // Two extra quads per station. Include them in the same draw
          // and the same station interval when the channel drains.
          const left=i*stride,rim=section.length*stride+i*2;
          indices.push(rim-2,left-4,left,rim-2,left,rim,
            left-1,rim-1,rim+1,left-1,rim+1,left+3);
        }
      }
    }
    // Extend the existing wet toes a short way up the actual rolled lining.
    // Append after the four-point rows so the splash sampler keeps its indices.
    if(banks){
      for(let i=0;i<section.length;i++){if(i%32===0)yield;
        const p=section[i],s=i*d.length/(section.length-1);
        // Ease to the fitted bowl lofts and runoff cross-sections. The film
        // shader dries the skirt around each recessed nozzle.
        const fade=T.MathUtils.smoothstep(Math.min(i-first,last-i),0,4);
        const climb=fade*.25;
        for(const side of [-1,1]){
          const x=side*width*(1.42+.54*climb*.91),h=.25+.88*climb;
          if(p.roll)points.push(...d.section(p,x,h));
          else points.push(p.x+x*Math.cos(p.face),p.y+h+x*.26*p.bank,p.z-x*Math.sin(p.face));
          flowUV.push(side<0?-.085:1.085,(phase+s)/9);
        }
      }
    }
    yield;const finishPockets=jets&&profile===lining&&jetPockets(d,points,indices,jets);
    yield;const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    if(finishPockets)finishPockets(geo.attributes.normal);
    if(tint)geo.setAttribute('color',new T.Float32BufferAttribute(tints,3));
    if(flowUV){
      geo.userData.stationIndices=banks?30:18;
      geo.setAttribute('uv',new T.Float32BufferAttribute(flowUV,2));
      if(banks&&jets){
        // One value per station, including the two skirt vertices.
        const port=portStations(d.jetRuns),n=section.length,row=new Float32Array(points.length/3);
        for(let i=0;i<n;i++){
          const p=port(i*d.length/(n-1));
          row.fill(p,i*stride,(i+1)*stride);
          row.fill(p,n*stride+2*i,n*stride+2*i+2);
        }
        geo.setAttribute('jetPort',new T.BufferAttribute(row,1));
      }
      const surface=part(parent,geo,flowingSurface(map,false,palm));
      surface.castShadow=false;
    }else part(parent,geo,new T.MeshPhongMaterial({color:tint?0xffffff:color,vertexColors:!!tint,side:T.DoubleSide,shininess:68}));
    return geo;
  }
  const lining=[[-1.96,1.13],[-1.42,.25],[-1,-.09],[1,-.09],[1.42,.25],[1.96,1.13]];
  yield* sweep(fixed,navy,[[-1.96,1.13],[-1.7,.07],[-1.08,-.39],[1.08,-.39],[1.7,.07],[1.96,1.13]]);
  yield* sweep(fixed,shell,lining);
  const film=yield* sweep(wet,d.waterColor??aqua,map?flumeFilmProfile:legacyFilm);
  if(d.cover){
    // Complete the trough at the two banked lips. Keep its water, rails and
    // lower hull continuous through the portals. Opaque with a lit inside.
    const {start,end}=d.cover;
    const hood=Array.from({length:17},(_,i)=>{
      const a=i*Math.PI/16;
      return [1.96*Math.cos(a),1.13+1.36*Math.sin(a)];
    });
    const section=[d.path(start),...d.track.filter((_,i)=>{
      const u=i/(d.track.length-1);return u>start&&u<end;
    }),d.path(end)];
    yield* sweep(fixed,shell,hood,section);
    // Small raised couplings outline the openings and show speed inside.
    const span=(end-start)*d.length,n=Math.ceil(span/7),collars=[];
    for(let i=0;i<=n;i++){
      const s=start*d.length+.12+(span-.24)*i/n;
      collars.push([-.12,-.075,.075,.12].map(ds=>d.path((s+ds)/d.length)));
    }
    const geo=new T.BufferGeometry(),points=[],indices=[];
    for(const band of collars)for(const [j,p] of band.entries()){
      const k=j===0||j===3?.965:1.055;
      for(const [m,[offset,y]] of hood.entries()){
        const x=offset*width*k,b=points.length/3;
        points.push(p.x+x*Math.cos(p.face),p.y+1.13+(y-1.13)*k+x*.26*p.bank,p.z-x*Math.sin(p.face));
        if(j&&m)indices.push(b-18,b-17,b,b-18,b,b-1);
      }
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    part(fixed,geo,new T.MeshPhongMaterial({color:cream,side:T.DoubleSide,shininess:50}));
  }
  const frame=group(root);
  for(const side of [-1,1]){
    const rail=d.track.map((p,i)=>{
      const offset=side*1.92*width;
      if(p.roll)return d.section(p,offset,1.13);
      return [p.x+offset*Math.cos(p.face),p.y+1.13+side*.5*width*p.bank,p.z-offset*Math.sin(p.face)];
    });
    const railSections=d.short?[rail.slice(first,last+1)]:[rail.slice(0,141),rail.slice(164)];
    for(const section of railSections){
      yield;
      if(railPilotEnabled&&(waterKey==='palm'||waterKey==='summit'))yield* railTube(frame,shell,section,.235*width);else tube(frame,shell,section,.235*width);
      yield;
      if(railPilotEnabled&&(waterKey==='palm'||waterKey==='summit'))yield* railTube(frame,cream,section.map(([x,y,z])=>[x,y+.225*width,z]),.089*width);else tube(frame,cream,section.map(([x,y,z])=>[x,y+.225*width,z]),.089*width);
    }
    // Contrasting lane stripes carry the eye over the crest and around the bend.
    const x1=side*.81,x2=side*.986;
    yield* sweep(fixed,cream,[[x1,-.065],[x2,-.065]]);
    for(const i of (rail.length<200?[2,Math.floor(rail.length/2),rail.length-2]:[3,16,29,42,55,68,81,94,107,120,133,140,164,177,190,199])){
      if(i<first+(d.bowlFloor?4:0)||i>last)continue;
      const [x,y,z]=rail[i];
      ball(frame,yellow,x,y,z,.275*width);
    }
    if(d.land||d.short)continue;
    const x=d.lift.x+side*2;
    rod(frame,navy,x,12.8,-51.5,.29,25.6);
    rod(frame,yellow,x,26.83,-51.5,.068,3.3);
    ball(frame,cream,x,28.48,-51.5,.134);
    box(frame,side>0?coral:aqua,x+side*.78,27.79,-51.5,1.54,.86,.095,.044);
    tube(frame,blue,[[x,.15,-36],[x,12,-40],[x,24.65,-50]],.36);
    for(let i=0;i<6;i++){
      box(frame,i%2?yellow:cream,x,1+i*4.3,-51.5,.77,.32,.77,.1);
    }
  }
  if(!d.land&&!d.short)for(let i=0;i<6;i++){
    const p=d.path(i*.05);
    if(p.y>1)box(frame,blue,p.x,p.y-.96,p.z,3.95,.39,.34,.12);
  }
  const beam=d.track.slice(139,166).map(p=>[p.x,p.y-.13,p.z]);
  if(!d.short)tube(frame,navy,beam,.16);
  if(!d.short)tube(frame,yellow,beam.map(([x,y,z])=>[x,y+.08,z]),.104);
  if(!d.land&&!d.short)for(let i=68;i<=200;i+=8){
    if(i>140&&i<164)continue;
    const p=d.track[i];
    rod(frame,navy,p.x,(p.y-.33)/2,p.z,.37,p.y-.33);
  }
  if(!d.land&&!d.short)box(frame,blue,d.lift.x,25,-53,4.56,.65,.44,.18);
  yield;if(waterKey==='palm'||waterKey==='summit')bakeRailFrame(frame);else bake(frame);
  const foam=Array.from({length:map?0:d.track.length<200?6:40},(_,i)=>ball(wet,cream,0,0,0,.032,.024,.09+.06*(i%4)));
  const spray=Array.from({length:jets||palm?0:d.track.length<200?8:24},()=>ball(wet,0xbfffff,0,0,0,.065));
  // Optional presentation-only drain. Use the actual index count per station. Leave the shell and ride path intact.
  return (t,showWater=d.ready(),dryUntil=0)=>{
    if(dryUntil||film.drawRange.start){
      const first=film.userData.stationIndices*Math.max(0,Math.floor((d.track.length-1)*dryUntil)-(d.bowlFloor?d.bowlCut:0));
      film.setDrawRange(first,Math.max(0,film.index.count-first));
    }
    if(jets)d.wakeFilm=showWater?film:null;
    wet.visible=showWater;
    if(!wet.visible)return;
    if(palm)palm.flowTime.value=t+palm.id*.73;
    else if(map?.userData.flowTime)map.userData.flowTime.value=t;
    else if(map)map.offset.y=-t*.65%1;
    foam.forEach((m,i)=>{
      const u=(i*.127+t*.66)%1,p=d.path(u);
      m.visible=u>=dryUntil&&(d.short||u<d.gapStart||u>d.gapEnd);
      const x=Math.sin(i*13)*.94*width;
      if(p.roll)m.position.set(...d.section(p,x,.074));
      else m.position.set(p.x+x*Math.cos(p.face),p.y+.074+x*.26*p.bank,p.z-x*Math.sin(p.face));
      m.rotation.set(0,p.face,0);
    });
    spray.forEach((m,i)=>{
      m.visible=!!d.ride&&!d.onRail&&!d.hop;
      if(!m.visible)return;
      const a=(i*.146+t*2.7)%1,p=d.path(Math.max(0,d.ride-a*.13));
      const x=(i%2?1:-1)*(.29+a*.88)*width;
      if(p.roll){m.position.set(...d.section(p,x,.14));m.position.y+=3.9*a*(1-a)}
      else m.position.set(p.x+x*Math.cos(p.face),p.y+.14+3.9*a*(1-a)+x*.26*p.bank,p.z-x*Math.sin(p.face));
      m.scale.setScalar(.085*(1-a));
    });
  };
}

// rope: the node list to draw; tip: the plug's tail in world space.
// Only a stationary, seated Works lead gets this continuous sheath. The
// authored solver/plug remains authoritative; carried, loose, preview and
// other park supplies retain the original instanced render path verbatim.
function seatedWorksSheath(points,floor){
  if(points.length!==41||!points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z)&&p.y>=floor+.085))return null;
  const path=new T.CurvePath(),r=.085,radial=12,sections=40;
  let cursor=points[0];
  // Roll the hard corners within the original polyline envelope, without
  // extrapolation or vertical overshoot. Long straight runs stay straight.
  for(let i=1;i<points.length-1;i++){
    const p=points[i],before=points[i-1],after=points[i+1];
    const a=p.distanceTo(before),b=p.distanceTo(after),trim=Math.min(.12,.45*a,.45*b);
    if(!(trim>1e-7))return null;
    const incoming=before.clone().sub(p).multiplyScalar(1/a),outgoing=after.clone().sub(p).multiplyScalar(1/b);
    if(incoming.dot(outgoing)>.9)return null; // fail open for reversal/unsupported routes
    if(incoming.dot(outgoing)<-.999999){path.add(new T.LineCurve3(cursor,p));cursor=p;continue}
    const start=p.clone().addScaledVector(incoming,trim),end=p.clone().addScaledVector(outgoing,trim);
    if(cursor.distanceToSquared(start)>1e-12)path.add(new T.LineCurve3(cursor,start));
    path.add(new T.QuadraticBezierCurve3(start,p,end));cursor=end;
  }
  const tail=points[points.length-1];
  if(cursor.distanceToSquared(tail)>1e-12)path.add(new T.LineCurve3(cursor,tail));
  if(!(path.getLength()>0))return null;
  const tube=new T.TubeGeometry(path,sections,r,radial,false);
  // End caps are independent flat normals. The old plug/socket endpoint
  // is unchanged; no new overlap is required to close the sheath.
  const pos=Array.from(tube.attributes.position.array),normal=Array.from(tube.attributes.normal.array),uv=Array.from(tube.attributes.uv.array),index=Array.from(tube.index.array);
  for(const end of [0,1]){
    const ring=end?sections:0,center=points[end?40:0],n=path.getTangentAt(end).multiplyScalar(end?1:-1);
    const base=pos.length/3;
    pos.push(center.x,center.y,center.z);normal.push(n.x,n.y,n.z);uv.push(.5,.5);
    for(let j=0;j<radial;j++){
      const k=(ring*(radial+1)+j)*3;
      pos.push(pos[k],pos[k+1],pos[k+2]);normal.push(n.x,n.y,n.z);
      uv.push(.5+.5*Math.cos(2*Math.PI*j/radial),.5+.5*Math.sin(2*Math.PI*j/radial));
    }
    // Determine cap winding from the actual generated ring.
    const a=new T.Vector3().fromArray(pos,(base+1)*3).sub(center),b=new T.Vector3().fromArray(pos,(base+2)*3).sub(center);
    const forward=a.cross(b).dot(n)>0;
    for(let j=0;j<radial;j++){const i=base+1+j,k=base+1+(j+1)%radial;if(forward)index.push(base,i,k);else index.push(base,k,i)}
  }
  tube.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  tube.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  tube.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  tube.setIndex(index);tube.computeBoundingBox();tube.computeBoundingSphere();
  if(!Number.isFinite(tube.boundingSphere.radius)||tube.boundingBox.min.y<floor-1e-5){tube.dispose();return null}
  return tube;
}

function wire(root,d,tint=0xff6722){
  const mesh=new T.InstancedMesh(new T.CylinderGeometry(.085,.085,1,10),paint(tint),40);
  mesh.castShadow=true;root.add(mesh);
  const node=new T.Object3D(),delta=new T.Vector3(),up=new T.Vector3(0,1,0);
  const a=new T.Vector3(),b=new T.Vector3();
  // Leaves the source box through its exit face (slide-park.js cablePorts).
  const exit=d.ports.exit,socket=new T.Vector3(exit.x,exit.y,exit.z);
  // Rope objects can mutate in place, so remember the exact *blended*
  // endpoints, not their identity, distance, or a quality threshold.
  const drawn=new Float64Array((mesh.count+1)*3);
  let priorLength=0;
  let sheath=null,seatedKey=null,seatedRejected=null;
  let key,points;
  const showSeated=(rope,tip)=>{
    if(!d.connected||!d.stillCable||typeof d.seatedLead!=='function'||rope!==d.rope||rope.length!==41)return false;
    key??=new Float64Array(123);points??=Array.from({length:41},()=>new T.Vector3());
    let sameAccepted=!!seatedKey,sameRejected=!!seatedRejected;
    for(let i=0;i<points.length;i++){
      const p=points[i],remaining=rope.length-1-i;
      if(i){p.copy(rope[i]);if(i<4)p.lerp(socket,1-i/4);if(remaining<4)p.lerp(tip,1-remaining/4)}
      else p.copy(socket);
      const j=i*3;key[j]=p.x;key[j+1]=p.y;key[j+2]=p.z;
      if(sameAccepted&&(seatedKey[j]!==p.x||seatedKey[j+1]!==p.y||seatedKey[j+2]!==p.z))sameAccepted=false;
      if(sameRejected&&(seatedRejected[j]!==p.x||seatedRejected[j+1]!==p.y||seatedRejected[j+2]!==p.z))sameRejected=false;
    }
    if(sheath&&sameAccepted){sheath.visible=true;return true}
    if(sameRejected)return false;
    const geometry=seatedWorksSheath(points,d.cableFloor);
    if(!geometry){seatedRejected=key.slice();return false}
    if(!sheath){sheath=new T.Mesh(geometry,mesh.material);sheath.castShadow=mesh.castShadow;sheath.receiveShadow=mesh.receiveShadow;root.add(sheath)}
    else{sheath.geometry.dispose();sheath.geometry=geometry}
    seatedKey=key.slice();seatedRejected=null;sheath.visible=true;return true;
  };
  return (rope,tip,stationaryWorks=false)=>{
    if(stationaryWorks&&showSeated(rope,tip)){mesh.visible=false;return}
    if(sheath)sheath.visible=false;
    mesh.visible=!!rope.length;
    if(!mesh.visible)return;
    a.copy(socket);
    let previousChanged=false,dirty=false;
    for(let i=1;i<rope.length;i++){
      // Bend the last few links to meet the moving hand and the bank face.
      const remaining=rope.length-1-i;
      b.copy(rope[i]);
      if(i<4)b.lerp(socket,1-i/4);
      if(remaining<4)b.lerp(tip,1-remaining/4);
      const j=i*3,changed=i>=priorLength||drawn[j]!==b.x||drawn[j+1]!==b.y||drawn[j+2]!==b.z;
      if(changed||previousChanged){
        delta.subVectors(b,a);
        node.position.copy(a).addScaledVector(delta,.5);
        node.scale.y=delta.length()+.043;
        node.quaternion.setFromUnitVectors(up,delta.normalize());
        node.updateMatrix();mesh.setMatrixAt(i-1,node.matrix);dirty=true;
      }
      drawn[j]=b.x;drawn[j+1]=b.y;drawn[j+2]=b.z;
      previousChanged=changed;a.copy(b);
    }
    priorLength=rope.length;
    // No redundant matrix upload on a resting or already-connected cable.
    if(dirty){
      mesh.instanceMatrix.needsUpdate=true;
      // Rebuild the conservative instance bound only when matrices change.
      // Include every rendered instance, even retained links in shortened lists.
      mesh.computeBoundingSphere();
    }
  };
}

function bridge(root,d){
  const span=group(root,70,0,d.fence),fixed=group(span),gate=group(span,d.gateX-70);
  function panel(parent,x,width){
    for(let i=0;i<=width*2;i++)box(parent,blue,x-width/2+i*.5,3,0,.045,6,.055);
    for(let i=0;i<12;i++)box(parent,aqua,x,.25+i*.5,0,width,.055,.05);
    for(let i=0;i<=width;i+=4)rod(parent,navy,x-width/2+i,3,0,.12,6);
    for(const y of [.2,5.8])box(parent,cream,x,y,0,width,.2,.21);
  }
  panel(fixed,-12.5,7);panel(fixed,5.5,21);panel(gate,0,4);
  for(const x of [-9,-5])rod(fixed,yellow,x,3,0,.22,6.5);
  box(fixed,blue,0,6,0,33,.66,3,.25);
  for(const side of [-1,1]){
    for(let x=-16;x<=16;x+=2)rod(fixed,cream,x,6.8,side*1.35,.06,1.05);
    box(fixed,coral,0,7.31,side*1.35,33,.15,.15);
  }
  for(const side of [-1,1])box(gate,yellow,side*.46,1.7,0,.94,.26,.19).rotation.z=-side*.55;

  bake(fixed);bake(gate);
  return (camera,p,dt)=>{
    gate.position.y=d.opened?gate.position.y+(6-gate.position.y)*(1-Math.exp(-8*dt)):0;

    span.visible=(camera.position.z-d.fence)*(p.z-d.fence)>0||p.y>7;
  };
}

// Chunky recessed rocker with a hinged, ribbed lens and illuminated I/O marks.
export function rocker(parent,point,back){
  const housing=group(parent,point.x,0,point.z);
  housing.rotation.y=back?Math.PI:0;
  box(housing,navy,0,.15,0,2.02,.3,1.23,.13);
  box(housing,yellow,0,1.21,0,1.79,2.35,.79,.15);
  box(housing,0x172740,0,1.24,.17,1.58,2.21,.76,.17);
  box(housing,0x071123,0,1.24,.54,1.26,1.94,.17,.08);
  for(const x of [-.69,.69])for(const y of [.34,2.14])ball(housing,cream,x,y,.55,.048);
  const trim=bake(housing);
  if(trim.geometry.attributes.position.count===12240)indexStaticStone(trim);
  const lever=group(housing,0,1.24,.74);
  const lens=new T.MeshPhongMaterial({shininess:105,specular:0xffffff});
  box(lever,lens,0,0,0,1.13,1.81,.39,.095);
  const ribs=[];
  for(let i=-6;i<=6;i++)ribs.push(box(lever,lens,i*.078,0,.196,.027,1.62,.016));
  const ribBatch=new T.InstancedMesh(ribs[0].geometry,lens,ribs.length);
  ribBatch.name='Rocker lens ribs';ribBatch.castShadow=ribBatch.receiveShadow=true;
  ribs.forEach((m,i)=>{m.updateMatrix();ribBatch.setMatrixAt(i,m.matrix)});
  ribBatch.instanceMatrix.needsUpdate=true;ribBatch.computeBoundingSphere();lever.add(ribBatch);
  for(const m of ribs)lever.remove(m);
  const marks=new T.MeshBasicMaterial({color:0xfffbea});
  box(lever,marks,0,.46,.222,.085,.41,.032);
  ring(lever,marks,0,-.42,.23,.203,.042);
  let value=0;
  return (enabled,on,dt)=>{
    value+=((on?1:0)-value)*(1-Math.exp(-16*dt));
    const rejected=point.reject?Math.sin(Math.PI*point.reject/.46):0;
    lever.rotation.x=.29-.58*value-.42*rejected;
    housing.rotation.z=.06*rejected*Math.sin((point.reject||0)*55);
    lens.color.set(rejected?yellow:on?0x00d682:enabled?0xff3a18:0xd51f30);
    lens.emissive.copy(lens.color).multiplyScalar(enabled?.38:.06);
  };
}

export function slideParkView(scene,d,p,blocksCamera){
  const root=group(scene),g=group(root);
  box(g,blue,70,-3.3,-34,32,6.5,80,.55);
  box(g,0x82e1da,70,-.11,-34,32,.22,80);
  for(let x=54;x<=86;x+=2)box(g,0xa9eee5,x,.002,-34,.034,.004,80);
  for(let z=-74;z<=6;z+=2)box(g,0xa9eee5,70,.003,z,32,.004,.035);
  for(const x of [54,86]){
    for(let i=0;i<40;i++)box(g,i%2?yellow:cream,x,.12,5-i*2,.55,.29,2);
    for(let z=4;z>=-74;z-=6){
      rod(g,cream,x,1,z,.1,2);
      ball(g,coral,x,2,z,.19);
      box(g,z%4?blue:yellow,x,1.67,z-.62,.06,.55,1.2);
    }
  }
  // Target on the far deck.
  for(let i=0;i<5;i++)rod(g,[cream,coral,cream,coral,yellow][i],73.4,.01+.006*i,-70,4-i*.78,.016);
  const pumps=d.posts.map(b=>{
    const shell=group(root);
    rod(shell,navy,b.x,1.65,b.z,b.r,3.3);
    rod(shell,blue,b.x,1.52,b.z,b.r+.015,2.46);
    for(const y of [.2,2.72,3.3])flatRing(shell,yellow,b.x,y,b.z,b.r,.09);
    rod(shell,aqua,b.x,3.34,b.z,b.r*.8,.12);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      box(shell,cream,b.x+b.r*Math.sin(a),1.98,b.z+b.r*Math.cos(a),.31,.78,.09,.04).rotation.y=a;
    }
    const mesh=bake(shell);
    mesh.material.transparent=true;
    return {mesh,bounds:{min:{x:b.x-b.r,y:0,z:b.z-b.r},max:{x:b.x+b.r,y:3.5,z:b.z+b.r}}};
  });
  for(let x=63;x<=74;x++)rod(g,cream,x,.014,-15-3.2*Math.sin(Math.PI*(x-62)/13),.102,.024);
  const caps=d.buttons.map(b=>{
    rod(g,navy,b.x,.069,b.z,1.44,.14);
    flatRing(g,yellow,b.x,.145,b.z,1.27,.106);
    const cap=group(root,b.x,0,b.z);
    const pad=rod(cap,coral,0,.18,0,1.09,.28,1.18);
    for(const s of [-1,1])for(const z of [-.3,.24])
      box(cap,cream,s*.31,.33,z,.78,.034,.18).rotation.y=s*.53;
    return {cap,pad};
  });
  rod(g,blue,59,2.75,-7,.44,5.5);
  rod(g,yellow,59,.39,-7,.78,.78);
  const arm=group(root,59,5.3,-7);
  box(arm,yellow,1.1,0,0,4.8,.48,.58,.12);
  box(arm,navy,-1.1,0,0,1,1,.9,.14);
  const line=box(arm,navy,3,0,0,.078,1,.078);
  const hook=box(arm,coral,3,0,0,.73,.28,.56,.085);
  const supplies=supplyView(root,g,d,scene,p);
  const steps=[d.stair,d.lift].map(b=>{
    const obj=group(root,b.x,0,b.z);
    box(obj,blue,0,-1.38,0,b.w,2.74,b.d,.13);
    box(obj,yellow,0,-.125,0,b.w+.01,.25,b.d+.01,.08);
    for(const side of [-1,1])box(obj,cream,side*.37,.01,0,.89,.025,.2).rotation.y=-side*.5;
    return obj;
  });
  const deck=steps[1],switchBase=group(deck,-1.28,0,-.95);
  switchBase.scale.setScalar(.62);
  switchBase.rotation.y=.42;
  const ignition=rocker(switchBase,{x:0,z:0},false);
  const jets=[];
  for(const x of [-1.15,1.15])for(const z of [-.9,.9]){
    rod(deck,navy,x,-2.74,z,.39,.53,.47);
    rod(deck,aqua,x,-3.02,z,.43,.1);
    const plume=group(deck,x,-3.07,z);
    rod(plume,new T.MeshBasicMaterial({color:0x20cbff}),0,-.47,0,.39,.96,.018);
    rod(plume,new T.MeshBasicMaterial({color:0xfaffff}),0,-.295,.02,.41,.59,.045);
    jets.push(plume);
  }
  const tokens=d.coins.map(c=>{
    const m=group(root,c.x,c.y,c.z);
    rod(m,yellow,0,0,0,.29,.09).rotation.x=Math.PI/2;
    ring(m,c.high?aqua:0xfff484,0,0,0,.284,.04);
    box(m,cream,0,0,0,.088,.32,.116,.02);
    bake(m);
    return m;
  });
  bake(g);
  const pumpSwitch=rocker(root,d.power,false),gateSwitch=rocker(root,d.gate,true);
  const fence=bridge(root,d),slide=group(root),water=flume(slide,d);
  const arrow=group(root);
  rod(arrow,yellow,0,0,0,.01,.58,.43).rotation.x=Math.PI;
  rod(arrow,yellow,0,.42,0,.21,.28);
  bake(arrow);
  return (s,camera)=>{
    root.visible=d.active;if(!d.active)return;
    const t=s.time,a=d.progress[0];
    for(const {mesh,bounds} of pumps){
      const blocked=blocksCamera(bounds,camera.position);
      mesh.material.opacity=blocked?.16:1;
      mesh.material.depthWrite=!blocked;
    }
    ignition(d.ready(),!!d.ascent||d.lift.h===d.height,s.elapsed);
    jets.forEach((m,i)=>{
      m.visible=d.lift.h>3.12;
      m.scale.y=Math.min(d.lift.h-3.08,(d.ascent?2.1+2.7*Math.sin(d.ascent*Math.PI):.62)*(1+.13*Math.sin(t*43+i)));
    });
    tokens.forEach((m,i)=>{
      const c=d.coins[i];
      m.visible=d.ready()&&(!c.taken||c.flash>0);
      m.rotation.y=2.7*t+i;
      m.scale.setScalar(c.taken?c.flash/.27:c.high?1.45:1);
      m.position.y=c.y+(c.taken?1-c.flash/.27:.065*Math.sin(t*4+i));
    });
    pumpSwitch(d.connected,d.powered,s.elapsed);
    gateSwitch(d.across,d.opened,s.elapsed);
    caps.forEach(({cap,pad},i)=>{
      cap.scale.y=d.buttons[i].h/.347;
      pad.material=paint(d.pressed[i]?lime:coral);
    });
    arm.rotation.y=(1-a)*1.2;
    const length=1+a*3.06*(1-d.winch);
    line.scale.y=length;line.position.y=-length/2;hook.position.y=-length;
    supplies(a,arm,length,false,s);
    steps[0].position.y=d.stair.h;steps[1].position.y=d.lift.h;
    const target=d.objective(p)[1];
    arrow.visible=!!target;
    if(target)arrow.position.set(target.x,2.52+(target.y??target.h)+(target===d.gate||target===d.power?.7:0)+.17*Math.sin(t*4),target.z);
    slide.visible=!s.hideSlides;
    fence(camera,p,s.elapsed);water(t);
  };
}

// Every cable supply (park battery bank, Splash Heights, raft reel, staff nook, Filter Works).
// The simulation owns where the plug is (d.plugAt) and the terminal geometry (d.ports);
// this only draws them. The old `rest` argument is ignored: the resting plug is now real.
export function supplyView(root,g,d,scene,p,view={}){
  const cable=d.noCable?()=>{}:wire(root,d,view.style==="Works"?0x283137:0xff6722),y0=d.cableFloor||0,ports=d.ports,PLUG=ports.dims;
  const left=scene.getObjectByName('LeftElbow'),right=scene.getObjectByName('RightElbow');
  const other=new T.Vector3(),hand=new T.Vector3(),tip=new T.Vector3(),ready=new T.Vector3(),seat=new T.Vector3();
  const qa=new T.Quaternion(),qb=new T.Quaternion(),yAxis=new T.Vector3(0,1,0);
  const cell=group(root);
  rod(cell,yellow,0,0,0,.32,.86);
  for(const y of [-.43,.43])rod(cell,navy,0,y,0,.335,.105);
  rod(cell,lime,0,.53,0,.16,.1);
  for(const a of [0,Math.PI/2,Math.PI,-Math.PI/2]){
    const side=group(cell,.322*Math.sin(a),0,.322*Math.cos(a));side.rotation.y=a;
    for(const s of [-1,1])box(side,navy,0,s*.098,0,.102,.265,.035).rotation.z=-.52;
    box(side,navy,0,0,0,.196,.07,.032);
  }
  // The plug: body with a cable boot at its tail (local +z) and two pins forward (local -z).
  const plug=group(root);
  box(plug,coral,0,0,0,.58,.48,PLUG.body,.08);
  rod(plug,navy,0,0,PLUG.body/2+.03,.11,.09).rotation.x=Math.PI/2;
  // Pins are a little slimmer than the .075 x .1 openings they seat in.
  for(const s of [-1,1])box(plug,cream,s*PLUG.pins,0,-PLUG.body/2-PLUG.pin/2,.05,.075,PLUG.pin,.012);
  // Terminal boxes turned to their faces. The source has a grommet where the cable leaves;
  // the mating face carries a socket plate with two real openings for the pins.
  const terminal=(b,yaw,i)=>{
    const t=group(root,b.x,y0,b.z);t.rotation.y=yaw;
    box(t,navy,0,.59,0,1.54,1.18,1.32,.16);
    box(t,i?yellow:cream,0,.7,0,1.56,.79,1.36,.11);
    rod(t,navy,0,1.22,0,.42,.13);
    const mid=PLUG.exitY,plate=PLUG.plate;
    if(i){
      // A dark back plate just proud of the band, then a frame whose two gaps are the pin
      // openings. The frame's front is the mating face the simulation seats against.
      box(t,0x0b1830,0,mid,plate-.04,.64,.52,.012);
      const bar=(x,y,w,h)=>box(t,navy,x,y,plate-.018,w,h,.036);
      bar(0,mid+.205,.64,.11);bar(0,mid-.205,.64,.11);
      bar(0,mid,PLUG.pins*2-.075,.3);
      for(const s of [-1,1])bar(s*(PLUG.pins+.1),mid,.125,.3);
      for(const s of [-1,1])bar(s*PLUG.pins,mid+.1,.075,.1),bar(s*PLUG.pins,mid-.1,.075,.1);
    }else{
      ring(t,navy,0,mid,PLUG.half+.03,.13,.04);
      box(t,0x0b1830,0,mid,PLUG.half+.02,.18,.18,.012);
    }
    const light=group(t,0,.72,0);
    for(const side of [-1,1])ring(light,lime,0,0,side*.695,.27,.063);
    return {terminal:t,light};
  };
  let src=terminal(d.bank,d.noCable?(view.dockYaw??0):ports.source.yaw,0);
  let recv=d.noCable?null:terminal(d.outlet,ports.mate.yaw,1);
  const oldCell=group(root),oldPlug=group(root);
  for(const o of [...cell.children])oldCell.add(o);cell.add(oldCell);
  for(const o of [...plug.children])oldPlug.add(o);plug.add(oldPlug);
  const dockYaw=d.noCable?(view.dockYaw??0):ports.source.yaw-Math.PI/2;
  const drawSeat=new T.Vector3(),cellGrip=new T.Vector3(),seatEuler=new T.Euler(0,0,0,'YXZ');
  let kit=null,seatLoc=null,gripLoc=null,tailLoc=null,drawLights=null,recvOff=null,recvOn=null;
  let lastReset,lastSeat=false,wasPreview=false,trailAt=null;
  loadPowerHardware(view.style||'Park',!!d.noCable,a=>{
    kit=a;seatLoc=powerLocator(a.dock,'Seat');gripLoc=powerLocator(a.cell,'Grip');
    tailLoc=powerLocator(a.plug,'Tail');
    drawLights=dockIndicators(powerLocator(a.dock,'DockRed'),powerLocator(a.dock,'DockGreen'));
    recvOff=powerLocator(a.socket,'SocketRed');recvOn=powerLocator(a.socket,'SocketGreen');
    root.add(a.dock);a.dock.position.set(d.bank.x,y0,d.bank.z);a.dock.rotation.y=dockYaw;
    cell.add(a.cell);if(a.plug)plug.add(a.plug);
    if(a.socket){root.add(a.socket);a.socket.position.set(d.outlet.x,y0,d.outlet.z);a.socket.rotation.y=ports.mate.yaw}
    // The authored kit has installed successfully. These four procedural roots
    // are no longer rendered or used by the fallback animation. Keep them
    // intact on load failure; only retire them here, after replacement.
    for(const fallback of [src.terminal,recv?.terminal,oldCell,oldPlug]){
      if(!fallback)continue;
      fallback.visible=false;
      fallback.removeFromParent();
      fallback.traverse(o=>{
        if(!o.isMesh)return;
        const geo=o.geometry;
        // supplyView builds unique rods, rings and rounded boxes. Plain
        // indexed boxes share the models.js cube; leave those buffers alone.
        if(geo.type==='CylinderGeometry'||geo.type==='TorusGeometry'||
          (geo.type==='BoxGeometry'&&!geo.index&&geo.attributes.position.count===900))geo.dispose();
      });
      fallback.clear();
    }
    src=recv=null;
  });
  // A wet release commits its safe pickup immediately. Only the display
  // follows the discarded tail, backwards by distance along the laid bends.
  let pull=null,wasHeld=false,lastDraw,crank=null;
  const easePull=t=>T.MathUtils.smoothstep(t,0,1);
  function pullStart(end,now){
    const {nodes,cut}=end.returnPath;
    const path=nodes.map(n=>new T.Vector3().copy(n)),last=path.length-1;
    path[last].copy(plug.position);
    // Stop at the nearest part of the first bank contact, not a later
    // crossing of the same patch by a loop.
    let stop=cut;
    const gap=i=>Math.hypot(path[i].x-end.x,path[i].z-end.z);
    while(stop<last-1&&gap(stop+1)<gap(stop))stop++;
    const dist=[0];
    for(let i=1;i<=last;i++)dist.push(dist[i-1]+path[i].distanceTo(path[i-1]));
    const length=dist[last]-dist[stop];
    return {end,path,dist,length,stop,start:now,duration:Math.min(1.15,.37+length/14),
      rotation:plug.quaternion.clone(),links:path.map(n=>n.clone())};
  }
  function drawPull(r,now,rope){
    const {end,path,dist,length,stop,links}=r,last=path.length-1;
    const u=(now-r.start)/r.duration,travel=easePull(u/.91),settle=easePull((u-.74)/.26);
    const s=dist[last]-travel*length;
    let j=last-1;
    while(j>stop&&dist[j]>s)j--;
    const f=T.MathUtils.clamp((s-dist[j])/(dist[j+1]-dist[j]||1),0,1);
    const catchUp=easePull(u/.21),load=Math.sin(Math.PI*travel);
    const height=Math.min(.56,.11+length*.11)*load;
    plug.position.lerpVectors(path[j],path[j+1],f);
    const ground=d.cableGround?.(plug.position.x,plug.position.z)??y0;
    plug.position.y+=(Math.max(ground+PLUG.lie,plug.position.y)-plug.position.y)*catchUp+height;
    plug.position.lerp(seat.set(end.x,end.y+PLUG.lie,end.z),settle);
    plug.quaternion.copy(r.rotation).slerp(qb.setFromAxisAngle(yAxis,end.yaw),travel);
    plug.rotateX(.19*load);plug.rotateZ(lieRoll*travel+.14*load);
    plug.scale.setScalar(.78+.22*catchUp);
    // Keep each laid bend until the tail actually passes it. Remap only
    // the visible prefix into the fixed 40 links, lifting the last metre.
    const reach=j+f;
    for(let i=1;i<=last;i++){
      const k=reach*i/last,l=Math.min(last-1,Math.floor(k));
      const n=links[i].lerpVectors(path[l],path[l+1],k-l);
      const tension=easePull(1-(s-dist[l]-(dist[l+1]-dist[l])*(k-l))/1.45);
      n.y+=tension*height;
      n.lerp(rope[i],settle);
    }
    return links;
  }
  const lieRoll=.32;
  // The transfer keeps the collision/routing solver authoritative. This
  // render-only strand lifts exactly the selected point on its laid path,
  // threads it through the guiding hand and then the pulling hand.
  const gatherA=new T.Vector3(),gatherB=new T.Vector3();
  let reelWristA,reelWristB;
  function gatherRope(tr,raw){
    const lift=easePull((tr.u-tr.liftAt*.38)/(tr.liftAt*.72));
    if(lift<=0||!raw?.length||!tr.arc||!tr.grabPoint)return raw;
    const settle=easePull((tr.u-.89)/.11);
    // The imported avatar has actual wrists; the procedural elbows are
    // the same fallback used for the other carried objects.
    reelWristA??=scene.getObjectByName('LeftWrist');
    reelWristB??=scene.getObjectByName('RightWrist');
    if(reelWristA&&reelWristB){
      reelWristA.localToWorld(gatherA.set(0,-.134,0));
      reelWristB.localToWorld(gatherB.set(0,-.134,0));
    }else if(left&&right){
      left.localToWorld(gatherA.set(0,-.143,.027));
      right.localToWorld(gatherB.set(0,-.143,.027));
    }else{gatherA.copy(hand);gatherB.copy(hand)}
    const {at,path,to,arc}=tr,last=raw.length-1;
    const links=crank.links??=Array.from({length:raw.length},()=>new T.Vector3());
    const knot=Math.max(2,Math.min(last-5,Math.round(last*to/arc)));
    let j=0;
    for(let i=0;i<=last;i++){
      const s=i<=knot?to*i/knot:to+(arc-to)*(i-knot)/(last-knot);
      while(j<path.length-2&&at[j+1]<s)j++;
      const f=T.MathUtils.clamp((s-at[j])/(at[j+1]-at[j]||1),0,1);
      const v=links[i].set(path[j].x,path[j].y,path[j].z).lerp(ready.set(path[j+1].x,path[j+1].y,path[j+1].z),f);
      const weight=lift*easePull(1-Math.abs(s-to)/1.05);
      v.lerp(gatherA,weight);
      if(i>knot){
        const span=Math.min(.43,(arc-to)*.56);
        const guide=lift*easePull(1-Math.abs(s-to-span)/.30)*easePull((s-to)/.13);
        v.lerp(gatherB,guide);
      }
      v.lerp(raw[i],settle);
    }
    // Keep the connection at the guiding palm even when sample spacing
    // changes; at the very end it smoothly rejoins the held plug strand.
    links[knot].copy(tr.grabPoint).lerp(gatherA,lift).lerp(raw[knot],settle);
    // A short slack bight hangs between the two moving gloves. Draw the
    // leading approach around the near hip rather than across the torso.
    const fwdX=Math.sin(p.face),fwdZ=Math.cos(p.face),sideX=Math.cos(p.face),sideZ=-Math.sin(p.face);
    const loop=lift*(1-settle)*easePull((arc-to)/.72);
    const sideSign=(gatherA.x-p.x)*sideX+(gatherA.z-p.z)*sideZ>=0?1:-1;
    ready.set(p.x+sideSign*.48*sideX+.10*fwdX,gatherA.y-.09,p.z+sideSign*.48*sideZ+.10*fwdZ);
    links[knot-1].lerp(ready,loop*.83);
    for(let k=1;k<=3;k++){
      const v=k/3;
      ready.copy(gatherA).lerp(gatherB,v);
      const sag=Math.sin(Math.PI*v);
      ready.y-=.20*sag;ready.x+=.18*fwdX*sag;ready.z+=.18*fwdZ*sag;
      links[knot+k].lerp(ready,loop);
    }
    return links;
  }
  function pose(pos,yaw,roll=0){plug.position.copy(pos);plug.rotation.set(0,yaw,roll)}
  const draw=(a=1,arm,length,cinemaCable=false,frame)=>{
    const owned=d.transfer?.owner&&d.transfer.owner!==d.self?null:d.transfer;
    // A plug-in or a reel never moves the battery cell (v0.374 reel is the plug's own run).
    const tr=owned?.kind==='insert'||owned?.kind==='reel'?null:owned,inserting=owned?.kind==='insert'?owned:null;
    const reeling=owned?.kind==='reel';
    const place=tr?.kind==='place';
    const powered=!!(view.powered?.()??(d.installed&&!place&&(d.noCable||d.connected)));
    const seated=!!(d.installed&&!place&&(d.noCable||d.connected));
    const preview=frame?.cut?.hall!=null,now=frame?.time;
    const continuous=lastReset===frame?.resetId&&Number.isFinite(now)&&Number.isFinite(lastDraw)&&now>=lastDraw&&now-lastDraw<.25;
    const elapsed=continuous?now-lastDraw:0;
    lastDraw=now;
    // Start only on this supply's real seating edge. Restore/reset and the
    // scripted opening presentation show their existing steady power state.
    if(!Number.isFinite(now)||lastReset!==frame?.resetId||preview||wasPreview||!powered)
      trailAt=null;
    else if(seated&&!lastSeat)trailAt=now;
    lastReset=frame?.resetId;lastSeat=seated;wasPreview=preview;
    const lights=powered?(trailAt===null?4:1+Math.floor(Math.max(0,now-trailAt+1e-7)/.10)):0;
    if(lights>=4)trailAt=null;
    const u=tr?tr.u*tr.u*(3-2*tr.u):0;
    const held=tr?(tr.kind==='grab'?u:1-u):Number(d.carrying==='battery');
    // Only transform the hands when this supply actually draws a carried object.
    if(held||(!d.noCable&&!d.connected&&(inserting||reeling||d.carrying==='plug'))){
      const dx=Math.sin(p.face),dz=Math.cos(p.face);
      if(left&&right){
        left.localToWorld(hand.set(0,-.143,.027));
        right.localToWorld(other.set(0,-.143,.027));
        hand.lerp(other,.5);
        hand.x+=.13*dx;hand.z+=.13*dz;hand.y+=.028;
      }else hand.set(p.x+.49*dx,p.y+.73,p.z+.49*dz);
    }
    if(d.installed&&seatLoc){
      seatLoc.getWorldPosition(drawSeat);root.worldToLocal(drawSeat);cell.position.copy(drawSeat);
    }else if(d.installed)cell.position.set(d.bank.x,y0+1.67,d.bank.z);
    else if(a<1)cell.position.set(59+3*Math.cos(arm.rotation.y),4.62-length,-7-3*Math.sin(arm.rotation.y));
    else cell.position.set(d.battery.x,.56+(d.land?d.battery.y:0),d.battery.z);
    cell.scale.setScalar(1-.22*held);
    if(kit){
      // Bank/free pose and the grip-driven hands pose share their final keyed seat.
      qa.setFromEuler(seatEuler.set(d.installed?powerSeatTilt:0,d.installed?dockYaw:view.restYaw??.38,0));
      qb.setFromEuler(seatEuler.set(-.10,p.face,0));
      cell.quaternion.copy(qa).slerp(qb,held);
      if(held){
        cellGrip.copy(gripLoc.position).multiplyScalar(cell.scale.x).applyQuaternion(qb);
        ready.copy(hand).sub(cellGrip);
        cell.position.lerp(ready,held);
        cell.position.y+=4*held*(1-held)*(place?.34:.11);
      }
      drawLights(Math.min(4,lights));
      if(recvOn&&recvOff){recvOn.visible=powered;recvOff.visible=!powered}
    }else{
      if(held){
        const arc=4*held*(1-held);
        cell.position.lerp(hand,held);
        cell.position.y+=arc*(place?.37:.12);
      }
      cell.rotation.z=tr?.kind==='place'?.22*Math.sin(2*Math.PI*u):0;
      src.light.visible=d.installed&&!place;if(recv)recv.light.visible=d.connected;
    }
    plug.visible=!cinemaCable&&!d.noCable&&d.installed&&!place;
    plug.scale.setScalar(1);
    if(d.noCable)return;
    const m=ports.mate,end=d.plugAt?.();
    seat.set(m.body.x,m.body.y,m.body.z);
    let rope=d.rope;
    const free=continuous&&plug.visible&&!preview&&!d.connected&&!frame?.carrying&&!d.transfer;
    if(!free||pull?.end!==end)pull=null;
    if(free&&wasHeld&&end?.returnPath)pull=pullStart(end,now-elapsed);
    wasHeld=plug.visible&&d.carrying==='plug'&&!inserting;
    if(!reeling)crank=null;
    if(d.connected)pose(seat,m.yaw);
    else if(inserting||d.carrying==='plug'){
      // In the hands, pins forward. Then lift level with the openings and push them home.
      const handYaw=p.face+Math.PI,scale=.78;
      if(inserting&&inserting.approach<=.001){
        const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
        const k=inserting.u,lift=ease(k/.45),push=ease((k-.45)/.4);
        ready.set(m.ready.x,m.ready.y,m.ready.z);
        plug.position.copy(hand).lerp(ready,lift).lerp(seat,push);
        // A small raise on the way up so the lift reads before the push.
        plug.position.y+=.2*Math.sin(Math.PI*lift)*(1-push);
        qa.setFromAxisAngle(yAxis,handYaw);qb.setFromAxisAngle(yAxis,m.yaw);
        plug.quaternion.copy(qa).slerp(qb,lift);
        plug.scale.setScalar(scale+(1-scale)*lift);
      }else{pose(hand,handYaw);plug.scale.setScalar(scale)}
    }else if(pull&&now-pull.start<pull.duration){
      rope=drawPull(pull,now,rope);
    }else if(end){
      pull=null;
      if(reeling){
        // The solver still retraces every wrap. Dampen link-to-link
        // heading changes and take the last reach into the actual gloves.
        if(crank?.transfer!==owned)crank={transfer:owned,from:plug.position.clone(),rotation:plug.quaternion.clone()};
        const t=owned.u,lift=easePull((t-.72)/.28),start=easePull(Math.max(0,t-owned.liftAt)/.16);
        const skid=Math.sin(Math.PI*t);
        plug.position.copy(crank.from).lerp(seat.set(end.x,end.y+PLUG.lie,end.z),start);
        plug.position.y+=.085*skid+.035*Math.sin(owned.turns*2*Math.PI*t)*skid;
        plug.position.lerp(hand,lift);
        qb.setFromEuler(seatEuler.set(0,end.yaw,lieRoll*(1-skid)));
        crank.rotation.slerp(qb,1-Math.exp(-22*elapsed));
        plug.quaternion.copy(crank.rotation).slerp(qa.setFromAxisAngle(yAxis,p.face+Math.PI),lift);
        plug.scale.setScalar(1-.22*lift);
        rope=gatherRope(owned,rope);
      }else pose(seat.set(end.x,end.y+PLUG.lie,end.z),end.yaw,lieRoll);
      if(end.rest)rope=d.restRope;
    }
    plug.updateMatrixWorld();
    if(tailLoc)tailLoc.getWorldPosition(tip);else plug.localToWorld(tip.set(0,0,PLUG.body/2+.06));
    cable(plug.visible?rope:[],tip,view.style==="Works"&&!!kit&&!preview&&plug.visible);
  };
  // For tests: the drawn plug and the rope tip it hands to the cable mesh.
  draw.parts={plug,tip,cell,get kit(){return kit}};
  return draw;
}
