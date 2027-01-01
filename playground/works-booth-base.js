// Filter Works machinery hall. The plant base under the glass control booth: its
// east face (x 74, down the hall) and south face (z 4, beside the way in), with
// the rolled corner between them. Room-local coordinates.
//
// View only. The original solids stay behind it. Everything below y 12.5 stays
// within .36 of them; the deck fascia is above head height. Nothing reaches the
// glass, sills or roof of the booth. Same coats, livery band and joint heights
// as works-end-wall.js, and the compressor bank's own material: one static
// opaque draw, no new program, texture, light or shadow caster.
import * as T from './vendor/three.module.min.js';

const coat=(hex,metal,rough)=>({c:new T.Color(hex),m:Math.round(metal*255),r:Math.round(rough*255)});
const gap=coat(0x0e2030,0,.8),plinth=coat(0x1b3346,.1,.55),frame=coat(0x24566a,.05,.42),frameRim=coat(0x2b8494,0,.36),
  lower=coat(0x1f6c7e,0,.4),lowerRim=coat(0x2b8494,0,.36),upper=coat(0x67848f,.08,.46),upperRim=coat(0x8ca6b0,.1,.4),
  web=coat(0x2b4c60,.12,.5),aqua=coat(0x1d9aa6,0,.3),cream=coat(0xf3dfb0,0,.42),
  steel=coat(0xb5c7d1,.82,.36),bright=coat(0xdfe8e8,.9,.27),iron=coat(0x4d6475,.6,.48),throat=coat(0x081622,0,.8),amber=coat(0xffb922,0,.34),brass=coat(0xc2965a,.86,.36),
  // Solar-coated glazing. Opaque, so it sorts and costs like the steel around it.
  glazing=coat(0x3d8296,.62,.13);

const FLOOR=8,EAST=74,SOUTH=4,NORTH=-6,WEST=64.3;
const BAND=[11.77,12.55,13.33],MID=[16.84,17.14],TOP=19.16;
const BACK=.08; // ground plane, just clear of the old painted stripe behind it

const V=(x,y,z)=>new T.Vector3(x,y,z);
// A wall seen face on: a runs along it, y is height, d comes out of it.
const east=Object.assign((a,y,d)=>V(EAST+d,y,a),{dir:(a,y,d)=>V(d,y,a)});
const south=Object.assign((a,y,d)=>V(a,y,SOUTH+d),{dir:(a,y,d)=>V(a,y,d)});
// Both walls as one, unrolled round a quarter bend: a<0 east, a>ARC south.
const R=.25,ARC=.5;
const bend=(a,y,d)=>{
  if(a<=0)return V(EAST+d,y,SOUTH-R+a);
  if(a>=ARC)return V(EAST-R-(a-ARC),y,SOUTH+d);
  const t=a/ARC*Math.PI/2;return V(EAST-R+(R+d)*Math.cos(t),y,SOUTH-R+(R+d)*Math.sin(t));
};
bend.dir=(a,y,d,at=a)=>{
  const t=Math.min(1,Math.max(0,at/ARC))*Math.PI/2,c=Math.cos(t),s=Math.sin(t);
  return V(d*c-a*s,y,d*s+a*c);
};
const BENDS=[0,1,2,3,4,5,6].map(i=>i*ARC/6);

export function worksBoothBase(room,material){
  const pos=[],nor=[],rgb=[],mr=[],ix=[],e=V(0,0,0),q=V(0,0,0),h=V(0,0,0);
  // Painted light: the end wall's floor-to-roof rise, shade gathering under the
  // deck edge, and a soft dark return where the base meets the gallery.
  function lit(p,n){
    const soffit=p.y<19.17?Math.max(0,1-(19.17-p.y)/1.5):0,nook=Math.max(0,1-(p.z-NORTH)/1.6);
    const k=.86+.16*Math.min(1,Math.max(0,(p.y-FLOOR)/11))+.08*n.y;
    return k*(1-.34*soffit*soffit)*(1-.22*nook*nook);
  }
  function vertex(c,p,n,t=1){
    const k=lit(p,n)*t;
    pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);
    for(const v of [c.c.r,c.c.g,c.c.b])rgb.push(Math.min(1,v*k));
    mr.push(c.m,c.r);return pos.length/3-1;
  }
  const at=(v,i)=>v.set(pos[3*i],pos[3*i+1],pos[3*i+2]);
  // Wind each triangle to its own shading normal. Slivers are dropped.
  function tri(a,b,c){
    at(e,a);at(q,b).sub(e);at(h,c).sub(e);q.cross(h);
    if(q.lengthSq()<1e-12)return;
    const s=k=>nor[3*a+k]+nor[3*b+k]+nor[3*c+k];
    if(q.x*s(0)+q.y*s(1)+q.z*s(2)<0)ix.push(a,c,b);else ix.push(a,b,c);
  }
  const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)};
  const normal=(f,at,a,y,d)=>f.dir(a,y,d,at).normalize();

  // Pressed sheet: [inset, out, coat, tint] stations over one round-cornered
  // outline. The coat names the surface arriving at that station.
  function sheet(f,a0,a1,y0,y1,r,steps,front,{rows=1,arcs=3}={}){
    const outline=i=>{
      const k=Math.max(.012,r-i),out=[];
      for(const [cx,cy,s] of [[a1-i-k,y0+i+k,3],[a1-i-k,y1-i-k,0],[a0+i+k,y1-i-k,1],[a0+i+k,y0+i+k,2]])for(let j=0;j<=arcs;j++){
        const t=(s+j/arcs)*Math.PI/2,u=Math.cos(t),v=Math.sin(t);out.push([cx+k*u,cy+k*v,u,v]);
      }
      return out;
    };
    let last=steps[0],ring=outline(last[0]);
    for(const s of steps.slice(1)){
      const next=outline(s[0]),di=s[0]-last[0],dd=s[1]-last[1],l=Math.hypot(di,dd)||1,n=ring.length;
      const row=ring.map(([a,y,u,v],i)=>{
        const N=normal(f,a,u*dd/l,v*dd/l,di/l);
        return [vertex(s[2],f(a,y,last[1]),N,last[3]??1),vertex(s[2],f(next[i][0],next[i][1],s[1]),N,s[3]??1)];
      });
      for(let i=0;i<n;i++){const p=row[i],v=row[(i+1)%n];quad(p[0],v[0],v[1],p[1])}
      ring=next;last=s;
    }
    if(!front)return;
    // The field closes in level strips, so tall sheets keep the painted rise.
    const m=arcs+1,BR=ring.slice(0,m),TR=ring.slice(m,2*m),TL=ring.slice(2*m,3*m).reverse(),BL=ring.slice(3*m).reverse();
    const levels=BR.map((p,j)=>[BL[j][0],p[0],p[1]]);
    for(let j=1;j<rows;j++)levels.push([BL[arcs][0],BR[arcs][0],BR[arcs][1]+(TR[0][1]-BR[arcs][1])*j/rows]);
    TR.forEach((p,j)=>levels.push([TL[j][0],p[0],p[1]]));
    let p;for(const [a,b,y] of levels){
      const v=[a,b].map(x=>vertex(front,f(x,y,last[1]),normal(f,x,0,0,1),last[3]??1));
      if(p)quad(p[0],p[1],v[1],v[0]);p=v;
    }
  }
  // Rolled section [y, out, coat, tint] run through the given stations. A
  // mitre of 1 carries that end round an outside corner by its own depth.
  function rail(f,along,section,{smooth=false,caps=[0,0],mitre=[0,0]}={}){
    const S=section.length-1,E=along.length-1,ns=[];
    for(let i=0;i<S;i++){const dy=section[i+1][0]-section[i][0],dd=section[i+1][1]-section[i][1],l=Math.hypot(dy,dd);ns.push([-dd/l,dy/l])}
    const mean=(p,o)=>smooth&&o?[(p[0]+o[0])/2,(p[1]+o[1])/2]:p;
    const reach=(j,d)=>along[j]-(j===0?mitre[0]*d:0)+(j===E?mitre[1]*d:0);
    for(let i=0;i<S;i++){
      const ends=[[section[i],mean(ns[i],ns[i-1])],[section[i+1],mean(ns[i],ns[i+1])]];let p;
      for(let j=0;j<=E;j++){
        const v=ends.map(([s,n])=>{const a=reach(j,s[1]);return vertex(section[i+1][2],f(a,s[0],s[1]),normal(f,a,0,n[0],n[1]),s[3]??1)});
        if(p)quad(p[0],v[0],v[1],p[1]);p=v;
      }
    }
    for(const [j,n] of [[0,-1],[E,1]])if(caps[j?1:0])for(let i=0;i<S;i++){
      const s=section[i],t=section[i+1];if(Math.abs(s[0]-t[0])<1e-6)continue;
      quad(...[[s[0],0],[s[0],s[1]],[t[0],t[1]],[t[0],0]].map(([y,d])=>vertex(t[2],f(along[j],y,d),normal(f,along[j],n,0,0),.9)));
    }
  }
  // Upright of constant plan [a, out, coat, tint], in level lifts.
  function post(f,plan,y0,y1,rows=4){
    for(let i=1;i<plan.length;i++){
      const s=plan[i-1],t=plan[i],da=t[0]-s[0],dd=t[1]-s[1],l=Math.hypot(da,dd);let p;
      for(let j=0;j<=rows;j++){
        const y=y0+(y1-y0)*j/rows,v=[s,t].map(k=>vertex(t[2],f(k[0],y,k[1]),normal(f,k[0],-dd/l,0,da/l),k[3]??1));
        if(p)quad(p[0],v[0],v[1],p[1]);p=v;
      }
    }
  }
  // Turned part about an axis: [radius, station, coat, tint]. arc trims a pipe
  // to the side that can be seen, measured from the wall normal.
  function turned(o,axis,out,steps,{n=16,arc=Math.PI,dome=false}={}){
    const b=V(0,0,0).crossVectors(axis,out),slope=[];
    for(let i=1;i<steps.length;i++){const dr=steps[i][0]-steps[i-1][0],ds=steps[i][1]-steps[i-1][1],l=Math.hypot(dr,ds);slope.push([ds/l,-dr/l])}
    const mix=(a,c)=>dome&&c?[(a[0]+c[0])/2,(a[1]+c[1])/2]:a;
    for(let i=1;i<steps.length;i++){
      const ends=[[steps[i-1],mix(slope[i-1],slope[i-2])],[steps[i],mix(slope[i-1],slope[i])]];let p;
      for(let j=0;j<=n;j++){
        const t=arc*(2*j/n-1),u=out.clone().multiplyScalar(Math.cos(t)).addScaledVector(b,Math.sin(t));
        const v=ends.map(([[r,z,,k],N])=>vertex(steps[i][2],o.clone().addScaledVector(axis,z).addScaledVector(u,r),
          u.clone().multiplyScalar(N[0]).addScaledVector(axis,N[1]).normalize(),k??1));
        if(p)quad(p[0],v[0],v[1],p[1]);p=v;
      }
    }
  }
  // Domed fixing.
  const bolt=(f,a,y,d,r=.085)=>turned(f(a,y,d),f.dir(0,0,1,a),V(0,1,0),[[r,0,iron,.8],[r*.8,.04,steel],[.001,.058,steel]],{n:7,dome:true});

  const tray=(f,a,b,y0,y1,c,rim,rows=1)=>
    sheet(f,a,b,y0,y1,.17,[[0,BACK,rim,.45],[0,.12,rim,.8],[.045,.17,rim],[.27,.17,c],[.33,.115,rim,.72]],c,{rows});
  // Rounded frame with folded blades, for the switchroom's ventilation.
  function register(f,a,b,y0,y1){
    sheet(f,a,b,y0,y1,.2,[[0,BACK,frame,.5],[0,.24,frame],[.045,.3,steel],[.17,.3,frame],[.22,.1,iron,.4]],throat);
    const n=Math.max(4,Math.round((y1-y0-.5)/.27)),p=(y1-y0-.5)/n;
    for(let j=0;j<n;j++){
      const y=y0+.25+p*j;
      rail(f,[a+.2,b-.2],[[y+.04*p,.19,iron,.75],[y+.16*p,.255,bright],[y+.34*p,.255,upperRim],[y+.98*p,.11,upper,.62]]);
    }
  }
  // Clerestory light: gasketed glazing in a rolled steel frame.
  function light(f,a,b,y0,y1){
    sheet(f,a,b,y0,y1,.3,[[0,BACK,frame,.5],[0,.24,frame],[.05,.3,steel],[.14,.3,frame],[.17,.26,iron,.6],[.2,.14,throat,.7]],glazing,{rows:3,arcs:4});
    const m=(a+b)/2;
    post(f,[[m-.05,.14,frame,.6],[m-.05,.24,frame],[m-.02,.27,steel],[m+.02,.27,steel],[m+.05,.24,frame],[m+.05,.14,frame,.6]],y0+.19,y1-.19,1);
  }

  // East: two panel bays either side of the service riser. South: three bays.
  const CE=SOUTH-R-.9,CS=EAST-R-.9; // where the corner column's flanges stop
  const NE=[NORTH+.02,-5.2],WS=[WEST,65.35];
  const M=[-2.45,.25],S1=WS[1]+(CS-WS[1])/3,S2=WS[1]+(CS-WS[1])*2/3;
  const stops=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);

  // Dark ground behind every joint.
  post(east,[[NORTH+.02,BACK,gap],[CE+.1,BACK,gap]],FLOOR,TOP,2);
  post(south,[[WEST+.1,BACK,gap],[CS+.1,BACK,gap]],FLOOR,TOP,2);

  const fit=(f,l,r,head)=>{
    const a=l+.2,b=r-.2;
    tray(f,a,b,9.1,BAND[0]-.05,lower,lowerRim);
    tray(f,a,b,BAND[2]+.08,MID[0]-.06,upper,upperRim,3);
    head(f,a,b,MID[1]+.06,TOP-.1);
  };
  const plain=(f,a,b,y0,y1)=>tray(f,a,b,y0,y1,upper,upperRim,2);
  fit(east,NE[1]-.16,M[0],light);fit(east,M[1],CE+.16,light);
  fit(south,WS[1]-.16,S1,plain);fit(south,S1,S2,register);fit(south,S2,CS+.16,plain);

  // Secondary posts, broken by the band and carried past the mid rail.
  for(const [f,m] of [[east,M[0]],[east,M[1]],[south,S1],[south,S2]])for(const [y0,y1,rows] of [[9,BAND[0],1],[BAND[2],TOP,4]])
    post(f,[[m-.15,BACK,frame,.6],[m-.15,.18,frame],[m-.1,.23,frameRim],[m+.1,.23,frame],[m+.15,.18,frameRim],[m+.15,BACK,frame,.6]],y0,y1,rows);

  for(const [f,a,b] of [[east,NE[1],CE],[south,WS[1],CS]]){
    const run=stops(a,b,4);
    rail(f,run,[[FLOOR,.27,plinth,.7],[FLOOR+.86,.27,plinth],[FLOOR+.95,.2,steel],[FLOOR+1,BACK,iron,.7]]);
  }
  for(const [f,a,b] of [[east,NE[1],M[0]-.15],[east,M[1]+.15,CE],[south,WS[1],S1-.15],[south,S1+.15,S2-.15],[south,S2+.15,CS]])
    rail(f,[a,b],[[MID[0],BACK,iron,.6],[MID[0]+.02,.18,frame,.8],[MID[0]+.07,.22,steel],[MID[1]-.07,.22,frameRim],[MID[1]-.02,.18,frame],[MID[1],BACK,iron,.7]]);

  // The livery at its old height, now one continuous rolled fender and enamel
  // fascia. It closes on the end columns and wraps the corner without a break.
  function livery(f,run,lift,caps){
    const roll=[];for(let j=0;j<=6;j++){const t=-Math.PI/2+j*Math.PI/6;roll.push([12.15+.36*Math.sin(t),lift+.12+.17*Math.cos(t),aqua,1.12])}
    rail(f,run,[[BAND[0]+.01,BACK,iron,.6],...roll,[BAND[1]-.03,lift+.06,iron,.6]],{smooth:true,caps});
    rail(f,run,[[BAND[1]-.03,lift+.06,iron,.6],[BAND[1]+.02,lift+.2,cream],[BAND[1]+.07,lift+.25,cream,1.12],[BAND[2]-.1,lift+.25,cream,1.12],[BAND[2]-.05,lift+.22,steel],[BAND[2],BACK,iron,.7]],{caps});
  }
  livery(east,stops(NE[1]-.1,CE+.05,4),0,[0,0]);
  livery(south,stops(WS[1]-.1,CS+.05,4),0,[0,0]);

  // Rolled corner column: a full round nose between two recessed webs.
  const L=-.9,K=ARC+.9,flange=(a,s)=>[[a,BACK,frame,.6],[a,.2,frame],[a+s*.05,.27,frameRim],[a+s*.1,.3,frame],[a+s*.28,.3,frame],[a+s*.33,.19,iron,.55]];
  const near=flange(L,1),far=flange(K,-1);
  // Mirrored plan: a station carries the coat of the surface arriving at it.
  const flip=far.map((s,i)=>[s[0],s[1],far[i+1]?.[2]??web,s[3]??1]).reverse();
  // Column shafts break at the livery, which closes on the wall between them.
  const shaft=(f,plan)=>{post(f,plan,FLOOR+.02,BAND[0]+.02,2);post(f,plan,BAND[2]-.02,TOP,4)};
  shaft(bend,[...near,[-.14,.19,web],[-.09,.3,iron,.7],...BENDS.map(a=>[a,.3,frame]),[ARC+.09,.3,frame],[ARC+.14,.19,iron,.55],...flip]);
  const round=[L-.02,-.45,...BENDS,ARC+.45,K+.02];
  livery(bend,round,.07,[1,1]);
  const shoe=[[FLOOR,.34,amber,.95],[FLOOR+.44,.34,amber,1.12],[FLOOR+.5,.3,amber,1.12],[FLOOR+.5,BACK,iron]];
  rail(bend,[L-.03,-.45,...BENDS,ARC+.45,K+.03],shoe,{caps:[1,1]});
  // One pressed splice collar holds the nose at the mid rail.
  const y=(MID[0]+MID[1])/2;
  rail(bend,round,[[y-.45,.28,iron,.6],[y-.43,.34,steel],[y-.38,.36,frameRim],[y+.38,.36,frameRim],[y+.43,.34,steel],[y+.45,.28,iron,.7]],{caps:[1,1]});
  for(const a of [-.7,-.25,ARC+.25,ARC+.7])for(const v of [-.24,.24])bolt(bend,a,y+v,.36);

  // End columns, on the gallery return and over the cut edge of the passage lining.
  for(const [f,[a,b],caps] of [[east,NE,[0,1]],[south,WS,[1,1]]]){
    shaft(f,[...[[a,0,frame,.6],[a,.2,frame],[a+.05,.27,frameRim],[a+.1,.3,frame],[a+.26,.3,frame],[a+.31,.19,iron,.55]],
      [b-.31,.19,web],[b-.26,.3,iron,.55],[b-.1,.3,frame],[b-.05,.27,frame],[b,.2,frameRim],[b,BACK,frame,.6]]);
    livery(f,[a-.02,b+.02],.07,caps);
    rail(f,[a-.03,b+.03],shoe,{caps});
    sheet(f,a+.05,b-.05,y-.45,y+.45,.09,[[0,.28,iron,.7],[0,.33,steel],[.03,.35,steel]],frameRim);
    for(const u of [a+.2,b-.2])for(const v of [-.24,.24])bolt(f,u,y+v,.35);
  }

  // Deck edge: one deep rolled channel over the old floor beams, mitred at the
  // corner and stopping under the sill plate.
  const edge=[[TOP,BACK,gap,.6],[TOP,.38,frame,.62],[TOP+.05,.46,steel,.9],[TOP+.19,.46,frameRim],[TOP+.24,.41,frame],
    [TOP+.58,.41,web],[TOP+.63,.46,frame,.85],[TOP+.77,.46,frame],[TOP+.82,.42,steel],[TOP+.83,.3,steel]];
  const floorEast=[NORTH-.02,-3.4,-1.1,1.2,SOUTH],floorSouth=[63.62,65.9,68.2,70.5,72.4,EAST];
  rail(east,floorEast,edge,{mitre:[0,1]});
  rail(south,floorSouth,edge,{mitre:[0,1],caps:[1,0]});
  // Fishplates where the columns and posts pick up the deck.
  for(const [f,list] of [[east,[(NE[0]+NE[1])/2,...M,CE+.42]],[south,[(WS[0]+WS[1])/2,S1,S2,CS+.42]]])for(const m of list){
    sheet(f,m-.3,m+.3,TOP+.25,TOP+.57,.07,[[0,.41,iron,.7],[0,.44,steel],[.025,.455,steel]],frameRim,{arcs:2});
    for(const s of [-.17,.17])bolt(f,m+s,TOP+.41,.455,.07);
  }
  // Pressed knees carry the overhang back to each face.
  for(const [f,list] of [[east,M],[south,[S1,S2]]])for(const m of list){
    rail(f,[m-.1,m+.1],[[18.3,.2,iron,.6],[18.36,.25,steel],[18.5,.28,frameRim],[19.0,.4,frame],[TOP,.42,steel]],{caps:[1,1]});
  }

  // Service riser: the feeds for the booth's instruments, from a ventilated
  // switch case, through a glazed junction drum and up through the deck.
  const mid=(M[0]+M[1])/2,out=V(1,0,0),up=V(0,1,0),half=Math.PI*.62;
  register(east,M[0]+.2,M[1]-.2,9.1,BAND[0]-.05);
  const y0=BAND[2]-.02,DY=15.55;
  const pipe=(a,r,c,lo,hi,collars)=>{
    const o=east(a,0,.06+r);
    turned(o,up,out,[[r,lo,c,.8],[r,(lo+hi)/2,c],[r,hi,c,.85]],{n:12,arc:half});
    for(const v of collars)turned(o,up,out,[[r,v-.09,iron,.7],[r+.05,v-.09,iron,.7],[r+.07,v-.06,steel],[r+.07,v+.06,steel],[r+.05,v+.09,iron],[r,v+.09,iron]],{n:12,arc:half});
  };
  // Trunk main below the drum, twin feeds above it, one bonding run each side.
  // The runs stop inside the drum's wall, clear of its glass.
  pipe(mid,.2,aqua,y0,DY-.56,[y0+.12,14.5]);
  for(const s of [-1,1]){
    pipe(mid+s*.24,.12,steel,DY+.52,TOP,[16.62,TOP-.1]);
    pipe(mid+s*.86,.1,s<0?brass:iron,y0,TOP,[y0+.1,TOP-.1]);
  }
  // Formed saddles clip all the runs back to the wall.
  for(const v of [14.05,17.3]){
    sheet(east,M[0]+.24,M[1]-.24,v-.09,v+.09,.08,[[0,BACK,iron,.6],[0,.13,iron],[.02,.15,steel]],frameRim,{arcs:2});
    for(const a of [M[0]+.36,M[1]-.36])bolt(east,a,v,.15,.055);
    for(const [a,r] of v<DY?[[mid,.2],[mid-.86,.1],[mid+.86,.1]]:[[mid-.24,.12],[mid+.24,.12],[mid-.86,.1],[mid+.86,.1]])
      turned(east(a,v,.06+r),up,out,[[r,-.06,iron,.7],[r+.03,-.06,steel],[r+.03,.06,steel],[r,.06,iron,.7]],{n:12,arc:half});
  }
  const drum=east(mid,DY,0);
  turned(drum,out,up,[[.74,BACK,iron,.6],[.74,.2,frame],[.7,.26,frameRim],[.62,.28,frame],[.62,.42,frame],[.6,.47,steel],[.55,.5,bright],[.48,.5,bright],[.44,.47,iron,.7],[.42,.4,throat,.7]],{n:28});
  turned(drum,out,up,[[.42,.4,glazing,.8],[.3,.425,glazing],[.15,.44,glazing,1.12],[.001,.445,glazing,1.12]],{n:28,dome:true});
  for(let i=0;i<8;i++){const t=(i+.5)*Math.PI/4;bolt(east,mid+.675*Math.cos(t),DY+.675*Math.sin(t),.265,.045)}

  const geo=new T.BufferGeometry(),N=pos.length/3;
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new T.BufferAttribute(Int16Array.from(nor,v=>Math.round(v*32767)),3,true));
  geo.setAttribute('color',new T.BufferAttribute(Uint16Array.from(rgb,v=>Math.round(v*65535)),3,true));
  geo.setAttribute('parkMR',new T.BufferAttribute(new Uint8Array(mr),2,true));
  geo.setIndex(new T.BufferAttribute(N>65535?new Uint32Array(ix):new Uint16Array(ix),1));
  const mesh=new T.Mesh(geo,material);mesh.name='Control booth plant base';
  mesh.castShadow=false;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;
  // Its own group: a mesh placed directly in the room would join the room bake.
  const holder=new T.Group();holder.name='Control booth plant base';holder.add(mesh);room.add(holder);
  return mesh;
}
