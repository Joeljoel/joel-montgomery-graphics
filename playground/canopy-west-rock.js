import {ROCK,rockPart} from './splash-sandstone.js?v=0.1513.0-dev';
import * as T from './vendor/three.module.min.js';
import {part} from './models.js?v=0.1562.0-dev';

// Bedded rock beside the west boardwalk, from the north bend to the terrace
// return. Visual only: the rim collider at x47 / z-86 is unchanged, and no
// stone stands further into the lawn than the drums it replaces.
const NORTH=-127,X=46.2,Z=-86.8,R=.5,WEST=38.6;
const RUN=Z-R-NORTH,BEND=R*Math.PI/2,LENGTH=RUN+BEND+X-R-WEST;
export const westRock=(a,b)=>a[0]===47&&(b[0]===47||b[1]===-86);

// Follow one line round the corner, so no course has to meet another end on.
function at(s,depth){
  let x,z,a=0;
  if(s<RUN){x=X;z=NORTH+s}
  else if(s<RUN+BEND){a=(s-RUN)/R;x=X-R+R*Math.cos(a);z=Z-R+R*Math.sin(a)}
  else{a=Math.PI/2;x=X-R-(s-RUN-BEND);z=Z}
  const bend=(s-RUN-BEND/2)/1.3,d=depth+.6*Math.exp(-bend*bend);
  return [x+d*Math.cos(a),z+d*Math.sin(a)];
}

// crowns: [distance along the wall, planted top] of the columns behind.
export function westRockFace(parent,crowns){
  let seed=4127;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const P=[],N=[],C=[],tint=new T.Color();
  const stations=crowns.map(([x,z,top])=>[x>46.9?z-NORTH:RUN+BEND+X-R-x,top]).sort((a,b)=>a[0]-b[0]);
  const crest=s=>{
    if(s<=stations[0][0])return stations[0][1];
    for(let i=1;i<stations.length;i++){
      const [a,y]=stations[i-1],[b,h]=stations[i];
      if(s<b)return y+(h-y)*T.MathUtils.smoothstep(s,a,b);
    }
    return stations.at(-1)[1];
  };
  // Uneven beds. Each boundary wanders by itself, pinching and swelling the
  // rock between instead of running parallel to its neighbour.
  const beds=[0,.12,.215,.36,.44,.575,.68,.75,.885,1],last=beds.length-1;
  const level=(j,s)=>21.8+(crest(s)-21.95)*beds[j]+(j&&j<last?
    .21*Math.sin(s*.31+j*2.4)+.11*Math.sin(s*.83-j*1.7):0);

  // rows of [x,y,z,shade], bottom to top at every station along the wall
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
  // [height, relief, light]: tucked underside, worn belly, rounded upper lip
  const profile=[[0,-.12,.34],[.09,.63,.62],[.34,.93,.92],[.70,1,1.04],[.90,.80,1.12],[1,.02,.84]];
  const palette=[0xd08954,0xda9961,0xbf784b,0xdfa066,0xc78251,0xce8e62];
  function stone(j,k,s0,s1){
    const L=s1-s0,col=palette[Math.floor(6*rand())],lean=.22*(rand()-.5);
    const reach=Math.min(2.2,1.66+.42*rand()+.13*(1-j/last)),phase=6.3*rand(),skew=.34*(rand()-.5);
    const blunt=1.3+1.7*rand(),cuts=L>4.4?[0,.05,.16,.37,.62,.84,.95,1]:[0,.08,.28,.70,.92,1];
    // Turn the corner in short steps instead of one flat chord.
    for(const o of [-1.1,-.4,0,.4,1.1]){
      const u=(RUN+BEND/2+o-s0)/L;
      if(u>.03&&u<.97&&cuts.every(v=>Math.abs(u-v)>.02))cuts.push(u);
    }
    cuts.sort((a,b)=>a-b);
    const rows=cuts.map(u=>{
      const e=Math.abs(2*u-1),end=1-.72*Math.pow(e,blunt*2),s=s0+L*u;
      const lo=level(j,s)-.10,hi=level(k,s)+.10,mid=(lo+hi)/2,close=1-.46*Math.pow(e,3.4);
      const worn=1+.13*Math.sin(phase+u*L*1.25)+.07*Math.sin(phase*2+u*L*2.7);
      const row=profile.map(([v,relief,light])=>{
        const out=1.2+(reach-1.2)*relief*end*worn+.07*Math.sin(phase+5*v+u*3)*end*relief;
        const [x,z]=at(s+skew*(v-.5),out);
        return [x,mid+(lo+(hi-lo)*v-mid)*close+lean*(u-.5),z,light*(.72+.28*end)];
      });
      // Close the uppermost bed back under the planted crown.
      if(k===last){const q=row.at(-1),[x,z]=at(s,-.8);row.push([x,q[1]+.05,z,.9])}
      return row;
    });
    skin(rows,col);
  }
  // A few thick masses stand through two beds. The next course stops against
  // them and starts again at its own height on the other side.
  let blocked=[];
  for(let j=0;j<last;j++){
    const next=[];
    let from=0;
    for(const [a,b] of [...blocked,[LENGTH,LENGTH]]){
      let s=from;
      while(a-s>.05){
        let L=2.1+5.6*Math.pow(rand(),1.3);
        if(a-s-L<1.7)L=a-s;
        if(L>8.2)L*=.55;
        const tall=j<last-1&&(s+L<RUN-.8||s>RUN+BEND+.8)&&L>2.8&&L<6&&rand()<.24&&(!next.length||s-next.at(-1)[1]>2);
        stone(j,tall?j+2:j+1,s-.38,s+L+.38);
        if(tall)next.push([s+.3,s+L-.3]);
        s+=L;
      }
      from=b;
    }
    blocked=next;
  }
  // Dark continuous backing behind the open joints.
  const back=[];
  const joints=[RUN-.4,RUN,RUN+BEND/2,RUN+BEND,RUN+BEND+.4];
  for(let i=0;i<=30;i++)joints.push(LENGTH*i/30);
  for(const s of joints.sort((a,b)=>a-b)){
    back.push([21.6,crest(s)-.25].map(y=>{const [x,z]=at(s,1.33);return [x,y,z,.3]}));
  }
  skin(back,0xa9683f);

  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(P,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(N,3));
  rockPart(part(parent,geo,0xffffff),ROCK.natural);
  // The shared bake flattens each part to one tint. This part is added last,
  // so its own shading goes back over the tail of the merged colours.
  return mesh=>{
    const c=mesh.geometry.attributes.color;
    c.array.set(C,c.array.length-C.length);c.needsUpdate=true;
    return C.length;
  };
}

// Fitted ledges on the north wall, beside the raised walk and into the pipe
// shoulder (x 88-108). Same envelope as the drums and loose blocks replaced.
// crowns: [x, planted top]; tufts: [x, y] of the leaf clumps kept on the face.
export const northRock=(a,b,j)=>a[1]===-134&&b[1]===-134&&a[0]===108&&j<4;
export function northRockFace(parent,crowns,tufts){
  const EAST=109,SPAN=20.4,RIM=-134,LIMIT=1.5,FOOT=21.1;
  let seed=9127;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647),ease=T.MathUtils.smoothstep;
  const P=[],N=[],C=[],tint=new T.Color();
  const stations=crowns.map(([x,top])=>[EAST-x,top]).sort((a,b)=>a[0]-b[0]);
  const crest=s=>{
    if(s<=stations[0][0])return stations[0][1];
    for(let i=1;i<stations.length;i++){
      const [a,y]=stations[i-1],[b,h]=stations[i];
      if(s<b)return y+(h-y)*ease(s,a,b);
    }
    return stations.at(-1)[1];
  };
  const beds=[0,.15,.235,.39,.465,.61,.69,.835,.91,1],last=beds.length-1;
  // Thick beds stand proud, thin ones tuck in between them.
  const set=[.20,.02,.15,-.05,.10,-.10,.07,-.12,.02];
  const level=(j,s)=>FOOT+(crest(s)-.15-FOOT)*beds[j]+(j&&j<last?
    .20*Math.sin(s*.37+j*2.1)+.10*Math.sin(s*.91-j*1.6):0);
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
  const pocket=(x,y)=>tufts.reduce((v,[X,Y])=>Math.max(v,
    (1-ease(Math.abs(x-X),1.5,2.9))*ease(y,Y-.35,Y+.2)*(1-ease(y,Y+1.2,Y+2.3))),0);
  const profile=[[0,-.10,.34],[.10,.60,.62],[.25,.92,.91],[.68,1,1.03],[.86,.86,1.14],[.95,.48,1.10],[1,.02,.84]];
  const palette=[0xd08954,0xda9961,0xbf784b,0xdfa066,0xc78251,0xce8e62];
  function stone(low,high,s0,s1,out0,top=false,shelf=false){
    const L=s1-s0,col=palette[Math.floor(6*rand())],lean=.24*(rand()-.5),twist=.20*(rand()-.5);
    const reach=out0+.27*rand(),phase=6.3*rand(),skew=.4*(rand()-.5),blunt=1.3+1.7*rand();
    const cuts=L>4.2?[0,.05,.17,.38,.63,.84,.95,1]:[0,.08,.28,.70,.92,1];
    skin(cuts.map(u=>{
      const e=Math.abs(2*u-1),end=1-.70*Math.pow(e,blunt*2),s=s0+L*u,close=1-.44*Math.pow(e,3.4);
      const lo=low(s)-.10,hi=high(s)+.10,mid=(lo+hi)/2;
      const worn=1+.12*Math.sin(phase+u*L*1.25)+.06*Math.sin(phase*2+u*L*2.7);
      const row=profile.map(([v,relief,light])=>{
        const y=mid+(lo+(hi-lo)*v-mid)*close+lean*(u-.5),x=EAST-s-skew*(v-.5);
        let out=.4+(reach+twist*(u-.5)-.4)*relief*end*worn;
        out=Math.min(LIMIT,out);
        if(!shelf)out-=pocket(x,y)*Math.max(0,out-.88);
        return [x,y,RIM+out,light*(.72+.28*end)];
      });
      // Close the top bed back under the planted crown.
      if(top){const q=row.at(-1);row.push([q[0],q[1]+.05,RIM-1.6,.9])}
      return row;
    }),col);
  }
  let blocked=[];
  for(let j=0;j<last;j++){
    // Courses run out at different lengths against the old rock to the west.
    const next=[],finish=SPAN-1.9*rand();
    let from=0;
    for(const [a,b] of [...blocked,[finish,finish]]){
      let s=from;
      while(a-s>.05){
        let L=2+4.6*Math.pow(rand(),1.25);
        if(a-s-L<1.6)L=a-s;
        if(L>7)L*=.55;
        const tall=j<last-1&&L>2.4&&L<5&&s+L<SPAN-2.2&&rand()<.26&&(!next.length||s-next.at(-1)[1]>2);
        const k=tall?j+2:j+1;
        stone(v=>level(j,v),v=>level(k,v),s-.34,s+L+.34,.98+set[j],k===last);
        if(tall)next.push([s+.28,s+L-.28]);
        s+=L;
      }
      from=b;
    }
    blocked=next;
  }
  // Seat the leaf clumps as before: only their upper leaves show over the stone.
  for(const [X,Y] of tufts){
    const c=EAST-X,tip=.16*(rand()-.5);
    stone(v=>Y-1.45+tip*(v-c),v=>Y+.40-tip*(v-c),c-2.5-.5*rand(),c+2.3+.6*rand(),1.26,false,true);
  }
  // Dark continuous backing behind the open joints.
  const back=[];
  for(let i=0;i<=12;i++){
    const s=(SPAN-1.6)*i/12;
    back.push([20.9,crest(s)-.4].map(y=>[EAST-s,y,RIM+.53,.3]));
  }
  skin(back,0xa9683f);
  pipeShoulder(skin,level,palette,profile);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(P,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(N,3));
  rockPart(part(parent,geo,0xffffff),ROCK.natural);
  // Baked directly ahead of the west face; restore this part's own shading.
  return (mesh,after)=>{
    const c=mesh.geometry.attributes.color;
    c.array.set(C,c.array.length-after-C.length);c.needsUpdate=true;
  };
}

// Short return from the north wall to the pipe masonry (108,-134 to 110,-128).
// Its beds leave the corner on the north wall's own joints, then close up
// toward the coping. The plain rim panel stays behind as the solid backing.
function pipeShoulder(skin,north,palette,profile){
  let seed=6841;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647),ease=T.MathUtils.smoothstep;
  const TURN=Math.hypot(2,6),FOOT=20.9,LIMIT=1.2;
  const at=(s,out)=>{
    const k=ease(s,TURN-.9,TURN+.5),nx=-(.949+.051*k),nz=.316*(1-k),u=Math.min(s,TURN)/TURN;
    return [108+2*u+nx*out,-134+6*u+Math.max(0,s-TURN)+nz*out];
  };
  // The lawn collider stops a robot's centre .3 from the rim line. Keep all
  // stone it can press against within the old panel's reach (about .4), and
  // let the beds stand proud again only above a jump.
  const fit=(y,out)=>{
    const low=.02+(.40-.16*ease(y,22.6,24))*(out-.33);
    return low+(out-low)*ease(y,25,26.8);
  };
  const joint=[0,1,3,4,6,7],close=[0,.20,.37,.52,.69,.88,1];
  const level=(j,s)=>{
    const from=j===0?FOOT:j===6?29.5:north(joint[j],.9),to=FOOT+(28.8-FOOT)*close[j];
    return from+(to-from)*ease(s,.6,6.6)+(j&&j<6?.11*Math.sin(s*1.13+j*2.3)+.06*Math.sin(s*2.3-j):0);
  };
  // [lower joint, upper joint, start, end, reach]; end stones lap the masonry.
  // Alternate starts key into the north wall, so the corner is not one seam.
  const stones=[
    [0,1,.1,3.7,1.08],[0,1,3.7,7.25,.98],
    [1,2,1.15,2.7,.93],[1,2,2.7,4.9,1.10],[2,3,.2,4.9,.86],[1,3,4.9,7.3,1.04],
    [3,4,1.2,3.3,1.06],[3,4,3.3,7.1,.96],
    [4,5,.05,4.5,.98],[4,5,4.5,6.75,1.04],
    [5,6,1.05,2.9,.98],[5,6,2.9,6.7,.88],
  ];
  for(const [j,k,a,b,out0] of stones){
    const s0=a-.22,s1=b>6.6?b:b+.22,L=s1-s0,col=palette[Math.floor(6*rand())];
    const lean=.2*(rand()-.5),twist=.16*(rand()-.5),reach=out0+.12*rand(),phase=6.3*rand();
    const skew=.3*(rand()-.5),blunt=1.3+1.7*rand();
    const cuts=L>3?[0,.06,.19,.40,.64,.83,.95,1]:[0,.08,.28,.70,.92,1];
    const rows=cuts.map(u=>{
      const e=Math.abs(2*u-1),end=1-.66*Math.pow(e,blunt*2),s=s0+L*u,pinch=1-.40*Math.pow(e,3.4);
      const lo=level(j,s)-.09,hi=level(k,s)+.09,mid=(lo+hi)/2;
      const worn=1+.10*Math.sin(phase+u*L*1.25)+.05*Math.sin(phase*2+u*L*2.7);
      const row=profile.map(([v,relief,light])=>{
        const out=Math.min(LIMIT,.4+(reach+twist*(u-.5)-.4)*relief*end*worn);
        const y=mid+(lo+(hi-lo)*v-mid)*pinch+lean*(u-.5),[x,z]=at(s+skew*(v-.5)*(1-e),fit(y,out));
        return [x,y,z,light*(.72+.28*end)];
      });
      if(k===6){const q=row.at(-1),[x,z]=at(s,-1);row.push([x,q[1]+.05,z,.9])}
      return row;
    });
    // Turn the free end into the side of the headwall.
    if(b>6.6)rows.push(rows.at(-1).map(([,y,,c])=>{const [x,z]=at(s1,-.3);return [x,y,z,c*.7]}));
    skin(rows.reverse(),col);
  }
  // Dark continuous backing behind the open joints.
  const back=[];
  for(const [s,out] of [[6.6,-.3],[6.6,.54],[TURN,.54],[4.6,.54],[2.5,.54],[.5,.54]])
    back.push([20.7,25,25.9,26.8,level(6,s)-.4].map(y=>{const [x,z]=at(s,out<0?out:fit(y,out));return [x,y,z,.3]}));
  skin(back,0xa9683f);
}
