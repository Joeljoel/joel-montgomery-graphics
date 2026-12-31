import {unload} from './canyon-unload.js?v=terminal2';
import {wheelFX} from './canyon-wheel-fx.js';
import * as T from './vendor/three.module.min.js';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
const {sin,cos,PI,min,max,abs,hypot}=Math;
const noise=i=>{const n=sin(i*73.87+4.31)*9137.42;return n-Math.floor(n)};
const iron=0x384358,brass=0xf79c42,amber=0xffdd79,cold=0x60ffee;
const rock=[0x7d534c,0x906157,0xb17656,0x714749,0x985743];
const group=(parent,x=0,y=0,z=0)=>{
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
};
const dummy=new T.Object3D();
function set(mesh,i,x,y,z,w,h,d,rz=0,ry=0,rx=0){
  dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(w,h,d);
  dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
}
function instances(parent,geo,n,lit=false){
  const mat=lit?new T.MeshBasicMaterial():new T.MeshLambertMaterial();
  const mesh=new T.InstancedMesh(geo,mat,n);
  mesh.frustumCulled=false;parent.add(mesh);return mesh;
}
function boxes(g,rows,lit=false){
  const mesh=instances(g,new T.BoxGeometry(),rows.length,lit);
  rows.forEach(([c,...v],i)=>{set(mesh,i,...v);mesh.setColorAt(i,new T.Color(c))});
  return mesh;
}
function part(g,geo,c,x,y,z,lit=false){
  const mesh=new T.Mesh(geo,lit?new T.MeshBasicMaterial({color:c}):new T.MeshLambertMaterial({color:c}));
  g.add(mesh);mesh.position.set(x,y,z);return mesh;
}
function pin(g,c,r,h,x,y,z,lit=false){
  const obj=part(g,new T.CylinderGeometry(r,r,h,12),c,x,y,z,lit);
  obj.rotation.x=PI/2;
  return obj;
}
export function brake(w){
  const base=group(w,...globalThis.CanyonCrash.socket);
  boxes(base,[[iron,-.011,.042,0,.21,.17,.36],[brass,0,.12,0,.12,.06,.13]]);
  pin(base,0x252436,.108,.245,.142,.025,0).rotation.z=PI/2;
  const stub=group(base);
  const shaft=group(w);
  boxes(shaft,[[0xe6bd83,0,-.123,0,.078,.254,.078],[iron,0,-.062,0,.095,.068,.095]]);
  for(const v of [-1,1]){
    boxes(shaft,[[0xffdf95,.017*v,-.252,.012*v,.034,.047,.052,.43*v]]);
    boxes(stub,[[0xffc05c,.017*v,.114,-.012*v,.035,.054,.052,.43*v]]);
    pin(shaft,iron,.084,.055,0,0,v*.279);
  }
  pin(shaft,0xef3325,.073,.535,0,0,0);
  for(const z of [-.24,-.074,.074,.24])pin(shaft,amber,.075,.022,0,0,z,true);
  function update(b){
    const l=b?.lever;
    shaft.visible=l?.visible??true;
    const angle=l?.angle??-.31;
    stub.rotation.x=l?.broken?-.11:angle;
    shaft.rotation.set(angle,0,l?.tilt||0,'ZXY');
    if(l)shaft.position.copy(l.grip);
    else shaft.position.set(0,.36*cos(angle),.36*sin(angle)).add(base.position);
  }
  update.nodes=[base,shaft];update();return update;
}
// Running bond in a 4.4 m opening. Alternate courses start and end
// with half stones. The front timbers sit at the impact plane.
const courses=[];
for(let j=0;j<9;j++){
  for(let a=-2.2,i=0;a<2.19;i++){
    const width=min(2.2-a,j%2&&!i?.55:1.1);
    courses.push({x:a+width/2,y:-.19+j*.58,w:width});
    a+=width;
  }
}
export function fracture(i,t){
  const {x,y,w}=courses[i],core=abs(x)<1.35&&y<3.9;
  const start=core?0:.018+.018*hypot(x,y-1.25)+.023*noise(i);
  const u=max(0,t-start),side=x<0?-1:1,j=noise(i+314);
  const d=.54+.25*noise(i+67);
  return {core,start,u,w,d,x:x+side*u*(core?5+3*j:1.2*j),
    y:max(min(y,.18),y+(core?2+4*j:1.2*j)*u-13*u*u),
    z:-.155-d/2+u*(core?-14-5*j:4*noise(i+31)-2),
    spin:side*u*(3+5*j)};
}
function wall(parent){
  const blocks=instances(parent,new RoundedBoxGeometry(1,1,1,1,.058),courses.length);
  blocks.name='Breach';
  for(let i=0;i<blocks.count;i++){
    const tint=new T.Color(0xb07958).multiplyScalar(.71+.38*noise(i)+.03*courses[i].y);
    blocks.setColorAt(i,tint);
  }
  // Two split oak walers with end shoes. Each half tears away
  // with a stone on its own side, leaving the fixed portal in place.
  const parts=[];
  for(const v of [-1,1])for(const row of [2,6]){
    const index=courses.findIndex(q=>abs(q.y-(-.19+row*.58))<.01&&abs(q.x-.55*v)<.01);
    const add=(c,x,y,z,w,h,d)=>parts.push({index,c,x:v*x,y,z,w,h,d});
    add(0x865031,1.115,.16,.071,2.23,.33,.143);
    add(0xbb8052,1.115,.312,.138,2.23,.035,.021);
    for(const x of [.27,1.95]){
      add(iron,x,.16,.148,.21,.355,.041);
      for(const y of [.062,.258])add(0xc79467,x,y,.183,.078,.078,.047);
    }
  }
  const ties=instances(parent,new T.BoxGeometry(),parts.length);
  ties.name='Breach ties';
  parts.forEach(({c},i)=>ties.setColorAt(i,new T.Color(c)));
  const offset=new T.Vector3();
  function update(t){
    if(t===0&&update.ready)return;
    update.ready=true;
    for(let i=0;i<blocks.count;i++){
      const f=fracture(i,t);
      set(blocks,i,f.x,f.y,f.z,f.w,.58,f.d,f.spin,-f.spin*.67,f.spin*.38);
    }
    for(let i=0;i<parts.length;i++){
      const {index,x,y,z,w,h,d}=parts[i],f=fracture(index,t);
      dummy.rotation.set(f.spin*.38,-f.spin*.67,f.spin);
      offset.set(x-courses[index].x,y,z+f.d/2).applyQuaternion(dummy.quaternion);
      set(ties,i,f.x+offset.x,f.y+offset.y,f.z+offset.z,w,h,d,f.spin,-f.spin*.67,f.spin*.38);
    }
    ties.instanceMatrix.needsUpdate=blocks.instanceMatrix.needsUpdate=true;
  }
  update(0);return update;
}
function pad(parent,mark){
  const p=group(parent,mark.x,mark.y,mark.z);
  part(p,new T.CylinderGeometry(1.46,1.55,.15,32),iron,0,-.046,0);
  part(p,new T.CylinderGeometry(1.17,1.17,.05,32),0x1b6873,0,.024,0);
  for(const r of [.94,1.31]){
    part(p,new T.TorusGeometry(r,.038,6,40),cold,0,.059,0,true).rotation.x=-PI/2;
  }
  const lamps=[];
  for(let i=0;i<8;i++){
    const a=i*PI/4;
    lamps.push([amber,1.43*sin(a),.033,1.43*cos(a),.16,.04,.11,0,a]);
  }
  boxes(p,lamps,true);
  const lift=group(p);
  boxes(lift,[-1,1].flatMap(v=>[0,.26].map(y=>[cold,.16*v,y,0,.41,.095,.091,-v*.59])),true);
  const pool=new T.PointLight(0x46ffe4,10,5);pool.position.y=1.1;p.add(pool);
  return t=>lift.position.y=.73+.1*sin(t*3);
}
function chamber(parent,mark){
  const floor=0x46506a,rockwork=[],lights=[];
  rockwork.push([floor,0,-.41,-9.5,18,.54,19],[0x202438,0,8.94,-9,18,1,19],
    [0x222638,0,3.8,-18.5,18,10,.76],[0x242436,0,3.8,.41,18,10,.8]);
  for(let i=1;i<=18;i++)rockwork.push([0x313748,0,-.139,-i,18,.008,.027]);
  for(const v of [-1,1]){
    rockwork.push([0x282939,v*9,3.83,-9,.6,10,19]);
    for(let j=0;j<5;j++){
      const z=-1.7-j*3.8;
      rockwork.push([iron,v*8.49,3.84,z,.51,9,.62],[0x90563c,v*8.49,1.6,z,.56,.44,.73],
        [0x353649,v*4.4,8.26,z,8.8,.46,.62]);
      lights.push([0xffb562,v*8.21,2.43,z,.08,.29,.48]);
    }
    for(let i=0;i<12;i++)rockwork.push([iron,v*5,-.135,-4.3-i, .1,.014,.86]);
    for(let i=0;i<4;i++)lights.push([cold,mark.x+v*1.85,.37+i*.21,-18.09,.2,.076,.08]);
  }
  boxes(parent,rockwork);boxes(parent,lights,true);
  const debris=instances(parent,new T.DodecahedronGeometry(1,0),172);
  for(let i=0;i<debris.count;i++){
    const v=i%2?1:-1,k=noise(i),h=noise(i+34),j=noise(i+548);
    const heap=i<92,side=i>=92&&i<140;
    const r=heap?.32+k:side?.32+.73*k:.055+.14*k;
    const x=heap?15*j-7.5:side?v*(6.89+.94*j):v*(1.16+3.22*j);
    const z=heap?-3.55*h:side?-17*h:-6.16-h*4.4;
    set(debris,i,x,-.16+.35*r,z,r*1.15,r*.75,r,h,k*5,j);
    debris.setColorAt(i,new T.Color(rock[i%5]));
  }
  const key=new T.PointLight(0xffba75,29,8);key.position.set(-3,3.24,-6);parent.add(key);
  return pad(parent,mark);
}
// Soft radial alpha in a small data texture, no canvas or image fetch.
// Quads are billboarded in end-frame coordinates, with a second, much
// slower layer of individual grains for the wake.
function grit(parent){
  const pix=new Uint8Array(32*32*4);
  for(let i=0;i<1024;i++){
    const k=max(0,1-hypot(i%32-15.5,Math.floor(i/32)-15.5)/15.5);
    pix.set([255,255,255,Math.round(255*k*k*(3-2*k))],i*4);
  }
  const map=new T.DataTexture(pix,32,32);map.magFilter=T.LinearFilter;map.needsUpdate=true;
  const haze=instances(parent,new T.PlaneGeometry(),72,true);
  const spray=wheelFX(parent,haze);
  const chips=instances(parent,new T.IcosahedronGeometry(1),126);
  Object.assign(haze.material,{map,transparent:true,depthWrite:false});
  for(const mesh of [haze,chips])for(let i=0;i<mesh.count;i++){
    mesh.setColorAt(i,new T.Color((mesh===haze?[0xc08055,0xffce99,0x967a6b]:[0x8b554f,0xffc888,0xc79673])[i%3]));
  }
  return {map,hide(){spray(null);haze.visible=chips.visible=false},update(b,camera){
    const {wake}=globalThis.CanyonCrash;
    const settling=b.after,t=settling?b.t-wake:b.over;
    haze.visible=chips.visible=t>0;
    const rot=parent.quaternion.clone().invert().multiply(camera.quaternion);
    if(spray(b,rot)||!t)return;
    haze.material.opacity=settling?.105*max(0,1-t/5):.85;
    for(let i=0;i<chips.count;i++){
      const j=noise(i+23),h=noise(i+879),k=noise(i+92),u=max(0,t-.24*k);
      const r=settling?(.013+j*.016)*(1-globalThis.CanyonCrash.ease(4.44,5,t)):u>0?.045+.18*j:0;
      const x=settling?8*k-4+.22*sin(t+j*5):(k-.5)*(1+u*13);
      const y=settling?max(-.2,h*4.4-t*(.44+j)):.51+3*h+u*(j*8-10*u);
      const z=settling?-5-7*j:u*(1+10*h);
      set(chips,i,x,y,z,r,r*.7,r*1.2,7*u,10*u);
      if(i>=haze.count)continue;
      const size=settling?2.6+h*1.4:u*(6+4*j);
      dummy.position.set(x,settling?y:1+h*2.7,settling?z:u*(.5+8*h));
      dummy.quaternion.copy(rot);dummy.scale.setScalar(size);dummy.updateMatrix();
      haze.setMatrixAt(i,dummy.matrix);
    }
    chips.instanceMatrix.needsUpdate=haze.instanceMatrix.needsUpdate=true;
  }};
}
export function build(scene,m){
  const root=group(scene),barrier=group(root),room=group(root),ledge=group(scene);
  root.position.copy(m.room.origin);root.rotation.y=m.room.origin.yaw;
  const station=unload(root);
  // Put the deck and queue gates in the right-hand recess.
  station.root.scale.x=-1;
  ledge.scale.x=-1;
  boxes(ledge,[[0xa76647,-2.87,.47,0,1.82,.22,2.85],[iron,-3,-.21,0,.41,1.16,.48]]);
  const fail=wall(barrier),glow=chamber(room,m.room.local(m.room.pad)),dust=grit(root);
  const veil=part(root,new T.PlaneGeometry(2,2),0,0,0,0,true);
  veil.material.transparent=true;veil.material.depthTest=veil.material.depthWrite=false;
  veil.material.fog=false;veil.renderOrder=10000;veil.frustumCulled=false;
  veil.material.onBeforeCompile=s=>{s.vertexShader='void main(){gl_Position=vec4(position.xy,0.,1.);}';};
  veil.material.customProgramCacheKey=()=>'canyon-crash-veil';
  function update(b,camera,time){
    const {ease,wake}=globalThis.CanyonCrash;
    ledge.visible=!!b?.raider.visible;
    if(ledge.visible){ledge.position.copy(b.raider.ledge);ledge.rotation.y=b.raider.ledge.yaw}
    room.visible=!!b?.after||!b;
    station.root.visible=barrier.visible=!room.visible;
    if(b&&!b.after)fail(b.over);
    if(room.visible)glow(time);
    veil.visible=!!(b&&(b.black||b.after&&b.t<wake+.44));
    if(veil.visible)veil.material.opacity=1-ease(wake,wake+.44,b.t);
    if(b)dust.update(b,camera);
    else dust.hide();
  }
  update(null,null,0);room.visible=false;station.root.visible=barrier.visible=true;
  return {root,ledge,update,dispose:()=>{dust.map.dispose();station.map.dispose()}};
}
