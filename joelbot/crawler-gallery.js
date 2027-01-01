// Service gallery, drawn from the same slabs and quarter circle as collision.
import * as T from './vendor/three.module.min.js';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {group,part,box,rod,bake} from './models.js?v=0.1690.0-dev';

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
    for(const h of [.56,1.09]){
      if(!east)box(g,edge,0,h,back,w,.073,.073);
      else for(const s of [-1,1]){
        const end=s*w/2,start=R.arm.z-z+s*1.76;
        box(g,edge,(start+end)/2,h,back,Math.abs(end-start),.073,.073);
      }
    }
    for(let i=0;i<=n;i++){
      const u=(w-.18)*(i/n-.5);
      if(east&&Math.abs(z+u-R.arm.z)<1.82)continue;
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
      // The severed plates take the blow with the claw before free fall.
      // Recompute touchdown so the extra travel ends at the same floor.
      const impulse=i===1?3.22:2.96;
      const drop=impulse*(1-(1-Math.min(age/.16,1))**2.45);
      const fall=(Math.sqrt(down*down+42*(R.y-20.31-impulse))-down)/21;
      const u=Math.min(age,fall),bounce=age-u,arc=Math.sin(pi*u/fall);
      g.position.set(x+(i-1)*.83*u,R.y-drop-down*u-10.5*u*u+Math.max(0,bounce*(3.1-10.5*bounce)),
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

// East switchgear. Local X runs along the wall and +Z points towards
// the aisle. The enclosure takes the place of one bay of rear guard.
function switchgear(room,R){
  const g=group(room,R.outer-.12,R.y,R.arm.z);
  g.rotation.y=-pi/2;g.name='East bus coupler';
  const frame=group(g),bare=group(g),live=group(g),wreck=group(g);
  const ivory=0xe0e3cb,teal=0x12838a,copper=0xe48043,alloy=0xb9ced1;
  const pipe=(p,c,points,r)=>part(p,new T.TubeGeometry(
    new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),points.length*3,r,8,false),c);
  const disc=(p,c,x,y,z,r,h)=>{rod(p,c,x,y,z,r,h).rotation.x=pi/2};
  // Folded gland tray, projecting jambs and a cast instrument hood.
  shell(frame,ink,0,1.44,.17,3.48,2.87,.34,.09);
  box(frame,slot,0,1,.34,3,1.85,.04);
  shell(frame,teal,0,2.37,.54,3.19,.98,.68,.085);
  shell(frame,ink,0,2.39,.89,2.95,.77,.07,.04);
  shell(bare,alloy,0,2.89,.5,3.58,.13,.98,.05);
  for(const s of [-1,1]){
    shell(frame,ivory,1.6*s,1.44,.5,.23,2.83,.79);
    box(bare,steel,1.79*s,.59,.16,.18,1.16,.17);
    for(const y of [.28,1.58,2.62])disc(bare,ink,1.6*s,y,.905,.046,.035);
    // Weatherproof trunking up into the overhead bus. Clamp both
    // conduits to the same saddle. Feed the outboard louvred boxes.
    const run=s<0?6.15:4.55;
    for(let i=0;i<2;i++){
      const x=.79+i*.37,h=3.64+i*.32;
      pipe(bare,i?steel:copper,[[x*s,2.93,.31],[x*s,h-.28,.31],
        [(x+.09)*s,h-.08,.31],[(x+.31)*s,h,.31],[(run-.34)*s,h,.31],
        [(run-.1)*s,h-.09,.31],[run*s,h-.33,.31],[run*s,2.83,.31]],.089);
      rod(bare,ink,x*s,3.03,.31,.132,.18);
    }
    for(const u of [1.98,run-1.21]){
      box(frame,blue,u*s,2.49,.061,.23,4.88,.12);
      box(bare,alloy,u*s,3.79,.25,.14,.91,.44);
      for(const h of [3.43,4.15])disc(bare,ink,u*s,h,.48,.044,.03);
    }
    shell(frame,blue,run*s,2.26,.24,1.52,1.38,.49,.092);
    box(frame,slot,run*s,2.23,.495,1.3,1.02,.05);
    for(let i=0;i<6;i++)box(bare,steel,run*s,1.83+i*.16,.56,1.22,.055,.17).rotation.x=.42;
    box(frame,teal,run*s,2.87,.49,1.41,.093,.08);
    // Rim, recessed enamel dial, overload sector and needle.
    const x=.99*s;
    disc(bare,steel,x,2.39,.944,.335,.08);
    disc(frame,slot,x,2.39,.989,.296,.03);
    disc(frame,ivory,x,2.39,1.009,.262,.022);
    for(let i=-4;i<=4;i++){
      const a=i*.49;
      box(frame,i>2?0xc44824:ink,x+.207*Math.sin(a),2.39+.207*Math.cos(a),1.027,.021,.057,.012).rotation.z=-a;
    }
    box(frame,ink,x+.05*s,2.45,1.037,.033,.215,.021).rotation.z=-s*.69;
    disc(frame,ink,x,2.39,1.04,.045,.026);
    // Two leaves shear along the breaker catches. The inner edges
    // concertina into the box, leaving the upper hinge on each side.
    const leaf=group(live);
    shell(leaf,ivory,s*.743,.993,.813,1.45,1.74,.125,.041);
    box(leaf,teal,s*.743,1.64,.885,1.44,.165,.03);
    for(let i=0;i<4;i++)box(leaf,blue,s*.81,.31+i*.095,.887,.87,.039,.035);
    shell(leaf,ink,s*.49,1.089,.9,.54,.68,.085);
    box(leaf,copper,s*.49,1.13,.982,.32,.164,.132).rotation.x=-.33;
    for(const h of [.46,1.55])rod(bare,steel,1.47*s,h,.881,.063,.31);
    const pivot=group(wreck,1.465*s,1.55,.86);
    const bent=group(pivot);
    // Crimped folds with alternating exposed metal returns.
    let u=0,v=0;
    for(const [i,a] of [.24,1.48,2.48,1.35].entries()){
      const du=.088*Math.cos(a),dv=.088*Math.sin(a);
      const plate=box(bent,i===2?steel:ivory,-s*(u+du),-.54+.046*i,-v-dv,.181,1.72-.14*i,.075);
      plate.rotation.y=-s*a;u+=2*du;v+=2*dv;
    }
    finish(bent);
    // The bent bus strap catches the hook behind the torn face.
    box(wreck,copper,.13*s,.76,.636,.165,.73,.405).rotation.z=s*.13;
    box(wreck,ink,.146*s,1.088,.63,.209,.128,.42);
    for(let i=0;i<3;i++){
      const a=s*(.28+i*.33),b=s*(.1+i*.28);
      rod(wreck,copper,a,1.35,.472,.054,.77);
      for(const h of [1.58,1.13])box(wreck,blue,a,h,.455,.21,.144,.19);
      pipe(wreck,[copper,teal,alloy][i],[[a,1.09,.48],[a,.89,.65],[b,.75,.7],
        [b+.11*s,.51+.08*i,.83],[b-.12*s,.29+i*.15,.94]],.036);
    }
  }
  for(let i=-2;i<=2;i++){
    box(frame,steel,.207*i,2.39,.965,.166,.51,.093);
    box(frame,slot,.207*i,2.37,1.03,.115,.23,.08);
    box(frame,copper,.207*i,2.45,1.08,.137,.108,.075);
  }
  finish(frame,.26,.54);finish(bare,.68,.34);
  for(const leaf of live.children)finish(leaf,.29,.43);
  finish(wreck,.47,.47);
  const lamps=box(g,new T.MeshBasicMaterial({color:0x71ffe5}),0,2.74,.949,1.18,.048,.03);
  lamps.castShadow=false;
  // One bounded fan of hot metal and blue-white arc filaments. All
  // matrices use simulation age so pause, reset and slow frames agree.
  const spray=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({toneMapped:false}),48);
  const stamp=new T.Object3D(),tint=new T.Color();
  for(let i=0;i<48;i++)spray.setColorAt(i,tint.setHex(i<12?0x68dcff:i%3?0xffda74:0xf6ffff));
  spray.frustumCulled=false;g.add(spray);
  return r=>{
    const j=r.jam,dead=!!j?.stuck||R.coupledOut,t=j?.age??10;
    live.visible=lamps.visible=!dead;wreck.visible=dead;
    if(dead)for(let i=0;i<2;i++){
      const s=2*i-1,p=wreck.children[i];
      p.rotation.z=s*(.25+.46*Math.sin(t*15+i*.8)*Math.exp(-2.45*t));
      p.rotation.y=s*(.27+.24*Math.sin(t*20)*Math.exp(-3*t));
    }
    const u=r.arc;
    spray.visible=dead&&u>=0&&u<.44;
    if(!spray.visible)return;
    const full=t<.5||j?.pull>0&&j.pull<.6;
    spray.count=full?48:21;
    const seed=r.flash*5.2;
    for(let i=0;i<spray.count;i++){
      const s=i%2?1:-1,a=seed+2.4*i;
      if(i<12){
        const k=Math.floor(i/2);
        stamp.position.set(s*(.33+.12*k),1.25+.10*k+.055*Math.sin(k*7+Math.floor(u*50)),1.11);
        stamp.rotation.set(0,0,s*(k%2?1.56:.52));
        stamp.scale.set(.21,.044,.049).multiplyScalar(Math.max(0,1-u/.17));
      }else{
        const vx=Math.cos(a)*(full?6:2),vy=2+Math.sin(a*3)*(full?6:2);
        const y=1.21+vy*u-10.5*u*u;
        stamp.position.set(s*.42+vx*u,Math.max(.04,y),1.06+u*(1+i%4));
        stamp.rotation.set(.18,0,-Math.atan2(vx,vy-21*u));
        stamp.scale.set(.039,.13+.055*(i%4),.038).multiplyScalar(y<.04?0:1-u/.44);
      }
      stamp.updateMatrix();spray.setMatrixAt(i,stamp.matrix);
    }
    spray.instanceMatrix.needsUpdate=true;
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

// Works-local half extents of the floor cut, including the two cassettes.
export const sump={x:1.74,z:3.32};

// The same pressure head after the claw has gone through it. Angles run from
// station +X towards +Z, so the Crawler stands at about 2.78 and the finale
// lenses at .9 to 1.9. Each tear: [centre, half width, length, curl radius].
const tears=[[1.18,.23,.25,.16],[1.62,.25,.4,.17],[2.1,.27,.33,.13],[2.6,.29,.46,.2],
  [3.1,.24,.28,.12],[3.52,.21,.37,.19],[5.15,.25,.27,.15]];
// What is left of the clamp ring: seal, bolts and seated glass survive here.
const whole=[[3.8,4.8],[5.5,2*pi+.9]];
const grit=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
const span=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
function tornAt(a){
  let length=0,curl=.2,skew=0;
  for(const [c,w,l,r] of tears){
    const v=1-Math.abs(a-c)/w,reach=v>0?l*v**.62:0;
    if(reach>length){length=reach;curl=r;skew=.7*(grit(c*9)-.5)}
  }
  const open=Math.max(span(1,1.12,a)*(1-span(3.6,3.74,a)),span(4.86,4.98,a)*(1-span(5.34,5.46,a)));
  return {length,curl,skew,open,root:.965+.205*open};
}
// A closed slab from two matching outlines, wound to face outward.
function slab(top,bottom,face,side){
  const n=top.length;
  for(let i=1;i<n-1;i++){face(top[0],top[i+1],top[i]);face(bottom[0],bottom[i],bottom[i+1])}
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    side(top[i],top[j],bottom[j]);side(top[i],bottom[j],bottom[i]);
  }
}
function faceted(points,colors){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();return g;
}

function rupture(lid,port){
  const torn=group(lid),metal=group(torn);
  torn.name='Burst coolant vessel';torn.visible=false;
  const satin=0xc2d2d6,gun=0x465f73,ink=0x101923,N=144,STEPS=6;
  // One continuous ring of plate. Where it held it lies flat. Where it tore
  // it is ripped back to the bolt line, rolled up and over, and thins to a
  // ragged tip. Real thickness keeps every surface single sided.
  const ribs=[];
  for(let j=0;j<=N;j++){
    const a=2*pi*(j%N)/N,c=tornAt(a),top=[],under=[];
    const length=c.open>.01?Math.max(c.length*(1-.17*grit(j%N)),.016+.034*grit(j%N+50)):.029;
    const bend=c.open/c.curl;
    for(let i=0;i<=STEPS;i++){
      const q=length*i/STEPS,turn=bend*q,thick=.05-.027*c.open*i/STEPS;
      const r=c.root-(bend>.001?Math.sin(turn)/bend:q),y=-.016+(bend>.001?(1-Math.cos(turn))/bend:0);
      const at=a+c.skew*c.open*q,co=Math.cos(at),si=Math.sin(at);
      top.push([r*co,y,r*si]);
      const s=r-thick*Math.sin(turn);
      under.push([s*co,y-thick*Math.cos(turn),s*si]);
    }
    const ring=(r,y)=>[r*Math.cos(a),y,r*Math.sin(a)];
    ribs.push({
      outer:[ring(1.23,-.126),ring(port,-.092),ring(port,-.055),ring(1.225,-.016)],
      top:[ring(1.225,-.016),...top],
      tip:[top[STEPS],under[STEPS]],
      under:[...under.reverse(),ring(1.23,-.126)]
    });
  }
  for(const [key,color] of [['outer',steel],['top',steel],['tip',0xe8f6f8],['under',0x718f9f]]){
    const points=[],index=[],n=ribs[0][key].length;
    for(const rib of ribs)for(const p of rib[key])points.push(...p);
    for(let j=0;j<N;j++)for(let i=0;i<n-1;i++){
      const a=j*n+i,b=a+n;index.push(a,a+1,b,a+1,b+1,b);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setIndex(index);geo.computeVertexNormals();part(metal,geo,color);
  }
  const arc=(c,a,b,profile)=>part(metal,new T.LatheGeometry(
    profile.map(([r,y])=>new T.Vector2(r,y)),Math.ceil((b-a)*10),pi/2-b,b-a),c);
  // Dark bore behind the tear, then the lengths of trim and seal that held.
  arc(0x174a6b,0,2*pi,[[1.21,-.105],[1.105,-.15],[1.06,-.22],[1.06,-.6]]);
  for(const [a,b] of whole){
    arc(satin,a,b,[[1.18,-.019],[1.18,-.008],[1.15,-.008],[1.15,-.019]]);
    arc(ink,a,b,[[.84,-.12],[.936,-.12],[.936,-.054],[.91,-.023],[.84,-.023],[.84,-.12]]);
  }
  for(let i=0;i<12;i++){
    const a=(i+.5)*pi/6,x=1.055*Math.cos(a),z=1.055*Math.sin(a);
    if(tornAt(a).open>.01)continue;
    rod(metal,gun,x,-.016,z,.084,.01);
    part(metal,new T.CylinderGeometry(.064,.064,.012,6),satin,x,-.006,z);
    part(metal,new T.CylinderGeometry(.032,.032,.003,6),ink,x,0,z);
  }
  // One clamp dog still bites. The one facing the Crawler is thrown back
  // against the plate that lifted it.
  shell(metal,gun,.882,-.031,0,.431,.058,.24,.027);
  shell(metal,satin,.864,-.023,0,.387,.046,.168,.019);
  shell(metal,gun,-1.2,.06,.02,.431,.058,.24,.027).rotation.set(.16,.1,1);
  shell(metal,satin,-1.217,.07,.02,.387,.046,.168,.019).rotation.set(.16,.1,1);
  finish(metal,.64,.31);

  // Broken glass stays rooted in the surviving seal. Its broad faces are
  // clear; the thick fracture edges are bright and share the coolant's draw.
  const clear=[],cold=[],tints=[],tint=new T.Color(),deep=new T.Color(0x1a78b8),pale=new T.Color(0xd2f4ff);
  const solid=k=>(...points)=>{
    for(const p of points){cold.push(...p);tint.copy(deep).lerp(pale,clamp(k,0,1)).toArray(tints,tints.length)}
  };
  let n=0;
  for(const [start,end] of whole)for(let a=start+.03;a<end-.08;n++){
    const w=.1+.14*grit(n+3),l=.09+.3*grit(n+21)**1.6,lift=.04+.42*grit(n+37)**2,lean=.44*(grit(n+61)-.5);
    const m=a+w/2,width=.9*w,co=Math.cos(m),si=Math.sin(m),top=[],bottom=[];
    for(const [s,q] of [[-.45,0],[.45,0],[.4,.38],[lean,1],[-.42,.45]]){
      const r=.9-q*l,x=r*co-s*width*si,z=r*si+s*width*co,y=-.034+lift*q*l;
      top.push([x,y,z]);bottom.push([x,y-.068,z]);
    }
    slab(top,bottom,(...p)=>{for(const v of p)clear.push(...v)},solid(.86+.14*grit(n)));
    a+=w*.94;
  }
  // Liquid heaves in the open bore, and the same surface freezes as plates.
  const rings=[0,.17,.34,.52,.7,.88,1.08],M=36;
  const pool=(i,j)=>{
    const r=rings[i],a=2*pi*(j%M)/M+(i%2)*.06;
    return [r*Math.cos(a),-.25+.12*Math.exp(-((r/.34)**2))+(i?.034*Math.sin(3*a+7*r)+.05*(grit(i*71+j%M)-.5):0),r*Math.sin(a)];
  };
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<M;j++){
    const a=pool(i,j),b=pool(i+1,j),c=pool(i,j+1),d=pool(i+1,j+1);
    const k=.12+.62*grit(i*13+Math.floor(j/3)*7)+.45*Math.exp(-((rings[i]/.4)**2));
    solid(k)(a,c,b);solid(k+.12)(b,c,d);
  }
  const glass=part(torn,faceted(clear),new T.MeshStandardMaterial({color:0xa9edff,metalness:.08,roughness:.14,
    emissive:0x0b4a68,transparent:true,opacity:.56}));
  const coolant=part(torn,faceted(cold,tints),new T.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.08,emissive:0x2c86b8}));
  glass.castShadow=coolant.castShadow=false;

  // Twenty-two thrown pieces, every fifth one steel. Closed-form flight, so
  // any finale time can be drawn directly and the pieces end flat on the deck.
  const chip=[],outline=[[-.5,-.32],[.55,-.18],[-.08,.5]];
  slab(outline.map(([x,z])=>[x,.5,z]),outline.map(([x,z])=>[x*1.12,-.5,z*1.12]),
    (...p)=>chip.push(...p.flat()),(...p)=>chip.push(...p.flat()));
  const shards=new T.InstancedMesh(faceted(chip),new T.MeshStandardMaterial({roughness:.2,metalness:.14,emissive:0x0a2c3d}),22);
  shards.name='Coolant vessel shards';shards.frustumCulled=false;shards.castShadow=false;shards.receiveShadow=true;lid.add(shards);
  const flights=Array.from({length:shards.count},(_,i)=>{
    // Keep off the supply main on +X and off Joelbot's finale mark at 1.28.
    const a=1.75+4.1*(i*.61803%1),reach=2.45+1.35*grit(i+9),x=reach*Math.cos(a),z=reach*Math.sin(a);
    const metal=i%5===4,w=(metal?.19:.12)+.13*grit(i+70),thick=metal?.034:.05;
    const rest=(Math.abs(x)<1.74&&Math.abs(z)<3.32?.034:.004)+thick/2,up=3.4+3.2*grit(i+31);
    shards.setColorAt(i,tint.setHex(metal?0x9fb4bd:i%3?0xc9f6ff:0x86dcf5));
    return {a,x,z,w,thick,rest,up,land:(up+Math.sqrt(up*up+22*(.05-rest)))/11,
      yaw:6.28*grit(i+5),spin:(7+9*grit(i+17))*(i%2?1:-1),axis:new T.Vector3(Math.cos(i*2.4),0,Math.sin(i*2.4))};
  });
  const dummy=new T.Object3D(),twist=new T.Quaternion(),upright=new T.Vector3(0,1,0);
  // Link the instanced program on an empty draw, well before the strike.
  let warm=false,posed=-1;
  shards.count=0;shards.onAfterRender=()=>{warm=true};
  return (burst,age)=>{
    torn.visible=burst;
    shards.visible=burst||!warm;shards.count=burst?flights.length:0;
    if(!burst){posed=-1;return}
    // The plate is flung open in a tenth of a second and rings once.
    metal.scale.y=age>=.26?1:.3+.7*span(0,.1,age)+.17*Math.sin(pi*clamp((age-.06)/.2,0,1));
    const set=span(.5,3.4,age);
    coolant.material.emissiveIntensity=.5-.38*set;
    coolant.material.roughness=.3+.26*set;
    metal.children[0].material.roughness=.31+.2*set;
    const t=clamp(age,0,2);
    if(t===posed)return;
    posed=t;
    flights.forEach((f,i)=>{
      const u=Math.min(1,t/f.land),hop=clamp((t-f.land)/.2,0,1),fly=Math.min(t,f.land);
      dummy.position.set(T.MathUtils.lerp(.45*Math.cos(f.a),f.x,u),
        u<1?.05+f.up*fly-5.5*fly*fly:f.rest+.24*hop*(1-hop),T.MathUtils.lerp(.45*Math.sin(f.a),f.z,u));
      dummy.quaternion.setFromAxisAngle(f.axis,f.spin*(f.land-fly)).multiply(twist.setFromAxisAngle(upright,f.yaw));
      dummy.scale.set(f.w,f.thick,f.w).multiplyScalar(Math.min(1,.2+t/.06));
      dummy.updateMatrix();shards.setMatrixAt(i,dummy.matrix);
    });
    shards.instanceMatrix.needsUpdate=true;
  };
}

function shutter(live,f,z){
  const station=group(live,f.pipeZ,20,z-f.pipeX);
  station.name='Coolant shutter';
  const frame=group(station),well=group(station),lid=group(station);
  const lift=group(station);
  const satin=0xc2d2d6,gun=0x465f73,black=0x101923;
  const lathe=(parent,c,profile)=>part(parent,new T.LatheGeometry(
    profile.map(([r,y])=>new T.Vector2(r,y)),64),c);
  const hex=(g,c,x,y,z,r,h)=>part(g,new T.CylinderGeometry(r,r,h,6),c,x,y,z);
  // Continuous box liner, recessed track beds and raised wear strips.
  box(well,slot,0,-.99,0,3.48,.1,6.64);
  for(const s of [-1,1]){
    box(well,ink,s*1.69,-.47,0,.1,.94,6.64);
    box(well,ink,0,-.47,s*3.28,3.28,.94,.08);
    box(well,blue,0,-.61,s*2.42,3.28,.66,1.64);
    // The centre rails lower with the shoes to meet the pocket tracks.
    box(lift,gun,0,-.016,s*1.571,3.02,.306,.012);
    box(lift,gun,s*1.55,.062,0,.098,.098,3.15);
    for(const t of [-1.21,-.38,.38,1.21]){
      rod(lift,steel,s*1.55,-.25,t,.044,.526);
      const jack=lathe(frame,blue,[[.081,-.94],[.081,-.45],[.074,-.435],[.05,-.435],[.05,-.94]]);
      jack.position.set(s*1.55,0,t);
    }
    box(lift,satin,s*1.53,.125,0,.055,.026,3.15);
    for(const end of [-1,1]){
      box(frame,gun,s*1.57,-.266,end*2.41,.14,.028,1.66);
      box(frame,satin,s*1.53,-.239,end*2.41,.055,.026,1.66);
    }
    shell(frame,steel,s*1.67,-.014,0,.14,.084,6.64,.019);
    // Inspection slots expose the travelling steel inside each pocket.
    for(const side of [-1,1]){
      shell(frame,gun,side*1.25,-.01,s*2.45,.7,.066,1.66,.021);
      shell(frame,steel,side*1.25,-.007,s*2.46,.59,.07,1.42,.025);
    }
    shell(frame,steel,0,-.01,s*2.45,1.54,.066,1.66,.021);
    for(const end of [1.67,3.23]){
      shell(frame,satin,0,-.006,s*end,1.86,.072,.13,.017);
      for(const x of [-1.49,-.65,.65,1.49])hex(frame,ink,x,.028,s*end,.043,.016);
    }
    for(const x of [-.835,.835])
      for(const t of [1.94,2.28,2.62,2.96])box(frame,gun,x,-.012,s*t,.14,.052,.045);
  }
  // Fitted end face of the supply main at the east edge of the cut.
  rod(frame,gun,1.765,-.31,0,.46,.05).rotation.z=pi/2;
  finish(frame,.59,.38);
  finish(lift,.55,.33);
  // Stationary pressure vessel and branch returns below the sliding head.
  lathe(well,0x12678e,[[1.14,-.94],[1.31,-.8],[1.31,-.53],[1.26,-.47],[1.12,-.47]]);
  for(const s of [-1,1]){
    rod(well,steel,s*1.39,-.638,0,.158,.5).rotation.z=pi/2;
    rod(well,blue,s*1.39,-.638,0,.218,.095).rotation.z=pi/2;
    for(const q of [-1,1]){
      const x=s*1.18,t=q*1.18;
      const curve=new T.QuadraticBezierCurve3(new T.Vector3(.75*x,-.54,.75*t),
        new T.Vector3(x,-.54,t),new T.Vector3(x,-.39,t));
      part(well,new T.TubeGeometry(curve,8,.092,10,false),steel);
      rod(well,gun,x,-.375,t,.174,.074);
      hex(well,satin,x,-.317,t,.119,.061);
      hex(well,paint,x,-.272,t,.067,.036);
    }
  }
  finish(well,.31,.52);

  // The blue barrel telescopes inside the vessel. Its turned shoulder,
  // compressed seal and bolted retainer seat the load-bearing sight glass.
  const barrel=group(lid),seal=group(lid),crown=group(lid);
  lathe(barrel,0x1274ae,[[1.11,-.62],[1.11,-.21],[1.17,-.14],[1.22,-.12]]);
  finish(barrel,.36,.27);
  lathe(seal,black,[[.84,-.12],[.936,-.12],[.936,-.054],[.91,-.023],[.84,-.023],[.84,-.12]]);
  lathe(seal,black,[[1.11,-.18],[1.168,-.18],[1.168,-.145],[1.11,-.145]]);
  finish(seal,.02,.8);
  lathe(crown,steel,[[.93,-.126],[1.23,-.126],[f.port,-.092],[f.port,-.055],[1.225,-.016],
    [.97,-.016],[.936,-.048],[.936,-.126]]);
  lathe(crown,satin,[[1.18,-.019],[1.18,-.008],[1.15,-.008],[1.15,-.019]]);
  for(let i=0;i<12;i++){
    const a=(i+.5)*pi/6,x=1.055*Math.cos(a),t=1.055*Math.sin(a);
    rod(crown,gun,x,-.016,t,.084,.01);
    hex(crown,satin,x,-.006,t,.064,.012);
    hex(crown,ink,x,0,t,.032,.003);
  }
  // Opposing clamp dogs bed into the rim of the inspection glass.
  for(const s of [-1,1]){
    shell(crown,gun,s*.882,-.031,0,.431,.058,.24,.027);
    shell(crown,satin,s*.864,-.023,0,.387,.046,.168,.019);
    hex(crown,ink,s*1.006,0,0,.046,.003);
  }
  finish(crown,.64,.31);
  const lens=lathe(lid,paint,[[.001,-.12],[.853,-.12],[.853,-.04],[.81,-.012],[.66,0],[0,0]]);
  lens.material=new T.MeshStandardMaterial({color:0x63e5ff,metalness:.21,roughness:.2,
    emissive:0x076da2,transparent:true,opacity:.41});
  lens.castShadow=false;
  const fluid=lathe(lid,blue,[[.849,-.13],[.849,-.054],[.74,-.042],[.51,-.033],[.24,-.03],[0,-.03]]);
  const colors=[],pos=fluid.geometry.attributes.position;
  const deep=new T.Color(0x0065cd),frost=new T.Color(0xbaffff),tint=new T.Color();
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),t=pos.getZ(i),r=Math.hypot(x,t);
    const k=clamp((r-.47)*2.45+.16*Math.sin(9*x+4*t)*Math.cos(7*t),0,1);
    tint.copy(deep).lerp(frost,k).toArray(colors,3*i);
  }
  fluid.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  fluid.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.13,emissive:0x006bd6});
  fluid.castShadow=false;
  const burstOpen=rupture(lid,f.port);

  const leaves=[-1,1].map(s=>{
    const g=group(station);
    g.name='Coolant leaf '+s;
    shell(g,ink,0,.21,s*.787,3.12,.104,1.55,.027);
    shell(g,steel,0,.266,s*.787,3.06,.084,1.49,.041);
    shell(g,gun,0,.278,s*.115,2.97,.063,.128,.024);
    for(const x of [-1,1]){
      shell(g,blue,x*1.384,.28,s*.832,.192,.058,1.23,.021);
      for(const t of [.339,1.323])hex(g,satin,x*1.384,.303,s*t,.052,.014);
      for(const t of [.32,1.25])box(g,black,x*1.525,.149,s*t,.066,.022,.32);
    }
    for(const t of [.43,.79,1.15]){
      shell(g,gun,0,.304,s*t,2.24,.012,.078,.006);
      box(g,satin,0,.308,s*(t+.047),2.13,.004,.012);
    }
    finish(g,.57,.4);
    return g;
  });
  return (u,burst,time,age)=>{
    // Unseat vertically before entering the slots. Wait for the trailing
    // edges to clear the full flange before raising the pressure head.
    const drop=T.MathUtils.smoothstep(u,0,.23),travel=T.MathUtils.smoothstep(u,.23,.83);
    lift.position.y=-.364*drop;
    for(let i=0;i<2;i++)leaves[i].position.set(0,lift.position.y,(2*i-1)*1.65*travel);
    lid.position.y=-.272*(1-T.MathUtils.smoothstep(u,.79,1));
    fluid.material.emissiveIntensity=.69+.15*Math.sin(4*time);
    // The claw's contact tick swaps the whole sealed head for the torn one.
    seal.visible=crown.visible=lens.visible=fluid.visible=!burst;
    burstOpen(burst,age);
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
  const steelwork=decking(room,d,R),bus=switchgear(room,R);
  const pressure=consoles(room,w),press=button(room,R),slide=shutter(room,a.st.end,b.finale.ZC);
  const cues=warnings(room,R,b.finale.ZC);
  return time=>{
    bus(a.rail);steelwork(a.rail);pressure(time);press(a,b,time);slide(a.rail.grate,a.st.state==='freeze'||b.frozen,time,a.st.state==='freeze'?a.st.end.time:10);cues(a);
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
  // With the turn complete, look slightly along the pinned tool. Keep
  // both ends of the jump in frame through the first backward wrench.
  if(r.busView&&a.state!=='unlock'){
    const dz=p.z-oz-R.arm.z,focus=ease(s,R.south+2.5,2.8)*ease(r.busView,0,1)*(1-ease(dz,4.6,2.7));
    aim.z+=(-.43*dz-lead)*focus;
    aim.y+=.73*focus;
    eye.x+=1.52*focus;
    eye.y+=.39*focus;
    eye.z=aim.z+distance*tx-2.25*focus;
    fov-=4.6*focus;
  }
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
