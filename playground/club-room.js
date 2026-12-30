import * as T from './vendor/three.module.min.js';
import {makeBatch,joint,driver,forward,across,sides,clamp,ease,tau,
  black,ink,iron,steel,navy,pearl,brass,aqua,pink,gold,ice,purple} from './club-kit.js?v=0.1350.0-dev';
import {discJockey} from './club-dj.js?v=0.1357.0-dev&npc=1';
import {prepareDanceGuests} from './club-guests.js?v=0.1517.0-dev&npc=1';

// A through car. The old extractor remains visible from the top landing;
// the solid lower landing opens onto the stage at the foot of the shaft.
export function serviceHoist(parent,s){
  const {near,far,half:w}=s.shaft,mid=(near+far)/2,depth=near-far,drop=8-s.floor;
  const fixed=makeBatch(),lift=makeBatch(),leaf=makeBatch(),haze=makeBatch();
  for(const dir of sides){
    const x=(w+.08)*dir,c=dir<0?aqua:pink;
    fixed.box(ink,x,-drop/2,mid,.22,drop+11,depth+.42);
    for(let k=0;k<=16;k++){
      const y=-drop+1.1+2*k;
      fixed.box(k%2?navy:iron,x-.13*dir,y,mid,.132,1.93,depth);
      for(const j of [-1,1]){
        fixed.box(black,(w-.149)*dir,y,mid+j*1.46,.177,.283,1.08);
        fixed.box(k%4?c:gold,(w-.235)*dir,y,mid+j*1.46,.046,.081,.903);
      }
    }
    for(const dz of [-2.34,0,2.34]){
      fixed.box(steel,(w-.175)*dir,3-drop/2,mid+dz,.174,drop+6,.17);
      fixed.box(brass,(w-.262)*dir,3-drop/2,mid+dz,.046,drop+6,.07);
    }
    for(const z of [near,far]){
      lift.box(iron,dir*(w-.21),2.85,z,.231,5.72,.25);
      lift.box(c,dir*(w-.333),3.04,z,.034,4.23,.079);
      lift.box(c,dir*(w-.19),2.65,z+(z===near?.137:-.137),.063,4.44,.021);
      lift.box(brass,dir*(w-.215),.55,z,.275,.692,.297);
      lift.box(black,dir*(w-.215),.582,z+(z===near?.157:-.157),.14,.181,.026);
    }
    for(const y of [.44,1.04])lift.rod(y>.5?brass:steel,[dir*2.4,y,far],[dir*2.4,y,near],.06);
    for(const z of [mid,near-.43,far+.43])lift.box(iron,dir*2.41,.537,z,.112,1.075,.112);
    lift.box(brass,dir*2.31,.023,mid,.067,.03,depth);
    for(const z of [mid+.45,mid-.45])lift.box(c,dir*1.62,5.74,z,1.25,.037,.182);
  }
  fixed.box(iron,0,-drop/2,near+.157,w*2,drop,.25);
  fixed.box(iron,0,2.91-drop/2,far-.193,w*2,drop-5.81,.25);
  for(let i=0;i<11;i++){
    const y=-1.42-i*2.52;
    fixed.box(navy,0,y,far-.062,5.38,2.45,.094);
    for(const k of [-1,0,1]){
      fixed.box(black,k*1.525,y,far+.011,1.456,.52,.084);
      fixed.box(k===0?gold:i%2?pink:aqua,k*1.525,y,far+.073,1.39,.143,.027);
      for(let j=0;j<4;j++)fixed.box(iron,k*1.525,y-.532-.119*j,far+.032,.867,.052,.04);
    }
    fixed.box(steel,0,y-.07,near-.021,w*2,.12,.11);
  }
  fixed.mesh(parent,'Cable rails and landing reveals');
  const car=joint(parent,'Double-ended goods lift');
  lift.box(iron,0,-.245,mid,2*w,.492,depth+.08);
  lift.box(black,0,5.93,mid,2*w,.246,depth+.12);
  for(const z of [near,far]){
    lift.box(iron,0,5.522,z,2*w,.59,.37);
    lift.box(black,0,5.46,z,3,.325,.392);
    lift.box(aqua,0,5.47,z,2.8,.107,.417);
    lift.box(brass,0,.013,z,2*w,.038,.169);
    for(let i=-5;i<=5;i++)lift.box(steel,i*.396,.012,z+Math.sign(mid-z)*.232,.348,.018,.219);
  }
  lift.box(black,0,.011,mid,4.38,.021,3.96);
  for(let k=-13;k<=13;k++)lift.box(iron,0,.026,mid+k*.141,4.27,.028,.109);
  for(const x of [-1.82,-.55,.55,1.82])lift.box(steel,x,.044,mid,.062,.015,3.924);
  lift.mesh(car,'Grate and safety hoops');
  for(let i=-6;i<=6;i++)leaf.box(steel,i*.39,2.764,0,.051,5.51,.06);
  for(let i=0;i<=5;i++)leaf.box(i?iron:brass,0,.1+i*1.04,0,5.39,i?.085:.164,.082);
  leaf.box(gold,0,.12,0,4.52,.043,.1);
  const a=leaf.mesh(car,'Upper interlock'),b=a.clone();b.name='Lower interlock';car.add(b);
  a.position.z=near;b.position.z=far;
  const hall=joint(parent,'Lower landing',0,-drop,0);
  const g=makeBatch();
  const depthHall=far-s.front,middle=(s.front+far)/2;
  g.box(iron,0,-.208,middle,w*2,.416,depthHall+.12);
  g.box(ink,0,5.94,middle,w*2,.28,depthHall+.12);
  for(const x of [-w,w]){
    g.box(navy,x,2.9,middle,.28,5.8,depthHall+.18);
    for(const z of [s.front+.08,far-.24]){
      g.box(steel,x*.962,2.91,z,.303,5.88,.254);
      g.drum(brass,x*.913,2.84,z,.165,.56);g.drum(gold,x*.911,2.84,z,.181,.346);
      haze.pool(x*.898,2.84,z,.57,.91,gold,.26,'x');
    }
    for(const y of [.38,.95])g.box(brass,x*.88,y,middle,.079,.074,depthHall);
    g.box(gold,x*.81,.031,middle,.087,.053,depthHall);
  }
  for(let i=0;i<7;i++)g.box(steel,0,.009,far-.26-.24*i,4.34,.017,.072);
  g.mesh(hall,'Threshold');haze.mesh(hall,'Lamp spill',true);
  return ()=>{
    car.position.y=s.car.h-8;
    const up=s.car.h<7.96;
    const down=s.car.h>s.floor+.02;
    a.scale.y=up?1:s.shut;b.scale.y=down?1:s.shut;
    for(const leaf of [a,b]){leaf.visible=leaf.scale.y>.003;leaf.position.y=5.58*(1-leaf.scale.y)}
  };
}

// Both the lacquer and its recessed skirt ride the exact collision sample.
// One indexed floor, including the neon edge strips, for all 320 pistons.
const bass=0xff6934,treble=0x42faff;
function floorLights(parent,s,hardware){
  const {pitch:L,cols,rows,first,heights,pads,stroke,charge}=s.grid;
  const pos=[],col=[],indices=[],cells=[],N=5;
  const palette=[0x28ecf2,0xff448e,0xffb533,0x8973ff,0xf655d9,0x4a9cfc].map(k=>new T.Color(k));
  const inkColor=new T.Color(ink),rim=new T.Color(steel),hot=new T.Color(bass),cool=new T.Color(treble);
  function spill(x,z,a,b,w,h){return Math.exp(-(((x-a)/w)**2+((z-b)/h)**2))}
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const X=i*L-s.half,Z=first+j*L,seed=(i*73+j*89+19*j*i)%47;
    const start=pos.length/3,shine=.75+.014*seed;
    for(let r=0;r<=N;r++)for(let k=0;k<=N;k++){
      const x=X+.031+(L-.062)*k/N,z=Z+.031+(L-.062)*r/N;
      const glare=.67+.32*Math.sin(59*z+seed*.041);
      const blue=(spill(x,z,-6,-57,2.5,8)+spill(x,z,9,-43,2.3,6)+spill(x,z,-13,-45,3,7))*glare;
      const red=(spill(x,z,5,-58,2.6,7)+spill(x,z,-5,-42,2,5)+spill(x,z,13,-51,4,8))*glare;
      const f=.029*shine*(.64+.46*glare);
      const m=pos.length/3;pos.push(x,0,z);
      col.push(f+red*.27,f*.99+red*.016+blue*.267,f*2.37+blue*.319+red*.18);
      if(k<N&&r<N)indices.push(m,m+N+1,m+1,m+1,m+N+1,m+N+2);
    }
    const firstEdge=pos.length/3;
    for(let side=0;side<4;side++){
      const a=pos.length/3;
      for(const [inset,y,tint,gain] of [[.031,0,inkColor,.52],[.018,-.018,inkColor,.76],[.018,-.056,rim,.54],[.018,-.28,inkColor,.35]]){
        for(const k of [inset,L-inset]){
          const x=side<2?k:side===2?inset:L-inset,z=side>=2?k:side===0?inset:L-inset;
          pos.push(X+x,y,Z+z);col.push(tint.r*gain,tint.g*gain,tint.b*gain);
        }
      }
      for(let k=a;k<a+6;k+=2)indices.push(k,k+2,k+1,k+1,k+2,k+3);
    }
    const fittings=pos.length/3;
    for(const [x,z,w,d,glint] of [[.106,.097,.059,.04,.97],[1.394,.097,.059,.04,.97],[.75,1.417,1.11,.021,.62]]){
      const a=pos.length/3;
      for(const [dx,dz] of [[-w,-d],[-w,d],[w,d],[w,-d]]){
        pos.push(X+x+dx*.5,.004,Z+z+dz*.5);
        col.push(rim.r*glint,rim.g*glint,rim.b*glint);
      }
      indices.push(a,a+1,a+2,a,a+2,a+3);
    }
    cells.push({i,j,x:X+L/2,z:Z+L/2,start,firstEdge,fittings,end:pos.length/3,seed});
  }
  // Reserve the tail of this same draw for the active piston housings.
  // Phase two's last split peaks at four trays and 40 edge segments.
  const firstPanel=pos.length/3,fixed=indices.length;
  for(let i=0;i<4+40*15;i++){
    const k=pos.length/3;
    pos.push(0,0,0,0,0,0,0,0,0,0,0,0);
    col.push(0,0,0,0,0,0,0,0,0,0,0,0);
    indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  const geometry=new T.BufferGeometry(),base=new Float32Array(col),original=new Float32Array(pos);
  const attr=new T.Float32BufferAttribute(col,3).setUsage(T.DynamicDrawUsage);
  const points=new T.Float32BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',points);geometry.setAttribute('color',attr);geometry.setIndex(indices);
  geometry.boundingSphere=new T.Sphere(new T.Vector3(0,0,(s.apron+first)/2),20);
  const floor=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false,side:T.DoubleSide}));
  floor.name='Milk glass dance deck';parent.add(floor);
  const middle=(s.back+s.front)/2;
  hardware.box(black,0,-.402,middle,30.05,.676,s.front-s.back);
  hardware.box(iron,0,-.125,(first+s.back)/2,30,.25,first-s.back);
  const pods=Object.values(pads).map(p=>socket(parent,p,s));
  const seams=edgeLights(parent,s,cells);
  const pistons=bankPanels(s,firstPanel,points,attr);
  let last=-1,lastMode;
  return (beat,joy)=>{
    const tick=joy?Math.floor(beat*8):Math.floor(beat*2);
    if(last===tick&&lastMode===s.mode&&s.mode!=='fight'&&(joy===0||joy===1))return;
    last=tick;lastMode=s.mode;
    for(let n=0;n<cells.length;n++){
      const {i,j,x,z,start,firstEdge,fittings,end,seed}=cells[n],h=heights[n];
      for(let k=start*3+1;k<end*3;k+=3)points.array[k]=original[k]+h;
      const r=Math.hypot(i-9.5,j-7.5),on=(seed+Math.floor(beat/2))%15===0;
      const glow=palette[(seed+i+j+Math.floor(beat/4))%palette.length];
      const ripple=h-stroke[n];
      const lit=joy*(.288+.204*Math.cos(1.55*r-3.142*beat))+(1-joy)*((on?.054:0)+.108*(ripple/.24)**2);
      let warm=0,cold=0;
      for(const w of s.warnings){
        const dist=s.distance(w,x,z);
        if(dist>w.span)continue;
        const power=(.12+.74*windup(w,beat))*(w.radial?Math.exp(-dist*.51):.11+.89*Math.exp(-dist*.46));
        if(w.overhead)cold+=power;else warm+=power;
      }
      for(const w of s.waves){
        const dist=s.distance(w,x,z);
        if(dist>w.span)continue;
        const power=Math.max(0,1-Math.max(dist-w.lead,w.tail-dist,0)*.88);
        if(w.overhead)cold+=.19*power;else warm+=.26*power;
      }
      const red=hot.r*warm+cool.r*cold+.87*charge[n],green=hot.g*warm+cool.g*cold+.29*charge[n],
        blue=hot.b*warm+cool.b*cold+1.65*charge[n];
      for(let m=start;m<end;m++){
        const k=m*3,top=m<firstEdge,f=top?.32:m>=fittings?2.6:(m-firstEdge)%8<4?.08:1;
        // Shade the lower sheet in a step and pick out the exposed bevel.
        const light=top?.69+1.6*ripple:1;
        attr.array[k]=base[k]*light+red*f+(top?glow.r*lit:0);
        attr.array[k+1]=base[k+1]*light+green*f+(top?glow.g*lit:0);
        attr.array[k+2]=base[k+2]*light+blue*f+(top?glow.b*lit:0);
      }
    }
    geometry.setDrawRange(0,fixed+6*pistons());
    attr.needsUpdate=points.needsUpdate=true;
    seams(beat);
    for(const update of pods)update(beat);
  };
}

// A continuous dark tray under the moving glass. Each edge has a recessed
// grille, a brass clasp and a strip that matches the lamps on the tread.
function bankPanels(s,start,pos,rgb){
  const {pitch:L,first,cols,heights,banks}=s.grid;
  const body=new T.Color(navy),trim=new T.Color(steel),slot=new T.Color(black);
  const clasp=new T.Color(brass),tube=new T.Color(0xbd87ff),white=new T.Color(0xffebff);
  let k,along,x,z,sign;
  function panel(a,b,y,t,d,e,c,gain,lower=gain){
    for(let m=0;m<4;m++,k++){
      const u=m<2?a:b,v=m===0||m===3;
      const w=sign*(v?d:e);
      pos.setXYZ(k,x+(along?u:w),v?y:t,z+(along?w:u));
      const f=v?lower:gain;
      rgb.setXYZ(k,c.r*f,c.g*f,c.b*f);
    }
  }
  return ()=>{
    k=start;
    for(const bank of banks){
      const {i,j,w,h,travel,light}=bank;
      const cap=travel-.032;
      x=i*L-s.half;z=first+j*L;along=true;sign=1;
      // The highest possible skirt bottom is travel + .235 - .28.
      if(travel>0)panel(.024,w*L-.024,cap,cap,.024,h*L-.024,slot,1);
      for(let side=0;side<4;side++){
        along=side<2;sign=side%2?1:-1;
        const length=along?w:h;
        for(let n=0;n<length;n++){
          const a=i+(along?n:sign>0?w-1:0),b=j+(along?sign>0?h-1:0:n);
          x=a*L-s.half+(!along&&sign>0?L:0);
          z=first+b*L+(along&&sign>0?L:0);
          const top=heights[b*cols+a]+.007;
          const shine=light*1.55+.5*travel;
          // Stay outside the directional warning lamps (inset .084).
          panel(.04,L-.04,top,top,-.082,-.04,tube,shine);
          panel(.11,L-.11,top,top,-.069,-.05,white,shine);
          if(!travel)continue;
          const l=n?0:.024,r=n===length-1?L-.024:L;
          panel(l,r,-.09,cap,-.024,-.024,body,along?2.7:1.86,.25);
          panel(.043,L-.043,cap-.37,cap-.06,-.02,-.02,slot,1);
          panel(.064,L-.064,cap-.23,cap-.115,-.016,-.016,tube,shine*1.6,shine*.6);
          panel(.064,L-.064,cap-.23,cap-.2,-.015,-.015,white,shine*1.55);
          panel(.11,L-.11,cap-.30,cap-.27,-.015,-.015,trim,.6);
          panel(.06,L-.06,cap-.69,cap-.44,-.021,-.021,slot,1);
          for(let m=0;m<2;m++)panel(.09,L-.09,cap-.54-m*.077,cap-.50-m*.077,-.018,-.018,trim,.85,.14);
          for(let m=0;m<2;m++){
            const u=m?1.22:.16;
            panel(u,u+.12,cap-.76,cap-.4,-.012,-.012,clasp,1.5,.38);
            panel(u+.036,u+.084,cap-.49,cap-.44,-.009,-.009,slot,1);
          }
          panel(.31,L-.31,cap-.764,cap-.74,-.015,-.015,trim,.61);
        }
      }
    }
    return (k-start)/4;
  };
}

const windup=(w,beat)=>ease((beat-w.warning)/(w.at-w.warning));
// A small inset along the edge facing an incoming speaker makes a charge
// visible even when it starts behind the camera. A held note lights two
// strips. These stay fixed to the panels and go out at launch.
function edgeLights(parent,s,cells){
  const geometry=new T.BufferGeometry(),indices=[],quads=cells.length*4*2;
  const pos=new T.BufferAttribute(new Float32Array(quads*12),3).setUsage(T.DynamicDrawUsage);
  const rgb=new T.BufferAttribute(new Float32Array(quads*12),3).setUsage(T.DynamicDrawUsage);
  for(let i=0;i<quads*4;i+=4)indices.push(i,i+1,i+2,i,i+2,i+3);
  geometry.setAttribute('position',pos);geometry.setAttribute('color',rgb);geometry.setIndex(indices);
  const strip=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false,fog:false}));
  strip.name='Inset approach lamps';strip.frustumCulled=false;parent.add(strip);
  const hot=new T.Color(bass),cool=new T.Color(treble);
  return beat=>{
    strip.visible=s.warnings.length>0;
    if(!strip.visible)return;
    let k=0;
    for(let n=0;n<cells.length;n++){
      const {x,z}=cells[n],y=s.grid.heights[n]+.012;
      let lit=0;
      for(const w of s.warnings){
        if(s.distance(w,x,z)>w.span)continue;
        const dx=w.source==='stage'?0:w.x-x,dz=w.radial||w.source==='stage'?w.z-z:0;
        const across=Math.abs(dx)>Math.abs(dz),side=Math.sign(across?dx:dz);
        const bit=1<<((across?2:0)+(side>0?1:0));
        if(lit&bit)continue;
        lit|=bit;
        const tint=w.overhead?cool:hot,gain=.16+.8*windup(w,beat);
        for(let j=0;j<(w.hold>=.75?2:1);j++){
          const offset=side*(.647-j*.088);
          for(let i=0;i<4;i++,k++){
            const a=offset+(i<2?-.019:.019),b=(i===0||i===3?-.302:.302);
            pos.setXYZ(k,x+(across?a:b),y,z+(across?b:a));
            rgb.setXYZ(k,tint.r*gain,tint.g*gain,tint.b*gain);
          }
        }
      }
    }
    geometry.setDrawRange(0,k*1.5);
    pos.needsUpdate=rgb.needsUpdate=true;
  };
}
function pressure(s,id,beat){
  const w=s.waves.find(w=>w.source===id&&beat<w.at+w.hold)||
    s.warnings.find(w=>w.source===id);
  if(!w)return null;
  return {w,color:w.overhead?treble:bass,power:.17+.83*windup(w,beat)};
}

// Short arcs cut into a sheet, instead of a whole torus per graduation.
function inlay(g,c,r,t,start,sweep,n,point){
  for(let j=0;j<n;j++){
    const a=start+sweep*j/n,b=start+sweep*(j+1)/n;
    g.quad(point(a,r-t),point(b,r-t),point(b,r+t),point(a,r+t),c);
  }
}

// A flat, load-bearing grille covers a single bass driver in four coupled
// panels. The narrow light collar rises to show the outgoing pressure plane.
function socket(parent,pad,s){
  const base=joint(parent,'Floor driver '+pad.id,pad.u,0,pad.v);
  const metal=makeBatch(),eye=makeBatch(),halo=makeBatch();
  // Model face-on, then mount face up, recessed below the perforated lid.
  driver(metal,0,0,0,1.19,brass);
  for(const sign of sides){
    for(const k of sides){
      metal.box(iron,sign*1.23,k*1.23,0,.412,.412,.09,.045);
      metal.drum(brass,sign*1.23,k*1.23,.088,.081,.041,forward,1,6);
      metal.box(ink,sign*1.23,k*1.23,.117,.113,.029,.04);
    }
    for(let j=0;j<9;j++){
      const a=sign*(j+.5)*.122;
      metal.box(iron,0,a,.421,2*Math.sqrt(1.13**2-a*a),.031,.027);
    }
    metal.box(ink,0,sign*.731,.45,2.948,.016,.013);
  }
  for(let j=0;j<4;j++){
    const a=j*tau/4+.048;
    const pt=(a,r)=>[r*Math.cos(a),r*Math.sin(a),0];
    inlay(metal,steel,1.291,.075,a,1.475,14,pt);
    inlay(eye,ice,1.29,.041,a,1.475,14,(a,r)=>[r*Math.cos(a),r*Math.sin(a),.46]);
  }
  for(const a of [0,Math.PI/2])metal.box(steel,0,0,.47,2.95,.036,.01,0,[0,0,a]);
  const fixed=metal.mesh(base,'Load grille'),lamp=eye.mesh(base,'Live bezel');
  for(const m of [fixed,lamp]){m.rotation.x=-Math.PI/2;m.position.y=.003;m.scale.z=.014}
  lamp.material=lamp.material.clone();
  halo.ring(ice,0,0,0,1.15,.046,forward);
  for(let j=0;j<40;j++){
    const pt=(i,y,r)=>[r*Math.sin(i*tau/40),y,r*Math.cos(i*tau/40)];
    for(const dir of sides)halo.quad(pt(j,0,1.15),pt(j+1,0,1.15),
      pt(j+1,dir*.28,1.1),pt(j,dir*.28,1.1),ice,[.76,.76,0,0]);
  }
  const collar=halo.mesh(base,'Pressure collar',true);
  collar.material=collar.material.clone();
  return beat=>{
    base.position.y=pad.h;
    const pulse=pressure(s,pad.id,beat);
    lamp.material.color.set(pulse?.color??purple).multiplyScalar(pulse?.power??.34);
    collar.visible=!!pulse;
    if(pulse){
      const {w,color,power}=pulse;
      const {low,high}=beat<w.at?s.band(w):w;
      collar.position.y=(low+high)/2-pad.h;
      collar.material.color.set(color);collar.material.opacity=power;
      collar.scale.setScalar(.69+power*.31);
    }
  };
}

function roadCase(g,b){
  const {x,z,w,d,h,type}=b;
  if(type==='mixer')return;
  const wing=type==='wing'||type==='stage',main=type==='main',tower=main||type==='tower';
  const top=main?h-5.4:h,mid=h-top/2,F=z+d/2;
  const c=tower?aqua:type==='bass'?pink:gold;
  g.box(ink,x,mid,z,w,top,d,wing?0:.086);
  g.box(main?navy:iron,x,mid,F-.046,w-.142,top-.136,.159,.062);
  g.box(black,x,mid,F+.033,w-.34,top-.256,.045,.021);
  for(const y of [h-.074,h-top+.074]){
    g.box(steel,x,y,z,w+.024,.119,d+.022);
    g.box(brass,x,y+.03,F+.037,w,.034,.046);
  }
  for(const s of sides){
    const a=x+s*(w/2-.105);
    g.box(steel,a,mid,F,.113,top-.05,.114);
    for(const y of [h-.147,h-top+.147]){
      g.box(pearl,a,y,F,.218,.212,.15,.04);
      g.drum(iron,a,y,F+.082,.045,.047,forward,1,6);
    }
    for(const k of [-1,1])g.box(steel,a,h-.016,z+k*(d/2-.22),.205,.047,.441);
    g.box(c,x+s*(w/2-.032),h-.204,z,.096,.042,d*.71);
  }
  if(wing){
    const n=type==='stage'?17:3;
    for(let i=0;i<n;i++){
      const a=x-w/2+(i+.5)*w/n;
      g.box(iron,a,mid,F+.062,w/n-.048,top-.47,.062);
      for(let k=0;k<9;k++)g.box(ink,a,h-1.07-k*.133,F+.114,w/n-.353,.057,.054);
      g.box(aqua,a,h-.373,F+.109,w/n-.19,.279,.054);
    }
  }else if(tower){
    const r=Math.min(.434*w,top*.284);
    driver(g,x,h-r-.21,F+.053,r,c);driver(g,x,h-top+r*.78+.164,F+.052,r*.72,pink);
  }else if(type==='bass'){
    const count=4;
    const high=h>3,offset=high?h-.687:mid;
    for(let i=0;i<count;i++)driver(g,x+((i+.5)/count-.5)*(w-.4),offset,F+.047,Math.min(.509,h*.353),high?aqua:c);
    if(high)for(let y=.571;y<3;y+=1.087)g.box(iron,x,y,F+.074,w-.444,1.006,.04);
  }else{
    for(const s of sides){
      g.box(steel,x+s*w*.264,h-.423,F+.083,.49,.329,.116,.018);
      g.box(ink,x+s*w*.264,h-.431,F+.152,.397,.237,.046);
      g.box(brass,x+s*w*.264,h-.395,F+.204,.344,.062,.053);
    }
    g.box(c,x,h-.301,F+.139,w*.285,.085,.067);
    for(let j=0;j<Math.floor(w*1.1);j++){
      g.box(iron,x-w*.41+.43+j*.85,mid-.2,F+.081,.7,top*.32,.071);
    }
  }
  // Recessed side plates, lifting grips, vent slots and scuffed lids.
  const sideH=tower?top:Math.min(top,1.35);
  for(const dir of sides){
    const X=x+dir*(w*.5+.003),y=h-sideH*.49;
    const plate=(color,a,b,c,r)=>g.box(color,X+dir*c,a,z,.036,b,r);
    plate(iron,y,sideH*.71,0,d*.78);
    plate(ink,y,sideH*.62,.024,d*.694);
    for(const k of [-1,1]){
      g.box(steel,X,y,z+k*d*.413,.041,sideH*.81,.069);
      g.box(brass,X+dir*.031,y,z+k*d*.412,.063,sideH*.162,.089);
    }
    if(tower){
      for(let k=0;k<12;k++)plate(iron,y+sideH*(k-5.5)*.041,.085,.059,d*.54);
      for(const dir of sides)plate(steel,y+dir*sideH*.282,.054,.069,d*.61);
    }else{
      plate(steel,y,sideH*.351,.059,.631);plate(black,y,sideH*.273,.08,.521);
      plate(brass,y+.055,.073,.113,.487);
    }
  }
  if(!wing){
    g.box(iron,x,h-.023,z,w-.361,.066,d-.234);
    g.box(brass,x,h+.013,z+d*.414,w-.395,.029,.065);
    for(const k of sides){
      g.box(steel,x+k*(w*.5-.26),h+.012,z,.072,.022,d-.341);
      for(const j of sides)g.drum(pearl,x+k*(w*.5-.257),h+.024,z+d*.317*j,.057,.021,undefined,1,6);
    }
    for(let i=-4;i<=4;i++){
      g.box(navy,x+i*.159,h+.017,z,.076,.01,d*.441,0,[0,-.25,0]);
    }
    for(let i=0;i<11;i++){
      const a=(i*.479+h*14)%1-.5;
      g.box(0x5c6186,x+a*(w-.841),h+.024,z+Math.sin(45*i+z)*.312*d,.054+i*.021,.004,.012);
    }
  }
}

// Recess the seating and juice counter *behind* the wall line. Keep an
// uninterrupted perimeter lane even during a pair of split fronts.
function lounge(parent,side,mid){
  const bank=joint(parent,side<0?'Listening booths':'Soda fountain',side*15,0,mid);
  bank.rotation.y=-side*Math.PI/2;
  const g=makeBatch(),glow=makeBatch(),c=side<0?aqua:pink;
  g.box(navy,0,6.5,-2.38,13.9,13,.36);
  for(let i=-12;i<=12;i++)for(let j=0;j<8;j++){
    const col=[0x255874,0x204062,0x263c5f,0x25546c][(i*i+j*13+93)%4];
    g.box(col,i*.55,j*.54+.286,-2.185,.529,.519,.067);
  }
  g.box(iron,0,-.114,-1.01,13.9,.211,2.4);
  for(const s of sides){
    g.box(iron,s*6.67,6.6,-1,.39,13.2,2.64);
    g.box(steel,s*6.36,6.6,-1,.26,13.2,2.41);
    g.box(brass,s*6.33,1.62,.24,.38,.28,.16);
  }
  if(side<0)for(let i=-1;i<=1;i++){
    const x=i*3.43;
    g.box(0x6e2c58,x,.352,-1.221,3.31,.679,1.495,.126);
    g.box(0xb54375,x,1.151,-1.806,3.28,1.161,.516,.214);
    for(const s of [-1,0,1]){
      g.box(0xcb457c,x+s*1.062,.73,-1.246,1.034,.22,1.228,.103);
      g.box(0x98345f,x+s*1.062,1.249,-1.53,1.006,.867,.192,.09);
    }
    g.drum(steel,x,.451,-.346,.107,.882);
    g.drum(0xe5a46a,x,.921,-.346,.609,.103);
    g.drum(iron,x,1.004,-.346,.138,.112);g.ball(gold,x,1.138,-.346,.124);
    glow.pool(x,1.169,-.212,.431,.54,gold,.37);
  }else{
    g.box(iron,0,.653,-.714,10.24,1.3,.678,.12);
    g.box(pearl,0,1.302,-.714,10.4,.161,.791,.07);
    g.box(pink,0,1.162,-.365,10.18,.061,.077);
    for(let i=-3;i<=3;i++){
      const x=i*1.372;
      g.drum(steel,x,.4,-.12,.091,.763);
      g.drum(black,x,.714,-.12,.359,.131);
      g.drum(0xc14386,x,.793,-.12,.372,.129);
    }
    for(let k=0;k<2;k++){
      const y=2.284+k*1.143;
      g.box(iron,0,y,-1.916,10,.142,.534);
      g.box(pink,0,y,-1.621,14,.051,.054);
      for(let i=-11;i<=11;i++){
        if((i+21)%7<2)continue;
        const x=i*.411,h=.357+.067*(i*i%4),col=[0x46bfa8,0xfb7973,0xe5a137][(i+1)**2%3+k===2?2:(i+18)%3];
        g.drum(col,x,y+.071+h*.5,-1.869,.132,h,undefined,.76,8);
        g.drum(pearl,x,y+.255,-1.869,.133,.152,undefined,1,8);
        g.drum(col,x,y+h+.148,-1.869,.061,.236,undefined,.83,8);
      }
    }
  }
  g.box(ink,0,5.16,-.54,12.7,1.13,1.22);
  g.box(c,0,4.807,.144,12.7,.088,.164);
  for(const x of [-3.5,0,3.5]){
    g.box(iron,x,7.41,-.087,2.34,3.72,.899,.132,[.131,0,0]);
    driver(g,x,7.97,.478,.844,c);driver(g,x,6.385,.278,.557,purple);
    glow.pool(x,4.96,.241,3.73,1.361,c,.174);
    glow.pool(x,2.74,-1.418,3.33,2.75,c,.16);
  }
  g.mesh(bank,'Club alcove');glow.mesh(bank,'Undercounter spills',true);
}

// The two listening booths now face the checkpoint gallery. A brass
// threshold and a relay lamp register the lower stop without a route marker.
function gallery(parent,s,g){
  const mid=(s.front+s.apron)/2,seal=makeBatch();
  g.box(ink,0,-.2,mid,30,.38,13.5);
  for(let i=-10;i<10;i++)for(let j=0;j<9;j++){
    const x=i*1.5+.75,z=s.apron+j*1.5+.75;
    g.box((i+j)%2?0x37365c:0x2a3250,x,-.062,z,1.474,.124,1.474);
  }
  for(const sign of sides){
    for(const x of [2.17,2.33,13.78])g.box(brass,sign*x,.004,mid,.033,.009,13.44);
    for(const x of [4,6,8,10,12]){
      for(const z of [-35.54,s.front-.66]){
        if(z>s.front-1&&Math.abs(sign*x-s.bath.u)<s.bath.opening+.94)continue;
        g.box(steel,sign*x,.011,z,1.88,.025,.293);
        for(let i=-6;i<=6;i++)g.box(black,sign*x+i*.134,.027,z,.064,.01,.224);
      }
    }
  }
  g.box(iron,0,.006,s.apron+.095,29.4,.023,.19);
  for(const z of [s.apron+.02,s.apron+.17])g.box(brass,0,.02,z,29.4,.022,.042);
  g.drum(black,0,.006,s.checkpointV,1.482,.024,undefined,1,48);
  for(const r of [1.05,1.41])g.ring(brass,0,.025,s.checkpointV,r,.026,forward);
  for(let i=0;i<16;i++){
    inlay(seal,ice,1.24,.041,i*tau/16,.282,4,
      (a,r)=>[Math.cos(a)*r,.031,s.checkpointV+Math.sin(a)*r]);
  }
  // Stamped twin wave insignia matches the casting over the lift.
  for(const y of [-.19,.19])for(let i=0;i<14;i++){
    const pt=j=>[-.83+.118*j,.043,s.checkpointV+y+.15*Math.sin(j*tau/14)];
    seal.rod(ice,pt(i),pt(i+1),.025,6);
  }
  const relay=seal.mesh(parent,'Lower landing relay');relay.material=relay.material.clone();
  return ()=>relay.material.color.set(s.checkpoint||s.clear?aqua:0x856e68);
}

// The 64 little horns are recessed. A single radial section models the
// steel surround, rubber suspension, cone and cap with no hidden backs.
function wallHorn(g,lamp,x,y,r){
  const rim=[[1,0,black],[.945,.08,steel],[.85,.08,iron],[.77,.15,black],
    [.69,.14,ink],[.63,.195,iron],[.56,.19,black],[.3,.07,0x403555],[.19,.195,ink],[0,.237,navy]];
  const pt=(a,w,z)=>[x+w*r*Math.cos(a),y+w*r*Math.sin(a),.194+z*r];
  for(let j=1;j<rim.length;j++){
    const [w,z,c]=rim[j],[u,t]=rim[j-1];
    for(let k=0;k<20;k++){
      const a=k*tau/20,b=(k+1)*tau/20;
      const gain=.82+.29*Math.sin(a)+.13*Math.cos(a);
      g.quad(pt(a,u,t),pt(b,u,t),pt(b,w,z),pt(a,w,z),c,[gain,gain,gain*.9,gain*.9]);
    }
  }
  inlay(lamp,ice,.79,.074,0,tau,24,(a,w)=>pt(a,w,.196));
}

// The paired horizontal horns live in the wall lining, well outside the
// boot contour. Each line has a treble and bass diaphragm and its own bus.
function sideBank(parent,s,dir){
  const id=dir<0?'left':'right',rail=joint(parent,id+' channel',dir*15,0,-48.15);
  rail.rotation.y=-dir*Math.PI/2;
  const g=makeBatch(),low=makeBatch(),high=makeBatch(),glow=makeBatch();
  g.box(ink,0,7.5,-.36,24.95,15.1,.69);
  for(let j=0;j<8;j++){
    const x=(j-3.5)*3;
    const c=(j%2?0x25426a:0x26385a);
    g.box(navy,x,1,0,2.96,2.01,.21,.07);
    g.box(iron,x,1.97,.108,2.92,.11,.236);
    for(const k of sides){
      const X=x+k*.734;
      g.box(black,X,.936,.123,1.417,1.759,.087,.04);
      wallHorn(g,low,X,.57,.469);
      wallHorn(g,high,X,1.39,.31);
      for(const l of sides)g.box(brass,X+l*.535,1.372,.196,.038,.521,.044);
    }
    for(let k=0;k<10;k++){
      g.box(k%5?c:iron,x,2.362+k*.591,0,2.877,.542,.171);
    }
    for(let k=0;k<8;k++)g.box(ink,x,8.71+.246*k,.063,2.742,.116,.154);
    g.box(steel,x-1.477,6.67,.033,.108,9.33,.33);
    g.box(brass,x-1.477,6.857,.198,.048,7.63,.058);
    if(j%2===0){
      const X=x+1.5,tint=dir<0?aqua:pink;
      g.box(ink,X,5.137,-.095,2.42,4.754,.612,.163);
      driver(g,X,5.837,.226,.973,tint);
      driver(g,X,4.033,.226,.708,purple);
      glow.pool(X,5.82,.584,2.37,2.21,tint,.23);
    }
  }
  for(const y of [2.108,10.93]){
    g.box(brass,0,y,.145,24.45,.068,.237);
    g.box(dir<0?aqua:pink,0,y+.064,.218,24.25,.038,.064);
  }
  for(const [m,y] of [[low,.536],[high,1.382]])m.box(ice,0,y,.34,24.26,.067,.064);
  g.mesh(rail,'Enamel channel strip');glow.mesh(rail,'Side fills',true);
  const buses=[low.mesh(rail,'Kick cones'),high.mesh(rail,'Upper cones')];
  for(const m of buses)m.material=m.material.clone();
  return beat=>{
    const w=pressure(s,id,beat);
    for(const [i,m] of buses.entries()){
      m.visible=!!w&&i===+w.w.overhead;
      if(m.visible)m.material.color.set(w.color).multiplyScalar(.18+1.15*w.power);
    }
  };
}

function pipeGallery(g,side){
  const x=side*14.468;
  for(const [y,r] of [[9.66,.229],[11.11,.365]]){
    g.rod(steel,[x,y,-72.7],[x,y,-22.52],r,16);
    for(let k=0;k<12;k++){
      const z=-25.3-k*4;
      g.drum(brass,x,y,z,r+.123,.433,forward);
      g.drum(iron,x,y,z+.172,r+.142,.063,forward);
    }
    for(const z of [-71.6,-23.6]){
      g.rod(steel,[x,y,z],[x,1,z],r);
      g.ball(steel,x,y,z,r+.034);g.drum(brass,x,y-.57,z,r+.098,.21);
    }
  }
}

function* structure(parent,s){
  const g=makeBatch(),glow=makeBatch();
  const lights=floorLights(parent,s,g),relay=gallery(parent,s,g),banks=[];
  yield;
  for(const b of s.cabinets)roadCase(g,b);
  yield;
  g.box(ink,0,15.19,-47.75,31,.39,51.5);
  const {u,opening,lintel}=s.bath;
  g.box(ink,0,7.56,s.back-.2,30.6,15.21,.42);
  g.box(navy,0,10.5,s.front+.16,30.4,9.44,.346);
  // Keep the lift surround intact. Only the booth-side return has a sill.
  for(const [l,r] of [[-15.005,u-opening],[u+opening,-s.shaft.half],[s.shaft.half,15.005]])
    g.box(iron,(l+r)/2,2.884,s.front+.11,r-l,5.844,.268);
  g.box(iron,u,(lintel+5.806)/2,s.front+.11,opening*2,5.806-lintel,.268);
  for(const dir of sides){
    lounge(parent,dir,(s.front+s.apron)/2);pipeGallery(g,dir);banks.push(sideBank(parent,s,dir));
    // Back the two recesses, including their floor and roof reveals.
    g.box(ink,17.7*dir,7.4,-29.25,.33,15.5,14.1);
    for(const y of [-.27,13.21])g.box(ink,16.2*dir,y,-29.25,3.1,.3,14);
    yield;
    g.box(ink,15.12*dir,7.5,-66.72,.41,15.1,12.57);
    g.box(ink,15.15*dir,12.1,-29.25,.45,6.26,14.1);
    g.box(steel,2.9*dir,2.88,s.front-.34,.501,5.9,.759);
    g.box(brass,2.911*dir,2.731,s.front-.742,.314,5.43,.085);
    g.box(gold,2.911*dir,3.137,s.front-.82,.089,3.46,.043);
    // Narrow the two vent panels flanking the pocket shutter.
    for(const x of dir<0?[4.34,8.98,11.4]:[5,8.2,11.4]){
      const narrow=dir<0&&x<11;
      g.box(navy,x*dir,2.86,s.front-.13,narrow?1.68:3.09,5.542,.114);
      for(let j=0;j<7;j++)g.box(iron,x*dir,2+j*.155,s.front-.221,narrow?1.18:1.756,.078,.18);
      g.drum(brass,x*dir,4.408,s.front-.345,.248,.77);
      g.drum(gold,x*dir,4.408,s.front-.345,.253,.482);
      glow.pool(x*dir,4.408,s.front-.626,.856,.935,gold,.229);
    }
    for(const x of [8.9,12.54]){
      g.box(iron,x*dir,7.5,-72.87,3.55,14.89,.31);
      for(let j=0;j<9;j++)g.box(navy,x*dir,6.358+j*.456,-72.66,3.16,.247,.145);
      for(const y of [5.98,10.818])g.box(purple,x*dir,y,-72.574,3.12,.078,.113);
    }
    for(const x of [4.732,8.6,13.81]){
      g.box(iron,x*dir,7.5,-72.429,.489,14.93,.37);
      g.box(steel,x*dir,7.5,-72.223,.166,14.93,.08);
    }
    for(const x of [1,2.27,3.54,4.81]){
      g.box(navy,x*dir,9.2,-72.523,1.11,6.3,.26);
      glow.pool(x*dir,9.37,-72.08,2.64,4.532,dir>0?pink:aqua,.079);
    }
    // The backstage risers sit in the same enamel tiled surround.
    for(let k=0;k<16;k++)for(let j=0;j<8;j++)g.box(j===0?steel:(j+k)%3?0x205775:0x25748b,
      dir*14.86,5.621+j*.487,-72.462+.717*k,.11,.461,.693);
  }
  // Twin wave stamp above the way back to the lift.
  for(let i=0;i<3;i++){
    const r=1.47-.251*i;
    g.ring(i===1?brass:iron,0,8.641,s.front-.36,r,.079);
  }
  for(const y of [8.486,8.827])for(let i=0;i<14;i++){
    const p=j=>[-.88+.126*j,y+.159*Math.sin(j*.44879),s.front-.431];
    g.rod(aqua,p(i),p(i+1),.039,7);
  }
  for(const dir of sides)for(let j=0;j<6;j++){
    const x=dir*(3.061+j*2.132);
    g.box(ink,x,9.157,s.front-.097,2.067,5.69,.131);
    for(const h of [7.415,10.69])g.box(iron,x,h,s.front-.194,1.905,.071,.08);
    for(const k of sides)g.box(steel,x+k*.863,8.54,s.front-.208,.038,1.952,.091);
    if(j%2===1)for(let i=0;i<8;i++)g.box(navy,x,7.836+i*.174,s.front-.217,1.356,.104,.13);
  }
  for(const y of [11.348,11.977]){
    g.rod(steel,[-14.256,y,s.front-.607],[14.256,y,s.front-.607],.161);
    for(let i=-4;i<=4;i++)g.drum(brass,i*3.22,y,s.front-.607,.213,.225,across);
  }
  g.box(ink,0,6.228,s.front-.208,6.6,.842,.847);
  for(const y of [6.02,6.34])g.box(gold,0,y,s.front-.662,5.746,.103,.094);
  for(let i=-7;i<=7;i++)g.box(navy,i*2,14.876,-47.75,.12,.287,50.5);
  for(const z of [-70,-61,-51,-41,-33,-25]){
    for(const y of [13.12,14.344])g.box(iron,0,y,z,30,.21,.36);
    for(let k=0;k<20;k++){
      const x=-15+k*1.5;
      g.rod(0x53557a,[x,13.12,z],[x+.75,14.344,z],.085,6);
      g.rod(iron,[x+.75,14.344,z],[x+1.5,13.12,z],.085,6);
      g.box(steel,x,13.738,z,.093,1.21,.177);
    }
  }
  g.mesh(parent,'Enamel house · service trusses · bolted cabinets');
  glow.mesh(parent,'Neon wash',true);
  return (beat,joy)=>{lights(beat,joy);relay();for(const lamp of banks)lamp(beat)};
}

// One closed profile for sweeps and circular waves. Its two bright rails
// are the exact leading and trailing contacts, joined by a held membrane.
// Clip in radial distance so no arc bends back or leaks into the gallery.
function ribbon(parent,s){
  const count=144,stride=count+1;
  const profile=[[0,0,.52],[0,.32,.88],[0,1,.27],[.03,1,.098],[.07,.59,.06],
    [.50,.52,.046],[.93,.6,.091],[.985,1,.58],[1,1,1.12],[1,.76,.35],[1,.22,.57],[1,0,1.06],[.965,0,.13],[.09,0,.017],[0,0,.24]];
  const geometry=new T.BufferGeometry(),indices=[],n=profile.length*stride;
  const points=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage);
  const colors=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage);
  const dirs=Array.from({length:stride},(_,i)=>[Math.cos(i*tau/count),Math.sin(i*tau/count)]);
  const spans=new Float32Array(stride);
  for(let i=0;i<count;i++)for(let j=0;j<profile.length-1;j++){
    const k=j*stride+i;
    indices.push(k,k+1,k+stride,k+1,k+stride+1,k+stride);
  }
  geometry.setAttribute('position',points);geometry.setAttribute('color',colors);geometry.setIndex(indices);
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,fog:false,toneMapped:false,
    transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  mat.forceSinglePass=true;
  const mesh=new T.Mesh(geometry,mat);mesh.name='Travelling pressure ridge';mesh.frustumCulled=false;parent.add(mesh);
  const limit=s.half-.4,lip=s.gate+.34;
  const tints=profile.map(()=>new T.Color());
  let last;
  return w=>{
    mesh.visible=!!w;if(!w)return;
    const stage=w.source==='stage',direction=w.x<0?1:-1;
    if(last!==w){
      last=w;
      for(let i=0;i<stride;i++){
        const [dx,dz]=dirs[i];
        spans[i]=w.radial?Math.min(w.span,
          dx===0?Infinity:((dx>0?limit:-limit)-w.x)/dx,
          dz===0?Infinity:((dz>0?s.apron:lip)-w.z)/dz):w.span;
      }
      for(let j=0;j<profile.length;j++){
        tints[j].set(w.overhead?treble:bass);
        if(j===8||j===11||j===1)tints[j].lerp(new T.Color(ice),j===8?.69:.28);
        tints[j].multiplyScalar(profile[j][2]*(1+.13*w.big));
      }
    }
    for(let i=0;i<stride;i++){
      const [dx,dz]=dirs[i],end=spans[i],bright=w.tail>=end?0:1;
      for(let j=0;j<profile.length;j++){
        const [a,b]=profile[j],r=Math.min(end,w.tail+(w.lead-w.tail)*a);
        const x=w.radial?w.x+r*dx:stage?limit*(2*i/count-1):w.x+direction*r;
        const z=w.radial?w.z+r*dz:stage?w.z+r:lip+(s.apron-lip)*i/count;
        const y=w.low+(w.high-w.low)*b;
        const k=j*stride+i,c=tints[j];
        points.setXYZ(k,x,y,z);colors.setXYZ(k,bright*c.r,bright*c.g,bright*c.b);
      }
    }
    colors.needsUpdate=points.needsUpdate=true;
  };
}

function rigging(parent,s){
  const g=makeBatch(),corona=makeBatch(),mirror=makeBatch(),masts=[];
  let beam;
  for(const z of [-43,-33])for(const x of [-12,-8,-4,4,8,12]){
    const c=(x===8||x===-4||x===-12)!==(z===-33)?aqua:pink;
    g.rod(steel,[x,13.08,z],[x,12.55,z],.071);
    g.drum(black,x,12.488,z,.38,.653);
    g.drum(iron,x,12.263,z,.419,.168);
    g.drum(c,x,12.137,z,.344,.113);
    const a=makeBatch();
    a.pool(0,-.086,0,.89,.89,c,.375,'y');
    for(let i=0;i<14;i++){
      const point=(j,y,r)=>[Math.cos(tau*j/14)*r,y,Math.sin(tau*j/14)*r];
      // Concentric shells soften the edge even when the lens is
      // inside a pan. The shaft thins quickly below the lamp.
      for(const r of [1.23,1.83,2.31,2.79]){
        const at=(j,f)=>point(j,-13.79*f,.253+r*f);
        for(const [u,v] of [[0,.28],[.28,.64],[.64,1]]){
          const f=.198*(1-u)**5,h=.198*(1-v)**5;
          a.quad(at(i,u),at(i,v),at(i+1,v),at(i+1,u),c,[f,h,h,f]);
        }
      }
    }
    const light=a.mesh(parent,'Par wash',true);
    beam??=light.material.clone();light.material=beam;
    light.position.set(x,12.08,z);
    corona.pool(x,12.071,z+.21,.934,.927,c,.64);
    masts.push({light,x,z});
  }
  // Real tiled sphere, cut square facets separated by a dark grout core.
  g.rod(steel,[0,15,-48.8],[0,12.69,-48.8],.073);
  mirror.ball(ink,0,0,0,.941);
  for(let i=0;i<22;i++)for(let j=0;j<13;j++){
    function pt(k,l){
      const a=tau*k/22,b=Math.PI*l/13;
      return [.992*Math.sin(b)*Math.cos(a),.992*Math.cos(b),.992*Math.sin(b)*Math.sin(a)];
    }
    const col=[aqua,0x9578bd,0x6786bb,0xce98ed,pearl,pink,0x8585d1,0x54488e,ice][(i*i+5*j+i*j)%9];
    mirror.quad(pt(i+.038,j+.042),pt(i+.962,j+.042),pt(i+.962,j+.958),pt(i+.038,j+.958),col,[.54,.92,.83,.45]);
  }
  const ball=mirror.mesh(parent,'Mirror ball');ball.position.set(0,11.59,-48.8);
  corona.pool(0,11.59,-49,3.48,3.48,purple,.459);
  g.mesh(parent,'Lighting gantry');corona.mesh(parent,'Mirror wash',true);
  const sparkle=makeBatch();
  for(let i=0;i<206;i++){
    const a=i*2.4,r=1+11.4*((i*17)%79)/79;
    const x=r*Math.cos(a),z=r*Math.sin(a);
    sparkle.pool(x,.039,z,.067+(i%9)*.013,.061,ice,.54,'y');
  }
  const glitter=sparkle.mesh(parent,'Moving mirror flecks',true);glitter.position.z=-30;
  return (beat,t,joy)=>{
    beam.opacity=.064+.019*joy;ball.rotation.y=beat*.49;glitter.visible=joy>.23;
    glitter.rotation.y=-beat*.16;
    for(const {light,x,z} of masts){
      const a=beat*.475+x;
      light.rotation.z=-x*.016+(.105+.21*joy)*Math.cos(a);
      light.rotation.x=(z===-43?.152:-.164)+(.136+.185*joy)*Math.sin(a);
    }
  };
}

function barricade(parent,s){
  const g=makeBatch(),cage=makeBatch(),border=makeBatch(),hurt=makeBatch();
  const z=s.gate;
  g.box(black,0,.022,z,30,.049,.6);
  for(const sign of sides){
    g.box(steel,sign*14.43,5.642,z,.553,11.31,.736);
    g.box(ink,sign*14.43,5.54,z+.41,.383,10.87,.12);
    g.box(gold,sign*14.43,5.54,z+.504,.093,10.77,.07);
    g.box(iron,0,.053,z+sign*.295,29.64,.094,.103);
  }
  g.box(iron,0,11.146,z,30,.729,.716);
  g.box(black,0,10.823,z,29.1,.159,.533);
  for(let j=0;j<28;j++){
    const x=j-13.5;
    // Even count keeps the centre line of the face between bars.
    g.box(iron,x,13.23,z,.104,3.51,.184);
    cage.box(steel,x,5.42,0,.128,10.67,.182);
    cage.box(ink,x+.032,5.42,.104,.059,10.66,.041);
    cage.box(0xe69273,x-.049,5.42,.107,.024,10.66,.027);
    for(const y of [.423,9.898]){
      cage.box(iron,x,y,0,.178,.543,.236);
      cage.box(brass,x,y,0,.203,.106,.247);
    }
    cage.box(pink,x,1.136,.128,.088,.481,.037);
    g.box(ink,x,.156,z,.461,.246,.321);
    g.box(steel,x,.216,z,.358,.137,.347);
  }
  for(const y of [.239,10.423]){
    cage.box(ink,0,y,0,28.66,.276,.354);
    cage.box(brass,0,y+.1,.178,28.68,.088,.067);
    cage.box(pink,0,y,.192,28.75,.065,.054);
  }
  const bars=cage.mesh(parent,'Hydraulic grille');bars.position.z=z;
  // The interlock itself charges up on the last two beats. This has a
  // different silhouette to the low, lane-specific launch warning.
  const charge=makeBatch();
  for(let i=0;i<28;i++){
    const x=i-13.5;
    charge.quad([x-.032,0,0],[x+.032,0,0],[x+.032,10.43,0],[x-.032,10.43,0],gold);
    for(const sign of sides)charge.quad([x,0,0],[x+.19*sign,0,0],[x+.19*sign,10.43,0],[x,10.43,0],gold,[.671,0,0,.671]);
  }
  const arc=charge.mesh(parent,'Overload bus',true);
  arc.position.set(0,.17,z+.238);arc.material=arc.material.clone();
  const caps=[],counter=makeBatch();
  for(let j=0;j<12;j++){
    const x=(j-5.5)*2.25;
    g.box(black,x,11.145,z+.412,2.17,.458,.181);
    if(!j){
      border.box(gold,0,0,.109,1.946,.263,.096,.038);
      caps.push(border.mesh(parent,'Capacitor'));
    }
    else{const m=caps[0].clone();parent.add(m);caps.push(m)}
    caps[j].position.set(x,11.146,z+.424);
    g.box(ink,(j-5.5)*.719,5.071,-67.419,.691,.328,.19);
    counter.box(gold,(j-5.5)*.719,5.071,-67.3,.596,.147,.06);
  }
  const remaining=counter.mesh(parent,'Overload decay');
  g.mesh(parent,'Docking shoes and header');
  const glow=makeBatch(),lamps=makeBatch();
  for(let j=-14;j<=14;j++){
    const a=j-.49,b=j+.49;
    lamps.box(ice,j,0,0,.942,.142,.068,.037);
    for(const y of [-.4,.4])glow.quad([a,0,0],[b,0,0],[b,y,0],[a,y,0],ice,[.88,.88,0,0]);
  }
  const warning=glow.mesh(parent,'Loaded horns',true),cores=lamps.mesh(parent,'Emitter bank');
  cores.position.z=warning.position.z=z+.32;
  for(const m of [cores,warning])m.material=m.material.clone();
  const blow=makeBatch();
  for(const h of [0,1,2,3,4,5,6]){
    blow.quad([-15,h,0],[15,h,0],[15,h+.74,0],[-15,h+.74,0],aqua,[.31,.31,0,0]);
  }
  const recovery=blow.mesh(parent,'Return blast',true);
  for(let i=0;i<85;i++){
    const x=(i*7%83)/83*28-14;
    hurt.box(i%3?gold:ice,x,(i*11%23)/8,(i*5%31)/19,.043,.094+.13*(i%2),.049,0,[0,0,Math.sin(i)*.85]);
  }
  const sparks=hurt.mesh(parent,'Arc fragments');sparks.position.z=z;
  return (beat,wind)=>{
    bars.visible=s.curtain>0;
    bars.scale.y=Math.max(.001,s.curtain);
    for(const [i,cap] of caps.entries()){
      cap.visible=s.vulnerable?i<75-beat:s.mode==='fight'&&i<Math.floor(Math.max(0,beat-48)*.83);
    }
    remaining.visible=s.vulnerable;
    if(remaining.visible)remaining.geometry.setDrawRange(0,36*Math.ceil(75-beat));
    const crash=s.vulnerable?clamp((beat-63)*1.15):1;
    const rising=s.mode==='fight'&&beat>61;
    arc.visible=rising||crash<.36;
    arc.scale.y=rising?wind:s.curtain;
    arc.material.opacity=rising?.293+.47*wind:1.46*clamp(1-crash/.36);
    sparks.visible=crash<1;sparks.scale.y=.08+Math.sin(Math.PI*crash);sparks.position.y=-.35*crash;
    sparks.scale.z=crash*1.76;
    recovery.visible=s.returnV!==null;
    if(recovery.visible)recovery.position.z=s.returnV;
    const firing=pressure(s,'stage',beat);
    cores.visible=warning.visible=!!firing;
    if(firing){
      const {w,power,color}=firing;
      const {low,high}=beat<w.at?s.band(w):w;
      for(const m of [cores,warning]){
        m.position.y=(low+high)/2;m.material.color.set(color).multiplyScalar(power);
        m.scale.y=.46+.94*power;
      }
    }
  };
}

function spectrum(parent,s){
  const m=makeBatch(),beatLights=[],pulses=[],shocks=[];
  for(const sign of sides){
    for(const k of [0,1,2,3]){
      const x=sign*(1+1.27*k);
      const band=makeBatch();
      for(let i=0;i<13;i++)band.box(i<5?aqua:i<9?purple:pink,0,.191+.445*i,0,1.011,.39,.13);
      const v=band.mesh(parent,'Rear spectrum');v.position.set(x,6.24,-54.254);beatLights.push(v);
    }
    const x=sign*6.75;
    const cone=makeBatch();
    for(const r of [1,1.18])cone.ring(r===1?ice:gold,0,0,0,r,.023);
    const shock=cone.mesh(parent,'Overloaded woofer',true);
    shock.position.set(x,8.57,-49.06);shock.material=shock.material.clone();shocks.push(shock);
    const g=makeBatch();g.ring(aqua,0,0,0,1.039,.062);
    const pulse=g.mesh(parent,'Woofer pulse');
    pulse.position.set(x,8.557,-49.456);pulses.push(pulse);
    for(let j=0;j<3;j++){
      const arc=makeBatch();arc.ring(aqua,0,0,0,1.6+.355*j,.033,undefined,1.19,sign<0?-.595:Math.PI-.595);
      const a=arc.mesh(parent,'SPL');a.position.set(x,8.57,-49.29);pulses.push(a);
    }
    m.pool(x,8.59,-49.28,2.62,2.62,aqua,.194);
  }
  const spill=m.mesh(parent,'Cone light',true);
  return (beat,press,wind,joy)=>{
    for(const m of shocks){
      m.visible=s.vulnerable&&s.flash>0;
      if(m.visible){
        const t=1-s.flash/.48;
        m.material.opacity=1.46*(1-t);m.scale.setScalar(1+3.59*t);
        m.position.z=-49.06+2.81*t;
      }
    }
    for(const [i,v] of beatLights.entries()){
      v.scale.y=.22+.43*(.5+.5*Math.sin(beat*1.57+i*2.791))+.211*press+.166*wind;
      if(s.vulnerable)v.scale.y=.132+.04*Math.sin(beat*6.28+i*1.86);
    }
    for(const [i,a] of pulses.entries()){
      const k=i%4;
      if(k){
        a.visible=!s.vulnerable&&(press>.14*k||wind>.19*k||joy>.1);
        a.scale.setScalar(.93+.074*wind+.055*press);
      }else{
        a.scale.setScalar(.97+press*.085+.056*wind);a.position.z=-49.46+.23*press;
      }
    }
    spill.visible=press>.39||wind>.2;
  };
}

// The telescoping entrance grille closes from the ceiling above the
// existing brass threshold. Only the camera-side leaf is hidden; the
// player collision stays closed through all phases and opens on victory.
function entranceGrille(parent,s){
  const head=makeBatch(),leaf=makeBatch();
  head.box(ink,0,s.roof-.17,s.apron,2*s.half,.34,.56);
  head.box(steel,0,s.roof-.35,s.apron-.25,2*s.half,.12,.11);
  for(const dir of sides)head.box(brass,dir*(s.half-.18),s.roof/2,s.apron,.19,s.roof,.35);
  head.mesh(parent,'Entrance grille rails');
  const g=joint(parent,'Dancefloor rear safety grille',0,s.roof,s.apron);
  for(let i=0;i<=34;i++){
    const x=-s.half+i*2*s.half/34;
    leaf.box(steel,x,-s.roof/2,0,.11,s.roof,.13);
    leaf.box(ink,x+.08,-s.roof/2,.018,.04,s.roof,.08);
  }
  for(const h of [.2,5.1,10.1,s.roof-.18]){
    leaf.box(iron,0,-h,0,2*s.half,.16,.21);
    leaf.box(h===s.roof-.18?aqua:brass,0,-h,.115,2*s.half,.045,.035);
  }
  leaf.mesh(g,'Retractable safety grille leaf');
  return (eye,player)=>{
    const k=s.entryGateClose;
    const blocking=eye&&player&&s.V(eye)>s.apron-.15&&s.V(player)<s.apron;
    g.visible=k>.001&&!blocking;
    g.scale.y=Math.max(.001,k);
  };
}

// The approach and interlock give several frames to assemble the room.
export function* installClub(parent,s,contact){
  const light=yield* structure(parent,s);
  yield;
  const proscenium=joint(parent,'Stage rig',0,0,s.gate+42.6);
  const rig=rigging(proscenium,s);
  yield;
  const gate=barricade(parent,s),equalizer=spectrum(proscenium,s),rearGate=entranceGrille(parent,s);
  yield;
  const bathroom=galleryBathroom(parent,s);
  yield;
  const dj=discJockey(parent,s,contact),waves=Array.from({length:4},()=>ribbon(parent,s));
  let guests,guestBuild;
  return (eye,player,time)=>{
    rearGate(eye,player);
    bathroom();
    const show=s.mode==='finale',t=s.age,joy=ease((s.cheer-s.finale.victory)/2.0685);
    // Brake to a stop in the blackout. The last eight victory beats feed
    // straight into the downbeat of the loop.
    const beat=show?Math.min(s.beat*1.44,6)+Math.max(0,s.cheer-s.finale.friendly)/s.dance.unit:
      s.track?s.beat:s.age*.886;
    const press=s.vulnerable||show&&s.cheer<s.finale.friendly?0:(1-beat%1)**3;
    const w=s.warning;
    const rise=s.mode==='fight'?ease((beat-61)/1.93):0;
    const wind=w?ease((beat-w.warning)/(w.at-w.warning)):rise;
    const punch=ease(s.flash/.19);
    gate(beat,wind);equalizer(beat,press,wind,joy);light(beat,joy);rig(beat,t,joy);
    for(let j=0;j<waves.length;j++)waves[j](s.waves[j],t);
    dj(beat,t,press,wind,punch,time);
    // Assemble the hidden afterparty during the enclosed lift ride and
    // the fight, one guest per render. Do not make anyone visible until
    // the actual clear. A direct final-blow Jump To can legitimately
    // arrive faster than the preparation; finish its remaining work
    // only if the victory has already begun outside the moving car.
    if(!guests&&s.inside){
      guestBuild??=prepareDanceGuests(parent,s,false,contact);
      let next;
      do{
        next=guestBuild.next();
        if(next.done){guests=next.value;guestBuild=null}
      }while(s.clear&&!s.ride&&!next.done);
    }
    guests?.(time);
  };
}

// The service bay shares the stage's enamel, speaker rings and baked
// neon. Local zero is the sill. The door retracts into the solid header.
function galleryBathroom(parent,s){
  const {u,opening:w,lintel:h,half:B,depth:D,height:H}=s.bath;
  const root=joint(parent,'Gallery washroom',u,0,s.front);
  root.rotation.y=Math.PI;
  const frame=makeBatch(),leaf=makeBatch(),spill=makeBatch();
  const teal=0x187d89,chrome=0xabc9db,china=0xf9f3e5;
  for(const k of sides){
    const x=k*(w+.086);
    frame.box(iron,x,h/2,0,.18,h,1.01);
    frame.box(steel,x,h/2,.49,.224,h,.14,.035);
    frame.box(brass,x,.22,.5,.24,.44,.18,.032);
    frame.box(k<0?aqua:pink,x,1.79,.573,.042,2.49,.04);
    frame.box(brass,x,1.54,-.52,.083,3.08,.038);
    for(const y of [.14,.32,h-.1])frame.drum(ink,x,y,.601,.028,.024,forward,1,6);
  }
  frame.box(iron,0,h+.119,0,w*2+.4,.24,1.04);
  frame.box(ice,0,h-.008,.36,1.96,.036,.11);
  frame.box(brass,0,.014,-.04,2*w,.032,1.14);
  frame.box(ink,0,h+.405,.36,2*w+.43,.735,.34,.095);
  // Enamel restroom pictograms, visible with the door up or down.
  for(const k of sides){
    const x=k*.216,y=h+.39,c=k<0?aqua:pink;
    frame.drum(c,x,y+.195,.544,.068,.048,forward);
    frame.box(c,x,y+.016,.544,.134,.187,.05,.02);
    if(k>0)frame.quad([x-.066,y+.074,.573],[x+.066,y+.074,.573],
      [x+.136,y-.107,.573],[x-.136,y-.107,.573],c);
    for(const a of sides){
      frame.rod(c,[x+a*.05,y+.09,.55],[x+a*.138,y-.045,.55],.025);
      frame.box(c,x+a*.041,y-.146,.544,.054,.186,.05,.017);
    }
    frame.box(brass,k*.819,y,.535,.638,.025,.023);
  }
  frame.box(steel,0,h+.381,.54,.02,.483,.04);
  frame.mesh(root,'Brass sill and washroom marquee');
  leaf.box(navy,0,h/2,-.12,2*w+.02,h+.02,.18);
  leaf.box(teal,0,h/2,-.02,2*w-.14,h-.2,.07,.032);
  leaf.box(iron,0,h/2,.016,2*w-.29,h-.4,.045);
  for(let i=0;i<14;i++)leaf.box(navy,0,.34+i*.187,.048,1.85,.132,.036);
  leaf.box(brass,0,.187,.064,2*w-.23,.198,.061,.026);
  leaf.drum(ink,0,1.57,.081,.379,.073,forward);
  leaf.ring(brass,0,1.57,.117,.351,.028);
  leaf.box(pink,0,1.57,.129,.4,.072,.035,.017);
  const door=leaf.mesh(root,'Pocket shutter');door.position.z=-.18;
  spill.pool(0,.038,.53,1.55,1.88,aqua,.33,'y');
  const welcome=spill.mesh(root,'Light through doorway',true);

  const g=makeBatch(),light=makeBatch();
  // Lap the glazing behind the house wall, with a continuous opaque backing
  // under the grout. Lighting gradients follow the vanity and cubicle tubes.
  g.box(ink,0,-.16,-D/2,2*B+.4,.32,D+.02);
  g.box(navy,0,H+.14,-D/2,2*B+.48,.28,D+.26);
  g.box(ink,0,H/2,-D-.094,2*B+.4,H,.2);
  for(const k of sides){
    g.box(ink,k*(B+.097),H/2,-D/2,.2,H,D+.15);
    g.box(iron,k*(B+w)/2,H/2,-.426,B-w,H,.096);
    g.box(steel,k*(B+w)/2,.118,-.49,B-w,.23,.061);
    g.box(brass,k*(B+w)/2,1.04,-.49,B-w,.051,.04);
    const x=k*1.54,c=k<0?aqua:pink;
    g.box(ink,x,H-.038,-3.43,.42,.078,3.89);
    g.box(c,x,H-.08,-3.43,.23,.04,3.73);
    g.box(ice,x,H-.103,-3.43,.112,.021,3.58);
    light.pool(x,H-.12,-3.38,1.29,3.32,c,.51,'y');
    light.pool(k*(B-.055),2.81,-3.55,3.14,1.65,c,.31,'x');
  }
  g.box(iron,0,(h+H)/2,-.42,2*w,H-h,.125);
  const glazes=[0x26607a,0x265e78,0x24617d,0x255876,0x246980];
  for(let j=0;j<8;j++)for(let i=0;i<12;i++){
    const x=-B+.25+i*.5,y=.24+j*.48,z=x-B;
    const col=j===0?iron:j===2?0x35afba:j>5?navy:glazes[(j*7+i*i+3*i*j)%5];
    g.box(col,x,y,-D+.01,.485,.467,.05);
    for(const k of sides)if(i!==11)g.box(col,k*(B-.01),y,z,.05,.467,.485);
    if(j===2){
      g.box(brass,x,y+.19,-D+.043,.5,.035,.016);
      for(const k of sides)if(i!==11)g.box(brass,k*(B-.044),y,z,.017,.035,.5);
    }
  }
  for(let i=0;i<10;i++)for(let j=0;j<10;j++){
    const x=-B+.3+i*.6,z=-D+.3+j*.6;
    const tile=(dx,dz)=>[x+dx,.007,z+dz];
    const gain=(a,b)=>{
      const edge=Math.min(B-Math.abs(a),b+D,-b);
      const contact=Math.hypot(a-.76,b+5.14);
      return (.56+.39*Math.cos(a*.85)**2+.38*Math.cos(b*.94)**2)*
        (.41+.59*ease(edge/.89))*(.22+.78*ease(contact/.98));
    };
    g.quad(tile(-.293,-.293),tile(.293,-.293),tile(.293,.293),tile(-.293,.293),
      (i+j)%2?0x374366:0x414f73,[-1,1,1,-1].map((k,n)=>gain(x+k*.3,z+(n<2?-.3:.3))));
  }
  // Soft elongated images of the ceiling tubes in the glazed floor.
  for(const k of sides)light.pool(k*1.54,.013,-3.64,.25,2.16,k<0?aqua:pink,.48,'y');
  light.pool(-1.66,.017,-3.55,1.32,2.8,aqua,.35,'y');
  light.pool(1.68,.018,-3.38,1.49,2.72,pink,.38,'y');
  // Spun porcelain profiles. Continue over the lip and down the inside
  // to the drain so the bowl reads from the raised follow camera too.
  function bowl(x,z,aspect,profile){
    const pt=(i,r,y)=>[x+aspect*r*Math.cos(i*tau/32),y,z+r*Math.sin(i*tau/32)];
    for(let i=0;i<32;i++)for(let j=1;j<profile.length;j++){
      const [r,y]=profile[j-1],[R,Y,c,gain]=profile[j];
      const shade=k=>gain*(.77+.2*Math.sin((k-3)*tau/32));
      g.quad(pt(i,r,y),pt(i+1,r,y),pt(i+1,R,Y),pt(i,R,Y),c,
        [shade(i),shade(i+1),shade(i+1)*1.17,shade(i)*1.17]);
    }
  }
  const sink=-1.806;
  g.box(ink,sink,.44,-5.51,1.88,.74,.86,.07);
  g.box(steel,sink,.81,-5.46,2.16,.166,1.075,.066);
  for(const k of sides){
    g.box(teal,sink+k*.459,.453,-5.071,.87,.61,.096,.04);
    g.box(brass,sink+k*.239,.65,-5.006,.29,.04,.064,.019);
  }
  g.box(aqua,sink,.769,-4.94,1.94,.025,.056);
  bowl(sink,-5.387,1.45,[[.29,.883],[.37,.979,chrome,.86],[.37,1.027,china,1],
    [.31,1.036,china,1.39],[.26,.954,chrome,.93],[.10,.901,china,.86],[0,.9,iron,.49]]);
  g.drum(steel,sink,.908,-5.387,.073,.012);
  for(const x of [sink-.19,sink+.19])g.drum(brass,x,.937,-5.811,.069,.112);
  g.rod(brass,[sink,.881,-5.81],[sink,1.273,-5.81],.048);
  g.rod(brass,[sink,1.273,-5.81],[sink,1.273,-5.516],.048);
  g.ball(brass,sink,1.273,-5.81,.051);
  g.drum(chrome,sink,1.238,-5.516,.055,.114);
  g.box(pink,-.943,1.015,-5.598,.174,.24,.143,.043);
  g.drum(brass,-.943,1.166,-5.598,.028,.082);
  g.box(chrome,-.981,1.21,-5.598,.137,.025,.049);
  // Backlit mirror with a bevel and streaks of reflected tube light.
  const my=2.15;
  g.drum(ink,sink,my,-5.887,.87,.14,forward,1,48);
  g.ring(aqua,sink,my,-5.816,.846,.042);
  g.ring(brass,sink,my,-5.787,.77,.029);
  // A tinted glass gradient and a reflected band of the opposite wall.
  for(let i=0;i<48;i++){
    const edge=(j,k)=>[sink+k*.749*Math.sin(Math.PI*j/48),my+.749*Math.cos(Math.PI*j/48),-5.784];
    const f=j=>.26+1.09*(1-j/48)**2;
    g.quad(edge(i,-1),edge(i,1),edge(i+1,1),edge(i+1,-1),
      i===28||i===29?0xa780bf:0x72c6ec,[f(i),f(i),f(i+1),f(i+1)]);
  }
  for(const [x,y,len,width] of [[-.19,.093,1.28,.133],[.017,.107,1.38,.037],[.27,-.233,1,.071]])
    g.box(0x9fd8eb,sink+x,my+y,-5.772,width,len,.012,0,[0,0,-.432]);
  light.pool(sink,my,-5.944,1.68,1.64,aqua,1.85);
  light.pool(sink,my,-5.745,1.52,1.56,aqua,.23);
  // Open cubicle with an enamel divider, a hinged half leaf and a
  // bent-brass clothes hanger on the panel, facing the entrance.
  g.box(0x305679,-.61,H/2,-4.703,.143,H,2.594);
  g.box(0x304461,2.29,H/2,-3.411,1.42,H,.152);
  for(const x of [-.61,1.585,2.914]){
    g.box(steel,x,H/2,-3.4,.14,H,.188,.029);
    g.box(brass,x,.18,-3.4,.157,.359,.212,.03);
    g.box(x<0?aqua:pink,x,1.57,-3.289,.043,2.316,.028);
  }
  g.box(0x833877,2.249,1.472,-3.303,1.15,2.545,.109,.047);
  for(const y of [.475,2.465])g.drum(brass,2.84,y,-3.24,.055,.212);
  g.rod(brass,[1.799,.97,-3.18],[1.799,1.41,-3.18],.035);
  for(const y of [.97,1.41])g.drum(brass,1.799,y,-3.234,.043,.119,forward);
  g.box(navy,2.246,1.982,-3.24,1.014,.921,.064,.09);
  g.ring(gold,2.246,2.181,-3.184,.094,.022,undefined,Math.PI*1.5,-Math.PI/2);
  for(const k of sides)g.rod(gold,[2.246,2.087,-3.184],[2.246+.39*k,1.817,-3.184],.024);
  g.rod(gold,[1.856,1.817,-3.184],[2.636,1.817,-3.184],.024);
  light.pool(2.246,1.979,-3.15,.78,.703,pink,.39);
  const wc=.758;
  g.box(china,wc,.777,-5.73,.857,.738,.414,.087);
  g.box(chrome,wc,1.132,-5.728,.872,.115,.44,.049);
  g.drum(brass,wc,1.192,-5.7,.078,.023);
  bowl(wc,-5.136,.83,[[.318,.013],[.298,.094,china,.66],[.229,.266,chrome,.84],
    [.431,.421,china,.82],[.518,.552,china,1],[.517,.599,navy,1],
    [.5,.641,china,1.4],[.363,.641,china,1.32],[.33,.548,chrome,.77],[.166,.385,teal,.55],[0,.379,aqua,.48]]);
  g.box(steel,-.519,.85,-4.966,.128,.336,.46,.051);
  g.drum(china,-.346,.863,-4.965,.147,.285,forward);
  g.drum(ink,-.346,.863,-4.966,.058,.297,forward);
  g.box(china,-.211,.735,-4.98,.024,.268,.251);
  // Cornice, brass skirting and the ends of the two pools of light.
  for(const k of sides){
    g.box(steel,k*2.94,H-.107,-3.2,.12,.182,5.51);
    g.box(brass,k*2.938,.145,-3.2,.086,.038,5.51);
    light.pool(k*1.51,3.08,-5.94,1.83,1.43,k<0?aqua:pink,.5);
  }
  g.box(steel,0,H-.108,-5.911,5.93,.18,.12);
  g.box(brass,0,.145,-5.93,5.92,.038,.048);
  const interior=g.mesh(root,'Glazed tile, vanity and open changing stall');
  const glow=light.mesh(root,'Vanity halo and reflected tubes',true);
  return ()=>{
    const k=s.bath.open;
    door.position.y=k*(h+.08);door.visible=k<1;
    interior.visible=glow.visible=welcome.visible=k>0;
    if(k>0)welcome.scale.z=k;
  };
}
