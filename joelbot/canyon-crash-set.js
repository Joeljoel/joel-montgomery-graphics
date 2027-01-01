import {unload} from './canyon-unload.js?v=terminal2';
import {wheelFX} from './canyon-wheel-fx.js?v=embers3';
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
// Close-up assembly. Keep the normal ride model intact and batch the
// fittings by moving part so bolt heads don't each cost a draw call.
function hardware(parent,name){
  const p=[],n=[],colors=[];
  function add(g,c,x,y,z,rx=0,ry=0,rz=0){
    g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);
    const {position,normal}=g.attributes,idx=g.index,tint=new T.Color(c);
    for(let i=0;i<(idx?.count??position.count);i++){
      const j=idx?idx.getX(i):i;
      p.push(position.getX(j),position.getY(j),position.getZ(j));
      n.push(normal.getX(j),normal.getY(j),normal.getZ(j));
      colors.push(tint.r,tint.g,tint.b);
    }
    g.dispose();
  }
  function finish(){
    const geo=new T.BufferGeometry();
    for(const [key,data] of [['position',p],['normal',n],['color',colors]])
      geo.setAttribute(key,new T.Float32BufferAttribute(data,3));
    const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.36}));
    mesh.name=name;parent.add(mesh);return mesh;
  }
  return {add,finish,
    box:(c,x,y,z,w,h,d,r=.007,tilt=0)=>add(new RoundedBoxGeometry(w,h,d,2,r),c,x,y,z,0,0,tilt),
    axle:(c,x,y,z,r,d,s=32)=>add(new T.CylinderGeometry(r,r,d,s),c,x,y,z,0,0,PI/2),
    bolt:(c,x,y,z,r,d)=>add(new T.CylinderGeometry(r,r,d,6),c,x,y,z,PI/2)};
}
function ashGrain(){
  const w=128,h=256,bytes=new Uint8Array(w*h*4);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const y=j/h,u=i+.91*sin(y*8+i*.15)+.44*sin(y*17);
    const ring=sin(1.04*u+.44*sin(2.7*u)),fiber=noise(Math.floor(u)*37);
    const v=ring*19+fiber*38+noise(i+j*w)*19-24;
    bytes.set([184+v,99+v*.94,41+v*.58,255],4*(i+j*w));
  }
  const tex=new T.DataTexture(bytes,w,h);
  tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=true;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true;
  return tex;
}
// Both pieces share one irregular fracture line around a chamfered
// octagonal section. The torn faces are recessed towards the pith.
function timber(stub,shaft,L,map){
  const count=32,ring=[];
  for(let i=0;i<count;i++){
    const a=i*2*PI/count,r=.045/Math.max(.777,abs(cos(a)),abs(sin(a)));
    ring.push([r*cos(a),.34+.023*sin(3*a)+(.016+.035*noise(i+11))*(i%2?1:-1),r*sin(a)]);
  }
  const faces=[];
  for(const upper of [false,true]){
    const side=[],uv=[],cap=[],offset=upper?L:0;
    for(let i=0;i<count;i++){
      const a=ring[i],b=ring[(i+1)%count];
      const vert=(v,j,end)=>{
        const y=end?(upper?L-.062:.052):v[1];
        side.push(v[0],y-offset,v[2]);uv.push(j/count,y/L);
      };
      const strip=[[a,i,0],[b,i+1,0],[a,i,1],[a,i,1],[b,i+1,0],[b,i+1,1]];
      if(upper)strip.reverse();
      for(const args of strip)vert(...args);
      for(const v of upper?[a,b]:[b,a])cap.push(v[0],v[1]-offset,v[2]);
      cap.push(.006,.34-offset+(upper?.052:-.05),-.007);
    }
    const add=(p,material,label)=>{
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      if(p===side)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.computeVertexNormals();
      const o=new T.Mesh(g,material);
      o.name=(upper?'Handle ':'Stump ')+label;(upper?shaft:stub).add(o);return o;
    };
    add(side,new T.MeshStandardMaterial({map,roughness:.74}),'ash');
    faces.push(add(cap,new T.MeshStandardMaterial({color:0xffcf83,roughness:.94,side:T.DoubleSide}),'fibres'));
  }
  return faces;
}
function detail(w,base,stub,shaft,L){
  const bronze=0xca7b30,gold=0xffc65e,steel=0x8c9ea8,dark=0x263040;
  const mount=hardware(base,'Brake pedestal'),shoe=hardware(stub,'Swivel shoe'),bar=hardware(shaft,'T handle');
  mount.box(iron,0,.001,0,.35,.073,.305,.016);
  mount.box(steel,0,.037,0,.315,.018,.271);
  mount.axle(dark,0,0,0,.052,.306);
  for(const v of [-1,1]){
    mount.box(iron,v*.105,.031,0,.067,.08,.166,.012);
    mount.axle(steel,v*.105,0,0,.077,.064);
    mount.axle(bronze,v*.141,0,0,.058,.018);
    mount.axle(gold,v*.155,0,0,.036,.023,6);
    for(const z of [-.113,.113])mount.add(new T.CylinderGeometry(.015,.015,.024,6),gold,v*.128,.054,z);
  }
  shoe.axle(steel,0,0,0,.077,.139);
  shoe.box(dark,0,.115,0,.117,.229,.118,.014);
  shoe.box(bronze,0,.213,0,.127,.042,.124);
  shoe.box(gold,0,.231,0,.131,.01,.126,.003);
  for(const y of [.113,.184])shoe.bolt(steel,0,y,-.06,.02,.018);
  bar.box(iron,0,-.063,0,.132,.126,.116,.014);
  bar.box(bronze,0,-.114,0,.139,.032,.13);
  bar.bolt(gold,0,-.077,-.061,.016,.014);
  bar.axle(0xad241f,0,0,0,.047,.59);
  bar.axle(0xed3a21,0,0,0,.052,.177);
  for(const v of [-1,1]){
    bar.axle(bronze,v*.105,0,0,.054,.029);
    bar.axle(gold,v*.116,0,0,.056,.008);
    for(let i=0;i<13;i++){
      const x=v*(.13+i*.011);
      bar.axle(i%2?0xb62319:0xc82718,x,0,0,.048,.01);
      bar.add(new T.TorusGeometry(.046,.003,6,24),0xe34a24,x,0,0,0,PI/2);
    }
    bar.axle(gold,v*.269,0,0,.054,.012);
    bar.axle(dark,v*.291,0,0,.057,.035);
    bar.add(new T.TorusGeometry(.048,.009,10,32),steel,v*.31,0,0,0,PI/2);
    bar.axle(bronze,v*.311,0,0,.039,.008);
    bar.axle(gold,v*.319,0,0,.022,.012,6);
    bar.axle(dark,v*.326,0,0,.009,.003,6);
  }
  // Inner cheek plates follow the rake of the four courses.
  const liner=hardware(base,'Cheek plates');
  for(const v of [-1,1]){
    liner.box(iron,v*.591,.33,-.023,.057,.724,.115,.009,-v*.197);
    for(let i=0;i<4;i++){
      const x=.509+.036*i,y=.06+.18*i;
      liner.axle(steel,v*x,y,-.023,.028,.021);
      liner.axle(bronze,v*(x-.014),y,-.023,.019,.014,6);
    }
  }
  const plates=liner.finish();
  const map=ashGrain(),caps=timber(stub,shaft,L,map);
  const parts=[mount.finish(),shoe.finish(),bar.finish(),...stub.children.filter(o=>o.name==='Stump ash'),...shaft.children.filter(o=>o.name==='Handle ash')];
  const splinters=instances(w,new T.ConeGeometry(1,1,3),13);
  splinters.name='Ash splinters';
  for(let i=0;i<splinters.count;i++)splinters.setColorAt(i,new T.Color([0xffda8b,0xb2612d,0xf8b666][i%3]));
  function update(b){
    plates.visible=b?.shot.name==='strain';
    for(const o of parts)o.visible=!!b;
    for(const o of caps)o.visible=!!b?.lever.broken;
    const t=b?b.t-globalThis.CanyonCrash.snap:-1;
    splinters.visible=t>=0&&t<.46;
    if(!splinters.visible)return;
    for(let i=0;i<splinters.count;i++){
      const a=noise(78+i),v=noise(7+i),side=i%2?1:-1;
      const r=.006+.009*a,age=max(0,t-.028*v);
      const fade=globalThis.CanyonCrash.ease(0,.022,age)*(1-globalThis.CanyonCrash.ease(.28,.42,age));
      set(splinters,i,side*(.022+age*(.52+1.13*v)),.795+age*(.56+2.6*a-8*age),-.531+age*(.3-1.29*v),
        r*fade,(.057+.092*v)*fade,r*.68*fade,side*(.32+age*(8+17*a)),i,age*13);
    }
    splinters.instanceMatrix.needsUpdate=true;
  }
  return {splinters,update,dispose:()=>map.dispose()};
}
export function brake(w){
  const base=group(w,...globalThis.CanyonCrash.socket);
  // Floor-mounted clevis. Its axle and the T handle both run across
  // the wagon, so a pull swings the shaft aft in the centre plane.
  const {shaftLength:L}=globalThis.CanyonCrash;
  boxes(base,[[iron,0,0,0,.22,.08,.18],[brass,0,.055,0,.10,.07,.13]]);
  const cross=(g,c,r,h,y,x=0,lit=false)=>{
    const o=part(g,new T.CylinderGeometry(r,r,h,16),c,x,y,0,lit);
    o.rotation.z=Math.PI/2;
  };
  cross(base,iron,.06,.24,.012);
  const stub=group(base),shaft=group(w);
  boxes(stub,[[iron,0,.17,0,.069,.34,.069],[brass,0,.304,0,.082,.055,.082]]);
  boxes(shaft,[[0xe6bd83,0,-.142,0,.068,.284,.068],[iron,0,-.061,0,.081,.064,.081]]);
  cross(shaft,0xef3325,.048,.58,0);
  for(const v of [-1,1]){
    cross(shaft,iron,.06,.036,0,v*.299);
    for(const x of [.12,.266])cross(shaft,amber,.05,.018,0,v*x,true);
  }
  // A few hot chips off the armour, travelling out from the glove.
  const chips=instances(w,new T.BoxGeometry(),9,true);
  for(let i=0;i<9;i++)chips.setColorAt(i,new T.Color(i%3?0xffc239:0xfffbd6));
  const simple=[...base.children.filter(o=>o!==stub),...stub.children,...shaft.children];
  let kit;
  function update(b){
    if(b&&!kit){
      kit=detail(w,base,stub,shaft,L);
      update.nodes.push(kit.splinters);
    }
    if(kit){
      for(const part of simple)part.visible=!b;
      kit.update(b);
    }
    const h=b?b.t-globalThis.CanyonCrash.release:-1;
    chips.visible=h>=0&&h<.158;
    if(chips.visible){
      for(let i=0;i<9;i++){
        const a=i*2.4,r=.062+h*(2+noise(i)*2.25);
        set(chips,i,.25+h*1.7,1.405+r*cos(a)-5*h*h,-.495+r*sin(a),
          .022,(.178+.09*noise(i+6))*(1-h/.158),.023,0,0,a);
      }
      chips.instanceMatrix.needsUpdate=true;
    }
    const l=b?.lever,angle=l?.angle??-.16;
    shaft.visible=l?.visible??true;
    stub.rotation.x=l?.broken?.19:angle;
    shaft.rotation.set(angle,0,l?.tilt||0,'ZXY');
    if(l)shaft.position.copy(l.grip);
    else shaft.position.set(0,L*cos(angle),L*sin(angle)).add(base.position);
  }
  update.dispose=()=>kit?.dispose();
  update.nodes=[base,shaft,chips];update();return update;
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
// A dense column in the breach, then the front of the blast passes
// the lens. Both use the same stone dust at different scales.
function cloud(parent){
  const N=128,pix=new Uint8Array(N*N*4);
  const smooth=k=>k*k*(3-2*k);
  function cell(x,y,n){
    const a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b);
    const row=j=>(1-u)*noise(a%n+j*n)+u*noise((a+1)%n+j*n);
    return (1-v)*row(b%n)+v*row((b+1)%n);
  }
  for(let i=0;i<N*N;i++){
    const x=i%N/N,y=Math.floor(i/N)/N;
    let d=0;
    for(let n=4;n<=64;n*=2)d+=cell(x*n,y*n,n)/Math.sqrt(n);
    d=smooth(min(1,max(0,(d-.22)*1.42)));
    pix.set([78+157*d,45+129*d,34+82*d,255],4*i);
  }
  const map=new T.DataTexture(pix,N,N);
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
  const sheet=(name,order)=>{
    const o=part(parent,new T.PlaneGeometry(),0xffffff,0,0,0,true);
    o.name=name;o.renderOrder=order;
    Object.assign(o.material,{map,fog:false,transparent:!!order,depthWrite:!order,depthTest:!order});
    return o;
  };
  const core=sheet('Breach dust',0),front=sheet('Blast front',280),wake=sheet('Eddy',281);
  const grit=instances(parent,new T.IcosahedronGeometry(1),96,true);
  grit.name='Spall';grit.renderOrder=282;
  Object.assign(grit.material,{transparent:true,depthTest:false,depthWrite:false,fog:false});
  for(let i=0;i<grit.count;i++)grit.setColorAt(i,new T.Color([0x532c22,0x98543c,0xffcc90,0x603429][i%4]));
  const eye=new T.Vector3();
  function hide(){core.visible=front.visible=wake.visible=grit.visible=false}
  function update(b,camera,rot){
    hide();
    const {ease}=globalThis.CanyonCrash,t=b.over;
    if(!t||b.after||b.black)return;
    // Seal the opening at fracture, behind the front course. Hold
    // until the eye is wholly inside the approaching cloud.
    core.visible=t<.236;
    // Stay beyond the fastest departing stone. As the lens nears
    // the opening the back edge of its sight cone widens rapidly.
    eye.copy(camera.position).sub(parent.position).applyQuaternion(parent.quaternion.clone().invert());
    const depth=1.6+20*t;
    core.position.set(-.4*t,2.3+1.7*t,-depth);
    core.scale.setScalar(11+12*depth/max(.72,eye.z));
    const u=t-.098;
    if(u<=0)return;
    const half=Math.tan(camera.fov*PI/360),span=half*hypot(camera.aspect,1);
    function layer(o,z,x,y,a,size,alpha){
      o.visible=true;
      o.position.set(x,y,-z).applyQuaternion(rot).add(eye);
      o.quaternion.copy(rot);o.rotateZ(a);
      o.scale.setScalar(2*span*z*size+2*hypot(x,y));
      o.material.opacity=alpha;
    }
    // Advance in depth and curl across the image in opposite directions.
    layer(front,.54,-.067+.36*u,.19*u,-.34*u,1.02+1.39*u,ease(.018,.138,u));
    layer(wake,.36,.09-.49*u,.04-.23*u,.74+.6*u,1.42+.71*u,.57*ease(.068,.26,u));
    grit.visible=true;
    grit.material.opacity=.86*ease(.031,.102,u)*(1-ease(.28,.46,u));
    for(let i=0;i<grit.count;i++){
      const k=noise(i+55),a=2*PI*noise(i+170),v=noise(i+260);
      // Small splinters expand out from the impact, crossing the
      // focal plane in waves. Fade each pass before the near plane.
      const age=u-.255*k,z=.79-age*(3.8+2*v);
      const radius=(.19+v*.57)*(.28+age*2.9);
      const r=(.002+.009*k)*ease(0,.032,age)*ease(.088,.27,z);
      set(grit,i,radius*cos(a)-.075,radius*sin(a)-age*age*1.4,-z,r*1.93,r*.65,r,a+age*12,age*21);
    }
    grit.position.copy(eye);grit.quaternion.copy(rot);grit.instanceMatrix.needsUpdate=true;
  }
  return {map,update,hide};
}
function grit(parent){
  const blast=cloud(parent);
  const pix=new Uint8Array(32*32*4);
  for(let i=0;i<1024;i++){
    const k=max(0,1-hypot(i%32-15.5,Math.floor(i/32)-15.5)/15.5);
    pix.set([255,255,255,Math.round(255*k*k*(3-2*k))],i*4);
  }
  const map=new T.DataTexture(pix,32,32);map.magFilter=T.LinearFilter;map.needsUpdate=true;
  const haze=instances(parent,new T.PlaneGeometry(),72,true);
  haze.name='Stone mist';
  const spray=wheelFX(parent,haze);
  const chips=instances(parent,new T.IcosahedronGeometry(1),126);
  chips.name='Fracture chips';
  Object.assign(haze.material,{map,transparent:true,depthWrite:false});
  for(const mesh of [haze,chips])for(let i=0;i<mesh.count;i++){
    mesh.setColorAt(i,new T.Color((mesh===haze?[0xc08055,0xffce99,0x967a6b]:[0x8b554f,0xffc888,0xc79673])[i%3]));
  }
  return {dispose(){map.dispose();blast.map.dispose()},hide(){blast.hide();spray(null);haze.visible=chips.visible=false},update(b,camera){
    const {wake}=globalThis.CanyonCrash;
    const settling=b.after,t=settling?b.t-wake:b.over;
    haze.visible=chips.visible=t>0;
    const rot=parent.quaternion.clone().invert().multiply(camera.quaternion);
    blast.update(b,camera,rot);
    // No further billboards or chips behind an opaque foreground.
    if(!settling&&t>=.236){haze.visible=chips.visible=false;return}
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
      const bloom=max(0,t-.145*k);
      const size=settling?2.6+h*1.4:bloom*(9+6*j);
      dummy.position.set(x,settling?y:1+h*2.7,settling?z:bloom*(1.5+10*h));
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
  veil.name='Blackout';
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
    veil.visible=!!(b&&(b.after?b.t<wake+.44:b.over>.358));
    if(veil.visible)veil.material.opacity=b.after?1-ease(wake,wake+.44,b.t):b.black?1:ease(.358,.58,b.over);
    if(b)dust.update(b,camera);
    else dust.hide();
  }
  update(null,null,0);room.visible=false;station.root.visible=barrier.visible=true;
  return {root,ledge,update,dispose:()=>{dust.dispose();station.map.dispose()}};
}
