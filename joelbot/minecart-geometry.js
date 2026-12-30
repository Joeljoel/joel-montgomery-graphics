// CPU-only mesh builder for the West drift ride.
// Every rail, lip, bar, ledge, window and clearance datum is the v1573 value.
// This pass changes surfaces only: shared-vertex stratified rock grown
// outward from the v1573 wall, bevelled grained timber with end grain,
// riveted iron, caged lanterns, baked lantern/skylight bounce and a small
// additive glow layer. A sector is still a bounded set of indexed draws:
// PBR matte, unlit paint and (only where present) additive glow.
const {sin,cos,hypot,PI,abs,floor,sqrt,min,max}=Math;
const oak=0x835c41,wood=0xa7794f,dark=0x472d32,iron=0x344052,steel=0xb8c8d6,
  flame=0xffbe49,blue=0x53ffe3,red=0xff4935,ink=0x172136;
// Surface classes read by the shared matte shader (attribute `kind`).
export const KIND={rock:0,wood:1,iron:2,steel:3,grain:4};
const ROCK=0,WOOD=1,IRON=2,STEEL=3,GRAIN=4,WATER=5;
const woods=new Set([oak,wood,dark,0xaf7146]),irons=new Set([iron,ink]);
const kindOf=c=>woods.has(c)?WOOD:irons.has(c)?IRON:c===steel?STEEL:[0x52afd2,0x7de2ff,0x197696,0xbcecff,0x65b8d4].includes(c)?WATER:ROCK;
const add=(a,x,y,z)=>({x:a.x+x,y:a.y+y,z:a.z+z});
const clamp01=x=>x<0?0:x>1?1:x;
const smooth=(a,b,x)=>{const t=clamp01((x-a)/(b-a));return t*t*(3-2*t)};
const lerp=(a,b,t)=>a+(b-a)*t;
const fract=x=>x-floor(x);
// Integer hash and value noise: identical on every engine, continuous in
// world space, so neighbouring sectors always agree along their seam.
function hash(x,y,z){
  let h=Math.imul(floor(x)|0,0x27d4eb2d)^Math.imul(floor(y)|0,0x165667b1)^Math.imul(floor(z)|0,0x2f6d9b5);
  h=Math.imul(h^(h>>>15),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35);
  return ((h^(h>>>16))>>>0)/4294967296;
}
function noise(x,y,z){
  const X=floor(x),Y=floor(y),Z=floor(z),fx=x-X,fy=y-Y,fz=z-Z;
  const u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),w=fz*fz*(3-2*fz),h=(i,j,k)=>hash(X+i,Y+j,Z+k);
  return lerp(lerp(lerp(h(0,0,0),h(1,0,0),u),lerp(h(0,1,0),h(1,1,0),u),v),
    lerp(lerp(h(0,0,1),h(1,0,1),u),lerp(h(0,1,1),h(1,1,1),u),v),w);
}
const fbm=(x,y,z)=>.62*noise(x,y,z)+.38*noise(2.03*x+17.1,2.03*y+3.7,2.03*z+9.2);
// sRGB hex blend, quantised so the view's colour cache stays small.
function mixHex(a,b,t){
  t=clamp01(t);
  const r=lerp(a>>16&255,b>>16&255,t),g=lerp(a>>8&255,b>>8&255,t),c=lerp(a&255,b&255,t);
  return (r&254)<<16|(g&254)<<8|(c&254);
}
// Linear light colours for the bake.
const warm=[1,.46,.15],cool=[.3,.52,1];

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
  // Additive glows: centre, colour (linear) and view-plane corner/radius.
  const halo={p:[],c:[],q:[],i:[]},lamps=[];
  function quad(color,a,b,c,d,lit=false,o){
    if(dry)return;
    const out=layers[+lit],i=out.p.length/3;
    // The diagonal cross product survives the collapsed quads used for fans.
    const ex=c.x-a.x,ey=c.y-a.y,ez=c.z-a.z,fx=d.x-b.x,fy=d.y-b.y,fz=d.z-b.z;
    const nx=ey*fz-ez*fy,ny=ez*fx-ex*fz,nz=ex*fy-ey*fx,l=hypot(nx,ny,nz)||1;
    const n=[nx/l,ny/l,nz/l],kind=o?.kind??kindOf(color),shade=o?.shade??1,uv=o?.uv;
    const q=[a,b,c,d];
    for(let j=0;j<4;j++)push(out,q[j],color,n,shade,uv?uv[2*j]:0,uv?uv[2*j+1]:0,kind);
    out.i.push(i,i+1,i+2,i,i+2,i+3);
  }
  // Same cross-section frame as v1573. Timber and iron of any size gets a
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
    ring(f,false);ring(g,true);
    let around=seed2*3.3;
    for(let j=0;j<m;j++){
      const k=(j+1)%m,next=around+hypot(section[k][0]-section[j][0],section[k][1]-section[j][1]);
      quad(color,f[j],g[j],g[k],f[k],lit,opt([u0,around,u1,around,u1,next,u0,next]));
      around=next;
    }
  }
  function box(color,p,w,h,d,lit=false,o){beam(color,add(p,0,0,-d/2),add(p,0,0,d/2),w,h,lit,o)}
  function rivet(p,s=.034){box(iron,p,s,s,s,false,{kind:STEEL,shade:.72})}
  function glowAt(p,r,col){
    if(dry)return;
    const i=halo.p.length/3;
    for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      halo.p.push(p.x,p.y,p.z);halo.q.push(x*r,y*r,r);halo.c.push(col[0],col[1],col[2]);
    }
    halo.i.push(i,i+1,i+2,i,i+2,i+3);
  }
  // World-fixed additive sheet (light shafts): a,b top, c,d bottom.
  function sheet(a,b,c,d,top,bottom){
    if(dry)return;
    const i=halo.p.length/3;
    for(const [q,col,u,v] of [[a,top,-1,1],[b,top,1,1],[c,bottom,1,0],[d,bottom,-1,0]]){
      halo.p.push(q.x,q.y,q.z);halo.q.push(u,v,-1);halo.c.push(col[0],col[1],col[2]);
    }
    halo.i.push(i,i+1,i+2,i,i+2,i+3);
  }
  // Caged mine lantern centred on the v1573 lamp point, same footprint.
  function lamp(p,k=1,glow=true){
    lamps.push({x:p.x,y:p.y,z:p.z,k});
    if(dry)return;
    const P=(x,y,z)=>add(p,x*k,y*k,z*k);
    box(iron,P(0,.3,0),.36*k,.07*k,.36*k);
    box(iron,P(0,.37,0),.15*k,.08*k,.15*k);
    box(iron,P(0,-.27,0),.31*k,.08*k,.31*k);
    for(const x of [-.135,.135])for(const z of [-.135,.135])beam(iron,P(x,-.25,z),P(x,.28,z),.035*k);
    for(const x of [-.1,.1])beam(iron,P(x,.4,0),P(0,.52,0),.025*k);
    box(flame,p,.23*k,.45*k,.23*k,true);
    if(glow)glowAt(p,.36+.44*k,[.33,.18,.065]);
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
  // Shared-vertex surface with smooth normals for rock masses. rows[r][c]
  // are world points; centre(r) is the axis the normals face away from.
  function grid(rows,{centre,tone,closed=true}){
    if(dry)return;
    const out=layers[0],base=out.p.length/3,R=rows.length,C=rows[0].length;
    for(let r=0;r<R;r++){
      const A=rows[min(R-1,r+1)],B=rows[max(0,r-1)],o=centre(r);
      for(let c=0;c<C;c++){
        const q=rows[r][c],E=rows[r][closed?(c+1)%C:min(C-1,c+1)],F=rows[r][closed?(c+C-1)%C:max(0,c-1)];
        const n=normal(A[c].x-B[c].x,A[c].y-B[c].y,A[c].z-B[c].z,E.x-F.x,E.y-F.y,E.z-F.z,q,o,false);
        const [hex,shade]=tone(r,c,q);
        push(out,q,hex,n,shade,0,0,ROCK,1);
      }
    }
    for(let r=0;r+1<R;r++)for(let c=0;c<(closed?C:C-1);c++){
      const i=base+r*C+c,j=base+r*C+(c+1)%C;
      out.i.push(i,j,j+C,i,j+C,i+C);
    }
  }
  return {layers,halo,lamps,dry,quad,beam,box,lamp,wheel,rivet,glowAt,sheet,grid};
}
// Bake lantern pools and cavern skylight into a per-vertex glow (linear).
// Grid/rock vertices use their oriented normal; thin faces light both sides.
function bake(b,more=[],skies=[]){
  const L=b.layers[0],n=L.p.length/3,g=new Float32Array(n*3),lights=[];
  for(const l of [...b.lamps,...more])
    lights.push({x:l.x,y:l.y,z:l.z,r2:(6+2.6*l.k)**2,i:1.2*l.k,c:warm,soft:false});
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
      const t=1-d2/l.r2,e=l.i*t*t*ndl*(l.soft?1:1/(1+.2*d2));
      r+=l.c[0]*e;gg+=l.c[1]*e;bb+=l.c[2]*e;
    }
    g[3*v]=r;g[3*v+1]=gg;g[3*v+2]=bb;
  }
  L.g=g;
  return b;
}
// Stratified sandstone column. Standing hoodoos taper upward with bedded
// drums; hanging ones are wide at the roof and narrow to a drip point.
function spire(b,at,x,low,high,r,seed,hang=false){
  const n=9,H=high-low,count=max(4,Math.ceil(H/3.1)),rows=[],axis=[];
  for(let i=0;i<=count;i++){
    const t=i/count,y=low+H*t,row=[];
    const taper=hang?.12+.88*t**.75:1-.6*t**1.3;
    for(let j=0;j<n;j++){
      const a=2*PI*j/n+.32*seed;
      const bed=.13*sqrt(max(0,sin(PI*fract(y/3.1+.35*noise(seed,j*.45,0)))));
      const rr=r*taper*(1+.24*(noise(seed*1.7,y*.33,j*.71)-.5)+bed);
      row.push(at(x+rr*cos(a),y,rr*sin(a)));
    }
    rows.push(row);axis.push(at(x,y,0));
  }
  const tip=at(x,hang?low-.8:high+.5,0);
  if(hang){rows.unshift(rows[0].map(()=>tip));axis.unshift(tip)}
  else{rows.push(rows[0].map(()=>tip));axis.push(tip)}
  b.grid(rows,{centre:r=>axis[r],tone:(r,c,q)=>{
    const band=.46+.29*sin(.95*q.y+.109*q.x-.063*q.z)+.18*sin(.37*q.y-.18*q.x+.07*q.z);
    const t=clamp01((hang?r-1:r)/count);
    return [mixHex(0x8d4433,0xcd7f51,band),
      (hang?.62+.2*t:.42+.5*smooth(0,.4,t))*(.86+.28*fbm(q.x*.5,q.y*.5,q.z*.5))];
  }});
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
  return 5.2*windowAt(R,s,868,928)+3.6*windowAt(R,s,1140,1220)+
    1.4*windowAt(R,s,1544,1604)+3*windowAt(R,s,1672,1716);
}
// Cool/warm rhythm for the view grade: open caverns and the two side
// windows read cool, timbered bores warm, the lights-out run dark.
export function atmosphere(R,s){
  const win=max(windowAt(R,s,1100,1176),windowAt(R,s,1280,1356));
  return {open:max(R.aperture(s),.78*win),dark:R.ease((s-1352)/10)*R.ease((1420-s)/10)};
}
// v1573 wall() verbatim, in rail-local (lateral, height) metres.
function profile(R,line,s){
  const k=R.aperture(s),q=R.ease((s-R.approach)/60);
  const close=s>100?1-k:0;
  // In the climbing gallery the ceiling stays tight as the floor drops
  // into a winze. The abutments stand in a real pit, even in the bore.
  let pit=0;
  if(gallery(s))for(const {at,resume} of R.breaks)
    pit=max(pit,R.ease((s-at+26)/20)*R.ease((resume+26-s)/20));
  const lake=windowAt(R,s,1100,1176),rift=windowAt(R,s,1280,1356);
  const w=3.8+31*k+19*q-.48*close,h=5.55+32*k-.85*close+crown(R,s),l=-1.8-31*k-27*pit;
  const floor=lake?R.mix(l,line.point(1180).y-line.point(s).y-21,lake):l-13*rift;
  if(s===4){
    const side=v=>[[v*2.23,-.15],[v*2.23,0],[v*2.23,.6],[v*2.23,2],
      [v*2.23,3.1],[v*1.5,4.2],[v,4.55]];
    return {fixed:true,pts:[...side(-1),[0,4.55],...side(1).reverse()]};
  }
  function side(v){
    const seed=oldMark(s);
    const open=v<0?lake:rift,t=w*v*(1+.055*sin(.17*seed+v));
    const x=t+v*22*open;
    return [[x*.7,floor],[x*.9,floor*.7],[x,floor*.18],[x*.9,h*.28],
      [x,h*.61+9*open],[x*.82,h*.85+10*open],[t*.5,h*(1+.08*cos(seed*.13))+3*open]];
  }
  return {fixed:false,pts:[...side(-1),[0,h*1.12],...side(1).reverse()]};
}
// Each v1573 wall edge becomes RES spans. Points move only outward from
// the bore axis (0, 2.1), so every clearance is at least the v1573 one.
const RES=5,AXIS=2.1;
function ring(R,line,s){
  const {pts,fixed}=profile(R,line,s),n=pts.length,out=[];
  const open=atmosphere(R,s).open;
  const amp=fixed?0:lerp(.42,3.1,open)*R.ease((s-4)/14)*(blackout(s)?.6:1);
  const bed=lerp(1.25,6.2,open);
  for(let j=0;j<n;j++){
    const [x0,y0]=pts[j],[x1,y1]=pts[(j+1)%n];
    for(let i=0;i<RES;i++){
      const t=i/RES,x=lerp(x0,x1,t),y=lerp(y0,y1,t);
      let ox=x,oy=y-AXIS,d=0;
      const ol=hypot(ox,oy)||1;ox/=ol;oy/=ol;
      if(amp){
        const W=line.point(s,x,y);
        const lump=fbm(W.x*.19,W.y*.19,W.z*.19);
        const warp=1.8*fbm(W.x*.031+5.1,0,W.z*.031);
        // Rounded beds with sharp partings: overhanging strata ledges.
        const ledge=sqrt(max(0,sin(PI*fract((W.y+warp*bed)/bed))));
        d=amp*(y<-1.2?.4*lump:.48*ledge+.52*lump);
      }
      const q=line.point(s,x+ox*d,y+oy*d);
      q.lx=x+ox*d;q.ly=y+oy*d;q.bx=x;q.by=y;q.open=open;
      out.push(q);
    }
  }
  return out;
}
// Canyon Passage mineral bands (canyon-ridge rock()) at the portal, oxide
// in the bores, warm stratified walls with cool shadowed depths in caverns.
function tone(R,s,q,lo,hi){
  const grit=.86+.28*fbm(q.x*.7,q.y*.7,q.z*.7);
  if(blackout(s))return [0x18151f,.8*grit];
  const band=.46+.29*sin(.95*q.y+.109*q.x-.063*q.z)+.18*sin(.37*q.y-.18*q.x+.07*q.z);
  const canyon=mixHex(0xbf6e45,0xd28a58,band);
  const bore=mixHex(0x7e3f2f,0xab603f,band);
  const cave=mixHex(0x9a4a35,0xcf8655,band);
  const porch=1-R.ease((s-60)/50);
  let hex=mixHex(mixHex(bore,cave,q.open),canyon,porch);
  hex=mixHex(hex,0x3e3c56,.55*smooth(-3,-24,q.ly)*q.open);
  hex=mixHex(hex,0x2b7394,.72*smooth(-22,-31,q.ly)*q.open);
  const hn=(q.ly-lo)/((hi-lo)||1);
  let shade=(.5+.5*smooth(0,.22,hn))*(1-.26*smooth(.74,1,hn));
  // Seepage stains run straight down the walls.
  shade*=1-.24*smooth(.6,.86,noise(q.x*.55,0,q.z*.55))*smooth(.12,.5,hn);
  return [hex,shade*grit];
}
function rock(R,line,b,from,to){
  const a=max(4,from);
  if(a>to)return;
  let tight=1;
  for(let s=a;s<=to;s+=4)tight=min(tight,R.aperture(s));
  // 2 m rings where the walls are close, 4 m in the caverns. Both share
  // the sector-boundary ring, and normals always use s +/- 1.
  const step=tight<.5?2:4,out=b.layers[0],base=out.p.length/3,stations=[];
  for(let s=a;s<=to;s+=step)stations.push(s);
  let C=0;
  for(const s of stations){
    const row=ring(R,line,s),plus=ring(R,line,s+1),minus=ring(R,line,s-1);
    const centre=line.point(s,0,AXIS);
    C=row.length;
    let lo=Infinity,hi=-Infinity;
    for(const q of row){lo=min(lo,q.ly);hi=max(hi,q.ly)}
    for(let c=0;c<C;c++){
      const q=row[c],A=plus[c],B=minus[c],E=row[(c+1)%C],F=row[(c+C-1)%C];
      const n=normal(A.x-B.x,A.y-B.y,A.z-B.z,E.x-F.x,E.y-F.y,E.z-F.z,q,centre,true);
      const [hex,shade]=tone(R,s,q,lo,hi);
      push(out,q,hex,n,shade,0,0,ROCK,1);
    }
  }
  for(let r=0;r+1<stations.length;r++)for(let c=0;c<C;c++){
    const i=base+r*C+c,j=base+r*C+(c+1)%C;
    out.i.push(i,j,j+C,i,j+C,i+C);
  }
  // Blind end beyond the platform, as in v1573.
  const cap=R.end+96;
  if(cap>=a&&cap<=to&&(cap-a)%step===0){
    const edge=ring(R,line,cap);
    for(let j=1;j<edge.length-1;j++)b.quad(ink,edge[0],edge[j],edge[j+1],edge[0]);
  }
}
// Bracketed lantern: wall arm, short chain, cage. The lamp centre is the
// v1573 lamp point.
function hang(b,p,v,x,y,k,top){
  const lid=y+.52*k;
  b.beam(iron,p(v*(x+.22),top),p(v*x,top),.05,.05);
  b.beam(iron,p(v*x,top),p(v*x,lid),.025,.025);
  b.lamp(p(v*x,y),k);
}
// Board lagging behind the sets in the close bores. Never on a window,
// winze, lights-out run, steel gallery or a raider's ledge side.
function lagged(R,s,v){
  if(s<12||blackout(s)||blackout(s+4)||R.aperture(s+2)>=.25||(s>=724&&s<948))return false;
  if(v<0?s>=1092&&s<=1180:s>=1272&&s<=1360)return false;
  for(const {at,resume} of R.breaks)if(gallery(s)&&s>at-30&&s<resume+30)return false;
  for(const e of R.boarders)if(e.seat==null&&e.side===v&&abs(s+2-(e.at-R.ledge))<12)return false;
  return true;
}
function lagging(R,line,b,s){
  const x0=gallery(s)?2.9:3.04;
  for(const v of [-1,1]){
    if(!lagged(R,s,v))continue;
    for(let i=0;i<4;i++){
      if(hash(s,i,v+5)<.24)continue;
      const y=.95+.62*i,x=v*(x0+.04*hash(s,i,9));
      b.beam(wood,line.point(s,x,y),line.point(s+4,x,y),.06,.27,false,{kind:WOOD,shade:.6+.26*hash(s,i,3)});
    }
  }
}
// Cool skylight columns in the big caverns, off the running line.
function shaftX(R,s){
  if(s<0||s>R.end||R.aperture(s)<.85)return null;
  return (hash(s,1,2)<.5?-1:1)*(10+8*hash(s,3,4));
}
function vista(R,line,b,s){
  if(s%48!==24)return;
  const x=shaftX(R,s);
  if(x==null)return;
  const P=(dx,y,dz)=>line.point(s+dz,x+dx,y),top=34,bottom=-30,w=2.7;
  const hi=[.035,.075,.125],lo=[0,0,0];
  b.sheet(P(-w,top,0),P(w,top,0),P(w,bottom,0),P(-w,bottom,0),hi,lo);
  b.sheet(P(0,top,-w),P(0,top,w),P(0,bottom,w),P(0,bottom,-w),hi,lo);
}
function skylights(R,line,from,to){
  const out=[];
  for(let s=Math.ceil((from-24)/48)*48+24;s<=to;s+=48){
    const x=shaftX(R,s);
    if(x==null)continue;
    const q=line.point(s,x,6);
    out.push({x:q.x,y:q.y,z:q.z,r:38,i:.8,c:cool});
  }
  for(const [s,x,y] of [[1138,-24,-6],[1318,24,-4]])if(s>=from&&s<=to){
    const q=line.point(s,x,y);
    out.push({x:q.x,y:q.y,z:q.z,r:30,i:1,c:cool});
  }
  return out;
}
export function wagon(long=false){
  const b=batch(),{box,beam,wheel,rivet,lamp}=b,P=(x,y,z)=>({x,y,z});
  const l=long?2.48:1;
  box(iron,P(0,.33,0),1.22,.19,1.95*l);
  for(const s of [-1,1]){
    // Sills under the floor, inboard of the wheels.
    box(iron,P(s*.4,.2,0),.11,.1,1.86*l);
    for(const v of [-1,1]){
      wheel(P(s*.61,.26,v*.65*l),.26,.097);
      beam(iron,P(s*.56,.4,v*.81*l),P(s*.71,1.19,v*.95*l),.095);
      for(const t of [.25,.5,.75])rivet(P(s*(.56+.15*t+.05),.4+.79*t,v*(.81+.14*t)*l));
    }
    for(let i=0;i<4;i++){
      box(i%2?wood:oak,P(s*(.59+i*.036),.52+i*.18,0),.095,.17,(1.7+i*.065)*l);
      box(i%2?oak:wood,P(0,.52+i*.18,s*(.83+i*.035)*l),1.15+i*.07,.17,.09);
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
    // End plate. The rear (+Z, toward the chase eye) carries a caged tail lamp.
    box(iron,P(0,.86,s*.985*l),.66,.13,.04);
    if(s>0)lamp(P(0,.8,.96*l+.1),.34,false);
  }
  return bake(b);
}
// Rough sandstone mass in portal coordinates, kept out of the opening.
function boulder(b,P,cx,cy,cz,rx,ry,rz,seed){
  const rows=[],m=9,n=14,sq=v=>Math.sign(v)*abs(v)**.7;
  for(let i=0;i<=m;i++){
    const phi=-PI/2+PI*i/m,row=[];
    for(let j=0;j<n;j++){
      const th=2*PI*j/n;
      let x=cx+rx*sq(cos(phi)*cos(th)),y=cy+ry*sq(sin(phi)),z=cz+rz*sq(cos(phi)*sin(th));
      const f=fract(y/.85+.4*noise(x*.4+seed,0,z*.4));
      const k=1+.1*sqrt(max(0,sin(PI*f)))+.16*(fbm(x*.6+seed,y*.6,z*.6)-.5);
      x=cx+(x-cx)*k;z=cz+(z-cz)*k;
      // The timber opening (|x|<2.22, y<4.58) plus the post faces.
      const ix=2.46-abs(x),iy=4.86-y;
      if(ix>0&&iy>0&&z>-3.9){if(iy<ix)y=4.86;else x=(x<0||x===0&&cx<0?-1:1)*2.46}
      row.push(P(x,y,z));
    }
    rows.push(row);
  }
  b.grid(rows,{centre:()=>P(cx,cy,cz),tone:(r,c,q)=>{
    const band=.46+.29*sin(.95*q.y+.109*q.x-.063*q.z)+.18*sin(.37*q.y-.18*q.x+.07*q.z);
    return [mixHex(0xbf6e45,0xd28a58,band),(.6+.4*smooth(-.2,2.2,q.y))*(.86+.28*fbm(q.x*.8,q.y*.8,q.z*.8))];
  }});
}
export function entrance(){
  const b=batch(),{beam,box,lamp,rivet}=b,P=(x,y,z)=>({x,y,z});
  // In portal coordinates +Z faces out across the dirt. Timber, opening
  // and lamps are the v1573 positions; the rock masses replace the boxes.
  for(const side of [-1,1]){
    boulder(b,P,side*3.75,2.45,-1.75,1.45,3,1.95,side*3);
    boulder(b,P,side*3.45,.75,-1.5,1.45,1.05,1.7,side*5);
    boulder(b,P,side*3.35,5.45,-1.9,1.55,1.4,1.85,side*7);
    box(dark,P(side*2.29,2.17,-1.44),.29,4.51,3.18);
    for(const z of [-2.5,-1.4,0]){
      const x=side*2.24,k=z?.68:1.24;
      box(oak,P(x,2.24,z),.39,4.66,.44);
      beam(wood,P(x,3.09,z),P(side*.98,4.36,z),.35);
      box(iron,P(x,.52,z),.47,.75,.52);
      box(iron,P(x,3.14,z),.44,.28,.51);
      if(side===1)box(wood,P(0,4.48,z),5.6,.5,.55);
      // Chain from the lintel to the lantern bail.
      beam(iron,P(side*1.69,4.23,z+.33),P(side*1.69,3.34+.52*k,z+.33),.03);
      if(!z){
        beam(iron,P(side*1.69,4.3,0),P(side*1.69,4.3,.36),.05);
        for(const y of [.32,.72])for(const dx of [-.13,.13])rivet(P(x+dx,y,.27));
        for(const dx of [-.12,.12])rivet(P(x+dx,3.14,.27));
        box(iron,P(x,4.48,0),.52,.58,.6);
        for(const dx of [-.15,.15])for(const dy of [-.15,.15])rivet(P(x+dx,4.48+dy,.31));
      }
      lamp(P(side*1.69,3.34,z+.33),k);
    }
  }
  boulder(b,P,0,5.85,-1.65,4.7,1.3,1.85,11);
  box(dark,P(0,4.57,-1.49),4.62,.45,3.28);
  box(dark,P(0,4.7,.31),4.44,1.03,.18);
  return bake(b);
}
function stone(b,at,x,low,high,r,seed){spire(b,at,x,low,high,r,seed)}
function timber(R,line,b,s){
  const {beam,quad,rivet}=b,p=(x,y,d=0)=>line.point(s+d,x,y);
  const darkRun=blackout(s),frame=darkRun?ink:s<948?iron:oak;
  const bay=s%8===0,cap=4.68+crown(R,s);
  for(const v of [-1,1]){
    const x=v*2.68;
    // Cap, jambs and continuous ledgers. Leave the ledge launch clear.
    const window=v<0?s>=1112&&s<=1160:s>=1292&&s<=1344;
    if(window){
      beam(iron,p(x,cap),p(x,4.68+crown(R,s+4),4),.29);
      if(s%16||v<0&&Math.abs(s-1145)<6)continue;
      beam(iron,p(x,-48),p(x,cap),.24);
      beam(wood,p(x,cap-1.56),p(v*1.46,cap),.21);
      continue;
    }
    const deep=(s>=1100&&s<=1176)||(s>=1280&&s<=1356);
    beam(frame,p(x,deep?-48:-2),p(x,cap),.25);
    if(bay)beam(darkRun?ink:wood,p(x,cap-1.56),p(v*1.46,cap),.21);
    beam(darkRun?ink:dark,p(x,.62),p(x,.62,4),.2);
    if(!darkRun){
      // Iron collar where the cap seats, a shoe over the cap end, rivets
      // on the face toward the oncoming eye.
      beam(iron,p(x,cap-.66),p(x,cap-.3),.3,.3);
      beam(iron,p(v*2.5,cap),p(v*2.9,cap),.29,.29);
      for(const y of [-.07,.07])rivet(p(v*2.6,cap+y,-.15));
    }
    if(!darkRun&&s%16===(v<0?8:0))hang(b,p,v,2.49,2.87,.73,3.32);
  }
  beam(frame,p(-2.86,cap),p(2.86,cap),.24);
  if(s>=1116&&s<=1156){
    // Level water datum under the falling track, with a sheet of water
    // between the far rock shelf and pool. All faces share sector batches.
    const y=line.point(1180).y-20.8;
    const pool=(x,d)=>({...p(x,0,d),y});
    quad(0x197696,pool(-16,0),pool(2,0),pool(2,4),pool(-16,4),true);
    if(s<1136){
      quad(s%8?0x52afd2:0x7de2ff,p(-15,10),p(-15,10,4),pool(-12,4),pool(-12,0),true);
      beam(steel,p(-15,10),p(-15,10,4),.55);
    }
    if(s%8===0)b.glowAt(pool(-12,2),5,[.04,.09,.13]);
  }
  if(s>=1296&&s<=1340&&s%12===0){
    const a=p(6,-3),c=p(26,-3);
    beam(iron,a,c,.4);
    beam(oak,p(6,-44),a,.5);
    beam(wood,p(6,-9),p(12,-3),.32);
    b.lamp(p(6,-2.6),1.3);
  }
}
function scenery(R,line,b,s){
  const mark=oldMark(s);
  const {beam,lamp,quad}=b,v=(mark/24)%2?-1:1;
  const p=(x,y,z=0)=>line.point(s-z,x,y);
  if(s>100&&R.aperture(s)<.58){
    // Drop shaft, steel climbing gallery, then a bank of closely spaced
    // hoop frames with an ore pipe racing the rider through the last dive.
    const steelwork=mark>710&&mark<1000,shaft=mark>1800;
    const frame=steelwork?iron:oak;
    for(const side of [-1,1]){
      beam(frame,p(side*2.82,-2),p(side*2.82,4.69),.28);
      beam(steelwork?steel:wood,p(side*2.8,3.23),p(side*1.5,4.69),.23);
      beam(iron,p(side*2.82,4.0),p(side*2.82,4.34),.33,.33);
      if(!shaft||side>0)hang(b,p,side,2.56,3.02,.77,3.48);
      if(steelwork||shaft)beam(iron,p(side*2.48,1.05),p(side*2.48,1.05,-8),shaft?.38:.17);
      if(shaft&&side<0)beam(flame,p(-2.48,2),p(-2.48,2,-3),.12,.12,true);
    }
    beam(frame,p(-2.9,4.78),p(2.9,4.78),.24);
  }else if(R.aperture(s)<.58){
    for(const side of [-1,1]){
      beam(oak,p(side*3,-2.4),p(side*3,5.2),.32);
      beam(wood,p(side*3,3.6),p(side*1.6,5.21),.29);
      beam(iron,p(side*3,4.5),p(side*3,4.9),.38,.38);
      beam(iron,p(side*2.62,5.29),p(side*3.2,5.29),.41,.41);
      for(const y of [-.09,.09])b.rivet(p(side*2.85,5.29+y,.21));
      hang(b,p,side,2.71,3.33,.91,4.02);
    }
    beam(oak,p(-3.2,5.29),p(3.2,5.29),.36);
  }else if(mark<2352){
    stone(b,p,24*v,-34,7+9*sin(.06*mark),4+2*cos(mark),mark);
    stone(b,p,17*v,-34,-7,4,mark+1);
    // Drip spires from the vault, far above every jump and chase eye.
    const roof=profile(R,line,s).pts[7][1];
    for(const side of [-1,1]){
      if(hash(mark,side+3,7)>.55)continue;
      spire(b,p,side*(5+9*hash(mark,side+3,8)),roof*.84,roof*1.12,1.6+2*hash(mark,side+3,9),mark*3+side,true);
    }
  }
  // At the fork, the upper line skirts a row of hanging stone hoppers.
  // The lower line actually threads the open legs beneath them.
  if(mark>=1224&&mark<=1272){
    for(const x of [-4,4]){
      beam(iron,p(x,-28),p(x,12),.64);
      beam(wood,p(x,2),p(x*.52,5.7),.48);
      lamp(p(x,3.4),1.16);
      for(const z of [-4,4])beam(oak,p(x,12,z),p(.32*x,6,z*.35),.58);
    }
    beam(dark,p(-4,12),p(4,12),9,1);
    beam(iron,p(-4,5.7),p(4,5.7),1.9,.68);
  }
  // Mill villages above the plunge. Windows follow the bend and give
  // the far face a common scale with the lookout platforms.
  if([240,576,696,1080,1272,1560,2160].includes(mark)){
    const side=mark===1080?1:-1;
    for(const z of [-6,0,6]){
      const h=3.8+2.1*cos(z*.64+mark),x=side*22;
      beam(dark,p(x,-12,z),p(x,h,z),4.8,5.4);
      beam(oak,p(x-3,h,z),p(x+3,h,z),5.8,.54);
      for(const v of [-1,1]){
        beam(wood,p(x+v*2.4,h,z),p(x+v*2.4,h+3.8,z),.31);
        beam(wood,p(x+v*3.1,h+3.65,z),p(x,h+5.63,z),5.75,.32);
        lamp(p(x-side*2.51,h+2.3,z+v*1.52),1.28);
      }
      beam(iron,p(x,h+.33,z-3),p(x,h+.33,z+3),4.8,.21);
    }
  }
  if([120,312,600,1008,1200,1704,2136,2256,2400].includes(mark)){
    // Sheet falls and plunge pool against the far shelf.
    const f=mark===2400?-1:v;
    for(let i=-4;i<=4;i++){
      const x=f*(23+.42*cos(i)),h=14+cos(i*4);
      quad(i%2?0x52afd2:0x65b8d4,p(x,h,i*1.6),p(x,h,i*1.6+1.65),p(x-f*3,-31,i*1.6+2),p(x-f*3,-31,i*1.6));
      beam(0x75bed8,p(x,h,i*1.6),p(x-f*3,-31,i*1.6),.035,.035,false,{kind:WATER});
    }
    beam(0x64353b,p(f*23,14,-9),p(f*23,14,9),4,1);
    // Spray where the sheet meets the pool.
    for(const z of [-5,3])b.glowAt(p(f*20.5,-28,z),7.5,[.05,.1,.15]);
  }
  if([168,336,672,1128,1296,1752,1992,2184].includes(mark)){
    const y=mark===1128?16:(s/24)%2?10:-10;
    for(const z of [-.65,.65])beam(steel,p(-34,y,z),p(34,y,z),.16);
    for(let i=-32;i<=32;i+=2)beam(oak,p(i,y-.25,-1.3),p(i,y-.25,1.3),.39);
    beam(dark,p(-34,y-.65),p(34,y-.65),1.7,.6);
    for(const x of [-24,-12,12,24]){
      beam(oak,p(x,y-.65),p(x,-32),.81);
      for(const side of [-1,1])beam(wood,p(x,y-6),p(x+side*5,y-.72),.42);
      lamp(p(x,y+.5),1.46);
    }
    // Cross-bracing in the outer bays only. The middle bay is the ride's.
    for(const [a,c] of [[-24,-12],[12,24]]){
      beam(wood,p(a,y-3),p(c,y-14),.3);
      beam(wood,p(c,y-3),p(a,y-14),.3);
      beam(wood,p(a,y-14.5),p(c,y-14.5),.34);
    }
  }
}
// One stretch of the ride. Dry batches only collect lamp points.
function build(R,line,b,from,to){
  const {beam,quad,lamp}=b;
  if(!b.dry)rock(R,line,b,from,to);
  // The first closed ring is embedded in the last portal timber.
  // No back plate, track behind the platform or duplicate rail heads.
  for(let s=max(4,from);s<to;s+=4){
    const spacing=s<=100?12:8;
    if(gallery(s))timber(R,line,b,s);
    else if(s%24===0||s%spacing===0&&R.aperture(s)<.25)scenery(R,line,b,s);
    if(!b.dry){lagging(R,line,b,s);vista(R,line,b,s)}
  }
  for(let s=max(-4,from);s<min(R.end,to);s++){
    const e=R.turnout(s);
    const runway=e&&s>=e.at-R.paint&&s<e.at;
    const cut=R.breaks.find(g=>s>=g.at-11&&s<g.resume+9);
    const lanes=R.rails(s);
    if(s>=R.convoy.from&&s<R.convoy.to)lanes.push(2);
    for(const lane of lanes){
      const p=line.bed(s,lane),next=line.bed(s+1,lane);
      const siding=lane===2;
      const code=siding?null:lane&&s<e.at+26?blue:runway||cut?flame:null;
      const broken=runway&&!lane&&e.kind==='gap'&&s>=e.at-13;
      const head=siding?0xd37756:broken?red:lane&&code?blue:
        cut?flame:steel;
      if(cut&&(s===cut.at-1||s===cut.resume)){
        const edge=s===cut.resume?p:next;
        beam(iron,edge(-1.18,-.37),edge(1.18,-.37),.3,.62);
        for(const v of [-1,1]){
          beam(red,edge(v*.94,-.21),edge(v*1.17,-.21),.32,.34,true);
          const foot=edge(v*.85,-.7);
          beam(wood,foot,gallery(s)?add(foot,0,-44,0):edge(v*.85,-17),.51);
          lamp(edge(v*1.38,.31),.8);
        }
      }
      const tie=s<5?-.135:-.2;
      beam(s%2?wood:oak,p(-1,tie),p(1,tie),.32,.17);
      for(const v of [-1,1]){
        const x=.61*v;
        // Sweep just the sides and underside beneath the painted head.
        // Each join reuses the same frame, without two internal end caps.
        // Keep the original portal and closed beam at exposed ends.
        if(s<96||cut||broken||siding&&(s===R.convoy.from||s===R.convoy.to-1)||
            lane===1&&s===e.at-64){
          beam(iron,p(x,-.072),next(x,-.072),.15,.14);
        }else{
          const a=p(x-.07,-.142),b2=p(x+.07,-.142);
          const c=next(x-.07,-.142),d=next(x+.07,-.142);
          quad(iron,a,b2,d,c);
          quad(iron,a,c,next(x-.07,.004),p(x-.07,.004));
          quad(iron,b2,d,next(x+.07,.004),p(x+.07,.004));
        }
        quad(head,p(x-.07,.004),p(x+.07,.004),
          next(x+.07,.004),next(x-.07,.004),true);
        if(s%2===0)beam(dark,p(x,-.44),line.bed(s+2,lane)(x,-.44),.32,.38,false,{flat:true});
        if(code)beam(code,p(v*.71,-.075),p(v*1.1,-.075),.26,.08,true);
        if(broken&&s===e.at-1)
          beam(red,p(x,-.055),next(x,-.055),.19,.15,true);
        if(gallery(s)&&s%8===0){
          // Bent caps sit directly below both longitudinal stringers.
          if(v===1)beam(oak,p(-1.18,-.77),p(1.18,-.77),.36);
          beam(oak,p(v*.82,-.77),line.track(s,lane,v*1.34,-54),.34);
          beam(wood,p(v*.82,-1),line.track(s,lane,-v*.92,-7),.22);
        }else if(!gallery(s)&&s>0&&s%12===0){
          beam(oak,p(v*.8,-.53),line.track(s,lane,v*1.52,-34),.36);
          beam(wood,p(v*.86,-1),line.track(s,lane,-v*1.13,-9),.23);
          // Trestle girts between the legs, well below the deck.
          if(v===1&&R.aperture(s)>.3)for(const [y,w] of [[-9.5,1.02],[-21,1.27]])
            beam(wood,line.track(s,lane,-w,y),line.track(s,lane,w,y),.2);
        }
        if(s%24===0&&!e&&!cut&&!siding&&R.aperture(s)>.6&&s<R.end-28&&
            (s<R.convoy.from||s>=R.convoy.to||v!==R.convoy.side)){
          beam(iron,p(v*1.44,-.44),p(v*1.44,.94),.136);
          lamp(p(v*1.44,1.13),.74);
        }
      }
    }
  }
  const inside=s=>s>=from&&s<to;
  for(const e of R.booms){
    if(!inside(e.at))continue;
    const at=line.bed(e.at,0),p=(x,y)=>at(-e.side*x,y);
    beam(oak,p(2.34,-3),p(2.34,3.1),.4);
    beam(ink,p(.12,2.06),p(2.46,2.06),.48,.83);
    beam(red,p(.12,2.06),p(.4,2.06),.52,.92,true);
    for(let i=0;i<3;i++)beam(red,p(.78+i*.53,2.06),p(.98+i*.53,2.06),.51,.8,true);
    beam(iron,p(2.34,1.7),p(2.34,2.42),.46,.46);
    lamp(p(2.34,3.19),.85);
  }
  for(const e of R.boarders){
    if(e.seat!=null)continue;
    const v=e.side,lane=R.boardingLane(e),s=e.at-R.ledge;
    if(!inside(s))continue;
    const p=(x,y,z=0)=>({...line.track(s-z,lane,v*x),y:line.track(s,lane).y+y});
    beam(oak,p(3.5,gallery(s)?-42:-4),p(3.5,.44),.41);
    if(gallery(s)){
      beam(dark,p(3.5,.25,-1.3),p(3.5,.25,1.3),.26);
      for(const v of [-1,1])beam(wood,p(3.5,-1.3),p(3.5,.24,v*1.16),.18);
    }
    for(let i=-3;i<=3;i++)beam(wood,p(2.39,.43,i*.36),p(4.44,.43,i*.36),.335,.19);
    lamp(p(4.17,.91,1),1.17);
  }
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
export const probe={profile,ring,RES,AXIS};
