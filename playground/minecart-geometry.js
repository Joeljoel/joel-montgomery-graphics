// CPU-only mesh builder for the West drift ride.
// Sector-local mesh construction. All route distances and wheel frames
// come from CanyonRail. Shared PBR, cue/glass and skylight batches.
import {excavation,throat,terminal} from './canyon-terminal.js';
import {racked,crossbeam,approachPost,torn,bufferFrame,blindHeading,boardPiece,boards,bufferPost,bufferTop} from './minecart-hazards.js?hazards=1';
export {boardPiece,boards,bufferPost,bufferTop,hash,stud};
const {sin,cos,hypot,PI,abs,floor,sqrt,min,max}=Math;
const oak=0x835c41,wood=0xa7794f,dark=0x472d32,iron=0x344052,steel=0xb8c8d6,
  flame=0xffbe49,blue=0x40dbc9,red=0xff4935,ink=0x172136;
// Surface classes read by the shared matte shader (attribute `kind`).
export const KIND={rock:0,wood:1,iron:2,steel:3,grain:4,water:5,rail:6};
const ROCK=0,WOOD=1,IRON=2,STEEL=3,GRAIN=4,WATER=5,RAIL=6;
const woods=new Set([oak,wood,dark,0xaf7146]),irons=new Set([iron,ink]);
const kindOf=c=>woods.has(c)?WOOD:irons.has(c)?IRON:c===steel?STEEL:[0x52afd2,0x7de2ff,0x197696,0xbcecff,0x65b8d4].includes(c)?WATER:ROCK;
const add=(a,x,y,z)=>({x:a.x+x,y:a.y+y,z:a.z+z});
const clamp01=x=>x<0?0:x>1?1:x;
const smooth=(a,b,x)=>{const t=clamp01((x-a)/(b-a));return t*t*(3-2*t)};
const lerp=(a,b,t)=>a+(b-a)*t;
const fract=x=>x-floor(x);
// Integer seeds depend on survey distance and course, never build order.
function hash(x,y,z){
  let h=Math.imul(floor(x)|0,0x27d4eb2d)^Math.imul(floor(y)|0,0x165667b1)^Math.imul(floor(z)|0,0x2f6d9b5);
  h=Math.imul(h^(h>>>15),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35);
  return ((h^(h>>>16))>>>0)/4294967296;
}
// sRGB hex blend, quantised so the view's colour cache stays small.
function mixHex(a,b,t){
  t=clamp01(t);
  const r=lerp(a>>16&255,b>>16&255,t),g=lerp(a>>8&255,b>>8&255,t),c=lerp(a&255,b&255,t);
  return (r&254)<<16|(g&254)<<8|(c&254);
}
// Linear light colours for the bake.
const warm=[1,.55,.21],cool=[.28,.62,1.31];

export const sectorSize=48;
function push(out,q,color,n,shade,u,v,kind,signed=0){
  out.p.push(q.x,q.y,q.z);out.c.push(color);out.n.push(n[0],n[1],n[2]);
  out.s.push(shade);out.t.push(u,v);out.k.push(kind);out.w.push(signed);
}
// Normal from two difference vectors, turned toward (or away from) ref.
function normal(sx,sy,sz,tx,ty,tz,q,ref,toward){
  let nx=sy*tz-sz*ty,ny=sz*tx-sx*tz,nz=sx*ty-sy*tx;
  const l=hypot(nx,ny,nz);
  if(l<1e-9)return [0,1,0];
  const d=nx*(ref.x-q.x)+ny*(ref.y-q.y)+nz*(ref.z-q.z),f=(d<0)===toward?-1/l:1/l;
  return [nx*f,ny*f,nz*f];
}
export function batch(dry=false){
  const layers=[0,1].map(()=>({p:[],c:[],i:[],n:[],s:[],t:[],k:[],w:[]}));
  // World-space shafts, linear light and sheet coordinates.
  const halo={p:[],c:[],q:[],i:[]},lamps=[];
  function quad(color,a,b,c,d,lit=false,o){
    if(dry)return;
    const out=layers[+lit],i=out.p.length/3;
    // The diagonal cross product survives the collapsed quads used for fans.
    const ex=c.x-a.x,ey=c.y-a.y,ez=c.z-a.z,fx=d.x-b.x,fy=d.y-b.y,fz=d.z-b.z;
    const nx=ey*fz-ez*fy,ny=ez*fx-ex*fz,nz=ex*fy-ey*fx,l=hypot(nx,ny,nz)||1;
    const n=[nx/l,ny/l,nz/l],kind=o?.kind??kindOf(color),shade=o?.shade??1,uv=o?.uv;
    const q=[a,b,c,d];
    for(let j=0;j<(c===d?3:4);j++)push(out,q[j],color,n,shade,uv?uv[2*j]:0,uv?uv[2*j+1]:0,kind);
    out.i.push(i,i+1,i+2);if(c!==d)out.i.push(i,i+2,i+3);
  }
  // Same cross-section frame as v1573. Heavy timber and iron receive a
  // chamfered octagonal section, grain UVs (u along the length in metres,
  // v around the section) and end-grain caps.
  function beam(color,a,b,width,height=width,lit=false,o){
    if(dry)return;
    const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=hypot(dx,dy,dz),h=hypot(dx,dz);
    if(l<.0001)return;
    const u=h?dz/h:1,v=h?-dx/h:0,ux=dy*v/l,uy=(dz*u-dx*v)/l,uz=-dy*u/l;
    const kind=o?.kind??kindOf(color),hw=width/2,hh=height/2;
    const bevel=!lit&&!o?.flat&&(kind===WOOD||kind===IRON)&&min(width,height)>=.24&&l>.3;
    const c=bevel?.16*min(width,height):0;
    const section=bevel?[[-hw+c,-hh],[hw-c,-hh],[hw,-hh+c],[hw,hh-c],[hw-c,hh],[-hw+c,hh],[-hw,hh-c],[-hw,-hh+c]]:
      [[-hw,-hh],[hw,-hh],[hw,hh],[-hw,hh]];
    const at=(q,[X,Y])=>({x:q.x+u*X+ux*Y,y:q.y+uy*Y,z:q.z+v*X+uz*Y});
    const f=section.map(r=>at(a,r)),g=section.map(r=>at(b,r)),m=section.length;
    const seed=hash(a.x*7.3+b.z*2.9,a.y*7.3+b.x*3.1,a.z*7.3+b.y*1.7),seed2=hash(seed*1e4,3,7);
    const shade=o?.shade??(kind===WOOD?.8+.34*seed:kind===IRON?.9+.18*seed:1);
    const cap=kind===WOOD?GRAIN:kind,u0=seed*7.31,u1=u0+l;
    const opt=(uv,k=kind)=>lit?undefined:{kind:k,shade,uv};
    // Fan caps from the first corner (one quad for a box, three for a bevel).
    const ring=(pts,flip)=>{
      const idx=[...Array(m).keys()];if(flip)idx.reverse();
      const uvOf=j=>[section[j][0]+.03*(seed-.5),section[j][1]+.03*(seed2-.5)];
      for(let j=1;j+1<m;j+=2){
        const k=[idx[0],idx[j],idx[j+1],idx[min(j+2,m-1)]];
        quad(color,...k.map(i=>pts[i]),lit,opt(k.flatMap(uvOf),cap));
      }
    };
    // Only omit end grain where the timber is housed inside a joint.
    if(!o?.housed){ring(f,false);ring(g,true)}
    let around=seed2*3.3;
    for(let j=0;j<m;j++){
      const k=(j+1)%m,next=around+hypot(section[k][0]-section[j][0],section[k][1]-section[j][1]);
      quad(color,f[j],g[j],g[k],f[k],lit,opt([u0,around,u1,around,u1,next,u0,next]));
      around=next;
    }
  }
  function box(color,p,w,h,d,lit=false,o){beam(color,add(p,0,0,-d/2),add(p,0,0,d/2),w,h,lit,o)}
  function rivet(p,s=.034){box(iron,p,s,s,s,false,{kind:STEEL,shade:.72})}
  // World-fixed additive sheet (light shafts): a,b top, c,d bottom.
  function sheet(a,b,c,d,top,bottom){
    if(dry)return;
    const i=halo.p.length/3;
    for(const [q,col,u,v] of [[a,top,-1,1],[b,top,1,1],[c,bottom,1,0],[d,bottom,-1,0]]){
      halo.p.push(q.x,q.y,q.z);halo.q.push(u,v,-1);halo.c.push(col[0],col[1],col[2]);
    }
    halo.i.push(i,i+1,i+2,i,i+2,i+3);
  }
  // Turned oil reservoir, cage, barrel glass and spun reflector. Glass
  // has an incandescent belt with darker ends under the two iron lips.
  function lamp(p,k=1){
    lamps.push({x:p.x,y:p.y,z:p.z,k});
    if(dry)return;
    const P=(x,y,z)=>add(p,x*k,y*k,z*k),N=8;
    const at=(i,r,h)=>P(r*cos(i*PI/4),h,r*sin(i*PI/4));
    const shape=[[0,-.31],[.147,-.31],[.17,-.245],[.119,-.21],
      [.152,-.098],[.151,.124],[.118,.199],[.197,.21],[.185,.254],[.082,.325],[.074,.38],[0,.38]];
    for(let i=0;i<N;i++){
      for(let j=1;j<shape.length;j++){
        const [r,y]=shape[j-1],[t,z]=shape[j],glass=j>=4&&j<=6;
        const c=glass?(j===5?0xffefae:0xffb52d):j===3||j===8?0xb47b40:0x49322c;
        if(!r||!t){
          const center=P(0,!r?y:z,0),R=r||t,H=r?y:z;
          quad(c,at(i,R,H),at(i+1,R,H),center,center,false,{kind:IRON});
        }else quad(c,at(i,r,y),at(i+1,r,y),at(i+1,t,z),at(i,t,z),glass,{kind:IRON});
      }
      for(const h of [-.092,.122])
        quad(iron,at(i,.165,h),at(i+1,.165,h),at(i+1,.165,h+.018),at(i,.165,h+.018));
      if(i%2){
        const a=at(i,.165,-.25),d=at(i,.165,.22);
        beam(iron,a,d,.019*k);
      }
    }
    for(const v of [-1,1])beam(iron,P(v*.081,.35,0),P(0,.52,0),.024*k);
  }
  function wheel(p,r,depth,n=12){
    const at=(i,x,t=1)=>add(p,x,t*r*cos(i*2*PI/n),t*r*sin(i*2*PI/n));
    for(let j=0;j<n;j++){
      quad(iron,at(j,-depth),at(j+1,-depth),at(j+1,depth),at(j,depth),false,{kind:STEEL,shade:.62});
      for(const s of [-depth,depth])quad(steel,at(j,s),at(j+1,s),at(j+1,s,.79),at(j,s,.79),false,{kind:IRON,shade:.7});
      if(j%2===0)beam(iron,p,at(j,0,.86),depth*1.1,r*.14);
    }
    box(iron,p,depth*2.8,r*.52,r*.52);
    box(steel,p,depth*3.3,r*.24,r*.24);
  }
  return {layers,halo,lamps,dry,quad,beam,box,lamp,wheel,rivet,sheet};
}
// Bake lantern pools and cavern skylight into a per-vertex glow (linear).
// Jointed rock vertices use their oriented normal; thin faces light both sides.
function bake(b,more=[],skies=[]){
  const L=b.layers[0],n=L.p.length/3,g=new Float32Array(n*3),lights=[];
  for(const l of [...b.lamps,...more])
    lights.push({x:l.x,y:l.y,z:l.z,r2:(6+2.6*l.k)**2,i:2.24*l.k,c:warm,soft:false});
  for(const l of skies)lights.push({x:l.x,y:l.y,z:l.z,r2:l.r*l.r,i:l.i,c:l.c,soft:true});
  const P=L.p,N=L.n,W=L.w;
  if(lights.length)for(let v=0;v<n;v++){
    const x=P[3*v],y=P[3*v+1],z=P[3*v+2],nx=N[3*v],ny=N[3*v+1],nz=N[3*v+2],signed=W[v];
    let r=0,gg=0,bb=0;
    for(const l of lights){
      const dx=l.x-x,dy=l.y-y,dz=l.z-z,d2=dx*dx+dy*dy+dz*dz;
      if(d2>=l.r2)continue;
      const d=sqrt(d2)+1e-4,c=(dx*nx+dy*ny+dz*nz)/d;
      const ndl=signed?max(0,.2+.8*c):.35+.65*abs(c);
      const t=1-d2/l.r2,e=l.i*t*t*ndl*(l.soft?1:1/(1+.38*d2));
      r+=l.c[0]*e;gg+=l.c[1]*e;bb+=l.c[2]*e;
    }
    g[3*v]=r;g[3*v+1]=gg;g[3*v+2]=bb;
  }
  L.g=g;
  return b;
}
// A split ledge cut from a polygonal drum. Displaced bedding planes,
// a sheared block face, a narrow weathered lip and a broken cap.
function slab(b,at,x,y,z,w,h,d,seed,portal=false){
  const n=9,rows=[],lean=hash(seed,5,2)-.5;
  const sq=t=>Math.sign(t)*abs(t)**.58;
  for(const [level,scale] of [[-1,.68],[-.68,.98],[.52,1],[.89,.84],[1,.51]]){
    const row=[];
    for(let i=0;i<n;i++){
      const a=2*PI*i/n+.38*seed,fracture=hash(seed,i,7);
      const r=scale*(.86+.28*fracture+.105*hash(i,level*50,seed));
      let X=x+w*(sq(cos(a))*r+lean*level*.22);
      let Y=y+h*(level+.3*lean*cos(a)+.2*(hash(seed,i,3)-.5));
      let Z=z+d*(sq(sin(a))*r+.11*level);
      if(portal){
        if(y>=5)Y=max(4.87,Y);
        else X=Math.sign(x)*max(2.47,abs(X));
      }
      row.push(at(X,Y,Z));
    }
    rows.push(row);
  }
  const c=!portal&&blackout(seed)?0x302e3a:portal?mixHex(0x773327,0xc8784d,hash(seed,8,7)):mixHex(0x713734,0xc16b42,hash(seed,8,7));
  for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
    const k=(i+1)%n,A=rows[j-1],B=rows[j];
    b.quad(c,A[i],B[i],B[k],A[k],false,{shade:[0,.34,.74,1.09,1.22][j]*(.8+.33*hash(i,j,seed))});
  }
  for(const j of [0,4]){
    const q=rows[j];
    for(let i=1;i<n-1;i+=2)b.quad(c,q[0],q[i],q[i+1],q[min(n-1,i+2)],false,{shade:j?1:.4});
  }
}
// Interlocking stepped buttes, with undercut aprons at the bed changes.
function spire(b,at,x,low,high,r,seed,hang=false){
  if(b.dry)return;
  const H=high-low,count=max(3,Math.ceil(H/5.8)),n=8;
  let last;
  for(let j=0;j<count;j++){
    for(const [u,w] of [[0,.86],[.17,1.04],[.88,1],[1,.85]]){
      const t=(j+u)/count;
      const width=r*w*(hang?.14+.93*t:1-.54*t**1.6)*(.71+.51*hash(seed,j,8));
      const row=[];
      for(let k=0;k<n;k++){
        const a=2*PI*k/n+.19*seed;
        const radius=width*(.8+.33*hash(seed,k,3)+.14*hash(j,k,seed));
        row.push(at(x+radius*cos(a)+.19*r*sin(t*6+seed),low+H*t+1.37*sin(a+seed)+.46*cos(k*4+seed),radius*sin(a)));
      }
      const c=mixHex(0x383651,mixHex(0x743838,0xc57c58,hash(seed,j,9)),smooth(-30,3,low+t*H));
      if(last)for(let i=0;i<n;i++){
        const k=(i+1)%n;
        b.quad(c,last[i],row[i],row[k],last[k],false,{shade:(u===0?.23:u<.2?.39:u<1?.79:1.25)*(.82+.3*hash(seed,i,j))});
      }
      if(!last||t===1)for(let i=1;i<7;i+=2)b.quad(c,row[0],row[i],row[i+1],row[i+2]);
      last=row;
    }
  }
}
// The side cut opens across the sump. The short return window looks
// the other way, across the two broken spans. Keep the crown over both.
const gallery=s=>s>=724&&s<=1716;
const oldMark=s=>s>=1716?s-768:s;
const blackout=s=>s>=1360&&s<=1412;
function windowAt(R,s,a,b){
  return R.ease((s-a)/16)*R.ease((b-s)/16);
}
// Lift the cap through concave transitions so the chase eye can
// see the next striped arm across the bottom of the dip.
function crown(R,s){
  // Open the inside of the bowls above the ray to the low obstacle.
  return 8.7*windowAt(R,s,418,503)+9*windowAt(R,s,856,933)+
    7*windowAt(R,s,1136,1220)+6*windowAt(R,s,2646,2712)+
    1.4*windowAt(R,s,1544,1604)+3*windowAt(R,s,1660,1716);
}
// Cool/warm rhythm for the view grade: open caverns and the two side
// windows read cool, timbered bores warm, the lights-out run dark.
export function atmosphere(R,s){
  const win=max(windowAt(R,s,1100,1176),windowAt(R,s,1280,1356));
  return {open:max(R.aperture(s),.78*win),dark:R.ease((s-1352)/10)*R.ease((1420-s)/10)};
}
// Section drawings in survey metres. Depth to the track bed, then toe
// setback and height of the first bench on the left and right. Negative
// bench heights are sunken working levels. A deep bed opens a true span.
// Transitions start and finish behind the outside rock at each bore.
const cuts=[
  // West tipple, daylight slot opposite the dispatch house, refuge.
  [[88,45,8,-38,6,-38],[100,1.48,6,5,4,9],[112,1.42,16,12,4,16],
   [132,6,22,11,7,7],[148,9,23,16,4,11],[166,12,20,8,6,4],
   [180,32,16,-9,12,4],[194,29,19,-7,16,12],[209,8,22,5,10,14],
   [226,2.54,24,8,7,4],[245,1.29,14,0,9,15],[258,6,5,9,12,9],
   [276,34,4,11,15,-9],[294,31,7,18,19,-11],[310,9,21,-7,13,3],
   [324,4,6,9,19,7],[336,14,4,17,21,14],[349,5,5,6,20,11],
   [362,1.55,7,4,6,9],[374,45,6,-39,6,-39]],
  // Near-level red cutting, then the crusher and the winze below it.
  [[502,45,6,-38,5,-38],[514,1.38,5,7,4,12],[530,1.41,8,15,7,3],
   [546,27,13,7,15,-3],[563,31,12,14,22,-6],[578,9,6,9,25,2],
   [596,7,8,13,26,3],[612,11,18,3,11,-2],[630,32,21,-12,5,15],
   [650,28,16,-6,4,7],[670,14,13,10,9,16],[685,6,22,5,5,10],
   [700,4,14,-1,4,16],[714,1.29,6,4,7,5],[726,45,5,-39,6,-39]],
  // Tram gorge. The right bank comes close to the upper road, then
  // recedes to reveal the sorting mill. The fork climbs round the bins.
  [[1714,45,5,-39,6,-39],[1728,5,9,5,8,12],[1744,16,17,-8,11,16],
   [1760,33,22,-22,10,9],[1780,35,23,-23,8,16],[1798,34,22,-22,10,12],
   [1814,36,23,-23,16,-9],[1834,33,18,-18,21,-7],[1855,19,18,2,20,-8],
   [1874,7,19,-7,8,7],[1892,1.31,14,8,4,15],[1916,1.36,10,13,6,6],
   [1932,6,9,4,11,13],[1954,12,13,7,18,-8],[1973,18,17,17,22,-12],
   [1992,7,18,10,13,6],[2013,2.46,19,15,8,15],[2036,1.61,18,6,10,9],
   [2055,6,15,-3,6,16],[2080,9,12,8,5,7],[2106,4,7,14,18,3],
   [2133,8,4,10,23,9],[2148,6,8,13,16,3],[2158,31,24,-25,7,8],
   // The low siding rises out of a trench. Alternating cuts through
   // avalanche galleries, interrupted by one long vertical shaft.
   [2168,32,23,-22,5,14],[2192,19,19,-9,5,5],[2214,9,13,4,7,13],
   [2241,1.63,10,11,12,6],[2270,1.32,12,4,8,16],[2308,6,12,15,9,6],
   [2324,13,16,4,13,9],[2348,30,17,-9,19,-6],[2367,26,11,12,18,-4],
   [2390,9,9,9,16,6],[2412,2.2,11,13,8,5],[2440,1.4,12,4,9,13],
   [2456,5,13,8,13,4],[2480,14,21,-18,6,12],[2500,8,16,3,9,15],
   [2516,5,11,6,21,6],[2537,7,9,14,23,11],[2552,11,12,8,24,8],
   [2564,26,21,-18,20,9],[2570,32,23,-23,7,10],[2578,54,23,-50,6,-42]],
  // Main headframe, exposed outside curve and the last reverse transfer.
  [[2698,45,6,-38,6,-38],[2712,4,4,12,6,5],[2723,8,5,7,10,13],
   [2736,29,12,3,18,0],[2753,32,16,-3,22,-10],[2772,11,10,9,25,8],
   [2791,14,12,14,26,14],[2808,17,17,4,20,8],[2820,35,21,-8,7,10],
   [2841,33,14,-14,4,16],[2866,11,10,6,5,8],[2886,1.56,4,14,9,6],
   [2905,8,21,-9,10,16],[2924,6,18,-2,14,11],[2949,32,6,7,20,-12],
   [2971,20,4,14,13,1],[2987,1.31,5,9,8,12],[3002,1.51,9,5,8,4],
   [3020,62,7,-62,6,-62]]
];
function section(s){
  for(const span of cuts){
    if(s<span[0][0]||s>span[span.length-1][0])continue;
    let i=1;
    while(s>span[i][0])i++;
    const a=span[i-1],c=span[i],t=smooth(a[0],c[0],s);
    return a.map((x,j)=>lerp(x,c[j],t));
  }
}
// Irregular excavations between timber sets. Retain the parent clearance
// polygon as the minimum, including the raised chase crown over the dips.
const adits=[[389,444,7,2,3],[800,865,2,10,5],[925,958,8,3,4],
  [989,1058,8,5,7],[1186,1255,3,11,5],[1447,1495,8,1,3],
  [1563,1620,9,4,6],[1645,1690,2,7,3],[2597,2650,8,4,6]];
function adit(s){
  for(const [a,c,l,r,h] of adits)if(s>a&&s<c){
    const k=smooth(a,a+14,s)*smooth(c,c-16,s);
    return [k*l,k*r,k*h];
  }
}
// Cut back the inside shoulder, including the timber jambs, where the
// line of sight crosses the chord of a bend. Keep the opposite wall.
function setback(s,v){
  const bay=(a,c,w)=>w*smooth(a,a+10,s)*smooth(c,c-10,s);
  return v<0?bay(869,920,2.1)+bay(1664,1713,3.6)+bay(2582,2616,1.7):
    bay(377,412,2.7)+bay(1132,1181,3.75);
}
const sump=s=>3.3*(smooth(378,389,s)*smooth(414,402,s)+smooth(2584,2595,s)*smooth(2612,2603,s));
// Lower the crown between tall shaft houses. Do not scale the width or
// raise the bottom of the existing water pockets.
function soffit(s){
  if(s<=99||s>=3018||s>=718&&s<=1863)return 0;
  return 19*smooth(99,124,s)*smooth(162,137,s)
    +24*smooth(200,232,s)*smooth(274,247,s)
    +22*smooth(308,332,s)*smooth(365,350,s)
    +23*smooth(510,528,s)*smooth(573,544,s)
    +21*smooth(652,680,s)*smooth(718,700,s)
    +24*smooth(1863,1904,s)*smooth(1950,1924,s)
    +19*smooth(2051,2098,s)*smooth(2154,2126,s)
    +21*smooth(2200,2248,s)*smooth(2327,2293,s)
    +23*smooth(2380,2412,s)*smooth(2476,2447,s)
    +17*smooth(2706,2724,s)*smooth(2764,2738,s)
    +20*smooth(2850,2879,s)*smooth(2927,2893,s)
    +21*smooth(2961,2982,s)*smooth(3018,2996,s);
}

// Faceted talus and sandstone benches. Shared transverse vertices at
// absolute chainages, never independent random displacements at a seam.
// The steep risers have a recessed foot, projecting arris and broken
// ochre cap. The reverse slopes and both end rows die below the old floor.
function terraceRow(R,line,s,v){
  const [,depth,L,H,U,K]=section(s);
  // Room for the outside road, then a deep open cut under the runaway.
  const shaft=smooth(2500,2522,s)*smooth(2570,2550,s);
  const side=v<0?max(L,s>=2160&&s<=2520?-line.siding(s)[0]+3.4:0,18*shaft):U;
  const noise=i=>hash(s,i,v)-.5;
  const wave=sin(s*.23+v)+.6*sin(s*.49-v);
  const toe=max(3.69,side+.75*wave+.86*noise(5));
  const peak=(v<0?H:K)+1.18*wave+.89*noise(6);
  const bed=-depth-21*shaft;
  const lip=1.68+.44*sin(.13*s+v)+.17*noise(0);
  const lower=min(max(bed-.94,-7),peak-4)-.46*wave;
  const shoulder=lerp(lower,peak,.38+.11*sin(s*.25+v));
  const ledge=toe+1.6+1.05*noise(4);
  const ridge=ledge+2.4+1.3*sin(.19*s+v);
  const rear=peak+max(3,6+3.2*sin(s*.115-v)+1.7*wave);
  // Incompetent beds spall back between harder brows. Split at a
  // dipping datum, with the shadows carried into the joint itself.
  const fault=lerp(shoulder+.58,peak-.61,.51+.12*sin(.37*s-v)+.17*noise(11));
  const relief=.22+.49*hash(s,v,12);
  const a=(x,y,ao)=>({...line.point(s,v*x,y),ao});
  return [a(0,bed,.41),a(lip,bed+.15*noise(7),.85),
    a(lip+.44,bed-.36+.28*noise(8),.91),
    a(toe-.72,min(lower-.34,bed-1),.39),a(toe+.25,lower,.41),
    a(toe+.06,shoulder-.47,.81),a(toe+.32,shoulder,.99),
    a(ledge,shoulder+.23,.73),a(ledge+.29,shoulder+.58,.34),
    a(ledge-relief,fault-.16,1.08),a(ledge+.31,fault,.37),
    a(ledge+.37,fault+.13,.29),a(ledge-.44,peak-.61,.92),a(ledge+.13,peak-.08,1.12),
    a(ridge,peak+.25,.81),a(ridge+.51,peak+.62,.42),
    a(ridge+.24, rear-.66,.95),a(ridge+.9,rear,1.14),
    a(ridge+3.6,rear-.48,.78),a(ridge+5.8,-49,.39)];
}
function terraces(R,line,b,from,to){
  const out=b.layers[0];
  for(const span of cuts){
    const a=max(from,span[0][0]),end=min(to,span[span.length-1][0]);
    if(a>=end)continue;
    for(const v of [-1,1]){
      let A=terraceRow(R,line,a,v);
      for(let s=a;s<end;){
        s=min(s+3,end);
        const B=terraceRow(R,line,s,v);
        for(let j=1;j<A.length;j++){
          const seed=hash(floor((s+j*1.7)*.17),j,v);
          const c=j<=2?0x704c43:j===3?0x633e39:
            mixHex(0x68353a,0xcb7850,.26+.32*seed+.23*sin(s*.08+j+v));
          const face=(p,q,r)=>{
            if(v<0)[q,r]=[r,q];
            const X=q.x-p.x,Y=q.y-p.y,Z=q.z-p.z,x=r.x-p.x,y=r.y-p.y,z=r.z-p.z;
            const nx=Y*z-Z*y,ny=Z*x-X*z,nz=X*y-Y*x,l=hypot(nx,ny,nz);
            const n=[nx/l,ny/l,nz/l],i=out.c.length;
            const tone=(.82+.24*seed)*(.77+.23*n[1])*(j===3?.79:1);
            for(const t of [p,q,r])push(out,t,c,n,tone*t.ao,0,0,ROCK,1);
            out.i.push(i,i+1,i+2);
          };
          // Forward cross outward is down on the right.
          face(A[j-1],A[j],B[j]);face(A[j-1],B[j],B[j-1]);
        }
        A=B;
      }
    }
  }
}

// Broken joints on exposed brows. Each stack follows a local bedding
// plane instead of the track grade. The back half keys into a riser,
// the apron into the talus. Clusters thin out at the water and machinery.
function joint(b,line,s,v,X,h,W,H,D,seed,rake){
  const at=(x,y,z)=>line.point(s+z,v*x,h+y+z*rake);
  const a=hash(s,seed,1),tilt=.32*(hash(s,seed,2)-.5);
  const color=mixHex(0x793a34,0xc77952,a*.78+.1);
  const n=7;
  let prev;
  for(const [j,y,w,shade] of [[0,-1,.66,.34],[1,-.52,1,.49],[2,.62,.96,.87],[3,1,.62,1.13]]){
    const row=[];
    for(let k=0;k<n;k++){
      const t=(k+.26*a)*PI*2/n,dx=cos(t),dz=sin(t);
      const m=w*(.85+.29*hash(k,seed,3)+.08*hash(j,k,s));
      row.push(at(X+W*(dx*m+tilt*y),H*(y+.17*dz+.19*(hash(seed,k,4)-.5)),D*(dz*m+.09*y)));
    }
    for(let k=0;k<n;k++){
      const m=(k+1)%n;
      if(prev)b.quad(color,prev[k],prev[m],row[m],row[k],false,
        {kind:ROCK,shade:shade*(.79+.32*hash(k,seed,6))});
    }
    if(j===0||j===3)for(let k=1;k<n-1;k+=2)
      b.quad(color,row[0],row[k],row[k+1],row[min(k+2,n-1)],false,{kind:ROCK,shade});
    prev=row;
  }
}
// Sidehill drift. The soft seam is cut back under a hard cap on
// one side only. Keep the view across the void on the opposite bank.
// Extents, bank and nearest toe in survey metres, outside both roads.
const brows=[
  [104,156,1,4.54],[226,268,-1,4.2],[304,356,-1,5.08],
  [516,546,-1,4.3],[616,672,1,3.96],[1740,1792,1,9.1],
  [1884,1930,1,4.2],[2060,2104,1,4.35],[2168,2216,1,4.25],
  [2824,2876,1,5.36],[2936,2988,-1,4.86]
];
function sidehill(line,b,from,to){
  const beds=[0x573238,0x844536,0xb56541,0x643539,0x452832,0x854338,
    0xc87949,0x542e32,0x6b3734,0x9e513c,0x693739,0xae6243,0xd78a56,0x855044,0x573238];
  for(const [a,c,v,x] of brows){
    if(a>=to||c<=from)continue;
    const mid=a+2*Math.round((c-a)/4);
    const ledge=a===226||a===616||a===1740||a===2168;
    const reach=a===1884?1.58:a===304?1.16:1;
    // Posts and their sockets share a datum. Follow the bank in plan
    // but step the bearing surfaces instead of tilting the timbers.
    const p=(s,u,y)=>line.point(s,v*(x+u),y);
    if(mid>=from&&mid<to){
      const q=(u,y,z)=>({...p(mid+z,u,0),y:p(mid,0,y).y});
      shop(b,q).light(-1.24,3.54,0,1.37,true);
      if(!b.dry){
        for(const d of [-8,0,8]){
          const s=mid+d;
          b.beam(oak,p(s,-.46,-46),p(s,-.46,5.8),.54,.54,false,square);
          b.beam(wood,p(s,-1.82,5.58),p(s,5.2,5.58),.64,.52,false,square);
          b.beam(oak,p(s,-.46,2.24),p(s,2.67,5.55),.42,.42,false,square);
          for(const h of [.21,5.58])b.beam(iron,p(s,-.46,h-.2),p(s,-.46,h+.2),.63,.64,false,square);
          if(d===8)continue;
          for(const h of [.14,5.19])b.beam(oak,p(s,-.46,h),p(s+8,-.46,h),.32,.37,false,square);
          if(ledge){
            // Longitudinal catwalk standing proud of a cut-back ledge.
            for(let i=0;i<3;i++){
              const u=-1.36+.85*i;
              b.beam(i===1?oak:wood,p(s,u,5.95),p(s+8,u,5.95),.83,.23,false,square);
            }
            // Cross planks on the outer caps continue into the rock.
            const end=d?s:s+8;
            b.beam(wood,p(end,.24,5.95),p(end,4.6,5.95),.9,.23,false,square);
            for(const j of d?[s,s+4]:[s,s+4,s+8])
              b.beam(iron,p(j,-1.54,5.78),p(j,-1.54,7.24),.14);
            b.beam(oak,p(s,-1.54,7.14),p(s+8,-1.54,7.14),.18);
          }
          for(const t of [0,1])b.beam(t?wood:oak,p(s,-.46,.25+t*4.82),p(s+8,-.46,5.07-t*4.82),.26,.32,false,square);
        }
        b.beam(iron,p(mid,-.46,4.02),p(mid,-1.24,4.02),.13);
      }
    }
    if(b.dry)continue;
    const row=s=>{
      const t=smooth(0,12,min(s-a,c-s)),r=hash(s,v,42)-.5;
      const h=2.52+.53*sin(.23*s)+.45*r,k=.31*cos(.49*s)+.28*r;
      const u=.46*sin(.27*s)+.42*r;
      const bottom=-section(s)[1]-4;
      const brow=w=>ledge?2.66+.49*w:w*reach;
      const pt=(w,y)=>p(s,lerp(10.5,w,t),lerp(bottom,y,t));
      return [pt(2,-44),pt(1.31+u,-3),pt(.11+u,-.64),pt(.28+u,h-.39),
        pt(1+u,h),pt(1.18+u,h+.22),pt(.39+u,4.5+k),pt(.74+u,4.8+k),
        pt(.82+u,5.26+k),pt(brow(-1.38)+u,5.77+k),pt(brow(-1.75)+u,6.31+k),
        pt(brow(-1.22)+u,6.58+k),pt(brow(-2.25)+u,6.93+k),pt(brow(-1.75)+u,8.78+u),
        pt(5+u,10+2*k),pt(21,-44)];
    };
    let A=row(max(a,from));
    for(let s=max(a,from)+2;s<=min(c,to);s+=2){
      const B=row(s);
      for(let i=0;i<beds.length;i++){
        const o={kind:ROCK,shade:.77+.32*hash(s,i,v)};
        if(s===a+2)b.quad(beds[i],A[i],B[i],B[i+1],B[i+1],false,o);
        else if(s===c)b.quad(beds[i],A[i],B[i],A[i+1],A[i+1],false,o);
        else b.quad(beds[i],A[i],B[i],B[i+1],A[i+1],false,o);
      }
      A=B;
    }
  }
}

function outcrops(R,line,b,from,to){
  for(let s=max(92,from);s<min(3010,to);s+=4){
    const cut=section(s);
    if(!cut||cut[1]>39)continue;
    for(const v of [-1,1]){
      if(brows.some(([a,c,side])=>side===v&&s>a&&s<c))continue;
      const [,depth,L,H,U,K]=cut,x=v<0?L:U,high=v<0?H:K;
      if(high<0||x>16||v===-1&&s>=2160&&s<=2584||s>=2224&&s<=2512&&v>0&&x<10)continue;
      if(v===1&&(s>=312&&s<358||s>=2090&&s<=2154)||v===-1&&(s<=248||s>664&&s<=712))continue;
      const chance=hash(s,v,9);
      if(chance<.29)continue;
      const seed=s+31*v, r=hash(s,v,11),D=2.12+3.06*r;
      const minX=max(s>=2200&&s<=2544?7:3.35,2.92+v*R.offset(R.turnout(s),s)[0]);
      const y=high*(.26+.39*hash(s,v,71))-.94;
      const rake=.17*sin(.24*s)-.61*R.gauge(s).grade;
      const W=1.61+1.78*chance,center=max(x+1.34,minX+W);
      joint(b,line,s,v,center,y,W,1.18+1.36*r,D,seed,rake);
      if(r>.49)joint(b,line,s+.4,v,center+.64,y+2.08+r,W*.93,.84+r,D*.91,seed+3,rake);
      if(chance>.62&&depth<8&&x<10){
        const u=max(x-1,minX+1.21);
        joint(b,line,s,v,u,-depth-.16,1.49,1.67,2.38,seed-6,rake);
        joint(b,line,s+1.38,v,u-.56,-depth-.14,.92,.85,1.27,seed-8,.02);
      }
    }
  }
}

// Compacted shale between the bore shoulders. The inner stone stays
// below both running timbers. Stop behind the floor before every pit.
function ballast(R,line,b,from,to){
  const ranges=[[16,82],[380,496],[730,748],[810,1058],[1184,1270],
    [1374,1508],[1570,1602],[1662,1708],[2592,2694]];
  for(const [lo,hi] of ranges){
    const a=max(lo,from),z=min(hi,to);
    if(z<=a)continue;
    for(const v of [-1,1]){
      const pts=s=>{
        const y=-.9-sump(s)-1.64*abs(R.gauge(s).bank)-4*max(smooth(lo+7,lo,s),smooth(hi-7,hi,s));
        const P=(x,h)=>line.point(s,x*v,y+h);
        return [P(0,0),P(1.1,.07*hash(s,v,1)),P(1.52+.51*hash(s,v,2),-.24),
          P(2.41+.31*hash(s,v,5),-.32+.66*hash(s,v,4)),P(4.25,-3.4)];
      };
      let A=pts(a);
      for(let s=a+2;s<=z;s+=2){
        const B=pts(s);
        for(let j=1;j<B.length;j++)b.quad(blackout(s)?0x372d38:j<3?0x735042:0x864739,A[j-1],A[j],B[j],B[j-1],
          false,{shade:(j===1?.56:1)*(.74+.38*hash(s,v,j)),kind:ROCK});
        A=B;
        if(!blackout(s)&&s>lo+8&&s<hi-8&&hash(s,v,8)>.6)
          joint(b,line,s,v,2.22,-1.04-sump(s)-1.64*abs(R.gauge(s).bank),.48,.32+.54*hash(v,s,7),.58,s+v,R.gauge(s).grade);
      }
    }
  }
}

// Narrow-gauge inspection wraps around the widened bore sets. Heavy
// ties enter the hanging wall above the cap. Short cantilevers and
// diagonal shores carry the actual boards back to the foot of the rib.
function drift(R,line,b,s){
  const widths=adit(s);
  if(!widths)return;
  const x=widths[0]>widths[1]?-1:1;
  const p=(u,y,d=0)=>line.point(s+d,x*u,y);
  const {bar}=shop(b,p),h=4.9+crown(R,s);
  if(s%8===0&&!b.dry&&widths[2]<2.3){
    for(const v of [-1,1]){
      const end=6+widths[x===v?1:0];
      bar(oak,2.72*v,h,v*.09,end*v,h+.6,0,.56,.49);
      bar(wood,2.82*v,h-1.7,0,v*min(5.21,end),h+.16,0,.32);
    }
  }
  if(max(widths[0],widths[1])<2.7)return;
  // Ventilation cuts. Leave the sheer face unboarded, with a heavy
  // stayed air main on the shoulder instead of another full walkway.
  if(s<780||s>=900&&s<980||s>=1640&&s<1700){
    if(b.dry)return;
    const at=(i,d,k)=>p(4.18+k*cos(i*PI/4),2.82+k*sin(i*PI/4),d);
    for(let i=0;i<8;i++){
      for(const [u,w,r] of [[0,4,.52],[0,.19,.61]])
        b.quad(w<1?0xc09364:0x57606c,at(i,u,r),at(i+1,u,r),at(i+1,w,r),at(i,w,r),false,{kind:IRON});
    }
    bar(wood,3.41,2.13,0,12,2.13,0,.36);
    bar(oak,3.67,2.08,0,7,-2.38,0,.29);
    return;
  }
  receiving(R,line,b,s,x);
}
function receiving(R,line,b,s,x){
  // The banked sump climb looks across the inside of the curve.
  const stepBack=s>1186&&s<1255?2.7:0;
  const p=(u,y,d=0)=>line.point(s+d,x*(u+stepBack),y);
  const {post,bar,light}=shop(b,p);
  // Each ore chute discharges onto a flat landing. Ease the difference
  // into the stairs on either side, even on the 72% climb at the sump.
  const gate=[832,1016,1204,1472,1584,2624].find(t=>abs(t-s)<=16);
  const level=t=>{
    const datum=u=>1.27+.48*sin(u*.068);
    if(!gate)return datum(t);
    const y=line.point(t).y;
    return lerp(datum(t),line.point(gate+2).y+datum(gate+2)-y,
      smooth(14,2,abs(t-gate-2)));
  };
  const y=level(s),end=level(s+4);
  if(s%24===8){
    light(4.33,y+1.6,0,1.17);
    post(4.33,0,y-.33,y+1.22,.21);
  }
  const q=s===gate&&yardFrame(R,line,{s:s+2,v:x,x:stepBack,y:y+line.point(s).y-line.point(s+2).y});
  if(q)shop(b,q).light(6.47,3.48,1.52,1.36,true);
  if(b.dry)return;
  bar(oak,4.08,y-.42,0,18,y-.42,0,.42);
  bar(wood,4.27,y-.5,0,7,-2.71,0,.31);
  if(s%24!==8)post(4.29,0,y-.31,y+1.14,.18);
  for(const k of [4.28,6.12])bar(oak,k,y-.23,0,k,end-.23,4,.29,.32);
  const datum=p(0,y).y,rise=p(0,end,4).y-datum,n=max(6,Math.ceil(abs(rise)/.23));
  for(let i=0;i<n;i++){
    const t=(i+.5)/n,d=4*t,h=datum+t*rise-p(0,0,d).y;
    bar(i%4?wood:oak,4.11,h,d,6.73,h,d,4/n-.009,.18);
  }
  for(const h of [.52,1.07])bar(wood,4.29,y+h,0,4.29,end+h,4,.12);
  if(!q)return;
  for(const d of [-1.23,1.23])b.beam(oak,q(4.18,-.33,d),q(8.22,-.33,d),.32,.34,false,square);
  // Paired guide posts, bronze brake wheel and steel guillotine across
  // a timber race. The skip sits under its mouth between the two stays.
  const kit=shop(b,q);
  oreBox(b,(u,h,z)=>q(5.59+u,.09+h,z),1.57,2.03,1.24);
  for(const v of [-1,1]){
    const d=v*1.23;
    kit.post(6.47,d,-.34,4.69,.32);
    kit.bar(wood,6.47,.78,d,9.6,3.66,d,.33);
    kit.bar(oak,5.63,2.19,d,15,7.42,d,.23,.56);
    kit.post(6.47,d,3.94,4.42,.42,iron);
    kit.bar(iron,6.19,1.86,d,6.19,4.34,d,.14);
  }
  kit.bar(wood,5.68,1.98,0,15,7.21,0,2.34,.21);
  kit.bar(oak,6.47,4.24,-1.52,6.47,4.24,1.52,.36);
  kit.bar(iron,6.21,2.98,-1.15,6.21,2.98,1.15,.13,1.01);
  kit.bar(steel,6.21,3.27,0,6.21,4.28,0,.1);
  kit.bar(iron,6.47,3.98,1.24,6.47,3.98,1.52,.12);
  turned(b,(u,h,z)=>q(6.18+u,4.23+h,z),[[-1.72,.16],[-1.72,.29,iron],
    [-1.56,.29,0xad6b36],[-1.56,.14,iron],[-.32,.14,steel],[-.32,.23,iron],[.32,.23,0xa76839],
    [.32,.14,iron],[1.52,.14,steel]],8);
  const at=i=>q(6.18+.66*cos(i*PI/6),4.23+.66*sin(i*PI/6),-1.61);
  for(let i=0;i<12;i++){
    b.beam(0xba7537,at(i),at(i+1),.112,.124,false,{kind:IRON});
    if(i%2===0)b.beam(iron,q(6.18,4.23,-1.61),at(i),.086);
  }
}

// Excavation in rail-local (lateral, height) metres.
function profile(R,line,s){
  const k=R.aperture(s),q=R.ease((s-R.approach)/60);
  const close=s>100?1-k:0;
  // In the climbing gallery the ceiling stays tight as the floor drops
  // into a winze. The abutments stand in a real pit, even in the bore.
  let pit=0;
  if(gallery(s))for(const {at,resume} of R.breaks)
    pit=max(pit,R.ease((s-at+26)/20)*R.ease((resume+26-s)/20));
  const lake=windowAt(R,s,1100,1176),rift=windowAt(R,s,1280,1356);
  const pocket=adit(s);
  const w=3.8+31*k+19*q-.48*close,h=5.55+32*k-.85*close+crown(R,s)+(pocket?.[2]||0)-soffit(s),l=-1.8-sump(s)-31*k-27*pit;
  const floor=lake?R.mix(l,line.point(1180).y-line.point(s).y-21,lake):l-13*rift;
  if(s===4){
    const side=v=>[[v*2.23,-.15],[v*2.23,0],[v*2.23,.6],[v*2.23,2],
      [v*2.23,3.1],[v*1.5,4.2],[v,4.55]];
    return {fixed:true,pts:[...side(-1),[0,4.55],...side(1).reverse()]};
  }
  function side(v){
    const seed=oldMark(s);
    const open=v<0?lake:rift,t=(w+setback(s,v)+(pocket?.[v<0?0:1]||0))*v*(1+.055*sin(.17*seed+v));
    const x=t+v*22*open;
    return [[x*.7,floor],[x*.9,floor*.7],[x,floor*.18],[x*.9,h*.28],
      [x,h*.61+9*open],[x*.82,h*.85+10*open],[t*.5,h*(1+.08*cos(seed*.13))+3*open]];
  }
  return {fixed:false,pts:excavation(R,s,[...side(-1),[0,h*1.12],...side(1).reverse()])};
}
// Cleft sandstone. The excavation polygon is a clearance gauge. Displace
// along its rays only, including the backs of the joints. Two lateral
// excavations give the derrick a bench and the broken span a sky fissure.
const RES=5,AXIS=2.1;
const workings=[{s:53,v:-1},{s:969,v:1},{s:1519,v:-1}];
function facePoint(R,line,s,j,t,depth){
  const {pts,fixed}=profile(R,line,s),[u,h]=pts[j],[v,k]=pts[(j+1)%pts.length];
  const bx=lerp(u,v,t),by=lerp(h,k,t),r=hypot(bx,by-AXIS)||1;
  const open=atmosphere(R,s).open;
  let d=depth*(1+open*3.6*(1-throat(R,s)))*smooth(4,9,s);
  for(const site of workings)if(abs(site.s-s)<12)
    d+=6.4*smooth(12,6,abs(site.s-s))*smooth(.28,.69,site.v*bx/r);
  // Carry a throat of rock across the landing at 1310.
  d+=smooth(1281,1296,s)*smooth(1312,1303,s)*smooth(-.3,.83,(by-AXIS)/r)*7;
  if(fixed)d=0;
  const lx=bx*(1+d/r),ly=by+(by-AXIS)*d/r;
  return Object.assign(line.point(s,lx,ly),{lx,ly,bx,by,open,s,j,t});
}
function ring(R,line,s){
  const out=[];
  for(let j=0;j<15;j++)for(let i=0;i<RES;i++)
    out.push(facePoint(R,line,s,j,i/RES,1.08+.46*hash(s,j,i)));
  return out;
}
// Drift the joints up and down *along* the clearance polygon. A dipping
// fault crosses several courses. It dies out before the fixed socket.
function splitPoint(R,line,s,j,t,d){
  const warp=k=>k===0||k===14?0:
    (.27*sin(s*.46+.57*k)+.23*sin(.93*s-1.44*k))*smooth(4,12,s);
  const u=j+t+lerp(warp(j),warp((j+1)%15),t);
  return facePoint(R,line,s,floor(u),fract(u),d);
}
function mineral(s,j,seed){
  if(blackout(s))return 0x393141;
  const band=.38+.21*sin(.09*s+j*1.78)+.37*seed;
  return mixHex(s<92?0x924127:0x723635,s<92?0xe49462:0xd57d50,band);
}
// Each course breaks independently. Shared, staggered arrises at the back
// of a joint, a steep split, chipped lip and a pitched table. No intersecting
// shells or floating rubble. Even the small wedges have real side faces.
function rock(R,line,b,from,to,inspect){
  const a=max(4,from),out=b.layers[0];
  if(a>=to)return;
  const step=R.aperture(a+24)>.9?(a>=2208&&a<2544?6:4):2,rows=[];
  for(let s=a;s<=to;s+=step){
    const row=[];
    for(let j=0;j<15;j++){
      const d=s===a||s===to?0:(hash(s,j,13)-.5)*step*.64;
      row.push(splitPoint(R,line,s+d,j,0,1.08+.46*hash(s+d,j,0)));
    }
    rows.push(row);
  }
  for(let j=0;j<15;j++){
    const k=(j+1)%15;
    for(let i=0,z;i<rows.length-1;i=z){
      const seed=hash(a+i*step,j,7),wide=j===14||step>=4;
      z=min(rows.length-1,i+1+floor((wide?2:3.25)*seed));
      const root=[];
      for(let n=i;n<=z;n++)root.push(rows[n][j]);
      for(let n=z;n>=i;n--)root.push(rows[n][k]);
      const m=root.length,S=a+step*(i+z)/2,T=.29+.42*hash(S,j,2);
      const color=mineral(S,j,hash(S,j,8)),depth=.015+.74*hash(S,j,4)**2;
      const mid=splitPoint(R,line,S,j,T,depth*.42);
      const ref=line.point(S,0,AXIS),lip=[],table=[];
      for(let h=0;h<m;h++){
        const q=root[h],t=q.j===j?0:1;
        const nick=hash(S,j,h+30),chip=hash(S,j,h+50);
        // Very different break angles on opposite edges. The ends of
        // long slabs stay close to square, with occasional missing corners.
        const ds=(S-q.s)/max(1,(z-i)*.74);
        lip.push(splitPoint(R,line,q.s+ds*(.035+.13*nick),j,lerp(t,T,.04+.19*chip),
          depth+.14+.23*nick));
        table.push(splitPoint(R,line,q.s+ds*(.16+.17*nick+.22*chip**4),j,lerp(t,T,.25+.31*chip),
          depth+.14*nick));
      }
      const shade=(j===14?.38:1)*(.74+.38*seed);
      function facet(A,B,C,D,sa,sb){
        const n=normal(B.x-A.x,B.y-A.y,B.z-A.z,C.x-A.x,C.y-A.y,C.z-A.z,A,ref,true);
        const start=out.c.length,f=.79+.33*n[1]+.15*abs(n[0]);
        for(const q of D?[A,B,C,D]:[A,B,C]){
          inspect?.(q);
          push(out,q,color,n,shade*f*(q===A||q===B?sa:sb),0,0,ROCK,1);
        }
        const dx=B.x-A.x,dy=B.y-A.y,dz=B.z-A.z;
        const flip=(dy*(C.z-A.z)-dz*(C.y-A.y))*n[0]+(dz*(C.x-A.x)-dx*(C.z-A.z))*n[1]+
          (dx*(C.y-A.y)-dy*(C.x-A.x))*n[2]<0;
        const u=start+(flip?2:0),v=start+(flip?0:2);
        out.i.push(u,start+1,v);
        if(D)out.i.push(u,v,start+3);
      }
      for(let h=0;h<m;h++){
        const l=(h+1)%m;
        facet(root[h],root[l],lip[l],lip[h],.105,.6);
        facet(lip[h],lip[l],table[l],table[h],.64,1.12);
        facet(table[h],table[l],mid,null,1.08,1);
      }
    }
  }
  const cap=R.end+96;
  if(cap>a&&cap<=to){
    const edge=rows[(cap-a)/step];
    for(let j=1;j<edge.length-1;j++)b.quad(ink,edge[0],edge[j],edge[j+1],edge[j+1]);
  }
}
// Diverging, broken fans of light beneath fissures. All drawn in the
// third sector batch, with world space edges and a transparent foot.
function shaftX(R,s){
  if(s<0||s>R.station-32||R.aperture(s)<.85)return null;
  if(s===1800||s===1848)return -15;
  return (hash(s,1,2)<.5?-1:1)*(12+7*hash(s,3,4));
}
function vista(R,line,b,s){
  const rift=s===1304||s===1328;
  if(!rift&&s%48!==24)return;
  const x=rift?(s===1304?9:17):shaftX(R,s);
  if(x==null)return;
  const P=(dx,y,dz)=>line.point(s+dz,x+dx,y);
  const h=rift?11:34,w=rift?1.8:3.95;
  for(let i=0;i<5;i++){
    const dx=(i-2)*w*.67,dz=(hash(s,i,5)-.5)*w;
    const r=w*(i===2?1.35:.22+.64*hash(i,2,s)),u=dx*.29-x*.31;
    b.sheet(P(dx-r*.45,h,dz),P(dx+r*.45,h,dz),P(dx+r+u,-28,dz+4),P(dx-r+u,-28,dz+4),
      [.18,.49,.85],[.04,.22,.41]);
  }
}
function skylights(R,line,from,to){
  const out=[];
  for(let s=Math.ceil((from-24)/48)*48+24;s<=to;s+=48){
    const x=shaftX(R,s);
    if(x==null)continue;
    const q=line.point(s,x,6);
    out.push({x:q.x,y:q.y,z:q.z,r:38,i:.8,c:cool});
  }
  for(const [s,x,y] of [[1138,-19,-6],[1304,9,3],[1328,15,-4],[1816,-16,4],[1768,-16,3]])if(s>=from&&s<=to){
    const q=line.point(s,x,y);
    out.push({x:q.x,y:q.y,z:q.z,r:30,i:1,c:cool});
  }
  return out;
}
export const wagonWheel={side:.61,radius:.26,axle:.65};
export function wagon(long=false){
  const b=batch(),{box,beam,wheel,rivet,lamp}=b,P=(x,y,z)=>({x,y,z});
  const l=long?2.48:1;
  box(iron,P(0,.33,0),1.22,.19,1.95*l);
  for(const s of [-1,1]){
    // Sills under the floor, inboard of the wheels.
    box(iron,P(s*.4,.2,0),.11,.1,1.86*l);
    for(const v of [-1,1]){
      wheel(P(s*wagonWheel.side,wagonWheel.radius,v*wagonWheel.axle*l),wagonWheel.radius,.097);
      beam(iron,P(s*.56,.4,v*.81*l),P(s*.71,1.19,v*.95*l),.095);
      for(const t of [.25,.5,.75])rivet(P(s*(.56+.15*t+.05),.4+.79*t,v*(.81+.14*t)*l));
    }
    for(let i=0;i<4;i++){
      box(i%2?wood:oak,P(s*(.59+i*.036),.52+i*.18,0),.095,.17,(1.7+i*.065)*l);
      const z=s*(.83+i*.035)*l,r=.575+i*.035;
      beam(i%2?oak:wood,P(-r,.52+i*.18,z),P(r,.52+i*.18,z),.09,.17);
    }
    // Splayed side straps following the plank batter.
    for(const z of long?[-1.5,-.5,.5,1.5]:[-.42,.42]){
      beam(iron,P(s*.638,.44,z),P(s*.758,1.13,z),.09,.024);
      for(const t of [.15,.5,.85])rivet(P(s*(.655+.12*t),.44+.69*t,z));
    }
    // Short inboard grab rails within reach of the articulated gloves.
    for(const z of [-.19,.24])beam(iron,P(s*.7,1.17,z),P(s*.55,1.22,z),.07);
    beam(steel,P(s*.55,1.22,-.19),P(s*.55,1.22,.24),.078);
    box(iron,P(s*.7,1.19,0),.15,.12,2.06*l);
    box(iron,P(0,1.19,s*.96*l),1.46,.12,.14);
    for(let j=-3;j<=3;j++)rivet(P(s*.78,1.19,.3*j*l));
    for(const x of [-.53,.53]){
      box(iron,P(x,.82,s*.96*l),.11,.68,.085);
      for(const y of [.56,1.07])box(steel,P(x,y,s*1.014*l),.067,.067,.04);
      for(const y of [.7,.82,.94])rivet(P(x,y,s*1.006*l));
    }
    beam(iron,P(-.69,1.19,s*.997*l),P(.69,1.19,s*.997*l),.1,.144);
    for(let j=-2;j<=2;j++)stud(b,P(j*.26,1.19,s*(.997*l+.05)),P(j*.26,1.19,s*(.997*l+.078)),.031);
    // End plate. The rear (+Z, toward the chase eye) carries a caged tail lamp.
    box(iron,P(0,.86,s*.985*l),.66,.13,.04);
    if(s>0)lamp(P(0,.8,.96*l+.1),.34);
  }
  return bake(b);
}
export function entrance(){
  const b=batch(),{beam,box,lamp}=b,P=(x,y,z)=>({x,y,z});
  // Buried backing closes the socket. Batter the outer jambs and seat
  // three separately scarfed lintels into the corbelled stone shoulders.
  for(const v of [-1,1]){
    box(0x592e29,P(v*3.73,2.36,-2.03),2.52,5.6,3.26,false,{kind:ROCK});
    for(let j=0;j<5;j++){
      const y=.26+j*1.1+.15*v;
      slab(b,P,v*(3.68+.18*sin(j+v)),y,-1.67,1.78,.87,2.12,31+j+v*12,true);
      slab(b,P,v*(5.42-.19*j),y-.03,-1.9,1.34,.96,1.68+.43*cos(j),71+j+v*8,true);
      slab(b,P,v*(2.88+.33*hash(j,v,1)),y+.45,-.25,.79,.46,.8,55+j+v*6,true);
    }
    for(let i=0;i<8;i++){
      const r=.18+.55*hash(i,v,6);
      slab(b,P,v*(2.92+hash(i,v,8)*2.88),r*.23,.28+hash(i,v,2)*.79,r,r*.65,r*.75,131+i*v,true);
    }
    box(dark,P(v*2.3,2.17,-1.44),.3,4.51,3.18);
    for(const z of [-2.5,-1.34,0]){
      const x=v*2.28,w=z?.4:.51;
      beam(oak,P(x+v*.095,-.19,z),P(x,4.54,z),w,w);
      beam(wood,P(x,2.99,z),P(v*.93,4.49,z),w*.75);
      if(v===1)beam(oak,P(-3.12,4.53,z),P(3.14,4.53,z),w+.11,.58);
      for(const [h,W,H] of [[.42,w+.1,.69],[3.1,w+.07,.34],[4.53,w+.29,.64]]){
        const X=x+(h<1?.09:.02)*v,D=w+(h>4?.18:.094);
        box(iron,P(X,h,z),W,H,D);
        for(const dx of [-1,1])for(const dy of [-1,1])
          stud(b,P(X+dx*W*.33,h+dy*H*.29,z+D/2),P(X+dx*W*.33,h+dy*H*.29,z+D/2+.055),.055);
      }
      if(!z||z===-2.5){
        const k=z?.72:1.22;
        beam(iron,P(v*1.69,4.32,z),P(v*1.69,4.32,z+.46),.068);
        beam(iron,P(v*1.69,4.32,z+.45),P(v*1.69,3.34+.51*k,z+.45),.035);
        lamp(P(v*1.69,3.34,z+.45),k);
      }
    }
  }
  box(0x683529,P(0,5.76,-2),8.5,1.8,3.26);
  for(let j=-3;j<=3;j++){
    slab(b,P,j*1.62,5.48+.21*cos(j),-1.16,1.37,.88,1.75+.34*sin(j*4),j+82,true);
    slab(b,P,j*1.76+.34,6.74-.068*j*j,-1.86,1.65,1.07,1.53,j+97,true);
  }
  // Crown packing behind the front header, with no flat fascia.
  beam(dark,P(-2.45,4.7,-1.52),P(2.45,4.7,-1.52),3.08,.56);
  return bake(b);
}
// Domed fasteners with a flat hex shoulder, aimed out of the plate.
function stud(b,p,q,r){
  const x=q.x-p.x,y=q.y-p.y,z=q.z-p.z,l=hypot(x,y,z),h=hypot(x,z);
  if(!l||b.dry)return;
  const u=h?z/h:1,v=h?-x/h:0;
  const at=i=>{
    const X=r*cos(i*PI/3),Y=r*sin(i*PI/3);
    return add(p,u*X+v*y/l*Y,h/l*Y,v*X-u*y/l*Y);
  };
  for(let i=0;i<6;i++)b.quad(0x96918a,at(i),at(i+1),q,q,false,{kind:STEEL});
}
function setPlan(R,line,s,convoy){
  const wide=s<=100;
  const pocket=adit(s),hall=pocket&&pocket[2]>=2.3;
  const lift=hall?pocket[2]*.76:0;
  const cap=convoy?6.46:(wide?5.38:4.9)+crown(R,s)+lift;
  const a=convoy?5.96:wide?3:2.72;
  // Spanning sets follow the unequal excavation on each bank. Put
  // their columns beyond the inspection walk and hang the lamps at
  // the original working level on droppers from the raised chords.
  // At the 1544 landing only the first post hides the next lean.
  const reach=v=>a+setback(s,v)+(v<0&&s===1552?1.12:0)+(convoy&&v<0?spread(line,s):0);
  const jamb=v=>v*(reach(v)+(hall?.78*pocket[v<0?0:1]:0));
  return {pocket,hall,lift,cap,reach,jamb};
}
function setFrame(R,line,b,s,convoy=false){
  const {beam}=b;
  const p=(x,y,d=0)=>line.point(s+d,x,y);
  const darkRun=blackout(s),woodTone=darkRun?ink:hash(s,3,7)<.48?oak:0x95613e;
  const {pocket,hall,lift,cap,reach,jamb}=setPlan(R,line,s,convoy);
  const W=.428+.111*hash(s,3,9)+(hall?.16:0);
  const timber=(A,B,w,h=w,housed=false)=>beam(woodTone,A,B,w,h,false,{kind:WOOD,housed});
  const win=s>1104&&s<1172||s>=1288&&s<=1348;
  if(win&&s%16===0||abs(s-1145)<6||abs(s-1296)<12||abs(s-1344)<8)return;
  const side=hash(s,5,9)<.48?-1:1;
  if(!darkRun){
    const v=convoy&&s%48===0?-1:side,x=reach(v)-(convoy?.36:.55);
    const y=convoy?3.6:min(cap-1.46,2.84+.43*hash(s,1,8));
    const k=.97+.17*hash(s,4,8);
    if(hall){
      beam(iron,p(v*x,cap,0),p(v*x,y+.84,-.45),.059);
      beam(iron,p(v*x,cap-.38,0),p(v*x,cap+.38,0),W+.09,W+.12,false,square);
    }else beam(iron,p(jamb(v),y+.84,-.23),p(v*x,y+.84,-.45),.076);
    beam(iron,p(v*x,y+.84,-.45),p(v*x,y+.51*k,-.45),.036);
    b.lamp(p(v*x,y,-.45),k);
    // More wick at the wall, without washing out a nearby lean or duck.
    if(!R.booms.some(e=>abs(e.at-s)<12)&&!R.beams.some(e=>abs(e.at-s)<12))
      b.lamps.at(-1).k*=1.31;
  }
  if(b.dry)return;
  const deep=convoy||sump(s)>0||R.aperture(s)>.01||gallery(s)&&R.breaks.some(g=>s>g.at-29&&s<g.resume+29)||win;
  for(const v of [-1,1]){
    const X=jamb(v),x=X+v*.16;
    timber(p(x,-.98),p(X,cap),W,W+.03,true);
    if(deep){
      timber(p(x,-.7),p(x,-49),W+.085);
      if(convoy)beam(wood,p(x,-.94),p(v*1.08,-6),.38);
    }
    if(!convoy){
      // Key both ends into the rock. The blocking behind the cap fills
      // the uneven crown well above the chase camera.
      if(!win||v!==(s<1200?-1:1))timber(p(X,cap+.17),p(X+v*1.89,cap+.36),.58,.44);
      if(!deep){
        slab(b,p,hall?X+v*.57:v*(3.52+setback(s,v)),-.77,0,1.03,1.23,1.48,s+v);
        beam(oak,p(x,-.56),p(x,-3.7),W,W,false,{housed:true});
      }
    }
    timber(p(X,cap-1.72),p(X-v*1.43,cap-.04),.326,.38,true);
    for(const [y,h,width] of [[cap,.57,.72],[cap-1.69,.32,W+.085],[-.43,.45,W+.12]]){
      const u=y<0?x:X,d=W/2+.062;
      beam(iron,p(u,y-h/2),p(u,y+h/2),width,d*2,false,{flat:true});
      for(const sign of [-1,1]){
        const f=u+sign*width*.32;
        stud(b,p(f,y,-d),p(f,y,-d-.061),.065);
        if(y===cap)stud(b,p(f,y+.174,-d),p(f,y+.174,-d-.061),.056);
      }
    }
  }
  timber(p(jamb(-1)-.42,cap),p(jamb(1)+.42,cap),W+.08,hall?.69:.5);
  if(hall){
    const center=(jamb(-1)+jamb(1))*.5;
    for(const v of [-1,1]){
      timber(p(jamb(v),cap),p(center,cap+1.87),.36,.42,true);
      const x=(jamb(v)+center)*.5;
      timber(p(x,cap),p(x+v*1.26,cap+.79),.24,.29);
    }
    timber(p(center,cap),p(center,cap+2.3),.54);
  }
  // Join consecutive sets with shoulder plates and staggered lagging.
  // Leave water windows, landings and hoist mouths free of chords.
  if(!convoy&&!win&&!darkRun&&s>=16&&(s+8<1716||s>=2592&&s+8<2704)&&R.aperture(s+8)<.13&&
     !workings.some(q=>abs(s+8-q.s)<6)&&!blackout(s+8)&&
     !(s>=1096&&s<=1348)&&!R.breaks.some(g=>s>g.at-22&&s<g.resume+10)){
    const {cap:top,hall:raised,jamb:far}=setPlan(R,line,s+8,false);
    for(const v of [-1,1]){
      const X=jamb(v),Y=far(v);
      // Keep the inside of banked curves open for the chase eye.
      if(abs(X-Y)>1.7||v*R.gauge(s+4).bank<-.082)continue;
      const span=(c,y,z,w,h=w,u=0)=>beam(c,p(X+v*u,y),p(Y+v*u,z,8),w,h,false,square);
      span(oak,cap-.37,top-.37,.36,.48);
      if(hall||raised||abs(X)>3.5||abs(Y)>3.5)continue;
      span(dark,.18,.18,.31);
      if(v!==(floor(s/32)%2?1:-1))continue;
      for(let i=0;i<3;i++)span(i===1?wood:oak,.48+i*.46,.48+i*.46,.18,.43,.28);
      span(wood,.26,top-.52,.27,.32,.08);
      span(oak,cap-.52,.26,.27,.32,-.08);
    }
  }
  if(!convoy&&!win)for(const v of [-1,1])
    timber(p(v*1.43,cap+.19),p(v*1.43,cap+2.24+(pocket?.[2]||0)-lift),.58,.47);
}
// Loading stage in a blasted side pocket. Local x points into the cut,
// z along the face. Keep the sill level even on a descending survey.
function loading(line,b,{s,v}){
  const y0=line.point(s).y;
  const p=(x,y,z=0)=>({...line.point(s+z,v*x),y:y0+y});
  const {beam,quad}=b;
  const lamp=p(3.08,2.9,2.81);
  b.lamp(lamp,1.14);
  if(b.dry)return;
  const timber=(x,y,z,X,Y,Z,w,h=w)=>beam(oak,p(x,y,z),p(X,Y,Z),w,h);
  for(const x of [2.87,6.12]){
    timber(x,-.41,-4.27,x,-.41,4.23,.34);
    for(const z of [-3.76,0,3.76]){
      timber(x,s===1519?-43:-9,z,x,-.34,z,.37);
      timber(x,-2,z,x,-.39,z?z*.41:1.81,.23);
      if(s===1519&&z)timber(x,-2,z,x,-8,0,.26);
    }
  }
  for(let n=-10;n<=10;n++)beam(n%3?wood:oak,p(2.52,-.125,n*.395),p(7,-.125,n*.395),.383,.22);
  for(const z of [-3.95,-2.32,2.35,3.95]){
    timber(2.72,-.34,z,2.72,1.16,z,.18);
    if(z!==-3.95&&z!==2.35)continue;
    for(const h of [.42,.88])timber(2.72,h,z,2.72,h,z===-3.95?-2.32:3.95,.12);

  }
  // Twin cheek posts, pivot block, outriggers and a winding shaft.
  for(const z of [-.44,.44]){
    timber(5.77,-.34,z,5.77,4.33,z,.36);
    timber(5.77,1.85,z,4.05,4.07,z,.27);
    timber(3.16,4.12,z,6.61,4.12,z,.33);
    beam(iron,p(5.77,3.71,z),p(5.77,4.36,z),.42);
    beam(iron,p(3.56,3.82,z),p(3.56,4.33,z),.38);
  }
  // Rim and spokes sweep in the plane of the reeving.
  function sheave(x,y,r,z){
    const at=(i,R,Z)=>p(x+R*cos(i*PI/8),y+R*sin(i*PI/8),Z);
    for(let i=0;i<16;i++){
      quad(iron,at(i,r,z-.12),at(i+1,r,z-.12),at(i+1,r,z+.12),at(i,r,z+.12));
      for(const d of [z-.12,z+.12])
        quad(0xad7545,at(i,r,d),at(i+1,r,d),at(i+1,r*.77,d),at(i,r*.77,d),false,{kind:IRON});
      if(!(i%2))beam(iron,p(x,y,z),at(i,r*.88,z),.066);
    }
    beam(steel,p(x,y,-.94),p(x,y,.72),.167);
  }
  sheave(3.56,4.12,.41,0);sheave(5.77,4.12,.41,0);sheave(5.77,1.51,.86,-.77);
  beam(iron,p(5.77,1.51,-.36),p(5.77,1.51,.36),.71);
  for(const [x,y,X,Y] of [[3.56,4.53,5.77,4.53],[6.18,4.12,6.12,1.5],[3.15,4.12,3.15,3.21]])
    beam(dark,p(x,y),p(X,Y),.058);
  // Suspended skip and the receiving hopper below the sloping chute.
  function bin(x,y,z,r){
    const corner=(a,c,t)=>p(x+a*r*(.71+.29*t),y+t*r*1.23,z+c*r*(.71+.29*t));
    for(const a of [-1,1])for(const c of [-1,1]){
      beam(iron,corner(a,c,0),corner(a,c,1),.095);
      if(y>0)beam(iron,corner(a,c,1),p(3.15,3.21),.033);
      const side=t=>corner(a===c?-a:a,a===c?c:-c,t);
      for(let i=0;i<5;i++){
        const t=i/5,T=t+.2;
        quad(i===4||!i?iron:i%2?wood:oak,corner(a,c,t),side(t),side(T),corner(a,c,T),false,
          {uv:[0,0,2*r,0,2*r,.22,0,.22]});
      }
    }
    quad(dark,corner(-1,-1,0),corner(-1,1,0),corner(1,1,0),corner(1,-1,0));
    for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
      const X=x+i*r*.36,Z=z+j*r*.36,Y=y+r*(1.46-.037*(i*i+j*j)),w=r*(.17+hash(i,j,9)*.17);
      const q=p(X+w*.32,Y+w*.98,Z),color=hash(j,i,7)<.3?0xde8320:0xffc540;
      const at=k=>p(X+w*cos(k*PI/3),Y-w*.4,Z+w*sin(k*PI/3));
      for(let k=0;k<6;k++)quad(color,at(k),at(k+1),q,q,false,{kind:STEEL});
    }
  }
  bin(3.15,1.39,0,.49);bin(4.23,0,2.9,.82);
  for(const z of [2.31,3.49])timber(4.88,1.54,z,9.15,3.53,z,.14,.41);
  timber(4.87,1.35,2.9,9.15,3.34,2.9,1.19,.13);
  timber(3.08,-.22,3.28,3.08,3.67,3.28,.21);
  beam(iron,p(3.08,3.48,3.28),p(3.08,3.48,2.81),.058);
  // Swelled coopered staves, hoops and pick leaning against the rail.
  for(const [x,z] of [[3.43,-2.81],[4.12,-3.36],[4.23,-2.47]]){
    const at=(i,y,r)=>p(x+r*cos(i*PI/6),y,z+r*sin(i*PI/6));
    for(let i=0;i<12;i++){
      for(const [y,Y,r,R,c] of [[0,.48,.32,.392,oak],[.48,1,.392,.32,wood],[.12,.215,.348,.361,iron],[.757,.85,.364,.352,iron]])
        quad(c,at(i,y,r),at(i+1,y,r),at(i+1,Y,R),at(i,Y,R),false,{uv:[0,0,0,.2,.5,.2,.5,0]});
      quad(oak,at(i,1,.32),at(i+1,1,.32),p(x,1,z),p(x,1,z));
    }
  }
  timber(3.12,0,-1.99,2.54,1.5,-2.73,.066);
  for(const t of [-1,1])beam(steel,p(2.59,1.41,-2.69),p(2.64,1.31,-2.69+t*.36),.089);
}
// A second level of the mine below the jump. Keep the opening on
// rider's right free of uprights and bars at eye height.
function rift(line,b,s){
  const p=(x,y,z=0)=>line.point(s+z,x,y);
  // A cantilever maintenance walk deep in the opposite cliff.
  if(s===1312||s===1336)b.lamp(p(12,-9.27),1.13);
  if(b.dry)return;
  b.beam(oak,p(12,-10),p(12,-10,4),.41);
  b.beam(oak,p(12,-10),p(21,-10),.47);
  b.beam(wood,p(12,-10),p(18,-16),.39);
  for(let i=0;i<4;i++)b.beam(wood,p(11.74,-9.68,i),p(14.64,-9.68,i),.94,.2);
  if(s%8===0){
    spire(b,p,17,-46,7+4*sin(s),5,s);
    slab(b,p,19,3,0,6.1,2.2,5.4,s);
    spire(b,p,9,-45,-13+5*sin(s*.79),3,s+67);
    spire(b,p,6,5.9+hash(s,3,4)*3,18,2.47,s+42,true);
  }
  if(s===1312)falls(line,b,s,12,4,-39);
}
function falls(line,b,s,x,h,base){
  // Survey in a single horizontal frame. The benches and tram abutments
  // are not parallel to the grade. Lip radius, longitudinal offset, half width, throw,
  // plunge level and depth to key the bowl into the exposed bed (metres).
  const [lip,z,w,reach,level,depth]={
    120:[17.2,.7,2.85,2.4,-2,5],
    312:[19.8,-2,2.54,2.6,-4.65,17],
    600:[23,-4.2,2.65,2.35,-26,13],
    1128:[14,0,3.16,2.76,base],
    1312:[10.32,0,2.45,1.91,-11.6,11],
    1768:[19,1.64,2.82,2.68,-27],
    1816:[19,-3.47,2.86,2.64,-27],
    1968:[21,0,3.2,2.9,-14,7],
    2472:[19.2,1,2.83,2.65,-7,24],
    2904:[20,.7,3.08,2.65,-5.5,11],
    3024:[18.8,0,2.6,2.4,-3.7,15]
  }[s];
  const side=Math.sign(x),origin=line.point(s),right=line.point(s,1);
  const dx=right.x-origin.x,dz=right.z-origin.z;
  const p=(r,y,d)=>add(origin,side*r*dx+d*dz,y,side*r*dz-d*dx);
  const noise=(i,j)=>hash(s,i,j)-.5;
  // Keep the bedded crag behind the throat, even at its widest course.
  // At the rift the existing upper shelf carries the projecting sill.
  if(s!==1312){
    // Broad bedding here keeps the tallest supports at five courses.
    const foot=depth?level-depth:level-9,top=h+1.1,scale=max(1,(top-foot)/28);
    const crag=(r,y,d)=>p(max(lip+2.34+.24*sin(d*2+y),r),top+(y-top)*scale,z+d);
    spire(b,crag,lip+5.4,top-(top-foot)/scale,top,4.8,s);
  }

  // The tram river is two triangles per eight metres. Follow the actual
  // face planes, including the change of grade at the transverse seam.
  const gorge=s===1768||s===1816;
  let surface=()=>level,join=(i,r,t)=>t;
  if(gorge){
    const along=q=>(q.x-origin.x)*dz-(q.z-origin.z)*dx;
    const a=line.point(s-8,-22,-27),c=line.point(s+8,18,-27),d=line.point(s+8,-22,-27);
    const up=(a.y-origin.y-level)/along(a),down=(c.y-origin.y-level)/along(c);
    const span=q=>22+(q.x-origin.x)*dx+(q.z-origin.z)*dz;
    const slope=along(c)/span(c),bank=(d.y-origin.y-level-down*along(d))/(along(d)-slope*span(d));
    // Lock two columns of the near fan to the seam and the diagonal.
    if(s===1768)join=(i,r,t)=>i===3?0:i===5?slope*(22-r):t;
    surface=(r,t)=>level+(t<0?t*up:t*down+bank*max(0,t-slope*(22-r)));
  }
  // Run the outer wash down to the receiving face. Uneven standing
  // crests carry animated aeration without extra spray draws or alpha.
  const N=12,rows=[],sill=[];
  for(let i=0;i<=N;i++){
    const u=i/N,v=u*2-1,edge=v**4;
    const fold=.16*sin(21*u+.07*s)+.06*sin(33*u)+.18*sin(8*u+s);
    const r=lip+fold+.36*edge,t=z+w*v;
    const y=h+.16*noise(i,1)-.16*edge+.09*sin(11*u+s);
    // The spring emerges in the dark joint behind the split stone nose.
    const spring=p(r+1.78,y+.13,t*.94+.06*z),crest=p(r,y,t);
    sill.push([spring,p(r+1.88,y+.86+.58*noise(i,2),z+.94*w*v),
      p(lip+4.6,h+1.37+noise(i,3),z+w*v),p(lip+4.9,h-2.18,z+1.12*w*v),
      p(r+.54,h-1.46+.42*noise(i,4),z+1.05*w*v),
      p(r+.13,y-.36,t),crest]);
    // Sample the sheet more closely around the rollover. Maintain the
    // existing falling-water UV domain all the way through the whitewater.
    const row=[[spring,1.94],[p(r+.45,y+.09,t),1.985],[crest,2]];
    let X,Z;
    for(const a of [.065,.14,.21,.35,.51,.68,.83,.94,1]){
      const f=a*a,flute=.12*sin(u*26+f*6+s*.01)+.08*sin(11*u+f*3);
      X=r-reach*a+flute*a-fold*f*.58;
      Z=t+a*(.22*v+.12*sin(13*u+f*4)+.11*sin(7*f+s))+.14*v*sin(a*11)*sin(a*PI);
      Z=lerp(Z,join(i,X,Z),f);
      const Y=lerp(y,surface(X,Z),f);
      row.push([p(X,Y,Z),2+f]);
    }
    const wash=.92+.61*noise(i,5)-.48*edge;
    for(const [k,l] of [[.29,.43+.55*noise(i,6)-.12*edge],[.64,.14+.18*noise(i,7)],[1,0]]){
      const R=X-wash*k,D=join(i,R,Z+.14*v*k);
      row.push([p(R,surface(R,D)+l,D),3+.095*k]);
    }
    rows.push(row);
  }
  const tones=[.37,.96,.6,.44,.72,.92];
  for(let i=0;i<N;i++){
    const A=sill[i],B=sill[i+1];
    for(let j=0;j<6;j++)b.quad(0x915342,A[j],B[j],B[j+1],A[j+1],false,
      {shade:tones[j]*(1+.29*noise(i,j))});
    const u=i/N,v=(i+1)/N;
    for(let j=1;j<rows[i].length;j++){
      const [a,U]=rows[i][j-1],[c,V]=rows[i][j];
      b.quad(0x809da8,a,rows[i+1][j-1][0],rows[i+1][j][0],c,false,
        {kind:WATER,uv:[u,U,v,U,v,V,u,V]});
    }
  }
  // Broken cheeks close the two ends of the shelf above the spring.
  for(const i of [0,N]){
    const A=sill[i],v=i?1:-1;
    const q=p(lip+1.45,h+1.07+noise(i,8),z+v*(w+1.24));
    const back=p(lip+4,h-.45,z+v*(w+1.78));
    const toe=p(lip+.24,h-.68,z+v*(w+.92));
    const mid=rows[i][1][0];
    b.quad(0x995541,A[0],mid,q,q);
    b.quad(0xb56b49,mid,A[6],toe,q);
    b.quad(0x864536,A[6],A[5],toe,toe);
    b.quad(0x844937,A[5],A[4],back,toe);
    b.quad(0x603b36,A[4],A[3],back,back);
    b.quad(0x754035,A[3],A[2],q,back);
    b.quad(0x915342,A[2],A[1],q,q);
    b.quad(0x703f38,A[1],A[0],q,q);
    b.quad(0x9f5a43,q,toe,back,back);
  }
  if(!depth)return;
  // Scoured plunge bowl on the dry benches. Share the pool perimeter
  // with the wet rock, flaring the buried foot into the sloping talus.
  const center=lip-reach-.22,hub=p(center,level,z),rim=[];
  const shades=[.56,1.08,.85,.42,.67];
  for(let i=0;i<16;i++){
    const a=PI*i/8,c=cos(a),d=sin(a),e=1.04+.21*noise(i,20)+.063*sin(3*a+s);
    const at=(k,h)=>p(center+(2*c*e+.15*d)*k,level+h,z+(w+1.52)*d*e*k);
    // Two high bowls rest on narrow pinnacles, well above the floor.
    const foot=s===1312?p(9.3+1.15*c,level-depth,1.17*d):
      s===3024?p(17.35+1.55*c,level-depth,1.53*d):at(1.74,-depth);
    rim.push([at(1,0),at(1.09,.38+.51*noise(i,21)),at(1.42,.29+.76*noise(i,22)),
      at(1.54,-.38+.5*noise(i,23)),at(1.32,-1.24),foot]);
  }
  for(let i=0;i<16;i++){
    const a=rim[i],c=rim[(i+1)%16];
    b.quad(0x315b65,a[0],c[0],hub,hub,false,{kind:WATER});
    for(let j=0;j<5;j++)b.quad(j?0x764439:0x47383b,a[j],c[j],c[j+1],a[j+1],false,
      {shade:shades[j]*(1+.32*noise(i,j))});
  }
}
function gorge(line,b,s){
  const p=(x,y,z=0)=>line.point(s+z,x,y);
  if(s===1768||s===1776)tramBay(line,b,s);
  if(b.dry)return;
  // Sloping blue river far below the trestles.
  b.quad(0x283f4c,p(-22,-27),p(18,-27),p(18,-27,8),p(-22,-27,8),false,{kind:WATER});
  if(s===1816||s===1768)falls(line,b,s,-19,8,-27.1);
  // Shallow broken reflections under the falls. The moving camera
  // reveals these narrow eddies between trestle feet.
  for(let j=0;j<6;j++){
    const x=-19+29*hash(s,j,9),z=hash(s,j,8)*3.5;
    const w=.17+.48*hash(s,j,10);
    b.quad(x<-14?0x657f83:0x33505a,p(x-w,-26.89,z),p(x+w,-26.89,z),
      p(x+1,-26.87,z+1+3*w),p(x+.82,-26.87,z+1+3*w),false,{kind:WATER});
  }
  if(s%16===0){
    const v=s%32?1:-1;
    spire(b,p,v*15,-37,1+6*sin(s*.42),4.8,s+3);
    slab(b,p,v*17,-8,0,6.4,3.3,5.4,s+9);
  }
  if(s===1856||s===1736)spire(b,(x,y,z)=>p(x,y,z+(s===1856?8:0)),-12,-39,-4,5,s+1);
}
// Only the two wheel chords serve the exchange. Outside them the old
// trestle ran through the spurs at 1760 and 1792. Keep the surveyed
// rail centres and normal offset used by minecart-shift's tramFrame.
function tramBay(line,b,s){
  const v=s<tram.s?-1:1;
  const q=(d,x=0,y=0)=>line.point(s+d,-12+x,-6.18+y);
  const A=q(0),B=q(8),run=hypot(B.x-A.x,B.z-A.z),rise=B.y-A.y;
  const length=hypot(run,rise),c=run/length,t=rise/length;
  // Rotate the terminal irons with the grade. Both rails and the
  // sleepers interpolate the same two plan frames, including the bend.
  const p=(x,y,z)=>{
    const a=q(0,x),b=q(8,x),f=(z-y*t)/length;
    return {x:lerp(a.x,b.x,f),y:a.y+t*z+c*y,z:lerp(a.z,b.z,f)};
  };
  const {bar}=shop(b,p),end=v<0?0:length;
  const foot=p(1.87,-.31,end),lamp=add(foot,0,1.62,0);
  shop(b,(x,y,z)=>add(lamp,x,y,z)).light(0,0,0,1.42,true);
  if(b.dry)return;
  const a=v<0?-.74:0,h=v>0?length+.74:length;
  for(const x of [-1,1]){
    bar(0x997567,x,0,0,x,0,length,.15,.15,{kind:IRON});
    bar(dark,x,-.5,a,x,-.5,h,.48,.46);
    // Plumb piles to the riverbed, seated under both chord ends.
    for(const d of v<0?[0,8]:[8])b.beam(oak,q(d,x,-33),q(d,x,-.52),.55,.55,false,square);
    for(let y=-1;y>=-17;y-=8){
      b.beam(wood,q(0,x,y),q(8,x,y-8),.31,.31,false,square);
      b.beam(wood,q(0,x,y-8),q(8,x,y),.31,.31,false,square);
      b.beam(oak,q(0,x,y-8),q(8,x,y-8),.29,.29,false,square);
    }
  }
  for(let i=0;i<9;i++){
    const d=(i+.5)*length/9;
    bar(wood,-1.48,-.18,d,1.48,-.18,d,.35,.21);
  }
  bar(oak,-1.43,-.31,end,2.04,-.31,end,.37,.48);
  b.beam(iron,foot,add(lamp,0,-.36,0),.17);
  buffer(b,p,end+.045*v,v,1);
}
// Compressor galleries along the convoy. Follow the two roadbeds through
// solid cuts, then let the faces break away above the open winze. Each
// row is shared across the sector joint, including the split in the lip.
function galleryCut(line,b,s,v,start,end){
  const row=d=>{
    const wave=sin(.32*d+v)+.58*sin(.74*d-v);
    const wing=1-smooth(0,9,min(d-start,end-d));
    const plant=v>0&&(d<2298||d>2415);
    const x=(plant?8.51:v<0?7.22:5.42)+.62*wave+wing*5;
    const fracture=hash(d,v,73)-.5;
    const y=2.8+.82*sin(d*.19)+.26*wave+.72*fracture;
    const z=7.46+.44*wave;
    const a=(u,h)=>line.point(d,u*v-(v<0?spread(line,d):0),h);
    // Up from the buried toe to a sloping parting, hard red brow,
    // overhanging cap and broken talus resting on top of the roof.
    return [a(x-.1,-section(d)[1]-4),a(x-.38,-1.9),a(x+.16,-.61),
      a(x-.19,y-1.73),a(x-.51+fracture,y-.79),a(x+.32,y-.32),a(x+.39,y+.19*fracture),
      a(x-.24,y+.14),a(x-.76-fracture,y+.71),a(x-.13,5.46+.16*wave),
      a(x+.24,5.81),a(6.46+wing*3,6.39),a(5.32+.46*wave+wing*3,6.91),
      a(4.16+1.2*wave+wing*4,z),a(5.06+wave+wing*4,z+1.66),
      a(8.32+wing*4,12.6+1.6*wave),a(13+wing*4,14.1+wave),a(20,-19)];
  };
  const beds=[0x583738,0x854940,0x623136,0x984d3c,0xc3724f,0x673c3b,
    0x4d2d32,0x894633,0xb96246,0x693838,0x573035,0x733b37,0x975343,
    0xb96a49,0x784042,0x874b40,0x60373b];
  // Return the exposed ends into the older terrace.
  const close=(a,d)=>{
    const center=line.point(d,v*14-(v<0?spread(line,d):0),.4);
    for(let i=1;i<a.length;i++)
      b.quad(0x70403a,a[i-1],a[i],center,center);
    b.quad(0x583738,a.at(-1),a[0],center,center);
  };
  let A=row(s);
  if(s===start)close(A,s);
  for(let d=s+2;d<=s+8;d+=2){
    const B=row(d);
    for(let j=0;j<beds.length;j++)
      b.quad(beds[j],A[j],B[j],B[j+1],A[j+1],false,
        {kind:ROCK,shade:.76+.33*hash(d,v,j)});
    A=B;
  }
  if(s+8===end)close(A,end);
  // Isolated projecting blocks split off at the dipping seams.
  if(v<0){
    const d=s+3.6+1.5*sin(s),base=7.38+1.15*sin(.25*s),extra=spread(line,d);
    const h=2.66+1.24*cos(.15*s);
    joint(b,line,d,v,max(7.56,base)+extra,h,1.49,1.32,3.46,s,-.16);
    if(s%16)joint(b,line,d+2,v,7.63+spread(line,d+2),h+1.84,1.86,1.03,2.65,s+1,.13);
  }
}

// A stepped service floor on rock, surveyed independently of the grade.
// Flat landings keep the bearings level. Stairs meet the same edge lines
// as the planks. Three longitudinal sills are seated on transverse caps.
const pumpWalk=[[2240,2248],[2252,2248],[2260,2264],[2268,2264],
  [2280,2288],[2296,2288]];
const returnWalk=[[2416,2419],[2423,2419],[2434,2438],[2442,2438],[2456,2454]];
function serviceWalk(line,b,s,levels){
  const edge=levels===pumpWalk?3.21:3.74;
  const floorAt=d=>{
    const i=levels.findIndex(([at])=>at>=d);
    const [a,t]=levels[max(0,i-1)],[c,u]=levels[i];
    return lerp(line.point(t).y,line.point(u).y,c===a?0:(d-a)/(c-a))+.18;
  };
  const p=(d,x,h=0)=>({...line.point(d,x),y:floorAt(d)+h});
  const cross=[s,...levels.map(([d])=>d).filter(d=>s<d&&d<s+8),s+8];
  for(let j=1;j<cross.length;j++){
    const a=cross[j-1],c=cross[j],rise=floorAt(c)-floorAt(a);
    const n=Math.ceil(max((c-a)/.55,abs(rise)/.19));
    // Run the air main down the back of the stairs. At each mitre
    // the two pipe ends overlap inside a gunmetal compression collar.
    if(levels===pumpWalk&&a>=2252&&c<=2280){
      const A=p(a,6.62,1.48),C=p(c,6.62,1.48);
      const X=C.x-A.x,Y=C.y-A.y,Z=C.z-A.z,D=hypot(X,Z),L=hypot(D,Y);
      const pipe=(u,v,t)=>add(A,t*X/L-u*Z/D-v*X*Y/(L*D),
        t*Y/L+v*D/L,t*Z/L+u*X/D-v*Z*Y/(L*D));
      turned(b,pipe,[[-.13,.24],[-.13,.33,iron],[.14,.33,0xb47b40],
        [.14,.24,iron],[L+.05,.24,0x50616c]],10);
      b.beam(iron,p(a,6.62,-.1),p(a,6.62,1.33),.23);
    }
    for(let i=0;i<n;i++){
      const d=lerp(a,c,(i+.5)/n);
      const half=(c-a)/n/2,A=line.point(d-half,5.4),C=line.point(d+half,5.4);
      b.beam(i%4?wood:oak,p(d,edge,-.111),p(d,7.72,-.111),
        hypot(A.x-C.x,A.z-C.z)-.008,.222,false,square);
    }
    for(const x of [edge+.23,5.35,7.32])
      b.beam(dark,p(a,x,-.4),p(c,x,-.4),.38,.44,false,square);
    for(const h of [.44,1.04])
      b.beam(h<1?oak:wood,p(a,edge+.16,h),p(c,edge+.16,h),.14,.14,false,square);
    const m=Math.ceil((c-a)/2.8);
    for(let i=0;i<m;i++){
      const d=lerp(a,c,i/m);
      b.beam(oak,p(d,edge+.16,-.42),p(d,edge+.16,1.17),.18);
    }
  }
  // A battered sandstone sill. Its back penetrates the continuous wall.
  const courses=[[edge+.4,-.8],[edge+.29,-1.15],[edge+.78,-1.38],
    [edge+.94,-2.46],[edge+.48,-2.94],[edge+.32,-11]];
  const face=[0,0xad6a4d,0x60343a,0x8c5244,0x733c37,0x663841];
  for(let j=1;j<cross.length;j++){
    const a=cross[j-1],c=cross[j];
    b.quad(0x694144,p(a,edge+.4,-.8),p(c,edge+.4,-.8),p(c,11,-.8),p(a,11,-.8));
    for(let i=1;i<courses.length;i++){
      const [x,y]=courses[i-1],[X,Y]=courses[i];
      b.quad(face[i],p(a,x,y),p(c,x,y),p(c,X,Y),p(a,X,Y));
    }
  }
  const end=s+8===levels.at(-1)[0];
  for(const d of [s,s+8]){
    if(d!==levels[0][0]&&d!==levels.at(-1)[0])continue;
    for(let i=1;i<courses.length;i++){
      const [x,y]=courses[i-1],[X,Y]=courses[i];
      b.quad(0x825044,p(d,x,y),p(d,X,Y),p(d,10,Y),p(d,10,y));
    }
    b.beam(wood,p(d,edge+.16,1.04),p(d,7.4,1.04),.15);
    for(const x of [5.35,7.32])b.beam(oak,p(d,x,-.42),p(d,x,1.17),.18);
  }
  for(const d of end?[s,s+4,s+8]:[s,s+4]){
    b.beam(oak,p(d,edge-.06,-.78),p(d,8.5,-.78),.51,.49);
    b.beam(wood,p(d,edge+.14,-.87),p(d,edge+1.42,-2.5),.31);
    b.beam(iron,p(d,edge-.08,-.78),p(d,edge+.21,-.78),.56,.54);
  }
  if(end)
    b.beam(oak,p(s+8,edge+.16,-.42),p(s+8,edge+.16,1.17),.18);
}

// Cast air vessel with dished ends, rolled bands and a flanged feed.
function receiver(b,p,x,z,k){
  const q=(u,v,d)=>p(x+u,d,z-v);
  const teal=0x50777b,bronze=0xb67843;
  turned(b,q,[[0,.56],[.21,.56,iron],[.33,.79,iron],[.52,.9,teal],
    [.64,.93,bronze],[.73,.9,iron],[2.76,.9,teal],[2.85,.94,bronze],
    [2.94,.9,iron],[3.18,.8,teal],[3.39,.57,teal],[3.47,.27,teal],
    [3.56,.27,bronze],[3.56,.15,iron]].map(([d,r,c])=>[k*d,k*r,c]),16);
  turned(b,(u,v,d)=>p(x+d,3.56*k+u,z+v),
    [[-.19,.17],[.73,.17,iron],[.73,.26,bronze],[.91,.26,iron],[.91,.17,iron],[5,.17,iron]],10);
  const {bar}=shop(b,p);
  bar(iron,x,3.43*k,z,x,3.69*k,z,.32);
  for(const v of [-1,1])bar(iron,x-.48*k,.36*k,z+v*.42*k,x-.72*k,-.09,z+v*.58*k,.18);
}

function compressor(R,line,b,s){
  const p=yardFrame(R,line,{s,v:1,x:0,y:.18+line.point(s===2284?2288:s).y-line.point(s).y});
  const {bar,post,light}=shop(b,p);
  // Working light under a timber hood on the inspection side.
  const h=s===2438?5.37:4.95;
  post(4.15,0,h-1.26,h+.31,.055,iron);
  light(4.15,h-1.54,0,1.26,true);
  if(b.dry)return;
  for(const z of [-3.2,3.2]){
    bar(oak,7.23,-.12,z,6.98,h,z,.38,.42,{kind:WOOD});
    bar(wood,3.97,h,z,9.54,h,z,.35,.4,{kind:WOOD});
    bar(oak,7,h-1.94,z,5.14,h,z,.25);
    post(7.02,z,h-.47,h+.17,.48,iron);
  }
  bar(dark,4.15,h+.25,-3.56,4.15,h+.25,3.56,.28);
  bar(iron,3.82,h+.46,0,9.1,h+.91,0,7.14,.16);
  for(let i=-3;i<=3;i++)bar(iron,3.82,h+.56,i*1.1,9.1,h+1.01,i*1.1,.085);
  if(s===2438){
    receiver(b,p,5.66,-1.5,1.11);
    receiver(b,p,5.9,1.28,.86);
    bar(iron,5.66,.55,-1.5,5.9,.55,1.28,.32);
    return;
  }
  if(s===2248){
    // Intake manifold with a cast bell, twin saddle shoes and return
    // pipes sunk into the rock. Leave the inside walk clear.
    const casing=0x53777a,rim=0xb97948;
    turned(b,(u,v,d)=>p(5.81+u,1.44+v,d),[[-2.61,.26],[-2.61,.59,iron],
      [-2.34,1.02,casing],[-2.23,1.08,rim],[-2.07,1.08,iron],[-2.07,.97,iron],
      [2.12,.97,casing],[2.12,1.08,rim],[2.31,1.08,iron],[2.61,.59,casing],
      [2.61,.26,iron]],20);
    for(const d of [-1.62,1.62]){
      bar(iron,4.89,.33,d,6.73,.33,d,.52,.7);
      turned(b,(u,v,x)=>p(x,1.44+u,d+v),[[6.56,.42],[7.32,.42,iron],
        [7.32,.5,rim],[7.56,.5,iron],[7.56,.42,iron],[14,.42,casing]],12);
    }
    for(let i=0;i<10;i++){
      const u=5.81+.87*cos(i*PI/5),v=1.44+.87*sin(i*PI/5);
      stud(b,p(u,v,-2.39),p(u,v,-2.55),.077);
    }
    // Connect the discharge flange to the stair line.
    turned(b,(u,v,d)=>p(6.61+u,1.48+v,d),[[1.6,.24],[4.21,.24,iron]],12);
    for(let i=-1;i<=1;i++)
      bar(iron,5.53,1.44+i*.14,-2.62,6.09,1.44+i*.14,-2.62,.058);
    return;
  }
  turned(b,(u,v,d)=>p(6.62+u,1.48+v,d),[[-4.1,.24],[-3.8,.24,iron],
    [-3.8,.32,iron],[-3.52,.32,0xb47b40],[-3.52,.24,iron],[-2.95,.24,iron]],10);
  turned(b,(u,v,d)=>p(6.62+u,d,-3.04-v),[[-.07,.24],[1.66,.24,iron]],10);
  receiver(b,p,6.32,2.23,.88);
  // Transverse flywheel facing the oncoming train. The shaft runs
  // from the crank past both bearing blocks to the compressor.
  const x=5.54,y=2.02,z=-1.64,r=1.57;
  bullWheel(b,p,x,y,z,r);
  for(const d of [z-.68,z+.68]){
    bar(iron,4.24,.17,d,6.84,.17,d,.41,.36);
    for(const v of [-1,1])bar(0x50777b,x+v*1.11,.25,d,x,y,d,.32,.28,{kind:IRON});
    post(x,d,y-.25,y+.22,.44,iron);
  }
  turned(b,(u,v,d)=>p(x+u,y+v,d),[[-1.25,.145],[.5,.145,steel]],12);
  for(const v of [-1,1])
    bar(iron,x+v*.56,.22,-.56,x+v*.56,.22,1.86,.27,.43);
  turned(b,(u,v,d)=>p(x+u,.94+v,d),[[-.52,.14],[-.52,.75,0xa86839],
    [-.32,.75,iron],[-.32,.69,iron],[1.05,.69,0x50777b],[1.05,.75,iron],
    [1.22,.75,iron],[1.22,.14,0xa86839]],16);
  bar(iron,x,y,.36,x,1.28,.36,.34);
  bar(iron,x,.94,1.17,6.31,.94,2.22,.29);
  bar(steel,x,y,-2.57,x-.62,y+.62,-2.57,.19);
  bar(iron,x-.62,y+.62,-2.57,x-.62,y+.62,-1.72,.18);
}

// The shed and outer rock use the rail survey, not a second spline.
const spread=(line,s)=>max(0,-line.siding(s)[0]-3.45);

// Hard beds left between the two cuts. Stagger the reddish brows above
// undercut seams. The visible ends taper into the floor at both portals.
function divide(line,b,start,end){
  function sectionAt(d){
    const h=5.42+.57*sin(d*.57)+.44*cos(d*.3);
    const edge=smooth(0,5,min(d-start,end-d));
    const bottom=-section(d)[1]-4;
    const inbye=3.57+.28*sin(.47*d)+.14*cos(d);
    const width=min(2.46,-line.siding(d)[0]-inbye-2.42);
    const a=(x,y)=>line.point(d,-inbye-width*x,lerp(bottom,y,edge));
    return [a(.09,bottom),a(.03,-.5),a(-.06,1.2),a(.09,1.51),a(.12,2.18),
      a(-.09,2.31),a(-.12,h-.93),a(.08,h-.61),a(.19,h),a(.81,h-.16),
      a(1,h-.77),a(.93,1.26),a(1,-.48),a(.91,bottom)];
  }
  const beds=[0x643738,0xae6549,0x825044,0x552f31,0x49262d,0x9e4c39,0xcf8156,
    0x86403b,0xc57a53,0x8a4237,0x713b34,0x9f5541,0x542931];
  // Blocks sheared off the cap, still keyed into the pillar.
  for(let d=start+8;d<end-7;d+=6){
    joint(b,line,d,-1,3.82,3.19+.38*sin(d),.84,.88,2.79,d,.11*sin(d));
    joint(b,line,d+1,-1,3.89,.7,.86,.74,2.48,d+75,-.13);
  }
  let A=sectionAt(start);
  for(let d=start+2;d<=end;d+=2){
    const B=sectionAt(d);
    for(let j=0;j<beds.length;j++)
      b.quad(beds[j],A[j],B[j],B[j+1],A[j+1],false,{kind:ROCK,shade:.77+.31*hash(j,d,2)});
    A=B;
  }
}

// The convoy runs beneath a timber avalanche gallery. Buttress its
// outer posts in short lengths, leaving intervals of open canyon.
function snowShed(line,b,s){
  const p=(x,y,z=0)=>line.point(s+z,x-(x<0?spread(line,s+z):0),y);
  for(const v of [-1,1]){
    const x=v*5.96;
    b.beam(oak,p(x,6.32),p(x,6.32,8),.42,.67,false,{flat:true});
    if(v<0||s>=2296&&s<2416||s>=2456)b.beam(dark,p(x,.46),p(x,.46,8),.31,.29,false,{flat:true});
    if(s%16===0){
      b.beam(wood,p(x,3.8),p(x,6.12,3.3),.26);
      b.beam(wood,p(x,3.8,16),p(x,6.12,12.7),.26);
    }
  }
  if(s>=2328&&s<2360||s>=2456&&s<2496)return;
  if(s<2456){
    if(s<2328){
      galleryCut(line,b,s,1,2240,2328);
      galleryCut(line,b,s,-1,2240,2328);
      if(s<2296)serviceWalk(line,b,s,pumpWalk);
    }else if(s<2416)galleryCut(line,b,s,-1,2360,2416);
    else{
      galleryCut(line,b,s,1,2416,2456);
      serviceWalk(line,b,s,returnWalk);
    }
  }else{
    spire(b,p,9.1,-max(10,section(s)[1]+4),6.84+sin(s),3.96,s+7);
    for(let j=0;j<4;j++)
      slab(b,p,9.1+.59*sin(j*3+s),1.99*j,0,2.46,1.71,5.4,13*j+s);
  }
  for(let i=0;i<3;i++){
    b.beam(i===0?wood:oak,p(-6.25,6.71,.68+i*2.67),p(6.25,6.71,.68+i*2.67),1.27,.26);
  }
}
function scenery(R,line,b,s){
  const mark=oldMark(s);
  const {beam,lamp}=b,v=(mark/24)%2?-1:1;
  const p=(x,y,z=0)=>line.point(s-z,x,y);
  if(R.aperture(s)>.56&&mark<2352&&(s<2208||s>=2544||s%48===0)){
    // Reserve freestanding stacks for the exposed walls of shafts.
    if([192,264,552,648,2352,2832,2952].includes(s)||s>=3024){
      spire(b,p,24*v,-38,7+9*sin(.06*mark),4+2*cos(mark),mark);
      if(s>=3024)spire(b,p,17*v,-38,-7,4,mark+1);
    }
    // Drip spires from the vault, far above every jump and chase eye.
    const roof=profile(R,line,s).pts[7][1];
    for(const side of [-1,1]){
      if(hash(mark,side+3,7)>.55)continue;
      spire(b,p,side*(5+9*hash(mark,side+3,8)),roof*.84,roof*1.12,1.6+2*hash(mark,side+3,9),mark*3+side,true);
    }
  }
  if(gallery(s))return;
  if(s===1872&&!b.dry){
    // Across the gorge beyond the mill, inside the bend.
    for(let i=0;i<3;i++)spire(b,p,14+4*i,-42,9+6*i,4.42,s+i*5);
  }
  // At the fork, the upper line skirts a row of hanging stone hoppers.
  // The lower line actually threads the open legs beneath them.
  if(mark>=1224&&mark<=1272){
    const q=yardFrame(R,line,{s,v:1,x:0,y:0});
    for(const x of [-4,4]){
      beam(iron,p(x,-28),p(x,12),.64);
      beam(wood,p(x,2),p(x*.52,5.7),.48);
      // Hang the glass clear of the iron upright, facing the train.
      beam(iron,q(x,4.18,0),q(x,4.18,-.82),.11);
      beam(iron,q(x,4.18,-.82),q(x,3.98,-.82),.068);
      lamp(q(x,3.4,-.82),1.16);
      for(const z of [-4,4])beam(oak,p(x,12,z),p(.32*x,6,z*.35),.58);
    }
    // Closed loading gates above the low road. A pair of raking
    // cheeks carries each ribbed hopper from the top bearers down
    // to its narrow iron throat. Leave the high road side open.
    for(const v of [-1,1]){
      const A=(u,t)=>q(v*u,7.48+4.32*t,-v*(1.02+2.68*t));
      const B=(u,t)=>q(v*u,7.48+4.32*t,v*(1.02+2.68*t));
      for(let j=0;j<8;j++){
        const t=j/8,h=t+.125,u=1.19+t*2.37,w=u+.29625;
        const finish={kind:j&&j<7?WOOD:IRON,uv:[0,0,2*u,0,2*w,.76,0,.76]};
        const c=j&&j<7?(j%2?oak:wood):iron;
        b.quad(c,A(u,t),B(u,t),B(w,h),A(w,h),false,finish);
        b.quad(c,A(u,t),A(-u,t),A(-w,h),A(w,h),false,finish);
      }
      for(const d of [-1,1]){
        beam(iron,A(d*1.19,0),A(d*3.56,1),.22);
        beam(wood,A(d*.47,0),A(d*1.32,1),.2);
        beam(oak,q(v*4,7.35,0),q(v*4,11.7,d*3.5),.29,.34,false,square);
      }
      beam(iron,q(v*1.27,7.26,-1.16),q(v*1.27,7.26,1.16),.31,.5,false,square);
    }
    for(const v of [-1,1])beam(iron,q(v*1.27,5.84),q(v*1.27,7.27),.32,.33,false,square);
    beam(iron,q(-1.27,7.46),q(1.27,7.46),2.19,.31,false,square);
    beam(dark,p(-4,12),p(4,12),9,1);
    beam(iron,p(-4,5.7),p(4,5.7),1.9,.68);
  }
  // Mill villages above the plunge. Windows follow the bend and give
  // the far face a common scale with the lookout platforms.
  if([240,696,1080,1272,1560,2160].includes(mark)){
    const side=mark===1080?1:-1;
    for(const z of [-6,0,6]){
      const h=3.8+2.1*cos(z*.64+mark),x=side*22;
      if(mark===1080){
        // Rest the sorting mill on the sandstone shelf, against the falls.
        if(!b.dry)spire(b,(u,Y,d)=>p(u,Y,z+d),x,-44,h-1.57,6.24,mark+z);
        for(const dx of [-2,2]){
          beam(oak,p(x+dx,-13,z),p(x+dx,h,z),.7);
          beam(wood,p(x+dx,h-4,z),p(x-dx,h-.3,z),.44);
        }
      }else {
        // Splayed masonry shoes and paired knee braces below the
        // old mills, replacing the single giant vertical timber.
        const footing=h-2.7;
        beam(0x724a49,p(x,-44,z),p(x,footing,z),4.56,4.48);
        beam(0xa46750,p(x,footing-.3,z),p(x,footing+.37,z),5.37,5.23);
        for(const v of [-1,1]){
          beam(oak,p(x+v*1.85,footing,z),p(x+v*1.85,h,z),.54,.54,false,square);
          beam(wood,p(x+v*1.85,footing+.32,z),p(x,h,z),.35,.35,false,square);
        }
      }
      beam(oak,p(x-3,h,z),p(x+3,h,z),5.8,.54,false,square);
      for(const v of [-1,1]){
        beam(wood,p(x+v*2.4,h,z),p(x+v*2.4,h+3.8,z),.31,.31,false,square);
        beam(wood,p(x+v*3.1,h+3.65,z),p(x,h+5.63,z),5.75,.32,false,square);
        if(v===-1){
          beam(iron,p(x-side*2.51,h+3.72,z+v*1.52),p(x-side*2.51,h+2.94,z+v*1.52),.06);
          shop(b,p).light(x-side*2.51,h+2.46,z+v*1.52,1.28,true);
        }
      }
      beam(iron,p(x,h+.33,z-3),p(x,h+.33,z+3),4.8,.21);
    }
  }
  if([120,312,600,1200,1704,2136,2256].includes(mark)){
    if(!b.dry)falls(line,b,s,v*23,14,-35);
  }
  const span=crossings[s];
  if(span)crossing(R,line,b,...span);
}

// Surveyed seats, in plan metres. The old lower road at 672 has to
// pass BETWEEN ride bents. At 336, 1896 and 2064 the winch, roof and
// fork close the entire crossing, so there is no haul road there.
// [station, rail top, limits, loading end, [bent station, footing]...]
const crossings={
  168:[168,10,-11.18,10.65,1,[[-10.6,-27],[-7,-27],[6,-10],[10,-6]]],
  672:[666,-9,-12.3,6.5,-1,[[-11.7,-8.5],[-5,-8.5],[5.9,-8.5]]],
  2520:[2520,10,-17.2,21,1,[[-16,-39],[-9,-39],[9,-39],[20,-39]]],
  2760:[2760,10,-16,18.5,-1,[[-15,-7],[-8,-39],[8,-39],[17.8,-39]]],
  2952:[2952,14,-8.6,15,1,[[-8,-5.2],[7,-48],[14.4,-48]]]
};

// Local +z along the rails. The inclined backstays land on the end
// sleeper behind the rubbing beam. Keep the iron shoes off its face.
function buffer(b,p,z,v,gauge=.61){
  const {bar}=shop(b,p);
  const toe=z+v*.51;
  bar(wood,-gauge-.39,.59,z,gauge+.39,.59,z,.31,.42,{kind:WOOD});
  bar(oak,-gauge-.41,-.26,toe,gauge+.41,-.26,toe,.31,.28);
  for(const side of [-1,1]){
    const x=side*gauge;
    bar(iron,x,-.28,z,x,.59,z,.21);
    bar(oak,x,-.17,toe,x,.54,z,.22);
    bar(iron,x-.086,.59,z,x+.086,.59,z,.35,.46);
    bar(0xc38551,x,.59,z-.21*v,x,.59,z-.16*v,.26,.24,{kind:WOOD});
  }
}

// Timber ore pocket over the last bay. A flared boarded bin closes
// down to an iron gate above the car, with its legs outside the gauge.
function pocket(b,p,d){
  const {bar,post}=shop(b,p);
  for(const v of [-1,1]){
    const z=d+v*1.45;
    bar(oak,-1.47,-.49,z,1.47,-.49,z,.29,.4);
    for(const side of [-1,1]){
      const x=side*1.25;
      post(x,z,-.54,5.34,.24);
      bar(wood,x,1.28,z,x,3.18,d,.22);
      bar(iron,x,3.28,z,x,5.36,z,.29);
    }
    bar(wood,-1.43,4.04,z,1.43,4.04,z,.35,.36);
    bar(iron,-1.41,5.19,z,1.41,5.19,z,.18,.2);
    bar(iron,v*1.23,5.19,d-1.45,v*1.23,5.19,d+1.45,.2);
    bar(oak,v*1.23,3.22,d-1.45,v*1.23,3.22,d+1.45,.26);
    const at=(x,t)=>p(x*(.51+.63*t),2.67+1.44*t,d+v*(.56+.8*t));
    for(let i=0;i<4;i++){
      const a=i/4,c=a+.25,color=i%2?oak:wood;
      const grain={uv:[0,0,2.4,0,2.4,.42,0,.42]};
      b.quad(color,at(-1,a),at(1,a),at(1,c),at(-1,c),false,grain);
      const edge=(w,t)=>p(v*(.51+.63*t),2.67+1.44*t,d+w*(.56+.8*t));
      b.quad(color,edge(-1,a),edge(1,a),edge(1,c),edge(-1,c),false,grain);
    }
    bar(oak,v*1.16,4.58,d-1.36,v*1.16,4.58,d+1.36,.16,1.09);
    bar(wood,-1.19,4.58,d+v*1.36,1.19,4.58,d+v*1.36,.16,1.09);
    for(const x of [-1,1])b.beam(iron,at(x,0),at(x,1),.12);
  }
  bar(iron,-.62,2.68,d,.62,2.68,d,1.24,.26);
}

function crossing(R,line,b,s,y,a,c,v,seats){
  const frame=yardFrame(R,line,{s,v:1,x:0,y});
  const p=(x,h,d)=>frame(d,h,x),{bar,post,light}=shop(b,p);
  const load=(v<0?a:c)-v*2.83;
  for(const d of [a+.68,c-.68])light(-1.32,1.53,d,1.38,true);
  if(b.dry)return;
  for(const d of [a+.68,c-.68]){
    bar(oak,-1.49,-.49,d,.9,-.49,d,.32,.42);
    post(-1.32,d,-.51,1.14,.18,iron);
  }
  for(const x of [-.65,.65]){
    bar(0xa7806c,x,-.08,a,x,-.08,c,.15,.16,{kind:STEEL});
    bar(dark,x,-.74,a,x,-.74,c,.36,.72);
    bar(iron,x,-1.09,a,x,-1.09,c,.49,.13);
  }
  const n=Math.ceil((c-a-1.6)/1.08);
  for(let i=0;i<n;i++){
    const d=lerp(a+.8,c-.8,(i+.5)/n);
    bar(i%3?oak:wood,-1.08,-.27,d,1.08,-.27,d,.32,.22);
  }
  const mortised={flat:true,housed:true};
  for(const [d,foot] of seats){
    bar(oak,-1.31,-1.3,d,1.31,-1.3,d,.57,.42,{kind:WOOD});
    for(const w of [-1,1]){
      const x=w*.83;
      post(x,d,foot,-1.28,.54);
      post(x,d,-1.97,-1.64,.62,iron);
      for(const sign of [-1,1]){
        const reach=min(4.6,sign>0?c-d-.34:d-a-.34,-foot-2);
        if(reach>1)bar(wood,x,-1.14-.77*reach,d,x,-1.08,d+sign*reach,.32,.32,mortised);
      }
    }
    for(let h=-2;h-5>foot;h-=5){
      bar(wood,-.83,h,d,.83,h-5,d,.22,.22,mortised);
      bar(oak,-.83,h-5,d,.83,h-5,d,.24,.24,mortised);
    }
  }
  // Seat the tipple's existing ladder landing against the last cap.
  if(s===168)bar(oak,0,-.54,-12,0,-1.23,-10.6,.52);
  buffer(b,p,a+.74,-1,.65);
  buffer(b,p,c-.74,1,.65);
  pocket(b,p,load);
}
// Mine survey. A level station uses one rigid horizontal tangent so that
// every wheel, landing and bearing has exactly the same datum. Local +x
// goes into the cliff, +z up the line. Distances are plan metres.
export const yards=[
  {s:143,v:-1,x:10.8,y:-3.4,a:-18,b:21,crane:4,kind:'tipple'},
  {s:211,v:-1,x:10,y:-2.2,a:-10,b:11,kind:'refuge'},
  {s:586,v:1,x:10.4,y:-3.2,a:-18,b:20,crane:-5,kind:'crusher',watch:true},
  {s:2546,v:1,x:12.5,y:-4.8,a:-16,b:17,kind:'shed'},
  {s:2781,v:1,x:12.8,y:-3.6,a:-14,b:20,crane:6,kind:'headframe',watch:true}
];
export function yardFrame(R,line,{s,v,x,y}){
  const q=line.point(s,v*x,y),h=R.gauge(s).heading,c=cos(h),t=sin(h);
  return (u=0,l=0,d=0)=>add(q,v*t*u-c*d,l,-v*c*u-t*d);
}
const square={flat:true};
function shop(b,p){
  const bar=(c,x,y,z,X,Y,Z,w,h=w,finish=square)=>b.beam(c,p(x,y,z),p(X,Y,Z),w,h,false,finish);
  const post=(x,z,a,h,w=.26,c=oak)=>bar(c,x,a,z,x,h,z,w);
  // Deck datum is the tread surface. A pair of continuous bearers seats
  // on every pile cap, including the far end of each gallery.
  function floor(x,X,z,Z,n,y=0){
    const d=(Z-z)/n;
    for(let i=0;i<n;i++)bar(i%4?wood:oak,x,y-.106,z+(i+.5)*d,X,y-.106,z+(i+.5)*d,d-.012,.212);
    for(const u of [x+.24,X-.24])bar(dark,u,y-.384,z,u,y-.384,Z,.34,.38);
  }
  function bent(x,X,z,y=0,depth=-58){
    bar(oak,x,y-.71,z,X,y-.71,z,.42,.38);
    for(const u of [x+.24,X-.24]){
      post(u,z,depth,y-.68,.41);
      bar(wood,u,y-3.7,z,(x+X)/2,y-.72,z,.26);
      post(u,z,y-1.22,y-.92,.46,iron);
    }
    if(depth<y-10)bar(wood,x+.24,y-10,z,X-.24,y-3,z,.28);
  }
  function fence(x,z,Z,n,y=0){
    for(let i=0;i<=n;i++)post(x,lerp(z,Z,i/n),y-.35,y+1.14,.17);
    for(const h of [.48,1])bar(wood,x,y+h,z,x,y+h,Z,.13);
  }
  // Workings lantern. A spun oil font on a square iron saddle, barrel
  // glass in a four-bar guard and a domed hood strapped to its hanger
  // socket. Sites either stand it on the saddle (-.35) or hang it from
  // the socket (.38), so both seats are fixed. The pool is baked in the
  // same sector. No point lights or transparency.
  function light(x,y,z,k=1,collar=false){
    const q=p(x,y,z);
    b.lamps.push({...q,k});
    if(b.dry)return;
    // Flats face the axes, which keeps the hood inside the old eaves.
    const at=(i,r,h)=>{
      const a=(i+.5)*PI/4;
      return p(x+r*k*cos(a),y+h*k,z+r*k*sin(a));
    };
    const japan=0x49322c,brass=0xb47b40,metal={kind:IRON},fitted={flat:true,housed:true};
    // Radius and height of each lip, then the finish of the band below it.
    const shape=[[.2,-.315],[.213,-.262,japan],[.15,-.222,brass],
      [.172,-.125,0xffb52d,true],[.172,.075,0xffefae,true],[.146,.162,0xffb52d,true],
      [.234,.178,collar?brass:japan],[.198,.232,japan],[.06,.284,japan]];
    for(let i=0;i<8;i++){
      for(let j=1;j<shape.length;j++){
        const [r,h]=shape[j-1],[R,H,c,glass=false]=shape[j];
        b.quad(c,at(i,r,h),at(i+1,r,h),at(i+1,R,H),at(i,R,H),glass,metal);
      }
      // Guard bars run from inside the font shoulder to inside the hood.
      b.quad(iron,at(i,.2,-.037),at(i+1,.2,-.037),at(i+1,.2,-.013),at(i,.2,-.013),false,metal);
      if(i%2===0)b.beam(iron,at(i,.2,-.275),at(i,.2,.19),.026*k,.026*k,false,fitted);
    }
    post(x,z,y-.35*k,y-.31*k,.39*k,iron);
    post(x,z,y+.27*k,y+.38*k,.11*k,iron);
    for(const v of [-1,1])bar(iron,x+v*.19*k,y+.225*k,z,x+v*.04*k,y+.355*k,z,.03*k,.03*k,fitted);
  }
  function crate(x,z,y=0,r=1){
    bar(oak,x,y+.5*r,z-r/2,x,y+.5*r,z+r/2,r,r);
    for(const d of [-.39,.39])bar(iron,x,y+.5*r,z+d*r-.048,x,y+.5*r,z+d*r+.048,r+.032,r+.032);
    bar(wood,x-r*.51,y+.07*r,z-.4*r,x-r*.51,y+.92*r,z+.4*r,.064,.127);
  }
  function barrel(x,z,k=1){
    const at=(i,h,r)=>p(x+k*r*cos(i*PI/5),k*h,z+k*r*sin(i*PI/5));
    const rings=[[0,.36],[.15,.385],[.23,.4],[.57,.432],[.9,.4],[.98,.385],[1.12,.35]];
    for(let i=0;i<10;i++){
      for(let j=1;j<rings.length;j++){
        const [y,r]=rings[j-1],[Y,R]=rings[j];
        const hoop=j===2||j===5;
        b.quad(hoop?iron:i%3?wood:oak,at(i,y,r),at(i+1,y,r),at(i+1,Y,R),at(i,Y,R),false,
          {uv:[y,0,y,.24,Y,.24,Y,0]});
      }
      const c=p(x,1.12*k,z);
      b.quad(oak,at(i,1.12,.35),at(i+1,1.12,.35),c,c,false,{kind:GRAIN});
    }
  }
  function lever(x,z,y=0){
    bar(dark,x,y+.33,z-.46,x,y+.33,z+.46,.62,.66);
    bar(iron,x,y+.67,z-.49,x,y+.67,z+.49,.69,.134);
    for(const v of [-1,1]){
      const X=x+.15*v;
      bar(steel,X,y+.7,z,X,y+1.39,z+v*.32,.065);
      bar(0xb04725,X,y+1.32,z+v*.32,X,y+1.51,z+v*.32,.165,.165,{kind:IRON});
    }
  }
  // Tall clerestory, corrugated lean-to and a large sliding door with
  // a pair of diagonal braces. Its open side looks down the platform.
  function shed(x,z,Z,h,r=3.4){
    bar(dark,x+r/2,h*.48,z,x+r/2,h*.48,Z,r,h*.96);
    for(const d of [z,(z+Z)/2,Z])post(x,d,0,h,.29,wood);
    bar(oak,x,h,z-.41,x,h,Z+.41,.36,.34);
    bar(iron,x-.88,h-.08,(z+Z)/2,x+r+.4,h+1.21,(z+Z)/2,Z-z+1,.21);
    for(let d=z-.3;d<Z+.44;d+=1.1)bar(steel,x-.88,h+.03,d,x+r+.4,h+1.32,d,.065);
    for(const d of [z+.4,(z+Z)/2+.4]){
      const e=d+(Z-z)/2-.8;
      bar(oak,x-.05,1.31,d,x-.05,1.31,e,.11,2.62);
      bar(wood,x-.16,.16,d,x-.16,2.47,e,.1,.23);
      b.beam(0xffae50,p(x-.08,h-.64,d),p(x-.08,h-.64,e),.13,.49,true);
      post(x-.18,(d+e)/2,h-.95,h-.33,.09,iron);
    }
  }
  return {bar,post,floor,bent,fence,light,crate,barrel,lever,shed};
}
// A walkway can span a change of grade or heading. Two stringers,
// cross-laid treads, handrails and braced piers down into the rock.
function gangway(b,A,B,width,piers=1){
  const dx=B.x-A.x,dy=B.y-A.y,dz=B.z-A.z,d=hypot(dx,dz),n=Math.ceil(max(d/.66,abs(dy)/.204));
  const p=(t,x,y)=>add(A,dx*t+dz/d*x,dy*t+y,dz*t-dx/d*x);
  for(let i=0;i<n;i++){
    const t=(i+.5)/n;
    b.beam(i%3?wood:oak,p(t,-width/2,-.095),p(t,width/2,-.095),d/n,.19,false,square);
  }
  for(const f of [-1,1]){
    const u=f*(width/2-.12);
    for(const h of [-.33,.96])b.beam(h<0?dark:wood,p(0,u,h),p(1,u,h),h<0?.28:.13,h<0?.33:.13,false,square);
    const count=Math.ceil(d/2.9);
    for(let i=0;i<=count;i++)b.beam(oak,p(i/count,u,-.33),p(i/count,u,1.13),.16);
    for(let i=1;i<=piers;i++){
      const t=i/(piers+1);
      b.beam(oak,p(t,u,-62),p(t,u,-.31),.36,.36,false,square);
      for(const s of [-1,1])b.beam(wood,p(t,u,-3.1),p(t+s*.84/(piers+1),u,-.33),.23);
    }
  }
}
function launchGallery(R,line,b,e){
  const s=e.at-R.ledge,v=e.side,lane=R.boardingLane(e);
  const [u,h]=R.offset(R.turnout(s),s);
  const p=yardFrame(R,line,{s,v,x:v*u*lane,y:h*lane+.525});
  // The live boarder's tread contact is p(3.39,0,0). Leave the ride
  // edge completely open for the spring and the chase camera.
  const high=lane===1,lake=s===1145,mill=s===693;
  const rear=high?6.95:lake?5.25:mill?6.48:6.1;
  const a=s===341?-1.28:lake?-2.7:-2.36,c=high?5.8:mill?4.5:lake?2.7:6.6;
  b.lamp(p(4.17,.385,-1),1.17);
  const {bar,post,floor,bent,fence,light,crate,barrel,lever}=shop(b,p);
  const z=lake?0:mill?2.85:high?3.7:4.66;
  // The landing projects out of a deeper loading bent. Keep the
  // inner edge and spring path clear. A hanging work light picks
  // out the crane rail at the open end of the access gangway.
  const endPost=z-1.28;
  light(rear-1.28,2.38,endPost,1.31,true);
  if(b.dry)return;
  for(const d of [a+.29,c-.32]){
    bar(oak,2.54,-.69,d,rear-.25,-4.17,d,.32);
    bar(wood,2.6,-4.17,d,rear-.25,-.69,d,.31);
    bar(dark,2.42,-4.17,d,rear,-4.17,d,.32);
    post(2.63,d,-4.43,-3.97,.5,iron);
  }
  // Park the mill and dispatch slings out of the walking line.
  if(mill||s===2131){
    const x=rear-.45,D=endPost-.56;
    bar(oak,x,3.21,D-.63,x,3.21,endPost,.32);
    bar(wood,rear-.17,1.73,endPost,x,3.14,D-.54,.23);
    turned(b,(u,h,t)=>p(x+u,3.21+h,D+t),
      [[-.42,.12],[-.42,.56,0xbe8041],[-.3,.56,iron],[-.3,.38,iron],
       [.18,.38,0x835338],[.18,.56,iron],[.31,.56,iron],[.31,.12,iron]],10);
    bar(iron,x,3.21,D-.58,x,3.21,endPost,.21);
    post(x-.38,D,1.55,3.21,.064,iron);
    for(const v of [-1,1])bar(iron,x-.38,1.55,D,x-.38+v*.42,.93,D,.048);
    oreBox(b,(u,h,t)=>p(x-.38+u,.01+h,D+t),1.08,.92,.92);
  }
  for(const d of [endPost,z+1.28]){
    post(rear-.17,d,-.54,3.48,.35);
    bar(wood,rear-.17,1.78,d,rear-1.36,3.16,d,.26);
    bar(oak,rear-1.58,3.21,d,rear+.89,3.21,d,.36);
    post(rear-.17,d,2.97,3.44,.43,iron);
  }
  bar(iron,rear-1.28,3.14,endPost,rear-1.28,3.14,z+1.28,.23,.32);
  bar(iron,rear-1.28,3.13,endPost,rear-1.28,2.86,endPost,.096);
  floor(2.39,rear,a,c,Math.ceil((c-a)/.37));
  for(const d of [a+.29,c-.32])bent(2.39,rear,d);
  for(const x of [2.68,rear-.33]){
    bar(wood,x,-6,a+.29,x,-.84,c-.32,.23);
    bar(oak,x,-6,c-.32,x,-.84,a+.29,.23);
  }
  fence(rear-.17,a,z-1.28,2);
  if(!high)fence(rear-.17,z+1.28,c,1);
  if(!lake)fence(2.64,2.1,c-.16,2);
  post(4.17,-1,0,.07,.43,iron);
  if(high){
    // High fork. The inspection gallery clips to BOTH existing ore
    // hopper uprights, following their curve instead of crossing lane 0.
    const at=d=>({...line.point(d,-5.52),y:p().y});
    gangway(b,p(5.98,0,c-.8),at(2004),1.88,0);
    gangway(b,at(2004),at(2016),1.88,1);
    for(const d of [1992,2016]){
      const a=at(d),q=line.point(d,-4);
      b.beam(iron,add(a,0,-.4,0),{...q,y:a.y-.4},.67,.39,false,square);
      b.beam(wood,add(a,0,-.5,0),{...q,y:a.y-2.4},.29);
    }
    lever(5.96,-1.48);
  }else if(mill){
    // Step directly onto the existing middle mill sill.
    const far=line.point(696,-19.44,3.8+2.1*cos(696)+.27);
    gangway(b,p(rear-.12,0,z),far,2.36,2);
    barrel(5.48,-.35);
    crate(5.41,-1.45);crate(5.52,-1.45,1,.69);
  }else if(lake){
    // Across the flooded excavation, into the left wall below the crown.
    gangway(b,p(rear-.1,0,z),p(34,-2.4,z),2.36,2);
    lever(4.65,1.86);
    // Gauge rack and overhead cable along the water-side trestle.
    for(const x of [6.1,14.8,24.35]){
      const y=-2.4*(x-5.15)/28.85;
      post(x,-1.04,y-.41,y+3.56,.23);
      bar(iron,x,y+3.3,-1.36,x,y+3.3,-.74,.19);
    }
    for(const d of [-1.28,-.81])bar(dark,6.1,3.21,d,34,.90,d,.065);
  }else{
    const first=s===341,X=first?11:13,Y=first?1.22:-1.46;
    gangway(b,p(rear-.1,0,z),p(X+.12,Y,z),2.33,1);
    floor(X,X+6,-3,8,15,Y);
    // At the winze only the projecting ladder end needs a deep bent.
    for(const d of first?[-2.68]:[-2.68,2.52,7.68])bent(X,X+6,d,Y);
    fence(X+.15,-3,3.25,3,Y);
    const q=(x=0,y=0,d=0)=>p(x,Y+y,d),tools=shop(b,q);
    if(first){
      tools.shed(X+2.52,-2.74,2.66,4.36,3.1);
      tools.lever(X+1,1.73);
      tools.barrel(X+1.7,-1.66);tools.barrel(X+1.17,-.88,.89);
      // Ladder bay down to the transverse tram at 336.
      const low=line.point(336,12,-10);
      const rise=q().y-low.y;
      for(const x of [11.68,12.34])tools.post(x,-3.14,-rise,1,.15);
      for(let y=.8;y<rise;y+=.46)tools.bar(wood,11.66,-y,-3.14,12.36,-y,-3.14,.095);
      // A sill over the outer edge of the tram.
      tools.floor(11.4,12.7,-4.45,-2.58,4,-rise);
      tools.bar(oak,12,-rise-.4,-5,12,-rise-.4,-2.62,.31);
      tools.bar(wood,12,-rise-2,-5,12,-rise-.4,-2.62,.21);
    }else{
      tools.barrel(X+4.93,1.48);tools.barrel(X+4.9,2.57,1.16);
      tools.fence(X+5.82,-3,3.78,3);
      for(let j=0;j<3;j++)tools.crate(X+1.6+j*1.22,-1.68,0,1.19);
      tools.crate(X+2.32,-1.68,1.19,.98);
      tools.bar(wood,X+3,.81,1,X+3,.81,3.42,1.14,.16);
      for(const d of [1.19,3.23])tools.post(X+3,d,0,.86,.63);
      for(const d of [1.6,2.24]){
        tools.bar(oak,X+2.5,.94,d,X+3.4,.94,d+.34,.088);
        tools.bar(steel,X+3.4,.94,d+.12,X+3.4,.94,d+.55,.19);
      }
    }
    gangway(b,q(X+5.92,0,5),q(45,first?3:-3,5),2.12,2);
    crate(5.2,1.62,0,.91);
  }
}
// The bins on the receiving quay, the travelling truck and the skip
// all have the same flared iron strakes and split gold-bearing rock.
export function oreBox(b,p,w,d,h){
  const pt=(x,z,t)=>p(x*w*(.38+t*.12),h*t,z*d*(.38+t*.12));
  for(const x of [-1,1])for(const z of [-1,1]){
    const a=t=>pt(x,z,t),c=t=>x===z?pt(-x,z,t):pt(x,-z,t);
    b.beam(iron,a(0),a(1),.085);
    for(let j=0;j<5;j++){
      const u=j/5,v=u+.2;
      b.quad(!j||j===4?iron:j%2?wood:oak,a(u),c(u),c(v),a(v),false,{uv:[0,0,d,0,d,h/5,0,h/5]});
    }
  }
  b.quad(oak,pt(-1,-1,0),pt(-1,1,0),pt(1,1,0),pt(1,-1,0));
  b.quad(0xd37d27,pt(-1,-1,.96),pt(-1,1,.96),pt(1,1,.96),pt(1,-1,.96),false,{kind:IRON});
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const x=i*.295*w,z=j*d*.295,r=.17+.06*hash(i,j,41);
    const a=p(x+.035,h*(1.44-.12*(i*i+j*j)),z+.042);
    const at=k=>p(x+w*r*cos(k*PI*.4),h*.946,z+d*r*sin(k*PI*.4));
    for(let k=0;k<5;k++)b.quad(k%2?0xffb93a:0xffeb87,at(k),at(k+1),a,a,false,{kind:STEEL});
  }
}
function yard(R,line,b,site){
  const {kind,a,b:end,crane:z}=site,p=yardFrame(R,line,site);
  const {bar,post,floor,bent,fence,light,crate,barrel,lever,shed}=shop(b,p);
  if(kind==='refuge'){
    // The guests are silhouetted against an ochre freight door, away
    // from the gold cart and all boarding ledges. Keep the apron open.
    for(const d of [-7.6,4.9,9.74])light(4.9,2.79,d,1.48);
    if(b.dry)return;
    floor(0,8.8,a,end,40);
    for(const d of [-9.65,-3.5,3.5,10.65])bent(0,8.8,d);
    shed(5.5,-8.35,5.9,4.95,3.23);
    // Rust canvas with a scalloped brass hem. Set the two outside
    // brackets beyond the stalkers, so nothing crosses their silhouettes.
    for(const d of [-8.21,6.95]){
      post(4.56,d,-.3,4.65,.31);
      post(4.56,d,3.44,3.87,.38,iron);
      bar(wood,4.56,2.64,d,2.44,4.05,d,.22);
      bar(oak,2.16,4.03,d,5.7,4.86,d,.27);
    }
    bar(oak,2.41,4.05,-8.49,2.41,4.05,7.24,.29);
    const flap=(i,u)=>p(1.91+3.83*u,4.28+.78*u-.31*sin(PI*u)-.16*sin(PI*i/5)**2,-8.52+i*.32);
    for(let j=0;j<49;j++){
      const c=j%10<5?0xab402b:0x803138;
      for(let k=0;k<3;k++)b.quad(c,flap(j,k/3),flap(j+1,k/3),flap(j+1,(k+1)/3),flap(j,(k+1)/3),
        false,{kind:WOOD,uv:[0,0,0,.32,1.28,.32,1.28,0]});
      const a=flap(j,0),q=flap(j+1,0);
      b.quad(c,a,q,add(q,0,-.33,0),add(a,0,-.33,0),false,{kind:WOOD});
      b.quad(0xf3ba64,add(a,0,-.33,0),add(q,0,-.33,0),add(q,0,-.38,0),add(a,0,-.38,0),false,{kind:IRON});
    }
    barrel(6.33,6.68,1.1);barrel(7.14,7.19);barrel(6.19,7.67,.84);
    for(const d of [-7.6,4.9,9.74]){
      post(5.31,d,0,3.65);
      bar(iron,5.31,3.51,d,4.9,3.51,d,.093);
      post(4.9,d,3.3,3.52,.06,iron);
    }
    for(const d of [-9.42,9.42]){
      fence(.15,d-.53,d+.53,1);
      crate(1.12,d);crate(2.29,d);crate(1.84,d,1,.86);
    }
    // The escape walk reaches the first mill floor at 240.
    gangway(b,p(6.46,0,end-.22),line.point(234,-19.55,3.8+2.1*cos(240+6*.64)+.27),2.45,2);
    return;
  }
  const crusher=kind==='crusher',high=kind==='headframe',shedOnly=kind==='shed';
  const door=crusher?6:-7,far=high?10:8.8;
  // The pocket fence occupies the last metre of the high apron.
  const tail=high?end-.14:end-1;
  for(const d of [a+1,tail,door])light(1.43,d===door?2.56:1.48,d,1.24);
  if(!shedOnly)light(3.82,4.5,z-.56,1.44);
  if(crusher)breaker(b,p);
  if(b.dry)return;
  // Keep the shift limits. Terminate short of the tipple ladder pier
  // and butt the sleepers to the apron instead of through its planks.
  const last=kind==='tipple'?end-.18:end;
  for(const v of [-1,1]){
    bar(dark,v*.61,-.54,a,v*.61,-.54,last,.37,.48);
    bar(0xb89178,v*.61,-.07,a,v*.61,-.07,last,.145,.14,{kind:STEEL});
  }
  for(let d=a+1;d<last-.65;d++)bar(oak,-1.08,-.22,d,1.09,-.22,d,.32,.18);
  buffer(b,p,a+.74,-1);
  buffer(b,p,last-.74,1);
  floor(1.1,far,-11,11,34);
  for(const d of [a+.45,-10.6,-4,3,10.6,last-.45]){
    const outer=abs(d)>11;
    bent(-1.14,outer?1.13:far,d);
    if(!outer)post(1.39,d,-55,-.57,.4);
  }
  for(const d of [a+1,tail,door])post(1.43,d,-.87,d===door?2.16:1.08,.21);
  for(const d of [a+1,tail])bar(oak,.56,-.61,d,1.6,-.61,d,.31);
  lever(1.85,door+1.32);
  fence(1.31,-10.64,-8.57,1);
  fence(1.31,8.57,10.64,1);
  if(!shedOnly){
    // Twin cheek brackets, shaft, cap irons and the fixed part of the
    // reeving. The live sheaves run at x=.72 and 4.9 on this exact axle.
    for(const d of [z-.43,z+.43]){
      post(4.9,d,0,6.64,.48);
      bar(wood,4.9,2.52,d,1.17,6.18,d,.33);
      bar(oak,.19,6.18,d,5.83,6.18,d,.45,.48,{kind:WOOD});
      for(const x of [.72,4.9])post(x,d,5.83,6.54,.51,iron);
      bar(wood,4.9,3.77,d,7.7,0,d,.33);
    }
    for(const x of [.72,4.9])bar(steel,x,6.2,z-.87,x,6.2,z+.87,.185);
    bar(dark,.72,6.92,z,4.9,6.92,z,.071);
    bar(dark,5.62,6.2,z,5.62,1.39,z,.071);
    bar(steel,4.9,1.41,z-.86,4.9,1.41,z+1.19,.21);
    // Grooved winding drum between the cheeks.
    const drum=(i,t)=>p(4.9+.72*cos(i*PI/6),1.41+.72*sin(i*PI/6),z+t);
    for(let i=0;i<12;i++)b.quad(iron,drum(i,-.64),drum(i,.64),drum(i+1,.64),drum(i+1,-.64));
    bar(iron,3.82,5.12,z-.56,4.94,5.12,z-.56,.13);
    post(3.82,z-.56,4.97,5.18,.072,iron);
    if(high){
      for(const d of [z-2,z+2]){
        bar(oak,7,0,d,4.9,10.44,z,.44);
        bar(oak,3.56,0,d,4.9,10.44,z,.38);
      }
      bar(wood,4.9,10.44,z-.3,4.9,10.44,z+.3,.88,.45);
      bar(iron,4.9,10.44,z,43,14,z-8,.116);
    }
  }
  if(crusher){
    for(const d of [4,7.94]){
      oreBox(b,(x,y,u)=>p(x+4.4,y,d+u),2.48,2.77,1.92);
    }
  }else{
    shed(4.8,shedOnly?-10.4:-10.6,shedOnly?4.6:-2.35,high?5.8:4.41);
    if(!high){
      for(let i=0;i<3;i++)crate(3.85,-9.83+i*1.16,0,1.04);
      crate(3.85,-9.17,1.04,.84);
    }
    barrel(4.04,-5.22);barrel(3.85,-4.27,.84);
    if(shedOnly){
      for(const d of [6.5,9.34])oreBox(b,(x,y,u)=>p(x+4,y,d+u),2.6,2.71,1.64);
      bar(oak,2.9,5.42,6,2.9,5.42,10.7,.38);
      for(const d of [6,10.7])post(2.9,d,0,5.42,.31);
      bar(iron,2.9,5.71,8.5,8.31,4.81,8.5,5.55,.21);
      post(8,8.5,0,4.94,.4);
    }
  }
  if(!high){
    const exit=crusher?-10.49:8;
    gangway(b,p(crusher?10.66:far-.1,0,exit),p(32,crusher?4:-3,exit),2.42,2);
  }
  if(kind==='tipple'){
    // Upper arrival of the wall-to-wall line at 168. A ladder and
    // landing alongside its left pier lead down to the lower sidings.
    const q=line.point(168,-12,10),rise=q.y-p().y;
    floor(1.1,5.1,10.95,23.88,18);
    for(const d of [16.5,23.5])bent(1.1,5.1,d);
    floor(.07,5.1,20.8,24.77,7,rise);
    for(const x of [.42,4.72]){
      post(x,21.24,-54,rise-.38,.48);
      bar(wood,x,rise-3.62,21.24,x,rise-.4,24.42,.3);
      post(x,24.28,-54,rise-.38,.48);
    }
    for(const x of [2.31,3.04])post(x,20.71,0,rise+1,.135,iron);
    for(let y=.28;y<rise;y+=.43)bar(wood,2.31,y,20.71,3.04,y,20.71,.11);
    fence(4.88,11,23.54,5);
    fence(4.88,20.96,24.47,2,rise);
    // Bearing extending into the surveyed bridge stringer.
    b.beam(oak,p(.46,rise-.46,24.41),add(q,0,-.53,0),.52);
    crate(4,15.6);crate(4,16.65);
  }
}

// Exchange with the far-bank tram. Both survey chords are the actual
// eight-metre rails laid by gorge(), including their slope and head.
export const tram={s:1776,v:-1,x:12,y:-6.18};
function tramDock(R,line,b){
  const p=yardFrame(R,line,tram);
  const {floor,bent,post,bar,fence,crate,lever,light}=shop(b,p);
  light(2.09,2.31,-2.57,1.31);
  light(5.8,3.49,2.7,1.44);
  if(b.dry)return;
  floor(1.71,7.6,-3,3.18,12);
  for(const d of [-2.68,2.89])bent(1.71,7.6,d);
  post(2.09,-2.57,0,1.92);
  for(const d of [-2.74,2.7]){
    post(6.82,d,0,4.69,.36);
    bar(wood,6.82,2.2,d,4.29,4.25,d,.25);
    bar(oak,3.83,4.21,d,7.92,4.55,d,.42);
  }
  bar(iron,3.72,4.49,0,8.35,4.85,0,6.27,.21);
  post(5.8,2.7,3.97,4.36,.079,iron);
  fence(7.4,1.36,3,1);
  lever(2.64,2.31);
  crate(5.5,-2.22);crate(4.42,-2.22);crate(5,-2.22,1,.94);
  gangway(b,p(7.5,0,0),p(32,2,0),2.36,2);
}

// Masonry built up from bedrock, with a broken batter below the coping.
// The front row of existing oak bents stands proud of the wall. Each
// bay carries the bearing of the next floor on a projecting corbel.
function plinth(b,p,x,X,a,c,y,n){
  const {bar,post}=shop(b,p);
  const stone=0x725053;
  const ring=(u,h,k)=>[[u+.68,a+k],[u,a+.85+k],[u,c-.85-k],
    [u+.74,c-k],[X,c-k],[X,a+k]].map(([l,z])=>p(l,h+y,z));
  const courses=[[-58,-.76,-.34],[-6,-.65,-.24],[-5.4,-.26,-.12],[-2,-.16,0],
    [-1.78,.01,.05],[-1.42,-.31,-.04],[-.93,-.33,-.06]];
  let prev;
  for(const [i,[h,u,k]] of courses.entries()){
    const row=ring(x+u,h,k);
    for(let j=0;j<6;j++){
      const t=(j+1)%6;
      if(prev)b.quad(i===6?0x966349:stone,prev[j],prev[t],row[t],row[j],false,
        {kind:ROCK,shade:[0,.31,.93,.65,.83,.3,1.04][i]});
    }
    prev=row;
  }
  for(let i=1;i<5;i++)b.quad(0x503334,prev[0],prev[i],prev[i+1],prev[i+1]);
  for(let i=0;i<=n;i++){
    const z=lerp(a+.92,c-.92,i/n);
    bar(0x805349,x-.94,y-15,z,x-.31,y-1.12,z,.91,1.1);
    bar(0xab7450,x-1.19,y-1.29,z,x+.14,y-1.29,z,1.2,.43);
    post(x-.67,z,y-1.09,y-.58,.82,oak);
    post(x-.67,z,y-.99,y-.79,.89,iron);
    if(i<n){
      const Z=z+(c-a-1.84)/n;
      bar(dark,x-.52,y-4.7,z,x-.52,y-4.7,Z,.39,.45);
      bar(wood,x-.44,y-4.61,z,x-.44,y-1.66,Z,.29);
    }
  }
}

// Exposed cable drive. A pair of iron tyres and bronze hubs on one
// axle, radial oak spokes, splayed cheeks and return cable to the seam.
function windingHouse(b,p,z,y,r,reach,rise){
  const {bar,post,light}=shop(b,p),x=2.4;
  // Fixed return sheave on a separate headstock. Cables meet the
  // two circles on their common tangents, including the reverse run.
  const at=(i,t,d)=>p(x+d,y+t*cos(i*PI/10),z+t*sin(i*PI/10));
  const u=z+reach,k=y+rise;
  if(!b.dry){
    for(const i of [-1,1]){
      const side=x+i*.58;
      post(side,u,-56,k+.54,.52);
      bar(wood,side,k-8,u,side,k,u-3.8,.39);
      bar(oak,side,k,u-4,side,k,u+1,.47);
      post(side,u,k-.36,k+.39,.64,iron);
    }
    bar(steel,x-1.1,k,u,x+1.1,k,u,.28);
    const rim=(i,d)=>p(x+d,k+.91*r*cos(i*PI/8),u+.91*r*sin(i*PI/8));
    for(let i=0;i<16;i++){
      b.quad(iron,rim(i,-.29),rim(i+1,-.29),rim(i+1,.29),rim(i,.29));
      if(i%2===0)b.beam(wood,p(x,k,u),rim(i,0),.26,.22,false,square);
    }
    bar(iron,x-.58,k+.34,u,x-1.24,k+.34,u,.16);
  }
  light(x-1.21,k-.12,u,1.3);
  for(const u of [x-.72,x+.72]){
    for(const v of [-1,1])bar(oak,u,y-r-.85,z+v*r*.87,u,y+.51,z,.42);
    post(u,z,y-.47,y+.49,.62,iron);
    bar(wood,u,y-r-.62,z-r,u,y-r-.62,z+r,.5);
  }
  bar(steel,x-1.26,y,z,x+1.28,y,z,.34);
  for(let i=0;i<20;i++){
    for(const d of [-.31,.31]){
      b.quad(0xae7040,at(i,r,d),at(i+1,r,d),at(i+1,r*.83,d),at(i,r*.83,d),false,{kind:IRON});
      b.quad(iron,at(i,r,d),at(i+1,r,d),at(i+1,r,d*.6),at(i,r,d*.6));
    }
    b.quad(iron,at(i,r*.91,-.22),at(i+1,r*.91,-.22),at(i+1,r*.91,.22),at(i,r*.91,.22));
    b.quad(0xad7542,at(i,.45,-.51),at(i+1,.45,-.51),at(i+1,.45,.51),at(i,.45,.51),false,{kind:IRON});
    if(i%2===0)b.beam(wood,p(x,y,z),at(i,r*.88,0),.25,.3,false,square);
  }
  const slope=rise/reach;
  for(const v of [-1,1]){
    const h=y+v*r*.91/sqrt(1+slope*slope),d=z-(h-y)*slope;
    bar(iron,x,h,d,x,h+rise,d+reach,.081);
  }
  bar(oak,.86,y+r+.84,z-1.2,4.3,y+r+.84,z-1.2,.35);
  post(4.3,z-1.2,y-r-.82,y+r+.94,.37);
  post(1,z-1.2,y+r+.55,y+r+.8,.1,iron);
  light(1,y+r+.16,z-1.2,1.17);
}

// Work sites use a level survey chord. +x goes into the right wall, +z
// away from the arriving train. Cut the bench on that chord too, so the
// timber caps have a level seat even where the valley floor dives away.
function bench(b,p,outline,top,seed){
  if(b.dry)return;
  const x=outline.reduce((a,q)=>a+q[0],0)/outline.length;
  const z=outline.reduce((a,q)=>a+q[1],0)/outline.length;
  let prev;
  // Weathered beds dip toward the pit. Keep the uppermost cut flat.
  for(const [h,spread,shade,color] of [
    [-56,1.5,.36,0x54353d],[-10,1.8,.52,0x694347],[-7.6,.7,.94,0x734943],
    [-7.28,.28,.57,0x603944],[-6.93,.25,.39,0x553338],[-6.72,1.3,.85,0x844936],
    [-5.82,1.24,1.08,0x9c6148],[-5.37,.12,.73,0x7c4944],[-2.2,-.12,.86,0x845044],
    [-1.8,-.46,.58,0x60363d],[-1.52,.44,.44,0x693733],[-.42,.52,1,0x985d48],[0,0,.88,0xad7554]
  ]){
    const row=outline.map(([u,d],i)=>{
      const r=hypot(u-x,d-z),t=min(1,-h*.54);
      const w=(spread+t*(hash(seed,i,h*10)-.5)*.75)/r;
      return p(u+(u-x)*w,top+h+t*((u-x)*.066+.32*sin(d*.95+seed)),d+(d-z)*w);
    });
    if(prev)for(let i=0;i<row.length;i++){
      const j=(i+1)%row.length;
      b.quad(color,prev[i],prev[j],row[j],row[i],false,{kind:ROCK,shade:shade*(.82+.25*hash(seed,i,h))});
    }
    prev=row;
  }
  const center=p(x,top,z);
  for(let i=0;i<prev.length;i++)b.quad(0x70443b,prev[i],prev[(i+1)%prev.length],center,center);
}

// Turn a profile around local Z. Share radial normals around the barrel,
// splitting at changes of slope for the rolled lips and bearing faces.
function turned(b,p,profile,n=16){
  if(b.dry)return;
  const out=b.layers[0],origin=p(0,0,0);
  for(let j=1;j<profile.length;j++){
    const [z,r]=profile[j-1],[Z,R,c]=profile[j];
    const L=hypot(Z-z,R-r),u=(Z-z)/L,w=(r-R)/L;
    const start=out.c.length;
    for(let i=0;i<n;i++){
      const x=cos(2*PI*i/n),y=sin(2*PI*i/n),a=p(u*x,u*y,w);
      const normal=[a.x-origin.x,a.y-origin.y,a.z-origin.z];
      push(out,p(x*r,y*r,z),c,normal,1,0,0,IRON);
      push(out,p(x*R,y*R,Z),c,normal,1,0,0,IRON);
      const k=start+i*2,t=start+((i+1)%n)*2;
      out.i.push(k,k+1,t,k+1,t+1,t);
    }
  }
}

// Cast wheel with flanged rope groove, spoke sockets and a through axle.
function bullWheel(b,p,x,y,z,r){
  const q=(u,h,d)=>p(x+u,y+h,z+d),rim=r*.92;
  turned(b,q,[[-.23,r*.74],[-.23,r,0xb87844],[-.1,r,iron],[-.1,rim,iron],
    [.1,rim,ink],[.1,r,iron],[.23,r,iron],[.23,r*.74,0x905739],[-.23,r*.74,iron]],20);
  turned(b,q,[[-.46,.12],[-.46,r*.23,0xad6b36],[.46,r*.23,iron],[.46,.12,iron]],10);
  const {bar}=shop(b,q);
  bar(steel,0,0,-.94,0,0,.94,.25);
  for(let i=0;i<4;i++){
    const u=r*.79*cos(i*PI/4),h=r*.79*sin(i*PI/4);
    bar(wood,-u,-h,0,u,h,0,.21,.115*r);
  }
}

// Dispatch winze. The old ladder descends alongside a loaded kibble.
// Its two hoisting lines fit the rim and terminate at the end wall.
function winze(b,p){
  const {bar,post,light}=shop(b,p);
  light(10.9,2.4,-3.6,1.47,true);
  light(9.76,-5.13,-2.74,1.22,true);
  if(b.dry)return;
  bench(b,p,[[6.9,-.52],[10.8,-1.04],[15.5,-.79],[19,-1.2],[23,-3.7],[28,9],[12,9.6],[7.24,6.5]],.28,341);
  // Low launch apron and stone shoulders beneath the outer bearers.
  bench(b,p,[[3.67,-.48],[4.41,-.92],[6.24,-.8],[7,4.54],[5.7,6.36],[3.81,5.7]],-1.12,344);
  for(const z of [-.99,6.28])bar(oak,3.42,-.92,z,6.1,-.92,z,.63,.5);
  for(const z of [2.52,7.68])bar(dark,10.4,.45,z,17.7,.45,z,.62,.44);
  const x=8.4,y=2.13,z=-3.48,r=1.39;
  bullWheel(b,p,x,y,z,r);
  for(const d of [z-.63,z+.63]){
    bar(oak,x,y,d,10.92,-2.7,-.12,.46);
    bar(wood,x,y,d,13.8,y,d,.32);
    post(x,d,y-.32,y+.31,.57,iron);
    bar(iron,13.8,y,d,13.8,3.69,-2.6,.28);
  }
  bar(iron,10.74,-2.37,-1.76,10.74,-2.37,.68,.73,.57);
  bar(iron,10.74,-2.37,-1.55,10.74,-.27,-1.55,.32);
  bar(dark,x,y+r*.92,z,14.8,y+r*.92,z,.091);
  bar(iron,14.8,y+r*.92,z,14.8,y+r*.92,-2.58,.54);
  const rope=x-r*.92;
  post(rope,z,-3.8,y,.09,iron);
  for(const v of [-1,1])bar(iron,rope,-3.8,z,rope+.97*v,-5.25,z,.077);
  oreBox(b,(u,h,d)=>p(rope+u,-6.6+h,z+d),2,1.87,1.39);
  // Lamp brackets, ladder ties and weather hood on the drum room.
  bar(iron,10.9,2.83,-3.6,10.9,2.83,-1,.16);
  post(10.9,-1,.18,2.86,.32);
  bar(iron,9.76,-4.68,-2.74,9.76,-4.68,0,.16);
  for(const h of [-3,-8,-12])bar(iron,12,h,-3.2,12,h,.12,.19);
  bar(iron,13.25,5.56,-3.31,17.04,6.44,-3.31,1.44,.18);
  b.quad(0xffb960,p(13.72,4.26,-2.78),p(16.49,4.26,-2.78),p(16.49,5.22,-2.78),p(13.72,5.22,-2.78),true);
  for(const u of [13.6,15.07,16.61])post(u,-2.82,1.18,5.5,.18);
}

// Two discharge gates on one raised screen floor. The long roof slopes
// down to the track, leaving a high band of north lights at the ridge.
function breaker(b,p){
  const {bar,post,floor,light,fence}=shop(b,p);
  light(7.04,4.42,1.78,1.56,true);
  light(9.21,8.63,1.12,1.4,true);
  light(8.26,1.63,-9.94,1.2,true);
  if(b.dry)return;
  bench(b,p,[[10.13,.12],[11.81,-2.15],[17,-3.46],[22,1],[20.7,11.17],[15.6,14.8],[9.58,11.4],[9.49,7.31]],5.61,586);
  floor(8.6,17,.04,2.18,4,6.52);
  floor(10.4,17,2.18,11.33,12,6.52);
  for(const z of [.45,5.94,10.94]){
    bar(oak,8.46,5.78,z,17.2,5.78,z,.5,.43);
    bar(wood,8.85,5.74,z,10.66,3.21,z,.38);
  }
  // Direct flight from the rail deck to the front landing. No posts
  // across the exit. Half-risers at the top and bottom ease the turn.
  floor(8.8,10.7,-11,-9.85,3);
  for(const u of [9.04,10.44])post(u,-10.47,-48,-.39,.36);
  gangway(b,p(9.57,0,-9.94),p(9.57,6.52,.16),1.97,2);
  post(8.26,-9.94,-.48,1.3,.22);
  fence(8.68,.27,1.56,1,6.52);
  const umber=0x834032,cladding={kind:WOOD},tin={kind:IRON};
  const skin=(x,y,z,X,Y,Z,h,c=umber)=>bar(c,x,y,z,X,Y,Z,.16,h,cladding);
  // Cedar end grain belongs on the trim only. Cladding grain follows
  // the long axis of each girt, in the existing shader's metre UVs.
  for(const z of [1.94,10.72]){
    skin(10.76,8.54,z,16.67,8.54,z,4.04);
    skin(10.76,11.44,z,16.67,11.44,z,1.8,dark);
    b.quad(0xffba59,p(10.86,10.7,z-.1),p(16.6,10.7,z-.1),p(16.6,12.08,z-.1),p(10.86,12.08,z-.1),true);
    for(const u of [10.81,12.58,14.57,16.64])post(u,z-.14,6.46,12.38,.24,wood);
    bar(wood,10.7,10.56,z-.18,16.75,10.56,z-.18,.25);
  }
  skin(16.67,9.42,1.89,16.67,9.42,10.83,5.8);
  skin(10.79,10.86,1.89,10.79,10.86,10.83,2.18);
  b.beam(0xffa341,p(10.68,11.13,2),p(10.68,11.13,10.5),.08,1.22,true);
  for(const d of [1.91,4,5.94,7.94,10.72])post(10.59,d,9.83,12.3,.22);
  for(const d of [1.91,5.94,10.72]){
    post(10.72,d,6.51,10.33,.4);
    bar(wood,10.72,8.48,d,8.63,10.25,d,.23);
    bar(oak,8.31,10.21,d,11,10.21,d,.35);
  }
  bar(iron,8.04,10.19,6.3,10.82,10.51,6.3,10,.22);
  bar(iron,10,12.26,6.31,14.42,14.35,6.31,10.64,.24);
  bar(iron,14.39,14.35,6.31,17.48,12.24,6.31,10.64,.24);
  bar(0xbd7241,14.4,14.48,.91,14.4,14.48,11.74,.33,.21,tin);
  for(const d of [1.8,10.81]){
    const apex=p(14.4,14.3,d);
    b.quad(umber,p(10.68,12.2,d),p(16.78,12.2,d),apex,apex,false,{kind:WOOD,uv:[0,0,6,0,3.7,2,3.7,2]});
    bar(wood,10.06,12.14,d,14.4,14.23,d,.22);
    bar(wood,14.4,14.23,d,17.39,12.18,d,.22);
  }
  for(const d of [4,7.94]){
    // A tapered steel hopper behind each chute. The throat meets the
    // chute bed at x=10.4. Shoes straddle the existing receiving bins.
    const mouth=(i,t)=>p(11.75+(i<2?-1:1)*(1.35+t*.41),6.6+t*3.36,
      d+(i===0||i===3?-1:1)*(.79+t*.92));
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      b.quad(0x596777,mouth(i,0),mouth(j,0),mouth(j,1),mouth(i,1),false,tin);
      b.beam(iron,mouth(i,1),mouth(j,1),.2);
    }
    bar(iron,10.34,7.07,d-.98,10.34,7.07,d+.98,.24,.93);
    bar(iron,4.92,2.96,d,10.4,6.55,d,1.74,.21);
    for(const sign of [-1,1]){
      const z=d+.86*sign;
      bar(wood,4.92,3.18,z,10.4,6.77,z,.19,.57);
      post(7.04,z,0,4.46,.32);
    }
    bar(oak,7.04,4.08,d-1.16,7.04,4.08,d+1.16,.33);
  }
  post(7.04,2.84,3.96,5,.23);
  bar(iron,7.04,4.95,2.84,7.04,4.95,1.78,.14);
  bar(iron,9.21,9.1,1.12,10.75,9.1,1.92,.16);

  // Dust collector on the near end. A rolled cone empties through
  // the rock-side sill. Offset flue and intake return to the gable.
  const drum=(x,y,z)=>p(14+x,6.52+z,-.74-y);
  const copper=0xb47143,blueGrey=0x4e737b;
  turned(b,drum,[[-1.42,.35],[.34,.35,iron],[3.42,1.44,blueGrey],[3.61,1.5,copper],
    [6.28,1.5,blueGrey],[6.5,1.56,copper],[6.66,1.33,iron],[6.93,.61,blueGrey],
    [8.18,.61,iron],[8.18,.69,copper],[8.42,.69,copper],[8.42,.51,iron],[7.91,.51,ink]]);
  turned(b,(x,y,z)=>p(13+x,11.28+y,z),[[-.66,.41],[1.26,.41,iron],[1.26,.51,copper],[1.61,.51,copper],[1.61,.41,iron],[2.19,.41,iron]],10);
  for(const u of [12.43,15.57]){
    post(u,-.74,5.33,10.19,.32);
    bar(wood,u,6.19,-.74,u,10.04,1.93,.27);
    bar(iron,u,10,-1.22,u,10,2,.36);
  }
  bar(iron,12.24,10,-.74,15.76,10,-.74,.41);
}

// A cut-back brow exposes the apron knees on the uphill side.
// Continue the ore shed out over the recessed winchman's doorway.
function highBank(b,p){
  const {bar,post,light}=shop(b,p);
  light(3.36,2.99,-8.21,1.45,true);
  light(-.55,-2.28,-9.99,1.46,true);
  if(b.dry)return;
  bench(b,p,[[.52,-12.8],[3.88,-14.48],[8,-12.52],[12,-7.2],[13,5.37],[7,12],
    [.1,11.64],[-.31,6.95],[.56,1.5],[.28,-5.23],[-.73,-10.49]],-1.16,2769);
  bench(b,p,[[-2.34,-11.64],[-1.44,-14.46],[1.4,-15.3],[4.82,-16],[7,-9.49],[3.52,-3.2],[-1.92,-5.7],[-2.81,-8.43]],-5.15,2768);
  for(const d of [-10.6,-4,3,10.6]){
    bar(0x99644c,-.7,-1.15,d,4.7,-1.15,d,1.17,.67);
    bar(oak,-1.04,-.84,d,1.69,-4.11,d,.36);
    bar(iron,-1.12,-1.48,d,-.42,-1.48,d,.47);
  }
  bar(iron,-.55,-1.82,-10.66,-.55,-1.82,-9.93,.13);
  post(-.55,-10.6,-1.89,-1,.17,iron);
  for(const d of [-10.36,-6.27]){
    post(4.43,d,0,4.38,.32);
    post(4.43,d,3.52,3.94,.39,iron);
    bar(wood,4.43,2.43,d,3.22,4.01,d,.23);
    bar(oak,2.9,4,d,4.97,4.44,d,.3);
  }
  bar(oak,3.31,3.79,-10.7,3.31,3.79,-6.11,.35);
  post(3.36,-8.21,3.41,3.76,.13,iron);
  bar(0x934237,2.82,4.12,-8.31,4.99,4.61,-8.31,5.04,.21,{kind:IRON});
  bar(iron,2.84,4.08,-10.87,2.84,4.08,-5.74,.18);
  for(const d of [-10.67,-8.36,-5.95])bar(iron,2.82,4.24,d,4.99,4.73,d,.072);
}

// Far stop of the high siding. Four splayed legs carry the head wheel
// above a gravity loading pocket. The near face is open to the rider.
function incline(b,p){
  const {bar,post,light,floor,fence}=shop(b,p);
  light(.97,9.9,13.78,1.66,true);
  light(1.69,4.79,12.12,1.4,true);
  light(6.02,3.04,16.6,1.23,true);
  if(b.dry)return;
  bench(b,p,[[-1,10.54],[3,8.89],[9.6,9.14],[15.1,12.7],[16.3,19.8],
    [9.23,22.4],[1.19,21.6],[-1.14,18.86]],-.89,2781);
  floor(1.18,9,11,19.7,13);
  for(const d of [11.25,15,19.44])bar(oak,1.12,-.7,d,9.1,-.7,d,.42,.49);
  fence(1.42,11.16,19.4,4);
  // Climb past the pocket, then walk out to its inspection door.
  gangway(b,p(8.13,0,9.57),p(8.13,4.84,17.1),1.66,1);
  floor(3.27,9.14,17.02,19.51,5,4.84);
  for(const u of [3.58,8.84]){
    post(u,18.21,0,4.6,.42);
    bar(wood,u,2.61,18.21,u,4.52,19.28,.24);
  }
  fence(3.39,17.21,19.31,1,4.84);
  bar(wood,3.39,5.86,19.31,9,5.86,19.31,.15);
  post(9,19.31,4.72,5.91,.17);
  gangway(b,p(9.07,4.84,18.28),p(35,7,18.28),2.1,2);
  const x=3.37,y=15.36,z=14.8,r=2.67;
  bullWheel(b,p,x,y,z,r);
  for(const v of [-1,1]){
    const d=z+v*.66;
    bar(oak,1.67,0,z+v*2.47,2.36,y,d,.52);
    bar(oak,6.74,0,z+v*2.47,4.45,y,d,.54);
    bar(wood,.78,y,d,5.49,y,d,.54,.59);
    post(x,d,y-.38,y+.47,.74,iron);
    bar(wood,1.63,9.39,z+v*1.14,5.44,9.39,z+v*1.14,.36);
    bar(wood,1.91,7.34,z+v*1.49,4.86,9.4,z+v*1.14,.26);
    bar(iron,2,9.49,z+v*1.16,2,y,d,.23);
    bar(wood,2.28,12.03,z+v*1.03,5.32,12.03,z+v*1.03,.34);
    bar(wood,2.28,12.03,z+v*1.03,.88,y,d,.31);
    bar(oak,2.2,5.07,z+v*1.78,6.35,5.07,z+v*1.78,.38);
  }
  // Cable lies on the top tangent and turns down to the lift guide.
  bar(dark,x,y+r*.92,z,32,y+r*.92,z,.106);
  post(x-r*.92,z,5.6,y,.106,iron);
  bar(iron,.96,5.62,z,2.22,5.62,z,.32);
  bar(iron,.97,10.48,13.78,2.37,10.48,13.78,.19);
  bar(iron,1.69,5.26,12.12,2.81,5.26,13.1,.21);
  post(6.02,16.6,3.46,5.19,.18,iron);
  bar(iron,4.71,5.12,16.6,6.15,5.12,16.6,.22);
  for(const h of [5.69,7.19]){
    bar(0x944a31,3.92,h,13,3.92,h,16.6,3.75,1.48,{kind:WOOD});
    for(const d of [13,16.6])bar(iron,1.89,h-.58,d,5.96,h-.58,d,.23);
  }
  for(const d of [13,16.6]){
    bar(iron,2.05,4.92,d,2.83,3.69,z+(d-z)*.53,.28);
    bar(wood,2.09,4.97,d,2.09,7.99,d,.27);
  }
  bar(iron,3.05,4.94,z,3.05,3.78,z,2.18);
  bar(iron,.11,2.56,z,2.82,3.9,z,1.62,.21);
  for(const d of [13.96,15.64])bar(oak,.11,2.74,d,2.82,4.08,d,.18,.56);
  bar(iron,1.43,8.17,z,6.58,8.78,z,4.44,.26);
  for(const d of [13.02,16.58]){
    bar(oak,1.64,7.99,d,6.24,8.54,d,.31);
    for(const u of [2.35,5.54])post(u,d,7.1,8.39,.26);
  }
  // Recessed inspection lights behind the irons on the arriving side.
  b.quad(0xffaf4a,p(2.4,6.88,12.97),p(5.55,6.88,12.97),p(5.55,7.65,12.97),p(2.4,7.65,12.97),true);
  for(const u of [3.39,4.51])post(u,12.94,6.61,7.88,.13);
}

// Massive sill behind the dispatch stages. The return stair sits on the
// outer apron beside the gangway so the launch plank remains bare.
function worksFootings(R,line,b,inside){
  for(const site of yards){
    if(!inside(site.s))continue;
    const p=yardFrame(R,line,site),guest=site.kind==='refuge';
    if(!b.dry&&site.kind==='crusher')
      bench(b,p,[[-.84,-16.6],[1.52,-17.8],[5.7,-15.23],[10.7,-10.54],[11.1,11],[5.8,17.7],[1.38,19.55],[-.52,15.65],[-.85,5],[-.65,-8]],-.86,571);
    else if(site.kind==='headframe')highBank(b,p);
    else if(!b.dry)plinth(b,p,guest?.85:.27,guest?9:8.72,site.a+.54,site.b-.54,0,guest?3:5);
    if(site.kind==='tipple'||site.kind==='headframe'){
      const high=site.kind==='headframe',z=high?-6:1,r=high?3.28:2.52;
      const q=(u,h,d)=>p(9+u,h,z+d);
      const {floor,post,bar,fence}=shop(b,q);
      // Climb to the bearing floor one tread at a time.
      const y=high?4.8:3.2;
      if(!b.dry){
        plinth(b,q,.54,7,-4.6,4.7,y,2);
        floor(0,7,-4.6,4.7,14,y);
        if(high){
          gangway(b,q(1.2,y,4.63),q(1.2,0,12.08),1.89,1);
          floor(1,2.46,12,13.59,4);
          post(2,12.8,-38,-.32,.36);
        }else{
          const sign=-1;
          const t=12;
          for(let i=0;i<t;i++){
            const z=sign*(4.63+i*.38);
            bar(wood,.18,y-y*(i+1)/t-.09,z,2.16,y-y*(i+1)/t-.09,z,.392,.18);
          }
          for(const x of [.35,2]){
            bar(oak,x,y-.29,sign*4.45,x,-.29,sign*(4.61+t*.38),.28);
            bar(wood,x,y+1,sign*4.45,x,1,sign*(4.61+t*.38),.15);
            for(const k of [0,.5,1])post(x,sign*(4.5+t*.38*k),y*(1-k)-.44,y*(1-k)+1,.16);
          }
          const landing=sign*(4.61+t*.38);
          floor(-1.1,2.3,landing-.84,landing+.84,4);
          for(const x of [0,2])post(x,landing,-38,-.32,.36);
        }
        fence(.14,-4.5,4.46,4,y);
      }
      windingHouse(b,q,0,y+r+.62,r,high?-23:25,9);
    }
  }
  for(const first of [true,false]){
    const s=first?341:2131;
    if(!inside(s))continue;
    const p=yardFrame(R,line,{s,x:0,y:.525,v:1});
    const X=first?11:13,h=first?1.22:-1.46;
    if(first)winze(b,p);
    else if(!b.dry){
      plinth(b,p,X+.21,X+6.42,-2.16,8,h,2);
      // Key the boarding deck into a separate lower rock abutment.
      plinth(b,p,3.98,6.36,-2.31,6.46,0,2);
    }
    const q=(u,y,d)=>p(X+6.12+u,h+y,d);
    const {floor,post,fence,bar}=shop(b,q);
    if(!b.dry){
      floor(0,6,-6.3,4,15);
      if(!first)plinth(b,q,.28,6,-6.3,4,0,3);
      fence(.18,-6.2,3.7,4);
      if(!first){
        for(const v of [-1,1]){
          post(3,v*2,0,7,.38);
          bar(wood,3,3,v*2,.2,6,v*2,.27);
          bar(oak,-.42,6,v*2,5,6,v*2,.52);
        }
        bar(iron,2,6,-2,2,6,2,.26);
        post(2,-2,5.84,6,.14,iron);
        oreBox(b,(x,y,d)=>q(1.81+x,2.73+y,d),2.4,2.33,1.61);
        for(const v of [-1,1])bar(iron,2,6,0,1.8,4.2,v*.94,.072);
      }
    }
    if(first)windingHouse(b,q,-1.17,3.52,2.74,19,8);
    else shop(b,q).light(2,5.49,-2,1.46);
  }
}

// Stone haulage viaduct behind the left tram. Each voussoir shares
// radial edges with its neighbours. Lower haunches spring from massive
// battered piers outside both the siding and the transfer envelope.
function viaduct(R,line,b){
  const p=yardFrame(R,line,{s:1796,v:1,x:0,y:0});
  const {bar,post,light}=shop(b,p);
  for(const x of [-17,-14,-5,5,14]){
    light(x,17.6,-1.38,1.72);
    post(x,-1.38,15.43,17,.29);
  }
  if(b.dry)return;
  const point=(i,r,d)=>p(15.8*r*sin(i*PI/24),2.4+11.75*r*cos(i*PI/24),d);
  for(let i=-12;i<12;i++){
    const w=1.106,c=mixHex(0x764039,0xde9268,hash(i,3,7));
    for(const v of [-1,1]){
      const d=v*1.44;
      b.quad(c,point(i,1,d),point(i,w,d),point(i+1,w,d),point(i+1,1,d));
      b.quad(0x684044,point(i,1,d*.89),point(i+1,1,d*.89),
        p(15.8*sin((i+1)*PI/24),15.63,d*.89),p(15.8*sin(i*PI/24),15.63,d*.89));
    }
    b.quad(c,point(i,1,-1.44),point(i+1,1,-1.44),point(i+1,1,1.44),point(i,1,1.44),false,{shade:.54});
    b.quad(c,point(i,w,-1.44),point(i+1,w,-1.44),point(i+1,w,1.44),point(i,w,1.44));
  }
  for(const v of [-1,1]){
    post(v*17.55,0,-48,15.48,3.58,0x704443);
    for(const y of [-9,2.31,13.97])post(v*17.55,0,y-.47,y+.37,4.18,0xa46750);
    bar(0x7e4840,v*17.72,-2,0,v*20.4,-39,0,4.72,3.46);
    // One last timber bent beyond each masonry abutment.
    post(v*22,0,v<0?-12:-40,15.64,1.14);
    bar(wood,v*22,10,0,v*18.6,15.48,0,.61);
    bar(0xa7806c,-23,16.22,v*.66,23,16.22,v*.66,.16,.17,{kind:STEEL});
    bar(wood,-23,15.43,v*1.23,23,15.43,v*1.23,.36,.46);
  }
  bar(dark,-23,15.7,0,23,15.7,0,2.54,.42);
  for(let i=-21;i<=21;i++)bar(oak,i*1.06,16.02,-1.24,i*1.06,16.02,1.24,.32,.26);
  const road=(x,y,d)=>p(d,16.305+y,x);
  for(const v of [-1,1])buffer(b,road,v*22.26,v,.66);
  pocket(b,road,-20.17);
}

const kit={slab,stud,hash};
// Standing over a shaft, a winze or a flooded cut: footings need long piles.
const undermined=(R,s)=>R.aperture(s)>.01||R.breaks.some(g=>s>g.at-29&&s<g.resume+29);
// Past a banked lip a late car is still tilted while a leaping one goes
// straight up. Torn rails rise midway between, clear of both.
const skyward=(line,at)=>(x,y,z)=>add(line.bed(at+z,0)(x,y>0?y*.5:y),0,max(0,y*.5),0);
// The abandoned side of each switch, and what became of it.
function deadEnd(R,line,b,e){
  const p=skyward(line,e.at),stop=R.buffers.find(s=>abs(s-e.at)<3);
  torn(b,p,{hash},{seed:e.at,style:stop?'droop':'away',side:e.side,dir:1});
  if(stop)bufferFrame(b,(x,y,z=0)=>line.bed(stop+z,0)(x,y),kit);
  if(e.at===276||e.at===2820)
    // Past the longest late transfer, and set over from the live road.
    blindHeading(b,(x,y,z=0)=>line.bed(e.at+22+z,0)(x-.9*e.side,y),kit,{seed:e.at,spire});
}
// One stretch of the ride. Dry batches only collect lamp points.
function build(R,line,b,from,to){
  const {beam,quad,lamp}=b;
  if(!b.dry){
    rock(R,line,b,from,to);
    terraces(R,line,b,from,to);
    outcrops(R,line,b,from,to);
    ballast(R,line,b,from,to);
    for(const [a,c] of [[2282,2318],[2378,2408],[2462,2490]])
      if(a>=from&&a<to)divide(line,b,a,c);
  }
  sidehill(line,b,from,to);
  terminal(R,line,b,from,to,slab,hash);
  // The first closed ring is embedded in the last portal timber.
  // No back plate, track behind the platform or duplicate rail heads.
  for(let s=max(4,from);s<to;s+=4){
    drift(R,line,b,s);
    const convoy=s>=2240&&s<=2512;
    if(s%8===0&&!workings.some(site=>abs(s-site.s)<6)&&
      (R.aperture(s)<.13&&s<1716||s>=2592&&s<2704||convoy&&s%16===0))
      setFrame(R,line,b,s,convoy);
    if(!b.dry&&convoy&&s<2512&&s%8===0)snowShed(line,b,s);
    if(!gallery(s)&&s%24===0)scenery(R,line,b,s);
    if(!b.dry)vista(R,line,b,s);
    if(s>=1296&&s<=1336)rift(line,b,s);
    if(s>=1736&&s<=1856&&s%8===0)gorge(line,b,s);
    if(s>=1116&&s<=1156&&!b.dry){
      const y=line.point(1180).y-20.8;
      const pool=(x,d)=>({...line.point(s+d,x),y});
      quad(0x197696,pool(-16,0),pool(2,0),pool(2,4),pool(-16,4),false,{kind:WATER});
      if(s===1128)falls(line,b,s,-15,8,y-line.point(s).y);
    }
  }
  for(const site of workings)if(site.s>=from&&site.s<to)loading(line,b,site);
  for(let s=max(-4,from);s<min(R.end,to);s++){
    const e=R.turnout(s);
    const runway=e&&s>=e.at-R.paint&&s<e.at;
    const cut=R.breaks.find(g=>s>=g.at-11&&s<g.resume+9);
    const lanes=R.rails(s);
    if(s>=R.convoy.from&&s<R.convoy.to)lanes.push(2);
    for(const lane of lanes){
      const lamps=s%24===0&&!e&&!cut&&lane!==2&&R.aperture(s)>.6&&s<R.station-56;
      const lip=cut&&(s===cut.at-1||s===cut.resume);
      // Lanterns hang down the outside of the sound road at every switch.
      const guide=lane===1&&s%8===0&&s>=e.at-16&&s<=e.at+24;
      const dead=runway&&!lane&&e.kind==='gap'&&s===e.at-1;
      if(b.dry&&!lamps&&!lip&&!guide&&!dead)continue;
      const p=line.bed(s,lane),next=line.bed(s+1,lane);
      const siding=lane===2;
      if(siding&&s===R.convoy.to-1){
        // Broken sill with both rails pulled down into the shaft. Nothing
        // on the running line, and no lamp suggesting a playable branch.
        const end=R.convoy.to;
        torn(b,(x,y,z)=>line.bed(end+z,2)(x,y),{hash},{seed:end,style:'droop',dir:1});
        beam(oak,p(-1.14,-.78),p(1.14,-.78),.39);
        for(const v of [-1,1]){
          beam(wood,p(v*.84,-.84),line.track(end-12,2,v*.98,-8),.33);
          beam(iron,p(v*.64,-.52),next(v*.73,-.87),.12);
        }
      }
      const broken=runway&&!lane&&e.kind==='gap'&&s>=e.at-13;
      const head=siding?0xc79476:steel;
      const failing=!siding&&(cut&&s<cut.at&&s>=cut.at-8||broken&&s>=e.at-8);
      if(lip){
        const edge=s===cut.resume?p:next;
        beam(iron,edge(-1.18,-.37),edge(1.18,-.37),.3,.62);
        for(const v of [-1,1]){
          beam(wood,edge(v*.9,-.2),edge(v*1.24,-.17),.3,.3);
          const foot=edge(v*.85,-.7);
          beam(wood,foot,add(foot,0,-49,0),.51);
          beam(iron,edge(v*.85,-.41),edge(v*1.38,.016),.126);
          beam(iron,edge(v*1.27,.038),edge(v*1.49,.038),.24,.085);
          lamp(edge(v*1.38,.31),.8);
        }
        const ahead=s!==cut.resume,at=ahead?cut.at:cut.resume,n=R.breaks.indexOf(cut);
        torn(b,skyward(line,at),{hash},
          {seed:at,style:ahead?['curl','twist','curl','droop'][n%4]:'droop',dir:ahead?1:-1});
      }
      if(guide){
        const v=e.side;
        if(!b.dry){beam(wood,p(v*.95,-.5),p(v*1.6,-.5),.2);beam(iron,p(v*1.56,-.5),p(v*1.56,1.02),.12)}
        lamp(p(v*1.56,1.2),.7);
      }
      if(dead)deadEnd(R,line,b,e);
      if(b.dry&&!lamps)continue;
      const tie=s<5?-.135:-.2;
      if(failing){
        // Split, shifted sleepers with bright new breaks before every drop.
        const a=hash(s,1,21),c=hash(s,2,21);
        beam(a<.45?0xd3a56c:wood,p(-1-.34*a,tie-.03*c),p(1+.34*c,tie-.03*a),.24+.1*a,.17,false,{kind:WOOD});
      }else beam(s%2?wood:oak,p(-1,tie),p(1,tie),.32,.17);
      for(const v of [-1,1]){
        const x=.61*v;
        // Rail section follows the exact old four corners of the running
        // surface. Undercut web, rusty foot, burnished shoulder and head.
        const sweep=(a,y,c,h,col,kind,unlit=false)=>{
          quad(col,p(x+a,y),p(x+c,h),next(x+c,h),next(x+a,y),unlit,
            {kind,uv:[s,0,s,1,s+1,1,s+1,0]});
        };
        for(const u of [-1,1]){
          if(siding){sweep(u*.07,-.125,u*.07,.004,iron,IRON);continue}
          sweep(u*.088,-.125,u*.032,-.1,0x714839,IRON);
          sweep(u*.032,-.1,u*.032,-.049,iron,IRON);
          sweep(u*.032,-.049,u*.07,-.034,iron,IRON);
          sweep(u*.07,-.034,u*.07,.004,0x90857a,STEEL);
        }
        const foot=siding?.07:.088;
        sweep(-foot,-.125,foot,-.125,iron,IRON);
        sweep(-.07,.004,.07,.004,head,RAIL);
        if(cut||broken||s<5||siding&&(s===R.convoy.from||s===R.convoy.to-1)||
           lane===1&&s===e.at-64){
          for(const end of [p,next])quad(iron,end(x-.07,-.12),end(x+.07,-.12),end(x+.07,.002),end(x-.07,.002));
        }
        // Dog spike through a shoe seated on the sleeper.
        const y=tie+.087;
        const left=p(x-.184,y+.02),right=p(x+.184,y+.02);
        const yaw=R.gauge(s).heading,dx=.119*cos(yaw),dz=.119*sin(yaw);
        const A=add(left,dx,0,dz),B=add(right,dx,0,dz),C=add(right,-dx,0,-dz),D=add(left,-dx,0,-dz);
        quad(iron,A,B,C,D);
        quad(iron,A,B,add(B,0,-.039,0),add(A,0,-.039,0));
        quad(iron,C,D,add(D,0,-.039,0),add(C,0,-.039,0));
        if(!siding||s%2===0)stud(b,p(x+.13*v,y+.019),p(x+.13*v,y+.078),.052);
        if(s%2===0)beam(dark,p(x,-.44),line.bed(s+2,lane)(x,-.44),.32,.38,false,{flat:true});
        const depth=s%12===0&&lane!==2?section(s)?.[1]:null;
        if(depth&&depth<5.5&&lane===0&&abs(R.gauge(s).bank)<.21){
          if(v===1){
            // Low spreading stone sill, iron bearing under both stringers.
            beam(iron,p(-1.12,-.78),p(1.12,-.78),.46,.32,false,square);
            const bottom=line.track(s,lane,0,-depth-2);
            beam(0x694846,p(0,-.86),bottom,1.71,1.31);
          }
        }else if(gallery(s)&&s%8===0){
          // Bent caps sit directly below both longitudinal stringers.
          if(v===1)beam(oak,p(-1.18,-.77),p(1.18,-.77),.36);
          beam(oak,p(v*.82,-.77),line.track(s,lane,v*1.34,-54),.34);
          beam(wood,p(v*.82,-1),line.track(s,lane,-v*.92,-7),.22);
        }else if(!gallery(s)&&s>0&&s%12===0&&s<R.station-44){
          beam(oak,p(v*.8,-.53),line.track(s,lane,v*1.72,-44),.47);
          beam(wood,p(v*.86,-1),line.track(s,lane,-v*1.13,-9),.23);
          if(v===1)beam(oak,p(-1.16,-.76),p(1.16,-.76),.38);
          if(s>=1740&&s<1860&&R.rails(s+12).includes(lane)&&R.rails(s+11).includes(lane)){
            // Longitudinal braces stay on their own branch, below the
            // running line. Leave the broken through road open.
            for(const y of [-2,-12]){
              const u=v*(.79-y*.021);
              beam(wood,line.track(s,lane,u,y),line.track(s+12,lane,u+v*.2,y-9),.31,.31,false,y<-9?square:undefined);
              beam(oak,line.track(s,lane,u+v*.2,y-9),line.track(s+12,lane,u,y),.31,.31,false,y<-9?square:undefined);
              beam(oak,line.track(s,lane,u+v*.2,y-9),line.track(s+12,lane,u+v*.2,y-9),.28,.28,false,y<-9?square:undefined);
            }
          }
          // Trestle girts between the legs, well below the deck.
          if(v===1&&R.aperture(s)>.3)for(const [y,w] of [[-9.5,1.02],[-21,1.27]])if(!depth||depth>-y-2||lane===1)
            beam(wood,line.track(s,lane,-w,y),line.track(s,lane,w,y),.2);
        }
        if(lamps&&
            (s<R.convoy.from||s>=R.convoy.clear||v!==R.convoy.side)){
          beam(wood,p(v*.61,-.52),p(v*1.48,-.52),.215);
          beam(iron,p(v*1.44,-.52),p(v*1.44,.94),.136);
          lamp(p(v*1.44,1.13),.74);
        }
      }
    }
  }
  const inside=s=>s>=from&&s<to;
  // Wick up the existing lamps on the racked side and just under the
  // lintel. The light is baked into the actual obstruction (including
  // cross-sector spill). No extra point lights, markers or animation.
  const brighten=i=>{
    for(;i<b.lamps.length;i++)b.lamps[i].k*=1.55;
  };
  for(const e of R.booms){
    if(!inside(e.at))continue;
    const first=b.lamps.length;
    racked(b,(x,y,z=0)=>line.bed(e.at+z,0)(e.side*x,y),kit,{seed:e.at,variant:R.booms.indexOf(e)%3,
      deep:undermined(R,e.at),single:e.at>=R.convoy.from&&e.at<R.convoy.to});
    brighten(first);
  }
  for(const [n,e] of R.beams.entries()){
    const first=b.lamps.length;
    if(inside(e.at))crossbeam(b,(x,y,z=0)=>line.bed(e.at+z,0)(x,y),kit,
      {seed:e.at,variant:n%3,deep:undermined(R,e.at)});
    brighten(first);
    for(const [d,x] of [[-18,1.82],[-9,1.7]])if(inside(e.at+d))
      for(const v of [-1,1])approachPost(b,(x,y,z=0)=>line.bed(e.at+d+z,0)(x,y),v,x);
  }
  for(const e of R.boarders){
    if(e.seat!=null)continue;
    const v=e.side,lane=R.boardingLane(e),s=e.at-R.ledge;
    if(!inside(s))continue;
    launchGallery(R,line,b,e);
  }
  worksFootings(R,line,b,inside);
  for(const s of [2248,2284,2438])if(inside(s))compressor(R,line,b,s);
  // The high pocket is physically in the next sector, up the siding.
  if(inside(2794))incline(b,yardFrame(R,line,yards.find(q=>q.kind==='headframe')));
  if(inside(1796))viaduct(R,line,b);
  if(inside(tram.s))tramDock(R,line,b);
  for(const site of yards)if(inside(site.s)&&site.s<R.station-180)yard(R,line,b,site);
}
export function sector(R,line,from){
  const b=batch(),to=from+sectorSize;
  build(R,line,b,from,to);
  // Lanterns just past either seam keep the baked pools continuous.
  const edge=batch(true);
  build(R,line,edge,from-12,from);
  build(R,line,edge,to,to+12);
  return bake(b,edge.lamps,skylights(R,line,from-40,to+40));
}
export function terminus(stop){
  const b=batch(),{beam,box,lamp,wheel}=b,p=(x,y,z)=>({x,y:y+.54,z});
  box(dark,p(13,-1,0),24,1.96,36);
  for(let z=-17.75;z<=17.75;z+=.5){
    box(z%2>.5?wood:0xaf7146,p(13,-.1,z),24,.2,.48);
    if((z+.25)%1===0)box(flame,p(1.31,.018,z),.42,.03,.73,true);
  }
  for(const x of [1.88,12.92,24.1])box(oak,p(x,.012,0),.18,.024,36);
  for(const z of [-18,18]){
    for(const y of [.42,.95])beam(iron,p(1,y,z),p(25,y,z),.105);
    for(let x=1;x<=25;x+=4)box(oak,p(x,.56,z),.26,1.2,.26);
  }
  for(const x of [1,25]){
    for(let z=-18;z<=18;z+=3){
      if(x===1&&z===0)continue;
      box(iron,p(x,.53,z),.2,1.16,.2);
      if(z<18&&(x!==1||z!==-3))beam(wood,p(x,.91,z),p(x,.91,z+3),.13);
      if(z%6===0)lamp(p(x,1.28,z),.76);
    }
  }
  // A clear span over the walking surface. All headframes, ore bins
  // and the winding drum are behind the edge rails.
  for(const z of [-19,19]){
    for(const x of [2,23]){
      box(oak,p(x,4,z),.65,10,.7);
      for(const y of [1.6,6.6,8.5])box(iron,p(x,y,z),.75,.35,.8);
      beam(wood,p(x,6,z),p(x===2?5:20,9,z),.36);
    }
    beam(wood,p(1,9,z),p(24,9,z),.55);
    for(const x of [5,12,19]){
      beam(iron,p(x,9,z),p(x,6,z),.08);
      lamp(p(x,5.9,z),1.8);
    }
  }
  for(const x of [3,13,22]){
    beam(oak,p(x,9,20),p(x,9,-20),.4);
    for(let z=-14;z<=14;z+=7){
      beam(iron,p(x,9,z),p(x,7.8,z),.07);
      lamp(p(x,7.68,z),1.45);
    }
  }
  for(const v of [-1,1])beam(0x87362e,p(13+v*5.8,10.22,-21),p(13+v*5.8,10.22,21),12,.33);
  for(let z=-21;z<21;z+=2)box(z%4===-1?0x9a3130:0xcb573b,p(1.28,9.62,z),.16,1,1.97);
  for(const z of [-13,-6,6,13]){
    box(oak,p(28,1.6,z),4,4,5);
    for(const h of [1,3.4])box(iron,p(28,h,z),4.25,.29,5.18);
    for(let i=-2;i<=2;i++)box(flame,p(27,3.73+.5*cos(i),z+i*.81),1,.79,.72,true);
  }
  wheel(p(27,5,0),4.8,.37,24);
  for(const z of [-9,9]){
    box(oak,p(-8,3,z),.73,15,.73);
    beam(wood,p(-8,7,z),p(-3,11,z),.38);
    beam(iron,p(-8,11,z),p(-1,11,z),.37);
    beam(iron,p(-3,11,z),p(-3,4,z),.09);
    box(oak,p(-3,3.7,z),1.75,1.21,1.6);
    box(flame,p(-3,4.43,z),1.44,.27,1.33,true);
  }
  // Return signal at the only break in the railing.
  beam(iron,p(.89,-.1,-2.87),p(.89,2.55,-2.87),.17);
  lamp(p(.89,2.53,-2.87),1.22);
  const turn=(a,i,t=true)=>{
    const x=a[i];
    a[i]=(t?stop.x:0)+a[i+2];if(t)a[i+1]+=stop.y;a[i+2]=(t?stop.z:0)-x;
  };
  for(const {p,n} of b.layers){
    for(let i=0;i<p.length;i+=3)turn(p,i);
    for(let i=0;i<n.length;i+=3)turn(n,i,false);
  }
  for(let i=0;i<b.halo.p.length;i+=3)turn(b.halo.p,i);
  for(const l of b.lamps){const x=l.x;l.x=stop.x+l.z;l.y+=stop.y;l.z=stop.z-x}
  return bake(b);
}
// Bounded source checks (see tests/minecart-art.test.mjs). Not used at runtime.
export const probe={drift,outcrops,ballast,worksFootings,terraces,terraceRow,section,adit,profile,ring,RES,AXIS,rock,workings,loading,setFrame,rift,gorge,snowShed,launchGallery,yard,tramDock};
