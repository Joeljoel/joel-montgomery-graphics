import * as T from './vendor/three.module.min.js';
import {ROCK,stoneSkin} from './splash-sandstone.js?v=0.1314.0-dev';

// The rock around the Palm River raft crossing: intake wall, stair cheek, lift terrace and the garden
// walls of the near bank. Blurred concrete panels, tile, cut ashlar and one swept sheet used to meet
// here. All of it is now the fitted ledge work of the Palm court shoulder, carried round the corners.
// The drawn cores stand INSET behind the original wall planes, so the relief is cut into the wall and
// the faces stay on the collision they always had. Scenery only.
// Park-local x/z, world y. Each run is walked with the open side at (dz,-dx).
export const INSET=.35;
const BACK=.38,BED=.34,CELL=.5,OUTER=.5,INNER=.8;
const mix=(a,b,t)=>a+(b-a)*t,clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const PIGMENT=[0xb9835c,0xb0794f,0xc08a62,0xb47f59,0xbc8660];

// floor and crest: height of the wall at a point. bias: how far the ledges stand off the line.
const RUNS=[
  {name:'Raft crossing · intake wall and lift terrace, east',seed:5179,
    path:[[-100,-7.1],[-100,-21],[-97,-21],[-97,-49],[-109.62,-49]],
    // The stair climbs past the first stretch; the intake casing hides the wall up to its lid.
    floor:(x,z)=>z>-20.6?7.85+4*clamp((-10-z)/10.4):z<-27.6&&z>-36.6&&x>-98?17.85:11.9,
    crest:(x,z)=>z>-18?20:z<-48.6&&x<-100?22.02:22.5,flush:(x,z)=>z<-48.6&&x<-100},
  {name:'Raft crossing · lift terrace, west',seed:911,
    path:[[-114.38,-49],[-124,-49],[-124,-52.4]],
    floor:()=>11.9,crest:()=>22.02,flush:()=>true,bias:(x,z)=>.3*smooth((-49.3-z)/.8)},
  {name:'Raft crossing · near bank garden walls',seed:2473,
    path:[[-129.85,-27],[-129.85,-13.95],[-110.65,-13.95],[-110.65,-7.85],[-108.05,-7.85]],
    floor:()=>11.9,crest:(x,z)=>x<-129&&z<-14.5?18:19,flush:()=>false,
    bias:(x,z)=>x<-129?.37*smooth((z+21.8)/1.4)*smooth((-14.4-z)/.9)-.1:-.1}
];

// Straight stretches joined by rounded corners, by arc length.
function trace(path){
  const parts=[];let length=0;
  const add=p=>{p.from=length;length+=p.length;p.to=length;parts.push(p)};
  let [x,z]=path[0];
  for(let i=1;i<path.length;i++){
    const [X,Z]=path[i],L=Math.hypot(X-x,Z-z),dx=(X-x)/L,dz=(Z-z)/L,next=path[i+1];
    if(!next){add({x,z,dx,dz,length:L});break}
    const l=Math.hypot(next[0]-X,next[1]-Z),ex=(next[0]-X)/l,ez=(next[1]-Z)/l;
    // Outside corner when the path turns away from its open side.
    const out=ex*dz-ez*dx<0,R=out?OUTER:INNER;
    add({x,z,dx,dz,length:L-R});
    const side=out?-1:1;
    add({corner:true,out,R,dx,dz,ex,ez,cx:X-dx*R+side*dz*R,cz:Z-dz*R-side*dx*R,length:R*Math.PI/2});
    x=X+ex*R;z=Z+ez*R;
  }
  const at=s=>parts.find(p=>s<=p.to)??parts.at(-1);
  // Joints stay shallow round an outside corner, where a deep one would cut through to the far side.
  const depth=s=>{
    let k=0;
    for(const p of parts)if(p.out)k=Math.max(k,1-smooth((Math.abs(s-(p.from+p.to)/2)-p.length/2)/.45));
    return mix(1,.62,k);
  };
  return {length,parts,depth,place(s,w){
    const p=at(s),t=s-p.from;
    if(!p.corner)return [p.x+p.dx*t+p.dz*w,p.z+p.dz*t-p.dx*w];
    const a=t/p.R,c=Math.cos(a),n=Math.sin(a);
    // Unit normal turns from the first stretch to the second.
    const nx=p.dz*c+p.ez*n,nz=-p.dx*c-p.ex*n,r=p.out?p.R+w:-(p.R-w);
    return [p.cx+nx*r,p.cz+nz*r];
  }};
}

// Lay every ledge on the lowest open bed, so joints step and end where rocks meet.
function layout(run,line,rand){
  const N=Math.floor(line.length/CELL),cell=line.length/N,H=[],limit=[];
  for(let i=0;i<N;i++){
    const [x,z]=line.place((i+.5)*cell,0);
    limit.push(run.crest(x,z)+(run.flush(x,z)?0:.2+.2*Math.sin(i*.61+run.seed)+.12*Math.sin(i*1.37)));
  }
  for(let i=0;i<N;i+=4){
    let low=Infinity;
    for(let k=i;k<Math.min(N,i+4);k++)low=Math.min(low,run.floor(...line.place((k+.5)*cell,0)));
    for(let k=i;k<Math.min(N,i+4);k++)H.push(low);
  }
  const wide=run.wide??11,least=run.least??4; // longest unbroken bed and shortest ledge, in cells
  const joint=[...H,H.at(-1)],stones=[],open=i=>i>=0&&i<N&&H[i]<limit[i]-.42;
  for(let guard=0;guard<900;guard++){
    let low=-1;
    for(let i=0;i<N;i++)if(open(i)&&(low<0||H[i]<H[low]-.001))low=i;
    if(low<0)break;
    const y=H[low];let end=low+1;
    while(open(end)&&Math.abs(H[end]-y)<.001)end++;
    const span=end-low,right=rand()<.5;let n=span;
    if(span>wide){
      let best=-1;
      for(let k=least;k<=13;k++){
        if(span-k<least)continue;
        const e=right?end-k:low+k,score=(joint[e]<y-.01?0:2)+(joint[e-1]<y-.01||joint[e+1]<y-.01?0:.7)+1.5*rand();
        if(score>best){best=score;n=k}
      }
    }
    const a=n<span&&right?end-n:low,b=a+n;
    let top=y+(run.beds??1)*(rand()<.3?1.5+.7*rand():n>7?.62+.62*rand():.8+.75*rand());
    const near=[a>0?H[a-1]:0,b<N?H[b]:0].filter(h=>h>y+.01).sort((p,q)=>p-q);
    const joined=h=>{
      let i=a,j=b;
      while(i>0&&Math.abs(H[i-1]-h)<.15)i--;
      while(j<N&&Math.abs(H[j]-h)<.15)j++;
      return j-i;
    };
    const level=near.find(h=>h-y>.45&&h-y<2.2&&joined(h)<=20);
    if(level&&(n<8||rand()<.45))top=level;
    else for(const h of near)if(Math.abs(h-top)<.22)top=h+.3;
    if(top!==level&&joined(top)>20)top+=.32;
    const cap=Math.min(...limit.slice(a,b));
    if(cap-top<.62)top=cap;
    if(top<y+.2){for(let i=a;i<b;i++)H[i]=limit[i];continue}
    stones.push({a:a*cell,b:b*cell,y0:y,y1:top,last:top===cap});
    for(let i=a+1;i<b;i++)joint[i]=top;
    for(let i=a;i<b;i++)H[i]=top;
  }
  return stones;
}

// Undercut foot, full belly, rolled lip, bedding plane: [height, reach, light].
const ROWS=[[0,0,.42],[.07,.72,.6],[.26,.96,.86],[.62,1,.98],[.87,.88,1.04],[.97,.66,1.07],[1,0,1.03]];

export function ledges(run){
  let seed=run.seed;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<5;i++)rand();
  const line=trace(run.path),P=[],K=[],I=[],tint=new T.Color();
  const drift=(s,y)=>.19*Math.sin(.5*s+.45*y+run.seed)+.08*Math.sin(1.25*s-.7*y+1);
  for(const {a,b,y0,y1,last} of layout(run,line,rand)){
    const lo=a-.06,hi=b+.06,l=hi-lo,mid=(lo+hi)/2,h=y1-y0+.12;
    const us=[-1,-.94,-.8,.8,.94,1],inner=Math.max(1,Math.round(l*.8/.8));
    for(let i=1;i<inner;i++)us.push(-.8+1.6*i/inner);
    for(const p of line.parts)if(p.corner)for(let i=0;i<4;i++){
      const u=(mix(p.from,p.to,i/3)-mid)*2/l;
      if(Math.abs(u)<.78&&us.every(q=>Math.abs(q-u)*l>.2))us.push(u);
    }
    us.sort((p,q)=>p-q);
    const [mx,mz]=line.place(mid,0),flush=run.flush(mx,mz),crest=run.crest(mx,mz),floor=run.floor(mx,mz);
    const phase=rand()*6.28,tilt=(rand()-.5)*.07,skew=(rand()-.5)*.7,turn=(rand()-.5)*.14,reach=-.13+.2*rand();
    const taper=rand()<.65&&!(last&&flush)?(.12+.24*rand())*(rand()<.5?-1:1):0;
    tint.setHex(PIGMENT[Math.floor(rand()*PIGMENT.length)]).multiplyScalar(.92+.13*rand());
    // Crest ledges also close behind, where the terrace and the stair look down on them.
    const rows=last?[...ROWS,[.45,0,.7]]:ROWS,base=P.length/3,m=us.length;
    for(const [v,f,light] of rows)for(const u of us){
      const s=Math.max(0,Math.min(line.length,mid+u*l/2+skew*(v-.5)*Math.min(1,h)*(1-u*u)));
      const tall=h*(1-Math.abs(taper)*smooth((u*Math.sign(taper)-.05)/.95));
      const raw=y0-.06+v*tall;
      // The wander fades at the paving below and under the terrace paving above.
      const wander=(drift(s,y0+v*h)+tilt*u*l/2)*smooth((raw-floor)/.8)*(flush?smooth((crest-raw)/.9):1);
      const end=(1-Math.abs(u)**4)**.5,[wx,wz]=line.place(s,0);
      const front=reach+.32*(1-line.depth(s))+(run.bias?.(wx,wz)??0)+turn*u*.5+.035*Math.sin(2.7*u+phase)+.025*Math.sin(5*u+3*v+phase);
      const [x,z]=line.place(s,mix(-BACK*line.depth(s),Math.min(run.out??.42,front),f*end));
      P.push(x,raw+wander,z);
      const shade=light*mix(.68,1,smooth((1-Math.abs(u))/.14));
      K.push(tint.r*shade,tint.g*shade,tint.b*shade);
    }
    for(let j=1;j<rows.length;j++)for(let i=1;i<m;i++){
      const d=base+j*m+i,c=d-1,q=d-m,p=q-1;
      I.push(p,c,q,q,c,d);
    }
  }
  // One dark bed behind the joints, so no gap between two ledges shows the old wall.
  const first=P.length/3,stops=[];
  for(const p of line.parts)for(let i=0,n=p.corner?4:Math.max(1,Math.ceil(p.length/2));i<=n;i++)stops.push(mix(p.from,p.to,i/n));
  for(const p of line.parts)if(p.out)stops.push(p.from-.45,p.to+.45);
  stops.sort((p,q)=>p-q);
  stops.forEach((s,i)=>{
    const [x,z]=line.place(s,0),[X,Z]=line.place(s,-BED*line.depth(s));
    for(const y of [run.floor(x,z)-.2,run.crest(x,z)-.45]){P.push(X,y,Z);K.push(.115,.05,.026)}
    if(i){const c=first+2*i;I.push(c-2,c-1,c,c,c-1,c+1)}
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('color',new T.Float32BufferAttribute(K,3));
  g.setIndex(I);g.computeVertexNormals();
  return g;
}

export function raftRock(parent){
  return RUNS.map(run=>{
    const mesh=new T.Mesh(ledges(run),new T.MeshPhongMaterial({vertexColors:true,shininess:4,specular:0x111111}));
    stoneSkin(mesh,ROCK.natural,run.name,undefined,0,true);
    mesh.name=run.name;mesh.receiveShadow=true;parent.add(mesh);
    return mesh;
  });
}
