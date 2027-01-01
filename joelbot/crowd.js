import {uploadGuestPrefix} from './guest-upload.js?v=0.788.0-dev';
// Palette and wardrobe slots only change when the accepted far roster changes.
// Equal-length exact bit prefixes can keep the existing GPU update/version;
// a new count or replacement array always queues the entire active prefix.
const staticPrefixes=new WeakMap();
function uploadStaticGuestPrefix(a,count){
  if(!(a.array instanceof Float32Array)){uploadGuestPrefix(a,count);return}
  const n=count*a.itemSize;
  let prev=staticPrefixes.get(a);
  if(!prev||prev.source!==a.array){
    prev={source:a.array,bits:new Uint32Array(a.array.buffer,a.array.byteOffset,a.array.length),last:new Uint32Array(a.array.length),n:-1};
    staticPrefixes.set(a,prev);
  }
  let same=prev.n===n;
  if(same)for(let i=0;i<n;i++)if(prev.last[i]!==prev.bits[i]){same=false;break}
  if(same)return;
  prev.last.set(prev.bits.subarray(0,n),0);prev.n=n;uploadGuestPrefix(a,count);
}

import {visitorWardrobe,wardrobeParts,farWardrobeSelections,farWardrobeGeometry} from './npc-wardrobe.js?v=0.1368.0-dev';
import {bowHats,wearsBowHat} from './bow-hat.js?v=0.1513.0-dev';
import {visitorLook,visitorShoulders,resetVisitorShoulders,visitorLids,lidPixels} from './crowd-personality.js?v=0.1513.0-dev-style1161-hull1162';
import {guestShadows} from './guest-shadows.js?v=0.1731.0-dev';
import {guestMaterial,guestSlot} from './guest-art.js?v=0.1513.0-dev-style1161-hull1162';
import {advanceWalk,plantSteps,reactRig,resetReactionRig,reactionLean,reactionRootY} from './guest-walk.js?v=0.479.0-dev';
import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {group,part} from './models.js?v=0.1731.0-dev';
import {guest} from './plaza-guests.js?v=0.1517.0-dev&npc=1';
import {dressers,farDress,farStaffPieces} from './staff-crew.js?v=0.1517.0-dev&npc=1';

// v0.98 crowd view. Agents (greybox.js d.crowd) are pure functions of time; this draws them in two tiers:
//  - near (< NEAR, hysteresis): each agent's own baked Joelbot-style robot (plaza-guests.js guest), costumed, with
//    walk cycle and idle head turns. Rigs are built gradually as people approach (prewarm ring), never all at once.
//  - far (to FAR, where the fog is total): one simplified robot per agent in two instanced meshes (2 draw calls for
//    the whole crowd), frustum-culled per instance and updated less often at long range.
// Zone gating: Filter Works staff draw from inside the works and its west approach, or above the roof.
// Hub people hide while the camera is inside the works below its walls. Extra far entries let the older plaza guests and staff share the far tier.
// Cafe diners use an already folded rig. The adult GLB hull bottom is .052
// above its root and the distant posed hull bottom is .050.
const CAFE_SEAT_CONTACT=.05;

// Full rigs remain animated farther out. Keep the outer population and long-range cadence fixed.
export const NEAR=42,FAR=100;
const compact=globalThis.matchMedia?.('(max-width: 720px), (pointer: coarse)');
export function detailRadius(){return compact?.matches?36:NEAR}
export function detailed(dist,wasNear,radius=detailRadius()){
  return dist<radius+(wasNear?HYST:-HYST);
}
// The camera this frame will actually render from. view.js applies Photo Flight's free camera after the world updates,
// so culling would otherwise follow the hidden chase camera; the follow camera's matrices are refreshed for this frame.
const scratch=new T.PerspectiveCamera();
export function viewCamera(camera,free){
  if(!free||free.pitch==null){camera.updateMatrixWorld();return camera}
  scratch.projectionMatrix.copy(camera.projectionMatrix);scratch.position.set(free.x,free.y,free.z);
  scratch.rotation.set(free.pitch,free.yaw,0,'YXZ');scratch.updateMatrixWorld(true);return scratch;
}
const PRE_MARGIN=10,HYST=3,SLOW=60;

// These four tiny far-visitor prototypes are non-indexed after merging.
// Reuse bit-identical vertices (including region, slot, pigment and normal),
// preserving every triangle and its order, before adding instanced poses.
function indexFarGeometry(g){
  const n=g?.attributes.position?.count,attrs=Object.entries(g?.attributes??{});
  if(!n||n>65535||g.index||g.groups.length||n%3||
     Object.keys(g.morphAttributes).length||attrs.some(([,a])=>a.isInterleavedBufferAttribute||a.isInstancedBufferAttribute||a.count!==n))return g;
  const bytes=attrs.map(([,a])=>({raw:new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength),stride:a.itemSize*a.array.BYTES_PER_ELEMENT}));
  const seen=new Map(),idx=new Uint16Array(n),representatives=[];
  for(let i=0;i<n;i++){
    let key='';
    for(const {raw,stride} of bytes)for(let j=0;j<stride;j++)key+=String.fromCharCode(raw[i*stride+j]);
    let id=seen.get(key);
    if(id===undefined){id=representatives.length;seen.set(key,id);representatives.push(i)}
    idx[i]=id;
  }
  const vertexBytes=bytes.reduce((sum,a)=>sum+a.stride,0);
  if((n-representatives.length)*vertexBytes<=idx.byteLength)return g;
  for(const [name,a] of attrs){
    const data=new a.array.constructor(representatives.length*a.itemSize);
    const dst=new Uint8Array(data.buffer),src=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength),stride=a.itemSize*a.array.BYTES_PER_ELEMENT;
    for(let i=0;i<representatives.length;i++)dst.set(src.subarray(representatives[i]*stride,(representatives[i]+1)*stride),i*stride);
    const attr=new T.BufferAttribute(data,a.itemSize,a.normalized);attr.setUsage(a.usage);attr.name=a.name;
    g.setAttribute(name,attr);
  }
  g.setIndex(new T.BufferAttribute(idx,1));return g;
}

function farParts(n,pose){
  // Two shared draws. Encode anatomical regions before merging so seating
  // rotates boots forward instead of flattening the entire helmet.
  const paint=[],fixed=[];
  function add(g,x,y,z,region,slot=0){
    g.deleteAttribute('uv');g.translate(x,y,z);
    const count=g.attributes.position.count;
    g.setAttribute('region',new T.BufferAttribute(new Float32Array(count).fill(region),1));
    (slot===0?paint:fixed).push(guestSlot(g,slot));
  }
  const box=(w,h,d,r)=>r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d).toNonIndexed();
  // Decimated helmet and torso sections, with the same curved face depth.
  function shell(rows,front=false){
    const v=[],idx=[],n=12;
    const round=x=>Math.sign(x)*Math.pow(Math.abs(x),.63);
    rows.forEach(([h,w,d],j)=>{
      for(let i=0;i<n;i++){
        const a=2*Math.PI*i/n,x=w*round(Math.cos(a)),y=d*round(Math.sin(a));
        if(front)v.push(x,y,h-.87*x*x);else v.push(x,h,-y);
        if(j){
          const a=j*n+i,b=j*n+(i+1)%n;
          idx.push(a-n,b-n,a,a,b-n,b);
        }
      }
    });
    const k=(rows.length-1)*n;
    for(let i=1;i<n-1;i++)idx.push(0,i+1,i,k,k+i,k+i+1);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);
    g.computeVertexNormals();return g.toNonIndexed();
  }
  const cream=1,seal=2,glass=3,led=4,sole=6;
  add(shell([[-.284,.18,.14],[-.15,.35,.27],[.11,.35,.27],[.23,.286,.224],[.291,.14,.13]]),0,.96,-.025,1);
  add(shell([[.08,.26,.16],[.265,.332,.218],[.338,.29,.19]],true),0,.951,0,1,cream);
  add(shell([[.313,.28,.18],[.352,.277,.177],[.386,.19,.13]],true),0,.951,0,1,glass);
  add(shell([[-.19,.135,.13],[-.1,.18,.154],[.11,.214,.17],[.18,.15,.127]]),0,.49,0,0);
  add(box(.29,.193,.108,.045),0,.526,.147,0,cream);
  for(const s of [-1,1]){
    add(box(.051,.128,.012),s*.115,.962,.381,4,led);
    add(new T.CylinderGeometry(.105,.105,.075,8).rotateZ(Math.PI/2).toNonIndexed(),s*.347,.94,-.017,1,cream);
    add(box(.135,.216,.138,.059),s*.256,.527,0,s*3,seal);
    add(box(.109,.128,.114),s*.302,.35,.041,s*3,cream);
    add(box(.131,.251,.125),s*.107,.229,0,s*2,cream);
    add(box(.192,.103,.27,.05),s*.107,.052,.031,s*2,sole);
    add(box(.182,.064,.242,.03),s*.107,.106,.047,s*2);
  }
  for(const [w,h,x,y,z] of lidPixels(.115,.962,.397,true))
    add(new T.PlaneGeometry(w,h).toNonIndexed(),x,y,z,5,led);
  add(new T.CylinderGeometry(.016,.028,.090,5,1,false).toNonIndexed(),.023,1.293,-.103,6,2);
  add(new T.IcosahedronGeometry(.040).scale(.9,1.03,.93),.030,1.351,-.104,6,4);
  return [paint,fixed].map(pieces=>{
    const g=indexFarGeometry(mergeGeometries(pieces));g.setAttribute('guestPose',pose);
    return new T.InstancedMesh(g,posedMaterial(),n);
  });
}

// Both body batches and the optional gear share the same animated region math.
function posedMaterial(gear=false,clothes=false){
  const mat=guestMaterial(),finish=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=>clothes?'npc-wardrobe-posed-v1':gear?'guest-gear-posed-visitors':'guest-slots-posed-visitors';
  mat.onBeforeCompile=s=>{
    finish(s);
    s.vertexShader='attribute vec4 guestPose; attribute float region;\n'+s.vertexShader
      .replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        float kid=step(.5,guestPose.x), seat=abs(guestPose.y);
        // Negative adult marker keeps the pre-folded cafe legs at their authored hip height.
        float cafe=1.-step(-.5,guestPose.x);
        // The ordinary stride is always in [-1,1]; reserve >=3 for a
        // reaction brace, so both slim tiers still share just two draws.
        // Below -2 is the sprint gait. From 6 up, fold arms over the
        // visor, leaving the existing contact brace range untouched.
        bool fleeing=guestPose.z < -2., shielding=guestPose.z >= 6.;
        float hit=step(2.,guestPose.z), brace=max(0.,guestPose.z-(shielding ? 6. : 3.));
        float gait=fleeing ? guestPose.z+4. : guestPose.z;
        float angle=abs(region)==2. ? -mix(1.42,1.5707963,cafe)*seat+mix(sign(region)*(fleeing ? .69 : .46)*gait*(1.-seat),-.60*guestPose.w,hit) : (1.-hit)*guestPose.w;
        if(fleeing&&abs(region)==3.)angle=-sign(region)*gait*1.16-.32;
        if(shielding&&abs(region)==3.)angle=-2.25*brace;
        float c=cos(angle),a=sin(angle);
        float ar=sign(region)*brace*(shielding ? .58 : 1.13), ca=cos(ar),sa=sin(ar);
        if(abs(region)==2.)objectNormal.yz=mat2(c,a,-a,c)*objectNormal.yz;
        else if(region==1.||region==4.||region==5.||region==6.){
          objectNormal.xz=mat2(c,-a,a,c)*objectNormal.xz;
          objectNormal.y/=1.+.075*kid;
        }else{
          if(abs(region)==3.){
            objectNormal.xy=mat2(ca,sa,-sa,ca)*objectNormal.xy;
            if(fleeing||shielding)objectNormal.yz=mat2(c,a,-a,c)*objectNormal.yz;
          }
          objectNormal.xz/=1.-.095*kid;
          objectNormal.y/=1.-.12*kid;
        }
        objectNormal.y*=1.-.28*seat;
      `)
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        if(abs(region)==2.){
          transformed.yz=mat2(c,a,-a,c)*vec2(position.y-.37,position.z)+vec2(.37-mix(.27,.25,cafe)*seat,.07*seat);
        }else if(region==1.||region==4.||region==5.||region==6.){
          transformed.xz=mat2(c,-a,a,c)*position.xz;
          transformed.y=.96-.066*kid-.307*seat+(position.y-.96)*(1.+.075*kid);
        }else{
          if(abs(region)==3.){
            vec2 shoulder=vec2(sign(region)*.25,.62);
            transformed.xy=shoulder+mat2(ca,sa,-sa,ca)*(position.xy-shoulder);
            if(fleeing||shielding)transformed.yz=vec2(.62,0.)+mat2(c,a,-a,c)*vec2(transformed.y-.62,transformed.z);
          }
          transformed.xz*=1.-.095*kid;
          transformed.y-=.25*seat+.12*kid*(position.y-.31);
        }
        transformed.y/=1.-.28*seat;
      `)
      .replace('#include <project_vertex>',`
        #include <project_vertex>
        bool sleeping=guestPose.y<-.5;
        if((region==4.&&sleeping)||(region==5.&&!sleeping))gl_Position=vec4(2.,2.,2.,1.);
      `);
    if(!gear&&!clothes)s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      if(region==6.&&guestPose.x<1.5)gl_Position=vec4(2.,2.,2.,1.);
    `);
    if(clothes) s.vertexShader='attribute vec4 wardrobe; attribute float style; attribute float slot;\n'+s.vertexShader
      .replace('#include <project_vertex>',`
        #include <project_vertex>
        float selected=slot<.5 ? wardrobe.x : slot<1.5 ? wardrobe.y : slot<2.5 ? wardrobe.z : wardrobe.w;
        if(selected!=style)gl_Position=vec4(2.,2.,2.,1.);
      `);
    if(gear) s.vertexShader='attribute vec2 guestDress; attribute float gearRole;\n'+s.vertexShader
      .replace('#include <project_vertex>',`
        #include <project_vertex>
        // Unselected pieces are entirely outside clip space.
        if(gearRole==5. ? guestDress.y<.5 : gearRole!=guestDress.x)gl_Position=vec4(2.,2.,2.,1.);
      `);
  };
  return mat;
}
function farGear(n){
  if(!n)return null;
  const pieces=[];
  farStaffPieces((g,region,id,ink)=>{
    const count=g.attributes.position.count;
    g.deleteAttribute('uv');
    const colors=new Float32Array(count*3),finish=new Float32Array(count*4);
    for(let i=0;i<count;i++){ink.toArray(colors,i*3);finish[4*i+1]=.48}
    g.setAttribute('color',new T.BufferAttribute(colors,3));
    g.setAttribute('finishSlot',new T.BufferAttribute(finish,4));
    g.setAttribute('region',new T.BufferAttribute(new Float32Array(count).fill(region),1));
    g.setAttribute('gearRole',new T.BufferAttribute(new Float32Array(count).fill(id),1));
    pieces.push(g);
  });
  const geo=indexFarGeometry(mergeGeometries(pieces)),pose=new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage);
  const dress=new T.InstancedBufferAttribute(new Float32Array(n*2),2).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('guestPose',pose);geo.setAttribute('guestDress',dress);
  const mesh=new T.InstancedMesh(geo,posedMaterial(true),n);
  mesh.name='Crowd far staff gear';mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.count=0;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return {mesh,pose,dress};
}

function farClothes(n){
  if(!n)return null;
  const g=indexFarGeometry(farWardrobeGeometry()),pose=new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage);
  const selection=new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage);
  g.setAttribute('guestPose',pose);g.setAttribute('wardrobe',selection);
  const mesh=new T.InstancedMesh(g,posedMaterial(false,true),n);
  mesh.name='Crowd far land wardrobes';mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.count=0;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return {mesh,pose,selection};
}

// One vertex-coloured batch per moving tool. Only made for the three near
// adult rigs and kept below groups so late visitor-art installation is safe.
function inspectionKit(b,job){
  const root=group(b.body),kit={job,root,p:new T.Vector3(),axis:new T.Vector3(),to:new T.Vector3()};
  if(job==='survey')return kit;
  const mat=new T.MeshPhongMaterial({vertexColors:true,shininess:23});
  const pieces=[],navy=0x142d46,steel=0x8da9b6,edge=0xdcebef,orange=0xff821a;
  function add(g,c,x,y,z){
    if(g.index)g=g.toNonIndexed();
    const rgb=new T.Color(c),a=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3);
    for(let i=0;i<a.count;i++)a.setXYZ(i,rgb.r,rgb.g,rgb.b);
    g.setAttribute('color',a);pieces.push(g.translate(x,y,z));
  }
  const box=(c,x,y,z,w,h,d,r)=>add(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c,x,y,z);
  const tube=(c,y,h,r,z=0,across=false,top=r)=>{
    const g=new T.CylinderGeometry(top,r,h,10);
    if(across)g.rotateX(Math.PI/2);
    add(g,c,0,y,z);
  };
  function finish(name){
    const m=new T.Mesh(mergeGeometries(pieces),mat);pieces.length=0;m.name=name;
    m.receiveShadow=true;root.add(m);return m;
  }
  if(job==='tap'){
    tube(orange,.123,.468,.032);tube(navy,0,.193,.042);
    for(const y of [-.104,.098,.26])tube(steel,y,.023,.046);
    box(navy,0,.333,.089,.142,.145,.235,.022);
    tube(0xffc42d,.333,.034,.082,.133,true);
    tube(steel,.333,.089,.069,.21,true);tube(edge,.333,.024,.073,.255,true);
    tube(orange,.333,.037,.066,-.035,true);
    kit.hammer=finish('Sounding hammer');
  }else{
    box(0xac5930,0,0,0,.398,.324,.036,.015);
    box(0xfff6df,0,0,-.021,.359,.294,.01);
    box(navy,0,.124,-.03,.147,.051,.023,.009);box(steel,0,.136,-.045,.103,.034,.012);
    for(let i=0;i<4;i++){
      const y=.065-i*.054;
      box(0x117b87,-.142,y,-.029,.028,.026,.004);
      box(i===0?navy:steel,-.021,y,-.029,.17-i*.014,.011,.004);
    }
    box(0x116476,0,.015,.02,.15,.073,.006);
    for(const y of [.015,.081])box(edge,0,y,.025,.034,.009,.005);
    kit.board=finish('Inspection sheet');
    tube(navy,.023,.046,.006,0,false,.021);tube(0xffba1d,.157,.224,.024);
    tube(steel,.262,.023,.024);tube(0xe84437,.284,.023,.022);
    kit.pen=finish('Grease pencil');
  }
  return kit;
}

function inspectCrawler(b,k,time){
  k.root.visible=true;
  const {p,axis,to}=k,s=Math.sin;
  // The grip lies between the two curved fingertips of GuestAdult.
  function reach(i,x,y,z){
    const arm=b.arms[i];
    to.set(x,y,z).sub(arm.position);
    const length=Math.max(.234,Math.min(.377,to.length()));
    arm.scale.y=Math.sqrt(length*length-.052**2-.038**2)/.286;
    axis.set(i?.052:-.052,-.286*arm.scale.y,.038);
    arm.quaternion.setFromUnitVectors(axis.normalize(),to.normalize());
  }
  function ease(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
  const hold=(t,a,b,c,d)=>ease((t-a)/(b-a))-ease((t-c)/(d-c));
  if(k.job==='tap'){
    const t=(time+.62)%7.8;
    // Lift, quick light downstroke, rebound and listen. The (+Z) striking
    // face meets the frozen hull at local height .908 on both downstrokes.
    const work=hold(t,0,.78,2.36,3.04),scratch=hold(t,3.32,4.06,5.69,6.36);
    const wind=hold(t,.48,.91,.98,1.15)+hold(t,1.15,1.47,1.62,1.8)+.34*hold(t,1.8,1.99,2.13,2.42);
    const rub=s(10.9*t)*scratch;
    k.hammer.position.set(.31+.033*(1-work)+.146*wind,.37+.205*work+.055*wind,.123+.187*work-.068*wind);
    k.hammer.rotation.set(1.46*(1-work)-.79*wind,0,-.11*(1-work)-.27*wind);
    reach(1,...k.hammer.position);
    reach(0,-.334-.099*scratch-.055*s(Math.PI*scratch),.353+.555*scratch+.041*rub,.078-.119*scratch+.025*rub);
    b.head.rotation.set(.06*work-.38*scratch-.15*(1-work)+.034*s(t*3.22),.28*work+.18*wind-.24*scratch,.21*scratch+.032*rub);
    b.body.rotation.z=.058*scratch-.048*wind;
    b.body.rotation.y=-.115*wind;
  }else if(k.job==='record'){
    const t=(time+2.5)%6.7,write=hold(t,.2,.94,3.9,4.59),lift=1-write;
    const line=Math.max(0,Math.min(3,t-.94)),u=line%1;
    const shift=ease((u-.76)/.24),stroke=ease(u/.76)-shift;
    k.board.position.set(-.061,.453+.039*write,.333);
    k.board.rotation.set(.66+.31*write,0,.045);
    const page=(x,y,z)=>p.set(x,y,z).applyQuaternion(k.board.quaternion).add(k.board.position);
    reach(0,...page(-.193,-.052,0));
    k.pen.position.copy(page(.026+.107*stroke*write,.065-.054*(Math.floor(line)+shift)*write+.012*s(42*t)*write,-.031-.069*s(shift*Math.PI)*write));
    k.pen.position.x+=.117*lift;k.pen.position.y+=.046*lift;
    k.pen.rotation.set(.38-.32*lift,0,-1.01-.11*s(t*5));
    reach(1,...p.set(0,.121,0).applyQuaternion(k.pen.quaternion).add(k.pen.position));
    b.head.rotation.set(-.45+.88*write+.047*s(t*4.1),.15*write*stroke-.2*lift,-.11*lift);
    b.body.rotation.y=.089*lift;
  }else{
    // Follow the pipe up to the crown, shade the visor, check the footing.
    const t=(time+1.67)%9.1,up=hold(t,.43,1.81,5.97,7.48),shade=hold(t,1.89,2.62,4.63,5.6);
    b.head.rotation.set(.17-.79*up+.051*s(t*2.12),.34*s(t*.69)-.14*up,.105*s(t*1.38));
    b.body.rotation.x=-.091*up;
    reach(0,-.36-.05*up,.387+.075*up,.118);
    reach(1,.326+.079*shade,.36+.529*shade,.086+.139*shade);
  }
}

// Resolve seating only for a shadow candidate or an accepted far instance.
// A rider can sit on a standing rig, but ejection always wins.
function guestSeated(f,q){
  return !q.ejected&&!!(q.seated||(f.src?f.src.a.seated:f.extra.seated));
}
function guestLounge(q){
  return q.lounge&&!q.react&&!q.ejected&&!q.swim?q.lounge:0;
}

// The public leg is an x interval, not the floor returned by bed().
// Join the covered turn to the throat. The court and hall use world X.
export function worksEntryEye(d,eye){
  const c=d.corridor,h=d.works.hall;
  return c&&d.works.shutter.broken&&eye.y<c.west.h&&
    eye.x>=d.origin+c.leg.x0&&eye.x<=h.x+h.w/2&&
    eye.z>=c.court.z+c.court.d/2&&eye.z<=h.z+h.d/2;
}

export function crowdView(parent,d,extra=[],shadowCamera,ringSize){
  const C=d.crowd;if(!C)return ()=>{};
  const Z=C.zones.works,inWorks=(x,y,z,m=0)=>x>Z.x0-m&&x<Z.x1+m&&z>Z.z0-m&&z<Z.z1+m&&y<Z.roof;
  const inFootprint=(b,x,z,pad)=>Math.abs(x-b.x)<b.w/2+pad&&Math.abs(z-b.z)<b.d/2+pad;
  const approach=d.corridor;
  const zoneOk={hub:(cx,cy,cz)=>!inWorks(cx,cy,cz,-1),palm:()=>true,canopy:()=>true,canyon:()=>true};
  // Fixed cast slots within each zone. Never derive age from seating, a
  // transient swimming pose, accent colour, camera distance or build order.
  const children={hub:[1,4,10,15,19,22,26,29,32],canopy:[1,5,9,12],palm:[2,6,10]};
  const slots={};
  const agents=C.agents.map(a=>{
    const slot=slots[a.zone]??0;slots[a.zone]=slot+1;
    const kid=a.role==='guest'&&Boolean(a.kid??children[a.zone]?.includes(slot));
    if(a.ringIndex!==undefined)ringSize?.(a,kid);
    const wardrobe=visitorWardrobe(a,kid,slot);
    return {a,kid,wardrobe,bowHat:wearsBowHat(a,kid,slot,wardrobe),rig:null,near:false,h:null,M:new T.Matrix4(),tick:0,shown:false};
  });
  const far=[...agents.map(x=>({src:x})),...extra.map(e=>({extra:e,M:new T.Matrix4(),tick:0}))];
  const n=far.length,pose=new T.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage);
  const [accentMesh,darkMesh]=farParts(n,pose);
  // The existing distant pose refresh intentionally holds M for two frames.
  // Keep the packed slot's exact source and revision. If the roster shifts or
  // a source recomposes, rewrite both body buffers before uploading as usual.
  const bodySlots=[],bodyRevs=[],clothesSlots=[],clothesRevs=[],gearSlots=[],gearRevs=[];
  let bodyCount=-1,clothesCount=-1,gearCount=-1;
  const changedSlot=(slots,revs,k,m,rev)=>{
    if(slots[k]===m&&revs[k]===rev)return false;
    slots[k]=m;revs[k]=rev;return true;
  };

  for(const f of far){
    f.dress=farDress[f.src?.a.dress??f.extra?.role]||0;
    f.clip=!!f.src?.a.clip;
    f.outfit=f.src?.wardrobe?farWardrobeSelections(f.src.wardrobe):null;
  }
  const gear=farGear(far.filter(f=>f.dress||f.clip).length);
  if(gear)parent.add(gear.mesh);
  const clothes=farClothes(far.filter(f=>f.outfit).length);
  if(clothes)parent.add(clothes.mesh);
  const hats=bowHats(parent,agents.filter(x=>x.bowHat).length);
  for(const m of [accentMesh,darkMesh]){m.receiveShadow=true;m.frustumCulled=false;m.count=0;parent.add(m)}
  const col=new T.Color();far.forEach((f,i)=>{accentMesh.setColorAt(i,col.set(f.src?f.src.a.accent:f.extra.accent))});
  // Instance colours follow the slot, so slots are fixed per entry and the drawn ones are packed by a remap.
  const slotColor=far.map(f=>new T.Color(f.src?f.src.a.accent:f.extra.accent));
  const fr=new T.Frustum(),PM=new T.Matrix4(),S=new T.Sphere(new T.Vector3(),1.2),Q=new T.Quaternion(),Y=new T.Vector3(0,1,0),P=new T.Vector3(),ONE=new T.Vector3(1,1,1),SEAT=new T.Vector3(1,.72,1),QX=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),1.3);
  const forward=new T.Vector3(0,0,1),axis=new T.Vector3(1,0,0),tilt=new T.Quaternion(),size=new T.Vector3();
  const poseBounds=new T.Sphere(new T.Vector3(),3.0);
  // Rank only visible full rigs in the dynamic sun footprint. Use the
  // previous shadow projection with a margin for tracking between frames.
  const proxies=guestShadows(parent,d,n),candidates=[];
  const picks=[],previous=[],projected=new T.Vector3();
  function offer(f,b,q,dist,inView){
    if(!b||dist>(b.casting?27:26)||!inView)return;
    if(shadowCamera){
      projected.set(q.x+ox,q.y+.6,q.z).project(shadowCamera);
      if(Math.max(Math.abs(projected.x),Math.abs(projected.y))>1.04)return;
    }
    f.bot=b;
    f.rank=dist-(b.casting?1.4:0);
    let i=picks.length;
    while(i&&picks[i-1].rank>f.rank)i--;
    if(i>=limit)return;
    if(picks.length===limit)picks.pop();
    picks.splice(i,0,f);
  }
  let ox,limit;
  let built=0,last=null,frame=0;
  Object.defineProperty(crowdStats,'agents',{value:agents,configurable:true});
  function rigFor(x){
    const a=x.a,dress=a.dress?dressers[a.dress]:null,clip=a.clip?dressers.clipboard:null;
    const spot=group(parent);const bot=guest(spot,a.accent,a.seated,(dress||clip)?parts=>{dress?.(parts);clip?.(parts)}:undefined,!!a.consoleJob||!!a.inspecting||a.zone==='palm'||a.wavePool&&a.fate==='swim'||a.ringIndex!==undefined,
      {kid:x.kid,wardrobe:x.wardrobe?.join('.')??((a.dress||'')+(clip?'+clipboard':'')),clothes:wardrobeParts(x.wardrobe,x.kid)});
    // This is a presentation-only rig. Authoritative guest position and state
    // remain in the crowd model, and view code sets visible before rendering.
    // On reappearance the ordinary update recomposes the complete hierarchy.
    spot.updateMatrixWorld=function(force){if(this.visible)T.Group.prototype.updateMatrixWorld.call(this,force)};
    spot.name="Park visitor "+a.zone;spot.visible=false;x.rig={spot,bot,seed:(built*1.7)%6.3};built++;
  }
  // Use the real visitors for both returns. Warm their rigs behind the
  // existing gate doubles, including when the fight ends far from the shops.
  const returning=agents.filter(x=>x.a.shelter).sort((a,b)=>a.a.shelter.leave-b.a.shelter.leave);
  return (time,camera,hideSlides=false,raftGuest,canyonCut)=>{
    // Debug-only cost sampling: globalThis.crowdOff hides the whole crowd (tiers and rigs) for an A/B frame time.
    candidates.length=0;
    if(proxies)proxies.batch.count=0;
    hats?.begin();
    if(globalThis.crowdOff){bodyCount=clothesCount=gearCount=-1;accentMesh.count=darkMesh.count=0;if(gear)gear.mesh.count=0;if(clothes)clothes.mesh.count=0;hats?.flush();for(const x of agents)if(x.rig)x.rig.spot.visible=false;return}
    const dt=last===null?0:Math.min(.1,Math.max(0,time-last));last=time;
    frame++;
    ox=parent.position.x;const cx=camera.position.x-ox,cy=camera.position.y,cz=camera.position.z;
    // The room's west opening is visible from the dogleg before the old
    // x=66 camera plane. Admit across the covered approach, leaving the
    // ordinary walls, frustum and distance tiers to do their jobs.
    const approachOpen=approach&&d.works.shutter.broken;
    const inApproach=pad=>approachOpen&&inFootprint(approach.court,camera.position.x,cz,pad);
    const worksVisible=inWorks(cx,cy,cz,2)||cy>=Z.roof||inApproach(1.5);
    const entry=!worksVisible&&worksEntryEye(d,camera.position);
    const worksPrepare=!worksVisible&&!entry&&inApproach(10);
    PM.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);fr.setFromProjectionMatrix(PM);
    const radius=detailRadius();
    let builds=0,near=0,k=0,kGear=0,kOutfit=0,animatedArms=0,bodyChanged=false,clothesChanged=false,gearChanged=false;
    limit=compact?.matches?3:6;
    // Fixed for this synchronous draw. The routes still sample their own state.
    const age=d.evac.age,pending=d.evac.pending,reveal=age!=null&&age<d.shop.revealEnd;
    const walkTurn=1-Math.exp(-dt*9),turn=Math.min(1,dt*5);
    if(reveal||pending&&d.bruiser.hits>=3){
      for(const x of returning)if(!x.rig&&builds<2){rigFor(x);builds++}
    }
    picks.length=0;
    for(let i=0;i<far.length;i++){
      const f=far[i];let x=null,shown,zone,seated;
      if(f.src){x=f.src;shown=x.a.shown();zone=x.a.zone}else{shown=f.extra.shown();zone=f.extra.zone}
      // Sheltered hub poses are inside the glass, never on the walking circuit.
      if(zone==='hub'&&pending&&(x?.a.shelter||f.extra?.shelter))shown=true;
      if(x?.a.shelter?.fromGate&&(pending||age!=null&&age<d.palmEntryGate.revealTo))shown=false;
      const featured=reveal&&x?.a.shelter&&age>=d.palmEntryGate.revealTo&&
        (x.a.shelter.fromGate?age<d.shop.slideAt:age>=d.shop.slideAt);
      if(hideSlides&&zone==='palm'&&x?.a.phase==='ride')shown=false;
      // The arena extends past both edges of the old Works crowd volume.
      const arena=shown&&x?.a.inspecting?.()&&d.works.arena413.camera;
      const inside=arena&&cx+ox>=arena.x0-2&&cx+ox<=arena.x1+2&&cz>=arena.z0-2&&cz<=arena.z1+2;
      const admitted=zone==='works'?worksVisible:zoneOk[zone](cx,cy,cz);
      // Only bridge the missing draw interval. Keep the original range
      // for gameplay contact samples and footstep events.
      const preview=entry&&zone==='works'&&!inside;
      if(!featured&&(!shown||!inside&&!admitted&&!preview)){
        // Spend the same two-rig budget ahead of the portal. Keep this
        // preparation presentation-only, outside the contact/pose updates.
        if(shown&&zone==='works'&&worksPrepare&&x&&!x.rig&&builds<2){
          const q=x.a.pose(time);
          if(Math.hypot(q.x-cx,q.y+.6-cy,q.z-cz)<radius+PRE_MARGIN){rigFor(x);builds++}
        }
        if(x?.rig)x.rig.spot.visible=false;
        if(x)x.near=false;
        continue;
      }
      const q=x?x.a.pose(time):f.extra.framePose??f.extra.pose(time);
      // Omit only the Canyon walkers, before packing any body, accessory
      // or shadow. Readmit each side while it is behind the orbit camera.
      const offstage=canyonCut&&zone==='canyon'&&(q.z<d.orange.pad.z?canyonCut.hideNorth:canyonCut.hideSouth);
      const dx=q.x-cx,dy=q.y+.6-cy,dz=q.z-cz,dist=Math.sqrt(dx*dx+dy*dy+dz*dz);
      // NPC follow-up: contact helpers: the last drawn pose (cheap distance pre-filter) and when a camera last had them in view
      // (an ejected rider only climbs back onto their ring once nobody can see them).
      const contact=preview?null:x?x.a:f.extra.contact;
      if(contact)contact.lastQ=q;
      // Contact, proxy and caster use the same 1.2 sphere at +.6. Both shadow
      // ranges end inside FAR. Keep the separate +.65 and +.7 tests below.
      let inView=false;
      if(!offstage&&dist<FAR){
        S.center.set(q.x+ox,q.y+.6,q.z);
        inView=fr.intersectsSphere(S);
        if(contact&&inView)contact.seenAt=time;
      }
      if(proxies&&inView&&dist>8&&dist<63&&!q.swim&&!q.wade&&!q.stroke&&!q.bank&&!q.splash&&
         !(x?.a.wavePool&&x.a.fate!=='deck'&&d.pools.wave.waves.on())&&
         !(zone==='palm'&&['ride','skim','swim'].includes(x?.a.phase))){
        const v=f.shadow??={};
        v.x=q.x;v.y=q.y;v.z=q.z;v.h=x?.h??q.h;v.dist=dist;
        seated=guestSeated(f,q);
        v.kid=x?x.kid:f.extra.kid;v.seat=q.seat??(seated?1:0);
        candidates.push(f);
      }
      if(x?.bowHat&&dist<FAR+PRE_MARGIN)hats.request();
      if(x&&dist<46)raftGuest?.(x.a,q,x.kid);
      const cafeSeat=q.restSeat&&x?.a.courtActivity==='dine';
      const seatContact=cafeSeat?CAFE_SEAT_CONTACT:.34;
      const gait=x?.a.gait;
      // Snapshot the pre-build seed. Only visible rigs need the original
      // glance/bob calculation; rig creation must not change its first pose.
      const gazeSeed=x?.rig?.seed||0;
      if(x){
        if(!x.rig&&(featured||dist<radius+PRE_MARGIN&&builds<2)){rigFor(x);builds++}
        x.near=!!featured||!!x.rig&&(!x.wardrobe||!!x.rig.bot.root.userData.visitor)&&detailed(dist,x.near,radius);
        const roaming=q.returning||q.flee||x.a.roaming&&!(zone==='hub'&&pending);
        // Distance along the route is authoritative even on a camera
        // cut, a repeated render, or a long gap between draws. Hand the
        // final phase and position back to the normal walking solver.
        if(q.returning||q.flee){
          x.halfStride=(x.kid?.274:.336)*q.stride;
          x.cycle=(q.s/(2*x.halfStride)+(gait?.phase??x.a.offset*12)/(2*Math.PI))%1;
          x.weight=q.v;x.walkPace=q.pace;x.walkTime=time;x.walkX=q.x;x.walkZ=q.z;
          if(reveal&&q.s<.08)x.h=q.h;
        }else if(roaming)advanceWalk(x,q.x,q.z,time,x.kid,x.a.gait?.stride,(x.a.offset||0)+.11);
        x.planted=roaming;
        // The planted walking rig or its route's existing gait phase, not an audio timer.
        const grounded=q.v>.43&&!q.react&&!q.swim&&!q.seated&&!q.seat&&!q.ejected&&!x.a.seated&&!q.raft&&
          !q.leap&&!q.paddle&&!q.stroke&&!q.ride&&q.bank===undefined&&q.splash===undefined&&
          !['ride','skim','carryLift','climb','body','board'].includes(x.a.phase);
        if(grounded&&dist<26&&!preview){
          const beat=roaming?x.cycle*2:q.s*1.25*(gait?.stride??1)+(gait?.phase??0)/Math.PI;
          globalThis.joelAudio?.parkStep(x.a,beat,time,q.x+ox,q.y,q.z,q.wade?'water_rev2_wade':x.kid?'npc_kid_walk':'npc_adult_walk');
        }
        if(x.a.inspecting&&x.station!==q.inspection){x.station=q.inspection;x.h=null}
        if(x.h===null)x.h=q.h;
        // Turn toward the walking heading at a human pace (no snapping at corners or pauses).
        let dh=((q.h-x.h+Math.PI*3)%(Math.PI*2))-Math.PI;x.h+=dh*(roaming?walkTurn:turn);
        // Follow the actual flume tangent. Keep the normal turn blend on the pad.
        if(q.bank!==undefined||q.splash!==undefined||q.style)x.h=q.h;
        // Preserve the normal route, gait, prewarm and contact clocks.
        if(offstage){if(x.rig)x.rig.spot.visible=false;continue}
        if(x.near){
          near++;
          const r=x.rig,b=r.bot,t=time+r.seed;
          // Route/contact, footfall, heading and gait clocks above always
          // run. Only skip the complex presentation rig when its entire
          // generously expanded bounds are out of view. Close and scripted
          // visitors are exempt; selected shadow proxies already use frustum
          // interest, so never remove a currently visible shadow candidate.
          poseBounds.center.set(q.x+ox,q.y+.7,q.z);
          if(!featured&&dist>9&&!fr.intersectsSphere(poseBounds)){
            r.spot.visible=false;continue;
          }
          r.spot.visible=true;r.spot.position.set(q.x,q.y,q.z);
          if(x.bowHat)hats.near(b);
          offer(f,b,q,dist,inView);
          if(!q.react?.motion)resetReactionRig(b);
          if(x.a.shelter&&!Object.is(b.head.rotation.z,0))b.head.rotation.z=0;
          resetVisitorShoulders(b);
          if(r.tools){
            r.tools.root.visible=false;b.head.rotation.z=0;b.body.rotation.x=b.body.rotation.z=0;
            for(const arm of b.arms)arm.scale.y=1;
          }
          const lounge=guestLounge(q);
          if(x.a.zone==='canopy'&&x.a.ringIndex!==undefined)visitorLids(b,lounge>.58);

          // plantSteps supplies the final leg pitch, body lift and yaw on land.
          // Avoid converting temporary Euler angles to quaternions first.
          const swimmer=x.a.wavePool&&x.a.fate==='swim'&&!q.flee||q.ejected==='swim';
          const planted=roaming&&zone!=='palm'&&!swimmer;
          const step=!planted&&q.v?Math.sin(q.s*Math.PI*1.25*(gait?.stride??1)+(gait?.phase??0))*q.v:0;
          if(!planted){b.body.position.y=.024*step*step;b.body.rotation.y=-.1*step}
          if(zone==='palm'){
            // Pitch in local space so the swimmer stays aligned with the channel.
            const seat=q.seat||0,stroke=q.stroke||0,cheer=q.cheer||0,phase=time*5.5+x.a.offset*12;
            b.root.rotation.set(.38*stroke-.14*seat,x.h,-.48*(q.bank||0)+.11*stroke*Math.sin(phase),'YXZ');
            b.root.position.y=-.36*seat;
            b.head.rotation.set(-.27*stroke-.09*cheer+(q.reach||0)*(.35-.51*(q.carry||0)),
              .14*Math.sin(t*1.7)+.27*stroke*Math.sin(phase),b.head.rotation.z);
            for(let j=0;j<2;j++){
              const dir=j?1:-1,arm=b.arms[j],lift=(Math.round(x.a.offset*12)%3===j?.48:1)*cheer;
              arm.scale.y=1+.65*lift+.48*stroke;
              arm.rotation.set(-.34*dir*step+stroke*(Math.PI+dir*1.65*Math.sin(phase)),arm.rotation.y,
                dir*(lift*(2.09+.13*Math.sin(t*6))+stroke*(.53+dir*.26*Math.cos(phase))));
              if(q.reach||q.toss){
                // Rotate rigid arms. Hook both hands over the near edge,
                // leave one behind for a tow, or balance hands-free.
                const tow=q.pull,free=q.hat+(j?tow:0),grip=q.reach*(1-free);
                const lift=q.hoist,reach=-1.28+(j?0:2.05*tow);
                arm.rotation.x=arm.rotation.x*(1-grip)+grip*(reach*(1-lift)-2.7*lift)-q.toss*1.02;
                arm.rotation.z=dir*grip*(.18+.47*lift+(j?0:.83*tow));
              }
              b.legs[j].rotation.x=-1.32*seat+dir*(.5*step+.12*cheer*Math.sin(t*8)+.36*stroke*Math.sin(phase*2));
            }
            if(q.run&&!q.react){
              const stride=Math.sin(q.s*Math.PI*1.46),amp=.54;
              b.root.rotation.x=.12;
              for(let j=0;j<2;j++){
                const side=j?1:-1;
                b.arms[j].rotation.x=side*amp*stride;
                b.legs[j].rotation.x=-side*.76*stride;
              }
            }
            if(q.react?.kind==='brace'){
              // Keep knees in the moving seat and preserve the bank.
              const k=q.react.stagger;
              b.root.rotation.x+=q.react.tilt;
              b.root.rotation.z+=q.react.side*.21*k;
              b.head.rotation.x-=.25*k;
              for(const arm of b.arms)arm.rotation.x-=1.32*k;
            }else if(q.react)reactRig(b,q,x.h);
            continue;
          }
          // Walking guests get their complete head and root angles from the personality pose.
          const personality=roaming&&x.a.role==='guest'&&!q.returning&&!q.panic&&!q.react&&!q.ejected&&!lounge&&!swimmer;
          const glance=personality?0:(q.look||0)+(q.v?.12:.42)*Math.sin((time+gazeSeed)*.45*(gait?.look??1)+(gait?.phase??0));
          if(swimmer){
            // Pitch about local X after heading. Counter-rotate the helmet
            // to keep the eyes above water as the shoulders alternate.
            const wet=q.paddle??(q.swim?1:0),surf=q.ride||0,jump=q.leap||0;
            const phase=time*(x.kid?7.4:6.6)+x.a.offset*12;
            const roll=Math.sin(phase),pitch=.75*wet+.16*surf+.16*jump;
            b.root.rotation.set(pitch,x.h,.075*wet*roll,'YXZ');
            b.root.position.y=wet*(.025+.018*Math.cos(2*phase));
            b.head.rotation.set(-.05-.86*pitch-.32*(q.flinch||0),glance*.38,0);
            for(let j=0;j<2;j++){
              const dir=j?1:-1,stroke=dir*roll;
              b.arms[j].rotation.set(-.49*dir*step-2.08*wet+.68*wet*stroke-.47*surf-1.9*jump,
                dir*.26*wet*Math.cos(phase),dir*(wet*(.84+.23*stroke)+.8*jump));
              if(b.legs[j])b.legs[j].rotation.x=-.38*wet+dir*(.53*step+.43*wet*Math.sin(phase*1.96)+.69*jump);
            }
            if(q.react)reactRig(b,q,x.h);
            continue;
          }
          // Riding or floating on a standing rig: legs forward, sitting lower.
          const sit=q.seated&&!x.a.seated;b.root.position.y=sit?-.28:0;
          // v1.00 swim: tipped forward onto the front, low in the water, flutter kick.
          if(!personality&&!lounge)b.root.rotation.set(q.swim?1.3:0,x.h,q.react||q.ejected?b.root.rotation.z:0);
          if(q.swim)b.root.position.y=-.1;
          // v0.428 contact knockdown (greybox npcContact): tip over along the push, relative to the body heading.
          for(let j=0;j<b.legs.length;j++){
            const dir=j?1:-1,rot=b.legs[j].rotation;
            // The planted and resting solvers write X below. Clear even a signed -0 roll.
            if(roaming||q.restSeat){
              if(!Object.is(rot.z,0))rot.z=0;
            }else rot.set(q.swim?dir*.35*Math.sin(t*7):sit?-1.35:dir*.5*step,rot.y,0);
          }
          if(q.restSeat){
            const seatRest=q.rest;
            b.root.position.y=seatRest*(q.seatH-seatContact);
            b.body.rotation.x=.10*Math.sin(Math.PI*seatRest);b.body.rotation.z=0;
            for(const leg of b.legs){leg.rotation.x=-1.14*seatRest;leg.position.z=.031*seatRest;leg.position.y=.37-.036*seatRest}
          }
          if(roaming)plantSteps(b,x);
          else if(x.a.roaming||x.a.shelter&&!q.restSeat){
            for(const leg of b.legs){leg.position.z=0;leg.position.y=.37}
            b.body.rotation.z=0;
            if(x.a.shelter)b.body.rotation.x=0;
          }
          if(!personality&&!lounge)b.head.rotation.set(-.05+.05*Math.sin(t*.9),glance,b.head.rotation.z);
          if(q.restSeat&&q.react?.kind==='flinch'){
            // The folded legs above stay on the cushion during recoil.
            b.body.rotation.x+=.47*q.react.tilt;
            b.head.rotation.x-=.55*q.react.tilt;
          }else if(q.react){b.body.position.y=0;x.h=q.h;reactRig(b,q,x.h)}
          else if(b.arms?.length&&!q.swim&&!lounge)for(const arm of b.arms)arm.rotation.set(0,0,0);
          if(!q.react&&!q.ejected){
            if(lounge){
              const loungeBob=lounge*.034*Math.sin(time*1.6+(x.a.ringIndex||0)*1.7);
              b.root.rotation.set(-.68*lounge,x.h,.033*lounge*Math.sin(time*1.2+x.a.ringIndex),'YXZ');
              b.root.position.y=loungeBob;
              b.head.rotation.set(.15*lounge,.16*glance,0);
              for(let j=0;j<b.arms.length;j++)b.arms[j].rotation.set(-.2*lounge,0,(j?1:-1)*.62*lounge);
            }else if(q.panic){
              // Keep the feet on their distance clock. Recoil, drive the
              // shoulders, then fold the hull and shield the face in cover.
              const run=q.flee?q.v:0,duck=q.duck,jolt=q.flinch,guard=Math.max(duck,jolt);
              const phase=2*Math.PI*(x.cycle||0);
              b.body.rotation.x=.28*run+.47*duck-.19*jolt;
              b.body.position.y-=.18*duck;
              b.head.rotation.set(-.17*run+.19*duck-.41*jolt,q.look||0,0);
              // Match the loaded boot's rear and front edges at the higher
              // pitch of a sprint. Keep the planted solver's swing lift.
              if(q.sit)b.root.position.y=-.28*q.sit;
              if(q.flee)for(const leg of b.legs){
                if(q.sit)leg.rotation.x=-1.35*q.sit;
                else if(duck){
                  leg.rotation.x=-.92*duck;
                  leg.position.y=.37*Math.cos(leg.rotation.x)-.085*Math.sin(leg.rotation.x);
                }else if(run){
                  const pitch=leg.rotation.x;
                  leg.position.y+=(pitch<0 ? .065 : .075)*Math.abs(Math.sin(pitch));
                }
              }
              if(b.arms.length||dist<23&&inView&&animatedArms<(compact?.matches?5:8)){
                visitorShoulders(b,phase,1,{shade:0},0);
                const arms=b.personalityArms||b.arms;
                for(let j=0;j<arms.length;j++){
                  const side=j?1:-1;
                  arms[j].rotation.set((-side*1.15*Math.cos(phase)-.32)*run-2.25*guard,
                    -.24*side*guard,side*(.27*run+.58*guard));
                }
                if(!b.arms.length)animatedArms++;
              }
            }else if(q.returning){
              b.root.rotation.x=0;b.root.position.y=0;
              // Lean the upper assembly, never rotate the planted boots.
              const beat=2*Math.PI*x.cycle,weight=x.weight,care=q.care;
              b.body.position.y-=.078*care;
              b.body.rotation.x=.16*care+.038*weight+.025*weight*Math.cos(2*beat);
              b.head.rotation.x-=.18*care;
              b.head.rotation.z=.075*care*Math.sin(beat*.44);
              S.center.set(q.x+ox,q.y+.65,q.z);
              if(dist<23&&fr.intersectsSphere(S)&&animatedArms<(compact?.matches?5:8)){
                visitorShoulders(b,beat+Math.PI/2,weight*.51,{shade:0},0);animatedArms++;
                const arms=b.personalityArms||b.arms;
                for(let j=0;j<arms.length;j++){
                  const arm=arms[j];
                  arm.rotation.x=arm.rotation.x*weight*(1-.55*care)-.65*care;
                  arm.rotation.z+=(j?1:-1)*.22*care;
                }
              }
            }else if(personality){
              const desc=x.a.personality,seed=desc?.seed??Math.round(x.a.offset*50+19);
              const pace=Math.max(0,Math.min(1,((q.pace??0)-1.24)/1.26));
              const walking=q.v>.42;
              const sunny=!!(desc?.sun&&walking&&q.x>-37&&q.x<38&&q.z>-19&&q.z<39&&q.y>7.93&&!q.skip);
              const look=visitorLook(time,seed,walking,sunny);
              const beat=2*Math.PI*(x.cycle||0),weight=x.weight||0;
              b.root.position.y=q.skip||0;b.root.rotation.set(.13*pace*weight,x.h,0);
              b.body.rotation.set(.03*Math.cos(2*beat)*weight,b.body.rotation.y,.058*Math.sin(beat)*weight);
              b.head.rotation.set(look.pitch,look.yaw,0);
              S.center.set(q.x+ox,q.y+.65,q.z);
              if(animatedArms<(compact?.matches?3:5)&&dist<23&&walking&&fr.intersectsSphere(S)){
                visitorShoulders(b,beat,pace,look,seed);animatedArms++;
              }
            }
          } 
          if(x.a.courtActivity&&!q.panic&&!q.react&&!q.v&&dist<23&&animatedArms<(compact?.matches?6:10)){
            S.center.set(q.x+ox,q.y+.65,q.z);
            if(fr.intersectsSphere(S)){
              visitorShoulders(b,0,0,{shade:0},0);animatedArms++;
              const arms=b.personalityArms||b.arms;
              if(arms.length>=2){
                const phase=time*2.1+x.a.offset*21;
                if(x.a.courtActivity==='order'&&!q.v){
                  const ask=.5+.5*Math.sin(phase);
                  b.head.rotation.x=-.16+.09*Math.cos(phase*2);
                  arms[0].rotation.x=-.55-ask*.92;
                  arms[0].rotation.z=.18+.13*Math.sin(phase*2);
                }else if(x.a.courtActivity==='dine'){
                  b.body.rotation.x=.09+.045*Math.sin(phase);
                  b.head.rotation.y=.18*Math.sin(phase*.71);
                  arms[1].rotation.x=-.93-.37*Math.cos(phase);
                }else if(x.a.courtActivity==='play'&&!q.v){
                  const hop=Math.max(0,Math.sin(phase*3));
                  b.root.position.y=.19*hop;
                  arms.forEach((arm,j)=>arm.rotation.z=(j?1:-1)*(.39+hop));
                }
              }
            }
          }
          if(x.a.consoleJob&&!q.react){
            // Read the instruments, reach, tap, hold and release. Absolute
            // phase keeps both hands in sync on a cut or a tier change.
            const phase=time+(x.a.consoleJob==='level'?0:x.a.consoleJob==='flow'?2.3:4.7);
            const beat=phase*1.27,scan=Math.sin(beat+.36*Math.sin(phase*.73));
            b.head.rotation.set(.13-.115*Math.cos(beat*2),.24*scan+.06*Math.sin(phase*.61),0);
            for(let j=0;j<2;j++){
              const down=T.MathUtils.smoothstep((j?1:-1)*scan,.32,.94);
              b.arms[j].rotation.set(-1.55+(b.root.userData.visitor?.30:.42)*down,0,(j?1:-1)*.04);
            }
          }
          if(q.inspection&&!q.react){
            r.tools??=inspectionKit(b,q.inspection);
            inspectCrawler(b,r.tools,time);
          }
          continue;
        }
        if(x.rig)x.rig.spot.visible=false;
      }
      // Legacy rigs update first. Use their actual decision, including the plaza pair's
      // group anchor, so an individual cannot appear twice or lose both representations.
      if(dist>FAR)continue;
      if(!x&&(f.extra.hasDetail?.()??(dist<radius))){
        offer(f,f.extra.bot,q,dist,inView);continue;
      }
      S.center.set(q.x+ox,q.y+.7,q.z);if(!fr.intersectsSphere(S))continue;
      seated??=guestSeated(f,q);
      const lounge=guestLounge(q),seatRest=q.restSeat?q.rest:0;
      const M=x?x.M:f.M,hold=x||f;
      // Throttle: beyond SLOW the far matrix refreshes every third frame (positions are time-derived, so nothing drifts).
      const panic=q.panic&&!q.react,fold=panic&&!seated ? .56*q.duck : 0;
      const seat=q.restSeat?seatRest:q.seat??(seated?q.sit||1:fold);
      // A first frame back in view can be many metres from the last draw.
      const resume=panic ? hold.panicFrame!==frame-1 : hold.panicFrame!=null;
      if(panic||resume)hold.panicFrame=panic?frame:null;
      // Only hold a matrix across consecutive far draws. A culled or
      // detailed guest can travel metres before rejoining this batch.
      if(resume||q.seat!==undefined||q.react?.motion||f.extra?.framePose||dist<SLOW||(hold.tick=(hold.tick+1)%3)===0||hold.farFrame!==frame-1){
        const loungeBob=lounge*.034*Math.sin(time*1.6+(x?.a.ringIndex||0)*1.7);
        const bob=x?.planted&&x.cycle!==undefined
          ? .022*x.weight*Math.sin(2*Math.PI*x.cycle)**2
          : q.v ? .03*Math.abs(Math.sin(q.s*Math.PI*1.25)) : 0;
        const rigReaction=q.react?.motion||q.villageWalk&&q.react;
        const heading=rigReaction?q.h:x?x.h:q.h;
        Q.setFromAxisAngle(Y,heading);if(x?.a.wavePool&&x.a.fate==='swim'){
          const wet=q.paddle??(q.swim?1:0);
          Q.multiply(tilt.setFromAxisAngle(axis,.75*wet+.16*(q.ride||0)+.16*(q.leap||0)));
        }else if(q.swim)Q.multiply(QX);
        if(rigReaction){const [pitch,roll]=reactionLean(q,heading);Q.multiply(tilt.setFromAxisAngle(axis,pitch));Q.multiply(tilt.setFromAxisAngle(forward,roll))}
        else if(q.fall){const rel=q.fallYaw-heading,k=1.42*q.fall;Q.multiply(tilt.setFromAxisAngle(axis,Math.cos(rel)*k));Q.multiply(tilt.setFromAxisAngle(forward,-Math.sin(rel)*k))}
        if(q.seat!==undefined){
          Q.multiply(tilt.setFromAxisAngle(axis,.38*(q.stroke||0)-.14*q.seat));
          if(q.bank)Q.multiply(tilt.setFromAxisAngle(forward,-.48*q.bank));
        }
        if(lounge)Q.multiply(tilt.setFromAxisAngle(axis,-.68*lounge));
        if(q.care&&!q.react)Q.multiply(tilt.setFromAxisAngle(axis,.12*q.care));
        if(panic)Q.multiply(tilt.setFromAxisAngle(axis,.28*(q.flee?q.v:0)+(seated?.28:.47)*q.duck-.26*q.flinch));
        else if(q.run||x?.a.personality?.jog&&!q.react&&!q.returning)Q.multiply(tilt.setFromAxisAngle(axis,.11*Math.min(1,q.v)));
        if(q.react&&!rigReaction&&q.react.tilt)
          Q.multiply(tilt.setFromAxisAngle(q.react.kind==='brush'?forward:axis,q.react.tilt*(q.tiltScale??1)));
        const scale=q.restSeat||q.seat!==undefined||fold||q.sit?size.set(1,1-.28*seat,1):seated?SEAT:ONE;
        // Retain the junior's wider head-to-height ratio in the two shared batches.
        const junior=x?x.kid:f.extra.kid;
        if(junior)size.set(.915,scale.y*.83,.875);
        M.compose(P.set(q.x,q.y+(rigReaction?reactionRootY(q.react):bob+(q.skip||0)+loungeBob+.105*fold)+seatRest*(q.seatH-seatContact||0),q.z),Q,junior?size:scale);hold.matrixRev=(hold.matrixRev||0)+1;
      }
      hold.farFrame=frame;
      const stride=x?.planted&&x.cycle!==undefined?x.weight*(q.flee?Math.cos:Math.sin)(2*Math.PI*x.cycle):
        q.v?Math.sin(q.s*Math.PI*1.25)*q.v:
        (x?.a.wavePool&&x.a.fate==='swim'&&q.swim) ? .8*Math.sin(time*13) : 0;
      const reaction=q.react?.motion,guard=panic?Math.max(q.duck,q.flinch):0;
      const glance=!reaction&&x&&zone!=='palm'?(q.look||0)+(q.v?.12:.42)*Math.sin((time+gazeSeed)*.45*(gait?.look??1)+(gait?.phase??0)):0;
      const beat=reaction?3+reaction.brace:guard?6+guard:panic&&q.flee?stride-4:stride;
      const turnOrTuck=reaction?q.react.crouch:panic?2.67*fold:x&&zone!=='palm'?glance:f.extra?.role?(q.look||0):0;
      pose.setXYZW(k,(x?x.kid:f.extra.kid)?(x?.wardrobe?.[0]?1:2):cafeSeat?-1:0,lounge>.58?-seat:seat,beat,turnOrTuck);
      if(changedSlot(bodySlots,bodyRevs,k,M,hold.matrixRev)){accentMesh.setMatrixAt(k,M);darkMesh.setMatrixAt(k,M);bodyChanged=true}accentMesh.setColorAt(k,slotColor[i]);
      if(gear&&(f.dress||f.clip)){
        // The same accepted far slot: no detailed duplicates or offscreen uploads.
        if(changedSlot(gearSlots,gearRevs,kGear,M,hold.matrixRev)){gear.mesh.setMatrixAt(kGear,M);gearChanged=true}
        gear.pose.setXYZW(kGear,pose.getX(k),pose.getY(k),pose.getZ(k),pose.getW(k));
        gear.dress.setXY(kGear,f.dress,Number(f.clip));
        kGear++;
      }
      if(clothes&&f.outfit){
        if(changedSlot(clothesSlots,clothesRevs,kOutfit,M,hold.matrixRev)){clothes.mesh.setMatrixAt(kOutfit,M);clothesChanged=true}
        clothes.pose.setXYZW(kOutfit,pose.getX(k),pose.getY(k),pose.getZ(k),pose.getW(k));
        clothes.selection.setXYZW(kOutfit,...f.outfit);kOutfit++;
      }
      if(x?.bowHat)hats.far(M,Math.abs(pose.getY(k)),reaction||guard?0:pose.getW(k));
      k++;
    }
    hats?.flush();
    for(const f of previous)if(!picks.includes(f))f.bot.cast(false);
    previous.length=0;
    for(const f of picks){f.bot.cast(true);previous.push(f)}
    if(proxies){
      for(const f of candidates){
        const detailed=f.bot?.casting;
        if(detailed&&shadowCamera){
          const v=f.shadow;
          projected.set(v.x+ox,v.y,v.z).project(shadowCamera);
          if(Math.max(Math.abs(projected.x),Math.abs(projected.y))<.8)continue;
        }
        proxies.add(f,detailed);
      }
      proxies.flush();crowdStats.proxies=proxies.batch.count;
    }
    accentMesh.count=darkMesh.count=k;
    if(gear){
      gear.mesh.count=kGear;
      if(kGear){
        if(gearChanged||kGear!==gearCount)uploadGuestPrefix(gear.mesh.instanceMatrix,kGear);
        uploadGuestPrefix(gear.pose,kGear);
        uploadStaticGuestPrefix(gear.dress,kGear);
      }
      gearCount=kGear;
    }
    if(clothes){
      clothes.mesh.count=kOutfit;
      if(kOutfit){if(clothesChanged||kOutfit!==clothesCount)uploadGuestPrefix(clothes.mesh.instanceMatrix,kOutfit);uploadGuestPrefix(clothes.pose,kOutfit);uploadStaticGuestPrefix(clothes.selection,kOutfit)}clothesCount=kOutfit;
    }
    if(k){uploadGuestPrefix(pose,k);if(bodyChanged||k!==bodyCount){uploadGuestPrefix(accentMesh.instanceMatrix,k);uploadGuestPrefix(darkMesh.instanceMatrix,k)}uploadStaticGuestPrefix(accentMesh.instanceColor,k)}bodyCount=k;
    // Read-only handle for checks and cost sampling.
    crowdStats.near=near;crowdStats.far=k;crowdStats.rigs=built;
  };
}
export const crowdStats=globalThis.crowdStats={near:0,far:0,rigs:0};
