// Battery Pond fixed service equipment. The roof drive and the case vent
// use the same rolled castings, seals and brushed alloy. No moving parts.
import * as T from './vendor/three.module.min.js';
import {sunDirection} from './lighting.js?v=0.1625.0-dev';
import {sceneryShadows} from './scenery-shadows.js?v=0.1625.0-dev';
import {finishShader} from './park-finishes.js?v=0.1625.0-dev';

const teal=[0x10767e,.06,.34],marine=[0x125360,.08,.41],blue=[0x1b354c,.09,.43],
  saffron=[0xffb617,.04,.33],cream=[0xffe7b5,.03,.35],rubber=[0x182530,0,.76],
  recess=[0x0c1b24,.08,.66],zinc=[0x93aeb7,.72,.36],brass=[0xeeb456,.76,.32];
function rigidFinish(shader){finishShader(shader)}
rigidFinish[Symbol.for('joelbot.occlusionRigid')]=true;

function foundry(finish){
  const p=[],n=[],c=[],mr=[],ix=[],colour=new T.Color(),probe=finish?.existingProbe?.();
  // Local face axes U,V with W pointing out of the part.
  let frame,metal,rough;
  function orient(x,y,z,axis,sign=1,turn=0){
    const co=Math.cos(turn),si=Math.sin(turn);
    frame=(a,u,v,w)=>{
      if(turn){const q=u;u=q*co+v*si;v=v*co-q*si}
      const X=a===p?x:0,Y=a===p?y:0,Z=a===p?z:0;
      if(axis==='x')a.push(X+sign*w,Y+v,Z-sign*u);
      if(axis==='y')a.push(X+u,Y+sign*w,Z-sign*v);
      if(axis==='z')a.push(X+sign*u,Y+v,Z+sign*w);
    };
  }
  function paint([hex,m,r]){
    colour.setHex(hex);
    // Stay readable under hemisphere fill if the park cards are still cold.
    metal=Math.round(255*(probe?m:Math.min(.46,m)));
    rough=Math.round(255*r);
    colour.multiplyScalar(255);
  }
  function vertex(u,v,w,a,b,d){
    frame(p,u,v,w);
    // Transform a normal as a direction, without the frame origin.
    frame(n,a,b,d);
    mr.push(metal,rough);c.push(Math.round(colour.r),Math.round(colour.g),Math.round(colour.b));
  }
  function join(start,count,rows){
    for(let i=0;i<count;i++)for(let j=1;j<rows;j++){
      const a=start+i*rows+j-1,b=start+((i+1)%count)*rows+j-1;
      ix.push(a,b,b+1,a,b+1,a+1);
    }
  }
  // [radius, depth, outward normal angle in degrees] around a point
  // or a rounded rectangle of corner centres. Profiles run back to front.
  function roll(mat,profile,steps=24,du=0,dv=0,cap=false){
    paint(mat);
    const start=p.length/3,rows=profile.length,round=!du&&!dv;
    const count=round?steps:4*(steps+1),normals=profile.map(([,,angle])=>{
      const t=angle*Math.PI/180;return [Math.cos(t),Math.sin(t)];
    });
    for(let i=0;i<count;i++){
      const q=Math.floor(i/(steps+1)),t=round?i*2*Math.PI/count:(q+i%(steps+1)/steps)*Math.PI/2;
      const a=Math.cos(t),b=Math.sin(t),x=q===0||q===3?du:-du,y=q<2?dv:-dv;
      for(let j=0;j<rows;j++){
        const [r,w]=profile[j],[l,d]=normals[j];
        vertex(x+r*a,y+r*b,w,l*a,l*b,d);
      }
    }
    join(start,count,rows);
    if(cap){
      const centre=p.length/3;
      vertex(0,0,profile[rows-1][1],0,0,1);
      for(let i=0;i<count;i++)ix.push(centre,start+(i+1)*rows-1,start+((i+1)%count+1)*rows-1);
    }
  }
  function plate(mat,w,h,r,back,front,b,steps=2){
    roll(mat,[[r,back,0],[r,front-b,0],[r-.3*b,front-.3*b,45],[r-b,front,90]],steps,w/2-r,h/2-r,true);
  }
  // Straight extrusion with a closed polygon section in the V,W plane.
  function rib(mat,length,path,angle=0,caps=true){
    paint(mat);
    const s=Math.sin(angle),k=Math.cos(angle);
    for(let i=0;i<path.length;i++){
      const [v,w]=path[i],[y,z]=path[(i+1)%path.length],l=Math.hypot(y-v,z-w);
      const a=(z-w)/l,b=(v-y)/l,j=p.length/3;
      for(const [t,d] of [[v,w],[y,z]])for(const u of [-length/2,length/2])
        vertex(u,t*k-d*s,d*k+t*s,0,a*k-b*s,b*k+a*s);
      ix.push(j,j+2,j+3,j,j+3,j+1);
    }
    if(caps)for(const side of [-1,1]){
      const j=p.length/3;
      for(const [t,d] of path)vertex(side*length/2,t*k-d*s,d*k+t*s,side,0,0);
      for(let i=2;i<path.length;i++)ix.push(j,j+i-(side>0?1:0),j+i-(side>0?0:1));
    }
  }
  // The conduit leaves the back of each gland and bends into the roof.
  function lead(side){
    paint(rubber);
    const path=[[0,0,0]];
    for(let i=0;i<=5;i++){
      const a=i*Math.PI/10;
      path.push([.68+.25*Math.sin(a),.25*(Math.cos(a)-1),a]);
    }
    path.push([.93,-.64,Math.PI/2]);
    const start=p.length/3;
    for(let i=0;i<12;i++){
      const t=i*Math.PI/6,l=Math.cos(t),d=Math.sin(t);
      for(const [u,v,h] of path){
        const a=l*Math.sin(h),b=l*side*Math.cos(h);
        vertex(u*side+.068*a,v+.068*b,1.87+.068*d,a,b,d);
      }
    }
    join(start,12,path.length);
  }
  function casting(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
    g.setAttribute('color',new T.Uint8BufferAttribute(c,3,true));
    g.setAttribute('parkMR',new T.Uint8BufferAttribute(mr,2,true));
    g.setIndex(ix);g.computeBoundingBox();g.computeBoundingSphere();
    const m=new T.MeshStandardMaterial({vertexColors:true,envMap:probe??null,envMapIntensity:.65});
    m.onBeforeCompile=rigidFinish;m.customProgramCacheKey=()=>'park-mr-1';
    return {geometry:g,material:m};
  }
  return {orient,roll,plate,rib,lead,casting};
}

// A pair of slotted end bells around the existing hoist axis. Each sits
// in a saddle on the isolation bed. The drive is entirely above the roof.
function hoist(finish){
  const {orient,roll,plate,rib,lead,casting}=foundry(finish);
  orient(0,14,.94,'y');
  plate(rubber,3.64,1.28,.13,.02,.115,.024);
  plate(teal,3.83,1.42,.15,.097,.224,.045);
  orient(0,14,.94,'y',-1);
  plate(marine,3.83,1.42,.15,-.097,-.086,.009);
  orient(0,14.72,1,'x');
  roll(marine,[[.449,-.94,0],[.449,.94,0]],24);
  // Cooling fins run along the cast central barrel.
  orient(0,14.72,1,'z');
  for(let i=0;i<12;i++)rib(teal,1.65,[[.43,-.053],[.492,-.035],[.492,.035],[.43,.053]],i*Math.PI/6,false);

  for(const s of [-1,1]){
    orient(1.275*s,14.2,1,'y');
    plate(blue,.61,1.01,.1,0,.176,.041);
    orient(0,14.72,1,'x',s);
    roll(blue,[[.41,.79,-90],[.49,.79,-90],[.516,.815,0],[.516,1.09,0]]);
    roll(zinc,[[.51,.84,-65],[.526,.857,0],[.526,.916,0],[.51,.93,65]]);
    roll(saffron,[[.49,.96,-90],[.53,.96,-90],[.552,.977,-42],[.56,1.005,0],
      [.56,1.54,0],[.552,1.61,32],[.51,1.662,59],[.45,1.688,89],[.414,1.688,90],
      [.395,1.666,180],[.395,1.58,180]],32);
    roll(blue,[[.558,1.06,-90],[.57,1.073,0],[.57,1.125,0],[.558,1.136,90]],24);
    roll(recess,[[.42,1.56,0],[.42,1.603,90]],16,0,0,true);
    // Deep radial ports between cast spokes. The concentric gland
    // terminates the conduit on the centreline of the bearing.
    for(let i=0;i<8;i++){
      orient(0,14.72,1,'x',s,i*Math.PI/4);
      rib(saffron,.064,[[.21,1.594],[.422,1.594],[.422,1.666],[.21,1.675]]);
    }
    orient(0,14.72,1,'x',s);
    roll(zinc,[[.25,1.59,0],[.25,1.678,0],[.23,1.7,90],[.16,1.7,90]],16);
    roll(brass,[[.19,1.685,0],[.19,1.751,0],[.165,1.77,90],[.12,1.77,90]],16);
    roll(blue,[[.14,1.75,0],[.14,1.93,0],[.127,1.958,44],[.097,1.97,90]],16,0,0,true);
    lead(s);
    orient(1.87*s,14.72,1,'z',-1);
    roll(brass,[[.097,.09,0],[.097,.2,0],[.084,.217,90],[.063,.217,90]],14);
    orient(1.87*s,14,.07,'y');
    roll(zinc,[[.124,.02,0],[.124,.08,0],[.094,.106,90],[.064,.106,90]],12);
  }
  return casting();
}

// Only these two original batches contain motor parts. Confirm their
// exact buffer layout before using the contiguous ranges from PondService.
function matches(g,expected){
  if(!g?.index||g.groups.length||!g.boundingBox||!g.boundingSphere||
     Object.keys(g.attributes).length!==3)return false;
  let key=0;
  for(const a of [g.index,g.attributes.position,g.attributes.normal,g.attributes.color]){
    if(!a?.array||a.array.byteOffset%2||a.array.byteLength%2)return false;
    const data=new Uint16Array(a.array.buffer,a.array.byteOffset,a.array.byteLength/2);
    for(let i=0;i<data.length;i++)key=Math.imul(key^data[i],16777619);
  }
  return (key>>>0)===expected;
}

export function pondDrive(frame,finish){
  const drive=frame.getObjectByName('Tower_3'),coat=frame.getObjectByName('Tower_5');
  if(!matches(drive?.geometry,1539923976)||!matches(coat?.geometry,708292817))return;
  if(Object.values(coat.geometry.attributes).some(a=>!a.isBufferAttribute||a.itemSize!==3))return;
  // Retain every tower triangle in order except the old fins, plinth,
  // drum and guards. The deck and both lamp surrounds sit between ranges.
  const src=coat.geometry,g=new T.BufferGeometry();
  // [first index, past last index, first vertex, past last vertex].
  const spans=[[0,16092,0,10776],[16560,16884,11088,11304],[21900,22548,13832,14264]];
  const ix=new Uint16Array(spans.reduce((sum,[a,b])=>sum+b-a,0));
  let offset=0,cursor=0;
  for(const [from,to,start,end] of spans){
    for(let i=from;i<to;i++)ix[cursor++]=src.index.getX(i)-start+offset;
    offset+=end-start;
  }
  for(const [name,a] of Object.entries(src.attributes)){
    const size=a.itemSize,array=new a.array.constructor(offset*size);
    let j=0;
    for(const [,,start,end] of spans){
      array.set(a.array.subarray(start*size,end*size),j);
      j+=(end-start)*size;
    }
    g.setAttribute(name,new T.BufferAttribute(array,size,a.normalized));
  }
  g.setIndex(new T.BufferAttribute(ix,1));
  g.boundingBox=src.boundingBox.clone();g.boundingSphere=src.boundingSphere.clone();
  const motor=hoist(finish);
  coat.geometry=g;
  drive.geometry=motor.geometry;drive.material=motor.material;

  // Tower-local positions. Keep the four posts, feet, ties, headers and
  // roof. Omit repeated trim collars and lamp surrounds. No cage or gates.
  const shade=sceneryShadows(frame);
  solid(shade,coat,5688,[[0,1256],[3416,5472]]);
  // Bed, barrel, saddles, end bells and recessed end faces, without the
  // dress rings, spokes, unions or small fittings. Both conduit bends remain.
  solid(shade,drive,4252,[[0,624],[768,1408],[1552,1600],[1888,2168],
    [2324,2552],[2696,3336],[3480,3528],[3816,4096]]);
  shade.build();
}

// The separate sibling stays inside the terminal's plinth. Local +Z
// faces the plug. Nothing crosses the mounting plate at Z = .30.
export function pondTerminalCasing(finish){
  const {orient,roll,plate,rib,casting}=foundry(finish);
  // A weather lip over downward-sloping vanes, set into an oval gasket.
  orient(0,.564,0,'z',-1);
  plate(recess,.946,.69,.217,.488,.53,.015,5);
  roll(teal,[[.209,.515,0],[.209,.553,0],[.2,.576,45],[.175,.59,90],[.137,.59,90],
    [.121,.575,180],[.121,.525,180]],5,.25,.124);
  roll(cream,[[.18,.585,0],[.18,.595,40],[.166,.603,90],[.143,.603,90],[.13,.59,155],[.13,.581,180]],5,.25,.124);
  for(let i=-1;i<=1;i++){
    orient(0,.564+i*.145,0,'z',-1);
    rib(zinc,i ? .687 : .75,[[.012,.522],[.042,.522],[-.002,.582],[-.018,.591],[-.033,.583]]);
  }
  // Two formed straps run over the lid and land on the rubber plinth.
  orient(0,.98,-.106,'y');
  plate(rubber,1.102,.765,.088,0,.033,.009);
  plate(teal,1.09,.756,.08,.025,.069,.022);
  for(const s of [-1,1]){
    orient(s*.495,0,0,'z');
    rib(brass,.066,[[.967,-.526],[1.028,-.526],[1.06,-.495],[1.069,-.461],[1.069,.233],[1.041,.27],[.967,.27]]);
    rib(brass,.066,[[.234,-.526],[.967,-.526],[.967,-.48],[.234,-.48]]);
    orient(s*.495,.166,-.489,'y');
    plate(marine,.161,.238,.045,0,.08,.018,2);
    orient(s*.495,.166,-.564,'y');
    roll(zinc,[[.047,.074,0],[.047,.101,0],[.036,.112,90]],8,0,0,true);
    orient(0,.55,-.075,'x',s);
    plate(marine,.69,.657,.121,.573,.597,.009,2);
    for(let i=-1;i<=1;i++){
      orient(0,.55+.158*i,-.075,'x',s);
      rib(teal,.553,[[.018,.59],[.064,.59],[.028,.614],[-.031,.614]]);
    }
  }
  const {geometry,material}=casting(),mesh=new T.Mesh(geometry,material);
  mesh.name='Pond case terminal · service casing';
  mesh.castShadow=false;mesh.receiveShadow=true; // Opaque shell submitted with its receiver below.
  return mesh;
}

// One-time, position-only copies of selected rigid parts. Ranges are
// [first triangle, past last) in the indexed source, never drawRange edits.
// These kits have identity child transforms. The socket and dock roots are
// posed separately so the proxies remain siblings outside the target outline.
function solid(shade,mesh,count,spans=[[0,count]],pose,open=false){
  const g=mesh?.geometry,m=mesh?.material;
  if(mesh?.constructor!==T.Mesh||mesh.castShadow||!mesh.visible||!m||Array.isArray(m)||
     !m.visible||m.transparent||m.opacity!==1||m.alphaMap||m.alphaTest||m.alphaHash||
     m.transmission||m.displacementMap||m.wireframe||mesh.customDepthMaterial||
     !g?.attributes.position||g.morphAttributes.position||g.index?.count!==3*count||
     g.drawRange.start||g.drawRange.count!==Infinity)return;
  const matrix=new T.Matrix4();
  if(pose)matrix.compose(pose.position,pose.quaternion,pose.scale);
  // All three maps share a fixed sun direction. For these rigid shells
  // retain just their sunward faces. The open dock needs its reverse faces.
  mesh.updateWorldMatrix(true,false);
  const sun=sunDirection.clone().transformDirection(mesh.matrixWorld.clone().invert());
  const p=g.attributes.position,ix=g.index.array,out=[];
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  for(const [lo,hi] of spans)for(let i=3*lo;i<3*hi;i+=3){
    a.fromBufferAttribute(p,ix[i]);
    b.fromBufferAttribute(p,ix[i+1]).sub(a);
    c.fromBufferAttribute(p,ix[i+2]).sub(a);
    if(open||b.cross(c).dot(sun)>0)out.push(ix[i],ix[i+1],ix[i+2]);
  }
  if(out.length)shade.mesh(new T.BufferGeometry().setAttribute('position',p).setIndex(out),matrix,'Pond fixed equipment');
}

export function pondRelayDepth(parent,dock,sockets,casing){
  const shade=sceneryShadows(parent);
  for(const s of sockets){
    const add=(name,n,spans)=>solid(shade,s.getObjectByName(name),n,spans,s);
    add('Bevelled_receiver_casting',108);
    add('Aerated_mounting_plate',108);
    add('Recess_with_true_front_aperture',448);
    add('SocketPark_•_SocketPark_•_Molded_elastomer',332,[[224,332]]);
  }
  // Oval vent and rolled lid, excluding straps, fasteners and louvres.
  solid(shade,casing,1472,[[0,456],[744,912]],casing);
  for(const [label,n] of [['kiln_enamel',174],['warm_enamel',540]])
    solid(shade,dock.getObjectByName('DockParkSolo_•_DockParkSolo_•_Park_•_'+label),n,undefined,dock,true);
  shade.build().updateWorldMatrix(true,true);
}

export function pondLinkDepth(root){
  // First fixed pedestal only. The far tap lies under an existing
  // Reedwater crown. Keep open legs and omit fasteners and lights.
  const shade=sceneryShadows(root);
  solid(shade,root.getObjectByName('Link_body'),5800,
    [[0,132],[220,264],[352,540],[728,916],[1688,1876]]);
  shade.build();
}

export function pondPanelDepth(art){
  // Station panel, pedestal post and foot only. Feeder already casts.
  const shade=sceneryShadows(art);
  solid(shade,art.getObjectByName('Case'),2752,[[0,156],[204,484]]);
  solid(shade,art.getObjectByName('Hardware'),2576,[[1652,1776],[1868,1960]]);
  shade.build();
}

export function pondFeedDepth(shade,cableway){
  // Lower cabinet and four guide webs, before the sightline fade.
  // Join the existing Cableway_1 and _7 batch. Omit lamps and clips.
  solid(shade,cableway.getObjectByName('Cableway_6'),2780,[[0,620]]);
}
