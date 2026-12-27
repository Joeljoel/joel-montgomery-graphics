import * as T from './vendor/three.module.min.js';

// Palm court shoulder: the rock corner between the splash court and the cafe. Three flat swept sheets
// met here at hard vertical seams. They now sit back as a dark bed behind one run of fitted ledges that
// carries round the outside corner and the inside corner. Each ledge is laid on the lowest open bed, so
// joints step and end where rocks meet and no bed runs the length of a face. The same ledges carry on south
// behind the Palm Terrace restaurant to the Food Court's west wall. Scenery only: no collision.
// s = metres along the wall from (-83,-7), y = park height, w = metres out of the wall line.
const EAST=13,TURN=.8,NORTH=10.1,R=.9,FILLET=R*Math.PI/2;
const A=EAST+TURN,B=A+NORTH,C=B+FILLET,FROM=1,CELL=.5,CELLS=59,STEP=11,FLOOR=7.9;
const mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
const PIGMENT=[0xb9835c,0xb0794f,0xc08a62,0xb47f59,0xbc8660];
const LAYOUT=8123; // picked for the shortest upright joints
// The north end sinks into the sweep that carries on past it. The south end meets the Food Court ledges.
const hold=s=>smooth((s-FROM)/1.6);
// Wall behind the restaurant: from the end of the corner layout to z -45.
const REAR=FROM+CELLS*CELL,REARCELLS=38,REAREND=REAR+REARCELLS*CELL,REARSEED=4409;
const crest=s=>s<STEP?20:22.5;

function place(s,w){
  if(s<EAST)return [-83+w,-7-s];
  if(s<A){const a=(s-EAST)/TURN*Math.PI/2;return [-83+w*Math.cos(a),-20-w*Math.sin(a)]}
  if(s<B)return [-83-(s-A),-20-w];
  if(s<C){const a=(s-B)/R;return [-93.1-(R-w)*Math.sin(a),-20.9+(R-w)*Math.cos(a)]}
  // Past z -45 the ledges lean back with the Food Court's curved face.
  return [-94+w-.2*Math.max(0,s-REAREND),-20.9-(s-C)];
}
// Draw one of the old sheets back behind the ledges. Its crest stays where the planting is rooted.
const cover=(s,y)=>hold(s)*smooth((crest(s)-.35-y)/.5);
const sink=(d,s,y)=>d>0?d*mix(1,.18,cover(s,y)):d;
export const shoulderRecess={
  east(p){p.x=-83+sink(p.x+83,-7-p.z,p.y);return p},
  north(p){p.z=-20-sink(-20-p.z,A+(-83-p.x),p.y);return p},
  west(p){p.x=-94+sink(p.x+94,C+(-20.9-p.z),p.y);return p}
};
// What still shows between the ledges is the back of a joint, so it is dark.
const dim=(s,y)=>mix(1,.2,cover(s,y));
shoulderRecess.east.dim=p=>dim(-7-p.z,p.y);
shoulderRecess.north.dim=p=>dim(A+(-83-p.x),p.y);
shoulderRecess.west.dim=p=>dim(C+(-20.9-p.z),p.y);

// Beds are long and low or short and thick. A stone caught between two taller ones finishes level with
// the lower of them where it can, so the next bed laps over that joint instead of stacking on it.
export function layout(seed,LONG=23){
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<5;i++)rand();
  const H=Array(CELLS).fill(FLOOR),limit=H.map((_,i)=>crest(FROM+(i+.5)*CELL)),stones=[];
  const joint=Array(CELLS+1).fill(FLOOR); // foot of the joint now open at each cell edge
  const open=i=>i>=0&&i<CELLS&&H[i]<limit[i]-.01;
  for(let guard=0;guard<600;guard++){
    let low=-1;
    for(let i=0;i<CELLS;i++)if(open(i)&&(low<0||H[i]<H[low]-.001))low=i;
    if(low<0)break;
    const y=H[low];let end=low+1;
    while(open(end)&&Math.abs(H[end]-y)<.001)end++;
    const run=end-low,right=rand()<.5;
    let n=run;
    if(run>11){
      // End over solid stone: the best cut is the one furthest from any joint below.
      let best=-1;
      for(let k=4;k<=14;k++){
        if(k!==run&&run-k<4)continue;
        const e=right?end-k:low+k,score=(joint[e]<y-.01?0:2)+(joint[e-1]<y-.01||joint[e+1]<y-.01?0:.7)+1.5*rand();
        if(score>best){best=score;n=k}
      }
    }
    const a=n<run&&right?end-n:low,b=a+n;
    let top=y+(rand()<.3?1.5+.8*rand():n>7?.5+.7*rand():.75+.8*rand());
    const near=[a>0?H[a-1]:0,b<CELLS?H[b]:0].filter(h=>h>y+.01).sort((p,q)=>p-q);
    // Total length of the bed line this stone would join, capped so none can cross a whole face.
    const joined=h=>{
      let i=a,j=b;
      while(i>0&&Math.abs(H[i-1]-h)<.15)i--;
      while(j<CELLS&&Math.abs(H[j]-h)<.15)j++;
      return j-i;
    };
    const level=near.find(h=>h-y>.45&&h-y<2.2&&joined(h)<=LONG);
    if(level&&(n<8||rand()<.45))top=level;
    else for(const h of near)if(Math.abs(h-top)<.22)top=h+.3;
    if(top!==level&&joined(top)>LONG)top+=.32;
    const cap=Math.min(...limit.slice(a,b));
    if(cap-top<.6)top=cap;
    stones.push([FROM+a*CELL,FROM+b*CELL,y,top]);
    for(let i=a+1;i<b;i++)joint[i]=top;
    for(let i=a;i<b;i++)H[i]=top;
  }
  return stones;
}

// The corner's last ledges run on by different lengths, so there is no upright seam where the two layouts
// meet. The rest of the wall is then laid on the lowest open bed, under and over those ends.
export function rearLayout(corner,seed=REARSEED,LONG=15){
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<5;i++)rand();
  const reach=[2,5,0,4,1,6,3],ends=corner.filter(s=>s[1]>REAR-.01).sort((p,q)=>p[2]-q[2]);
  const taken=Array.from({length:REARCELLS},()=>[]);
  ends.forEach((s,k)=>{
    const n=reach[k%reach.length];s[1]=REAR+n*CELL;
    for(let i=0;i<n;i++)taken[i].push(s);
  });
  const top0=crest(REAR),H=Array(REARCELLS).fill(FLOOR),stones=[],joint=Array(REARCELLS+1).fill(FLOOR);
  const settle=i=>{for(const s of taken[i])if(s[2]<H[i]+.01&&s[3]>H[i])H[i]=s[3]};
  const roof=i=>Math.min(top0,...taken[i].filter(s=>s[2]>H[i]).map(s=>s[2]));
  H.forEach((_,i)=>settle(i));
  let lap=0;
  const open=i=>i>=0&&i<REARCELLS&&H[i]<top0-.01;
  for(let guard=0;guard<600;guard++){
    let low=-1;
    for(let i=0;i<REARCELLS;i++)if(open(i)&&(low<0||H[i]<H[low]-.001))low=i;
    if(low<0)break;
    const y=H[low];let end=low+1;
    while(open(end)&&Math.abs(H[end]-y)<.001)end++;
    const run=end-low,right=rand()<.5;let n=run;
    if(run>10){
      let best=-1;
      for(let k=4;k<=12;k++){
        if(run-k<4)continue;
        const e=right?end-k:low+k,score=(joint[e]<y-.01?0:2)+(joint[e-1]<y-.01||joint[e+1]<y-.01?0:.7)+1.5*rand();
        if(score>best){best=score;n=k}
      }
    }
    const a=n<run&&right?end-n:low,b=a+n;
    let top=y+(rand()<.3?1.5+.8*rand():n>7?.5+.7*rand():.75+.8*rand());
    const near=[a>0?H[a-1]:0,b<REARCELLS?H[b]:0].filter(h=>h>y+.01).sort((p,q)=>p-q);
    const joined=h=>{
      let i=a,j=b;
      while(i>0&&Math.abs(H[i-1]-h)<.15)i--;
      while(j<REARCELLS&&Math.abs(H[j]-h)<.15)j++;
      return j-i;
    };
    const level=near.find(h=>h-y>.45&&h-y<2.2&&joined(h)<=LONG);
    if(level&&(n<8||rand()<.45))top=level;
    else for(const h of near)if(Math.abs(h-top)<.22)top=h+.3;
    if(top!==level&&joined(top)>LONG)top+=.32;
    let cap=top0;for(let i=a;i<b;i++)cap=Math.min(cap,roof(i));
    if(cap-top<.6)top=cap;
    // The last ledges lap over the Food Court wall by different amounts.
    stones.push([REAR+a*CELL,REAR+b*CELL+(b===REARCELLS?[.5,1.9,1,2.3,.7,1.5][lap++%6]:0),y,top]);
    for(let i=a+1;i<b;i++)joint[i]=top;
    for(let i=a;i<b;i++){H[i]=top;settle(i)}
  }
  return stones;
}

export function palmShoulder(){
  let seed=LAYOUT;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const stones=layout(LAYOUT);stones.push(...rearLayout(stones));
  const triangles=[],tint=new T.Color();
  // Undercut foot, full belly, rolled lip, bedding plane: [height, reach, light].
  const ROWS=[[0,0,.5],[.07,.74,.62],[.26,.96,.86],[.62,1,.98],[.87,.88,1.04],[.97,.66,1.07],[1,0,1.03]];
  // Neighbours share the slow wander, so fitted joints stay fitted.
  const drift=(s,y)=>(.2*Math.sin(.5*s+.45*y)+.08*Math.sin(1.25*s-.7*y+1))*smooth((y-FLOOR)/.8);
  for(const [a,b,y0,y1] of stones){
    const lo=a-.06,hi=b+.06,l=hi-lo,mid=(lo+hi)/2,h=y1-y0+.12;
    const us=[-1,-.94,-.8,.8,.94,1],inner=Math.max(1,Math.round(l*.8/.75));
    for(let i=1;i<inner;i++)us.push(-.8+1.6*i/inner);
    for(const [from,to] of [[EAST,A],[B,C]])for(let i=0;i<4;i++){
      const u=(mix(from,to,i/3)-mid)*2/l;
      if(Math.abs(u)<.78&&us.every(q=>Math.abs(q-u)*l>.24))us.push(u);
    }
    us.sort((p,q)=>p-q);
    const phase=rand()*6.28,tilt=(rand()-.5)*.07,skew=(rand()-.5)*.75,turn=(rand()-.5)*.5,depth=Math.max(.3+.32*rand(),b>REAREND+.01?.52:0);
    const taper=rand()<.65?(.12+.26*rand())*(rand()<.5?-1:1):0;
    tint.setHex(PIGMENT[Math.floor(rand()*PIGMENT.length)]).multiplyScalar(.92+.13*rand());
    const P=[],K=[],I=[],m=us.length;
    for(const [v,f,light] of ROWS)for(const u of us){
      const s=mid+u*l/2+skew*(v-.5)*Math.min(1,h)*(1-u*u);
      const tall=h*(1-Math.abs(taper)*smooth((u*Math.sign(taper)-.05)/.95));
      const y=y0-.06+v*tall+tilt*u*l/2*smooth((y0-FLOOR)/.5)+drift(s,y0+v*h);
      const end=(1-Math.abs(u)**4)**(1/2);
      const swell=1+turn*u*.5+.05*Math.sin(2.7*u+phase)+.03*Math.sin(5*u+3*v+phase);
      // The restaurant's back edge stands .56 off the wall line.
      const w=mix(-.05,Math.min(mix(.64,.53,smooth((s-REAR+1)/1)),depth*swell)*mix(.35,1,hold(s)),f*end),[x,z]=place(s,w);
      P.push(x,y,z);
      const shade=light*mix(.7,1,smooth((1-Math.abs(u))/.14));
      K.push(tint.r*shade,tint.g*shade,tint.b*shade);
    }
    for(let j=1;j<ROWS.length;j++)for(let i=1;i<m;i++){
      const d=j*m+i,c=d-1,q=d-m,p=q-1;I.push(p,q,c,q,d,c);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
    const N=g.attributes.normal.array;
    for(let i=0;i<I.length;i+=3){
      const [p,q,r]=[I[i]*3,I[i+1]*3,I[i+2]*3];
      const e=[P[q]-P[p],P[q+1]-P[p+1],P[q+2]-P[p+2]],k=[P[r]-P[p],P[r+1]-P[p+1],P[r+2]-P[p+2]];
      if(Math.hypot(e[1]*k[2]-e[2]*k[1],e[2]*k[0]-e[0]*k[2],e[0]*k[1]-e[1]*k[0])<1e-5)continue;
      for(const o of [p,q,r])triangles.push([P[o],P[o+1],P[o+2],K[o],K[o+1],K[o+2],N[o],N[o+1],N[o+2]]);
    }
    g.dispose();
  }
  return {triangles,stones};
}
