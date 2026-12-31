import {ROCK,stoneSkin} from './splash-sandstone.js?v=0.1513.0-dev';
import * as T from './vendor/three.module.min.js';
import {group,part} from './models.js?v=0.1618.0-dev';

// The long wall south of Canopy Court: the bluff behind the railing, its turn
// beside the falls, and the returns and coping of the upper shop terrace. One
// mason for all of it, so beds, tones and joints carry on from piece to piece.
// Visual only: colliders, planting and shop timberwork are unchanged.
const palette=[0xd08954,0xda9961,0xbf784b,0xdfa066,0xc78251,0xce8e62];
// Shared bed heights in world space. Thin ledges sit between deep courses.
const BEDS=[11.6];
for(let i=0;BEDS.at(-1)<36;i++)BEDS.push(BEDS.at(-1)+[1.62,.78,1.34,1.92,.70,1.48,1.06,1.78,.86][i%9]);

// Offset a polyline with mitred corners. +v is toward the open side, which is
// to the left of travel on the map (x right, z down).
export function line(points){
  const seg=[],stops=[0];
  for(let i=1;i<points.length;i++){
    const dx=points[i][0]-points[i-1][0],dz=points[i][1]-points[i-1][1],l=Math.hypot(dx,dz);
    seg.push([dz/l,-dx/l]);stops.push(stops.at(-1)+l);
  }
  const mitre=points.map((_,i)=>{
    const a=seg[Math.max(0,i-1)],b=seg[Math.min(seg.length-1,i)],k=1+a[0]*b[0]+a[1]*b[1];
    return [(a[0]+b[0])/Math.max(.6,k),(a[1]+b[1])/Math.max(.6,k)];
  });
  return {length:stops.at(-1),stops,at(s,v){
    let i=1;while(i<stops.length-1&&s>stops[i])i++;
    const t=(s-stops[i-1])/(stops[i]-stops[i-1]),a=points[i-1],b=points[i],m=mitre[i-1],n=mitre[i];
    return [a[0]+v*m[0]+t*(b[0]-a[0]+v*(n[0]-m[0])),a[1]+v*m[1]+t*(b[1]-a[1]+v*(n[1]-m[1]))];
  }};
}
export const polar=(tr,r,a)=>[tr.cx+r*Math.cos(a*Math.PI/180),tr.cz+r*Math.sin(a*Math.PI/180)];

// Heights along the bluff follow the planted crown of each column behind it.
export function crest(stations){
  return s=>{
    if(s<=stations[0][0])return stations[0][1];
    for(let i=1;i<stations.length;i++){
      const [a,y]=stations[i-1],[b,h]=stations[i];
      if(s<b)return y+(h-y)*T.MathUtils.smoothstep(s,a,b);
    }
    return stations.at(-1)[1];
  };
}

// walls: {path,foot(s),top(s),front,vary,recess,back}
export function southRock(parent,name,walls,seed){
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const P=[],N=[],C=[],I=[],tint=new T.Color();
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
    const first=P.length/3;
    for(let i=0;i<shade.length;i++){
      P.push(pos[3*i],pos[3*i+1],pos[3*i+2]);N.push(n.getX(i),n.getY(i),n.getZ(i));
      C.push(tint.r*shade[i],tint.g*shade[i],tint.b*shade[i]);
    }
    for(const i of index)I.push(first+i);
    g.dispose();
  }
  // [height, relief, light]: tucked underside, worn belly, rounded upper lip
  const profile=[[0,0,.40],[.08,.62,.64],[.30,.94,.92],[.68,1,1.04],[.89,.80,1.13],[1,.12,.92]];
  for(const {path,foot,top,front,vary,recess,back} of walls){
    const level=(j,s)=>BEDS[j]+.15*Math.sin(s*.37+j*2.4)+.09*Math.sin(s*.91-j*1.7);
    function stone(low,high,s0,s1,push){
      const L=s1-s0,col=palette[Math.floor(6*rand())],tone=.93+.14*rand();
      const tilt=.17*(rand()-.5),lean=.16*(rand()-.5),skew=.30*recess*(rand()-.5),phase=6.3*rand(),blunt=.30+.34*rand();
      const cuts=[0,.09,.30,L-.30,L-.09,L];
      const n=Math.max(1,Math.round((L-.6)/.85));
      for(let i=1;i<n;i++)cuts.push(.3+(L-.6)*i/n);
      for(const s of path.stops)if(s>s0+.12&&s<s1-.12)cuts.push(s-s0);
      cuts.sort((a,b)=>a-b);
      const rows=[];
      for(const c of cuts){
        const s=s0+c,u=c/L-.5,edge=Math.min(1,Math.max(0,Math.min(c,L-c))/blunt),round=Math.sqrt(edge*(2-edge));
        let lo=low(s)+tilt*u,hi=high(s)+tilt*u;
        if(hi-lo<.2)hi=lo+.2;
        const h=hi-lo,pinch=.13*h*(1-round);
        const face=front-push+skew*u+.08*recess*Math.sin(s*1.9+phase);
        const row=profile.map(([y,r,light])=>{
          const v=Math.min(front,face-recess*(1-r*(.22+.78*round))+lean*recess*(y-.5));
          return [...bend(path.at(s,v),lo+pinch+(h-2*pinch)*y),light*tone*(.80+.20*round)];
        });
        // Bed top runs back into the wall and closes behind, so high views stay solid.
        row.push([...bend(path.at(s,-back),hi-.02),.98*tone],[...bend(path.at(s,-back),lo),.5*tone]);
        rows.push(row);
      }
      skin(rows,col);
    }
    function bend([x,z],y){return [x,y,z]}
    let blocked=[];
    for(let j=0;j<BEDS.length-1;j++){
      const next=[];
      let s=0;
      for(const [from,to] of [...blocked,[path.length,path.length]]){
        while(from-s>.05){
          let L=1.35+3.6*Math.pow(rand(),1.35);
          if(from-s-L<1.2)L=from-s;
          if(L>5.4)L*=.56;
          const mid=s+L/2,rise=top(mid);
          const tall=BEDS[j+2]<rise-.4&&L>1.6&&L<3.5&&rand()<.26&&(!next.length||s-next.at(-1)[1]>1.6);
          let k=tall?j+2:j+1;
          // The last course swallows a sliver rather than leaving a thin cap.
          const last=BEDS[k]>rise-.55;
          if(BEDS[j]<rise-.55&&BEDS[k]>foot(mid)){
            const s0=Math.max(0,s-.11),s1=Math.min(path.length,s+L+.11),push=vary*rand()*(tall?.45:1);
            const lift=.34*(rand()-.5);
            const low=v=>level(j,v)-.10,high=last?v=>top(v)+lift:v=>level(k,v)+.02;
            if(!tall&&BEDS[k]-BEDS[j]>1.3&&L>2&&rand()<.42){
              // Split bed: the thinner ledge steps back or oversails.
              const cut=.38+.26*rand(),seam=v=>low(v)+(high(v)-low(v))*cut;
              stone(low,seam,s0,s1,push);
              stone(v=>seam(v)-.05,high,s0+.16*rand(),s1-.16*rand(),vary*rand());
            }else stone(low,high,s0,s1,push);
          }
          if(tall)next.push([s+.08,s+L-.08]);
          s+=L;
        }
        s=to;
      }
      blocked=next;
    }
    // Recessed joint backing: no daylight and no flat old face between stones.
    const strip=[],n=Math.ceil(path.length/1.1);
    const marks=[...Array.from({length:n+1},(_,i)=>path.length*i/n),...path.stops].sort((a,b)=>a-b);
    for(const s of marks){
      const [x,z]=path.at(s,front-vary-recess*.86);
      strip.push([[x,foot(s)-.8,z,.44],[x,Math.max(foot(s)-.6,top(s)-.5),z,.52]]);
    }
    skin(strip,0xbf784b);
  }
  const geo=new T.BufferGeometry();
  for(const [key,data] of [['position',P],['normal',N],['color',C]])geo.setAttribute(key,new T.Float32BufferAttribute(data,3));
  geo.setIndex(I);
  // Own group: the caller bakes its loose children together later on.
  const m=part(group(parent),geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  m.name=name;m.castShadow=false;
  return stoneSkin(m,ROCK.natural,name,undefined,0,true);
}

// Shop terrace: both plaster returns, the slab beside the bridge, and a laid
// coping above the timber screens. Faces stay on the old collision planes.
export function terraceRock(parent,tr){
  const at=(r,a)=>polar(tr,r,a),arc=(r,a0,a1)=>{
    const n=Math.ceil(Math.abs(a1-a0)/2);
    return Array.from({length:n+1},(_,i)=>at(r,a0+(a1-a0)*i/n));
  };
  const face={front:.05,vary:.10,recess:.34,back:.46,foot:()=>19.7},cap=s=>28.5+.16*Math.sin(s*.8);
  const m=tr.marketStart,b=tr.backStart,coping=s=>29.55+.38*Math.sin(s*.34)+.22*Math.sin(s*.83+1);
  return southRock(parent,'Canopy terrace sandstone returns and coping',[
    {...face,top:cap,path:line([at(tr.marketRadius,m+1),at(52,m+1),at(52,m),at(54,m),...arc(54,m-1.2,8.5),at(62,8.5)])},
    {...face,top:cap,path:line([at(tr.backRadius,b+1),at(tr.marketRadius,b+1),at(tr.marketRadius,b-.1)])},
    {front:.02,vary:.16,recess:.42,back:.98,foot:()=>27.9,top:coping,path:line(arc(tr.marketRadius,b+.8,m+.2))},
    {front:.02,vary:.16,recess:.42,back:.98,foot:()=>27.9,top:coping,path:line(arc(tr.backRadius,tr.a1,b))},
  ],7243);
}
