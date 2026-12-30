// v0.413 Filter Works boss arena, milestone 1: the visible blockout for greybox.js worksArena().
// Room space (works-local), same frame as the pump gallery. Static parts go into the gallery's baked
// room; only the glass and the gate leaf stay live. No lights, no shadows from the roof, no runtime cost
// beyond the gate leaf. Visual language follows the gallery and the approved concept: navy corrugated
// walls with a cream and teal band, a broad cream fighting floor in a yellow box, grated drains, a
// barred bay beside the old transfer pipe, cooler units, planters and a high yellow-railed catwalk.
import {crawlerGallery} from './crawler-gallery.js?v=0.1582.0-dev';
import {parkAsset} from './park-assets.js?v=0.1582.0-dev';
import * as T from './vendor/three.module.min.js';
import {group,part,box,rod,bake} from './models.js?v=0.1582.0-dev';

const navy=0x22385a,navyDark=0x172a45,rib=0x2c4569,cream=0xefe3c8,teal=0x1b9fae,yellow=0xffbc20,
  black=0x1d2128,steel=0x8ea6b8,grate=0x3d4b5c,tile=0xe7d9bd,tileLine=0xcdbd9e,leaf=0x4f9a45,leaf2=0x6fbf4f,soil=0x6a4a33,
  unitBody=0x1f7f95,unitDark=0x16566a,red=0xe5402f;

export function worksArenaView(room,live,d){
  const A=d.works.arena413;
  if(!A)return ()=>{};
  const [x0,x1,z0]=A.inner,y=A.floor,top=A.roof,zs=-8,xw=145;  // inner faces of the reused walls
  const W=x1-xw,D=zs-z0,cx=(xw+x1)/2,cz=(z0+zs)/2;
  const G=A.gate,g0=G.z-G.width/2,g1=G.z+G.width/2,gh=y+G.height;
  // Floor: cream tiles on a 2.4 grid, grated drain strips along the south and west walls.
  box(room,tile,cx,y+.01,cz,W,.02,D);
  for(let x=xw+2.4;x<x1;x+=2.4)box(room,tileLine,x,y+.025,cz,.05,.01,D);
  for(let z=z0+2.4;z<zs;z+=2.4)box(room,tileLine,cx,y+.025,z,W,.01,.05);
  const [r0,r1,s0,s1]=A.ring;
  for(const [a,b,c,e] of [[r0,r1,s0,s0],[r0,r1,s1,s1],[r0,r0,s0,s1],[r1,r1,s0,s1]])
    box(room,yellow,(a+b)/2,y+.035,(c+e)/2,Math.max(.28,b-a),.012,Math.max(.28,e-c));
  const drain=(ax,bx,az,bz)=>{
    box(room,grate,(ax+bx)/2,y+.03,(az+bz)/2,bx-ax,.02,bz-az);
    const along=bx-ax>bz-az;
    for(let k=0,n=Math.floor((along?bx-ax:bz-az)/.32);k<n;k++){
      const u=(along?ax:az)+.16+k*.32;
      if(along)box(room,black,u,y+.045,(az+bz)/2,.09,.01,bz-az-.12);
      else box(room,black,(ax+bx)/2,y+.045,u,bx-ax-.12,.01,.09);
    }
  };
  drain(xw+2.8,x1-2.6,zs-1.25,zs-.3);
  drain(xw+.3,xw+1.25,z0+3.4,g0-.5);
  // Walls, lined inside: navy corrugation to the band, cream and teal stripe, navy above.
  const band=(ax,az,bx,bz,skip,gapFrom=gh)=>{
    // A lining panel along one inner face; skip=[a,b] leaves the gate aperture open.
    const alongX=Math.abs(bx-ax)>Math.abs(bz-az),len=alongX?bx-ax:bz-az,n=alongX?Math.sign(bz-az||1):0;
    const pieces=skip?[[0,skip[0]],[skip[0],skip[1],true],[skip[1],len]]:[[0,len]];
    for(const [a,b,gap] of pieces){
      const mid=(a+b)/2,l=b-a;
      const px=alongX?ax+mid:ax,pz=alongX?az:az+mid,sx=alongX?l:.12,sz=alongX?.12:l;
      const from=gap?gapFrom:y;
      if(from<24.4)box(room,navy,px,(from+24.4)/2,pz,sx,24.4-from,sz);
      if(from<25)box(room,cream,px,24.7,pz,sx+.01,.6,sz+.01);
      if(from<25.5)box(room,teal,px,25.25,pz,sx+.01,.5,sz+.01);
      const upper=Math.max(from,25.5);
      box(room,navy,px,(upper+top)/2,pz,sx,top-upper,sz);
      for(let u=a+1;u<b;u+=1.15){
        if(gap)continue;
        const rx=alongX?ax+u:ax,rz=alongX?az:az+u;
        box(room,rib,rx,(y+24.4)/2,rz,alongX?.14:.2,24.4-y,alongX?.2:.14);
      }
      if(!gap)box(room,navyDark,px,y+.18,pz,sx+.02,.36,sz+.02);
    }
  };
  band(xw,z0+.06,x1,z0+.06);                 // north (back) wall
  band(x1-.06,z0,x1-.06,zs);                 // east wall
  // Leave a clear floor-to-lintel opening behind the removable skin.
  const TR=A.tear,tz0=TR.z0,tz1=TR.z1,ttop=TR.top;
  band(xw+.06,z0,xw+.06,zs,[tz0-z0,tz1-z0],ttop);
  // South: the reused pressure-bay wall. A barred, grated bay faces the old transfer pipe behind it.
  box(room,navyDark,cx,(y+top)/2,zs-.07,W,top-y,.1);
  box(room,cream,cx,24.7,zs-.12,W,.6,.06);box(room,teal,cx,25.25,zs-.12,W,.5,.06);
  for(let x=xw+2.2;x<163.6;x+=.42)box(room,steel,x,(y+.4+29.6)/2,zs-.34,.09,29.6-y-.4,.09);
  for(const yy of [y+.4,23,26.2,29.6])box(room,yellow,(xw+2+163.8)/2,yy,zs-.36,163.8-xw-2,.14,.16);
  for(const x of [xw+2,163.8])box(room,navy,x,(y+30.1)/2,zs-.42,.32,30.1-y,.32);
  // v0.612: planters, wall vessels and the elevated deck are one Blender kit (ArenaKit.glb, authored in room
  // space about (160,20,-20)). These plain shapes stand in until it has loaded.
  const plain=group(live);plain.name='Arena stand-ins';
  // Catwalk on brackets along north and east, yellow rail, kick plate.
  for(const c of A.catwalks){
    const cxw=c.x-d.origin-d.works.site.dx,czw=c.z-d.works.site.dz,thick=c.h-(c.h-c.thickness);
    box(plain,grate,cxw,c.h-.12,czw,c.w,.24,c.d);
    box(plain,yellow,cxw,c.h+.06,czw,c.w+.02,.04,c.d+.02);
  }
  const rail=(ax,az,bx,bz)=>{
    const l=Math.hypot(bx-ax,bz-az),alongX=Math.abs(bx-ax)>Math.abs(bz-az);
    for(const yy of [28.15,28.75])box(plain,yellow,(ax+bx)/2,yy,(az+bz)/2,alongX?l:.08,.08,alongX?.08:l);
    for(let u=0;u<=l;u+=1.6){
      const px=ax+(bx-ax)*u/l,pz=az+(bz-az)*u/l;
      box(plain,yellow,px,28.15,pz,.1,1.2,.1);
    }
    // Brackets back to the wall under the deck.
    for(let u=.8;u<l;u+=3.2){
      const px=ax+(bx-ax)*u/l,pz=az+(bz-az)*u/l;
      if(alongX)box(plain,navyDark,px,26.95,(pz+z0)/2,.12,.12,pz-z0);
      else box(plain,navyDark,(px+x1)/2,26.95,pz,x1-px,.12,.12);
    }
  };
  // The rail stops at each launch opening.
  const [ga,gb,gc]=A.gates||[{x:157.2},{x:163.2},{z:-16.4}],half=1.15;
  rail(xw+.2,z0+1.8,ga.x-half,z0+1.8);rail(ga.x+half,z0+1.8,gb.x-half,z0+1.8);rail(gb.x+half,z0+1.8,x1-1.8,z0+1.8);
  rail(x1-1.8,z0+1.8,x1-1.8,gc.z-half);rail(x1-1.8,gc.z+half,x1-1.8,zs-2.2);
  for(const t of A.tanks||[]){
    const tx=t.x-d.origin-d.works.site.dx,tz=t.z-d.works.site.dz,long=t.w>t.d;
    box(plain,navyDark,tx,y+.09,tz,t.w,.18,t.d);
    for(const h of [.7,1.68])rod(plain,0x1779b8,tx,y+h,tz,.43,(long?t.w:t.d)-.7).rotation[long?'z':'x']=Math.PI/2;
  }
  // Glazed roof: steel grid, translucent panes (live, unbaked), the existing x=152 truss keeps its post.
  for(let x=xw;x<=x1+.01;x+=(x1-xw)/5)box(room,navyDark,x,top-.2,cz,.34,.4,D+1.4);
  for(let z=z0;z<=zs+.01;z+=D/4)box(room,navyDark,cx,top-.2,z,W+1.4,.4,.34);
  for(const z of [z0+.4,zs-.4])box(room,steel,cx,top-.62,z,W,.2,.2);
  const glass=new T.Mesh(new T.BoxGeometry(W,.06,D),new T.MeshPhongMaterial({color:0x7cc9ff,transparent:true,opacity:.28,shininess:90,depthWrite:false}));
  glass.position.set(cx,top+.05,cz);glass.renderOrder=2;glass.name='Arena skylight';live.add(glass);
  // Base plate for the existing truss post (the post itself is the gallery's, unchanged).
  box(room,navyDark,152,y+.08,-21.8,.9,.16,.9);
  // Cooler units on the back wall: housings, louvres, a hazard plinth and a feed pipe up to the roof.
  for(const u of A.units){
    const ux=u.x-d.origin-d.works.site.dx,uz=u.z-d.works.site.dz,h=u.h-y;
    box(room,unitBody,ux,y+.3+h/2,uz,u.w,h-.6,u.d);
    box(room,unitDark,ux,u.h-.12,uz,u.w+.1,.24,u.d+.1);
    for(let k=0;k<5;k++)box(room,black,ux,y+1.2+k*.42,uz+u.d/2+.01,u.w*.6,.12,.04);
    for(let k=0;k<7;k++)box(room,k%2?black:yellow,ux-u.w/2+(k+.5)*u.w/7,y+.15,uz+u.d/2+.02,u.w/7,.3,.04);
    rod(room,steel,ux+1.6,(u.h+top)/2,uz-.6,.36,top-u.h);
    rod(room,teal,ux+1.6,u.h+.4,uz-.6,.42,.3);
  }
  // Planters (planted industrial space): steel boxes with low tropical clumps.
  for(const p of A.planters){
    const px=p.x-d.origin-d.works.site.dx,pz=p.z-d.works.site.dz;
    box(plain,navyDark,px,y+.52,pz,p.w,1.04,p.d);
    box(plain,soil,px,y+1.02,pz,p.w-.2,.06,p.d-.2);
    for(let k=0;k<6;k++){
      const a=k*2.4,r=.3+.15*(k%3);
      const m=part(plain,new T.IcosahedronGeometry(.55+.12*(k%2),0),k%2?leaf:leaf2,px+Math.cos(a)*r*p.w/3,y+1.45+.18*(k%3),pz+Math.sin(a)*r*p.d/3);
      m.scale.y=1.25;
    }
  }
  bake(plain);
  parkAsset('ArenaKit',root=>{
    const names=['Planters','WallTanks','DeckSteel'],parts=names.map(n=>root.getObjectByName(n));
    if(parts.some(o=>!o))return;
    root.position.set(160,y,-20);
    root.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});
    live.add(root);plain.visible=false;
  },'kit-addb6afb');
  // Vent grilles high on the back wall.
  for(const x of [158.6,161.9])for(let k=0;k<5;k++)box(room,black,x,30.2+k*.4,z0+.16,2.6,.16,.06);
  // The two leaves share the same centre seam as the solid volumes.
  const skins=[group(live),group(live)],chunks=[];
  skins[0].name='Transfer wall';skins[1].name='Remaining transfer wall';
  skins.forEach((p,i)=>box(p,navyDark,G.x,20+G.height/2,G.z+(2*i-1)*G.width/4,1.94,G.height,G.width/2));
  const cols=6,rows=5,wd=G.width/cols,ht=G.height/rows;
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const skin=skins[Number(i>=cols/2)],z=tz0+(i+.5)*wd,h=y+(j+.5)*ht;
    const color=j===3?teal:navy;
    box(skin,0x475c76,143,h,z,.14,ht-.014,wd-.015);
    box(skin,0x32455f,142.92,h,z-wd*.46,.06,ht,.057);
    box(skin,j===3?cream:navy,145.04,h,z,.17,ht,wd);
    if(j===3)box(skin,teal,145.139,h+.19,z,.06,.49,wd);
    box(skin,rib,145.14,h,z+.53,.09,ht,.13);
    if((i+j)%2===0){
      const p=group(live);p.name='Wall shard';
      box(p,i%2?0x475c76:color,0,0,0,.24,ht-.07,wd-.05);
      box(p,steel,.14,0,-wd*.39,.09,ht,.1);
      box(p,rib,-.13,-.46,0,.08,.13,wd);
      bake(p);p.visible=false;chunks.push({p,z,h,i,j});
    }
  }
  // Recessed louvres on the same removable sheet as the gallery ribs.
  const skin=skins[1];
  box(skin,rib,142.88,24.3,-11.56,.17,1.96,2.4);
  for(let i=0;i<9;i++)box(skin,steel,142.77,23.5+i*.19,-11.56,.15,.08,2.28).rotation.z=.33;
  for(const leaf of skins)bake(leaf);
  // Fold the painted skin back in short, uneven strips. Each strip has
  // a raw steel reverse, a bright sheared edge and a progressively tighter curl.
  function peel(parent,z,h,side,width,length,seed,top=false){
    const metal=0x91a3b7,salt=Math.sin(7.17*seed),tilt=Math.cos(9.41*seed);
    const point=(u,v,d)=>{
      const angle=(3.85+1.54*salt),phi=angle*u*(1+.16*v*tilt);
      const radius=length/angle;
      const x=145.14+radius*Math.sin(phi)+.37*u*length+Math.sin(phi)*d+v*u*.16*salt;
      const bend=radius*(Math.cos(phi)-1)+.13*u+Math.cos(phi)*d;
      const along=v*width*(1-u*.18)+tilt*.46*u;
      return top?[x,h-bend,z+along]:[x,h+along,z+side*bend];
    };
    const front=[],rim=[];
    function quad(out,a,b,c,d){out.push(...a,...b,...c,...a,...c,...d)}
    for(let n=0;n<7;n++){
      const a=n/7,b=(n+1)/7;
      for(const f of [0,.065]){
        const A=point(a,-.5,f),B=point(a,.5,f),C=point(b,.5,f),D=point(b,-.5,f);
        quad(f?rim:front,A,B,C,D);
      }
      for(const v of [-.5,.5])quad(rim,point(a,v,0),point(b,v,0),point(b,v,.065),point(a,v,.065));
    }
    quad(rim,point(1,-.5,0),point(1,.5,0),point(1,.5,.065),point(1,-.5,.065));
    for(const [verts,col] of [[front,seed%3?0x293d5c:teal],[rim,metal]]){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.computeVertexNormals();
      part(parent,g,col);
    }
  }
  const split=group(live),firstEdge=group(live),lastEdge=group(live);
  split.name='Folded centre seam';firstEdge.name='Torn transfer wall';lastEdge.name='Second torn jamb';
  parkAsset('Fracture',model=>{
    const left=model.getObjectByName('WestRip'),right=model.getObjectByName('EastRip');
    if(!left?.isMesh||!right?.isMesh)return;
    firstEdge.add(left);lastEdge.add(right);
  },'0.582.0-dev');
  let railTemplate;
  for(const [edge,baseZ,s] of [[firstEdge,tz0,1],[lastEdge,tz1,-1],[split,G.z,-1]]){
    for(let j=0;j<11;j++){
      const h=20.33+j*.65,drift=Math.cos(3.8*j+s*2),seed=j+(s>0?17:edge===split?7:3);
      const z=baseZ+(edge===split?0:s*TR.edge(s>0?0:1,h-20));
      box(edge,j%2?steel:rib,144,h,z-s*.11,2.09,.69,.28+.15*drift).rotation.x=.19*drift;
      if(j!==2&&j!==7)peel(edge,z,h,s,j%4===1?1.06:.61,.92+.52*drift+.32*(j%3),seed);
      else box(edge,0x161f2b,145.02,h,z-s*.13,.28,.58,.34);
      if(j===2||j===7)peel(edge,z,h,s,.21,1.85,seed+17);
      // A bent return flange and its exposed fastener strip.
      if(j===3||j===8){
        const v=j===3?-1:1;
        const rail=group(edge,145.08,h,z);
        rail.rotation.x=s*.98+v*.18;rail.rotation.y=-s*.26;
        if(railTemplate)part(rail,railTemplate.geometry,railTemplate.material.clone());
        else{
        let x=0,a=0;
        for(let k=0;k<7;k++){
          const phi=.18+k*.42,dx=.21*Math.cos(phi),da=-.21*Math.sin(phi);
          const strip=box(rail,k===6?steel:teal,x+dx/2,a+da/2,0,.225,.072,.32);
          strip.rotation.z=-phi;
          box(rail,0xe2e0c6,x+dx/2,a+da/2,.154,.225,.092,.026).rotation.z=-phi;
          x+=dx;a+=da;
        }
        railTemplate=bake(rail);
        }
      }
      if(j%3===1)box(edge,0x86a3aa,145.33,h+.18,z-s*.14,.87,.065,.12).rotation.y=s*.66;
    }
    if(edge!==split)for(let i=0;i<7;i++){
      const u=(i+.5)*G.width/14,mid=baseZ+s*u;
      const lip=ttop-TR.edge(s>0?2:3,u);
      box(edge,rib,144,lip-.02,mid,2.12,.18,G.width/14+.02);
      peel(edge,mid,lip,1,G.width/14,.58+.37*Math.sin(i*5+s),i+10,true);
    }
    const mesh=bake(edge);mesh.material.side=T.DoubleSide;
  }
  // Open the existing gallery lining across a box (the lining sits proud of the wall, x139.65..143.3).
  const cuts=[];let meshes=null,wait=0;
  function cutBox(zA,zB,yTop){
    if(!meshes)return false;
    const v=new T.Vector3(),M=new T.Matrix4(),inv=new T.Matrix4();
    for(const m of meshes){
      m.updateWorldMatrix(true,false);live.updateWorldMatrix(true,false);
      inv.copy(live.matrixWorld).invert();
      const toRoom=new T.Matrix4().multiplyMatrices(inv,m.matrixWorld);
      const geo=m.geometry,pos=geo.attributes.position,index=geo.index;
      const tri=index?index.count/3:pos.count/3,n=m.isInstancedMesh?m.count:1;
      let removed=0;
      for(let k=0;k<n;k++){
        if(m.isInstancedMesh)m.getMatrixAt(k,M);else M.identity();
        const full=new T.Matrix4().multiplyMatrices(toRoom,M);
        for(let t=0;t<tri;t++){
          let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
          for(let j=0;j<3;j++){
            const i=index?index.getX(t*3+j):t*3+j;
            v.fromBufferAttribute(pos,i).applyMatrix4(full);
            x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);
            y0=Math.min(y0,v.y);y1=Math.max(y1,v.y);z0=Math.min(z0,v.z);z1=Math.max(z1,v.z);
          }
          if(x1>139.6&&x0<143.3&&z1>zA-.02&&z0<zB+.02&&y1>y+.02&&y0<yTop+.02){
            if(index){index.setX(t*3+1,index.getX(t*3));index.setX(t*3+2,index.getX(t*3))}
            else for(const j of [1,2])pos.setXYZ(t*3+j,pos.getX(t*3),pos.getY(t*3),pos.getZ(t*3));
            removed++;
          }
        }
      }
      if(index)index.needsUpdate=true;else pos.needsUpdate=true;
      m.userData.arenaCut=(m.userData.arenaCut||0)+removed;
    }
    return true;
  }
  function findLining(){
    if(meshes||wait++%6)return;
    const found=[];
    live.traverse(m=>{if(m.isMesh&&/^FoldedBays /.test(m.name))found.push(m)});
    if(found.length){meshes=found;cutBox(g0,g1,gh);cuts.push('gate')}
  }

  const gallery=crawlerGallery(live,d);
  const tick=(time=0)=>{
    findLining();gallery(time);
    const B=d.works.breach,M=d.works.chase;
    skins[0].visible=!B.gateOpen;skins[1].visible=!B.torn;
    split.visible=B.gateOpen&&!B.torn;firstEdge.visible=B.gateOpen;lastEdge.visible=B.torn;
    for(const {p,z,h,i,j}of chunks){
      const event=z<G.z?M?.tear:M?.rip;
      const age=M?.state==='breakout'&&event?M.t-event.at:99;
      p.visible=age<1.83;
      if(!p.visible)continue;
      const t=age,s=z<G.z?-1:1,roll=1.8+i*.64+j*.31;
      const vx=4.8+((i*7+j*3)%6)*.88,vy=1.1+(i+j)%3;
      // Peel the centre plates outward from the flying player and lens.
      const fall=(vy+Math.sqrt(vy*vy+42*(h-20.23)))/21,u=Math.min(fall,t);
      const bounce=Math.max(0,t-fall);
      p.position.set(144.34+vx*(u+.13*(1-Math.exp(-bounce*6))),
        h+vy*u-10.5*u*u+Math.max(0,bounce*(1.98-10.5*bounce)),
        z+(i===2?1:s)*Math.min(i===2?.46:4.84-Math.abs(z-G.z),t*(16+j*.52)));
      p.rotation.set(s*roll*u,roll*u*.47,Math.PI*.5*Math.min(1,u/fall)+Math.sin(u*Math.PI/fall)*s*1.55);
      p.scale.setScalar(Math.max(.001,1-Math.max(0,t-1.43)/.4));
    }
  };
  tick.state=()=>({cut:!!d.works.breach.gateOpen,cuts:d.works.breach.torn?['first','second']:d.works.breach.gateOpen?['first']:[]});
  return tick;
}
