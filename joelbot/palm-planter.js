// The planted ring beside the Palm River public stair. Hand-laid sandstone
// edging holds a low loam berm. Visual only, like the lumps it replaces: same
// outline, nothing taller, and the centre stays open to the meadow at y=12.
import * as T from './vendor/three.module.min.js';
import {part} from './models.js?v=0.1598.0-dev';
import {ROCK,rockPart} from './splash-sandstone.js?v=0.1513.0-dev';

const RX=3.26,RZ=2.26,FLOOR=12;
// A point set in from the outline, measured square to the curve.
function inset(a,d){
  const c=Math.cos(a),s=Math.sin(a),nx=c/RX,nz=s/RZ,l=Math.hypot(nx,nz);
  return [RX*c-d*nx/l,RZ*s-d*nz/l];
}
function surface(points,index){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setIndex(index);g.computeVertexNormals();return g;
}
// Cross-section from the outer toe, over the worn crown, to the buried back.
// [distance in from the outer face, height], both as shares of the stone.
const SECTION=[[.03,-.35],[0,.3],[.03,.66],[.12,.88],[.3,.985],[.62,1],[.84,.93],[.96,.74],[1,-.1]];
// [position along the stone, end rounding]
const RUN=[[-1,.13],[-.95,.045],[-.82,0],[-.3,0],[.3,0],[.82,0],[.95,.045],[1,.13]];
function edging(from,to,deep,tall,k){
  const points=[],index=[],n=SECTION.length,mid=(from+to)/2,half=(to-from)/2;
  for(const [s,round] of RUN){
    const wave=.018*Math.sin(s*2.3+k*2.1),dip=.02*Math.sin(s*1.9+k*1.3);
    for(const [u,h] of SECTION){
      const [x,z]=inset(mid+half*s,.1+wave+round*(1-u)+u*deep-round*u);
      points.push(x,FLOOR+h*(tall+dip-round*.8),z);
    }
  }
  for(let i=1;i<RUN.length;i++)for(let j=1;j<n;j++){
    const a=(i-1)*n+j-1,b=a+1,c=a+n,d=c+1;
    index.push(a,b,c,b,d,c);
  }
  // Close both joints so no gap can look into a hollow stone.
  const last=(RUN.length-1)*n;
  for(let j=1;j<n-1;j++)index.push(0,j+1,j,last,last+j,last+j+1);
  return surface(points,index);
}
function loam(){
  const sides=56,points=[],index=[];
  // [share of the bed's width, height]: toe, under the stones, root zone, inner toe.
  const rows=[[0,-.03],[.07,.035],[.2,.1],[.36,.315],[.5,.365],[.66,.345],[.82,.2],[.93,.06],[1,-.04]];
  for(let i=0;i<sides;i++){
    const a=i/sides*Math.PI*2,width=1.19+.43*Math.cos(a)**2;
    for(const [j,[t,h]] of rows.entries()){
      const crumb=j>2&&j<8?.02*Math.sin(i*2.7+j*1.9)+.014*Math.sin(i*5.3-j*2.6):0;
      const [x,z]=inset(a,t*width+(j>5?.05*Math.sin(i*1.9+j):0)*(j<8));
      points.push(x,FLOOR+h+crumb,z);
    }
  }
  const n=rows.length;
  for(let i=0;i<sides;i++)for(let j=1;j<n;j++){
    const a=i*n+j-1,b=a+1,c=(i+1)%sides*n+j-1,d=c+1;
    index.push(a,b,c,b,d,c);
  }
  return surface(points,index);
}

export function palmPlanter(g,x,z){
  part(g,loam(),0x5a3923,x,0,z);
  // Uneven lengths, so the joints never fall into a regular beat.
  const lengths=[1.12,.84,1.3,.95,1.08,.76,1.22,1.02,.88,1.26,.8,1.14,.93,1.18,.86];
  const tones=[0xdba574,0xe5b484,0xd39a68,0xe0ad7b,0xc98f60];
  // Step by true distance around the ellipse, not by angle.
  const speed=a=>Math.hypot(RX*Math.sin(a),RZ*Math.cos(a)),steps=720,arc=[0];
  for(let i=0;i<steps;i++)arc.push(arc[i]+speed((i+.5)/steps*Math.PI*2)*Math.PI*2/steps);
  const angle=s=>{let i=1;while(i<steps&&arc[i]<s)i++;return (i-1+(s-arc[i-1])/(arc[i]-arc[i-1]))/steps*Math.PI*2};
  const unit=arc[steps]/lengths.reduce((a,b)=>a+b);
  let at=0;
  for(const [i,length] of lengths.entries()){
    const next=at+length*unit;
    const stone=edging(angle(at+.014),angle(next-.014),.43+.045*Math.sin(i*2.4),.375+.035*Math.sin(i*3.1+1),i);
    rockPart(part(g,stone,tones[i*3%5],x,0,z),ROCK.cut);
    at=next;
  }
  // A few half-buried crumbs along the root zone.
  const clod=new T.IcosahedronGeometry(1,0);
  clod.setAttribute('normal',clod.attributes.position.clone());
  for(let i=0;i<22;i++){
    const [u,v]=inset(i*2.399,.68+.22*Math.sin(i*1.7)),s=.06+.025*Math.sin(i*2.9);
    const m=part(g,clod,[0x6f482d,0x4a2d1b,0x7d5638][i%3],x+u,FLOOR+.335,z+v);
    m.scale.set(s*1.3,s*.75,s);m.rotation.y=i;
  }
}
