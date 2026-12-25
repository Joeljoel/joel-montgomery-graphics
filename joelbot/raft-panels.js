import {tightStaticFrustum} from './works-occlusion.js?v=0.1200.0-dev';
import * as T from './vendor/three.module.min.js';

// The industrial walls round the Palm River raft crossing: intake wall, lift terrace and the near
// bank. Bolted tan concrete panels over a navy kick, one teal band under an amber line, and a steel
// lipped teal coping. This is the finish the crossing always had, drawn before as a painted texture,
// strips and separate boxes at different heights. Here every seam, band and bolt is modelled on one
// set of levels, so they carry round the corners and stay crisp up close.
// The drawn cores stand INSET behind the wall planes. Panels fill that depth and end on the collision
// the walls always had. Scenery only.
// Park-local x/z, world y. Each run is walked with the open side at (dz,-dx).
export const INSET=.35;
const TAN=[0xd7bc99,0xe1c7a6,0xd9c3a4,0xddc29e];
const JOINT=0x75614f,BOLT=0x9a8673,NAVY=0x203952,TEAL=0x238886,AMBER=0xffb622,STEEL=0x8799a3,DARK=0x1b2a38;
const KICK=12,BAND=15.04,LINE=16.46,UPPER=16.58,COURSE=2.4,PANEL=4;

// Straight pieces: end point, then crest and lowest drawn level. A piece in line with the last one
// only changes those levels.
const RUNS=[
  {name:'Raft crossing · intake wall and lift terrace, east',from:[-100,-7.6],
    // The stair climbs past the first piece, so its panels run down behind the treads.
    to:[[-100,-18,20,7.85],[-100,-21,22.5],[-97,-21,22.5],[-97,-49,22.5],[-100,-49,22.5],[-109.62,-49,22.02]]},
  {name:'Raft crossing · lift terrace, west',from:[-114.38,-49],
    // The Summit flume exits beneath this short west return. Leave the
    // whole bore open; upper cladding continues as a lintel.
    to:[[-124,-49,22.02],[-124,-52.4,22.02,16.6]]},
  {name:'Raft crossing · near bank walls',from:[-129.85,-27],
    // Ends on a steel post at the staff gate's rock shoulder.
    to:[[-129.85,-13.95,18],[-110.65,-13.95,19],[-110.65,-7.85,19],[-109.2,-7.85,19]]}
];

// Fine cast concrete, near white, multiplied by the panel colours. 128 texels to the unit.
function concrete(){
  const N=512,c=document.createElement('canvas');c.width=c.height=N;
  const x=c.getContext('2d');let seed=7717;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  x.fillStyle='#f3f1ee';x.fillRect(0,0,N,N);
  // Every mark is drawn wrapped, so the tile repeats without an edge.
  const wrap=(X,Y,r,f)=>{for(const a of [-N,0,N])for(const b of [-N,0,N])if(X+a>-r&&X+a<N+r&&Y+b>-r&&Y+b<N+r)f(X+a,Y+b)};
  for(let i=0;i<46;i++){
    const r=34+80*rand(),tone=rand()<.5?'255,255,255':'150,128,108',a=.02+.03*rand();
    wrap(rand()*N,rand()*N,r,(X,Y)=>{
      const g=x.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,`rgba(${tone},${a})`);g.addColorStop(1,`rgba(${tone},0)`);
      x.fillStyle=g;x.fillRect(X-r,Y-r,2*r,2*r);
    });
  }
  for(let i=0;i<1100;i++){
    const r=.5+.8*rand();x.fillStyle=rand()<.5?'rgba(255,255,255,.5)':`rgba(112,92,76,${.06+.12*rand()})`;
    wrap(rand()*N,rand()*N,r,(X,Y)=>{x.beginPath();x.arc(X,Y,r,0,7);x.fill()});
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;
  return map;
}

function panels(run){
  const P=[],K=[],N=[],U=[],I=[],tint=new T.Color();
  let ox,oz,dx,dz,clipFloor=-Infinity; // the piece being drawn
  // Corners are [along, height, out]. Texture follows the world, so faces that meet agree.
  const quad=(corners,color,low=1)=>{
    const p=corners.map(([s,y,w])=>[ox+dx*s+dz*w,y,oz+dz*s-dx*w]),a=p[0],b=p[1],c=p[2],from=P.length/3;
    const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=Math.hypot(...n);
    tint.setHex(color);
    p.forEach((q,i)=>{
      const k=i<2?low:1;
      P.push(...q);K.push(tint.r*k,tint.g*k,tint.b*k);N.push(n[0]/l,n[1]/l,n[2]/l);
      const top=Math.abs(n[1]/l)>.8,side=Math.abs(n[0])>Math.abs(n[2]);
      U.push((top||!side?q[0]:q[2])/PANEL,(top?q[2]:q[1])/PANEL);
    });
    I.push(from,from+1,from+2,from,from+2,from+3);
  };
  // A block from depth w to W whose front edges are eased by e.
  const block=(s,S,y,Y,w,W,color,e=0,low=1)=>{
    if(Number.isFinite(clipFloor)){
      y=Math.max(y,clipFloor);if(Y-y<=.012)return;
      e=Math.min(e,(Y-y)*.45,(S-s)*.45);
    }
    const t=s+e,T1=S-e,v=y+e,V=Y-e;
    quad([[T1,v,W],[t,v,W],[t,V,W],[T1,V,W]],color,low);
    quad([[S,y,w],[s,y,w],[t,v,W],[T1,v,W]],color);
    quad([[T1,V,W],[t,V,W],[s,Y,w],[S,Y,w]],color);
    quad([[S,Y,w],[S,y,w],[T1,v,W],[T1,V,W]],color);
    quad([[t,V,W],[t,v,W],[s,y,w],[s,Y,w]],color);
  };
  const bolt=(s,y)=>{
    const r=.075,ring=[],n=6;
    if(y-r<clipFloor)return;
    for(let i=0;i<n;i++)ring.push([s-r*Math.cos(i*Math.PI/3),y+r*Math.sin(i*Math.PI/3)]);
    for(let i=0;i<n;i++){const [a,b]=ring[i],[c,d]=ring[(i+1)%n];quad([[a,b,.045],[c,d,.045],[c,d,.085],[a,b,.085]],BOLT)}
    for(const [a,b,c,d] of [[0,1,2,3],[0,3,4,5]])quad([a,b,c,d].map(i=>[...ring[i],.085]),BOLT);
  };
  let [x,z]=run.from,column=0;
  run.to.forEach(([X,Z,crest,floor=11.9],k)=>{
    const L=Math.hypot(X-x,Z-z),next=run.to[k+1],before=dx===undefined?null:[dx,dz];
    ox=x;oz=z;dx=(X-x)/L;dz=(Z-z)/L;
    clipFloor=floor>UPPER?floor:-Infinity;
    // turn: 1 outside corner, -1 inside corner, 0 straight on, null at the end of the run.
    const turn=(a,b)=>Math.round(b[0]*a[1]-b[1]*a[0])*-1;
    const start=before?turn(before,[dx,dz]):null;
    let end=null;
    if(next){const l=Math.hypot(next[0]-X,next[1]-Z);end=turn([dx,dz],[(next[0]-X)/l,(next[1]-Z)/l])}
    // Bands reach past an outside corner by their own thickness, so the two sides close square.
    const strip=(y,Y,W,color,e=.012)=>block(start===1?-W:0,end===1?L+W:L,y,Y,-.05,W,color,e);
    const rows=[];
    for(let y=KICK;y>floor;y-=COURSE)rows.unshift([Math.max(floor,y-COURSE),y]);
    rows.push([KICK+.64,BAND]);
    let y=UPPER;
    for(const limit=crest-.64;limit-y>.5;){const Y=Math.min(y+COURSE,limit);rows.push([y,Y]);y=Y}
    // Dark bed that shows as the joints.
    quad([[L,floor,-.012],[0,floor,-.012],[0,crest,-.012],[L,crest,-.012]],JOINT);
    const n=Math.max(1,Math.round(L/PANEL)),w=L/n;
    for(let i=0;i<n;i++,column++)rows.forEach(([a,b],j)=>{
      const s=i*w+.022,S=(i+1)*w-.022,lo=a+.022,hi=b-.022;
      block(s,S,lo,hi,-.012,.05,TAN[(column*3+j+(j%3)*column)%4],.022,.94);
      if(S-s>.9&&hi-lo>.7)for(const u of [s+.36,S-.36])for(const v of [lo+.3,hi-.3])bolt(u,v);
      // Weep outlets of the retaining wall, on every second panel over the kick.
      if(a===KICK+.64&&column%2===0){
        const m=(s+S)/2;
        block(m-.3,m+.3,a+.18,a+.4,.04,.1,STEEL,.015);
        for(let q=-2;q<=2;q++)block(m+q*.1-.032,m+q*.1+.032,a+.225,a+.355,.095,.104,DARK);
      }
    });
    if(Number.isFinite(clipFloor)){
      // Close the soffit: the industrial casing sits over the tunnel,
      // not through the water. The collision terrain is unchanged.
      quad([[0,floor,-.46],[L,floor,-.46],[L,floor,.115],[0,floor,.115]],STEEL);
    }
    if(floor<KICK)strip(KICK-.07,KICK,.07,STEEL);
    strip(KICK-.1*(floor>=11.9),KICK+.64,.08,NAVY);
    strip(BAND,LINE,.08,TEAL);strip(LINE,UPPER,.1,AMBER);
    strip(y,y+.1,.1,AMBER);strip(y+.1,crest-.08,.08,TEAL);
    // Steel lip, carried back over the core.
    const lip=.13;
    block(start===1?-lip:0,end===1?L+lip:L,crest-.08,crest+.03,-.46,lip,STEEL,.02);
    // Steel angles: over outside corners, in inside ones, and as a post where a run stops.
    const post=(s,S)=>block(s,S,floor,crest-.08,-.05,.115,STEEL,.014);
    if(start!==0)post(start===1?-.115:0,start===null?.2:.15);
    if(end!==0)post(L-(end===null?.2:.15),end===1?L+.115:L);
    // Close the exposed ends back to the core.
    if(start===null)quad([[0,crest,.05],[0,floor,.05],[0,floor,-.46],[0,crest,-.46]],TAN[0]);
    if(end===null||end===0&&next[2]<crest)quad([[L,crest,-.46],[L,floor,-.46],[L,floor,.05],[L,crest,.05]],TAN[0]);
    if(start===0&&run.to[k-1][2]<crest)quad([[0,crest,.05],[0,floor,.05],[0,floor,-.46],[0,crest,-.46]],TAN[0]);
    x=X;z=Z;
  });
  const g=new T.BufferGeometry();
  for(const [name,list,size] of [['position',P,3],['color',K,3],['normal',N,3],['uv',U,2]])
    g.setAttribute(name,new T.Float32BufferAttribute(list,size));
  g.setIndex(I);
  return g;
}

export function raftPanels(parent){
  const material=new T.MeshPhongMaterial({vertexColors:true,map:concrete(),shininess:50,specular:0x2c2c2c});
  return RUNS.map(run=>{
    const mesh=new T.Mesh(panels(run),material);
    mesh.name=run.name;mesh.receiveShadow=true;parent.add(mesh);
    if(mesh.name==='Raft crossing · intake wall and lift terrace, east'&&mesh.geometry.index?.count===14016){mesh.userData.exactTight1216=mesh.name;tightStaticFrustum(mesh);}
    return mesh;
  });
}
