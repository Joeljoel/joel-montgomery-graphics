import {ROCK,rockPart} from './splash-sandstone.js?v=0.1513.0-dev';
import * as T from './vendor/three.module.min.js';
import {line,crest as crown} from './canopy-south-rock.js?v=0.1513.0-dev';
import {part} from './models.js?v=0.1590.0-dev';

// Fitted ledges behind the lagoon boardwalk and its benches, on the bend of the
// east wall (227,-28) and its return to the last south rail post.
export const eastRock=(a,b,j)=>a[0]===227&&b[0]===229||a[0]===220&&b[0]===227&&j===3;

const WALL=1.12,SHELF=1.32,START=7,END=37; // reach from the rim line; run along the path
// columns: [x, z, planted top]; tufts: [x, z, y] of the leaf clumps kept on the face.
export function eastRockFace(parent,columns,tufts,ground,corner){
  const path=line([[220,-12],[227,-28],[229,-48],[229,-66]]),ease=T.MathUtils.smoothstep;
  // Distance along the path of a point on, or just off, the rim line.
  const along=(x,z)=>{
    let best=0,near=1e9;
    for(let s=0;s<=path.length;s+=.05){const [X,Z]=path.at(s,0),d=Math.hypot(x-X,z-Z);if(d<near){near=d;best=s}}
    return best;
  };
  let seed=5479;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const P=[],N=[],C=[],tint=new T.Color();
  const stations=columns.map(([x,z,top])=>[along(x,z),top]).sort((a,b)=>a[0]-b[0]);
  const crest=s=>{
    if(s<=stations[0][0])return stations[0][1];
    for(let i=1;i<stations.length;i++){
      const [a,y]=stations[i-1],[b,h]=stations[i];
      if(s<b)return y+(h-y)*ease(s,a,b);
    }
    return stations.at(-1)[1];
  };
  let FOOT=1e9;
  for(let s=START;s<=END;s+=.5)FOOT=Math.min(FOOT,ground(...path.at(s,1.2))-.5);
  // Deep courses with thin ledges tucked between; every joint wanders by itself.
  const beds=[0,.16,.25,.44,.52,.71,.79,1],last=beds.length-1,set=[.10,-.10,.08,-.14,.06,-.12,.03];
  const level=(j,s)=>FOOT+(crest(s)-.15-FOOT)*beds[j]+(j&&j<last?
    .24*Math.sin(s*.33+j*2.1)+.11*Math.sin(s*.87-j*1.6):0);
  function skin(rows,col){
    const m=rows[0].length,pos=rows.flatMap(r=>r.flatMap(p=>p.slice(0,3))),index=[];
    for(let i=1;i<rows.length;i++)for(let k=1;k<m;k++){
      const d=i*m+k,c=d-1,b=d-m,a=b-1;
      index.push(a,b,d,a,d,c);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setIndex(index);g.computeVertexNormals();
    const n=g.attributes.normal,shade=rows.flatMap(r=>r.map(p=>p[3]));
    tint.setHex(col);
    for(const i of index){
      P.push(pos[3*i],pos[3*i+1],pos[3*i+2]);N.push(n.getX(i),n.getY(i),n.getZ(i));
      C.push(tint.r*shade[i],tint.g*shade[i],tint.b*shade[i]);
    }
    g.dispose();
  }
  // Each leaf clump keeps a jutting shelf stone and a shallow pocket behind.
  const clumps=tufts.map(([x,z,y])=>[along(x,z),y]);
  const pocket=(s,y)=>clumps.reduce((v,[S,Y])=>Math.max(v,
    (1-ease(Math.abs(s-S),1.5,2.9))*ease(y,Y-.35,Y+.2)*(1-ease(y,Y+1.2,Y+2.3))),0);
  // [height, relief, light]: tucked underside, worn belly, rounded upper lip
  const profile=[[0,-.10,.40],[.10,.60,.66],[.25,.92,.91],[.68,1,1.02],[.86,.86,1.10],[.95,.48,1.06],[1,.02,.84]];
  // The tones of the columns either side, so the new stone joins them quietly.
  const palette=[0xbb936c,0xc69f78,0xb08c67,0xb48d68,0xc0986f];
  const south=[0xd08954,0xda9961,0xbf784b,0xdfa066,0xce8e62];
  function stone(low,high,s0,s1,out0,{top=false,shelf=false,turn=false}={}){
    const tones=turn&&s0<3?south:palette;
    const L=s1-s0,col=tones[Math.floor(5*rand())],lean=.24*(rand()-.5),twist=.24*(rand()-.5);
    const reach=out0+.22*rand(),phase=6.3*rand(),skew=.4*(rand()-.5),blunt=1.3+1.7*rand();
    const cuts=L>(turn?5:4.2)?[0,.05,.17,.38,.63,.84,.95,1]:[0,.08,.28,.70,.92,1];
    skin(cuts.map(u=>{
      const e=Math.abs(2*u-1),end=1-.70*Math.pow(e,blunt*2),s=s0+L*u,close=1-.44*Math.pow(e,3.4);
      const lo=low(s)-.10,hi=high(s)+.10,mid=(lo+hi)/2;
      const worn=1+.12*Math.sin(phase+u*L*1.25)+.06*Math.sin(phase*2+u*L*2.7);
      const row=profile.map(([v,relief,light])=>{
        const y=mid+(lo+(hi-lo)*v-mid)*close+lean*(u-.5),S=s+skew*(v-.5);
        let out=Math.min(shelf?SHELF:WALL,.4+(reach+twist*(u-.5)-.4)*relief*end*worn);
        if(!shelf)out-=pocket(S,y)*Math.max(0,out-.80);
        if(turn){
          // Keep the toe within the .55 m rim, opening out above head height
          // and into the existing deeper boardwalk ledges.
          const shallow=(1-ease(y,24.45,25.55))*(1-ease(S,7.6,9));
          out+=shallow*(.25+.4*(out-.4)-out);
        }
        const [x,z]=path.at(S,out);
        return [x,y,z,light*(.74+.26*end)];
      });
      // Close the top bed back under the planted crown.
      if(top){const q=row.at(-1),[x,z]=path.at(s,-1.6);row.push([x,q[1]+.05,z,.9])}
      return row;
    }),col);
  }
  // A few thick masses stand through two beds. The next course stops against
  // them and starts again at its own height on the other side.
  const starts=[];
  let blocked=[];
  for(let j=0;j<last;j++){
    // Courses run out at different lengths into the old columns at each end.
    const next=[],finish=END-2*rand();
    let from=START+2*rand();
    starts.push(from);
    for(const [a,b] of [...blocked,[finish,finish]]){
      let s=from;
      while(a-s>.05){
        let L=2.2+4.8*Math.pow(rand(),1.2);
        if(a-s-L<1.7)L=a-s;
        if(L>7.4)L*=.55;
        const tall=j<last-1&&L>2.6&&L<5.4&&s>START+2.2&&s+L<END-2.2&&rand()<.30&&(!next.length||s-next.at(-1)[1]>2);
        const k=tall?j+2:j+1;
        stone(v=>level(j,v),v=>level(k,v),s-.34,s+L+.34,.90+set[j],{top:k===last});
        if(tall)next.push([s+.28,s+L-.28]);
        s+=L;
      }
      from=b;
    }
    blocked=next;
  }
  // Seat the leaf clumps as before: only their upper leaves show over the stone.
  for(const [c,Y] of clumps){
    const tip=.16*(rand()-.5);
    stone(v=>Y-1.45+tip*(v-c),v=>Y+.40-tip*(v-c),c-2.2-.5*rand(),c+2.0+.6*rand(),1.14,{shelf:true});
  }
  // Dark continuous backing behind the open joints, in front of the rim panels.
  const back=[],stops=path.stops.filter(s=>s>START+2&&s<END-2);
  for(let i=0;i<=14;i++)stops.push(START+2+(END-START-4)*i/14);
  for(const s of stops.sort((a,b)=>a-b))back.push([FOOT-.2,crest(s)-.4].map(y=>{const [x,z]=path.at(s,.56);return [x,y,z,.34]}));
  skin(back,0x967658);

  // Work back from each staggered end after the boardwalk's last seeded
  // stone. The buried ends cross behind the south face at the rail.
  if(corner.length){
    const top=crown(corner);
    const rim=(j,s)=>level(j,s)+(1-ease(s,4,7))*
      ((1-beds[j])*(21.75-FOOT)+beds[j]*(top(s)-crest(s)));
    const joints=[[.9,4.8],[2.5,5.4],[.4,3.6],[1.8,5.9],[3.4],[.7,4],[2,5.3]];
    const cleft=s=>rim(2,s)+.97+.16*Math.sin(s*1.6);
    joints.forEach((row,j)=>{
      let a=-2.4;
      for(const b of [...row,starts[j]]){
        // Split the deep bed into a thinner lip where it meets the lagoon.
        if(j===2&&b===starts[j]){
          stone(s=>rim(j,s),cleft,a-.38,b+.38,.94,{turn:true});
          stone(cleft,s=>rim(j+1,s),a-.31,b+.33,.78,{turn:true});
        }else stone(s=>rim(j,s),s=>rim(j+1,s),a-.38,b+.38,.9+set[j],{turn:true,top:j===last-1});
        a=b;
      }
    });
    skin([-2.6,0,2,4,6,7,8,9].map(s=>[21.1,rim(last,s)-.3].map(y=>{
      const [x,z]=path.at(s,.30+.26*ease(s,7,9));
      return [x,y,z,.34];
    })),0x967658);
  }

  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(P,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(N,3));
  const face=part(parent,geo,0xffffff);face.name='Canopy east boardwalk ledges';
  rockPart(face,ROCK.high);
  // The shared bake flattens each part to one tint. This part is added last,
  // so its own shading goes back over the tail of the merged colours.
  return mesh=>{
    const c=mesh.geometry.attributes.color;
    c.array.set(C,c.array.length-C.length);c.needsUpdate=true;
  };
}
