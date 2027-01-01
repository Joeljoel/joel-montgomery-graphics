import {ledgeLeaves} from './rim-leaves.js?v=rim-profile-1636';
import {finishShrubs} from './wave-shrub.js?v=0.1731.0-dev';
import {shellBakeSteps} from './shell-bake-steps.js?v=0.1513.0-dev';
import {indexStaticStone} from './exact-static-index.js?v=0.1731.0-dev';
import {ROCK,rockPart,bakeStone} from './splash-sandstone.js?v=0.1513.0-dev';
import * as T from './vendor/three.module.min.js';
import {southRock,line,crest} from './canopy-south-rock.js?v=0.1513.0-dev';
import {group,part} from './models.js?v=0.1731.0-dev';
import {eastRock,eastRockFace} from './canopy-east-rock.js?v=0.1513.0-dev';
import {westRock,westRockFace,northRock,northRockFace} from './canopy-west-rock.js?v=0.1513.0-dev';

// Set the old cliff render back behind the east pipe's fitted stone. As
// with the core, leave the existing perimeter collider and skyline intact.
function outletPocket(q,x,y,z){
  if(!q)return 0;
  const u=Math.abs(q.across(x,z)),v=q.along(x,z);
  const ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
  return (1-ease(u,4.7,8.75))*(1-ease(y,28,31))*(1-ease(Math.abs(v),3.2,7))*Math.max(0,v+1.35);
}

// Keep the bluff beyond the low handrail. The taller east wall gets a
// shallow rock facing on its landward side.
export function canopyRim(parent,d,forest,oldTurn){
  const work=canopyRimSteps(parent,d,forest,oldTurn);
  for(;;){const r=work.next();if(r.done)return r.value;}
}
export function* canopyRimSteps(parent,d,forest,oldTurn,detail){
  // In the park the leaves go into the existing shadow-casting detail
  // cells. Standalone rim builds have no detail pass to collect them.
  const plants=detail||group(parent);
  const c=d.canopy,stone=new T.CylinderGeometry(.88,1,2,8),
    mass=new T.DodecahedronGeometry(1),leaf=new T.IcosahedronGeometry(1);
  const shale=[0x856850,0x967658,0x92715a],sand=[0xbb936c,0xc69f78,0xb08c67],
    green=[0x33804a,0x4a903b,0x79aa39,0x9bbd43];
  for(const sector of ['south','east','northwest']){
    yield;
    const east=sector!=='south',nw=sector==='northwest';
    const bed=group(parent),inlet=sector==='east'?c.geom.sideInlets?.[0]:null;
    const crowns=[],ledge=[],tufts=[],south=[],bank=[],bend=[],shelves=[],corner=[];
    let run=0,pocket=0;
    let i=0;
    for(const {a,b,ridgeBack} of east?c.rim:c.edgeRails){
      if(ridgeBack)continue;
      // Stop before the concrete inlet. The north-east tunnel has its own bluffs.
      if(nw ? Math.max(a[0],b[0])>108 : Math.min(a[0],b[0])<(east?188:69))continue;
      const shortcut=nw&&a[0]<40,west=nw&&westRock(a,b);
      const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),
        yaw=-Math.atan2(dz,dx),count=Math.ceil(len/5.4);
      if(!east){if(!bank.length)bank.push(a);bank.push(b)}
      for(let j=0;j<count;j++,i++){
        yield;
        const t=(j+(nw&&!shortcut ? .5 : 0))/count,x=a[0]+dx*t,z=a[1]+dz*t,
          wobble=Math.sin(i*2.73),back=shortcut?1.94:nw?1.8:east?2:3.3,
          top=shortcut?29.7+.65*Math.sin(i*.79)+.4*wobble:30.7+1.55*Math.sin(i*.79)+wobble,step=24.7+.9*Math.cos(i*1.47);
        function layer(geo,col,u,v,y,w,h,r,host=bed){
          const X=x+(dx*u-dz*v)/len,Z=z+(dz*u+dx*v)/len;
          const reach=geo===stone?.92*Math.max(w,r):geo===mass?1.9:.75;
          const push=inlet?outletPocket(inlet,X+inlet.dx*reach,y,Z+inlet.dz*reach):0;
          // Last planted column beside the stair. Its two rock drums
          // are part of the old return. Preserve the grass cap and fig.
          const drum=oldTurn&&geo===stone&&sector==='east'&&a[0]===198&&b[0]===188&&j===2;
          const m=part(drum?oldTurn:host,geo,col,X-push*(inlet?.dx||0),y,Z-push*(inlet?.dz||0));
          if(geo===stone||sand.includes(col))rockPart(m,ROCK.high);
          m.scale.set(w,h,r);
          m.rotation.set(.038*wobble,yaw,.065*Math.cos(i*2),'YXZ');
          return m;
        }
        // Long buried toes overlap neighbouring columns, even on the bends.
        // Keep the cross-wall turbine pipe clear, including tilted block corners.
        const foot=nw&&x===47&&Math.abs(z+105)<7.2?22.5:step-20;
        const railEnd=sector==='east'&&a[0]===220&&b[0]===227&&j<3;
        // The west terrace has its own fitted strata beneath this same crown.
        if(nw&&northRock(a,b,j)){
          // Fitted ledges front these four columns. Same rear face as before.
          ledge.push([x,top]);
          layer(stone,shale[i%3],0,back+.54,(step+foot)/2,4.95,(step-foot)/2,2.6);
          layer(stone,sand[(i+1)%3],0,back+.54,(step+top)/2-.4,4.7,(top-step)/2+.4,2.54);
        }else if(west){
          // Bedded stone fronts the boardwalk here. Hold these drums behind
          // it and inside the corner; their outer side stays where it was.
          const turn=b[0]===47?j===count-1?-1.2:0:j===0?1.45:0,w=4.95-Math.abs(turn);
          crowns.push([x,z,top]);
          layer(stone,shale[i%3],turn,back+.54,(step+foot)/2,w,(step-foot)/2,2.6);
          layer(stone,sand[(i+1)%3],turn,back+.54,(step+top)/2-.4,w-.25,(top-step)/2+.4,2.54);
        }else if(!east){
          // Laid sandstone fronts the court side. Hold the drums behind it;
          // their outer side, crown and planting stay where they were.
          south.push([run+t*len,top-.35]);
          layer(stone,shale[i%3],0,back+.54,(step+foot)/2,4.95,(step-foot)/2,2.6);
          layer(stone,sand[(i+1)%3],0,back+.54,(step+top)/2-.4,4.7,(top-step)/2+.4,2.54);
        }else if(railEnd||sector==='east'&&eastRock(a,b,j)){
          // Seat the first three drums behind the return to the south rail.
          // Keep the boardwalk stations and planted crowns independent.
          if(railEnd)corner.push([t*len,top]);
          else bend.push([x,z,top]);
          layer(stone,shale[i%3],0,back+.54,(step+foot)/2,4.95,(step-foot)/2,2.6);
          layer(stone,sand[(i+1)%3],0,back+.54,(step+top)/2-.4,4.7,(top-step)/2+.4,2.54);
        }else if(!shortcut){
          layer(stone,shale[i%3],0,back,(step+foot)/2,4.95,(step-foot)/2,3.14);
          layer(stone,sand[(i+1)%3],0,back,(step+top)/2-.4,4.7,(top-step)/2+.4,3.08);
        }
        const slab=layer(mass,0x527d36,0,back,top-.18,4.8,1.05,3.16);
        if(nw)forest.lip(slab);
        const start=bed.children.length;
        layer(mass,green[i%3],.6,back+.1,top+1.1,3.45,shortcut?1.7+.45*wobble:2.3+wobble,2.9);
        layer(leaf,green[1+i%3],-1.5,back-1.32,top+.35,2.4,1.66,1.6);
        const offset=back-.26;
        forest.crest(bed,start,sector,x-dz*offset/len,top-.17,z+dx*offset/len,
          yaw+i*2.39,1.15+.12*wobble,(shortcut?.86:1.16)+.28*wobble,1.12-.07*wobble);
        if(i%3!==1&&!shortcut){
          if(nw&&northRock(a,b,j))tufts.push([x-.94,step+.13]);
          else if(sector==='east'&&eastRock(a,b,j))shelves.push([x+.94*dx/len,z+.94*dz/len,step+.13]);
          else if(!west&&east&&!(railEnd&&j===0))layer(mass,sand[i%3],1.15,back-1.82,step-.65,2.38,1.24,1.53);
          const rail=east?null:c.geom.groundAt(x+.94*dx/len,z+.94*dz/len)+1.3-(step+.13);
          const fan=ledgeLeaves(sector,pocket++,x*.73+z*1.81,rail);
          const m=layer(fan,green[i%3],.94,back-(west?1.7:2),step+.13,1,1,1,plants);
          m.rotation.set(0,yaw,0);
        }
      }
      run+=len;
    }
    yield;if(south.length)southFace(parent,c,bank,south);
    yield;const northShade=ledge.length?northRockFace(bed,ledge,tufts):null;
    yield;const shade=crowns.length?westRockFace(bed,crowns):null;
    yield;const bendShade=bend.length?eastRockFace(bed,bend,shelves,c.geom.groundAt,corner):null;
    yield;const mesh=yield* shellBakeSteps(bed,'Canopy Court '+sector+' perimeter bluffs');
    yield;
    if(mesh){const after=shade?.(mesh)??0;northShade?.(mesh,after);bendShade?.(mesh)}
    if(mesh){mesh.castShadow=false;
      // Permanent, independently baked bluffs. Exact indexed payload only.
      const count=mesh.geometry.attributes.position.count;
      if(count===({south:24948,east:38784,northwest:55248})[sector])indexStaticStone(mesh);
    }
  }
  if(!detail&&plants.children.length){
    const sources=plants.children.slice(),m=yield* shellBakeSteps(plants);
    finishShrubs(m,sources);
  }
}

// The court side of the long south bluff, wrapped round its open end by the falls.
function southFace(parent,c,bank,stations){
  const turn=[[64.7,10.2],[64.7,6.6],[66.2,4.5]],path=line([...turn,...bank]);
  const lead=path.stops[turn.length],ground=c.geom.groundAt;
  const foot=s=>{
    if(s<lead+1.5)return 13;
    const [x,z]=path.at(s,.2);
    return ground(x,z)-1.2;
  };
  southRock(parent,'Canopy Court south wall sandstone',[{path,foot,
    top:crest(stations.map(([s,y])=>[s+lead,y])),front:-.50,vary:.34,recess:.62,back:2.7}],5813);
}

// Scalloped beds across the whole north cliff. Keep the deeper shelves
// above the timber walk and use shallower stone at rail and head height.
function sandstoneRidge(parent,{a,b},segments){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  const ux=dx/len,uz=dz/len;
  const same=(p,q)=>p[0]===q[0]&&p[1]===q[1];
  const preceding=segments.find(s=>same(s.b,a)),following=segments.find(s=>same(s.a,b));
  const normal=(u)=>{
    const other=u<=0?preceding:u>=len?following:null;
    if(!other)return [-uz,ux];
    const ox=other.b[0]-other.a[0],oz=other.b[1]-other.a[1],ol=Math.hypot(ox,oz);
    const nx=-uz-oz/ol,nz=ux+ox/ol,n=Math.hypot(nx,nz);
    return [nx/n,nz/n];
  };
  const point=(u,y,depth)=>{
    const [nx,nz]=normal(u);
    return [a[0]+ux*u+nx*depth,y,a[1]+uz*u+nz*depth];
  };
  const h=35.2;
  const start=preceding?0:-.42,end=following?len:len+.42;
  const beds=[
    [20.5,23.8,.48,0x92613f],[23.8,25.5,.57,0xb87849],
    [25.5,27.45,.67,0xc48852],[27.45,29.15,.74,0xa86b46],
    [29.15,30.65,1.04,0xc88b54],[30.65,32.22,1.73,0xd9955c],
    [32.22,h-.65,2.35,0xe1a467],[h-.65,h+.16,1.50,0xc68350],
  ];
  const shape=(u,t,i)=>{
    const [bottom,top,reach]=beds[i];
    // Use world position for the waves in each layer so corners meet with
    // the same bedding heights. The shallow groove is shared by both layers.
    const x=a[0]+ux*u,z=a[1]+uz*u,seed=x*.46+z*.31;
    const wobble=j=>.22*Math.sin(seed+j*.8)+.12*Math.sin(seed*1.81-j*1.25);
    const y=bottom+wobble(i)+(top-bottom+wobble(i+1)-wobble(i))*t;
    const scallop=.83+.14*Math.sin(seed*1.24+i*.83)+.08*Math.sin(seed*2.11-i);
    const base=.25+.10*Math.sin(seed*.8);
    const lip=Math.pow(Math.sin(Math.PI*t),.63)*(.77+.23*t);
    const depth=-(base+reach*scallop*lip);
    return point(u,y,depth);
  };
  const count=Math.ceil(len/1.1),vertical=6;
  for(let i=0;i<beds.length;i++){
    const pos=[],index=[];
    for(let j=0;j<=count;j++){
      const u=start+(end-start)*j/count;
      for(let k=0;k<=vertical;k++){
        pos.push(...shape(u,k/vertical,i));
        if(j&&k){
          const m=pos.length/3-1,n=vertical+1;
          index.push(m-n-1,m-n,m,m-n-1,m,m-1);
        }
      }
    }
    // Turn the crown back down behind the rim so high camera angles still
    // see a solid shelf.
    if(i===beds.length-1){
      const cap=pos.length/3;
      for(let j=0;j<=count;j++){
        const u=start+(end-start)*j/count,front=shape(u,1,i);
        pos.push(...front,...point(u,front[1]-.24,2.13));
        if(j){const n=cap+j*2;index.push(n-2,n+1,n,n-2,n-1,n+1)}
      }
    }
    for(const side of [0,1]){
      if(side?following:preceding)continue;
      const cap=pos.length/3,u=side?end:start;
      for(let k=0;k<=vertical;k++){
        const front=shape(u,k/vertical,i);
        pos.push(...front,...point(u,front[1],2.13));
        if(k){
          const n=cap+k*2;
          if(side)index.push(n-2,n,n+1,n-2,n+1,n-1);
          else index.push(n-2,n+1,n,n-2,n-1,n+1);
        }
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setIndex(index);geo.computeVertexNormals();
    rockPart(part(parent,geo,beds[i][3]),ROCK.natural);
  }
  // Root the planting on rounded lips and hang alternating broad leaves
  // along the curved rock face. All of this joins the existing static bake.
  const leaf=new T.OctahedronGeometry(1),moss=new T.IcosahedronGeometry(1,0);
  const greens=[0x45833c,0x639e37,0x82b341,0xacc44a];
  const yaw=-Math.atan2(dz,dx);
  const rockAt=(u,y)=>{
    for(let i=0;i<beds.length;i++){
      const lo=shape(u,0,i)[1],hi=shape(u,1,i)[1];
      if(y<=hi)return shape(u,Math.max(0,(y-lo)/(hi-lo)),i);
    }
    return shape(u,1,beds.length-1);
  };
  for(let u=1.8,j=0;u<len-.9;u+=3.85+.75*Math.sin(j++*2.8)){
    const bed=j%3===1?6:7,root=shape(u,.68,bed);
    const plant=part(parent,moss,0x768c3d,root[0]+.14*uz,root[1]+.1,root[2]-.14*ux);
    plant.rotation.y=yaw;
    plant.scale.set(.98+.30*Math.sin(u),.31,.56);
    for(let k=0;k<7;k++){
      const angle=k*2.4,x=root[0]+.50*Math.cos(angle)+.18*uz,z=root[2]+.50*Math.sin(angle)-.18*ux;
      const frond=part(parent,leaf,greens[k%4],x,root[1]+.24,z);
      frond.rotation.set(.18,angle,.46,'YXZ');
      frond.scale.set(.85,.12,.27);
    }
    for(let strand=0;strand<3;strand++){
      const long=(bed===7?8:6)+(strand===1?2:0)+(j%2);
      let depthLimit=0;
      for(let k=0;k<long;k++){
        const t=k/(long-1),along=u+(strand-1)*.40+.18*Math.sin(7*t+strand)+((k%2)-.5)*.25;
        const y=root[1]+.13-k*.267,rock=rockAt(along,y);
        const edge=point(along,y,0);
        const out=(rock[0]-edge[0])*uz-(rock[2]-edge[2])*ux;
        // Follow the lip and let the vine hang across the crevice below it.
        depthLimit=Math.max(out+.26,depthLimit-.22);
        const offshoot=part(parent,leaf,greens[(j+k+strand)%4],...point(along,y,-depthLimit));
        offshoot.rotation.set(.06,yaw+.35*Math.sin(k+strand),(k%2?1:-1)*.51,'YXZ');
        offshoot.scale.set(.30*(1-.32*t),.34*(1-.42*t),.14);
      }
    }
  }
}

// Solid section through the rim, with the bank-facing toe buried below
// the terrain grid. Local +X follows the boundary and +Z points outwards.
// The caller bakes these into the same cells as the old wall panels.
export function rimSection(parent,r,ridgeSegments,eastInlet){
  const {a,b,h}=r,dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  if(a[0]===110&&b[0]===126)return false; // concrete pipe surround
  const shoulder=Math.min(a[0],b[0])>=108&&Math.max(a[0],b[0])<=128;
  if(!shoulder&&Math.max(a[0],b[0])<188&&h<31)return false;
  if(r.ridgeBack){sandstoneRidge(parent,r,ridgeSegments);return true}
  const count=Math.ceil(len/3.9),yaw=-Math.atan2(dz,dx);
  const colors=[0x806450,0x997557,0xb78c67];
  // Fitted stone fronts the west pipe shoulder at this panel's old reach.
  const shoulderInset=Math.min(a[0],b[0])===108&&Math.max(a[0],b[0])===110?.5:0;
  let prev;
  for(let i=0;i<=count;i++){
    const u=i/count,along=(len+1.2)*u-.6;
    const seed=a[0]*.27+a[1]+i*2.4,rough=Math.sin(seed),peak=h+.25+.44*Math.cos(seed*2);
    const edge=[16,23.2+.55*rough,25.5+.49*Math.cos(seed),peak];
    // Recess the three front edges under the shallow beds at the south rail.
    const inset=a[0]===220&&b[0]===227&&i<3?.29:shoulderInset;
    const offsets=[-.5+inset,-.35+.14*rough+inset,-.16+.16*Math.cos(seed)+inset,.1+.17*rough];
    if(prev)for(let k=0;k<colors.length;k++){
      const pts=[],face=(right,end,back)=>{
        const s=right?{edge,offsets}:prev,j=k+end;
        return [(right ? .5 : -.5)*(along-prev.along),s.edge[j],back?2.25:s.offsets[j]];
      };
      const quad=(a,b,c,d)=>pts.push(...a,...b,...c,...a,...c,...d);
      const l=face(0,0,0),r=face(1,0,0),L=face(0,1,0),R=face(1,1,0);
      const p=face(0,0,1),q=face(1,0,1),P=face(0,1,1),Q=face(1,1,1);
      quad(l,L,R,r);quad(p,q,Q,P);
      if(i===1)quad(l,p,P,L);
      if(i===count)quad(r,R,Q,q);
      if(k===colors.length-1)quad(L,P,Q,R);
      const geo=new T.BufferGeometry();
      const t=(prev.along+along)/(2*len),X=a[0]+dx*t,Z=a[1]+dz*t;
      if(eastInlet){
        const cx=dx/len,sz=dz/len,du=eastInlet.dx*cx+eastInlet.dz*sz,dv=-eastInlet.dx*sz+eastInlet.dz*cx;
        for(let j=0;j<pts.length;j+=3){
          const u=pts[j],v=pts[j+2];
          const push=outletPocket(eastInlet,X+u*cx-v*sz,pts[j+1],Z+u*sz+v*cx);
          pts[j]-=push*du;pts[j+2]-=push*dv;
        }
      }
      geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
      geo.computeVertexNormals();
      const mesh=part(parent,geo,colors[k],X,0,Z);
      mesh.rotation.y=yaw;rockPart(mesh,ROCK.high);
    }
    prev={edge,offsets,along};
  }
  return true;
}
