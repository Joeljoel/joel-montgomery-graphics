import {filmMap,flowingSurface} from './slide-flow.js?v=0.1618.0-dev';
import {bowlLabViewSteps} from './bowl-lab-view.js?v=0.1618.0-dev';
import * as T from './vendor/three.module.min.js';

// The same machined lip, riding surface, tube and moving water as C.
// Everything on the mount uses the rider's local-to-world basis.
export function summitModel(root,approach,filmProfile,outletRim){
  const work=summitModelSteps(root,approach,filmProfile,outletRim);
  for(;;){const v=work.next();if(v.done)return v.value;}
}
export function* summitModelSteps(root,approach,filmProfile,outletRim){
  const bowl=approach.bowl;
  const mount=new T.Group(),sections={};
  const origin=new T.Vector3().copy(bowl.world({x:0,y:0,z:0}));
  const axis=(x,y,z)=>new T.Vector3().copy(bowl.world({x,y,z})).sub(origin);
  mount.matrix.makeBasis(axis(1,0,0),axis(0,1,0),axis(0,0,1)).setPosition(origin);
  mount.matrixAutoUpdate=false;
  mount.name='Summit bowl';
  root.add(mount);
  const mix=T.MathUtils.lerp,smooth=T.MathUtils.smoothstep;
  const navy=new T.Color(0x174078),sun=new T.Color(0xff7919);
  const blue=new T.Color(0x29536a),gold=new T.Color(0xffbc39);
  // From the exact lip, round out the bore under the dish. Rotate the
  // whole cross-section back to upright during the bend, so both spring
  // lines are at flume height when the cover rolls away.
  const stationCache=new WeakMap();
  sections.section=(q,t,roof,c,length)=>{
    const side=-Math.cos(Math.PI*t),arc=Math.sin(Math.PI*t);
    let station=stationCache.get(q);
    if(!station){
      const round=smooth(q.d,0,6),out=smooth(q.d,8,18);
      const wide=smooth(q.d,length-8,length);
      const reach=mix(c.opening,1.58,wide),h=mix(c.mouth.side,1.23,round);
      const top=mix(c.mouth.h,2.46,round)+.16*wide;
      let centre,cos,sin;
      if(out>0){
        const point=d=>bowl.world(c.path(Math.min(1,(c.throat+d)/c.route.length)));
        const a=point(q.d-.12),b=point(q.d+.12);centre=bowl.world(q);
        const face=Math.atan2(b.x-a.x,b.z-a.z);
        cos=Math.cos(face);sin=Math.sin(face);
      }
      const color=gold.clone().lerp(blue,smooth(q.d,0,1.9));
      const blend=smooth(q.d,6,15);
      station={round,out,reach,h,top,centre,cos,sin,
        floor:color.clone().lerp(navy,blend),roof:color.clone().lerp(sun,blend)};
      stationCache.set(q,station);
    }
    const {round,out,reach,h,top,centre,cos,sin}=station;
    const rise=roof?h+(top-h)*arc:h*mix(side*side,1-arc,round);
    const p={x:q.x+reach*side*q.nx,y:q.y-.10+rise,z:q.z+reach*side*q.nz};
    if(out>0){
      const upright=bowl.local({x:centre.x+reach*side*cos,
        y:centre.y-.10+rise,z:centre.z-reach*side*sin});
      for(const key of ['x','y','z'])p[key]=mix(p[key],upright[key],out);
    }
    p.color=(roof?station.roof:station.floor).clone();
    return p;
  };
  yield* bowlLabViewSteps(mount,bowl.rig,sections);
  yield;
  const water=sections.water;
  const wetPosition=water.geometry.attributes.position;
  // One distance clock across approach, both lofts, the bowl and return.
  // Replace only the installed film material. The standalone lab is unchanged.
  const map=filmMap('summit');
  const filmFinish=flowingSurface(map);
  const length=bowl.course.route.length;
  const phase=approach.length+length;
  water.material.map.dispose();
  water.material.dispose();
  // The feed and spiral have soft shores. Keep both connecting rings
  // fully wet so the profile matches the adjacent flume exactly.
  water.material=flowingSurface(map,true);
  const coverage=water.geometry.attributes.color;
  water.receiveShadow=true;
  water.name='Summit bowl flow';
  const wetUV=water.geometry.attributes.uv;
  const rows=wetPosition.count/17-1;
  // Keep a broad film through the bore, easing inward around the
  // collector. Evaluate the curved invert at the new width itself.
  const c=bowl.course;
  for(let i=0;i<=rows;i++){
    if(i%16===0)yield;
    const distance=i*length/rows,q=c.path(i/rows);
    const half=1.42-.31*smooth(distance,0,16)-.18*smooth(distance,c.throat-12,c.throat);
    for(let j=0;j<=16;j++){
      const index=i*17+j,u=j/8-1;
      wetUV.setXY(index,j/16,(approach.length+distance)/9);
      const depth=.086*(1-u**4);
      const feather=smooth(distance,0,6)*smooth(length-distance,0,6);
      let strength=1-feather*smooth(Math.abs(u),.62,1);
      if(distance<c.throat){
        const x=q.x+Math.cos(q.face)*half*u,z=q.z-Math.sin(q.face)*half*u;
        wetPosition.setXYZ(index,x,c.height({x,z})-.10+depth,z);
        const radius=Math.hypot(x,z);
        // Hand the tangent stream over to the circumferential flow,
        // then pick it up again where it curls down into the collector.
        strength*=smooth(radius,9.05,9.92)+1-smooth(radius,c.radius,c.radius+1.02);
      }else{
        // The outlet sampler already follows the rolled tube floor.
        wetPosition.setY(index,wetPosition.getY(index)-.033+depth);
      }
      coverage.setW(index,strength);
    }
  }
  yield;const active=[],triangles=water.geometry.index.array;
  for(let k=0;k<triangles.length;k+=3){
    const a=triangles[k],b=triangles[k+1],d=triangles[k+2];
    if(coverage.getW(a)||coverage.getW(b)||coverage.getW(d))active.push(a,b,d);
  }
  water.geometry.setIndex(active);

  // Conform to the tilted dish in its own coordinates. Stop at the
  // collector's foot so the raised shell never gets a sheet across it.
  const orbit=new T.BufferGeometry(),pos=[],uv=[],colors=[],faces=[];
  const sectors=180,bands=28;
  for(let i=0;i<=sectors;i++){
    if(i%8===0)yield;
    const turn=i/sectors,angle=turn*2*Math.PI;
    for(let j=0;j<=bands;j++){
      const r=mix(c.radius,10.60,j/bands);
      const at=c.polar(angle,r,0),[u,v]=c.coordinates(at.x,at.z);
      const inlet=smooth(-u,0,3)*smooth(v,5.8,6.9)*(1-smooth(v,9.45,10));
      const shore=9.67+.12*Math.sin(5*angle)+.1*Math.sin(9*angle);
      // The low (hub-facing) side carries a slightly wider wash. Keep
      // the outboard jet seats clear of the fully steered second lap.
      const low=1-smooth(Math.abs(angle-Math.PI),1.08,1.57);
      const outer=mix(mix(shore,9.92,inlet),10.44,low);
      const wet=smooth(r,c.radius,c.radius+.85)*(1-smooth(r,outer-.84,outer));
      pos.push(at.x,c.height(at)-.10+.066*wet,at.z);
      // Five repeats span 28 and 40 exact cycles in the two normal
      // samplers. Curve the wave fronts inward as the water slows.
      uv.push(.5+(r-c.tangentRadius)/2.84,
        (approach.length+22)/9+5*turn+.095*(c.tangentRadius-r));
      colors.push(1,1,1,wet);
      const k=pos.length/3-1;
      if(i&&j)faces.push(k-bands-2,k-1,k,k-bands-2,k,k-bands-1);
    }
  }
  yield;orbit.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  orbit.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  orbit.setAttribute('color',new T.Float32BufferAttribute(colors,4));
  orbit.userData.stride=bands+1;
  orbit.setIndex(faces);orbit.computeVertexNormals();
  const normals=orbit.attributes.normal;
  for(let j=0;j<=bands;j++){
    const k=sectors*(bands+1)+j;
    const n=new T.Vector3().fromBufferAttribute(normals,j).add(new T.Vector3().fromBufferAttribute(normals,k)).normalize();
    normals.setXYZ(j,n.x,n.y,n.z);normals.setXYZ(k,n.x,n.y,n.z);
  }
  const wash=new T.Mesh(orbit,water.material);
  wash.name='Summit circulating film';wash.receiveShadow=true;wash.renderOrder=1;
  water.parent.add(wash);
  const joinFilms=[];
  function sectionY(profile,x){
    for(let i=1;i<profile.length;i++){
      const [a,y]=profile[i-1],[b,z]=profile[i];
      if(x<=b)return mix(y,z,(x-a)/(b-a));
    }
    return profile.at(-1)[1];
  }
  const bed=[[-1.96,1.13],[-1.42,.25],[-1,-.09],[1,-.09],[1.42,.25],[1.96,1.13]];
  const hull=[[-1.96,1.13],[-1.7,.07],[-1.08,-.39],[1.08,-.39],[1.7,.07],[1.96,1.13]];
  // Include the corners of the park profiles in the transverse samples.
  // Interpolate on the straight mesh edges so both seams close exactly.
  function subdivide(ring,profiles){
    const result=ring.slice();
    for(const profile of profiles){
      const width=profile.at(-1)[0];
      for(const [x] of profile){
        const fraction=x/width;
        if(result.some(p=>Math.abs(p.fraction-fraction)<1e-6))continue;
        const j=result.findIndex(p=>p.fraction>fraction);
        const a=result[j-1],b=result[j];
        const t=(fraction-a.fraction)/(b.fraction-a.fraction);
        const point=new T.Vector3().copy(a.point).lerp(b.point,t);
        result.splice(j,0,{point,fraction});
      }
    }
    return result;
  }
  function* connector(leg,section,incoming){
    const cut=leg.bowlCut*leg.length/(leg.track.length-1);
    const end=incoming?leg.length:0;
    const finalRing=section.map(({point,fraction})=>({point:bowl.world(point),fraction}));
    const waterRing=Array.from({length:17},(_,j)=>{
      const i=(incoming?0:wetPosition.count-17)+j;
      return {point:bowl.world(new T.Vector3().fromBufferAttribute(wetPosition,i)),fraction:j/8-1};
    });
    const steps=32,coverStart=steps-12;
    const rails=[[],[]],springs=[[],[]];
    const skin=subdivide(finalRing,[bed,hull]);
    // The fixed bowl skin meets this loft on the same ordered ring. Take its
    // vertex normals, and its next station in, straight from that mesh.
    const fixed=(incoming?sections.lead:sections.invert).geometry.attributes;
    const ringAt=i=>incoming?i*sections.lead.geometry.userData.stride:fixed.position.count-49+i,next=incoming?1:-49;
    const turned=new T.Matrix3().setFromMatrix4(mount.matrix);
    const matched=sample=>subdivide(section.map(({fraction},i)=>({fraction,point:sample(ringAt(i))})),[bed,hull]);
    const ringNormal=matched(k=>new T.Vector3().fromBufferAttribute(fixed.normal,k).applyMatrix3(turned));
    const lip=matched(k=>new T.Vector3().copy(bowl.world(new T.Vector3().fromBufferAttribute(fixed.position,k+next))));
    // This loft runs against the ride at the outlet, so its winding turns over.
    const face=incoming?1:-1;
    let lining;
    function edgeAt(f){
      const j=Math.max(1,skin.findIndex(p=>p.fraction>=f));
      const a=skin[j-1],b=skin[j];
      return new T.Vector3().copy(a.point).lerp(b.point,(f-a.fraction)/(b.fraction-a.fraction));
    }
    // Seat each end of the installed film on the actual polygonal bed.
    // Ease the correction into the existing orbit over the first few rings.
    for(let j=0;j<17;j++){
      const u=j/8-1;
      const f=u*(incoming?1.42/(c.rim-c.tangentRadius):1.04/1.58);
      const point=edgeAt(f);
      const local=bowl.local(point);
      local.y+=.086*(1-u**4);
      const baseIndex=(incoming?0:rows*17)+j;
      const correction=new T.Vector3().copy(local).sub(new T.Vector3().fromBufferAttribute(wetPosition,baseIndex));
      for(let k=0;k<8;k++){
        const index=baseIndex+(incoming?1:-1)*17*k;
        const p=new T.Vector3().fromBufferAttribute(wetPosition,index).addScaledVector(correction,1-smooth(k,0,8));
        wetPosition.setXYZ(index,p.x,p.y,p.z);
      }
      waterRing[j].point=bowl.world(local);
    }
    // The film narrows more than the channel does. Sample the current
    // cross-section underneath it instead of cutting through its sides.
    function waterPoint(q,w,point,offset){
      const open=offset/1.96;
      const a=finalRing[0].point,b=finalRing.at(-1).point;
      const axis=new T.Vector3().subVectors(b,a);
      const closed=2*new T.Vector3().subVectors(point,a).dot(axis)/axis.lengthSq()-1;
      const f=mix(open,closed,w);
      const at=bowl.station(leg.leg,q,edgeAt(f),f*1.96,w);
      const gap=sectionY(filmProfile,offset)-sectionY(bed,offset);
      at.y+=(sectionY(bed,f*1.96)+gap)*(1-w);
      return new T.Vector3().copy(at).addScaledVector(new T.Vector3().subVectors(point,edgeAt(closed)),w);
    }
    // Both profiles close onto one ring, but on the pitched high walls a
    // vertical offset leans the hull through the lining. Keep it outside,
    // easing onto the shared spring lines and the shared ring only.
    function clearHull(pos,stride){
      const {position,normal}=lining.attributes;
      const out=new T.Vector3(),gap=new T.Vector3(),on=new T.Vector3();
      for(let i=1;i<steps;i++)for(let j=1;j<stride-1;j++){
        const k=i*stride+j;
        out.fromBufferAttribute(normal,k).multiplyScalar(-face);
        on.fromBufferAttribute(position,k);
        gap.fromArray(pos,3*k).sub(on);
        const clear=.03*Math.min(1,i/3,(steps-i)/4,(1-Math.abs(skin[j].fraction))/.12);
        const short=clear-gap.dot(out);
        if(short>0)on.fromArray(pos,3*k).addScaledVector(out,short).toArray(pos,3*k);
      }
    }
    // Shade both sides of the ring alike, then tuck a short flange behind the
    // fixed skin so the unequal samples along its chords cannot open.
    function seat(geometry,stride){
      const {position,normal,color}=geometry.attributes,ring=steps*stride;
      const n=new T.Vector3(),p=new T.Vector3(),mid=stride>>1;
      const sign=Math.sign(n.fromBufferAttribute(normal,ring+mid).dot(ringNormal[mid].point));
      const grow=a=>{
        const b=new Float32Array(a.array.length+3*stride);
        b.set(a.array);
        return new T.BufferAttribute(b,3);
      };
      const at=grow(position),facing=grow(normal),tint=grow(color),index=[...geometry.index.array];
      for(let j=0;j<stride;j++){
        const k=ring+j,l=k+stride;
        n.copy(ringNormal[j].point).normalize().multiplyScalar(sign);
        p.copy(lip[j].point).addScaledVector(n,-.005*face);
        facing.setXYZ(k,n.x,n.y,n.z);facing.setXYZ(l,n.x,n.y,n.z);
        at.setXYZ(l,p.x,p.y,p.z);
        tint.setXYZ(l,tint.getX(k),tint.getY(k),tint.getZ(k));
        if(j)index.push(k-1,l-1,l,k-1,l,k);
      }
      geometry.setAttribute('position',at);
      geometry.setAttribute('normal',facing);
      geometry.setAttribute('color',tint);
      geometry.setIndex(index);
      geometry.userData.stride=stride;
      lining=geometry;
    }
    function* sheet(profile,color,last,film){
      const start=new T.Color(color);
      const finish=new T.Color(incoming&&profile!==hull?0xd74631:0x174078);
      const pos=[],colors=[],index=[],uv=[],stride=last.length;
      for(let i=0;i<=steps;i++){
        if(i%8===0)yield;
        const t=i/steps,w=t*t*(3-2*t);
        const q=leg.path(mix(cut,end,t)/leg.length);
        const tint=start.clone().lerp(finish,w);
        for(let j=0;j<stride;j++){
          const {point,fraction}=last[j],offset=fraction*profile.at(-1)[0];
          const p=film?waterPoint(q,w,point,offset):bowl.station(leg.leg,q,point,offset,w);
          pos.push(p.x,film?p.y:p.y+(1-w)*sectionY(profile,offset),p.z);
          if(profile===bed&&(j===0||j===stride-1)){
            const sign=j===0?-1:1;
            const edge=new T.Vector3(p.x,p.y+(1-w)*1.13,p.z);
            if(incoming&&i>=coverStart)springs[sign<0?0:1].push(edge.clone());
            edge.x-=sign*(1-w)*.04*Math.cos(q.face);
            edge.z+=sign*(1-w)*.04*Math.sin(q.face);
            rails[sign<0?0:1].push([edge,w]);
          }
          if(film){
            uv.push((fraction+1)*.5,((incoming?0:phase)+mix(cut,end,t))/9);
          }else colors.push(tint.r,tint.g,tint.b);
          const k=pos.length/3-1;
          if(i&&j)index.push(k-stride-1,k-1,k,k-stride-1,k,k-stride);
        }
      }
      if(profile===hull)clearHull(pos,stride);
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      if(!film)geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      geometry.setIndex(index);
      geometry.computeVertexNormals();
      if(profile===bed)seat(geometry,stride);
      // The hull is an outside skin. Its inner face never shows.
      const m=new T.Mesh(geometry,film?filmFinish:new T.MeshPhongMaterial({vertexColors:true,
        side:profile!==hull?T.DoubleSide:incoming?T.BackSide:T.FrontSide,shadowSide:T.DoubleSide,shininess:68}));
      root.add(m);
      if(film){
        geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        m.name=incoming?'Inlet flow':'Outlet flow';
        m.renderOrder=1;m.receiveShadow=true;
        joinFilms.push(m);
      }
    }
    yield* sheet(bed,leg.shellColor,skin,false);
    yield* sheet(hull,0x174078,skin,false);
    yield* sheet(filmProfile,0x19d9df,subdivide(waterRing,[filmProfile]),true);

    yield;
    // One continuous rolled edge: the two rail ends are also the
    // two spring points of the arch. No terminal caps on the walls.
    const toWorld=p=>new T.Vector3().copy(bowl.world(p));
    let arch=(incoming?sections.archIn:sections.archOut).map(toWorld);
    if(incoming){
      // Carry the existing round arch back over the last five units of
      // the loft and the open lead on the mount. The two spring lines
      // follow the actual edges of the bed, including the pitch change.
      const cols=arch.length,positions=[],indices=[],portal=[];
      const sides=springs.map((line,side)=>line.concat(sections.sidesIn[side].slice(1).map(toWorld)));
      const offsets=arch.map((p,j)=>{
        const angle=Math.PI*j/(cols-1),f=(1-Math.cos(angle))/2;
        const rise=p.clone().sub(arch[0].clone().lerp(arch.at(-1),f));
        return {f,rise,h:.5*Math.sin(angle)};
      });
      for(let i=0;i<sides[0].length;i++){
        const a=sides[0][i],b=sides[1][i];
        const blend=smooth(i,0,sides[0].length-1);
        for(let j=0;j<cols;j++){
          const {f,rise,h}=offsets[j];
          const crown=new T.Vector3(0,h*a.distanceTo(b),0).lerp(rise,blend);
          const q=a.clone().lerp(b,f).add(crown);
          if(!i)portal.push(q);
          positions.push(q.x,q.y,q.z);
          const k=i*cols+j;
          if(i&&j)indices.push(k-cols-1,k-1,k,k-cols-1,k,k-cols);
        }
      }
      const roof=new T.BufferGeometry();
      roof.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      roof.setIndex(indices);
      roof.computeVertexNormals();
      root.add(new T.Mesh(roof,new T.MeshPhongMaterial({color:0xd74631,side:T.DoubleSide,shininess:46})));
      arch=portal;
      for(const rail of rails){
        rail.length=coverStart+1;
        for(let i=0;i<=coverStart;i++)rail[i][1]=smooth(i,0,coverStart);
      }
    }
    // The crown rolls back into the tube. Hand the net the actual portal
    // and both spring lines in travel order before rounding the trim.
    if(!incoming&&outletRim){
      outletRim.arch=arch;
      outletRim.sides=rails.map(line=>line.map(([p])=>p).reverse());
    }
    const roll=[...rails[0],...arch.slice(1,-1).map(p=>[p,1]),...rails[1].slice().reverse()];
    // A short fillet around each corner avoids folding the
    // radius of the sweep against the upright arch tangent.
    const line=[];
    for(let i=0;i<roll.length;i++){
      const [p,w]=roll[i];
      if(i===rails[0].length-1||i===roll.length-rails[1].length){
        const a=p.clone().lerp(roll[i-1][0],.9),b=p.clone().lerp(roll[i+1][0],.9);
        const fillet=new T.QuadraticBezierCurve3(a,p,b);
        for(let n=0;n<=5;n++)line.push([fillet.getPoint(n/5),1]);
      }else line.push([p,w]);
    }
    function cap(points,stripe){
      const pos=[],col=[],idx=[],sides=10;
      const path=new T.CatmullRomCurve3(points.map(([p])=>p));
      const up=new T.Vector3(0,1,0),normal=new T.Vector3(),across=new T.Vector3();
      for(let i=0;i<points.length;i++){
        const [p,w]=points[i],tangent=path.getTangent(i/(points.length-1));
        if(i===0)normal.copy(up);
        across.crossVectors(tangent,normal).normalize();
        normal.crossVectors(across,tangent).normalize();
        const r=stripe ? .089*(1-w) : mix(.235,.115,w);
        const tint=stripe?new T.Color(0xfff7df):sun.clone().lerp(gold,w);
        for(let j=0;j<sides;j++){
          const a=j*2*Math.PI/sides;
          const pt=p.clone().addScaledVector(up,stripe ? .225*(1-w) : 0)
            .addScaledVector(normal,r*Math.sin(a)).addScaledVector(across,r*Math.cos(a));
          pos.push(pt.x,pt.y,pt.z);
          col.push(tint.r,tint.g,tint.b);
          if(i){
            const k=i*sides+j,l=i*sides+(j+1)%sides;
            idx.push(k-sides,k,l,k-sides,l,l-sides);
          }
        }
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
      geo.setIndex(idx);geo.computeVertexNormals();
      root.add(new T.Mesh(geo,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide})));
    }
    cap(line,false);
    for(const rail of rails)cap(rail,true);
  }
  yield* connector(approach,sections.inlet,true);
  yield* connector(approach.next,sections.exit,false);
  yield;water.geometry.computeVertexNormals();
  return (t,flow)=>{
    wash.visible=water.visible=flow>0;
    water.material.opacity=flow;
    filmFinish.opacity=flow;
    map.userData.flowTime.value=t;
    for(const film of joinFilms)film.visible=flow>0;
  };
}

// Seat the authored sleeve on the same spring lines as the procedural
// cover. Retain the boundary walk for art with different sampling.
export async function laceInlet(sleeve,lead,bed,yieldSlice){
  const geo=sleeve.geometry,{position,normal,color}=geo.attributes;
  let index=[...geo.index.array];
  for(const m of [sleeve,lead,bed])m.updateWorldMatrix(true,false);
  // Capture the exact two original transforms just before collecting
  // each side (no yield within that synchronous point collection).
  const inv=new T.Matrix4();
  const local=(mesh,k)=>new T.Vector3().fromBufferAttribute(mesh.geometry.attributes.position,k).applyMatrix4(mesh.matrixWorld).applyMatrix4(inv);
  // Weld split normals, then keep only the free edges of the main shell.
  const keys=new Map(),weld=[],parent=[];
  for(let i=0;i<position.count;i++){
    if(i%512===0&&yieldSlice.needed())await yieldSlice();
    const key=Math.round(position.getX(i)*2000)+","+Math.round(position.getY(i)*2000)+","+Math.round(position.getZ(i)*2000);
    if(!keys.has(key))keys.set(key,i);
    weld[i]=keys.get(key);parent[i]=i;
  }
  const find=i=>{while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i};
  for(let k=0;k<index.length;k+=3){if(k%1536===0&&yieldSlice.needed())await yieldSlice();for(const j of [1,2])parent[find(weld[index[k+j]])]=find(weld[index[k]]);}
  const size=new Map(),edges=new Map();
  for(let k=0;k<index.length;k+=3){
    if(k%1536===0&&yieldSlice.needed())await yieldSlice();
    const island=find(weld[index[k]]);
    size.set(island,(size.get(island)||0)+1);
    for(let j=0;j<3;j++){
      const a=weld[index[k+j]],b=weld[index[k+(j+1)%3]],key=Math.min(a,b)+'_'+Math.max(a,b);
      edges.set(key,edges.has(key)?null:[a,b]);
    }
  }
  const main=[...size].sort((a,b)=>b[1]-a[1])[0][0],free=new Set();
  for(const e of edges.values())if(e&&find(e[0])===main)for(const i of e)free.add(i);
  const outside=[],shell=[];
  for(let k=0;k<index.length;k+=3){if(k%1536===0&&yieldSlice.needed())await yieldSlice();(find(weld[index[k]])===main?shell:outside).push(index[k],index[k+1],index[k+2]);}
  index=shell;
  const pos=[...position.array],nor=[...normal.array],tint=[];
  for(let i=0;i<position.count;i++)tint.push(color.getX(i),color.getY(i),color.getZ(i));
  const width=bed.geometry.userData.stride,line=new T.Line3(),near=new T.Vector3();
  for(const side of [0,1]){
    const wall=[],run=[0],edge=[],bounds=[];
    for(const m of [sleeve,lead,bed])m.updateWorldMatrix(true,false);
    inv.copy(sleeve.matrixWorld).invert();
    for(let i=0;i<33;i++)wall.push(local(bed,i*width+side*(width-1)));
    const stride=lead.geometry.userData.stride;
    for(let j=1;j<stride;j++)wall.push(local(lead,side*64*stride+j));
    // SummitFlume 311 begins with 70 rings of 49 vertices. Its first
    // ring sits twelve spans before the lead. Refit the actual shell,
    // leaving the exterior hardware and split shading normals intact.
    const spring=i=>49*i+48*side;
    if(position.count===5390&&stride===71&&wall.slice(20,90).every((p,i)=>
      near.fromBufferAttribute(position,spring(i)).distanceTo(p)<.05)){
      for(let i=0;i<70;i++){
        const k=spring(i),p=wall[20+i];
        const delta=p.clone().sub(near.fromBufferAttribute(position,k));
        for(let j=0;j<24;j++){
          const at=k+(side?-j:j);
          near.fromBufferAttribute(position,at).addScaledVector(delta,(1-Math.sin(j*Math.PI/48))**2).toArray(pos,3*at);
        }
      }
      continue;
    }
    for(let i=1;i<wall.length;i++){
      const a=wall[i-1],b=wall[i],pad=.060001;
      run.push(run[i-1]+b.distanceTo(a));
      bounds[i]=[Math.min(a.x,b.x)-pad,Math.max(a.x,b.x)+pad,Math.min(a.y,b.y)-pad,Math.max(a.y,b.y)+pad,Math.min(a.z,b.z)-pad,Math.max(a.z,b.z)+pad];
    }
    for(const i of free){
      if(yieldSlice.needed())await yieldSlice();
      const p=new T.Vector3().fromBufferAttribute(position,i);
      let best=.06,s;
      for(let k=1;k<wall.length;k++){
        // Outside the expanded segment box, a gap under .06 is impossible.
        // Keep the original Line3, distance, order and strict comparison.
        const b=bounds[k];if(p.x<b[0]||p.x>b[1]||p.y<b[2]||p.y>b[3]||p.z<b[4]||p.z>b[5])continue;
        line.set(wall[k-1],wall[k]);
        const t=line.closestPointToPointParameter(p,true),gap=line.at(t,near).distanceTo(p);
        if(gap<best){best=gap;s=T.MathUtils.lerp(run[k-1],run[k],t)}
      }
      if(s!==undefined)edge.push({i,s});
    }
    edge.sort((a,b)=>a.s-b.s);
    if(edge.length<20)return null;
    const foot=[];
    for(const [k,p] of wall.entries()){
      const s=run[k];
      if(s<edge[0].s-.05||s>edge.at(-1).s+.05)continue;
      // Carry the sleeve's finish and shading down onto the riding skin.
      const {i}=edge.reduce((a,b)=>Math.abs(b.s-s)<Math.abs(a.s-s)?b:a);
      foot.push({i:pos.length/3,s});
      pos.push(p.x,p.y,p.z);
      nor.push(normal.getX(i),normal.getY(i),normal.getZ(i));
      tint.push(color.getX(i),color.getY(i),color.getZ(i));
    }
    function face(a,b,c){
      const [p,q,r]=[a,b,c].map(i=>new T.Vector3().fromArray(pos,3*i));
      const n=q.sub(p).cross(r.sub(p));
      if(n.lengthSq()<1e-14)return;
      index.push(a,...(n.dot(near.fromArray(nor,3*a))<0?[c,b]:[b,c]));
    }
    for(let i=0,j=0;i<edge.length-1||j<foot.length-1;){
      if(j===foot.length-1||(i<edge.length-1&&edge[i+1].s<foot[j+1].s)){
        face(edge[i].i,edge[i+1].i,foot[j].i);i++;
      }else{face(edge[i].i,foot[j+1].i,foot[j].i);j++}
    }
  }
  if(yieldSlice.needed())await yieldSlice();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(tint,3));
  // The raised collars sit on the outside only. Drawn apart, their feet
  // cannot speckle through the lining they rest on.
  const collars=sleeve.clone(false),bands=geo.clone();
  // Both finished inlet pieces use exactly the same fitted vertex attributes;
  // only their indices and material differ. Neither piece mutates vertices.
  if(!Object.keys(geo.morphAttributes).length&&Object.values(geo.attributes).every(a=>!a.isInterleavedBufferAttribute&&a.usage!==T.DynamicDrawUsage))
    for(const [key,attribute] of Object.entries(geo.attributes))bands.setAttribute(key,attribute);
  bands.setIndex(outside);collars.geometry=bands;collars.name='Inlet collars';
  sleeve.parent.add(collars);
  geo.setIndex(index);
  geo.computeBoundingBox();geo.computeBoundingSphere();
  return collars;
}

// Called after the shell inventory is complete. Use the installed film's
// local frame, triangle diagonals and feathered outer edge for every port.
export function bowlJets(root){
  const film=root.getObjectByName('Summit circulating film');
  const {position,color}=film.geometry.attributes;
  const stride=film.geometry.userData.stride;
  const rows=position.count/stride-1;
  const {lerp,smoothstep}=T.MathUtils;
  const vertex=i=>new T.Vector3().fromBufferAttribute(position,i);
  const rowAt=a=>a*rows/(Math.PI*2);
  const radius=i=>Math.hypot(position.getX(i),position.getZ(i));
  function edge(row){
    let i=(row+1)*stride-1;
    while(i>row*stride&&color.getW(i)<.14)i--;
    return lerp(radius(i),radius(i+1),(.14-color.getW(i))/(color.getW(i+1)-color.getW(i)));
  }
  function sample(a,r,h){
    const v=rowAt(a),u=(stride-1)*(r-radius(0))/(radius(stride-1)-radius(0));
    const i=Math.floor(v),j=Math.floor(u),f=v-i,g=u-j,k=i*stride+j;
    const p=vertex(k).multiplyScalar(1-Math.max(f,g))
      .addScaledVector(vertex(k+stride+1),Math.min(f,g))
      .addScaledVector(vertex(k+(f>g?stride:1)),Math.abs(f-g));
    p.y+=h;
    return p;
  }
  const ports=[],paint=[],faces=[],wash=[],jet=[],uv=[],tri=[];
  // Load and impact on the circulating film itself.
  const froth=new Uint8Array(position.count*2);
  const yaw=26.5*Math.PI/180,inward=Math.sin(yaw),forward=Math.cos(yaw);
  // pi is the physically low point of the installed, pitched dish.
  const angles=[-54,-27,0,27,54].map(deg=>Math.PI+deg*Math.PI/180);
  for(const [id,a] of angles.entries()){
    const row=Math.floor(rowAt(a)),r=lerp(edge(row),edge(row+1),rowAt(a)-row);
    // Constant plan bearing into the dish. For each metre of travel the
    // radius falls by sin(yaw) and the angular rate is cos(yaw)/radius.
    const start=a+.06/r,lipRadius=r-.17,clearance=.19;
    const length=3.16+.12*Math.sin(4*id),steps=15;
    const angleAt=d=>start-forward/inward*Math.log1p(-inward*d/lipRadius);
    function along(t,x,h){
      const d=length*t,rad=lipRadius-inward*d;
      return sample(angleAt(d)+inward*x/rad,rad+forward*x,h);
    }
    const height=t=>lerp(clearance,.022,t);
    const mouth=along(0,0,clearance);
    const drive=along(1/steps,0,height(1/steps)).sub(mouth);
    const exitLength=drive.length();
    drive.normalize();
    const bank=sample(start,lipRadius+.04,0).sub(sample(start,lipRadius-.04,0));
    const normal=drive.clone().cross(bank).normalize();
    const across=normal.clone().cross(drive);
    // Section perpendicular to the shot, from recessed bore to rolled lip.
    // Project the turned housing onto the bank beneath the lip.
    const radial=new T.Vector3(mouth.x,0,mouth.z).normalize();
    const tangent=new T.Vector3(-radial.z,0,radial.x);
    const rings=[[-.06,0,0,0x091932],[-.05,.075,.09,0x10243a],
      [-.009,.083,.10,0x243e54],[0,.093,.11,0xe4e8dc],
      [-.025,.102,.12,0x708997],[0,0,0,0x29485e],[0,0,0,0x152d47]];
    for(const [j,[depth,height,width,tint]] of rings.entries()){
      const c=new T.Color(tint);
      for(let i=0;i<20;i++){
        const theta=i*Math.PI/10,x=Math.cos(theta),z=Math.sin(theta);
        const k=ports.length/3,next=k+(i===19?-19:1);
        let p;
        if(j<5){
          p=mouth.clone().addScaledVector(drive,depth).addScaledVector(normal,-height*x)
            .addScaledVector(across,width*z);
        }else{
          const back=Math.max(0,-x);
          const foot=drive.clone().multiplyScalar(.16*x-.18*back**2).addScaledVector(across,.22*z+.04);
          p=sample(start+(foot.dot(tangent)-.05)/r,lipRadius+.09+foot.dot(radial),-.062+.012*x);
          if(j===5)p.lerp(new T.Vector3().fromArray(ports,3*(k-20)),.56);
        }
        ports.push(p.x,p.y,p.z);paint.push(c.r,c.g,c.b);
        if(j)faces.push(k-20,k,next,...(j>1?[k-20,next,next-20]:[]));
      }
    }
    // Bake the strike and trailing eddies in metres, not texture repeats.
    // Overlap successive tails without adding their opacities together.
    const lastRow=Math.ceil(rowAt(angleAt(7)));
    for(let i=row;i<=lastRow;i++){
      const turn=i*2*Math.PI/rows-start;
      const d=-lipRadius/inward*Math.expm1(-turn*inward/forward);
      // Follow the same diagonal to impact, then let the foam circulate.
      const tail=Math.min(1,Math.max(0,(d-length)/2.4));
      const drift=inward*(Math.min(d,length)+1.2*tail*(2-tail));
      const age=smoothstep(d,0,4.6);
      const reach=smoothstep(d,.04,1.6)*(1-smoothstep(d,3.6,7));
      const impact=smoothstep(d,.8,length)*(1-smoothstep(d,length,4.8));
      for(let k=i*stride;k<(i+1)*stride;k++){
        const side=Math.abs(lipRadius-drift-radius(k));
        const width=1-smoothstep(side,.19+.31*age,.62+1.13*age);
        const center=1-smoothstep(side,.18,.87);
        froth[2*k]=Math.max(froth[2*k],Math.round(255*reach*width));
        froth[2*k+1]=Math.max(froth[2*k+1],Math.round(255*impact*center));
      }
    }
    const seed=id*.381966;
    // uv stores cross-section and age. jet stores phase, layer, distance
    // and lift. Use a pair of shorter broken crests beside the main flow.
    function fan(rows,wake,flank=0){
      const cols=flank?2:6,layer=wake ? 1 : flank ? (flank<0?-1:-2) : 0;
      for(let j=0;j<=rows;j++){
        const t=j/rows;
        const station=wake ? .61+.86*t : flank ? .28+.72*t : t;
        const spread=wake ? .19+.29*t*(1.7-.7*t) : flank ? .072 : .056+.089*smoothstep(t,.065,.34)+.12*smoothstep(t,.24,.94);
        // Keep the fan's physical width as the steep bank flattens below the port.
        const scale=wake ? 1.5 : 1+.66*smoothstep(station,.1,.85);
        const shaft=!wake&&!flank;
        for(let i=0;i<=cols;i++){
          const x=i*2/cols-1,dome=1-x*x;
          const offset=(spread*x+flank*(.099+.114*t))*scale;
          const h=wake ? .032+dome*.037*(1-t) : height(station);
          // Both rings of the exit strip match the machined bore. Keep
          // motion in the edges and surface texture, off the thrust axis.
          const p=shaft&&j<=1 ? mouth.clone().addScaledVector(drive,j*exitLength)
            .addScaledVector(across,.09*x) : along(station,offset,h);
          if(shaft)p.addScaledVector(normal,-.042*x*x*(1-smoothstep(station,.07,.35)));
          const k=wash.length/3;
          wash.push(p.x,p.y,p.z);
          uv.push(x,t);
          const lift=wake ? .027*4*t*(1-t)*dome :
            .021*smoothstep(t,.1,.55)*(1-t)*(flank?2:x*x);
          jet.push(seed,layer,length*station,lift);
          if(j&&i)tri.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1);
        }
      }
    }
    fan(17,true);
    fan(steps,false);
    for(const side of [-1,1])fan(8,false,side);
    // Small torn-off lobes rebound from the strike and fall back onto
    // the bank. Bake each flight chord once, all in the same wash draw.
    for(let j=0;j<12;j++){
      const phase=(j*.618+seed)%1,side=j%2?1:-1;
      const from=along(.91+.15*phase,.15*side,.055);
      const to=along(1.18+.36*Math.sin(j*7+id)**2,side*(.16+.23*phase),.02);
      const flight=to.clone().sub(from),axis=flight.clone().normalize();
      const across=new T.Vector3(-axis.z,0,axis.x).normalize();
      const up=across.clone().cross(axis);
      const size=.014+.017*phase,k=wash.length/3;
      for(const dir of [axis.multiplyScalar(1.64),across,up])for(const sign of [-1,1]){
        const p=from.clone().addScaledVector(dir,sign*size);
        wash.push(p.x,p.y,p.z);
        uv.push(phase,2.35+.9*Math.sin(3*j+id)**2);
        jet.push(flight.x,flight.y,flight.z,2+.10+.17*phase);
      }
      for(const [b,c] of [[2,4],[4,3],[3,5],[5,2]])tri.push(k,k+b,k+c,k+1,k+c,k+b);
    }
  }
  film.geometry.setAttribute('jetWash',new T.BufferAttribute(froth,2,true));
  function attach(name,points,indices,tints,finish){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setAttribute(finish.transparent?'jet':'color',new T.Float32BufferAttribute(tints,finish.transparent?4:3));
    geo.setIndex(indices);
    if(finish.transparent)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    else geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,finish);
    mesh.name=name;film.parent.add(mesh);
    return mesh;
  }
  attach('Bowl pressure ports',ports,faces,paint,new T.MeshStandardMaterial({
    vertexColors:true,metalness:.32,roughness:.37,side:T.DoubleSide}));
  const field=film.material.normalMap,bubbles=filmMap('spray');
  const finish=new T.MeshBasicMaterial({map:field,transparent:true,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true});
  finish.customProgramCacheKey=()=>'summit-bowl-spurts';
  finish.onBeforeCompile=shader=>{
    shader.uniforms.uFlow=field.userData.flowTime;
    shader.uniforms.uBubbles={value:bubbles};
    const shared='uniform float uFlow; varying vec4 vSpurt;\n';
    shader.vertexShader=shared+'attribute vec4 jet;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float x=uv.x,t=uv.y;
      if(jet.w>2.){
        float age=fract(t*uFlow+x);
        transformed+=jet.xyz*age;
        transformed.y+=(jet.w-2.)*4.*age*(1.-age);
        vSpurt=vec4(0.,2.,age,0.);
      }else{
        float d=jet.z;
        float travel=uFlow-.092*d;
        float beat=jet.x*6.283+travel*(8.7+jet.x);
        float pulse=sin(beat+.82*sin(beat*.54));
        float chop=sin(beat*2.67+5.*x-1.6*d+jet.y*2.);
        transformed.y+=jet.w*(.92+.28*pulse+.15*chop);
        vSpurt=vec4(jet.xy,d,pulse);
      }
    `);
    shader.fragmentShader=shared+'uniform sampler2D uBubbles;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      float seed=vSpurt.x,d=vSpurt.z;
      if(vSpurt.y>1.5){
        diffuseColor.rgb=vec3(.78,.98,1.);
        diffuseColor.a*=.65*smoothstep(0.,.14,d)*(1.-smoothstep(.61,1.,d));
      }else{
        float x=vMapUv.x,t=vMapUv.y;
        bool wake=vSpurt.y>.5,flank=vSpurt.y<0.;
        float run=d-(wake?7.5:10.8)*uFlow;
        vec2 wave=texture2D(map,vec2(.29*x+seed,.135*run+seed)).rg-.5;
        vec2 fizz=texture2D(map,vec2(.72*x-seed,.24*run+seed)+.21*wave,.65).rg-.5;
        float bubbles=texture2D(uBubbles,vec2(.5+.4*x,.14*run+seed)+.07*wave,.7).a;
        float white=smoothstep(.6,.94,bubbles);
        float ripple=wave.y+.55*fizz.x;
        float turbulence=wake?1.:smoothstep(.02,.56,t);
        float side=abs(x+(.13+.5*turbulence)*wave.x+.29*turbulence*fizz.y);
        float edge=(1.-smoothstep(.5,1.,side))*(1.-smoothstep(.78,1.,abs(x)));
        float lace=smoothstep(-.15,.21,ripple+.17*vSpurt.w);
        float core=1.-smoothstep(.08,.57,side);
        float foam,coverage;
        if(wake){
          float impact=1.-smoothstep(.07,.49,abs(t-.26+.21*wave.x));
          float curl=1.-smoothstep(.025,.21,abs(side-.53-.28*ripple));
          float fade=smoothstep(.0,.19,t)*(1.-smoothstep(.35,1.,t));
          foam=.29*impact+.49*lace+.38*white+.31*curl;
          coverage=fade*(.17+.28*impact+.42*lace+.35*white+.29*curl);
        }else{
          float shaft=1.-smoothstep(.14,.84,t);
          foam=.52*core*(.68+.32*shaft)+.42*lace+.47*white*turbulence+.15*t;
          coverage=mix(.98,.43+.35*core+.47*lace+.46*white,turbulence)
                  *(1.-smoothstep(.81,1.,t));
          if(flank){
            foam+=.38;
            coverage*=smoothstep(.0,.28,t)*(.18+.61*white+.19*lace);
          }
        }
        vec3 aqua=mix(vec3(.002,.33,.88),vec3(.02,.86,1.),core);
        diffuseColor.rgb=mix(aqua,vec3(.95,1.,1.),smoothstep(.19,1.05,foam));
        diffuseColor.a*=edge*min(1.,coverage);
      }
    `);
  };
  const plume=attach('Bowl jet wash',wash,tri,jet,finish);
  // Allow for vertex displacement, including the longest spray chord.
  plume.geometry.computeBoundingSphere();
  plume.geometry.boundingSphere.radius+=2;
  plume.renderOrder=2;
  return flow=>{plume.visible=flow>0;plume.material.opacity=flow};
}
