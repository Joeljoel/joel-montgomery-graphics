import * as T from './vendor/three.module.min.js';
import {BORE} from './gap-outlet-flight.js';

// The three pipes that pour into the Gap: Palm, Canopy and Filter Works. One casting and one bore, shared by all.
// Every part is turned on the water's own axis (BORE), so lip, flange, gasket and bore are concentric with it.
// Only the wall casting is upright: its boss carries the leaning flange, so there is no wedge-shaped gap to hide.
// Units are the Palm pipe's metres, from the wall socket, +x out of the wall. Filter Works is the same at 0.76.
const COS=Math.cos(BORE.lean),SIN=Math.sin(BORE.lean),TAN=Math.tan(BORE.lean);
const PLATE=.14,END=-7;
// A frame is an origin, an outward axis and an 'up'. s runs along the axis (0 at the mouth, or the plate face).
const PIPE={o:[BORE.out,BORE.up,0],a:[COS,-SIN,0],u:[SIN,COS,0]};
const WALL={o:[PLATE,BORE.up+(BORE.out-PLATE)*TAN,0],a:[1,0,0],u:[0,1,0]};
const STEEL=[.180,.268,.338],CAST=[.118,.182,.234],WORN=[.285,.395,.470],GASKET=[.010,.016,.022],BOLT=[.500,.560,.600];

export const outletFaces=feed=>({
  palm:{x:feed.recess.x,y:13.2,z:feed.spout.z,scale:1,heading:1},
  canopy:{x:feed.canopy.x,y:feed.canopy.y,z:feed.canopy.z,scale:1,heading:-1},
  works:feed.worksOutlet.face
});

// Profiles are drawn from the inside of the bore, over the lip and back to the wall; that order makes every
// face point outward. Normals are exact, so flats stay flat and the small radii carry the highlights.
function turning(){
  const position=[],normal=[],color=[],index=[];
  function vertex(f,s,r,t,[ns,nr],tint,face=t){
    const c=Math.cos(t),q=Math.sin(t),fc=Math.cos(face),fq=Math.sin(face);
    for(let k=0;k<3;k++){
      position.push(f.o[k]+f.a[k]*s+r*(f.u[k]*q+(k===2?c:0)));
      normal.push(f.a[k]*ns+nr*(f.u[k]*fq+(k===2?fc:0)));
    }
    color.push(...tint);
    return position.length/3-1;
  }
  // ring: {f, s (or s(t)), r, n:[along, outward], tint}
  function strip(rings,around=64){
    const base=position.length/3,step=2*Math.PI/around;
    for(const {f,s,r,n,tint} of rings)for(let i=0;i<around;i++)
      vertex(f,typeof s==='function'?s(i*step):s,r,i*step,n,tint);
    for(let j=1;j<rings.length;j++)for(let i=0;i<around;i++){
      const k=(i+1)%around,a=base+(j-1)*around,b=a+around;
      if(rings[j-1].r)index.push(a+i,a+k,b+i);
      if(rings[j].r)index.push(a+k,b+k,b+i);
    }
  }
  const line=(f,s0,r0,s1,r1,tint,end=tint)=>{
    const l=Math.hypot(s1-s0,r1-r0),n=[(r1-r0)/l,(s0-s1)/l];
    strip([{f,s:s0,r:r0,n,tint},{f,s:s1,r:r1,n,tint:end}]);
  };
  // A radius whose normal swings from angle a to b (0 = along the axis, 90 = outward). side -1 is a hollow fillet.
  const round=(f,s,r,radius,a,b,steps,tint,end=tint,side=1)=>strip(Array.from({length:steps+1},(_,i)=>{
    const k=i/steps,t=(a+(b-a)*k)*Math.PI/180,n=[Math.cos(t),Math.sin(t)];
    return {f,s:s+side*radius*n[0],r:r+side*radius*n[1],n,tint:tint.map((v,h)=>v+(end[h]-v)*k)};
  }));
  // Faceted hex nut with the end of its stud.
  function nut(f,s,r,t,size){
    const o=f.o.map((v,k)=>v+f.a[k]*s+r*(f.u[k]*Math.sin(t)+(k===2?Math.cos(t):0))),g={...f,o};
    const path=[[.165,0],[.165,.046],[.115,.046],[.115,.088],[.090,.110],[-.012,.110]];
    for(let j=1;j<path.length;j++){
      const [s0,r0]=path[j-1],[s1,r1]=path[j],l=Math.hypot(s1-s0,r1-r0),n=[(r1-r0)/l,(s0-s1)/l];
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3,b=a+Math.PI/3,m=a+Math.PI/6;
        const p=vertex(g,s0*size,r0*size,a,n,BOLT,m),q=vertex(g,s1*size,r1*size,a,n,BOLT,m);
        const P=vertex(g,s0*size,r0*size,b,n,BOLT,m),Q=vertex(g,s1*size,r1*size,b,n,BOLT,m);
        if(r0)index.push(p,P,q);
        index.push(P,Q,q);
      }
    }
  }
  function geometry(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
    geo.setIndex(index);geo.computeBoundingBox();geo.computeBoundingSphere();
    return geo;
  }
  return {strip,line,round,nut,geometry};
}

// Steel wears dark with depth. It is truly black before the far end, so the end has no outline.
const deep=s=>{const k=Math.exp(s/1.2)*Math.max(0,1+s/6.6);return [.150*k,.215*k,.262*k]};

export function castingGeometry(){
  const {strip,line,round,nut,geometry}=turning();
  // Lip: 0.35 of solid wall between the 1.35 bore and the 1.70 bead, softened on both edges.
  round(PIPE,-.06,1.41,.06,-90,0,3,deep(-.06),WORN);
  line(PIPE,0,1.41,0,1.62,WORN);
  round(PIPE,-.08,1.62,.08,0,90,3,WORN);
  line(PIPE,-.08,1.70,-.26,1.70,WORN,STEEL);
  line(PIPE,-.26,1.70,-.34,1.60,STEEL);
  line(PIPE,-.34,1.60,-.84,1.60,STEEL);
  // Pipe flange, its neck fillet, and the gasket squeezed against the wall casting.
  round(PIPE,-.84,1.80,.20,90,0,4,STEEL,STEEL,-1);
  line(PIPE,-1.04,1.80,-1.04,2.24,STEEL);
  round(PIPE,-1.10,2.24,.06,0,90,2,WORN);
  line(PIPE,-1.10,2.30,-1.27,2.30,STEEL);
  line(PIPE,-1.27,2.30,-1.30,2.27,STEEL);
  line(PIPE,-1.30,2.27,-1.30,2.20,CAST);
  line(PIPE,-1.30,2.20,-1.36,2.20,GASKET);
  // Wall casting: a boss cut to the pipe's lean, filleted into an upright ring that is let into the stone.
  line(PIPE,-1.36,2.20,-1.36,2.32,CAST);
  round(PIPE,-1.42,2.32,.06,0,90,2,STEEL,CAST);
  strip([
    {f:PIPE,s:-1.42,r:2.38,n:[0,1],tint:CAST},
    {f:PIPE,s:t=>(PLATE+.07-BORE.out-SIN*2.38*Math.sin(t))/COS,r:2.38,n:[0,1],tint:CAST},
    {f:WALL,s:0,r:2.46,n:[1,0],tint:CAST}
  ]);
  line(WALL,0,2.46,0,2.87,CAST);
  round(WALL,-.08,2.87,.08,0,90,2,STEEL,CAST);
  line(WALL,-.08,2.95,-.76,2.95,CAST);
  // The buried barrel has its own outside and a closed end, so the pipe is solid from any side.
  line(PIPE,-2.86,1.60,END-.1,1.60,CAST);
  line(PIPE,END-.1,1.60,END-.1,0,CAST);
  for(let i=0;i<12;i++)nut(PIPE,-1.04,2.03,(i+.5)*Math.PI/6,1);
  for(let i=0;i<8;i++)nut(WALL,0,2.67,(i+.5)*Math.PI/4,1.05);
  return geometry();
}

// The bore runs 7 m back at the pipe's own slope. Three recessed joints between pipe lengths give it scale.
export function boreGeometry(){
  const {strip,line,geometry}=turning(),R=BORE.radius,G=R+.06;
  line(PIPE,END,0,END,R,[0,0,0]);
  let from=END;
  const run=to=>{
    const steps=Math.max(1,Math.ceil((to-from)/.4));
    strip(Array.from({length:steps+1},(_,i)=>{const s=from+(to-from)*i/steps;return {f:PIPE,s,r:R,n:[0,-1],tint:deep(s)}}));
  };
  for(const s of [-5.6,-3.9,-2.2]){
    run(s-.04);
    const lit=deep(s).map(v=>v*2.2),dark=deep(s).map(v=>v*.35);
    line(PIPE,s-.04,R,s-.04,G,lit);
    line(PIPE,s-.04,G,s+.04,G,dark);
    line(PIPE,s+.04,G,s+.04,R,dark);
    from=s+.04;
  }
  run(-.06);
  return geometry();
}

// Stone that closes the niche behind the two east pipes (recessOutletCore, below). A slot up to 0.9 m wide runs down
// between the outcrop and the wall core and is open at the top, so the niche could be seen from above. This block
// stands on the core's own front plane, always behind the outcrop (whose deepest point is x 32.97), and fills the niche
// but for two holes. Each hole's edge lies inside the metal of its barrel. World metres.
export const COVER={x0:32.99,x1:34.6,y0:7.8,y1:21.25,z0:-54.95,z1:-46.9};
export function coverGeometry(faces){
  const {x0,x1,y0,y1,z0,z1}=COVER,position=[],normal=[],color=[],stone=[.27,.13,.066];
  const shape=new T.Shape([[z0,y0],[z1,y0],[z1,y1],[z0,y1]].map(a=>new T.Vector2(...a)));
  for(const f of faces){
    const x=f.heading*(x0-f.x)/f.scale,hole=new T.Path();
    hole.absarc(f.z,f.y+f.scale*(BORE.up+(BORE.out-x)*TAN),1.5*f.scale,0,2*Math.PI,true);
    shape.holes.push(hole);
  }
  const plate=new T.ShapeGeometry(shape,16),at=plate.attributes.position;
  // Turned so that it faces west: a corner (z, y) of the shape becomes (x0, y, z).
  for(let i=0;i<plate.index.count;i++){
    const k=plate.index.getX(i);position.push(x0,at.getY(k),at.getX(k));normal.push(-1,0,0);
  }
  plate.dispose();
  const side=(a,b,c,d,n)=>{for(const q of [a,b,c,a,c,d]){position.push(...q);normal.push(...n)}};
  side([x0,y1,z0],[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[0,1,0]);
  side([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0]);
  side([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1]);
  side([x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[x1,y0,z0],[0,0,-1]);
  for(let i=0;i<position.length;i+=3)color.push(...stone);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
  return geo;
}

// Two draws per pipe over two shared geometries and two shared materials. cover() is one more, for the east wall.
export function gapOutletPipes(){
  const casting=castingGeometry(),bore=boreGeometry();
  const steel=new T.MeshStandardMaterial({name:'Outlet | cast steel',vertexColors:true,metalness:.2,roughness:.44});
  steel.shadowSide=T.DoubleSide;   // the barrel must shade its own bore
  const inside=new T.MeshLambertMaterial({name:'Outlet | bore',vertexColors:true});
  const pipe=(name,face)=>{
    const root=new T.Group(),shell=new T.Mesh(casting,steel),liner=new T.Mesh(bore,inside);
    root.name=name;shell.name=name+' casting';liner.name=name+' bore';
    root.position.set(face.x,face.y,face.z);root.scale.setScalar(face.scale);
    if(face.heading<0)root.rotation.y=Math.PI;
    shell.castShadow=shell.receiveShadow=liner.receiveShadow=true;
    root.add(shell,liner);
    return root;
  };
  pipe.cover=faces=>{
    const mesh=new T.Mesh(coverGeometry(faces),inside);
    mesh.name='East outlet niche cover';mesh.receiveShadow=true;
    return mesh;
  };
  return pipe;
}

// Distance from a point to a triangle, all in the plane of the wall. Zero inside it.
function reach(py,pz,q){
  let inside=true,turn=0,best=Infinity;
  for(let i=0;i<3;i++){
    const ay=q[2*i],az=q[2*i+1],k=2*((i+1)%3),ey=q[k]-ay,ez=q[k+1]-az,dy=py-ay,dz=pz-az;
    const side=Math.sign(ey*dz-ez*dy);
    if(side){if(turn&&side!==turn)inside=false;turn=side}
    const l=ey*ey+ez*ez,t=l?Math.max(0,Math.min(1,(dy*ey+dz*ez)/l)):0;
    best=Math.min(best,Math.hypot(dy-t*ey,dz-t*ez));
  }
  return inside&&turn?0:best;
}

// The hole's rim is a 24-sided ring around the cut circle. It ends inside the wall of the 1.60 barrel, so it is sealed.
const CUT=1.55,SIDES=24,RIM=CUT/Math.cos(Math.PI/SIDES);
// If the whole rim lies inside triangle q, the stone left around it: 27 triangles that keep the three outer edges whole.
// Corners are 0 to 2, rim vertices 3 on. weights place each rim vertex on the triangle.
function holeInside(q,axis){
  const cross=(ay,az,by,bz,cy,cz)=>(by-ay)*(cz-az)-(bz-az)*(cy-ay);
  const area=cross(...q),turn=Math.sign(area),weights=[],faces=[];
  if(!area)return null;
  const angle=i=>i*2*Math.PI/SIDES;
  for(let i=0;i<SIDES;i++){
    const y=axis+RIM*Math.cos(angle(i)),z=turn*RIM*Math.sin(angle(i));
    const w=[cross(y,z,q[2],q[3],q[4],q[5])/area,cross(q[0],q[1],y,z,q[4],q[5])/area,cross(q[0],q[1],q[2],q[3],y,z)/area];
    if(Math.min(...w)<=0)return null;
    weights.push(w);
  }
  // Each rim edge joins the corner farthest out on its own side. Where that corner changes, an outer edge is joined.
  const corner=i=>{
    const a=angle(i+.5),out=[0,1,2].map(k=>q[2*k]*Math.cos(a)+q[2*k+1]*turn*Math.sin(a));
    return out.indexOf(Math.max(...out));
  };
  let at=corner(SIDES-1);
  for(let i=0;i<SIDES;i++){
    for(const to=corner(i);at!==to;at=(at+1)%3)faces.push([3+i,at,(at+1)%3]);
    faces.push([3+(i+1)%SIDES,3+i,at]);
  }
  return {weights,faces};
}
// For any other triangle that runs out past the wall ring: keep all of it but the square around the bore. It is cut
// into the eight cells round that square, along full lines, so the pieces meet corner to corner with no gaps.
function aroundSquare(q,low,high){
  const weights=[],faces=[],value=(w,k)=>w[0]*q[k]+w[1]*q[2+k]+w[2]*q[4+k];
  const clip=(poly,k,limit,sign)=>{
    const out=[];
    poly.forEach((a,i)=>{
      const b=poly[(i+1)%poly.length],da=sign*(value(a,k)-limit),db=sign*(value(b,k)-limit);
      if(da>=0)out.push(a);
      if(da>0&&db<0||da<0&&db>0)out.push(a.map((v,h)=>v+(b[h]-v)*da/(da-db)));
    });
    return out;
  };
  const band=(poly,k,from,to,part)=>part===0?clip(poly,k,from,-1):part===2?clip(poly,k,to,1):clip(clip(poly,k,from,1),k,to,-1);
  const id=w=>{
    const corner=w.findIndex(v=>v>1-1e-9);if(corner>=0)return corner;
    let i=weights.findIndex(o=>o.every((v,k)=>Math.abs(v-w[k])<1e-9));
    if(i<0)i=weights.push(w)-1;
    return 3+i;
  };
  for(let row=0;row<3;row++){
    const strip=band([[1,0,0],[0,1,0],[0,0,1]],0,low,high,row);
    if(strip.length>2)for(let col=0;col<3;col++){
      if(row===1&&col===1)continue;
      const cell=band(strip,1,-CUT,CUT,col);
      for(let i=2;i<cell.length;i++){
        const [a,b,c]=[cell[0],cell[i-1],cell[i]];
        if((b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1])>1e-7)faces.push([id(a),id(b),id(c)]);
      }
    }
  }
  return {weights,faces};
}

// Opens the drawn stone where a bore passes through it. The ragged edge of the cut stays under the wall casting.
// With 'bed' (a world x), the stone under and just around that casting is also dressed back to one plane, so the
// ring sits in the wall instead of standing off it. Collision is separate and is not touched.
// Cut triangles are collapsed, not removed: the index count, which other modules check, does not change.
// A triangle that runs out past the ring is never lost whole. Palm's wall has two kinds behind its ledges: a flat panel
// of two triangles, which gets a true round hole, and a backing of tall strips, each trimmed above and below the bore.
// What remains goes into index slots that the small triangles gave up. The index grows only if those run out.
// For indexed stone. Call it before the geometry is first drawn. It deliberately does not raise any attribute version.
export function openOutletRock(geo,faces,bed){
  const {position:p,normal:n}=geo.attributes,ix=geo.index;
  if(bed!==undefined)for(let i=0;i<p.count;i++)for(const f of faces){
    const x=f.heading*(p.getX(i)-f.x)/f.scale;
    if(x<-1.45||x>.8)continue;
    const far=Math.hypot(p.getY(i)-f.y,p.getZ(i)-f.z)/f.scale;
    if(far>=3.95)continue;
    const k=1-T.MathUtils.smoothstep(far,3.25,3.95);
    p.setX(i,p.getX(i)+(bed-p.getX(i))*k);
    const a=n.getX(i)*(1-k)+f.heading*k,b=n.getY(i)*(1-k),c=n.getZ(i)*(1-k),l=Math.hypot(a,b,c)||1;
    n.setXYZ(i,a/l,b/l,c/l);
  }
  const back=BORE.out+END*COS-.15,q=[0,0,0,0,0,0],v=[0,0,0],free=[],fitted=[];
  for(let i=0;i<ix.count;i+=3){
    for(let k=0;k<3;k++)v[k]=ix.getX(i+k);
    if(v[0]===v[1])continue;
    for(const f of faces){
      let mean=0,near=true,front=-Infinity,rear=Infinity,far=0;
      for(let k=0;k<3&&near;k++){
        const x=f.heading*(p.getX(v[k])-f.x)/f.scale;
        near=x>back&&x<.8;mean+=x/3;front=Math.max(front,x);rear=Math.min(rear,x);
        q[2*k]=(p.getY(v[k])-f.y)/f.scale;q[2*k+1]=(p.getZ(v[k])-f.z)/f.scale;
        far=Math.max(far,Math.hypot(q[2*k]+.02,q[2*k+1]));
      }
      const axis=x=>BORE.up+(BORE.out-x)*TAN;
      if(!near||reach(axis(mean),0,q)>CUT)continue;
      // The ring hides out to 2.95. Nothing beyond 2.85 may go.
      const rest=holeInside(q,axis(mean))||(far>2.85?aroundSquare(q,axis(front)-CUT,axis(rear)+CUT):null);
      if(rest)fitted.push({...rest,v:v.slice()});
      ix.setX(i+1,v[0]);ix.setX(i+2,v[0]);
      free.push(i);break;
    }
  }
  const opened=free.length;
  if(!fitted.length)return opened;
  let next=p.count,index=ix;
  for(const rest of fitted){rest.base=next;next+=rest.weights.length}
  const short=fitted.reduce((sum,rest)=>sum+rest.faces.length,0)-opened;
  if(short>0||next>65535&&ix.array instanceof Uint16Array){
    const array=new (next>65535?Uint32Array:ix.array.constructor)(ix.count+3*Math.max(0,short));
    array.set(ix.array);index=new T.BufferAttribute(array,1);geo.setIndex(index);
    for(let i=ix.count;i<array.length;i+=3)free.push(i);
  }
  // New vertices, blended from the corners of the triangle they lie on.
  for(const [name,a] of Object.entries(geo.attributes)){
    const size=a.itemSize,array=new a.array.constructor(next*size),whole=!(array instanceof Float32Array);
    array.set(a.array);
    for(const {base,weights,v:c} of fitted)weights.forEach((w,i)=>{
      for(let k=0;k<size;k++){
        const value=w[0]*a.array[c[0]*size+k]+w[1]*a.array[c[1]*size+k]+w[2]*a.array[c[2]*size+k];
        array[(base+i)*size+k]=whole?Math.round(value):value;
      }
    });
    geo.setAttribute(name,new a.constructor(array,size,a.normalized));
  }
  for(const {base,faces:list,v:c} of fitted)for(const face of list){
    const slot=free.pop();
    face.forEach((k,h)=>index.setX(slot+h,k<3?c[k]:base+k-3));
  }
  return opened;
}

// The solid wall core behind the two east pipes. Nothing is opened: the part of its hidden front that the pipes would
// cross is pushed straight back to one plane behind their closed ends, as a niche in a core that stays watertight.
// geo is the whole plaza shell, where corners are repeated, so every copy of a corner moves together.
export function recessOutletCore(geo,faces){
  const p=geo.attributes.position,ix=geo.index,NEAR=32.9,FAR=34.6,BACK=37.4,CLEAR=1.68,q=[0,0,0,0,0,0];
  const inFront=i=>{const x=p.getX(i);return x>=NEAR&&x<=FAR},key=i=>p.getX(i)+','+p.getY(i)+','+p.getZ(i);
  const corners=new Set();
  for(let i=0,count=ix?.count??p.count;i<count;i+=3){
    const v=ix?[ix.getX(i),ix.getX(i+1),ix.getX(i+2)]:[i,i+1,i+2];
    if(!inFront(v[0])||!inFront(v[1])||!inFront(v[2]))continue;
    if(faces.some(f=>{
      for(let k=0;k<3;k++){q[2*k]=(p.getY(v[k])-f.y)/f.scale;q[2*k+1]=(p.getZ(v[k])-f.z)/f.scale}
      // The pipe climbs 0.7 on its way back, so clear its whole path and not only where it enters.
      for(let y=0;y<.75;y+=.1)if(reach(y,0,q)<CLEAR)return true;
    }))for(const k of v)corners.add(key(k));
  }
  let moved=0;
  for(let i=0;i<p.count;i++)if(inFront(i)&&corners.has(key(i))){p.setX(i,BACK);moved++}
  return moved;
}

// Where the buried barrel ends and how high it reaches, in pipe metres. Its closed end leans, so its foot is deepest.
const STERN={back:BORE.out+(END-.1)*COS-1.6*SIN,top:BORE.up-(END-.1)*SIN+1.6*COS};

// The arcade's stone crown is one slab, y 14.6 to 18.8, and its west part lies across the top of Palm's tunnel. It is
// drawn as two courses with the same outline, faces and total height. Only the lower course has a pocket, just larger
// than the barrel, cut in from the edge nearest the pipe. The upper course is the pocket's ceiling, so nothing is opened
// upwards. Drawing only: the crown's collision has its own outline.
// Returns [geometry, height above 'base'] pairs, ready to stand at 'base'.
export function outletCrown(outline,base,thickness,face){
  const slab=(points,depth)=>new T.ExtrudeGeometry(new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z))),
    {depth,bevelEnabled:false}).rotateX(-Math.PI/2);
  const {x,y,z,scale,heading}=face,back=x+heading*scale*(STERN.back-.3),lift=y+scale*(STERN.top+.2)-base,half=1.8*scale;
  const at=outline.findIndex((a,i)=>{
    const b=outline[(i+1)%outline.length];
    return a[0]===b[0]&&(a[0]-back)*(a[0]-x)<0&&Math.min(a[1],b[1])<z-half&&Math.max(a[1],b[1])>z+half;
  });
  if(at<0||lift<=0||lift>=thickness)return [[slab(outline,thickness),0]];
  const edge=outline[at][0],turn=Math.sign(outline[(at+1)%outline.length][1]-outline[at][1]);
  const a=z-turn*half,b=z+turn*half,notched=outline.slice();
  notched.splice(at+1,0,[edge,a],[back,a],[back,b],[edge,b]);
  return [[slab(notched,lift),0],[slab(outline,thickness-lift),lift]];
}

// Hanging leaves that would grow through a buried barrel are parted round it. Each leaf is 36 loose corners in a flat
// position list and moves as one piece, straight out from the bore's axis and never along it, until all of it is clear.
// Leaves already clear are not touched. No corner is added or removed. Returns the number of leaves moved.
export function partOutletFronds(list,first,face,clear=1.8){
  const LEAF=108;let moved=0;
  for(let i=first;i+LEAF<=list.length;i+=LEAF){
    const off=[];let my=0,mz=0;
    for(let k=i;k<i+LEAF;k+=3){
      const x=face.heading*(list[k]-face.x)/face.scale;
      if(x<STERN.back-.1||x>BORE.out+.3)continue;
      const y=(list[k+1]-face.y)/face.scale-BORE.up-(BORE.out-x)*TAN,z=(list[k+2]-face.z)/face.scale;
      off.push([y,z]);my+=y;mz+=z;
    }
    if(!off.some(([y,z])=>Math.hypot(y,z)<clear))continue;
    const l=Math.hypot(my,mz),u=l>1e-6?[my/l,mz/l]:[0,1];
    let push=0;
    for(const [y,z] of off){
      const along=y*u[0]+z*u[1],room=along*along-y*y-z*z+clear*clear;
      if(room>0)push=Math.max(push,Math.sqrt(room)-along);
    }
    for(let k=i;k<i+LEAF;k+=3){list[k+1]+=push*u[0]*face.scale;list[k+2]+=push*u[1]*face.scale}
    moved++;
  }
  return moved;
}
