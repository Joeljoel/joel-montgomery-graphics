import {ROCK,rockPart} from './splash-sandstone.js?v=0.685.0-dev';
import * as T from './vendor/three.module.min.js';
import {part} from './models.js?v=0.10.0';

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
  };
}
