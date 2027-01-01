// Summit north climb art for ?summitlayout=wide only: three long sandstone terraces behind the Sun Wheel, open
// northbound stairs and the roofed arena. Everything sits on the collision in summit-climb-wide.js. Visual only.
import {registerSummitRidgeOcclusion} from './summit-ridge-occlusion.js?v=0.1731.0-dev';
import {registerRaceWall} from './works-occlusion.js?v=0.1731.0-dev';
import * as T from './vendor/three.module.min.js';
import {roomImpulse} from './summit-rooftop-view.js?v=0.1731.0-dev';
import {group,part,box,rod,bake,indexRigidModel} from './models.js?v=0.1731.0-dev';
import {ROCK,stoneSkin} from './splash-sandstone.js?v=0.1513.0-dev';
import {entryTread,entryGuards} from './summit-entry-stone.js?v=0.1731.0-dev';
import {finishApproach} from './park-approach-finishes.js?v=0.1731.0-dev';
import {parkPaving} from './sandstone-paving.js?v=0.655.0-dev';
import {skylineFoliage} from './wheel-skyline.js?v=0.1004.0-dev';
import {summitArenaDamage} from './summit-finale-arena-damage.js?v=0.1513.0-dev';

const steel=0x456f89,gold=0xffb52d,navy=0x163854,plate=0x64788f,teal=0x097888,stone=0xedc395,tread=0xead0a6;
const mix=(a,b,t)=>a+(b-a)*t,clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)};

// Split the original beam skin at shared cuts. Square navy ends, no overlays.
// Both colours enter the caller's existing local bake.
export function wrappedBeam(parent,width,height,depth,y,z,count){
  const pitch=width/count,base=[],paint=[];
  const quad=(out,a,b,c,d)=>out.push(...a,...b,...c,...a,...c,...d);
  const cut=(x,lean)=>[
    [x-lean,-height/2,depth/2],[x+lean,height/2,depth/2],
    [x+lean,height/2,-depth/2],[x-lean,-height/2,-depth/2]
  ];
  let left=cut(-width/2,0);
  quad(base,...left);
  for(let i=0;i<=2*count;i++){
    const right=i===2*count?cut(width/2,0):cut(((i+.5)/2-count/2)*pitch,height/3);
    for(let j=0;j<4;j++){
      const next=(j+1)%4;
      quad(i%2?paint:base,left[j],right[j],right[next],left[next]);
    }
    left=right;
  }
  quad(base,...left.reverse());
  for(const [points,tint] of [[base,navy],[paint,gold]]){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.computeVertexNormals();
    part(parent,geo,tint,0,y,z);
  }
}

// One loop of weathered beds round a rectangle. reach is how far the lower beds swell past the collision on each
// side; walls the player can touch stay nearly flush.
function cliffs(parent,list){
  const P=[],C=[],tones=[0xbd7951,0xcb8c5e,0xd59b68,0xdcac79,0xb9714f,0xc58258].map(c=>new T.Color(c)),tone=new T.Color();
  const chance=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)};
  list.forEach(({r:[x0,x1,z0,z1,top],base,reach:{n=1,s=1,e=1,w=1}={}},id)=>{
    // Keep the upper cliff strata on their original seeds after joining the two lower banks.
    if(id)id++;
    const loop=[],corners=[[x0,z1,-w,s],[x1,z1,e,s],[x1,z0,e,-n],[x0,z0,-w,-n]];
    corners.forEach(([x,z,cx,cz],k)=>{
      const [X,Z]=corners[(k+1)%4],face=[[0,s],[e,0],[0,-n],[-w,0]][k],count=Math.max(2,Math.round(Math.hypot(X-x,Z-z)/2.1));
      loop.push([x,z,cx,cz]);
      for(let i=1;i<count;i++)loop.push([mix(x,X,i/count),mix(z,Z,i/count),...face]);
    });
    // Beds of uneven height, shared round the loop so the strata run through every corner.
    const rows=[top];while(rows.at(-1)>base+.9)rows.push(Math.max(base,rows.at(-1)-(.55+1.5*chance(rows.length,id+3))));
    if(rows.at(-1)>base)rows.push(base);
    const at=(i,j)=>{
      const [x,z,nx,nz]=loop[i%loop.length],y=rows[j],m=i%loop.length;
      const out=j?(.12+.95*chance(j,id)*smooth((top-y)/5)+.42*chance(m,j+id*7))*smooth((y-base)/1.4+(base<0?1:0)):0;
      return [x+nx*out,y+(j&&j<rows.length-1?.22*(chance(m+9,j)-.5):0),z+nz*out];
    };
    for(let j=0;j<rows.length-1;j++)for(let i=0;i<loop.length;i++){
      const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),e2=at(i,j+1);
      tone.copy(tones[Math.floor(chance(j,id+1)*tones.length)]).multiplyScalar(.9+.17*chance(i,j+id));
      for(const p of [a,e2,b,b,e2,c]){P.push(...p);C.push(tone.r,tone.g,tone.b)}
    }
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('color',new T.Float32BufferAttribute(C,3));
  geo.computeVertexNormals();
  const m=part(parent,geo,new T.MeshLambertMaterial({vertexColors:true}));m.name='Summit climb · ridge sandstone';
  const skin=new Uint8Array(P.length/3).fill(ROCK.natural);
  stoneSkin(m,skin,'Summit climb · ridge sandstone',undefined,.24,true);
  return m;
}

// The north eave is only 2.9 m behind the Warden. Run the split across
// the ridge and both inner trusses, leaving the ends and south apron
// standing. Codes 0/1 are static metal and old gameplay punctures.
function splitCanopy(parent,boss,material){
  const reach=[.77,.83,.69,.82,.72,.87,.78,.68,.84,.75,.87,.70,.81,.75,.68,.81,.74,.86,.73,.83];
  const n=reach.length,tau=Math.PI*2,X=boss.x,Z=boss.z+1.55,rx=13.65,rz=15.8;
  const loose=2+n,centre=loose+n;
  const parts=Array.from({length:centre+n/2},()=>({P:[],N:[],C:[],I:[]}));
  const geometry=new T.BufferGeometry(),sheet=new T.Mesh(geometry,material);
  sheet.name='Summit torn sheets and ribs';sheet.frustumCulled=false;parent.add(sheet);
  function section(x,z){
    const u=(x-X)/rx,v=(z-Z)/rz,r=Math.hypot(u,v);
    if(r>=1)return 0;
    const a=Math.atan2(v,u),id=Math.floor(n*(1+a/tau+.009*Math.sin(5*a+r*4)))%n;
    const edge=r+.023*Math.sin(a*17)+.018*Math.cos(a*31);
    if(edge<.49+.053*Math.sin(6*a))return centre+(id>>1);
    return (edge<reach[id]?loose:2)+id;
  }
  // The same section classifier cuts the actual gold trim and pale ties.
  // Split along the long axis of each original box, including its caps.
  function frame(beams,fixed){
    const point=new T.Vector3();
    for(const beam of beams){
      const {geometry:g,matrix,scale,material:{color}}=beam;
      const length=Math.max(scale.x,scale.y,scale.z),count=Math.ceil(length/.82);
      const axis=length===scale.x?'x':length===scale.y?'y':'z';
      const cell=i=>{
        point.set(0,0,0);point[axis]=(i+.5)/count-.5;point.applyMatrix4(matrix);
        return section(point.x,point.z);
      };
      for(let i=0;i<count;){
        const id=cell(i),first=i++;
        if(!id||id>=loose)while(i<count&&cell(i)===id)i++;
        const d=(first+i)*.5/count-.5;
        const {P,N,C,I}=id?parts[id]:fixed,start=P.length/3;
        for(let j=0;j<g.attributes.position.count;j++){
          point.fromBufferAttribute(g.attributes.position,j);
          point[axis]=point[axis]*(i-first)/count+d;point.applyMatrix4(matrix);
          P.push(point.x,point.y,point.z);C.push(color.r,color.g,color.b);
          point.fromBufferAttribute(g.attributes.normal,j).transformDirection(matrix);
          N.push(point.x,point.y,point.z);
        }
        for(const k of g.index.array)I.push(start+k);
      }
    }
  }
  let rest,pos,normals,fixedCount,finished=false;
  const pieces=[],p=new T.Vector3(),edge=new T.Vector3(),normal=new T.Vector3(),spin=new T.Quaternion();
  function build(){
    const length=parts.reduce((n,g)=>n+g.P.length,0);
    const vertices=new Float32Array(length),colours=new Float32Array(length),directions=new Float32Array(length);
    // Each sealed face has four private vertices and six indices.
    const index=length>65535*3?new Uint32Array(length/2):new Uint16Array(length/2);
    let start=0;
    for(let j=2;j<parts.length;j++){
      if(j===loose)fixedCount=start*1.5;
      const {P,C,I,N}=parts[j];
      if(!P.length)continue;
      const i=(j-2)%n,inner=j>=centre;
      const pivot=new T.Vector3();
      for(let k=0;k<P.length;k+=3)pivot.add(p.fromArray(P,k));
      pivot.multiplyScalar(3/P.length);
      const dx=pivot.x-X,dz=pivot.z-Z,a=Math.atan2(dz,dx);
      const axis=new T.Vector3(Math.sin(a),.33*Math.cos(3*a),-Math.cos(a)).normalize();
      // The first opening follows the water. The side sheets snap out
      // in succession. The south-facing ridge holds until the dive.
      const cue=inner||i===8||i===9?'roofPunch':i===3||i===4||i===5||i===6?'climax':
        i===2||i===7?'chain3':'chain2';
      for(let k=0;k<I.length;k++)index[start*1.5+k]=I[k]+start;
      vertices.set(P,start*3);colours.set(C,start*3);directions.set(N,start*3);
      const end=start+P.length/3;
      pieces.push({start,end,pivot,a,axis,i,cue,free:j>=loose,inner});
      start=end;
    }
    parts.length=0;
    pos=new T.BufferAttribute(vertices,3).setUsage(T.DynamicDrawUsage);rest=vertices.slice();
    normals=new T.BufferAttribute(directions,3).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('position',pos);geometry.setAttribute('color',new T.BufferAttribute(colours,3));
    geometry.setAttribute('normal',normals);geometry.setIndex(new T.BufferAttribute(index,1));
  }
  function pose(c){
    if(finished)return;
    // An interrupted film settles directly. Nothing replays on Recover.
    const settle=c.done&&(!c.exploded||!c.burstAt||c.tail>=2);
    if(!settle&&c.burstClock<=c.burstAt.roofPunch)return;
    let changed=false,active=false;
    for(const part of pieces){
      if(part.done)continue;
      const {start,end,pivot,a,axis,i,cue,free,inner}=part;
      const age=settle?2:c.burstClock-c.burstAt[cue]-.017*(i%4);
      if(age<=0){active=true;continue}
      const duration=free?1.68:.68,t=Math.min(age,duration);
      part.done=t===duration;active||=!part.done;changed=true;
      const travel=(inner?8.6+i%5:4.6+1.23*(i%5))*t;
      const lift=(inner?16+2.4*(i%4):13+2.6*(i%4))*t-8.4*t*t;
      const fade=1-smooth((t-1.22)/.46);
      const fold=smooth(t/.36)+.071*Math.sin(23*(t-.36))*(1-smooth((t-.36)/.32))*smooth((t-.36)/.05);
      spin.setFromAxisAngle(axis,t*(2.3+i%4));
      for(let k=start;k<end;k++){
        p.fromArray(rest,k*3);
        if(free){
          p.sub(pivot).multiplyScalar(fade).applyQuaternion(spin).add(pivot);
          p.x+=travel*Math.cos(a);p.z+=travel*Math.sin(a);p.y+=lift;
        }else{
          // Roll back along a circular arc. The outer edge stays welded.
          // Narrow creases run up each tongue with the corrugations.
          const x=p.x-X,z=p.z-Z,r=Math.hypot(x/rx,z/rz);
          const u=clamp((.972-r)/(.99-reach[i])),s=Math.max(0,.972-r)/r;
          const wrinkle=Math.sin(4.1*x+1.4*z+i)+.4*Math.sin(8*z-x);
          const bend=fold*u*(2.25+.28*(i%4)+.21*wrinkle);
          if(bend>.0001){
            const out=s*(1-Math.sin(bend)/bend);
            p.y+=Math.hypot(x,z)*s*(1-Math.cos(bend))/bend+.105*wrinkle*fold*u;
            p.x+=x*out;p.z+=z*out;
          }
        }
        pos.setXYZ(k,p.x,p.y,p.z);
      }
      // Only faces that moved need relighting. Box caps have a different
      // winding to the skin, so read the first triangle of each quad.
      const index=geometry.index.array;
      for(let k=start;k<end;k+=4){
        const j=k*1.5;
        p.fromBufferAttribute(pos,index[j]);
        edge.fromBufferAttribute(pos,index[j+1]).sub(p);
        normal.fromBufferAttribute(pos,index[j+2]).sub(p).cross(edge).normalize().negate();
        for(let l=k;l<k+4;l++)normals.setXYZ(l,normal.x,normal.y,normal.z);
      }
    }
    if(!changed)return;
    finished=!active;
    if(finished)geometry.setDrawRange(0,fixedCount);
    pos.needsUpdate=normals.needsUpdate=true;
    if(finished){geometry.computeBoundingSphere();sheet.frustumCulled=true;rest=null}
  }
  return {parts,section,frame,build,pose,loose,dispose(){sheet.removeFromParent();geometry.dispose()}};
}

// Palm River's station roof at arena size: teal corrugated gable, gold trims and pale steel trusses.
// Like that roof it casts no shadow, so the floor and the Warden stay as readable as open air.
function arenaRoof(root,lay,beam,post,w){
  const damage=w?.roofDamage;
  const {x0,x1,z0,z1,eave:e,ridge:r,columns}=lay.roof,floor=lay.H[4],cx=(x0+x1)/2,mid=(z0+z1)/2,rise=r-e,half=(z1-z0)/2;
  const pale=0x83b9d9,g=group(root),run=Math.hypot(rise,half),tilt=Math.atan2(rise,half);
  g.name='Summit arena roof';
  // Intact panels retain the exact original boxes/material and bake.
  // The hidden replacement is the same surfaces subdivided into indexed
  // tiles, prepared once. Punches filter its real triangles, not opacity.
  const intactGroup=group(g),pieces=[];
  const slope=(c,x,w,t,up)=>{for(const k of [-1,1]){
    const y=(e+r)/2+up,z=mid+k*half/2,angle=k*tilt;
    box(intactGroup,c,x,y,z,w,t,run+.1).rotation.x=angle;
    if(damage)pieces.push({c,x,y,z,w,t,angle});
  }};
  slope(0x117d89,cx,x1-x0,.18,.1);
  const n=Math.round((x1-x0)/.75);for(let i=0;i<=n;i++)slope(0x2897a0,x0+(x1-x0)*i/n,.1,.1,.22);
  const intact=bake(intactGroup);intact.name='Summit intact corrugated roof';intact.castShadow=false;
  box(g,gold,cx,r+.24,mid,x1-x0+.1,.2,.5);
  for(const z of [z0,z1])box(g,gold,cx,e,z,x1-x0+.2,.3,.24);
  for(const x of [x0,x1])for(const k of [-1,1])box(g,gold,x,(e+r)/2+.1,mid+k*half/2,.24,.32,run+.1).rotation.x=k*tilt;
  const strut=(a,b,c,w)=>g.add(beam(a,b,c,w));
  for(const x of [-41.1,-32.6,-22.6,-13.5]){
    strut([x,e,z0+.3],[x,e,z1-.3],pale,.22);
    for(const k of [-1,1]){
      strut([x,e+.05,mid+k*(half-.3)],[x,r-.1,mid],gold,.2);
      for(let i=0;i<3;i++)strut([x,e,mid+k*half*i*.28],[x,r-.15-rise*(i+1)*.28,mid+k*half*(i+1)*.28],pale,.12);
    }
  }
  for(const [x,z] of columns){
    const upright=post(x,z);
    box(upright,pale,x,(floor+e)/2,z,.32,e-floor,.32);box(upright,0x327296,x,floor+.35,z,.5,.7,.5);box(upright,gold,x,e-.35,z,.46,.24,.46);
  }
  const beams=g.children.filter(o=>o.isMesh);
  const m=bake(g);if(m)m.castShadow=false;
  let updateDamage=()=>{};
  if(damage){
    // Intact and damaged roofs never overlap. The damaged skin uses a
    // compact surface rebuild only when new cells are punched; long
    // intact runs are greedy-merged into planar quads, not a giant grid.
    const material=new T.MeshPhongMaterial({vertexColors:true,shininess:50,specular:0x444444});
    const damaged=part(g,new T.BufferGeometry(),material);damaged.name='Summit breachable corrugated roof';damaged.castShadow=false;damaged.visible=false;
    const intactTriangles=(intact.geometry.index?.count??intact.geometry.attributes.position.count)/3;
    const dx=(x1-x0)/damage.nx,dz=(z1-z0)/damage.nz,tone=new T.Color();
    let rev=-1,breached=false,tear=null;
    function rebuild(){
      tear?.dispose();
      tear=breached?splitCanopy(g,lay.boss,material):null;
      const fixed={P:[],N:[],C:[],I:[]},normal=new T.Vector3(),ab=new T.Vector3(),ac=new T.Vector3();
      let target=fixed;
      let torn=0,rects=0,runs=0;
      for(const q of pieces){
        const s=Math.sin(q.angle),c=Math.cos(q.angle),len=run+.1;
        const transform=(x,y,z)=>[q.x+x,q.y+y*c-z*s,q.z+y*s+z*c];
        const mask=(x,z)=>{
          const xx=q.x+x,zz=q.z+z*c,ix=clamp(Math.floor((xx-x0)/dx),0,damage.nx-1),iz=clamp(Math.floor((zz-z0)/dz),0,damage.nz-1);
          // An old puncture takes precedence over both kinds of new metal.
          return damage.mask[iz*damage.nx+ix]||tear?.section(xx,zz)||0;
        };
        const quad=(a,b,d,e,col=q.c)=>{
          const {P,N,C,I}=target;
          const v=[a,b,d,e].map(p=>transform(...p)),k=P.length/3;
          ab.set(v[1][0]-v[0][0],v[1][1]-v[0][1],v[1][2]-v[0][2]);ac.set(v[2][0]-v[0][0],v[2][1]-v[0][1],v[2][2]-v[0][2]);normal.crossVectors(ab,ac).normalize();tone.setHex(col);
          for(const p of v){P.push(...p);N.push(normal.x,normal.y,normal.z);C.push(tone.r,tone.g,tone.b)}
          I.push(k,k+1,k+2,k,k+2,k+3);
        };
        const h=q.t/2;
        const top=(a,b,f,l)=>{quad([a,h,f],[a,h,l],[b,h,l],[b,h,f]);quad([a,-h,f],[b,-h,f],[b,-h,l],[a,-h,l])};
        const xwall=(x,f,l,side,col=q.c)=>{
          if(side<0)quad([x,-h,f],[x,-h,l],[x,h,l],[x,h,f],col);
          else quad([x,-h,f],[x,h,f],[x,h,l],[x,-h,l],col)
        };
        const zwall=(z,a,b,side,col=q.c)=>{
          if(side<0)quad([a,-h,z],[a,h,z],[b,h,z],[b,-h,z],col);
          else quad([a,-h,z],[b,-h,z],[b,h,z],[a,h,z],col)
        };
        // Narrow raised corrugation ribs are split into continuous intact
        // runs. Only the two edges at a real hole are capped.
        const nz=Math.ceil(len/.24),zAt=i=>-len/2+len*i/nz;
        // The same slope-space cells feed the static skin, curled lips and
        // flying sections. At contact they tile the previous surface exactly.
        function movingCell(id,a,b,f,l,left,right,back,front){
          target=tear.parts[id];
          top(a,b,f,l);
          const edge=0xa5cbd4;
          if(id!==left)xwall(a,f,l,-1,edge);
          if(id!==right)xwall(b,f,l,1,edge);
          if(id!==back)zwall(f,a,b,-1,edge);
          if(id!==front)zwall(l,a,b,1,edge);
          target=fixed;
        }
        if(q.w<.3){
          let from=-1,prev=1;
          for(let j=0;j<=nz;j++){
            const id=j<nz?mask(0,(zAt(j)+zAt(j+1))/2):1,keep=!id;
            const first=j;
            if(id>1){
              // Each detached length of rib is a single closed bar.
              if(id>=tear.loose)while(j+1<nz&&mask(0,(zAt(j+1)+zAt(j+2))/2)===id)j++;
              movingCell(id,-q.w/2,q.w/2,zAt(first),zAt(j+1),1,1,prev,j+1<nz?mask(0,(zAt(j+1)+zAt(j+2))/2):1);
            }
            prev=id;
            if(keep&&from<0)from=j;
            if(!keep&&from>=0){
              const a=-q.w/2,b=q.w/2,f=zAt(from),l=zAt(first);
              top(a,b,f,l);xwall(a,f,l,-1);xwall(b,f,l,1);zwall(f,a,b,-1);zwall(l,a,b,1);from=-1;runs++;
            }
          }
          continue;
        }
        const nx=Math.ceil(q.w/.24),xAt=i=>-q.w/2+q.w*i/nx,table=new Uint8Array(nx*nz);
        const at=(i,j)=>i>=0&&i<nx&&j>=0&&j<nz?table[j*nx+i]:1,keep=(i,j)=>!at(i,j);
        for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)table[j*nx+i]=mask((xAt(i)+xAt(i+1))/2,(zAt(j)+zAt(j+1))/2);
        if(tear)for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
          const id=at(i,j);
          if(id<=1)continue;
          // Greedy row strips for rigid plates. Only the attached lips
          // need a fine grid for bending.
          const first=i,back=at(i,j-1),front=at(i,j+1);
          while((id>=tear.loose||i-first<2)&&at(i+1,j)===id&&at(i+1,j-1)===back&&at(i+1,j+1)===front)i++;
          movingCell(id,xAt(first),xAt(i+1),zAt(j),zAt(j+1),at(first-1,j),at(i+1,j),back,front);
        }
        // Consecutive equal row runs merge along the slope. Around holes
        // the little rows preserve the irregular torn mask contour.
        let open=new Map();
        for(let j=0;j<=nz;j++){
          const next=new Map();
          if(j<nz)for(let i=0;i<nx;){
            if(!keep(i,j)){i++;continue}
            const from=i;while(i<nx&&keep(i,j))i++;
            const key=from+':'+i;next.set(key,open.get(key)??{a:from,b:i,j})
          }
          for(const [key,v] of open)if(!next.has(key)){top(xAt(v.a),xAt(v.b),zAt(v.j),zAt(j));rects++}
          open=next;
        }
        // The full-slope outer perimeter uses continuous edge strips.
        // Do not emit inter-rectangle internal walls or duplicate surfaces.
        for(const side of [-1,1]){
          let start=-1;
          for(let j=0;j<=nz;j++){
            const on=j<nz&&keep(side<0?0:nx-1,j);
            if(on&&start<0)start=j;
            if(!on&&start>=0){xwall(xAt(side<0?0:nx),zAt(start),zAt(j),side);start=-1}
          }
          start=-1;
          for(let i=0;i<=nx;i++){
            const on=i<nx&&keep(i,side<0?0:nz-1);
            if(on&&start<0)start=i;
            if(!on&&start>=0){zwall(zAt(side<0?0:nz),xAt(start),xAt(i),side);start=-1}
          }
        }
        // Actual exposed hole edges have thin metal thickness and little
        // bent, asymmetrical torn lips. They are real scraps at the skin
        // boundary, not a painted outline or a substitute for open space.
        const lip=(x1,z1,x2,z2,dx,dz,i,j)=>{
          const f=Math.sin((i+3)*91.71+(j+7)*17.82),bend=.07+.23*f,wide=.035+.12*Math.abs(f);
          const a=[x1,h,z1],b=[x2,h,z2],c=[x2+dx*wide,h+bend,z2+dz*wide],d=[x1+dx*wide*.7,h+bend*.48,z1+dz*wide*.7];
          const col=f>.55?0x91aeb5:f<-.45?0x1c6874:0x2897a0;
          quad(a,b,c,d,col);quad(d,c,b,a,0x477783);torn++;
        };
        // Carry the earlier punch lips with their sheets. Leave the new
        // seams flush until the corresponding section actually breaks.
        for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
          const id=at(i,j);
          if(id===1)continue;
          if(id)target=tear.parts[id];
          const a=xAt(i),b=xAt(i+1),f=zAt(j),l=zAt(j+1);
          const left=at(i-1,j),right=at(i+1,j),back=at(i,j-1),front=at(i,j+1);
          if(i>0&&left){
            if(!id)xwall(a,f,l,-1,0x496b78);
            if(left===1)lip(a,f,a,l,-1,0,i,j);
          }
          if(i<nx-1&&right){
            if(!id)xwall(b,f,l,1,0x496b78);
            if(right===1)lip(b,l,b,f,1,0,i,j);
          }
          if(j>0&&back){
            if(!id)zwall(f,a,b,-1,0x496b78);
            if(back===1)lip(b,f,a,f,0,-1,i,j);
          }
          if(j<nz-1&&front){
            if(!id)zwall(l,a,b,1,0x496b78);
            if(front===1)lip(a,l,b,l,0,1,i,j);
          }
          target=fixed;
        }
      }
      tear?.frame(beams,fixed);
      const {P,N,C,I}=fixed;
      const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(P,3));geom.setAttribute('normal',new T.Float32BufferAttribute(N,3));geom.setAttribute('color',new T.Float32BufferAttribute(C,3));geom.setIndex(I);
      geom.setDrawRange(0,I.length);geom.computeBoundingBox();geom.computeBoundingSphere();
      const previous=damaged.geometry;damaged.geometry=geom;previous.dispose();
      damaged.userData.damagedTriangles=I.length/3;damaged.userData.intactTriangles=intactTriangles;damaged.userData.tornEdges=torn;damaged.userData.mergedRects=rects;damaged.userData.ribRuns=runs;
      damaged.userData.rebuilds=(damaged.userData.rebuilds??0)+1;
      tear?.build();
    }
    updateDamage=()=>{
      const c=w.cinematic;
      // Prepare at the cut out of the close-up. The shell stays tiled in
      // place until water contact, without a mesh rebuild during the hit.
      const open=c.active&&c.t>=w.finaleStaging.alarm||c.done&&w.cleared;
      if(rev!==damage.revision||open!==breached){
        rev=damage.revision;breached=open;m.visible=!open;
        damaged.visible=!!damage.removed||open;intact.visible=!damaged.visible;
        if(damaged.visible)rebuild();
        else{
          tear?.dispose();tear=null;
          damaged.geometry.dispose();damaged.geometry=new T.BufferGeometry();damaged.geometry.setDrawRange(0,0);
          damaged.userData.damagedTriangles=0;
        }
      }
      tear?.pose(c);
    };
    updateDamage();
  }
  // Hide the complete canopy (including beams and damaged metal) when a
  // high follow orbit looks down through the room. Keep columns separate.
  // A small enter/exit margin prevents flashes at the eave/near plane.
  let cut=false;
  updateDamage.cutaway=(eye,p,active,O)=>{
    if(!active){cut=false;g.visible=true;return}
    // At steep angles even an eye just beyond the eave can look through
    // the roof across the screen. Keep the complete canopy cut out while
    // the combat camera is at/above its lower edge, not only when a narrow
    // head ray intersects the roof footprint.
    cut=eye.y>e-(cut?.72:.30)&&eye.y>p.y+1.2;
    g.visible=!cut;
  };
  return updateDamage;
}

export function summitLayoutView(scene,d){
  const lay=d.summitLayout,O=d.origin,root=group(scene,O,0,0),still=group(root);
  root.name='Summit north climb';
  const beam=(a,b,c,w=.18,t=w)=>{
    const u=new T.Vector3(...a),v=new T.Vector3(...b),dir=v.clone().sub(u);
    const m=box(still,c,...u.lerp(v,.5).toArray(),w,dir.length(),t);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return m;
  };
  const {t1,t2,t3,top}=lay.decks,ch=lay.channel,rock=Object.fromEntries(lay.rocks.map(q=>[q.name,q.r]));
  // Faces above a walkway swell no more than a hand's width past the wall that stops the player.
  const flush=.14;
  const ridge=cliffs(root,[
    // The first terrace shows its whole face to the plaza, down to the far bank; the gear turns close in front of it.
    {r:t1,base:9.3,reach:{s:flush,n:0}},
    {r:t2,base:-8,reach:{s:flush}},{r:t3,base:-8,reach:{s:flush}},
    {r:rock.summit,base:27,reach:{s:flush}},
    ...lay.rocks.filter(q=>q.shelf).map(q=>({r:q.r,base:-8,reach:{e:q.name.startsWith('west')?0:1.5,w:q.name.startsWith('west')?1.5:0,s:.7,n:1.5}}))]);
  registerRaceWall(scene,ridge,O);registerSummitRidgeOcclusion(scene,ridge,O,lay.decks);
  // Park sandstone on every terrace, with a pale coping along its lips.
  const paving=parkPaving().batch('Summit climb paving');
  paving.rect(...t1.slice(0,4),t1[4]+.012,stone);
  for(const r of [rock['east bank'],rock['west bank'],ch.pier])paving.rect(...r.slice(0,4),t2[4]+.012,stone);
  paving.rect(t3[0],t3[1],t3[2],t3[3],t3[4]+.012,stone);
  paving.draw(root);
  const coping=(x0,x1,z0,z1,y)=>box(still,0xf0dcb8,(x0+x1)/2,y-.12,(z0+z1)/2,x1-x0,.3,z1-z0);
  [t1,t2,t3].forEach(([x0,x1,z0,z1,y],i)=>{
    const [x,w]=lay.runs[i];coping(x0-.1,x-w/2,z1-.34,z1+.1,y);coping(x+w/2,x1+.1,z1-.34,z1+.1,y);
    coping(x0-.12,x0+.26,z0,z1,y);coping(x1-.26,x1+.12,z0,z1,y);
  });
  // Planted beds with a low stone kerb.
  for(const [x,z,w,l,k] of lay.beds){
    const y=lay.H[k];
    box(still,0xf0dcb8,x,y+.27,z,w,.54,l);box(still,0x6f8f48,x,y+.55,z,w-.4,.06,l-.4);
  }
  // Solid race bed, island and bulkheads. Intake and running gear are
  // mounted by the encounter view, in the same coordinates.
  {
    const {x0,x1,z0,z1,bed,pier:[a,b,u,v]}=ch,y=t2[4],mid=(x0+x1)/2;
    box(still,0x386e7e,mid,bed-.2,(z0+z1)/2,x1-x0,.4,z1-z0);
    box(still,0xce8559,mid,(y+bed)/2,(u+v)/2,b-a,y-bed,v-u);
    for(const [x,dir,z,h] of [[x0,-1,z0,z1],[x1,1,z0,z1],[a,1,u,v],[b,-1,u,v]]){
      box(still,0xcb8c5e,x+dir*.06,(y+bed)/2-.02,(z+h)/2,.14,y-bed,h-z);
      const n=Math.round((h-z)/.94);
      for(let i=0;i<n;i++)box(still,i%2?navy:gold,x+dir*.19,y+.02,z+(i+.5)*(h-z)/n,.24,.05,(h-z)/n);
    }
    box(still,navy,mid,(bed+y)/2,z1-.265,x1-x0,y-bed,.53);
  }
  // One rigid assembly with the roof, distinct from the three terraces.
  const room=group(root),surface=group(room),inlays=[];room.name='Summit arena structure';
  {
    const [x0,x1,z0,z1,h]=top,w=x1-x0,l=z1-z0,n=Math.round(w/2.6),m=Math.round(l/2.6),x=(x0+x1)/2,z=(z0+z1)/2;
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const X=x0+w*(i+.5)/n,Z=z0+l*(j+.5)/m;
      box(Math.hypot(X-lay.boss.x,Z-lay.boss.z)<15?surface:room,plate,X,h+.012,Z,w/n-.07,.03,l/m-.07);
    }
    box(room,steel,x,h-.4,z,w-.1,.5,l-.1);
    for(const k of [-1,1]){box(room,gold,x,h-.2,z+k*(l/2+.03),w+.12,.22,.1);box(room,gold,x+k*(w/2+.03),h-.2,z,.1,.22,l+.12)}
    bake(room).name='Summit arena deck';
  }
  // The top trunnions stay fixed. Nested runners extend as the gangway swings down.
  // Its final local coordinates use the exact same step samples as the foot test.
  const hinges=lay.flights.filter(f=>f.steps).map(f=>{
    const x=f.x-O,n=f.steps,d=f.d/n,h=f.h-f.foot,theta=Math.atan2(h,f.d);
    const pivot=group(root,x,f.h,f.z1),flight=group(pivot);
    pivot.name='Warden hinged flight';
    const spar=(x,y,z,X,Y,Z,c,w,t)=>{
      const a=new T.Vector3(x,y,z),b=new T.Vector3(X,Y,Z),dir=b.clone().sub(a);
      const m=box(flight,c,...a.lerp(b,.5).toArray(),w,dir.length(),t);
      m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
    };
    for(let j=0;j<n;j++){
      const z=(n-j-.5)*d,y=f.topAt(f.x,f.z1+z)-f.h;
      box(flight,plate,0,y-.145,z,f.w-.12,.27,d+.01);
      box(flight,0xffe2ac,0,y-.04,z,f.w-.26,.08,d+.015);
      box(flight,gold,0,y-.07,z+d*.5,f.w-.13,.12,.05);
    }
    for(const side of [-1,1]){
      const sx=side*(f.w/2-.02);
      for(const [y,c,w,t] of [[-.14,navy,.31,.54],[.44,teal,.09,.1],[1.08,gold,.14,.14]])
        spar(sx,y,0,sx,y-h,f.d,c,w,t);
      for(let i=0;i<=7;i++){
        const y=-h*i/7,z=f.d*i/7;
        box(flight,steel,sx,y+.51,z,.105,1.22,.105);
        box(flight,0xfff6d9,sx+side*.16,y-.13,z,.04,.17,.27);
      }
      for(const [off,c,r] of [[0,navy,.55],[.21,gold,.41],[.32,teal,.23]])
        rod(still,c,x+sx+side*off,f.h,f.z1,r,.22).rotation.z=Math.PI/2;
      // Fixed guide shoes mark the sides of the swept area.
      box(still,navy,x+sx,f.foot+.11,f.z,.3,.22,f.d);
      for(let i=0;i<12;i++)box(still,gold,x+sx,f.foot+.23,f.z0-(i+.5)*f.d/12,.3,.04,.32);
    }
    wrappedBeam(flight,f.w,.44,.26,-h+.02,f.d,5);
    const m=bake(flight);m.castShadow=m.receiveShadow=true;
    return ()=>{
      const t=smooth(f.deploy);
      // A slight downward rake keeps the parked nose below the skyline.
      pivot.rotation.x=-theta*(f.w>6?.71:.94)*(1-t);
      flight.scale.set(1,.48+.52*t,.48+.52*t);
    };
  });
  // The approach from the ridge is permanent.

  for(const f of lay.flights){
    if(f.steps)continue;
    const x=f.x-O,n=24,step=f.d/n,profile=entryTread(f.w-.1,step+.02);
    for(let j=0;j<n;j++){
      const z=f.z0-step*(j+.5),y=f.topAt(f.x,z),low=f.foot-.05;
      part(still,profile,tread,x,y,z);box(still,gold,x,y+.004,z+step/2-.05,f.w-.7,.02,.07);
      box(still,j%4<2?0xd59b68:0xcb8c5e,x,(y-.17+low)/2,z,f.w-.12,Math.max(.05,y-.17-low),step+.01);
    }
    entryGuards(still,x,f,beam);
  }
  // Slide mouth portal: a plain gold frame, tall enough to read from the terraces.
  const [mx,mz]=lay.start,py=lay.H[4];
  // Each post can clear a sight line independently of deck and trusses.
  const posts=[],post=(x,z)=>{
    const g=group(room),isRoof=lay.roof.columns.some(q=>q[0]===x&&q[1]===z);
    const [west,east,north,south]=lay.combatDeck;
    const side=isRoof?((Math.abs(x-west)<.8?1:0)|(Math.abs(z-north)<.8?2:0)|(Math.abs(x-east)<.8?4:0)|(Math.abs(z-south)<.8?8:0)):0;
    if(isRoof)g.name='Summit canopy support';
    posts.push({x:x+O,z,g,side,isRoof,top:z===mz+1.2?py+4.8:lay.roof.eave});return g
  };
  for(const k of [-1,1])box(post(mx+k*2.35,mz+1.2),gold,mx+k*2.35,py+2.4,mz+1.2,.34,4.8,.34);
  box(room,teal,mx,py+5,mz+1.2,5.4,.95,.5);
  const updateDamage=arenaRoof(room,lay,beam,post,d.summitAscent);
  for(const p of posts){
    p.m=bake(p.g);p.m.castShadow=p.m.receiveShadow=true;
    p.opaque=p.m.material;
    p.veil=p.opaque.clone();p.veil.transparent=true;p.veil.depthWrite=false;
  }
  function clearPosts(eye,p,follow){
    for(const apply of hinges)apply();
    updateArena();
    updateDamage();
    const w=d.summitAscent,active=follow&&p.y>py-1&&w&&!w.cleared;
    if(w)roomImpulse(w,room);
    updateDamage.cutaway(eye,p,!!(active&&w.rooftop?.arrived),O);
    for(const a of posts){
      // The shutter cuts away as a bank, but a solid support belongs
      // to its own footprint. Keep its silhouette through an orbit.
      let alpha=1;
      // Project the post onto the finite target-to-eye segment. A post
      // behind the glass, bot or player should never disappear.
      function soften(x,y,z,r){
        const dx=eye.x-x,dz=eye.z-z,ll=dx*dx+dz*dz;
        if(ll<.01)return;
        const u=a.x-x,v=a.z-z,t=(u*dx+v*dz)/ll;
        if(t<=0||t>=1)return;
        const h=y+(eye.y-y)*t;
        if(h<py||h>a.top+.1)return;
        const gap=Math.hypot(u-t*dx,v-t*dz)-.21-r*(1-t);
        alpha=Math.min(alpha,.09+.91*smooth((gap+.08)/.23));
      }
      if(follow&&p.y>py-1){
        soften(p.x,p.y+.73,p.z,.34);
        // Intermission bots and raiders alike: nobody arrives behind a post.
        if(active)for(const e of w.waves.units)if(!e.dead&&e.y>=py-.4)soften(e.x,e.y+.55,e.z,.39);
        if(active&&w.drawing()){
          for(const q of w.boss.supplies)if(!q.dead)soften(O+q.x,py+.08,q.z,.8);
        }
      }
      if(active&&a.isRoof){
        const distance=Math.hypot(eye.x-a.x,eye.z-a.z);
        // Ease the near bank back as the lens crosses it. The footing
        // remains legible and the opposite row keeps its full contrast.
        const [west,east,north,south]=lay.combatDeck;
        const outside=Math.max(a.side&1?west+O-eye.x:-9,a.side&2?north-eye.z:-9,
          a.side&4?eye.x-O-east:-9,a.side&8?eye.z-south:-9);
        alpha=Math.min(alpha,.12+.88*smooth((distance-.28)/.7),1-.84*smooth((outside+1.4)/2));
      }
      a.veil.opacity=alpha;a.m.material=alpha<1?a.veil:a.opaque;
    }
  }
  // Shelf tops: turf, one shade per shoulder.
  for(const q of lay.rocks)if(q.shelf){const [x0,x1,z0,z1,h]=q.r;box(still,q.name.endsWith('step')?0x7f9a4e:0x6f8f48,(x0+x1)/2,h-.04,(z0+z1)/2,x1-x0+.1,.16,z1-z0+.1)}
  const baked=bake(still);
  if(baked){
    baked.name='Summit climb · fixed parts';baked.castShadow=baked.receiveShadow=true;
    if(baked.geometry.attributes.position.count===17568)indexRigidModel(baked.geometry,17568);
    finishApproach(baked);
  }

  // Planting in the same leaf work as the Sun Wheel's skyline. All of it is off the path: on the shoulders, and low
  // in the corners against each cliff. Nothing reaches a stair, a cannon's line or the slide.
  const lumps=[],greens=[0x126745,0x3d8d37,0x77ad38,0x94bb38];let seed=81173;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const bush=(x,y,z,s,k=3)=>{for(let i=0;i<k;i++)lumps.push({x:x+(rand()-.5)*s*1.5,y:y+s*(.25+.3*rand()),z:z+(rand()-.5)*s*1.5,w:s*(.7+.4*rand()),h:s*(.5+.35*rand()),d:s*(.65+.35*rand()),color:greens[(i+lumps.length)%4]})};
  for(let i=0;i<7;i++){
    const z=-128.5-i*5.6;
    bush(-40.2-1.4*rand(),z>-136?30.6:36.2,z,1.45);
    // The east shoulders are inside the third terrace now, except behind it.
    if(z<-157){bush(-8.2-1.1*rand(),32.6,z,1.7);bush(-11.3,38.4,z,1.25)}
  }
  for(const [x,z,s] of [[6.2,-136.4,1.7],[9.2,-139,1.9],[6.8,-142.6,1.5],[9.4,-146.4,1.8],[6.4,-149,1.6]])bush(x,32.8,z,s);
  for(const [x,y,z,s] of [[-32.4,t1[4],-110.2,.8],[19.1,t1[4],-110.1,.7],[-37.6,t2[4],-133.2,.7],[17.5,t2[4],-133,.9],[17.6,t2[4],-112,.7],
    [-37.6,t2[4],-112,.75],[-24.1,t3[4],-154.2,.75],[13.8,t3[4],-135,.7]])bush(x,y,z,s,2);
  // Kerbed beds: a low hedge the player can see over.
  for(const [x,z,w,l,k] of lay.beds){
    const long=Math.max(w,l),n=Math.round(long/1.3);
    for(let i=0;i<n;i++){const t=(i+.5)/n-.5;bush(x+(w>=l?t*(w-1):0),lay.H[k]+.45,z+(w>=l?0:t*(l-1)),.72,2)}
  }
  const leaves=new T.Mesh(skylineFoliage(lumps),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  leaves.name='Summit climb planting';leaves.castShadow=leaves.receiveShadow=true;root.add(leaves);

  // Floor inlay: two faint range arcs, centred on the Warden, for judging distance across the floor.
  const inlay=new T.MeshBasicMaterial({color:0xd9ecef,transparent:true,opacity:.3,depthWrite:false,side:T.DoubleSide});
  for(const [r0,r1] of [[8.2,8.45],[13.2,13.45]]){
    const m=new T.Mesh(new T.RingGeometry(r0,r1,56,1,Math.PI*1.14,Math.PI*.72),inlay);
    m.rotation.x=-Math.PI/2;m.position.set(lay.boss.x,py+.045,lay.boss.z);m.name='Arena range inlay';room.add(m);
    inlays.push(m);
  }
  const updateArena=summitArenaDamage(root,room,d,surface,inlays);
  return {root,clearPosts};
}
