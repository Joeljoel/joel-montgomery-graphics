// Filter Works machinery hall. The tall west end wall, between the last fan bay
// and the open recess beside the control booth. Room-local coordinates.
//
// View only. The original solid (x 63..65, z 14..30, top 29) stays behind it.
// Everything below y 12 stays within .36 of that solid. The deeper crown girder
// starts at y 25.5, above every walking surface in this part of the hall.
//
// One static opaque draw on the compressor bank's own material: no new program,
// texture, light or shadow caster. The luminaire lenses are in the hall's
// existing unlit wall batch, and their light is painted into COLOR_0 here.
import * as T from './vendor/three.module.min.js';

const coat=(hex,metal,rough)=>({c:new T.Color(hex),m:Math.round(metal*255),r:Math.round(rough*255)});
// Powder coats and metals of the fitted entry.
const gap=coat(0x0e2030,0,.8),plinth=coat(0x1b3346,.1,.55),frame=coat(0x24566a,.05,.42),frameRim=coat(0x2b8494,0,.36),
  lower=coat(0x1f6c7e,0,.4),lowerRim=coat(0x2b8494,0,.36),upper=coat(0x67848f,.08,.46),upperRim=coat(0x8ca6b0,.1,.4),
  web=coat(0x2b4c60,.12,.5),aqua=coat(0x1d9aa6,0,.3),cream=coat(0xf3dfb0,0,.42),
  steel=coat(0xb5c7d1,.82,.36),bright=coat(0xdfe8e8,.9,.27),iron=coat(0x4d6475,.6,.48),throat=coat(0x081622,0,.8),amber=coat(0xffb922,0,.34);

const FLOOR=8,WALL=65,NORTH=14,SOUTH=30;
// Setting out. Corner column, two bays, centre column, two bays, corner column.
const C0=[13.74,15.05],C1=[21.3,22.5],C2=[28.75,29.7],M=[18.175,25.625];
const BAYS=[[C0[1],M[0]],[M[0],C1[0]],[C1[1],M[1]],[M[1],C2[0]]];
// Heights shared with the neighbours: the booth's painted band (11.77..13.33) and its floor edge (19.42..20.36).
const BAND=[11.77,12.55,13.33],GIRT=[19.42,20.36],GIRDER=25.55;

// Lens boxes [x,y,z,w,h,d] for the hall's unlit wall batch, one under the girder in each bay.
export const endWallLenses=BAYS.map(([a,b])=>[WALL+.43,GIRDER-.05,(a+b)/2,.2,.16,b-a-.5]);

const V=(x,y,z)=>new T.Vector3(x,y,z);
// A wall seen face on: a runs along it, y is height, d comes out of it.
const west=Object.assign((a,y,d)=>V(WALL+d,y,a),{dir:(a,y,d)=>V(d,y,a)});
const cheek=Object.assign((a,y,d)=>V(a,y,NORTH-d),{dir:(a,y,d)=>V(a,y,-d)});
const south=Object.assign((a,y,d)=>V(a,y,SOUTH-d),{dir:(a,y,d)=>V(a,y,-d)});

export function worksEndWall(room,material){
  const pos=[],nor=[],rgb=[],mr=[],ix=[],e=V(0,0,0),q=V(0,0,0),h=V(0,0,0);
  // Painted light: a quiet floor-to-roof rise, then the grazing wash of the
  // luminaires, treated as short lines so the fall down each bay stays even.
  function lit(p,n){
    let k=.74+.14*Math.min(1,Math.max(0,(p.y-FLOOR)/14))+.06*n.y;
    for(const [x,y,z,,,len] of endWallLenses){
      const dz=Math.max(0,Math.abs(p.z-z)-len/2)*Math.sign(z-p.z);
      e.set(x+.12-p.x,y-.1-p.y,dz);
      const d=e.length();if(d>9||e.y<-.12)continue;
      k+=.8*Math.max(0,.4+.6*e.dot(n)/(d+.05))/(1+.55*d+.16*d*d);
    }
    return k;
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
  // Outline of a round-cornered sheet, inset i. The corner stays round while it can.
  function outline(a0,a1,y0,y1,r,i,arcs){
    const k=Math.max(.012,r-i),out=[],A=a0+i+k,B=a1-i-k,C=y0+i+k,D=y1-i-k;
    for(const [cx,cy,s] of [[B,C,3],[B,D,0],[A,D,1],[A,C,2]])for(let j=0;j<=arcs;j++){
      const t=(s+j/arcs)*Math.PI/2,u=Math.cos(t),v=Math.sin(t);out.push([cx+k*u,cy+k*v,u,v]);
    }
    return out;
  }
  // Folded sheet: [inset, out, coat, tint] stations. The coat names the surface
  // arriving at that station. rows closes the front with an evenly lit field.
  function sheet(f,a0,a1,y0,y1,r,steps,front,rows=1,arcs=2){
    let last=steps[0],ring=outline(a0,a1,y0,y1,r,last[0],arcs);
    // Long uprights need stations up their sides, or the painted wash would stretch.
    const cuts=(p,s)=>Math.abs(p[1]-s[1])>1?rows:1;
    for(const s of steps.slice(1)){
      const next=outline(a0,a1,y0,y1,r,s[0],arcs),di=s[0]-last[0],dd=s[1]-last[1],l=Math.hypot(di,dd)||1,n=ring.length;
      for(let i=0;i<n;i++){
        const j=(i+1)%n,m=cuts(ring[i],ring[j]);let p;
        for(let w=0;w<=m;w++){
          const mix=(P,o)=>P[i][o]+(P[j][o]-P[i][o])*w/m;
          const N=f.dir(mix(ring,2)*dd/l,mix(ring,3)*dd/l,di/l).normalize();
          const v=[vertex(s[2],f(mix(ring,0),mix(ring,1),last[1]),N,last[3]??1),vertex(s[2],f(mix(next,0),mix(next,1),s[1]),N,s[3]??1)];
          if(p)quad(p[0],v[0],v[1],p[1]);p=v;
        }
      }
      ring=next;last=s;
    }
    if(!front)return;
    // Field in level strips. The corners are part of the first and last strip.
    const N=f.dir(0,0,1),side=arcs+1,R=ring.slice(side,2*side),L=ring.slice(2*side,3*side).reverse();
    const BR=ring.slice(0,side),BL=ring.slice(3*side).reverse();
    const levels=[];
    for(let j=0;j<side;j++)levels.push([BL[j][0],BR[j][0],BR[j][1]]);
    const lo=BR[arcs],hi=R[0];
    for(let j=1;j<rows;j++)levels.push([BL[arcs][0],lo[0],lo[1]+(hi[1]-lo[1])*j/rows]);
    for(let j=0;j<side;j++)levels.push([L[j][0],R[j][0],R[j][1]]);
    let p;for(const [a,b,y] of levels){
      const v=[vertex(front,f(a,y,last[1]),N,last[3]??1),vertex(front,f(b,y,last[1]),N,last[3]??1)];
      if(p)quad(p[0],p[1],v[1],v[0]);p=v;
    }
  }
  // Rolled or folded section [y, out, coat, tint] along the wall, with end caps.
  function rail(f,a0,a1,section,{smooth=false,cuts=1,caps=true}={}){
    const S=section.length-1,ns=[];
    for(let i=0;i<S;i++){const dy=section[i+1][0]-section[i][0],dd=section[i+1][1]-section[i][1],l=Math.hypot(dy,dd);ns.push([-dd/l,dy/l])}
    const mean=(p,q)=>smooth&&q?[(p[0]+q[0])/2,(p[1]+q[1])/2]:p;
    for(let i=0;i<S;i++){
      const ends=[[section[i],mean(ns[i],ns[i-1])],[section[i+1],mean(ns[i],ns[i+1])]];let p;
      for(let j=0;j<=cuts;j++){
        const v=ends.map(([s,n])=>vertex(section[i+1][2],f(a0+(a1-a0)*j/cuts,s[0],s[1]),f.dir(0,n[0],n[1]).normalize(),s[3]??1));
        if(p)quad(p[0],v[0],v[1],p[1]);p=v;
      }
    }
    if(!caps)return;
    // Section profiles are stepped, so cap each level back to the wall instead of fanning.
    for(const [a,n] of [[a0,-1],[a1,1]])for(let i=0;i<S;i++){
      const s=section[i],t=section[i+1];if(Math.abs(s[0]-t[0])<1e-6)continue;
      quad(...[[s[0],0],[s[0],s[1]],[t[0],t[1]],[t[0],0]].map(([y,d])=>vertex(t[2],f(a,y,d),f.dir(n,0,0),.9)));
    }
  }
  // Six-sided fixing with a turned edge.
  function bolt(f,a,y,d,r=.095){
    const N=f.dir(0,0,1),ring=k=>Array.from({length:6},(_,i)=>[Math.cos(i*Math.PI/3)*k,Math.sin(i*Math.PI/3)*k]);
    const lo=ring(r),hi=ring(r*.8),mid=[];
    const row=lo.map(([u,v],i)=>{const n=f.dir(u/r*.8,v/r*.8,.6);mid.push(vertex(steel,f(a+hi[i][0],y+hi[i][1],d+.05),n));return vertex(iron,f(a+u,y+v,d),n,.8)});
    for(let i=0;i<6;i++){const j=(i+1)%6;quad(row[i],row[j],mid[j],mid[i])}
    const top=hi.map(([u,v])=>vertex(steel,f(a+u,y+v,d+.05),N));
    for(let i=1;i<5;i++)tri(top[0],top[i],top[i+1]);
  }

  // Dark ground behind every joint.
  sheet(west,C0[1]-.1,C2[0]+.1,FLOOR,GIRDER,.02,[[0,0],[.01,.025,gap]],gap,1,1);

  // Fitted bays. The tall sheets are shallow trays, folded forward at the edge.
  const tray=(a,b,y0,y1,c,rim,rows)=>{
    sheet(west,a,b,y0,y1,.17,[[0,.02,rim,.45],[0,.1,rim,.8],[.045,.15,rim],[.27,.15,c],[.33,.095,rim,.72]],c,rows);
  };
  for(const [i,[l,r]] of BAYS.entries()){
    const a=l+(l===M[0]||l===M[1]?.2:.035),b=r-(r===M[0]||r===M[1]?.2:.035);
    tray(a,b,9.1,BAND[0]-.05,lower,lowerRim,1);
    tray(a,b,BAND[2]+.08,GIRT[0]-.06,upper,upperRim,2);
    if(i===0||i===3){tray(a,b,GIRT[1]+.06,GIRDER-.2,upper,upperRim,5);continue}
    // Make-up air for the fan bank, either side of the centre column.
    const y0=GIRT[1]+.06,y1=GIRDER-.2,n=7,p=(y1-y0-.5)/n;
    sheet(west,a,b,y0,y1,.2,[[0,.02,frame,.5],[0,.24,frame],[.045,.3,steel],[.2,.3,frame],[.25,.05,iron,.4]],throat,1);
    for(let j=0;j<n;j++){
      const y=y0+.25+p*j;
      rail(west,a+.22,b-.22,[[y+.04*p,.19,iron,.75],[y+.14*p,.255,bright],[y+.3*p,.255,upperRim],[y+.98*p,.06,upper,.62]],{caps:false});
    }
    const m=(a+b)/2;
    sheet(west,m-.07,m+.07,y0+.2,y1-.2,.03,[[0,.05,frame,.5],[0,.27,frame],[.02,.29,frameRim]],frame,2,1);
  }
  // Secondary posts, broken by the band and the girt.
  for(const m of M)for(const [y0,y1,rows] of [[9,BAND[0],1],[BAND[2],GIRT[0],4],[GIRT[1],GIRDER,4]])
    sheet(west,m-.15,m+.15,y0,y1,.03,[[0,.02,frame,.6],[0,.17,frame],[.05,.22,frameRim]],frame,rows,1);

  for(const [a,b] of [[C0[1],C1[0]],[C1[1],C2[0]]]){
    // Kick plinth with a rolled steel cap.
    rail(west,a,b,[[FLOOR,.27,plinth,.7],[FLOOR+.86,.27,plinth],[FLOOR+.95,.2,steel],[FLOOR+1,.04,iron,.7]],{cuts:2,caps:false});
    // The hall livery as one level band: rolled aqua fender below a flat enamel fascia.
    const roll=[];for(let j=0;j<=6;j++){const t=-Math.PI/2+j*Math.PI/6;roll.push([12.15+.36*Math.sin(t),.12+.17*Math.cos(t),aqua,1.25])}
    rail(west,a,b,[[BAND[0]+.01,.02,iron,.6],...roll,[BAND[1]-.03,.06,iron,.6]],{smooth:true,cuts:4,caps:false});
    rail(west,a,b,[[BAND[1]-.03,.06,iron,.6],[BAND[1]+.02,.2,cream],[BAND[1]+.07,.25,cream,1.25],[BAND[2]-.1,.25,cream,1.25],[BAND[2]-.05,.22,steel],[BAND[2],.04,iron,.7]],{cuts:4,caps:false});
    // Rolled channel girt, level with the booth floor edge.
    rail(west,a,b,[[GIRT[0],.03,iron,.6],[GIRT[0],.24,frame,.8],[GIRT[0]+.05,.3,steel],[GIRT[0]+.2,.3,frameRim],[GIRT[0]+.25,.24,frame],[GIRT[0]+.27,.14,web,.6],
      [GIRT[1]-.27,.14,web,.8],[GIRT[1]-.25,.24,frame,.8],[GIRT[1]-.2,.3,frame],[GIRT[1]-.05,.3,steel],[GIRT[1],.24,steel],[GIRT[1],.03,iron]],{cuts:4,caps:false});
  }

  // Built-up column: rolled flanges either side of a recessed web, bolted
  // splices at the girt, the livery carried across the web, and an amber foot.
  function column(f,a,b,top,{r=.12,flange=.27,rows=6,foot=true}={}){
    sheet(f,a,b,FLOOR+.02,top,r,[[0,0,frame,.6],[0,.2,frame],[.06,.28,frameRim],[.12,.3,frame],[flange,.3,frame],[flange+.05,.14,iron,.55]],web,rows);
    const l=a+flange+.06,m=b-flange-.06;
    for(const [y0,y1,c] of [[BAND[0]+.03,BAND[1]-.04,aqua],[BAND[1]+.04,BAND[2]-.03,cream]])
      sheet(f,l,m,y0,y1,.05,[[0,.13,c,.7],[0,.23,c,1.25],[.04,.265,c,1.25]],c,1,1);
    const y=(GIRT[0]+GIRT[1])/2;
    sheet(f,a+.08,b-.08,y-.62,y+.62,.09,[[0,.28,iron,.7],[0,.325,steel],[.03,.345,steel]],frameRim,1);
    for(const u of [a+.24,b-.24])for(const v of [y-.4,y,y+.4])bolt(f,u,v,.345);
    if(foot)rail(f,a-.03,b+.03,[[FLOOR,.34,amber,.95],[FLOOR+.44,.34,amber,1.2],[FLOOR+.5,.3,amber,1.2],[FLOOR+.5,.02,iron]]);
  }
  column(west,...C0,31.02,{rows:7});
  column(west,...C1,GIRDER);
  column(west,...C2,GIRDER,{flange:.22});
  // Both corner columns turn onto the next wall. The north one is the jamb of
  // the tall recess and closes the raw end of its frieze, up to the ceiling.
  const turn=(f,a,b,top,d,rows)=>{
    sheet(f,a,b,FLOOR+.02,top,.1,[[0,0,frame,.6],[0,d-.08,frame],[.05,d-.01,frameRim],[.1,d,frame]],frame,rows);
    rail(f,a,b+.02,[[FLOOR,d+.03,amber,.95],[FLOOR+.44,d+.03,amber,1.2],[FLOOR+.5,d,amber,1.2],[FLOOR+.5,.02,iron]]);
  };
  turn(cheek,63.5,65,31.02,.26,4);
  turn(south,65,66.1,29.1,.3,4);

  // Crown girder. A deep plate girder with a weathered coping, on tapered brackets.
  const g0=C0[1]-.02,g1=C2[1];
  rail(west,g0,g1,[[GIRDER,.02,iron,.8],[GIRDER,.28,frame],[GIRDER+.03,.3,iron,.6],[GIRDER+.03,.55,iron,.6],[GIRDER,.57,frame],[GIRDER,.64,frame],[GIRDER+.07,.71,steel],[GIRDER+.27,.71,frameRim],[GIRDER+.34,.64,frame],[GIRDER+.36,.34,web,.7],
    [28.12,.34,web],[28.14,.64,frame,.7],[28.21,.71,frame],[28.42,.71,frameRim],[28.5,.66,steel],[28.52,.6,iron,.7],[28.6,.6,iron,.7],[28.66,.78,upper],[28.98,.78,upper],[29.08,.7,upperRim],[29.16,-.6,upperRim]],{cuts:12});
  const stiff=[];for(const [a,b] of [[C0[1],C1[0]],[C1[1],C2[0]]])for(let j=0;j<=4;j++)stiff.push(a+(b-a)*j/4);
  for(const [i,a] of stiff.entries()){
    const u=a+(i%5===0?.12:i%5===4?-.12:0);
    sheet(west,u-.06,u+.06,GIRDER+.36,28.12,.02,[[0,.32,frame,.7],[0,.56,frame],[.02,.6,frameRim]],frame,1,1);
  }
  // Folded web panels between the stiffeners.
  for(let i=0;i<stiff.length-1;i++){
    if(i%5===4)continue;
    const a=stiff[i]+(i%5===0?.34:.2),b=stiff[i+1]-(i%5===3?.34:.2);
    sheet(west,a,b,GIRDER+.58,27.9,.14,[[0,.33,frameRim,.6],[.05,.4,frameRim]],lower,2);
  }
  for(const [a,b] of [C1,C2]){
    const m=(a+b)/2;
    rail(west,m-.24,m+.24,[[23.95,.29,iron,.7],[24.02,.37,steel],[24.2,.4,frameRim],[25.28,.63,frame],[25.4,.68,steel],[GIRDER,.68,steel],[GIRDER,.3,iron]],{cuts:1});
    for(const u of [m-.13,m+.13])bolt(west,u,28.31,.71,.08);
  }
  // The girder lands on the corner column with an end plate and one bolt row.
  sheet(west,C0[1]-.42,C0[1]+.03,GIRDER-.35,28.75,.07,[[0,.28,iron,.7],[0,.36,steel],[.035,.4,steel]],frameRim,3);
  for(let j=0;j<5;j++)bolt(west,C0[1]-.2,25.6+j*.7,.4);

  const geo=new T.BufferGeometry(),N=pos.length/3;
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new T.BufferAttribute(Int16Array.from(nor,v=>Math.round(v*32767)),3,true));
  geo.setAttribute('color',new T.BufferAttribute(Uint16Array.from(rgb,v=>Math.round(v*65535)),3,true));
  geo.setAttribute('parkMR',new T.BufferAttribute(new Uint8Array(mr),2,true));
  geo.setIndex(new T.BufferAttribute(N>65535?new Uint32Array(ix):new Uint16Array(ix),1));
  const mesh=new T.Mesh(geo,material);mesh.name='Machinery hall end wall';
  mesh.castShadow=false;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;
  // Its own group: a mesh placed directly in the room would join the room bake.
  const holder=new T.Group();holder.name='Machinery hall end wall';holder.add(mesh);room.add(holder);
  return mesh;
}
