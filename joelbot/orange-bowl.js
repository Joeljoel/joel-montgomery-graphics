import {filmMap,flowingSurface} from './slide-flow.js?v=0.325.0-dev';
import {bowlLabView} from './bowl-lab-view.js?v=0.235.0-dev';
import * as T from './vendor/three.module.min.js';

// The same machined lip, riding surface, tube and moving water as C.
// Everything on the mount uses the rider's local-to-world basis.
export function summitModel(root,approach,filmProfile){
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
  sections.section=(q,t,roof,c,length)=>{
    const side=-Math.cos(Math.PI*t),arc=Math.sin(Math.PI*t);
    const round=smooth(q.d,0,6),out=smooth(q.d,8,18);
    const wide=smooth(q.d,length-8,length);
    const reach=mix(c.opening,1.58,wide),h=mix(c.mouth.side,1.23,round);
    const top=mix(c.mouth.h,2.46,round)+.16*wide;
    const rise=roof?h+(top-h)*arc:h*mix(side*side,1-arc,round);
    const p={x:q.x+reach*side*q.nx,y:q.y-.10+rise,z:q.z+reach*side*q.nz};
    if(out>0){
      const point=d=>bowl.world(c.path(Math.min(1,(c.throat+d)/c.route.length)));
      const a=point(q.d-.12),b=point(q.d+.12),centre=bowl.world(q);
      const face=Math.atan2(b.x-a.x,b.z-a.z);
      const upright=bowl.local({x:centre.x+reach*side*Math.cos(face),
        y:centre.y-.10+rise,z:centre.z-reach*side*Math.sin(face)});
      for(const key of ['x','y','z'])p[key]=mix(p[key],upright[key],out);
    }
    p.color=gold.clone().lerp(blue,smooth(q.d,0,1.9))
      .lerp(roof?sun:navy,smooth(q.d,6,15));
    return p;
  };
  bowlLabView(mount,bowl.rig,sections);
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
  const active=[],triangles=water.geometry.index.array;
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
    const turn=i/sectors,angle=turn*2*Math.PI;
    for(let j=0;j<=bands;j++){
      const r=mix(c.radius,9.98,j/bands);
      const at=c.polar(angle,r,0),[u,v]=c.coordinates(at.x,at.z);
      const inlet=smooth(-u,0,3)*smooth(v,5.8,6.9)*(1-smooth(v,9.45,10));
      const shore=9.67+.12*Math.sin(5*angle)+.1*Math.sin(9*angle);
      const outer=mix(shore,9.92,inlet);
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
  orbit.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  orbit.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  orbit.setAttribute('color',new T.Float32BufferAttribute(colors,4));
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
  function connector(leg,section,incoming){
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
    function sheet(profile,color,last,film){
      const start=new T.Color(color);
      const finish=new T.Color(incoming?0xd74631:0x174078);
      const pos=[],colors=[],index=[],uv=[],stride=last.length;
      for(let i=0;i<=steps;i++){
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
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      if(!film)geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      geometry.setIndex(index);
      geometry.computeVertexNormals();
      const m=new T.Mesh(geometry,film?filmFinish:new T.MeshPhongMaterial({vertexColors:true,
        side:T.DoubleSide,shininess:68}));
      root.add(m);
      if(film){
        geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        m.name=incoming?'Inlet flow':'Outlet flow';
        m.renderOrder=1;m.receiveShadow=true;
        joinFilms.push(m);
      }
    }
    sheet(bed,leg.shellColor,skin,false);
    sheet(hull,0x174078,skin,false);
    sheet(filmProfile,0x19d9df,subdivide(waterRing,[filmProfile]),true);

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
  connector(approach,sections.inlet,true);
  connector(approach.next,sections.exit,false);
  water.geometry.computeVertexNormals();
  return (t,flow)=>{
    wash.visible=water.visible=flow>0;
    water.material.opacity=flow;
    filmFinish.opacity=flow;
    map.userData.flowTime.value=t;
    for(const film of joinFilms)film.visible=flow>0;
  };
}
