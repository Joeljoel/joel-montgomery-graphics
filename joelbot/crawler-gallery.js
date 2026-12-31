// Service gallery, drawn from the same slabs and quarter circle as collision.
import * as T from './vendor/three.module.min.js';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {group,part,box,rod,bake} from './models.js?v=0.1615.0-dev';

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
  finish(g);
}

// Local +X along each run, +Z into the room. The removable cassette is
// split into three hinged-looking strips. Even its rear guard falls away.
function decking(room,d,R){
  const fixed=group(room),pieces=[],width=R.far-R.lip;
  function strip(parent,x,z,w,depth,east,loose=-1){
    const g=group(parent,x,R.y,z);
    if(east)g.rotation.y=-pi/2;
    const front=depth/2,back=-front+.28,n=Math.ceil(w/1.62);
    box(g,blue,0,-.156,0,w,.18,depth);
    for(let i=0;i<n;i++){
      const l=w/n,u=-w/2+l*(i+.5);
      box(g,steel,u,-.048,0,l-.023,.092,depth-.04);
      for(let k=0;k<7;k++)box(g,ink,u+(k-3)*l/8,-.001,0,.074,.002,depth-.62);
      for(const v of [-1,1])box(g,blue,u+v*(l/2-.11),-.014,front-.14,.077,.028,.09);
      if(loose<0&&i%2===0){
        box(g,ink,u,-.27,0,.17,.26,depth);
        box(g,blue,u,-1.04,-.19,.16,.17,depth-.3).rotation.x=-.31;
      }
    }
    box(g,edge,0,-.094,front-.026,w,.176,.052);
    const marks=Math.floor(w/.46);
    for(let i=0;i<marks;i++)
      box(g,ink,w*((i+.5)/marks-.5),-.099,front+.004,.19,.142,.012).rotation.z=.39;
    // Folded toe board, bolted stanchions and a double return rail.
    box(g,ink,0,.079,back,w,.16,.12);
    for(const h of [.56,1.09])box(g,edge,0,h,back,w,.073,.073);
    for(let i=0;i<=n;i++){
      const u=(w-.18)*(i/n-.5);
      box(g,edge,u,.54,back,.066,1.1,.066);
      box(g,blue,u,.11,back,.145,.22,.17);
    }
    if(loose>=0){
      for(const v of [-1,1])box(g,edge,v*(w/2-.061),-.012,0,.088,.024,depth-.02);
      pieces.push({g,x,z});
    }
    finish(g,.55,.47);
    return g;
  }
  const ox=d.origin+d.works.site.dx,oz=d.works.site.dz;
  for(const c of d.works.arena413.catwalks){
    const x=c.x-ox,z=c.z-oz;
    if(c===R.span){
      for(let i=0;i<3;i++)strip(room,x+(i-1)*width/3,z,width/3,c.d,false,i).name='Breakaway grating '+i;
    }else{
      const east=z>R.front;
      strip(fixed,x,z,east?c.d:c.w,east?c.w:c.d,east);
    }
  }
  // Painted edge of each surviving sill and inset road studs through the turn.
  const trim=group(fixed);
  for(const [x,v] of [[R.lip,-1],[R.far,1]]){
    box(trim,edge,x+.084*v,R.y-.11,(R.front+R.back)/2,.168,.23,R.front-R.back);
    for(let i=0;i<6;i++)box(trim,ink,x+.08*v,R.y-.085,R.front-.35-i*.83,.17,.19,.36);
    box(trim,blue,x+.19*v,R.y-.39,R.front-.15,.38,.36,.19);
  }
  for(let i=0;i<=16;i++){
    const q=R.at(R.turn-1.5+i*.6);
    for(const side of [-1,1])
      box(trim,side<0?paint:edge,q.x-q.tz*1.26*side,R.y+.004,q.z+q.tx*1.26*side,
        .27,.01,.085).rotation.y=-q.h;
  }
  // Close the outer corner and the end of the return by the switch.
  const back=R.back+.28,right=R.outer-.28;
  for(const h of [.56,1.09]){
    box(trim,edge,right,R.y+h,(back+R.front)/2,.073,.073,R.front-back);
    box(trim,edge,(R.inner+right)/2,R.y+h,R.end-.06,right-R.inner,.073,.073);
  }
  for(let i=0;i<4;i++){
    box(trim,edge,right,R.y+.54,back+(R.front-back)*i/4,.075,1.1,.075);
    box(trim,edge,R.inner+.09+(right-R.inner-.09)*i/3,R.y+.54,R.end-.06,.075,1.1,.075);
  }
  finish(trim);
  // Bent offcuts settle flat on the floor, well clear of the rear tank.
  const scrap=group(room,(R.lip+R.far)/2,20.04,R.z+.57);
  scrap.name='Fallen deck steel';
  for(let i=0;i<13;i++){
    const u=Math.sin(i*41),v=Math.cos(i*29);
    const bar=box(scrap,[edge,steel,ink,paint][i%4],u*1.66,.026+.006*i,v*1.27,
      .34+(i%4)*.21,.045,.08+(i%3)*.12);
    bar.rotation.set(.09,u*2.3,.044);
  }
  finish(scrap);
  const sparks=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0xffc056}),22);
  sparks.frustumCulled=false;room.add(sparks);
  const stamp=new T.Object3D();
  return r=>{
    const gone=R.span.broken,t=r.debris;
    scrap.visible=gone&&t>.78;
    pieces.forEach(({g,x,z},i)=>{
      g.visible=!gone||t<1.41;
      if(!g.visible)return;
      // The centre tears out first. Let the two tails roll and
      // settle the grating parallel to the floor before the small bounce.
      const age=gone?t:0,down=i===1?2:.4;
      const fall=(Math.sqrt(down*down+42*(R.y-20.31))-down)/21;
      const u=Math.min(age,fall),bounce=age-u,arc=Math.sin(pi*u/fall);
      g.position.set(x+(i-1)*.83*u,R.y-down*u-10.5*u*u+Math.max(0,bounce*(3.1-10.5*bounce)),
        z+u*(2.1+.38*i));
      g.rotation.set((i%2?1:-1)*arc*.49,u*(1-i)*.52,(i-1)*arc*1.09);
      g.scale.setScalar(1-ease(gone?t:0,.91,.5));
    });
    sparks.visible=gone&&t<.46;
    if(sparks.visible){
      for(let i=0;i<sparks.count;i++){
        const a=i*2.4,l=t*(2+i%6);
        stamp.position.set(scrap.position.x+Math.sin(a)*l,R.y+.08+(2+i%5)*t-10.5*t*t,R.z+Math.cos(a)*l);
        stamp.rotation.set(a,t*8,a+2*t);stamp.scale.set(.05,.23*(1-t/.46),.05);
        stamp.updateMatrix();sparks.setMatrixAt(i,stamp.matrix);
      }
      sparks.instanceMatrix.needsUpdate=true;
    }
  };
}

function button(live,R){
  const boxGroup=group(live,R.outer-.26,R.y,R.button);
  boxGroup.rotation.y=-pi/2;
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
      strike.rotation.y=scar.rotation.y=j.east?-pi/2:0;
      strike.position.set(j.x,R.y,j.z);
      scar.position.set(j.east?R.outer-.17:j.x,R.y+.91,j.east?j.z:R.wall+.05);
      count.scale.x=2*j.radius*(1-.95*T.MathUtils.smoothstep(j.t,0,.94));
    }
  };
}

export function crawlerGallery(live,d){
  const w=d.works,b=w.breach,a=w.chase.arena,R=w.arena413.route;
  const room=group(live);room.name='Crawler service gallery';
  access(room,d,R);
  const steelwork=decking(room,d,R);
  const pressure=consoles(room,w),press=button(room,R),slide=shutter(room,a.st.end,b.finale.ZC);
  const cues=warnings(room,R,b.finale.ZC);
  return time=>{
    steelwork(a.rail);pressure(time);press(a,b,time);slide(a.rail.grate);cues(a);
  };
}

// Sweep the lens over a slightly longer interval than the boots. Taking
// the same path backwards reproduces the same composition without a latch.
const eye=new T.Vector3(),aim=new T.Vector3(),prior=new T.Quaternion();
const up=new T.Vector3(0,1,0),turn=new T.Quaternion();
const ease=(t,start,duration)=>T.MathUtils.smoothstep(t,start,start+duration);
export function galleryCamera(camera,d,p,a){
  const r=a.rail;
  if(!r.blend)return;
  const w=d.works,R=w.arena413.route,ox=d.origin+w.site.dx,oz=w.site.dz;
  const t=a.state==='unlock'?a.t:0,k=ease(r.blend,0,1),c=camera.position;
  const tall=clamp(1.12-camera.aspect,0,.7),s=r.path.s;
  const approach=ease(s,R.far,5.5),station=ease(s,R.distance(R.east,R.button)-5.4,5.4);
  const h=pi/2*ease(s,R.turn-2.65,R.south-R.turn+5.3),tx=Math.cos(h),tz=Math.sin(h);
  // Clear the x152 post before extending into the room. Widen the
  // short lens too. Fade the look-ahead as we reach the south return.
  const room=ease(s,150.8,3.6),distance=6.32+6.48*room-1.35*approach-1.82*station;
  const lead=(2.12+.66*room)*(1-.66*tall)*(1-ease(s,R.distance(R.east,R.button)-6,6));
  const rise=clamp(p.y-R.y,-3,3);
  aim.set(p.x+lead*tx,R.y+.38-.86*room+.38*approach+.72*station+rise*.58,p.z+lead*tz);
  eye.set(aim.x-distance*tz,30.62+room+Math.min(.44,rise*.24),aim.z+distance*tx);
  // Sight down the open bay during a miss. A forward lead here can put
  // the far sill between the lens and a falling visor for several frames.
  if(!r.on&&s>R.lip&&s<R.far){
    const fall=ease(-rise,.15,.94);
    eye.x+=(R.span.x-eye.x)*fall;
    eye.y+=rise*fall;
    aim.x+=(p.x-aim.x)*fall;
    aim.y+=(p.y+.72-aim.y)*fall;
  }
  let fov=68-8*room-3.5*approach;
  if(t>0){
    // Three authored beats between the side view and the follow boom.
    if(t>=.34&&t<1.24){
      const push=ease(t,.34,.9),boss=a.st.boss;
      eye.set(ox+159.6+1.2*push,30.58,oz-29.3);
      const left=Math.atan2(ox+boss.z-eye.x,oz+w.breach.finale.ZC-boss.x-eye.z);
      const right=Math.atan2(p.x-eye.x,p.z-eye.z);
      const bearing=(left+right)/2;
      aim.set(eye.x+14*Math.sin(bearing),26,eye.z+14*Math.cos(bearing));
      fov=47;
    }else if(t>=1.24&&t<2.13){
      const f=a.st.end;
      aim.set(ox+f.pipeZ,20.18,oz+w.breach.finale.ZC-f.pipeX);
      eye.copy(aim);eye.y+=5.82;eye.z+=3.92-.45*ease(t,1.24,.89);
      fov=49;
    }else if(t>=2.13){
      const u=ease(t,2.21,1.17);
      eye.set(ox+161.54+1.2*u,30.62-6.36*u,oz-10.86-2.1*u);
      aim.set(p.x,p.y+.76,p.z);
    }
  }
  if(k<1){
    // Orbit the actual incoming boom. Carry its aim offset in the same
    // rotated frame so an opposite approach never looks through the hero.
    const dx=c.x-p.x,dz=c.z-p.z,from=Math.atan2(dx,dz),to=Math.atan2(eye.x-p.x,eye.z-p.z);
    const delta=Math.atan2(Math.sin(to-from),Math.cos(to-from))*k;
    const length=T.MathUtils.lerp(Math.hypot(dx,dz),Math.hypot(eye.x-p.x,eye.z-p.z),k);
    const bounds=w.arena413.camera;
    c.set(clamp(p.x+length*Math.sin(from+delta),bounds.x0+.45,bounds.x1-.45),
      T.MathUtils.lerp(c.y,eye.y,k),clamp(p.z+length*Math.cos(from+delta),bounds.z0+.44,bounds.z1-.44));
    prior.copy(camera.quaternion).premultiply(turn.setFromAxisAngle(up,delta));
  }else c.copy(eye);
  camera.lookAt(aim);
  if(k<1)camera.quaternion.slerp(prior,1-k);
  const lens=Math.max(fov,2*Math.atan(.54/camera.aspect)*180/pi);
  camera.fov+=(lens-camera.fov)*k;
  if(camera.view?.enabled)camera.view.offsetY*=1-k;
  camera.updateProjectionMatrix();
}
