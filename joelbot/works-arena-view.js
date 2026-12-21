// v0.413 Filter Works boss arena, milestone 1: the visible blockout for greybox.js worksArena().
// Room space (works-local), same frame as the pump gallery. Static parts go into the gallery's baked
// room; only the glass and the gate leaf stay live. No lights, no shadows from the roof, no runtime cost
// beyond the gate leaf. Visual language follows the gallery and the approved concept: navy corrugated
// walls with a cream and teal band, a broad cream fighting floor in a yellow box, grated drains, a
// barred bay beside the old transfer pipe, cooler units, planters and a high yellow-railed catwalk.
import * as T from './vendor/three.module.min.js';
import {group,part,box,rod,bake} from './models.js?v=0.10.0';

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
      if(from>25.5)box(room,navy,px,(from+25.5)/2,pz,sx,from-25.5,sz);
      box(room,navy,px,(25.5+top)/2,pz,sx,top-25.5,sz);
      for(let u=a+1;u<b;u+=1.15){
        if(gap)continue;
        const rx=alongX?ax+u:ax,rz=alongX?az:az+u;
        box(room,rib,rx,(y+24.4)/2,rz,alongX?.14:.2,24.4-y,alongX?.2:.14);
      }
      box(room,navyDark,px,y+.18,pz,sx+.02,.36,sz+.02);
    }
  };
  band(xw,z0+.06,x1,z0+.06);                 // north (back) wall
  band(x1-.06,z0,x1-.06,zs);                 // east wall
  // West wall: the lining is static above the tear line (y26.6); below it, around the gate, it is live
  // (tearSkin) so the crawler's milestone-2 tear can remove exactly what the colliders remove.
  const TR=A.tear,tz0=TR.z0,tz1=TR.z1,ttop=TR.top;
  band(xw+.06,z0,xw+.06,zs,[tz0-z0,tz1-z0],ttop);
  // South: the reused pressure-bay wall. A barred, grated bay faces the old transfer pipe behind it.
  box(room,navyDark,cx,(y+top)/2,zs-.07,W,top-y,.1);
  box(room,cream,cx,24.7,zs-.12,W,.6,.06);box(room,teal,cx,25.25,zs-.12,W,.5,.06);
  for(let x=xw+2.2;x<163.6;x+=.42)box(room,steel,x,(y+.4+29.6)/2,zs-.34,.09,29.6-y-.4,.09);
  for(const yy of [y+.4,23,26.2,29.6])box(room,yellow,(xw+2+163.8)/2,yy,zs-.36,163.8-xw-2,.14,.16);
  for(const x of [xw+2,163.8])box(room,navy,x,(y+30.1)/2,zs-.42,.32,30.1-y,.32);
  // Catwalk on brackets along north and east, yellow rail, kick plate.
  for(const c of A.catwalks){
    const cxw=c.x-d.origin-d.works.site.dx,czw=c.z-d.works.site.dz,thick=c.h-(c.h-c.thickness);
    box(room,grate,cxw,c.h-.12,czw,c.w,.24,c.d);
    box(room,yellow,cxw,c.h+.06,czw,c.w+.02,.04,c.d+.02);
  }
  const rail=(ax,az,bx,bz)=>{
    const l=Math.hypot(bx-ax,bz-az),alongX=Math.abs(bx-ax)>Math.abs(bz-az);
    for(const yy of [28.15,28.75])box(room,yellow,(ax+bx)/2,yy,(az+bz)/2,alongX?l:.08,.08,alongX?.08:l);
    for(let u=0;u<=l;u+=1.6){
      const px=ax+(bx-ax)*u/l,pz=az+(bz-az)*u/l;
      box(room,yellow,px,28.15,pz,.1,1.2,.1);
    }
    // Brackets back to the wall under the deck.
    for(let u=.8;u<l;u+=3.2){
      const px=ax+(bx-ax)*u/l,pz=az+(bz-az)*u/l;
      if(alongX)box(room,navyDark,px,26.95,(pz+z0)/2,.12,.12,pz-z0);
      else box(room,navyDark,(px+x1)/2,26.95,pz,x1-px,.12,.12);
    }
  };
  rail(xw+.2,z0+1.8,x1-1.8,z0+1.8);
  rail(x1-1.8,z0+1.8,x1-1.8,zs-2.2);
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
    box(room,navyDark,px,y+.52,pz,p.w,1.04,p.d);
    box(room,soil,px,y+1.02,pz,p.w-.2,.06,p.d-.2);
    for(let k=0;k<6;k++){
      const a=k*2.4,r=.3+.15*(k%3);
      const m=part(room,new T.IcosahedronGeometry(.55+.12*(k%2),0),k%2?leaf:leaf2,px+Math.cos(a)*r*p.w/3,y+1.45+.18*(k%3),pz+Math.sin(a)*r*p.d/3);
      m.scale.y=1.25;
    }
  }
  // Vent grilles high on the back wall.
  for(const x of [158.6,161.9])for(let k=0;k<5;k++)box(room,black,x,29.6+k*.4,z0+.16,2.6,.16,.06);
  // The gate: Joelbot-sized barred leaf in a hazard frame. Shut in the campaign until the milestone-2
  // chase; then it rises for Joelbot and the crawler tears the frame wider. Everything that can move or
  // tear is live; the rest of the room stays in the gallery bake.
  // Portal through the wall and the gallery lining: x 139.65 (gallery face) .. 146.35 (arena face).
  const frame=143,fw=6.7,faces=[frame-fw/2-.03,frame+fw/2+.03];
  const portal=group(live);portal.name='Arena gate portal';
  const jambs=[-1,1].map(s=>{
    const jz=G.z+s*(G.width/2+.16),j=group(portal,frame,0,jz);
    box(j,navyDark,0,(y+gh+.3)/2,0,fw,gh+.3-y,.32);
    for(const fx of faces)for(let k=0;k<6;k++)box(j,k%2?black:yellow,fx-frame,y+.27+k*.55,0,.04,.55,.33);
    box(j,navyDark,0,(y+gh)/2,-s*.34,fw-.1,G.height,.04);
    bake(j);return {g:j,s,z:jz};
  });
  const header=group(portal,frame,gh+.16,G.z);
  box(header,navyDark,0,0,0,fw,.32,G.width+.64);
  for(const fx of faces)for(let k=0;k<7;k++)box(header,k%2?black:yellow,fx-frame,0,-G.width/2-.32+(k+.5)*(G.width+.64)/7,.04,.32,(G.width+.64)/7);
  box(header,navyDark,0,-.18,0,fw-.1,.04,G.width);
  bake(header);
  box(room,grate,frame,y+.02,G.z,fw,.04,G.width);
  const lamp=box(live,red,faces[0]-.06,gh+.62,G.z,.12,.22,.22);
  const leafG=group(live,frame,0,G.z);leafG.name='Arena gate';
  for(let k=0;k<7;k++)box(leafG,steel,0,(y+gh)/2,-G.width/2+(k+.5)*G.width/7,.11,G.height,.11);
  for(const yy of [y+.12,y+1.6,gh-.12])box(leafG,yellow,0,yy,0,.18,.14,G.width);
  box(leafG,navy,0,y+.85,G.width/2-.35,.24,.5,.3);
  bake(leafG);
  // Tear skin: the wall pieces the colliders remove on the tear (drawn here, not by the generic loop),
  // and the matching lining on the arena face.
  const tearSkin=group(live);tearSkin.name='Arena gate cheeks';
  for(const b of TR.pieces){
    const bx=b.x-d.origin-d.works.site.dx,bz=b.z-d.works.site.dz;
    box(tearSkin,0x587287,bx,b.h-b.thickness/2,bz,b.w,b.thickness,b.d);
  }
  for(const [a0,a1,from] of [[tz0,g0,y],[g1,tz1,y],[g0,g1,gh]]){
    const mid=(a0+a1)/2,l=a1-a0,ax=xw+.06;
    if(from<24.4)box(tearSkin,navy,ax,(from+24.4)/2,mid,.12,24.4-from,l);
    box(tearSkin,cream,ax,24.7,mid,.13,.6,l);box(tearSkin,teal,ax,25.25,mid,.13,.5,l);
    box(tearSkin,navy,ax,(25.5+ttop)/2,mid,.12,ttop-25.5,l);
    if(from===y)box(tearSkin,navyDark,ax,y+.18,mid,.14,.36,l);
  }
  bake(tearSkin);
  // Torn remains: bent cheeks curled outward against the new edges (inside the wall thickness or flat
  // on its faces, never in the walking line), a buckled lintel and the crushed leaf against the arena wall.
  const torn=group(live);torn.name='Arena gate torn frame';torn.visible=false;
  const bent=[];
  for(const sd of [-1,1])for(const f of [-1,1]){
    // Each torn cheek peels flat against its wall face (gallery x143 / arena x145), curling away from the hole.
    const edge=sd<0?tz0:tz1,fx=f<0?143-.1:145+.1,g=group(torn,fx,0,edge);
    const plate=group(g,0,0,0);
    box(plate,0x587287,0,(y+ttop)/2,sd*.62,.16,ttop-y,1.24);
    box(plate,navyDark,f*.05,(y+gh)/2,sd*.2,.12,gh-y,.4);
    for(let k=0;k<6;k++)box(plate,k%2?black:yellow,f*.1,y+.27+k*.55,sd*.2,.04,.55,.38);
    bake(plate);bent.push({g,plate,s:sd,f});
  }
  const lintel=group(torn,frame,ttop-.25,(tz0+tz1)/2);
  box(lintel,navyDark,0,0,0,fw-.3,.4,tz1-tz0+.2);
  for(let k=0;k<9;k++)box(lintel,k%2?black:yellow,faces[0]-frame+.1,-.02,tz0-(tz0+tz1)/2+(k+.5)*(tz1-tz0)/9,.05,.38,(tz1-tz0)/9);
  bake(lintel);
  const crushed=group(torn,xw+.45,y,tz0-1.25);
  for(let k=0;k<7;k++)box(crushed,steel,.05*k,G.height/2*.9,-G.width/2+(k+.5)*G.width/7,.11,G.height*.9,.11).rotation.x=.18*(k%3-1);
  box(crushed,yellow,0,.4,0,.2,.14,G.width);box(crushed,yellow,.12,2.1,0,.2,.14,G.width);
  crushed.rotation.set(0,Math.PI/2,.2);bake(crushed);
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
  let lift=0,last=null;
  const tick=(time=0)=>{
    findLining();
    const B=d.works.breach,dt=last==null?0:Math.min(.1,Math.max(0,time-last));last=time;
    // The leaf rises into the lintel for Joelbot (never in ordinary play before the chase).
    const open=!!A.gateBlock.broken;
    lift=open?(B&&!B.done&&!B.torn?Math.min(1,lift+dt/.85):1):0;
    leafG.position.y=lift*(G.height+.1);
    leafG.visible=!B?.torn&&lift<1;
    lamp.visible=!open;
    // Tear: the cheeks tremble under the grip, then the skin goes with the colliders and the plates curl.
    const M=d.works.chase,tt=M?.state==='breakout'?M.t+1.01:B?.torn?9:0;
    const grip=Math.max(0,Math.min(1,(tt-1.5)/.85)),k=Math.max(0,Math.min(1,(tt-2.35)/.4));
    const torn2=!!B?.torn;
    if(torn2&&meshes&&!cuts.includes('tear')){cutBox(tz0,tz1,ttop);cuts.push('tear')}
    tearSkin.visible=!torn2;portal.visible=!torn2;torn.visible=torn2;
    for(const j of jambs){j.g.position.z=j.z+j.s*.12*grip*Math.sin(tt*40);j.g.rotation.x=-j.s*.06*grip}
    header.rotation.x=.04*grip*Math.sin(tt*33);
    for(const b of bent){b.plate.rotation.y=b.f*b.s*(.12+.22*k);b.plate.rotation.z=b.f*.05*k}
    lintel.rotation.z=.08+.06*k;lintel.position.y=ttop-.25+.25*k;
  };
  tick.state=()=>({cut:cuts.length>0,cuts:[...cuts]});
  return tick;
}
