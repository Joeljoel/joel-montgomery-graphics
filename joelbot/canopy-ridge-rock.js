import {ROCK,stoneSkin} from './splash-sandstone.js?v=0.685.0-dev';
import * as T from './vendor/three.module.min.js';
import {line} from './canopy-south-rock.js?v=0.955.0-canopysouth';
import {group,part} from './models.js?v=0.10.0';

// The dry arch under the upper Canopy Court walk: both faces, the two flanks,
// the cap and the passage lining. Same tones and coursing as the river arch.
// Visual only: the ridge keeps its colliders and no stone enters the opening.
const palette=[0xd08954,0xda9961,0xbf784b,0xdfa066,0xc78251,0xce8e62];
const STEP=[1.02,1.5,.66,1.24,.84,1.6,.72];
const SCALE=.84,FOOT=20.9,SPRING=24.9;
// Worn clearance beyond the collision opening: inside, then added at each mouth.
const EASE=.13,FLARE_V=.30,FLARE_Y=.08;
// How far each face stands out from the ridge, by distance across it.
const FACE=[[-5.8,.42],[-4.9,1.12],[-3.75,.98],[-2.95,.5],[0,.4],[2.95,.52],[3.75,1.02],[4.75,1.1],[5.6,.42]];
const out=v=>{
  let i=1;while(i<FACE.length-1&&v>FACE[i][0])i++;
  const [a,p]=FACE[i-1],[b,q]=FACE[i];
  return p+(q-p)*T.MathUtils.clamp((v-a)/(b-a),0,1);
};

export function ridgeStone(r,ground){
  let seed=6173;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const P=[],N=[],C=[],I=[],tint=new T.Color();
  // Rows of [x, height, distance across the ridge, light]
  function skin(rows,col){
    const m=rows[0].length,pos=rows.flatMap(q=>q.flatMap(p=>[p[0],p[1],r.centre(p[0])+p[2]])),index=[];
    for(let i=1;i<rows.length;i++)for(let k=1;k<m;k++){
      const d=i*m+k,c=d-1,b=d-m,a=b-1;
      index.push(a,b,d,a,d,c);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setIndex(index);g.computeVertexNormals();
    const n=g.attributes.normal,shade=rows.flatMap(q=>q.map(p=>p[3])),first=P.length/3;
    tint.setHex(col);
    for(let i=0;i<shade.length;i++){
      P.push(pos[3*i],pos[3*i+1],pos[3*i+2]);N.push(n.getX(i),n.getY(i),n.getZ(i));
      C.push(tint.r*shade[i],tint.g*shade[i],tint.b*shade[i]);
    }
    for(const i of index)I.push(first+i);
    g.dispose();
  }

  const mid=(r.x0+r.x1)/2;
  const path=line([[mid,-5.8],...FACE.map(([v,o])=>[r.x1+o,v]),...FACE.slice().reverse().map(([v,o])=>[r.x0-o,v]),[mid,-5.8]]);
  const onFace=x=>x>r.x1-.2||x<r.x0+.2;
  const half=r.half+EASE+FLARE_V,rise=r.soffit(0)-SPRING+EASE+FLARE_Y;
  // Underside of the face stones over the mouth. Zero beyond the jambs.
  const under=s=>{
    const [x,v]=path.at(s,0),t=Math.abs(v)/half;
    return !onFace(x)||t>=1?0:SPRING+rise*Math.sqrt(1-t*t);
  };
  // Low under the walk at the back, slightly proud over each mouth.
  const top=s=>{
    const [x,v]=path.at(s,0),crown=onFace(x)?1-T.MathUtils.smoothstep(Math.abs(v-.4),1.8,3.2):0;
    return 26.98+.32*crown+.09*Math.sin(s*.62)+.05*Math.sin(s*1.5+1);
  };
  const beds=[FOOT];
  for(let i=0;beds.at(-1)<29;i++)beds.push(beds.at(-1)+STEP[i%STEP.length]*SCALE);
  const level=(j,s)=>beds[j]+SCALE*(.17*Math.sin(s*.41+j*2.4)+.10*Math.sin(s*.97-j*1.7));
  // [height, relief, light]: tucked underside, worn belly, rounded upper lip
  const profile=[[0,0,.44],[.10,.66,.70],[.34,.96,.93],[.70,1,1.04],[.90,.76,1.13],[1,.10,.94]];
  const RECESS=.46,VARY=.3,BACK=1.25;

  function stone(low,high,s0,s1,push){
    // End a course where the mouth cuts through it; never bridge the opening.
    const n=24,from=s0,d=(s1-s0)/n,open=i=>high(from+d*i)-Math.max(low(from+d*i),under(from+d*i))>.3;
    let a=0,b=n;
    while(a<n&&!open(a))a++;
    while(b>a&&!open(b))b--;
    s0=from+a*d+(a?.13*rand():0);s1=from+b*d-(b<n?.13*rand():0);
    if(s1-s0<.45)return;
    const L=s1-s0,col=palette[Math.floor(6*rand())],tone=.93+.14*rand(),chip=.16*rand();
    if([0,.25,.5,.75,1].every(t=>{
      const s=s0+L*t,[x,v]=path.at(s,0);return high(s)<ground(x,r.centre(x)+v)-.3;
    }))return;
    const tilt=.2*(rand()-.5),lean=.16*(rand()-.5),skew=.4*RECESS*(rand()-.5),wave=6.3*rand();
    const blunt=Math.min(L*.4,.28+.3*rand()),cuts=[0,.09,L-.09,L];
    if(L>.8)cuts.push(.28,L-.28);
    const spans=Math.max(1,Math.round((L-.56)/1.15));
    for(let i=1;i<spans;i++)cuts.push(.28+(L-.56)*i/spans);
    for(const s of path.stops)if(s>s0+.12&&s<s1-.12)cuts.push(s-s0);
    cuts.sort((p,q)=>p-q);
    skin(cuts.map(c=>{
      const s=s0+c,u=c/L-.5,edge=Math.min(1,Math.max(0,Math.min(c,L-c))/blunt),round=Math.sqrt(edge*(2-edge));
      let lo=low(s)+tilt*u,hi=high(s)+tilt*u;
      if(under(s))lo=Math.max(lo,under(s)+chip+.05*Math.sin(s*2.3+wave)+.05);
      if(hi-lo<.2)hi=lo+.2;
      const h=hi-lo,pinch=.12*h*(1-round),face=-push+skew*u+.08*RECESS*Math.sin(s*1.9+wave);
      const at=(v,y,light)=>{const [x,z]=path.at(s,v);return [x,y,z,light]};
      const row=profile.map(([y,q,light])=>at(
        Math.min(0,face-RECESS*(1-q*(.22+.78*round))+lean*RECESS*(y-.5)),lo+pinch+(h-2*pinch)*y,light*tone*(.80+.20*round)));
      row.push(at(-BACK,hi-.02,.98*tone));
      return row;
    }),col);
  }

  // Fitted courses, with a few tall blocks standing through two beds.
  let blocked=[];
  for(let j=0;j<beds.length-2;j++){
    const next=[];
    let s=0;
    for(const [from,to] of [...blocked,[path.length,path.length]]){
      while(from-s>.05){
        let L=1.3+3*Math.pow(rand(),1.25);
        if(from-s-L<1.1)L=from-s;
        if(L>4.6)L*=.56;
        const crest=top(s+L/2);
        const tall=beds[j+2]<crest-.4&&L>1.4&&L<3&&rand()<.3&&(!next.length||s-next.at(-1)[1]>1.4);
        const k=tall?j+2:j+1,last=beds[k]>crest-.42;
        if(beds[j]<crest-.38){
          const s0=Math.max(0,s-.08),s1=Math.min(path.length,s+L+.08),push=VARY*rand()*(tall?.45:1),lift=.14*(rand()-.5);
          const low=q=>level(j,q)-.08,high=last?q=>top(q)+lift:q=>level(k,q)+.02;
          if(!tall&&beds[k]-beds[j]>1.15&&L>1.9&&rand()<.45){
            const cut=.36+.28*rand(),seam=q=>low(q)+(high(q)-low(q))*cut;
            stone(low,seam,s0,s1,push);
            stone(q=>seam(q)-.05,high,s0+.16*rand(),s1-.16*rand(),VARY*rand());
          }else stone(low,high,s0,s1,push);
        }
        if(tall)next.push([s+.06,s+L-.06]);
        s+=L;
      }
      s=to;
    }
    blocked=next;
  }

  // Recessed joints and the cap, one continuous sheet from foot to crown.
  const sheet=[],n=Math.ceil(path.length/.8),inset=VARY+RECESS*.86;
  for(const s of [...Array.from({length:n+1},(_,i)=>path.length*i/n),...path.stops].sort((a,b)=>a-b)){
    const [x,v]=path.at(s,-inset),y=top(s)-.16,lo=Math.min(y,Math.max(FOOT,under(s)+.05));
    const cx=T.MathUtils.clamp(x,r.x0+2.4,r.x1-2.4);
    sheet.push([[x,lo,v,.44],[x,y,v,.6],[x,y,v,.95],[(x+cx)/2,26.92,v/2,.8],[cx,26.92,0,.8]]);
  }
  skin(sheet,0xc78251);

  // Courses of uneven blocks between two edges, each with its own seams.
  function courses(from,to,x0,x1,least,spread){
    const list=[];
    for(let p=from;p<to;){
      let w=least+spread*rand();
      if(to-p-w<least)w=to-p;
      const cells=[];
      for(let x=x0-2*rand();x<x1;){const l=1.3+2.2*rand();cells.push([x,x+l,rand(),.84+.26*rand()]);x+=l}
      list.push([p,p+w,cells]);p+=w;
    }
    return list;
  }
  // Four lines a course: seam, shoulder, belly, shoulder.
  const lines=list=>[...list.flatMap(([p,q,cells])=>[[p,0,cells],[p+.12,1,cells],[(p+q)/2,1,cells],[q-.12,1,cells]]),[list.at(-1)[1],0,list.at(-1)[2]]];
  const worn=(cells,x,body)=>{
    const [x0,x1,deep,tone]=cells.find(l=>x<l[1])||cells.at(-1);
    const rim=body*T.MathUtils.clamp(Math.min(x-x0,x1-x)/.26,0,1);
    return [Math.sqrt(rim*(2-rim)),deep,tone];
  };

  // Passage: bedding seams run up both jambs and over the crown. Relief is
  // always cut into the rock, never out toward the walker.
  const wall=SPRING-FOOT,arc=2.2*Math.PI,all=2*wall+arc,ACROSS=30,vault=[];
  for(const [p,body,cells] of lines(courses(0,all,r.x0-1,r.x1+1,.66,.72))){
    const row=[];
    for(let j=0;j<=ACROSS;j++){
      const place=(t,x)=>{
        const a=Math.PI*T.MathUtils.clamp((t-wall)/arc,0,1);
        return [-Math.cos(a),Math.sin(a),Math.max(0,wall-t,t-wall-arc),x];
      };
      const c0=place(p,0)[0],w=r.x0-out(c0*r.half)+.4,e=r.x1+out(c0*r.half)-.4,x=w+(e-w)*j/ACROSS;
      const [c,q,drop]=place(p+.13*Math.sin(x*.9+p*1.3)+.06*Math.sin(x*2.1),x);
      const flare=1-T.MathUtils.smoothstep(Math.min(x-w,e-x),0,1.5),[round,deep,tone]=worn(cells,x,body);
      const cut=.02+.14*deep*round+.36*(1-round);
      row.push([x,SPRING-drop+q*(r.soffit(0)-SPRING+EASE+FLARE_Y*flare+cut*.5),
        c*(r.half+EASE+FLARE_V*flare+cut),(.42+.56*round)*tone]);
    }
    // Both ends turn back into the rock, closing the joint behind the jambs.
    const turn=([x,y,v])=>{
      const q=Math.sin(Math.PI*T.MathUtils.clamp((p-wall)/arc,0,1));
      return [x,y+.22*q,v+.95*Math.sign(v)*(1-q*q),.5];
    };
    vault.push([turn(row[0]),...row,turn(row.at(-1))]);
  }
  skin(vault,0xce8e62);

  // Low worn slabs over the crown, seen from the walk above.
  const cap=[];
  for(const [p,body,cells] of lines(courses(-3.3,5.0,r.x0,r.x1,.95,.8))){
    const row=[];
    for(let j=0;j<=20;j++){
      const x=r.x1-.25-(r.x1-r.x0-.5)*j/20,[round,deep,tone]=worn(cells,x,body);
      row.push([x,26.9+(.11+.10*deep)*round,p+.12*Math.sin(x*1.1+p)+.05*Math.sin(x*2.7),(.55+.45*round)*tone]);
    }
    cap.push(row);
  }
  skin(cap,0xd08954);

  const geo=new T.BufferGeometry();
  for(const [key,data] of [['position',P],['normal',N],['color',C]])geo.setAttribute(key,new T.Float32BufferAttribute(data,3));
  geo.setIndex(I);
  return geo;
}

export function ridgeRock(parent,r,ground){
  const name='Canopy Court dry arch sandstone';
  const m=part(group(parent),ridgeStone(r,ground),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,shadowSide:T.BackSide}));
  m.name=name;
  return stoneSkin(m,ROCK.natural,name,undefined,0,true);
}
