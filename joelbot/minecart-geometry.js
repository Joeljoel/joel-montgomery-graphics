// CPU-only mesh builder. Every sector has at most two indexed draws
// (matte faces and lamp/paint faces), including all its sleepers and bolts.
const {sin,cos,hypot,PI,abs}=Math;
const oak=0x985438,wood=0xc17d4a,dark=0x472d32,iron=0x344052,steel=0xb8c8d6,
  flame=0xffbe49,hot=0xfff2ad,blue=0x53ffe3,red=0xff4935,ink=0x172136;
const add=(a,x,y,z)=>({x:a.x+x,y:a.y+y,z:a.z+z});
export const sectorSize=48;
export function batch(){
  const layers=[0,1].map(()=>({p:[],c:[],i:[]}));
  function quad(color,a,b,c,d,lit=false){
    const out=layers[+lit],i=out.p.length/3;
    for(const q of [a,b,c,d]){out.p.push(q.x,q.y,q.z);out.c.push(color)}
    out.i.push(i,i+1,i+2,i,i+2,i+3);
  }
  function beam(color,a,b,width,height=width,lit=false){
    const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=hypot(dx,dy,dz),h=hypot(dx,dz);
    if(l<.0001)return;
    const u=h?dz/h:1,v=h?-dx/h:0;
    function corner(o,i,j){
      const r=i*width/2,t=j*height/(2*l);
      return add(o,u*r+dy*v*t,(dz*u-dx*v)*t,v*r-dy*u*t);
    }
    const face=o=>[corner(o,-1,-1),corner(o,1,-1),corner(o,1,1),corner(o,-1,1)];
    const f=face(a),g=face(b);
    quad(color,...f,lit);quad(color,...g.reverse(),lit);g.reverse();
    for(let j=0;j<4;j++)quad(color,f[j],g[j],g[(j+1)%4],f[(j+1)%4],lit);
  }
  function box(color,p,w,h,d,lit=false){beam(color,add(p,0,0,-d/2),add(p,0,0,d/2),w,h,lit)}
  function lamp(p,k=1){
    box(iron,p,.39*k,.58*k,.39*k);
    box(flame,add(p,0,0,0),.43*k,.38*k,.43*k,true);
    box(dark,add(p,0,.34*k,0),.53*k,.11*k,.53*k);
    box(hot,add(p,0,0,0),.45*k,.19*k,.45*k,true);
  }
  function wheel(p,r,depth,n=12){
    const at=(i,x,t=1)=>add(p,x,t*r*cos(i*2*PI/n),t*r*sin(i*2*PI/n));
    for(let j=0;j<n;j++){
      quad(iron,at(j,-depth),at(j+1,-depth),at(j+1,depth),at(j,depth));
      for(const s of [-depth,depth])quad(steel,at(j,s),at(j+1,s),at(j+1,s,.79),at(j,s,.79));
      if(j%2===0)beam(oak,p,at(j,0,.94),depth*1.4,r*.16);
    }
    box(iron,p,depth*2.8,r*.52,r*.52);
  }
  return {layers,quad,beam,box,lamp,wheel};
}
export function wagon(long=false){
  const b=batch(),{box,beam,wheel}=b,P=(x,y,z)=>({x,y,z});
  const l=long?2.48:1;
  box(iron,P(0,.33,0),1.22,.19,1.95*l);
  for(const s of [-1,1]){
    for(const v of [-1,1]){
      wheel(P(s*.61,.26,v*.65*l),.26,.097);
      beam(iron,P(s*.56,.4,v*.81*l),P(s*.71,1.19,v*.95*l),.095);
    }
    for(let i=0;i<4;i++){
      box(i%2?wood:oak,P(s*(.59+i*.036),.52+i*.18,0),.095,.17,(1.7+i*.065)*l);
      box(i%2?oak:wood,P(0,.52+i*.18,s*(.83+i*.035)*l),1.15+i*.07,.17,.09);
    }
    // Short inboard grab rails within reach of the articulated gloves.
    for(const z of [-.19,.24])beam(iron,P(s*.7,1.17,z),P(s*.55,1.22,z),.07);
    beam(steel,P(s*.55,1.22,-.19),P(s*.55,1.22,.24),.078);
    box(iron,P(s*.7,1.19,0),.15,.12,2.06*l);
    box(iron,P(0,1.19,s*.96*l),1.46,.12,.14);
    for(const x of [-.53,.53]){
      box(iron,P(x,.82,s*.96*l),.11,.68,.085);
      for(const y of [.56,1.07])box(steel,P(x,y,s*1.014*l),.067,.067,.04);
    }
    box(flame,P(0,.86,s*.982*l),.66,.075,.05,true);
  }
  return b;
}
export function entrance(){
  const b=batch(),{beam,box,lamp}=b,P=(x,y,z)=>({x,y,z});
  // In portal coordinates +Z faces out across the dirt.
  for(const side of [-1,1]){
    box(0x773e31,P(side*3.28,2.75,-1.8),1.76,5.8,3.68);
    box(0xad593b,P(side*3.3,1.07,-1.62),1.97,2.35,3.7);
    box(0xbc663f,P(side*3.03,4.22,-1.47),1.65,1.3,3.45);
    box(dark,P(side*2.29,2.17,-1.44),.29,4.51,3.18);
    for(const z of [-2.5,-1.4,0]){
      const x=side*2.24;
      box(oak,P(x,2.24,z),.39,4.66,.44);
      beam(wood,P(x,3.09,z),P(side*.98,4.36,z),.35);
      box(iron,P(x,.52,z),.47,.75,.52);
      box(iron,P(x,3.14,z),.44,.28,.51);
      if(side===1)box(wood,P(0,4.48,z),5.6,.5,.55);
      lamp(P(side*1.69,3.34,z+.33),z? .68:1.24);
    }
  }
  box(dark,P(0,4.57,-1.49),4.62,.45,3.28);
  box(0xa55437,P(0,5.61,-1.54),7.5,1.42,3.63);
  box(dark,P(0,4.7,.31),4.44,1.03,.18);
  return b;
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
function wall(R,line,s){
  const k=R.aperture(s),q=R.ease((s-R.approach)/60);
  const close=s>100?1-k:0;
  // In the climbing gallery the ceiling stays tight as the floor drops
  // into a winze. The abutments stand in a real pit, even in the bore.
  let pit=0;
  if(gallery(s))for(const {at,resume} of R.breaks)
    pit=Math.max(pit,R.ease((s-at+26)/20)*R.ease((resume+26-s)/20));
  const lake=windowAt(R,s,1100,1176),rift=windowAt(R,s,1280,1356);
  const w=3.8+31*k+19*q-.48*close,h=5.55+32*k-.85*close+crown(R,s),l=-1.8-31*k-27*pit;
  const floor=lake?R.mix(l,line.point(1180).y-line.point(s).y-21,lake):l-13*rift;
  const p=(x,y)=>line.point(s,x,y);
  if(s===4){
    const side=v=>[p(v*2.23,-.15),p(v*2.23,0),p(v*2.23,.6),p(v*2.23,2),
      p(v*2.23,3.1),p(v*1.5,4.2),p(v,4.55)];
    return [...side(-1),p(0,4.55),...side(1).reverse()];
  }
  function side(v){
    const seed=oldMark(s);
    const open=v<0?lake:rift,t=w*v*(1+.055*sin(.17*seed+v));
    const x=t+v*22*open;
    return [p(x*.7,floor),p(x*.9,floor*.7),p(x,floor*.18),p(x*.9,h*.28),
      p(x,h*.61+9*open),p(x*.82,h*.85+10*open),p(t*.5,h*(1+.08*cos(seed*.13))+3*open)];
  }
  return [...side(-1),p(0,h*1.12),...side(1).reverse()];
}
function stone(b,at,x,low,high,r,seed){
  const n=7;
  function point(j,k){
    const a=2*PI*j/n+.32*seed;
    const t=r*[1,.87,.67,.31][k]*(1+.08*sin(j*5+seed));
    return at(x+t*cos(a),low+(high-low)*[0,.62,.88,1][k],t*sin(a));
  }
  for(let j=0;j<n;j++){
    for(let k=0;k<3;k++)b.quad([0x553740,0x874638,0xb46a48][k],point(j,k),point(j+1,k),point(j+1,k+1),point(j,k+1));
    b.quad(0xca8861,point(j,3),point(j+1,3),at(x,high,0),at(x,high,0));
  }
}
function timber(R,line,b,s){
  const {beam,lamp,quad}=b,p=(x,y,d=0)=>line.point(s+d,x,y);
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
    if(!darkRun&&s%16===(v<0?8:0))lamp(p(v*2.49,2.87),.73);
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
  }
  if(s>=1296&&s<=1340&&s%12===0){
    const a=p(6,-3),c=p(26,-3);
    beam(iron,a,c,.4);
    beam(oak,p(6,-44),a,.5);
    beam(wood,p(6,-9),p(12,-3),.32);
    lamp(p(6,-2.6),1.3);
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
      if(!shaft||side>0)lamp(p(side*2.56,3.02),.77);
      if(steelwork||shaft)beam(iron,p(side*2.48,1.05),p(side*2.48,1.05,-8),shaft?.38:.17);
      if(shaft&&side<0)beam(flame,p(-2.48,2),p(-2.48,2,-3),.12,.12,true);
    }
    beam(frame,p(-2.9,4.78),p(2.9,4.78),.24);
  }else if(R.aperture(s)<.58){
    for(const side of [-1,1]){
      beam(oak,p(side*3,-2.4),p(side*3,5.2),.32);
      beam(wood,p(side*3,3.6),p(side*1.6,5.21),.29);
      lamp(p(side*2.71,3.33),.91);
    }
    beam(oak,p(-3.2,5.29),p(3.2,5.29),.36);
  }else if(mark<2352){
    stone(b,p,24*v,-34,7+9*sin(.06*mark),4+2*cos(mark),mark);
    stone(b,p,17*v,-34,-7,4,mark+1);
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
      quad(i%2?0x52afd2:0x7de2ff,p(x,h,i*1.6),p(x,h,i*1.6+1.65),p(x-f*3,-31,i*1.6+2),p(x-f*3,-31,i*1.6));
      beam(0xbcecff,p(x,h,i*1.6),p(x-f*3,-31,i*1.6),.14,.14,true);
    }
    beam(0x64353b,p(f*23,14,-9),p(f*23,14,9),4,1);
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
  }
}
export function sector(R,line,from){
  const b=batch(),{beam,quad,lamp}=b;
  const colors=[0x483440,0x723c37,0x96533e,0x733936,0x4d3540,0x343144,0x24263a,
    0x292538,0x493445,0x774439,0xa55941,0x753e3c,0x443340,0x2181ac,0x2181ac];
  const bore=[0x322531,0x493039,0x63372f,0x492c31,0x3c2830,0x29202d,0x241d29,
    0x241d29,0x33202c,0x452734,0x69382c,0x492d32,0x322531,0x241c29,0x241c29];
  // The first closed ring is embedded in the last portal timber.
  // No back plate, track behind the platform or duplicate rail heads.
  for(let s=Math.max(4,from);s<from+sectorSize;s+=4){
    const palette=R.aperture(s+2)<.5?bore:colors;
    const a=wall(R,line,s),c=wall(R,line,s+4);
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length;
      quad(blackout(s)?0x111323:palette[j],a[j],a[k],c[k],c[j]);
    }
    if(s===R.end+92){
      const edge=c;
      for(let j=1;j<edge.length-1;j++)quad(ink,edge[0],edge[j],edge[j+1],edge[0]);
    }
    const spacing=s<=100?12:8;
    if(gallery(s))timber(R,line,b,s);
    else if(s%24===0||s%spacing===0&&R.aperture(s)<.25)scenery(R,line,b,s);
  }
  for(let s=Math.max(-4,from);s<Math.min(R.end,from+sectorSize);s++){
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
          const a=p(x-.07,-.142),b=p(x+.07,-.142);
          const c=next(x-.07,-.142),d=next(x+.07,-.142);
          quad(iron,a,b,d,c);
          quad(iron,a,c,next(x-.07,.004),p(x-.07,.004));
          quad(iron,b,d,next(x+.07,.004),p(x+.07,.004));
        }
        quad(head,p(x-.07,.004),p(x+.07,.004),
          next(x+.07,.004),next(x-.07,.004),true);
        if(s%2===0)beam(dark,p(x,-.44),line.bed(s+2,lane)(x,-.44),.32,.38);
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
        }
        if(s%24===0&&!e&&!cut&&!siding&&R.aperture(s)>.6&&s<R.end-28&&
            (s<R.convoy.from||s>=R.convoy.to||v!==R.convoy.side)){
          beam(iron,p(v*1.44,-.44),p(v*1.44,.94),.136);
          lamp(p(v*1.44,1.13),.74);
        }
      }
    }
  }
  const inside=s=>s>=from&&s<from+sectorSize;
  for(const e of R.booms){
    if(!inside(e.at))continue;
    const at=line.bed(e.at,0),p=(x,y)=>at(-e.side*x,y);
    beam(oak,p(2.34,-3),p(2.34,3.1),.4);
    beam(ink,p(.12,2.06),p(2.46,2.06),.48,.83);
    beam(red,p(.12,2.06),p(.4,2.06),.52,.92,true);
    for(let i=0;i<3;i++)beam(red,p(.78+i*.53,2.06),p(.98+i*.53,2.06),.51,.8,true);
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
  return b;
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
  for(const {p} of b.layers)for(let i=0;i<p.length;i+=3){
    const x=p[i];
    p[i]=stop.x+p[i+2];p[i+1]+=stop.y;p[i+2]=stop.z-x;
  }
  return b;
}
// Local pivots at the waist, neck, shoulders and hips.
export function bandit(){
  const body=batch(),head=batch(),limbs=[],p=(x,y,z)=>({x,y,z});
  body.box(0x8d4434,p(0,.19,0),.47,.46,.36);
  body.box(red,p(0,.43,0),.56,.12,.44,true);
  head.box(steel,p(0,.26,0),.67,.49,.52);
  head.box(ink,p(0,.24,.22),.62,.36,.18);
  head.box(dark,p(0,.54,0),1,.089,.76);
  head.box(oak,p(0,.69,0),.62,.29,.54);
  head.box(iron,p(0,.61,0),.64,.071,.56);
  for(const v of [-1,1]){
    head.beam(hot,p(.09*v,.21,.327),p(.2*v,.30,.327),.065,.065,true);
    const arm=batch(),leg=batch();
    arm.beam(iron,p(0,0,0),p(v*.2,-.07,.35),.15);
    arm.box(steel,p(v*.21,-.08,.38),.2,.22,.18);
    leg.beam(iron,p(0,0,0),p(v*.13,-.18,-.05),.12);
    leg.box(dark,p(v*.13,-.21,.048),.24,.16,.32);
    limbs.push({arm,leg,v});
  }
  return {body,head,limbs};
}

// A waiting gang member needs just the two normal batches. Only the
// next jumper uses the articulated rig (shared with the ledge attacks).
export function passenger(){
  const out=batch(),parts=bandit();
  function fuse(piece,x,y){
    piece.layers.forEach(({p,c,i},k)=>{
      const dst=out.layers[k],base=dst.c.length;
      for(let j=0;j<p.length;j+=3)dst.p.push(x+p[j],y+p[j+1],p[j+2]);
      dst.c.push(...c);for(const index of i)dst.i.push(base+index);
    });
  }
  fuse(parts.body,0,.3);fuse(parts.head,0,.73);
  for(const {arm,leg,v} of parts.limbs){
    fuse(arm,v*.23,.6);fuse(leg,v*.11,.3);
  }
  return out;
}
