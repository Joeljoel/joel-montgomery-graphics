// Works-local scenery. The old deck rail becomes the back rail of the wider run.
// The kit swaps its own stand-ins independently of everything built here.
import * as T from './vendor/three.module.min.js';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {group,part,box,rod,bake} from './models.js?v=0.1582.0-dev';

const ink=0x142333,blue=0x245069,paint=0x167d87,steel=0x95acb6,edge=0xffbd22,slot=0x091421;
const pi=Math.PI,clamp=T.MathUtils.clamp;
function finish(g,metalness=.35,roughness=.52){
  const mesh=bake(g);
  mesh.material=new T.MeshStandardMaterial({vertexColors:true,metalness,roughness});
  mesh.castShadow=false;
  return mesh;
}
function shell(g,c,x,y,z,w,h,d,r=.05){
  return part(g,new RoundedBoxGeometry(w,h,d,1,r),c,x,y,z);
}
function panelTexture(message,color){
  const canvas=document.createElement('canvas');
  canvas.width=384;canvas.height=160;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#071821';ctx.fillRect(0,0,384,160);
  ctx.fillStyle=color;
  for(let i=0;i<25;i++)ctx.fillRect(12+14.5*i,9,11,7);
  if(message){
    const last=message.lastIndexOf(' ');
    ctx.textAlign='center';ctx.font='bold 36px sans-serif';
    ctx.fillStyle='#fff8dc';ctx.fillText(message.slice(0,last),192,62,362);
    ctx.font='900 74px sans-serif';ctx.fillStyle=color;ctx.fillText(message.slice(last+1),192,136,356);
  }else{
    for(let i=0;i<24;i++)ctx.fillRect(14+i*15,125-22*Math.sin(i*.37),10,9);
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  map.name=message;return map;
}
function screen(g,map,x,y,z,w,h){
  const m=part(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}),x,y,z);
  m.castShadow=m.receiveShadow=false;return m;
}

function consoles(live,w){
  const maps=[panelTexture('','#64e6db'),panelTexture('COOLANT PRESSURE RISING','#ffbd34'),
    panelTexture('COOLANT PRESSURE CRITICAL','#ff5140')];
  const lamp=new T.MeshBasicMaterial({toneMapped:false}),monitors=[];
  // Both face east. One is bolted to the second leaf. The other is
  // entirely beyond the first jamb, between the jamb and the stair.
  function bay(z,width){
    const g=group(live,145.12,22.91,z);g.rotation.y=pi/2;
    const chassis=group(g);
    shell(chassis,blue,0,0,.13,width,2.66,.32,.105);
    shell(chassis,ink,0,.31,.303,width-.2,1.55,.13);
    shell(chassis,steel,0,1.22,.24,width+.06,.12,.52);
    const shelf=shell(chassis,paint,0,-.75,.36,width-.06,.44,.5);
    shelf.rotation.x=-.31;
    for(const s of [-1,1]){
      box(chassis,steel,s*(width/2-.09),-.99,.27,.09,.64,.24);
      box(chassis,slot,s*width*.25,-1.16,.295,width*.36,.14,.025);
      for(let i=0;i<3;i++){
        const x=s*(.18+i*.305);
        const key=rod(chassis,i===0?edge:steel,x,-.72,.64,.082,.081);
        key.rotation.x=pi/2-.31;
      }
      box(chassis,slot,s*(width/2-.25),1.21,.502,.3,.06,.02);
    }
    finish(chassis);
    const display=screen(g,maps[0],0,.31,.372,width-.39,1.27);
    monitors.push(display);
    const lens=part(g,new RoundedBoxGeometry(width*.56,.13,.105,1,.04),lamp,0,1.22,.51);
    lens.castShadow=lens.receiveShadow=false;
    return g;
  }
  const leaf=bay(-10.96,2.86),fixed=bay(-19.12,3.1);
  leaf.name='Transfer leaf controls';fixed.name='Pressure station';
  let stage=-1;
  return time=>{
    const b=w.breach,level=b.frozen||w.online?0:b.torn?2:b.gateOpen?1:0;
    leaf.visible=!b.torn;
    if(stage!==level){
      for(const m of monitors)m.material.map=maps[level];
      stage=level;
    }
    // Warning severity is selected only by the two real fracture flags.
    const alarm=level;
    lamp.color.setHex(!alarm?0x49eada:level===1?edge:0xff2616);
    const glow=alarm?.74+.26*Math.sin(time*(level===1?7:11)):1;
    lamp.color.multiplyScalar(glow);
    for(const m of monitors)m.material.color.setScalar(.78+.22*glow);
  };
}

function access(live,d,R){
  const g=group(live),dz=d.works.site.dz;
  g.name='Filter service stair and deck';
  for(const b of R.steps){
    const x=R.entry,z=b.z-dz,w=b.w,h=b.h-20;
    // Recessed door, folded corner skids, lifting pockets and a bright nosing.
    shell(g,blue,x,20+h/2,z,w-.11,h-.04,b.d-.04,.065);
    for(const s of [-1,1]){
      box(g,steel,x+s*(w/2-.08),20+h/2,z,.15,h-.06,b.d-.02);
      for(let i=0;i<Math.floor(h/.95);i++){
        box(g,ink,x+s*(w/2-.001),20.48+i*.95,z,.02,.72,.96);
        box(g,paint,x+s*(w/2+.008),20.48+i*.95,z,.02,.61,.85);
      }
      box(g,slot,x+s*.87,b.h-.43,z+.596,.69,.26,.043);
      box(g,steel,x+s*.87,b.h-.48,z+.63,.44,.064,.07);
    }
    box(g,steel,x,b.h-.078,z,w,.15,b.d);
    box(g,edge,x,b.h-.07,z+.61,w,.112,.036);
    for(let k=-2;k<=2;k++)box(g,ink,x,b.h+.002,z+k*.183,w-.48,.01,.044);
  }
  const c=R.deck,mid=c.x-d.origin-d.works.site.dx;
  box(g,blue,mid,R.y-.144,c.z-dz,c.w,.208,c.d);
  for(let i=0;i<14;i++){
    const x=mid-c.w/2+(i+.5)*c.w/14;
    box(g,steel,x,R.y-.044,c.z-dz,c.w/14-.035,.088,c.d);
    for(let j=-3;j<=3;j++)box(g,ink,x+j*.25,R.y+.002,c.z-dz,.094,.009,c.d-.56);
    if(i%2){
      box(g,ink,x,R.y-.23,c.z-dz,.16,.26,c.d);
      box(g,blue,x,R.y-1.1,R.z-.72,.18,.17,4.66).rotation.x=-.34;
    }
  }
  // Leave the entry and launch clear. Keep the near curb below Joelbot's feet.
  box(g,edge,160,R.y-.07,R.front,20,.16,.07);
  for(let i=0;i<40;i++)box(g,ink,150.3+i*.5,R.y-.07,R.front+.04,.18,.16,.02).rotation.z=.36;
  finish(g);
}

function button(live,R){
  const boxGroup=group(live,R.button,R.y,R.back+.26);
  boxGroup.name='Coolant access switch';
  const housing=group(boxGroup);
  shell(housing,blue,0,1.43,0,1.63,2.86,.33,.1);
  shell(housing,ink,0,2.29,.09,2.92,1.28,.26,.065);
  for(const [r,z,c] of [[.77,.18,ink],[.704,.25,edge],[.607,.317,steel],[.53,.37,slot]])
    rod(housing,c,0,.91,z,r,.102).rotation.x=pi/2;
  finish(housing,.48,.41);
  const label='UNLOCK COOLANT ACCESS';
  screen(boxGroup,panelTexture(label,'#ffdc6c'),0,2.29,.226,2.74,1.13).name=label;
  const red=new T.MeshStandardMaterial({color:0xff1510,roughness:.23,metalness:.11,emissive:0xc40000});
  const cap=part(boxGroup,new T.CylinderGeometry(.454,.497,.31,32),red,0,.91,.52);
  cap.rotation.x=pi/2;cap.castShadow=false;
  const lens=part(cap,new T.SphereGeometry(.45,24,8,0,2*pi,0,pi/2),red,0,.15,0);
  lens.scale.y=.26;lens.castShadow=false;
  const indicators=R.posts.map((_,i)=>{
    const l=box(boxGroup,new T.MeshBasicMaterial(),(i-1.5)*.38,1.59,.29,.28,.071,.05);
    l.castShadow=false;return l;
  });
  return (a,b,time)=>{
    const pressed=b.access?1:a.state==='unlock'?T.MathUtils.smoothstep(a.t,.23,.31):0;
    cap.position.z=.55-.26*pressed;
    red.emissiveIntensity=pressed?.12:b.encounter.waiting?.28:.8+.19*Math.sin(time*7);
    for(let i=0;i<4;i++)indicators[i].material.color.setHex(b.arrivals[i].dead?0x4bffda:0xff5c17);
  };
}

function shutter(live,f,z){
  const station=group(live,f.pipeZ,20,z-f.pipeX);
  station.name='Coolant shutter';
  const leaves=[-1,1].map(s=>{
    const g=group(station);
    box(g,ink,s*.78,.187,0,1.56,.134,3.14);
    for(let k=0;k<10;k++)box(g,steel,s*.8,.269,k*.306-1.38,1.46,.046,.15);
    for(const v of [-1,1])box(g,blue,s*.78,.265,v*1.52,1.56,.09,.12);
    box(g,edge,s*.095,.275,0,.18,.066,3.14);
    for(let j=-4;j<=4;j++)box(g,ink,s*.095,.311,j*.33,.2,.017,.145).rotation.y=s*.39;
    finish(g,.64,.39);
    return g;
  });
  return u=>{
    station.visible=u<1;
    for(let i=0;i<2;i++){
      const g=leaves[i];
      g.position.x=(2*i-1)*1.69*u;
      g.position.y=-.36*T.MathUtils.smoothstep(u,.64,1);
    }
  };
}

function warnings(live,R,ZC){
  // A segmented version of the service bay marker. Fit to the locked radius
  // once per sweep, with each dash tangent to the same pad-space arc.
  const hot=new T.MeshBasicMaterial({color:0xff5529,toneMapped:false});
  const band=new T.InstancedMesh(new T.BoxGeometry(),hot,25),stamp=new T.Object3D();
  band.name='Claw sweep';band.frustumCulled=false;live.add(band);
  const strike=group(live);strike.name='Wall punch';
  const strip=box(strike,hot,0,.018,0,2.32,.028,2.76);
  const count=box(strike,new T.MeshBasicMaterial({color:0xffedab}),0,.038,0,2.32,.015,.14);
  strip.castShadow=count.castShadow=false;
  const scar=group(live);scar.name='Wall contact';
  for(let i=0;i<8;i++){
    const a=i*pi/4;
    box(scar,i%2?steel:ink,.69*Math.cos(a),.69*Math.sin(a),.04,.79,.083,.1).rotation.z=a;
  }
  finish(scar);
  let last=null;
  return a=>{
    const j=a.rail.hit,k=a.sweep;
    band.visible=!!k&&a.t<1.46;
    if(k&&k!==last){
      last=k;
      const b=a.st.boss;
      for(let i=0;i<25;i++){
        const h=k.angle+k.arc*(i/12-1);
        stamp.position.set(b.z+Math.cos(h)*k.radius,20.33,ZC-b.x-Math.sin(h)*k.radius);
        stamp.rotation.y=h;stamp.scale.set(2.08,.018,.056*k.radius);
        stamp.updateMatrix();band.setMatrixAt(i,stamp.matrix);
      }
      band.instanceMatrix.needsUpdate=true;
    }
    strike.visible=!!j&&!j.struck;scar.visible=!!j?.struck&&j.t<1.62;
    if(j){
      strike.position.set(j.x,R.y,R.z);scar.position.set(j.x,R.y+.91,R.wall+.05);
      count.scale.x=2*j.radius*(1-.95*T.MathUtils.smoothstep(j.t,0,.94));
    }
  };
}

export function crawlerGallery(live,d){
  const w=d.works,b=w.breach,a=w.chase.arena,R=w.arena413.route;
  const room=group(live);room.name='Crawler service gallery';
  access(room,d,R);
  const pressure=consoles(room,w),press=button(room,R),slide=shutter(room,a.st.end,b.finale.ZC);
  const cues=warnings(room,R,b.finale.ZC);
  return time=>{
    pressure(time);press(a,b,time);slide(a.rail.grate);cues(a);
  };
}

// Positive X is always screen right on the north run. Keep the boom
// north of the x152 post. Orbit into this bearing before extending the
// arm, so a rear-facing approach cannot interpolate through Joelbot.
const eye=new T.Vector3(),aim=new T.Vector3(),prior=new T.Quaternion();
const ease=(t,start,duration)=>T.MathUtils.smoothstep(t,start,start+duration);
export function galleryCamera(camera,d,p,a){
  const r=a.rail;
  if(!r.blend)return;
  const w=d.works,R=w.arena413.route,ox=d.origin+w.site.dx,oz=w.site.dz;
  const t=a.state==='unlock'?a.t:0,k=ease(r.blend,0,1),c=camera.position;
  const tall=clamp(1.12-camera.aspect,0,.7);
  const x=p.x-ox,lead=clamp((R.button-2-x)*.32,-.55,1.42)*(1-tall);
  const y=R.y+1.05+clamp(p.y-R.y,0,3)*.52;
  eye.set(ox+x+lead,y+1.35,oz-22.92);
  aim.set(ox+x+lead,y,oz+R.z);
  if(t>0){
    // Look exchange across the arena, cut in on the two leaves, then
    // follow the jump and hand the original boom its exact pose back.
    if(t>=.34&&t<1.24){
      // In portrait, look further along their eyeline. Bisect the two
      // bearings instead of centering the nearer, larger silhouette.
      const push=ease(t,.34,.9),boss=a.st.boss;
      const ex=clamp(r.shotX+6.7-13*tall,154.8,169);
      const ez=-10.05-.53*push;
      eye.set(ox+ex,27.86-.26*push,oz+ez);
      const left=Math.atan2(boss.z-ex,ez-w.breach.finale.ZC+boss.x);
      const right=Math.atan2(x-ex,ez-R.z);
      const h=(left+right)/2;
      aim.set(eye.x+13*Math.sin(h),26,eye.z-13*Math.cos(h));
    }else if(t>=1.24&&t<2.13){
      const f=a.st.end;
      aim.set(ox+f.pipeZ,20.18,oz+w.breach.finale.ZC-f.pipeX);
      eye.copy(aim);eye.y+=5.82;eye.z+=3.92-.45*ease(t,1.24,.89);
    }else if(t>=2.13){
      const u=ease(t,2.21,1.17);
      eye.set(ox+164.1+8.8*u,30.14-6.85*u,oz-16.15);
      aim.set(p.x,p.y+.76,p.z);
    }
  }
  prior.copy(camera.quaternion);
  if(k<1){
    const dx=c.x-p.x,dz=c.z-p.z,from=Math.atan2(dx,dz),to=Math.atan2(eye.x-p.x,eye.z-p.z);
    const h=from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*k;
    const length=T.MathUtils.lerp(Math.hypot(dx,dz),Math.hypot(eye.x-p.x,eye.z-p.z),k);
    const bounds=w.arena413.camera;
    c.set(clamp(p.x+length*Math.sin(h),bounds.x0+.45,bounds.x1-.45),
      T.MathUtils.lerp(c.y,eye.y,k),clamp(p.z+length*Math.cos(h),bounds.z0+.44,bounds.z1-.44));
  }else c.copy(eye);
  camera.lookAt(aim);
  // Only blend the small normal-camera aim offset, not a second yaw orbit.
  if(k<1&&!t)camera.quaternion.slerp(prior,1-ease(k,0,.45));
  if(t&&k<1)camera.quaternion.slerp(prior,1-k);
  const fov=49+32*tall;
  camera.fov+=(fov-camera.fov)*k;
  if(camera.view?.enabled)camera.view.offsetY*=1-k;
  camera.updateProjectionMatrix();
}
