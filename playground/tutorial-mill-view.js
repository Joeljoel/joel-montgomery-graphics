import * as T from './vendor/three.module.min.js';
import {group,box,part,bake,indexRigidModel} from './models.js?v=0.1731.0-dev';
import {lagoon} from './lighting.js';
import {ticketVillageView,poolWallsView} from './tutorial-village-view.js?v=0.1731.0-dev';
import {mason} from './tutorial-italian.js?v=0.1438.0-dev';

// The two authored batches meet halfway through the south seating. Keep
// batch zero intact and the complete apron in batch one. Its mesh-local
// origin is at z 146.5. No arena triangle reaches the joint at z 141.
export function retainYard(asset){
  const bowl=asset.getObjectByName('TutorialBatch_0'),apron=asset.getObjectByName('TutorialBatch_1');
  const counts=(g,a,b)=>g?.children.length===2&&g.children[0].geometry?.index?.count===a&&g.children[1].geometry?.index?.count===b;
  if(!counts(bowl,18240,30852)||!counts(apron,2970,8514)||Math.abs(apron.position.z-146.5)>.001)return false;
  for(const m of apron.children){
    const g=m.geometry,idx=g.index.array,z=g.attributes.position;
    const cut=141.05-apron.position.z,kept=[];
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i],b=idx[i+1],c=idx[i+2];
      if(Math.max(z.getZ(a),z.getZ(b),z.getZ(c))<=cut)kept.push(a,b,c);
    }
    if(!kept.length||kept.length===idx.length)return false;
    g.setIndex(kept);
  }
  for(const child of [...asset.children])if(child!==bowl&&child!==apron)asset.remove(child);
  return true;
}

// sRGB from the arena's authored paving and painted trim primitive.
// Smooth cast panels, inset reveals and enamel. No terrain material.
const PI=Math.PI,cream=0xf1d8ae,brass=0xe5a23d,gold=0xffbc37,red=0xd75637,teal=0x2ea49b,ink=0x153951,
  navy=0x21526a,steel=0x779298,shadow=0x95816c,basecoat=0xcaaa86;
const pavers=[0xffe1ad,0xf5d5a3,0xfadba9,0xf7d6a2];

// Index each flat face once. Backs of inlaid blocks, step risers buried
// inside a flight, and undersides of the floor never need another mesh.
function surfaces(parent,name){
  const pos=[],rgb=[],indices=[],color=new T.Color();
  function quad(a,b,c,d,tint,shade=1){
    color.setHex(tint).multiplyScalar(shade);
    const i=pos.length/3;
    for(const v of [a,b,c,d]){
      pos.push(...v);rgb.push(color.r,color.g,color.b);
    }
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  // Work along the face and then outwards. Ground runs from south to north.
  const panel=(at,u,v,w,h,d,tint,shade=1)=>{
    quad(at(u,v,d),at(u+w,v,d),at(u+w,v+h,d),at(u,v+h,d),tint,shade);
  };
  function block(at,u,v,w,h,d,tint,lip=.034){
    const e=Math.min(w*.2,h*.2,lip),ends=[[u,v],[u+w,v],[u+w,v+h],[u,v+h]];
    const outer=ends.map(([s,t])=>at(s,t,0));
    const inner=ends.map(([s,t],i)=>at(s+(i===1||i===2?-e:e),t+(i<2?e:-e),d));
    quad(...inner,tint);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      quad(outer[i],outer[j],inner[j],inner[i],tint,i===0?.68:i===2?1.04:.9);
    }
  }
  function solid(l,r,n,s,lo,hi,c){
    const w=r-l,d=s-n,h=hi-lo;
    panel((u,y,v)=>[u,y,s+v],l,lo,w,h,0,c);
    panel((u,y,v)=>[-u,y,n-v],-r,lo,w,h,0,c);
    panel((u,y,v)=>[r+v,y,-u],-s,lo,d,h,0,c);
    panel((u,y,v)=>[l-v,y,u],n,lo,d,h,0,c);
    panel((u,v,y)=>[u,hi+y,-v],l,-s,w,d,0,c);
  }
  function finish(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setIndex(indices);g.computeVertexNormals();
    const mesh=part(parent,g,new T.MeshPhongMaterial({vertexColors:true,shininess:38,specular:0x30414c}));
    mesh.name=name;
    return mesh;
  }
  return {quad,block,panel,solid,finish};
}

// Smooth cast reveals around the water outlets and the wheel. The
// recessed end panels use warm enamel. Only the wheel gets a dark recess.
const ivory=0xffedce,apricot=0xf2b476,ochre=0xd99455;
function reveal(out,at,x,sill,cy,r,fill){
  const {panel,block,quad}=out;
  const frame=.27;
  panel(at,x-r,sill,r*2,cy-sill,.061,fill);
  for(const side of [-1,1]){
    const a=side>0?x+r:x-r-frame;
    block(at,a,sill,frame,cy-sill,.12,ivory);
    block(at,a-.035,cy-.12,frame+.07,.12,.15,gold);
  }
  for(let j=0;j<17;j++){
    const a=PI*j/17,b=PI*(j+1)/17;
    const arc=(t,k,d)=>at(x+k*Math.cos(t),cy+k*Math.sin(t),d);
    quad(arc(a,r,.061),arc(b,r,.061),at(x,cy,.061),at(x,cy,.061),fill);
    const key=j===8,R=r+(key?.4:frame);
    quad(arc(a,r,.061),arc(a,r,.12),arc(b,r,.12),arc(b,r,.061),ochre);
    quad(arc(a,r,.12),arc(a,R,.12),arc(b,R,.12),arc(b,r,.12),key?gold:ivory);
  }
  block(at,x-r-.38,sill-.16,2*r+.76,.17,.145,cream);
}

// Broad horizontal panel joints and a single shallow projecting cornice.
// Offset the arcades between courts, leaving the teaching faces quiet.
function arcade(out,at,len,low,top,bays){
  const {panel,block}=out,base=low+1.46,cap=top-.61;
  const modules=bays||Math.ceil(len/5.5),w=len/modules;
  const rows=Math.ceil((cap-base)/2.24),rise=(cap-base)/rows;
  panel(at,0,base,len,cap-base,.008,basecoat);
  for(let i=0;i<modules;i++){
    const u=i*w;
    for(let j=0;j<rows;j++)
      block(at,u,base+j*rise,w,rise,.046,j===0?cream:ivory,.016);
    if(!bays)continue;
    const x=u+w/2;
    if(i%2===0){
      const r=Math.min(w*.28,2.48);
      reveal(out,at,x,base+.28,base+3.32,r,i%4?0xf6c48f:apricot);
    }
    // Continuous pale pilasters and the original jamb lamps.
    const k=u+.42,y=base+1.58;
    block(at,k-.31,base,.62,cap-base,.112,cream);
    block(at,k-.2,y-.15,.4,1.29,.135,navy);
    block(at,k-.14,y,.28,1,.21,0xfff7b8);
    for(const d of [-.17,.13])panel(at,k+d,y,.04,1,.214,ink);
    for(const v of [y-.06,y+.97])block(at,k-.23,v,.46,.11,.23,gold);
  }
  for(const [y,h,c] of [[low-3.6,4.48,navy],[low+.88,.28,teal],[low+1.16,.09,brass],[low+1.25,.21,cream]])
    block(at,0,y,len,h,.078,c);
  block(at,0,cap,len,.17,.18,navy);
  block(at,0,cap+.17,len,.085,.21,gold);
  block(at,0,cap+.255,len,.355,.17,teal);
}

// Deck edging is continuous around the actual walkable footprints. Break the
// field into large laid flags with a thin bevel catching the afternoon sun.
function deck(out,l,r,n,s,h){
  const {solid,block,panel}=out;
  const w=r-l,d=s-n;
  solid(l,r,n,s,-8,h-.31,0x225e6d);
  solid(l,r,n,s,h-.31,h-.14,teal);
  solid(l,r,n,s,h-.14,h-.035,cream);
  const floor=(x,z,y)=>[x,h-.035+y,-z];
  const nx=Math.max(1,Math.round(w/2.32)),nz=Math.max(1,Math.round(d/2)),dx=w/nx,dz=d/nz;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    block(floor,l+i*dx,-s+j*dz,dx,dz,.035,pavers[(i*3+j+nx)%pavers.length],.019);
  }
  for(const x of [l+.12,r-.22])panel(floor,x,-s+.11,.1,d-.22,.041,teal);
  for(const z of [-n-.21,-s+.11])panel(floor,l+.22,z,w-.44,.1,.041,teal);
}

function stairs(out,b,x){
  const {w,d,west,z,run,rise,lo}=b;
  for(let j=0;j<b.count;j++){
    const h=lo+rise*(j+1),e=x+w/2-j*run,s=z+d/2-j*run;
    const bounds=west?[e-run,e,z-d/2,z+d/2]:[x-w/2,x+w/2,s-run,s];
    out.solid(...bounds,-8,h-.074,navy);
    out.solid(...bounds,h-.074,h-.037,brass);
    out.solid(...bounds,h-.037,h,cream);
    const at=west?(u,v,y)=>[e-v,h+y,-u]:(u,v,y)=>[x+u,h+y,s-v];
    const mid=west?-z:0,width=west?d:w;
    for(const side of [-1,1])out.panel(at,mid+side*(width/2-.7)-.18,0,.36,run,.008,teal);
    for(let i=-2;i<=2;i++)out.panel(at,mid+i*1.72-.012,0,.024,run,.006,0xbc8e63);
  }
}

// Finite troughs. Longitudinal ribs below the waterline make depth visible
// from above, especially on the swim back to a lip after a short jump.
function trough(out,b,x,water,foam){
  const {z,w,d,h,surface:y}=b,l=x-w/2,r=x+w/2,n=z-d/2,s=z+d/2;
  out.solid(l,r,n,s,-8,h,0x3a9baf);
  const at=(u,v,t)=>[u,h+t,-v];
  for(let i=1;i<w;i++)out.panel(at,l+i,-s,.035,d,.009,0x64bdc2);
  for(let j=1;j<d;j++)out.panel(at,l,-s+j,w,.035,.008,0x64bdc2);
  const face=(u,v,t)=>[u,y+t,-v];
  water.panel(face,l,-s,w,d,0,0x19bad2);
  for(let i=0;i<Math.round(w*d*.28);i++){
    const X=l+.22+(w-.44)*((i*.754877+.12)%1),Z=n+.2+(d-.4)*((i*.56984+.34)%1);
    const a=.055+.13*Math.sin(5*i)**2;
    foam.quad([X-a,y+.014,Z],[X,y+.014,Z-.04],[X+a,y+.014,Z],[X,y+.014,Z+.04],0xacfff6);
  }
}

// The cutaway exposes one water column at the existing front wall.
// Face the profile camera (+Z), leaving the view from inside clear.
function raceWindow(root,out,x,w,s,h,y){
  const l=x-w/2,r=x+w/2;
  // One slanted reflection in the tint, without another alpha layer.
  const stops=[0,.12,.135,.19,.24,1],pane=new T.PlaneGeometry(w,y-h,stops.length-1),rgb=[];
  for(const row of [0,1])for(const [i,u] of stops.entries()){
    const slant=row===0&&u>0&&u<1 ? .16 : 0;
    pane.attributes.position.setX(row*stops.length+i,w*(u+slant-.5));
    const tint=new T.Color(row?0x06719d:0x8bfff9);
    if(i===2||i===3)tint.lerp(new T.Color(0xd4ffff),row ? .22 : .68);
    rgb.push(...tint);
  }
  pane.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const glass=part(root,pane,new T.MeshPhongMaterial({
    vertexColors:true,transparent:true,opacity:.34,depthWrite:false,shininess:96
  }),x,(h+y)/2,s);
  glass.name='Mill · wheel race glass';
  glass.castShadow=glass.receiveShadow=false;
  // Seat the pane in the bed and tuck the cap under the deck lips.
  out.solid(l,r,s-.08,s+.012,h-.065,h+.035,teal);
  for(const edge of [l,r-.04])out.solid(edge,edge+.04,s-.06,s+.012,h+.035,y-.085,teal);
  out.solid(l,r,s-.08,s+.012,y-.085,y+.012,teal);
  out.solid(l,r,s-.08,s+.012,y+.012,y+.028,0x9debdc);
}

const shaft=(g,c,x,y,z,r,h,axis='y',segments=12)=>{
  const m=part(g,new T.CylinderGeometry(r,r,h,segments),c,x,y,z);
  if(axis==='z')m.rotation.x=PI/2;
  if(axis==='x')m.rotation.z=PI/2;
  return m;
};
const rim=(g,c,x,y,z,r,t)=>part(g,new T.TorusGeometry(r,t,6,32),c,x,y,z);

// The rims line up with the same oval used by the landing and swim tests.
function drum(iron,x,z,h){
  const band=(a,b,r,c)=>{shaft(iron,c,x,h+(a+b)/2,z,r,b-a,'y',28).scale.z=1.2};
  band(-3.5,-.24,1.24,navy);band(-.24,-.17,1.25,gold);band(-.17,0,1.25,cream);
  band(0,.008,.63,brass);band(.008,.012,.46,teal);
  for(let i=0;i<4;i++){
    const a=i*PI/2,dx=Math.cos(a),dz=Math.sin(a);
    const trim=(r,c,w,H)=>box(iron,c,x+r*dx,h-.44,z+1.2*r*dz,.072,H,w).rotation.y=-a;
    trim(1.22,gold,.72,.22);trim(1.24,0xfff5c1,.61,.126);
  }
}
export function balustrade(iron,b,x){
  const {w,z,h}=b,low=h-1.2;
  for(let j=0;j<=4;j++){
    const X=x+w*(.5-j/4),y=low+.3*j;
    shaft(iron,navy,X,y-.59,z,.092,1.2,'y',8);
    shaft(iron,brass,X,y-.08,z,.112,.14,'y',8);
  }
  for(const v of [0,.49]){
    shaft(iron,v?navy:gold,x,low+.52-v,z,v?.055:.085,Math.hypot(w,1.2),'x').rotation.z-=Math.atan(1.2/w);
  }
}
// Circular vents and pipe ferrules repeat on the upper storey, the
// end of the gallery visible across the ponds, and the vault pier.
function vent(iron,x,y,z,angle,r){
  const at=(d,v)=>[x+d*Math.sin(angle),y+v,z+d*Math.cos(angle)];
  const disc=part(iron,new T.CircleGeometry(r,28),ink,...at(.12,0));
  disc.rotation.y=angle;
  rim(iron,gold,...at(.15,0),r,.105).rotation.y=angle;
  for(const v of [-.44,0,.44])box(iron,cream,...at(.15,r*v),1.8*r*Math.sqrt(1-v*v),.115,.122).rotation.y=angle;
}

// Overflows curve off the spouts into the water. Broken highlights travel
// down each sheet in the same local time as the buckets.
function spill(out,iron,x,z,nx,nz,level,w,rise){
  const at=(u,h,d)=>[x+nz*u+nx*d,level+h,z-nx*u+nz*d];
  const H=rise+.16;
  out.block(at,-w/2-.16,H-.34,w+.32,.5,.23,navy);
  out.block(at,-w/2-.11,H-.24,w+.22,.28,.31,brass);
  out.block(at,-w/2,H-.18,w,.17,.33,ink);
  for(let i=0;i<7;i++){
    const point=(j,u)=>at(u,rise*(1-(j/7)**2),.34+.69*j/7);
    out.quad(point(i+1,-w/2),point(i+1,w/2),point(i,w/2),point(i,-w/2),i%2?0x50bfdd:0x5ecada);
  }
  for(let j=0;j<16;j++){
    const p=at((j/15-.5)*w,.028,1.02+.083*Math.sin(j*7.5));
    const bubble=shaft(iron,j%2?0xceffff:0x94ebf1,...p,.12+.053*Math.sin(j*3),.072+.04*Math.cos(j),'y',7);
    bubble.scale.x=1.4;
  }
}
function spillHighlights(g,falls){
  const seeds=[];
  for(const [x,z,nx,nz,level,w,rise] of falls){
    for(let i=0;i<44;i++)seeds.push({x,z,nx,nz,level,rise,u:w*((i*.618034)%1-.5),t:i*.27183%1});
  }
  const geo=new T.BufferGeometry(),a=new T.BufferAttribute(new Float32Array(seeds.length*6),3);
  a.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',a);
  const streaks=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xd9ffff,transparent:true,opacity:.74}));
  geo.boundingSphere=new T.Sphere(new T.Vector3(34,3,160),44);
  g.add(streaks);
  const update=time=>{
    let j=0;
    for(const {x,z,nx,nz,level,rise,u,t} of seeds){
      const k=(t+time*.95)%1;
      for(let end=0;end<=1;end++){
        const q=Math.min(1,k+.08*end),d=.355+.69*q;
        a.setXYZ(j++,x+nz*u+nx*d,level+rise*(1-q*q),z-nx*u+nz*d);
      }
    }
    a.needsUpdate=true;
  };
  return {update,bounds:geo.boundingSphere};
}

// Paired runners, deep buckets, cast spokes and a pinned hub. Clear of
// the player plane. Only the wheel assembly turns, never the backing wall.
function wheelHouse(parent,iron){
  const x=26.5,y=3.02,z=165.92,wheel=group(parent,x,y,z);
  for(const s of [-1,1]){
    rim(wheel,gold,0,0,s*.41,2.84,.154);
    rim(wheel,cream,0,0,s*.54,2.84,.038);
  }
  for(let i=0;i<16;i++){
    const a=i*PI/8,c=Math.cos(a),s=Math.sin(a);
    box(wheel,i%2?teal:0x3bc9b2,2.96*c,2.96*s,0,.47,.16,.94).rotation.z=a+.3;
    if(i%2)continue;
    box(wheel,navy,1.58*c,1.58*s,0,2.35,.29,.32).rotation.z=a;
    box(wheel,brass,1.55*c,1.55*s,.17,2.24,.177,.06).rotation.z=a;
    shaft(wheel,brass,c*2.73,s*2.73,.56,.093,.11,'z',8);
  }
  shaft(wheel,ink,0,0,0,.72,1.28,'z',20);
  rim(wheel,gold,0,0,.62,.63,.115);
  shaft(wheel,brass,0,0,.7,.34,.29,'z',8);
  shaft(iron,steel,x,y,z-.78,.46,1.48,'z');
  wheel.name='Millrace · overshot wheel';
  bake(wheel);
  // From the high cistern to the bucket at the crown. Collars pick out
  // every real bend. The last elbow turns down into the wheel.
  const Y=9.36;
  shaft(iron,teal,17.6,Y,165.44,.295,18.2,'x');
  shaft(iron,ink,17.6,Y-.46,165.32,.09,18.2,'x');
  for(const X of [9.4,12.2,15.3,18.2,21.2,24.2]){
    shaft(iron,navy,X,Y,165.44,.37,.25,'x');
    shaft(iron,brass,X+.1,Y,165.44,.38,.065,'x');
  }
  for(const [X,h] of [[9,2.69],[26.5,2.28]]){
    shaft(iron,teal,X,Y-h/2,165.44,.29,h);
    shaft(iron,navy,X,Y,165.44,.4,.77);
    for(const v of [Y-h,Y-.68])shaft(iron,brass,X,v,165.44,.365,.17);
  }
  shaft(iron,navy,9,6.7,165.44,.56,.21);
  shaft(iron,teal,26.5,7.06,165.68,.28,.75,'z');
  shaft(iron,brass,26.5,7,165.94,.36,.22);
  shaft(iron,0x5ae6ee,26.5,6.55,165.94,.22,.88);
  for(const s of [-1,1])shaft(iron,0xc5fff6,26.5+s*.16,6.58,166.09,.046,.79);
  return wheel;
}

// Both faces are glazed ceramic shoes on steel guides. The upper one
// hangs from a real crossbeam. The west lift face ends at the vault lip.
function climbPlates(out,iron,b,origin){
  const dir=b.wallGripNX,x=b.x-origin+dir*b.w/2,base=b.h-b.thickness;
  const low=Math.max(.1,base),high=b.h;
  const at=(u,y,d)=>[x+dir*d,y,b.z-dir*u];
  if(dir<0){
    box(iron,ink,b.x-origin,(low+high)/2,b.z,b.w,high-low,b.d);
    box(iron,navy,b.x-origin,high-.35,166.8,1.56,.68,8.8);
    for(const z of [165.45,170.55]){
      shaft(iron,steel,x+.44,12.8,z,.22,9.64);
      shaft(iron,brass,x+.44,8.2,z,.32,.4);
    }
  }
  const top=Math.min(high-.18,8.05);
  out.block(at,-2.93,low,5.86,top-low,.03,navy);
  for(const u of [-2.65,2.65])out.block(at,u-.14,low,.28,top-low,.072,steel);
  const count=Math.round((top-low)/.8),dy=(top-low)/count;
  for(let i=0;i<count;i++){
    const v=low+i*dy,tint=dir>0?(i%2?0xd76c25:0xee8830):(i%2?0x158c94:teal);
    out.block(at,-2.36,v+.016,4.72,dy-.032,.069,tint);
    for(const u of [-1.55,.02,1.52]){
      const left=u+(i%2?.2:-.2);
      out.block(at,left-.31,v+dy*.32,.62,.24,.108,dir>0?teal:gold,.085);
      out.panel(at,left-.05,v+dy*.32+.088,.1,.064,.112,ink);
    }
  }
  // Front cap in profile, readable even at a flat viewing angle.
  const u=x-dir*.32;
  box(iron,ink,u,(top+low)/2,171.04,.65,top-low,.13);
  box(iron,dir>0?0xee8830:teal,x-dir*.23,(top+low)/2,171.12,.42,top-low,.07);
  for(let i=0;i<count;i++)shaft(iron,gold,x-dir*.23,low+(i+.5)*dy,171.17,.103,.08,'z',8);
}

// Cut away the complete screen when looking through its back. The lower
// stripe is exactly at the physical clearance, even during a short slide.
function sluice(parent,b,origin){
  const wet=b.kind==='tutorialFence';
  const g=group(parent,b.x-origin,0,b.z),low=b.base,top=wet?19:b.h,w=b.w,H=top-low;
  g.name=wet?'Mill · submerged sill':'Mill · slide shutter';
  if(wet){
    // The single submerged mesh matches the dive diagram.
    for(let i=1;i<16;i++)box(g,0x377c86,w*(i/16-.5),(low+top)/2,0,.067,H,.105);
    for(let j=0;j<H-.1;j+=1.5)box(g,0x377c86,0,low+j+.06,0,w,.064,.105);
  }else{
    // An open roller shutter on the dry side. Its broad rails leave
    // the waterline visible beyond the roller without stacking two grids.
    for(const x of [-3.5,3.5])box(g,teal,x,low+H/2,0,.11,H,.14);
    for(let j=1;j<=4;j++)box(g,cream,0,low+j*1.28,0,w,.16,.16);
    box(g,ivory,0,(top+low+5.12)/2,0,w,H-5.12,.24);
    box(g,teal,0,low+5.12,0,w,.32,.31);
    box(g,gold,0,low+5,0,w,.075,.34);
    shaft(g,teal,0,low+.3,0,.26,w,'x');
    for(let j=-5;j<=5;j++)shaft(g,brass,j*1.28,low+.3,0,.274,.14,'x');
  }
  for(let k=-1;k<=1;k+=2){
    const x=k*(w/2-.21);
    box(g,teal,x,(low+top)/2,0,.38,H,.42);
    for(let y=low+.56;y<top;y+=1.44)shaft(g,brass,x,y,.215,.081,.09,'z',8);
  }
  box(g,brass,0,low+.095,0,w,.19,.32);
  box(g,teal,0,low+.25,0,w,.12,.23);
  box(g,ink,0,top-.3,0,w,.6,.59);
  shaft(g,teal,0,top-.59,0,.23,w,'x');
  for(const x of [-4.9,0,4.9])shaft(g,brass,x,top-.59,0,.27,.31,'x');
  bake(g);
  return cameraClearance(b,g);
}
function cameraClearance(b,g){
  return (camera,p)=>{
    const eye=camera.position,dz=eye.z-p.z,t=dz?(b.z-p.z)/dz:-1;
    g.visible=!(t>0&&t<1&&Math.abs(p.x+(eye.x-p.x)*t-b.x)<b.w/2+.35&&
      p.y+.65+(eye.y-p.y-.65)*t<b.h+.22);
  };
}

// Segmented palms on the three high beds. Keep their canopies well
// above the takeoff sight lines. Give each crown its own lean and span.
function palm(out,iron,x,y,z,height,lean){
  const X=x+lean;
  for(let i=0;i<8;i++){
    const v=(i+.5)/8,r=.28-.096*v;
    const trunk=part(iron,new T.CylinderGeometry(r,r+.04,height/8+.06,9),i%2?0x956446:0xa87346,
      x+lean*v,y+height*v,z);
    trunk.rotation.z=-Math.atan(lean/height);
  }
  for(let i=0;i<13;i++){
    const a=i*2.4+x,dx=Math.sin(a),dz=Math.cos(a),length=2.86+.09*i,rise=2.12-i*.26;
    function pt(t,u){
      const w=.63*Math.sin(PI*t)*u;
      return [X+dx*length*t-dz*w,y+height+rise*t+1.23*Math.sin(PI*t)-.5*Math.abs(w),z+dz*length*t+dx*w];
    }
    const tint=[0x65b630,0x9acf32,0x29964c,0x58ad49][i%4];
    for(let j=0;j<6;j++)for(const side of [-1,1]){
      const t=j/6,v=t+1/6;
      const A=pt(t,0),B=pt(v,0),C=pt(v,side*.77),D=pt(t+.032,side);
      out.quad(A,B,C,D,tint,side<0?1:.73);out.quad(A,D,C,B,tint,side<0?.7:1);
    }
  }
}
function bloom(out,x,y,z,a){
  const centre=[x,y,z],c=Math.cos(a),s=Math.sin(a);
  for(let j=0;j<5;j++){
    const petal=(u,r,d)=>[x+c*r*Math.cos(u)-s*d,y+r*Math.sin(u),z+s*r*Math.cos(u)+c*d];
    const v=j*PI*.4;
    const B=petal(v-.5,.23,.04),C=petal(v,.325,.11),D=petal(v+.5,.23,.04);
    const tint=j%2?0xff492b:0xff7342;
    out.quad(centre,B,C,D,tint);out.quad(centre,D,C,B,tint);
  }
}

// Split, curving fronds sprout from wall pots. Each leaf has a central
// ridge and a darker underside, with no alpha cards in front of the walk.
function gardens(out,iron,route,origin){
  const beds=[];
  for(const b of route)if(b.planterRadius){
    const {z,h,planterRadius:r}=b,x=b.x-origin;
    for(const [a,k,R,c] of [[-4,-.63,r-.06,navy],[-.63,-.34,r-.02,teal],
      [-.34,-.23,r,brass],[-.23,-.04,r,cream],[-.04,0,r-.14,0x448358]])
      shaft(iron,c,x,h+(a+k)/2,z,R,k-a,'y',32);
    palm(out,iron,x,h,z,r+2.32,x>60?-1.12:.8);
    // Keep the foliage over the hover bay inside the back of its pot.
    // The eastward view of the board passes just over the front rim.
    const small=r<2.4;
    for(let j=0;j<4;j++){
      const a=j*1.57+.66;
      const X=x+Math.cos(a)*r*.87,Z=z+Math.sin(a)*r*(small?.31:.87);
      bloom(out,X,h+(small?.52:.91),Z,a-PI/2);
      bloom(out,X+.28,h+(small?.68:1.13),Z+.17,a-PI/2);
      beds.push([x+Math.cos(a)*r*.54,h+.16,z+Math.sin(a)*r*(small?.18:.54),small?.48:.83+.24*(j%2),true]);
    }
  }
  for(const [x,y,z,scale,ground] of [...beds,[29.7,8.2,165.3,.73],
    [-6.7,12.4,164.9,1.3],[-6.7,13,145.8,1.33]]){
    const r=.69*scale;
    if(!ground){
      box(iron,navy,x,y-r*1.42,z,1.58*r,.19,1.58*r);
      part(iron,new T.CylinderGeometry(r,r*.72,r*1.43,12),cream,x,y-r*.65,z);
      shaft(iron,teal,x,y,z,r*1.06,.16);
      shaft(iron,gold,x,y-.13,z,r*1.02,.09);
      shaft(iron,navy,x,y+.084,z,r*.89,.07);
    }
    for(let j=0;j<11;j++){
      const a=j*2.4,c=Math.cos(a),s=Math.sin(a),length=scale*(1.25+j*.105),h=scale*(2.4-.19*j);
      const leaf=(t,u)=>[x+c*length*t-s*u,y+h*t+scale*(.8*Math.sin(t*PI)-t*t)-Math.abs(u)*.7,z+s*length*t+c*u];
      for(let i=0;i<4;i++)for(const side of [-1,1]){
        const t=i/4,v=t+.25;
        const edge=k=>leaf(k,side*scale*(.015+.32*Math.sin(k*PI)));
        const A=leaf(t,0),B=leaf(v,0),C=edge(v),D=edge(t),tint=[0x53ae54,0x319655,0x78bc44,0x168364][j%4];
        out.quad(A,B,C,D,tint,side<0?1:.76);out.quad(A,D,C,B,tint,side<0?.8:1);
      }
    }
  }
}

export function* trainingMill(live,terrain,origin,baked=false){
  const root=group(live),iron=group(root),screens=[];
  root.name='Tide Mill';
  const balcony=surfaces(root,'Mill · balcony return'),front=mason(root,'Mill · near gallery wall');
  const out=surfaces(root,'Mill · lower and upper terraces'),water=surfaces(root,'Mill · sluices'),foam=surfaces(root,'Mill · surface glints');
  for(const b of terrain.route){
    yield;
    const {h,z,w,d,kind}=b,x=b.x-origin,l=x-w/2,r=x+w/2,n=z-d/2,s=z+d/2;
    // Buildings on the retaining beds come from poolWallsView and the village.
    if(kind==='tutorialRetaining'||kind==='tutorialPlanter'||b===terrain.shaft.front)continue;
    else if(kind==='tutorialBalcony')deck(balcony,l,r,n,s,h);
    else if(kind==='tutorialPool'){
      trough(out,b,x,water,foam);
      if(z===terrain.shaft.z)raceWindow(root,out,x,w,s,h,b.surface);
    }
    else if(kind==='tutorialStairs'){if(x<70)stairs(out,b,x)}
    else if(kind==='tutorialRail')balustrade(iron,b,x);
    else if(kind==='tutorialStone')drum(iron,x,z,h);
    else if(b===terrain.fence||b===terrain.slideFence)screens.push(sluice(root,b,origin));
    else{
      // The ticket court has its own floor, laid with the village.
      if(b!==terrain.shaft.return&&!(x===88.5&&z===161))deck(out,l,r,n,s,h);
      if(b.wallGripNX)climbPlates(out,iron,b,origin);
    }
  }
  const falls=[[72.75,152,0,1,-1.3,1.8,1.83],[61.95,170,0,-1,-1,3.6,2.47],
    [47.75,155,0,1,0,4.7,2.23],[-7,154.6,1,0,6.6,3.25,1.9],[7,149,-1,0,6.6,3.9,2.31]];
  for(const args of falls)spill(out,iron,...args);
  const flow=spillHighlights(root,falls);
  yield;out.finish();
  yield* poolWallsView(root,terrain,front);
  const sheet=water.finish(),glints=foam.finish(),near=balcony.finish(),facade=front.finish();
  // The park's lagoon shader expects points in local XY.
  const tide={value:0};
  sheet.geometry.rotateX(PI/2);sheet.rotation.x=-PI/2;
  lagoon(sheet.material,tide);
  sheet.material.transparent=true;sheet.material.opacity=.77;sheet.material.shininess=90;
  sheet.material.depthWrite=false;sheet.material.side=T.DoubleSide;
  glints.material.side=T.DoubleSide;
  sheet.castShadow=glints.castShadow=false;
  const walls=surfaces(root,'Mill · gatehouse and galleries');
  // The old fitted rock also supplied two faces over the retained plinth.
  // Close just those reveals between the new stair and the bowl pilasters.
  for(const [x,dir] of [[-4,1],[7,-1]]){
    const at=(u,y,k)=>[x+dir*k,y,(dir>0?141:125)-dir*u];
    walls.panel(at,0,9.46,16,20.17,-.12,shadow);
    arcade(walls,at,16,8,29.63,3);
    yield;
  }
  walls.finish();
  const foliage=surfaces(root,'Mill · gardens');
  gardens(foliage,iron,terrain.route,origin);yield;
  const gardenPlants=foliage.finish();
  for(const args of [[9.54,3.55,171,0,1.35],[21.8,6.8,165,0,.92]])vent(iron,...args);
  const villagePlants=yield* ticketVillageView(root,terrain,origin);
  const plants=[gardenPlants,villagePlants];
  const wheel=wheelHouse(root,iron);
  yield;const millIron=bake(iron);
  // The private rigid trim batch is complete; movable groups retain their geometry.
  if(millIron?.geometry.attributes.position.count===32436)indexRigidModel(millIron.geometry,32436);
  const bounds=new T.Box3(new T.Vector3(origin-20,-10,119),new T.Vector3(origin+112,45,195));
  const flowBounds=flow.bounds.clone().translate(new T.Vector3(origin,0,0));
  const frustum=new T.Frustum(),projection=new T.Matrix4();
  const update=(s,camera,p)=>{
    // Keep the near route active for the follow view and admit long sightlines
    // through the final lens, including an elevated or reversed free camera.
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    root.visible=p.z>80||camera.position.z>68||frustum.intersectsBox(bounds);
    // This gate culls the view only. The terraces and village still exist.
    // Never exempt a child cutaway, a detached mill or a hidden live park.
    if(baked)root.parkSunCullParent=root.visible?null:live;
    if(!root.visible)return;
    // The south continuation of the vault lip is outside the playing
    // plane. Reveal it again as soon as the visitor turns onto the roof.
    const X=p.x-origin;
    // Cut the near return as soon as the lens swings to the south
    // side. Waiting until the eye enters the wall hides the far landing.
    facade.visible=!!s.free||camera.position.z<170.8||p.z>170.9||camera.position.x<origin+12||X>=43;
    near.visible=X<7||camera.position.z<171||p.z>170.7||!!s.free;
    tide.value=s.time;
    if(frustum.intersectsSphere(flowBounds))flow.update(s.time);
    wheel.rotation.z=-s.time*.52;
    glints.position.x=Math.sin(s.time*1.6)*.025;
    glints.position.y=.011*Math.sin(s.time*2.15);
    for(const screen of screens)screen(camera,p);
  };
  update.foreground=()=>live.visible&&root.visible?plants:null;
  return update;
}
