import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {parkAsset} from './park-assets.js?v=0.1582.0-dev';

// One draw for all three readouts. The two inner lamps straddle the E prompt.
function statusLamps(room,centers,w){
  const parts=[],off=[],on=[];
  function band(g,red,green=red){
    const a=new T.Color(red),b=new T.Color(green);
    for(let i=0;i<g.attributes.position.count;i++){
      off.push(a.r,a.g,a.b);on.push(b.r,b.g,b.b);
    }
    parts.push(g);
  }
  band(new T.RingGeometry(.193,.218,32),0x091520);
  band(new T.RingGeometry(.17,.193,32),0x829ba9);
  band(new T.RingGeometry(.143,.17,32),0x480c19,0x05412f);
  band(new T.CircleGeometry(.143,32),0xff2736,0x26ff80);
  band(new T.CircleGeometry(.032,12).translate(-.051,.064,.002),0xffcbc0,0xd5fff2);
  const geo=mergeGeometries(parts);
  parts.forEach(g=>g.dispose());
  const rgb=new T.Float32BufferAttribute(off,3);
  geo.setAttribute('color',rgb);
  const lamps=new T.InstancedMesh(geo,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),12);
  lamps.name='Coolant status';
  room.add(lamps);
  const pose=new T.Matrix4();
  function mount(y,z,tilt){
    pose.makeRotationX(tilt);
    let i=0;
    for(const x of centers)for(const dx of [-.75,-.27,.27,.75])
      lamps.setMatrixAt(i++,pose.setPosition(x+dx,y,z));
    lamps.instanceMatrix.needsUpdate=true;
    lamps.boundingSphere=null;
  }
  let online;
  function update(){
    if(online===w.online)return;
    online=w.online;
    rgb.array.set(online?on:off);
    rgb.needsUpdate=true;
  }
  mount(22.71+.10*Math.sin(.14),-5.01+.10*Math.cos(.14),-.14);
  update();
  return {mount,update};
}

// The desk stays live through both procedural and GLB wall installations.
export function cabinetArt(room,fallback,d,finish){
  const desk=operatorDesk(room,d,finish);
  const centers=[66.72,69.29,71.86],status=statusLamps(room,centers,d.works);
  const crownLight=[],pointers=[],lamps=new Map();
  let power=-1,ready=false;
  parkAsset('ControlKit',kit=>{
    const staticParts=new T.Group();
    const lampsByPart=new Set(['Diffuser','Lantern']);
    staticParts.name='Operator hardware';
    function module(name,poses){
      const source=kit.getObjectByName(name),buckets=new Map();
      source.updateWorldMatrix(true,true);
      source.traverse(o=>{
        if(!o.isMesh)return;
        const m=o.material;
        if(m.name==='Telemetry')return; // Replace only the graph strokes, retaining DisplayGlass.
        const key=lampsByPart.has(m.name)?m.name:m.metalness>.5?'Alloy':'Coating';
        const g=o.geometry.clone().applyMatrix4(o.matrixWorld);
        if(!lampsByPart.has(key)){
          const n=g.attributes.position.count,rgb=new Float32Array(n*3),mr=new Float32Array(n*2);
          for(let i=0;i<n;i++){
            m.color.toArray(rgb,i*3);mr[2*i]=m.metalness;mr[2*i+1]=m.roughness;
          }
          g.setAttribute('color',new T.BufferAttribute(rgb,3));
          g.setAttribute('parkMR',new T.BufferAttribute(mr,2));
        }else lamps.set(key,m);
        if(!buckets.has(key))buckets.set(key,[]);
        buckets.get(key).push(g);
      });
      for(const [key,geos] of buckets){
        const geo=mergeGeometries(geos);
        if(!geo)throw Error('ControlKit '+name);
        geos.forEach(g=>g.dispose());
        const material=lamps.get(key)||new T.MeshStandardMaterial({vertexColors:true});
        material.name=key;
        const mesh=new T.InstancedMesh(geo,material,poses.length);
        mesh.name=name+' '+key;mesh.receiveShadow=true;
        poses.forEach(([x,y,z,yaw=0],i)=>mesh.setMatrixAt(i,new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z)));
        if(name==='Pointer')pointers.push(mesh);
        if(name==='Batten')crownLight.push(mesh);
        staticParts.add(mesh);
      }
    }
    const trays=[57,61,65,69,73].map(x=>[x,30.51,-.48]);
    for(let x=68;x<=152;x+=12)for(const z of [-9,8,22])if(x!==140||z!==-9)trays.push([x,29.7,z]);
    // This one existing light intersects the glass bend. Keep it last so
    // the onboard cutaway can omit just this instance from each finish.
    trays.push([140,29.7,-9]);
    module('Station',centers.map(x=>[x,20.96,-5.05]));
    module('Pointer',centers.map(x=>[x,24.5,-4.609]));
    module('Batten',trays);
    module('Breaker',[[55,23.47,-10.22,Math.PI/2],[71.34,23.47,-6.5,Math.PI]]);
    module('Sconce',[[65.47,26.19,-5.2],[73.16,26.19,-5.2],[55,25.35,-16.9625,Math.PI/2],[67.425,25.35,-6.5,Math.PI]]);
    finish?.(staticParts);room.add(staticParts);
    // Centre on the raked Station glass, just proud of its front face.
    status.mount(20.96+1.852,-5.05+.486,-.33);
    fallback.visible=false;
    ready=true;
  },'0.293.0-dev');
  const local=new T.Matrix4();
  return (value,insideBend=false,eye)=>{
    desk(eye);status.update();
    for(const m of crownLight)m.count=m.instanceMatrix.count-Number(insideBend);
    if(!ready||power===value)return;
    power=value;
    for(const mesh of pointers){
      for(let i=0;i<3;i++)mesh.setMatrixAt(i,local.makeRotationZ(2.18-power*(2.16+.34*i)).setPosition(66.72+2.57*i,24.5,-4.609));
      mesh.instanceMatrix.needsUpdate=true;
    }
    lamps.get('Diffuser').emissiveIntensity=.23+.83*power;
    lamps.get('Lantern').emissiveIntensity=1.45;
  };
}

// Coordinates here are relative to the centre bay at floor level. Build
// indexed batches directly so the switches don't become scene nodes.
function operatorDesk(room,d,finish){
  const w=d.works,root=new T.Group();
  root.name='Operator hardware';
  root.position.set(w.button.x-d.origin-w.site.dx,w.button.y,0);
  const ink=0x14293b,rubber=0x101921,enamel=0x269699,edge=0x6dd1c7,
    dark=0x155569,sea=0x237986,steel=0xb4c8cc,ivory=0xffedc2,brass=0xf5ae35;
  const metal=[.74,.28],paint=[.12,.34],plastic=[.03,.48];
  const batch=()=>({positions:[],normals:[],colors:[],mr:[],indices:[]});
  const body=batch(),lens=batch(),cap=batch(),pilots=[];
  const cube=new T.BoxGeometry(),discs=new Map();
  const pos=new T.Vector3(),normal=new T.Vector3(),normalMatrix=new T.Matrix3();
  const tint=new T.Color(),transform=new T.Matrix4();
  function frame(parent,x,y,z,rx=0,ry=0,rz=0){
    const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z);
    return parent?m.premultiply(parent):m;
  }
  function put(b,g,c,m,sx=1,sy=1,sz=1,mr=c===steel?metal:paint){
    const {position:p,normal:n}=g.attributes,offset=b.positions.length/3;
    transform.copy(m).scale(pos.set(sx,sy,sz));normalMatrix.getNormalMatrix(transform);
    tint.set(c);
    for(let i=0;i<p.count;i++){
      pos.fromBufferAttribute(p,i).applyMatrix4(transform);
      normal.fromBufferAttribute(n,i).applyNormalMatrix(normalMatrix);
      b.positions.push(pos.x,pos.y,pos.z);b.normals.push(normal.x,normal.y,normal.z);
      b.colors.push(tint.r,tint.g,tint.b);b.mr.push(...mr);
    }
    if(g.index)for(const i of g.index.array)b.indices.push(i+offset);
    else for(let i=0;i<p.count;i++)b.indices.push(i+offset);
  }
  // In panel space X is across, Y is up the slope and +Z faces the operator.
  function box(f,c,x,y,z,a,h,t,roll=0,b=body){
    put(b,cube,c,frame(f,x,y,z,0,0,roll),a,h,t);
  }
  function disc(f,c,x,y,z,r,h,n=12,b=body){
    if(!discs.has(n))discs.set(n,new T.CylinderGeometry(1,1,1,n));
    put(b,discs.get(n),c,frame(f,x,y,z,Math.PI/2),r,h,r);
  }
  function turn(f,c,profile,segments,b=body,mr=paint){
    const g=new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z)),segments);
    put(b,g,c,frame(f,0,0,0,Math.PI/2),1,1,1,mr);g.dispose();
  }
  // Folded end profile with a small return on both cut edges.
  function shell(x,width,outline,c,bevel){
    const shape=new T.Shape(outline.map(([z,y])=>new T.Vector2(-z,y)));
    const g=new T.ExtrudeGeometry(shape,{depth:width-2*bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2});
    put(body,g,c,frame(null,x-width/2+bevel,0,0,0,Math.PI/2));g.dispose();
  }
  const slope=-Math.atan2(1,.36),deck=frame(null,0,1.27,-1.76,slope);
  // Recessed toe rail, deep blue shadow line, overhanging rolled lip.
  box(null,ink,0,.12,-3.53,7.75,.22,3.17);
  box(null,dark,0,.61,-3.46,7.88,.88,3.15);
  shell(0,8,[[-5.1,.97],[-1.83,.97],[-1.76,1.05],[-1.76,1.21],[-4.51,2.2],[-5.1,2.2]],enamel,.055);
  box(null,ink,0,1.007,-1.733,7.91,.066,.046);
  box(null,steel,0,1.09,-1.699,7.87,.049,.038);
  box(deck,edge,0,.075,.005,7.86,.043,.021);
  box(deck,ink,0,2.8,.024,7.84,.14,.085);
  // Service doors, recessed pulls and pressed ventilation slots. The left
  // end is seen almost square on from the checkpoint.
  for(const s of [-1,1]){
    const end=frame(null,s*3.952,.59,-3.29,0,s*Math.PI/2);
    box(end,sea,0,0,0,2.8,.79,.06);
    const side=frame(null,s*4,1.21,-3.42,0,s*Math.PI/2);
    box(side,dark,0,-.11,0,3.19,.09,.02);
    box(side,steel,0,-.12,.012,3.18,.035,.014);
    box(side,dark,s*.82,.328,.002,1.26,.567,.024);
    box(side,sea,s*.82,.328,.016,1.194,.508,.016);
    for(const u of [.34,1.3])for(const v of [.16,.49])disc(side,steel,s*u,v,.031,.04,.027,6);
    for(let j=0;j<3;j++){
      box(side,ink,s*.82,.19+j*.124,.032,.723,.076,.026);
      box(side,edge,s*.82,.22+j*.124,.052,.746,.031,.042);
    }
    for(const u of [-1.25,1.25])for(const v of [-.28,.28])disc(end,steel,u,v,.037,.045,.025,6);
    for(let j=0;j<7;j++){
      const u=(j-3)*.28;
      box(end,ink,u,0,.034,.12,.41,.019);
      box(end,enamel,u+.049,0,.046,.033,.41,.02);
    }
    for(const x of [1.79,3.19]){
      const door=frame(null,s*x,.58,-1.86);
      box(door,ink,0,0,0,1.39,.78,.08);
      box(door,sea,0,0,.028,1.35,.74,.063);
      box(door,enamel,0,.336,.063,1.3,.032,.014);
      box(door,ink,s*.39,.16,.067,.32,.12,.024);
      box(door,steel,s*.39,.19,.09,.275,.044,.045);
      for(let j=0;j<3;j++)box(door,ink,-s*.24,-.19+.11*j,.064,.58,.055,.018);
    }
  }
  // Centre bay projects into the aisle and returns into the main counter.
  // A second, shallower pitch carries the six individual pump telltales.
  shell(0,2.08,[[-4.52,.17],[-1.3,.17],[-1.3,.31],[-1.74,1.74],[-4.52,2.2]],enamel,.05);
  box(null,ink,0,.103,-1.79,1.89,.18,.81);
  const pitch=.3,capDepth=.69;
  const pivotY=w.button.height-capDepth*Math.sin(pitch);
  const pivotZ=w.button.z-w.site.dz-capDepth*Math.cos(pitch);
  const chin=frame(null,0,pivotY,pivotZ,-pitch);
  box(chin,dark,0,0,0,1.94,1.58,.075);
  box(chin,ink,0,0,.048,1.84,1.53,.05);
  for(const x of [-.815,.815])for(const y of [-.66,.66])disc(chin,steel,x,y,.079,.048,.035,6);
  // Machined safety collar, dark socket, exposed plunger and rolled red cap.
  disc(chin,steel,0,0,.086,.8,.046,40);
  turn(chin,brass,[[.79,.105],[.775,.14],[.745,.153],[.59,.153],[.575,.13]],40);
  disc(chin,rubber,0,0,.13,.588,.076,36);
  disc(chin,steel,0,0,.203,.38,.12,32);
  turn(null,0xb00c1a,[[.31,.19],[.325,.315],[.59,.338],[.644,.38]],40,cap,plastic);
  turn(null,0xff1824,[[.644,.38],[.661,.41],[.661,.55],[.653,.586],
    [.618,.627],[.557,.659],[.43,.677],[.27,.686],[0,capDepth]],40,cap,[.06,.22]);
  const bridge=frame(null,0,1.798,-1.74,-Math.atan2(1,.1655));
  box(bridge,dark,0,1.4,.005,1.87,2.64,.044);
  box(bridge,ink,0,1.24,.03,1.67,1.84,.04);
  for(let i=0;i<6;i++){
    const x=(i%3-1)*.52,y=.93+Math.floor(i/3)*.84;
    box(bridge,sea,x,y-.17,.055,.055,.57,.025);
    box(bridge,steel,x,y,.08,.44,.4,.086);
    box(bridge,rubber,x,y,.126,.39,.344,.065);
    const start=lens.colors.length;
    box(bridge,ivory,x,y,.17,.32,.27,.059,0,lens);
    pilots.push([start,lens.colors.length]);
    box(bridge,ivory,x,y+.106,.204,.27,.021,.01);
  }
  for(const y of [.45,2.02])box(bridge,edge,0,y,.072,1.38,.04,.02);
  for(let i=0;i<4;i++)box(bridge,ink,0,2.31+i*.096,.034,1.45,.059,.023);

  function dial(x,y,a){
    const f=frame(deck,x,y,.056);
    disc(f,ink,0,0,.03,.384,.086,24);
    disc(f,steel,0,0,.082,.35,.05,24);
    disc(f,ivory,0,0,.113,.3,.029,24);
    for(let i=-4;i<=4;i++){
      const q=i*.47;
      box(f,i>2?0xd66329:ink,.243*Math.sin(q),.243*Math.cos(q),.131,.024,i%2?.046:.077,.012,-q);
    }
    box(f,ink,.078*Math.sin(a),.078*Math.cos(a),.142,.032,.334,.015,-a);
    disc(f,brass,0,0,.155,.055,.03);
  }
  function selector(x,y,a){
    const f=frame(deck,x,y,.06,0,0,a);
    disc(f,steel,0,0,.025,.218,.07,16);
    disc(f,rubber,0,0,.104,.188,.137,16);
    box(f,ink,0,0,.189,.126,.334,.094);
    box(f,ivory,0,.088,.239,.044,.129,.014);
  }
  function toggle(x,y,i){
    const f=frame(deck,x,y,.065);
    disc(f,rubber,0,0,.027,.109,.061,10);
    disc(f,steel,0,0,.073,.082,.06,6);
    const arm=frame(f,0,0,.089,i%3===1?.51:-.43);
    disc(arm,steel,0,0,.088,.031,.191,7);
    disc(arm,i%4===0?ink:ivory,0,0,.21,.061,.112,9);
  }
  function lamp(x,y,c){
    const f=frame(deck,x,y,.066);
    disc(f,rubber,0,0,.029,.112,.071);
    disc(f,steel,0,0,.073,.098,.04);
    turn(f,c,[[.081,.09],[.081,.124],[.068,.155],[.043,.17],[0,.173]],10,lens);
  }
  for(const s of [-1,1]){
    const mid=s*2.5;
    for(const [v,h] of [[.61,.84],[1.42,.68],[2.263,.93]]){
      box(deck,ink,mid,v,.014,2.73,h,.05);
      box(deck,sea,mid,v,.044,2.666,h-.065,.035);
      for(const side of [-1,1])disc(deck,steel,mid+side*1.24,v,.071,.042,.029,6);
    }
    for(let i=0;i<3;i++){
      const x=mid+(i-1)*.82;
      if(s<0||i===0)dial(x,2.26,[-.87,.21,1.03][i]*-s);
      else selector(x,2.25,i===1?.8:-.65);
    }
    for(let i=0;i<7;i++){
      const x=mid+(i-3)*.34;
      lamp(x,1.56,[0xffad37,0xffefb1,0x2b6866,0x64fbdc,0x336977][(i+(s+1))%5]);
      box(deck,ink,x,1.262,.074,.199,.085,.027);
      box(deck,ivory,x,1.27,.093,.166,.052,.019);
      if(s<0||i<3)toggle(x,.61,i);
      else{
        box(deck,ink,x,.6,.094,.31,.55,.093);
        for(const j of [-1,1]){
          box(deck,j>0?ivory:rubber,x,.6+j*.129,.165,.254,.206,.12);
          box(deck,j>0?0xfff8e1:sea,x,.65+j*.129,.23,.2,.027,.015);
        }
      }
    }
  }
  cube.dispose();for(const g of discs.values())g.dispose();
  function mesh(name,b,m){
    const g=new T.BufferGeometry().setIndex(b.indices);
    g.setAttribute('position',new T.Float32BufferAttribute(b.positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(b.colors,3));
    if(b!==lens){
      g.setAttribute('normal',new T.Float32BufferAttribute(b.normals,3));
      g.setAttribute('parkMR',new T.Float32BufferAttribute(b.mr,2));
      m.name='Alloy';
    }
    const o=new T.Mesh(g,m);o.name=name;o.receiveShadow=b!==lens;root.add(o);return o;
  }
  mesh('Coolant counter',body,new T.MeshStandardMaterial({vertexColors:true}));
  const lights=mesh('Pump pilots',lens,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}));
  const button=mesh('Coolant mushroom',cap,new T.MeshStandardMaterial({vertexColors:true,emissive:0xa50408}));
  button.rotation.x=-pitch;
  button.position.set(0,pivotY,pivotZ);
  finish?.(root);room.add(root);
  const rgb=lights.geometry.attributes.color;
  const pilotColors=[0x354655,0xffbf42,0x66ffbe];
  let last=-1;
  return eye=>{
    root.visible=!eye||(eye.x-w.button.x)**2+(eye.y-w.button.y)**2+(eye.z-w.button.z)**2<68**2;
    if(!root.visible)return;
    // Seat before the existing basin cut. A loaded online checkpoint starts
    // fully latched and a rejected press only takes up the spring play.
    const t=5.6-w.shot,denied=w.switch.reject;
    const stroke=w.online
      ? .18*T.MathUtils.smoothstep(t,0,.068)+.045*Math.sin(Math.min(Math.PI,19*t))
      : .053*Math.sin(Math.PI*Math.min(1,(.46-denied)/.17));
    button.position.set(0,pivotY-stroke*Math.sin(pitch),pivotZ-stroke*Math.cos(pitch));
    button.material.emissiveIntensity=w.online ? .12 : denied ? .16 : w.cleared&&d.turbineOn ? .85 : .33;
    let mask=0;
    for(let i=0;i<6;i++)mask|=(w.units[i].running?2:w.units[i].connected?1:0)<<(2*i);
    if(last===mask)return;
    last=mask;
    for(let i=0;i<6;i++){
      tint.set(pilotColors[(mask>>(2*i))&3]);
      for(let j=pilots[i][0];j<pilots[i][1];j+=3)rgb.setXYZ(j/3,tint.r,tint.g,tint.b);
    }
    rgb.needsUpdate=true;
  };
}

// Shared by the two working breakers and the breakaway guard-room decoy.
// Shorten the post between the weld and the upper gland, before cloning or
// splitting the export. Leave feet at zero and all upper hardware rigid.
export const breakerDrop=.60;
export function fitBreaker(root){
  for(const name of ['Case','Hardware','Beacon','Mushroom']){
    const g=root.getObjectByName(name).geometry,p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const y=p.getY(i),u=T.MathUtils.clamp((y-.15)/.73,0,1);
      p.setY(i,y-breakerDrop*u);
      if(name==='Mushroom')p.setZ(i,p.getZ(i)+.02);
    }
    p.needsUpdate=true;
    g.computeBoundingBox();g.computeBoundingSphere();
  }
}

// Fitted breaker parts are rigid: only their object transforms/materials animate.
// Partition the index, not the already-fitted position/normal/colour/UV arrays.
// Unknown exporter metadata or dynamic/morphed geometry keeps the old clone path.
export function breakerSlice(g,indices){
  if(g.type!=="BufferGeometry"||g.groups.length||Object.keys(g.morphAttributes).length||Object.keys(g.userData).length||
    g.drawRange.start!==0||g.drawRange.count!==Infinity||Object.values(g.attributes).some(a=>a.isInterleavedBufferAttribute||a.usage===T.DynamicDrawUsage))
    return g.clone().setIndex(indices);
  const out=new T.BufferGeometry();out.name=g.name;
  for(const [key,attribute] of Object.entries(g.attributes))out.setAttribute(key,attribute);
  out.boundingBox=g.boundingBox?.clone()??null;out.boundingSphere=g.boundingSphere?.clone()??null;
  return out.setIndex(indices);
}

// One draw, including the black divider ribs and raised edges of the lenses.
export function breakerGauge(parent,origin=[0,0,0]){
  const pieces=[],labels=[],red=new T.Color(0xff251e),green=new T.Color(0x29ff70);
  let count=0;
  function cell(x,y,z,w,h,d,tint,slot=-1){
    const g=new T.BoxGeometry(w,h,d).translate(x,y,z),n=g.attributes.position.count;
    const rgb=new T.BufferAttribute(new Float32Array(3*n),3),c=new T.Color(tint);
    for(let i=0;i<n;i++)rgb.setXYZ(i,c.r,c.g,c.b);
    if(slot>=0)labels.push({slot,first:count,last:count+n});
    count+=n;g.setAttribute('color',rgb);pieces.push(g);
  }
  cell(0,0,0,.86,.194,.081,0x111e31);
  cell(0,.092,.041,.824,.013,.012,0x97adaf);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.201;
    cell(x,0,.053,.163,.125,.035,red,i);
    cell(x,.046,.072,.135,.012,.005,0xfff3b9);
  }
  const g=mergeGeometries(pieces),rgb=g.attributes.color;
  const panel=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}));
  panel.name='Breaker charge';panel.position.set(0,2.111-breakerDrop,.303);
  panel.position.sub(new T.Vector3(...origin));parent.add(panel);
  let level=0;
  return n=>{
    if(n===level)return;
    level=n;
    for(const {slot,first,last} of labels){
      const c=slot<n?green:red;
      for(let i=first;i<last;i++)rgb.setXYZ(i,c.r,c.g,c.b);
    }
    rgb.needsUpdate=true;
  };
}
