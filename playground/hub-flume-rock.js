import * as T from './vendor/three.module.min.js';
import {ROCK,stoneSkin} from './splash-sandstone.js?v=0.1513.0-dev';
import {splashPlanting} from './splash-planting.js?v=0.1461.0-dev';

// Rock between the splash runout wall and the timber gate, plaza side only. Nine faceted lumps stood here in
// front of the layered cliff. They are now one run of worn, fitted ledges cut INTO those lumps. fit() holds whole
// triangles, not just their corners, behind the old faces; where no lump stood the stone ends or drops back
// into the wall. Scenery only: no collision.
// Gate frame: x across the opening, y up, z away from the plaza (the plaza looks along +z).
const CELL=.5,X0=-16.4,X1=-6.4,CELLS=Math.round((X1-X0)/CELL),FLOOR=7.86,NX=52,NY=62,DY=.21,BACK=46.7,VOID=47.8;
const PIGMENT=[0xc18c67,0xc99672,0xb27d5b,0xc29875,0xb98562];
const mix=(a,b,t)=>a+(b-a)*t,clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};

// Distance along +z at which a sight line meets the old lumps.
export function lumpFront(lumps,snapshot=false){
  const p=new T.DodecahedronGeometry(1).attributes.position,planes=[];
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  for(let i=0;i<p.count;i+=3){
    a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a);
    const n=b.cross(c).normalize();
    if(!planes.some(q=>q.n.dot(n)>.999))planes.push({n:n.clone(),d:n.dot(a)});
  }
  if(snapshot){
    // A fixed construction survey: cache the same per-lump values and each
    // plane's ray coefficient rather than recomputing them for every sample.
    const data=lumps.map(m=>{
      const s=m.scale,cs=Math.cos(m.rotation.y),sn=Math.sin(m.rotation.y),Z=-m.position.z;
      const e=[-sn/s.x,0,cs/s.z];
      return {x:m.position.x,y:m.position.y,sx:s.x,sy:s.y,sz:s.z,wide:Math.max(s.x,s.z),cs,sn,Z,
        planes:planes.map(({n,d})=>({n,d,k:n.x*e[0]+n.y*e[1]+n.z*e[2]}))};
    });
    return (x,y)=>{
      let front=Infinity;
      for(const m of data){
        if(Math.abs(x-m.x)>m.wide||Math.abs(y-m.y)>m.sy)continue;
        const X=x-m.x,Z=m.Z,o0=(X*m.cs-Z*m.sn)/m.sx,o1=(y-m.y)/m.sy,o2=(X*m.sn+Z*m.cs)/m.sz;
        let near=-Infinity,far=Infinity;
        for(const {n,d,k} of m.planes){
          const h=d-n.x*o0-n.y*o1-n.z*o2;
          if(Math.abs(k)<1e-9){if(h<0)near=Infinity}
          else if(k<0)near=Math.max(near,h/k);else far=Math.min(far,h/k);
        }
        if(near<far)front=Math.min(front,near);
      }
      return front;
    };
  }
  return (x,y)=>{
    let front=Infinity;
    for(const m of lumps){
      const s=m.scale,wide=Math.max(s.x,s.z);
      if(Math.abs(x-m.position.x)>wide||Math.abs(y-m.position.y)>s.y)continue;
      const cs=Math.cos(m.rotation.y),sn=Math.sin(m.rotation.y),X=x-m.position.x,Z=-m.position.z;
      const o=[(X*cs-Z*sn)/s.x,(y-m.position.y)/s.y,(X*sn+Z*cs)/s.z],e=[-sn/s.x,0,cs/s.z];
      let near=-Infinity,far=Infinity;
      for(const {n,d} of planes){
        const h=d-n.x*o[0]-n.y*o[1]-n.z*o[2],k=n.x*e[0]+n.z*e[2];
        if(Math.abs(k)<1e-9){if(h<0)near=Infinity}
        else if(k<0)near=Math.max(near,h/k);else far=Math.min(far,h/k);
      }
      if(near<far)front=Math.min(front,near);
    }
    return front;
  };
}

// The old faces with their creases and corners worn away, never in front of them.
export function wornFace(front,carry=false){
  let grid=new Float32Array((NX+1)*(NY+1));
  const at=(i,j)=>clamp(i,0,NX)*(NY+1)+clamp(j,0,NY),dx=(X1-X0+1)/NX;
  for(let i=0;i<=NX;i++)for(let j=0;j<=NY;j++)grid[at(i,j)]=Math.min(BACK,front(X0-.5+i*dx,FLOOR-.2+j*DY));
  // Carry each row's last rock on past its ends, so the ledges do not fall away before they stop.
  if(carry)for(let j=0;j<=NY;j++){
    let a=0,b=NX;while(a<NX&&grid[at(a,j)]>46)a++;while(b>a&&grid[at(b,j)]>46)b--;
    if(a<b){for(let i=0;i<a;i++)grid[at(i,j)]=grid[at(a,j)];for(let i=b+1;i<=NX;i++)grid[at(i,j)]=grid[at(b,j)]}
  }
  for(let pass=0;pass<14;pass++){
    const next=grid.slice();
    for(let i=0;i<=NX;i++)for(let j=0;j<=NY;j++)
      next[at(i,j)]=(grid[at(i-1,j)]+grid[at(i+1,j)]+grid[at(i,j-1)]+grid[at(i,j+1)])/4;
    grid=next;
  }
  return (x,y)=>{
    const u=clamp((x-X0+.5)/dx,0,NX-.001),v=clamp((y-FLOOR+.2)/DY,0,NY-.001),i=Math.floor(u),j=Math.floor(v),s=u-i,t=v-j;
    return mix(mix(grid[at(i,j)],grid[at(i+1,j)],s),mix(grid[at(i,j+1)],grid[at(i+1,j+1)],s),t);
  };
}

function layout(crest,rand){
  const sky=Array(CELLS).fill(FLOOR),stones=[];
  const open=i=>i>=0&&i<CELLS&&sky[i]<crest[i]-.01;
  for(let guard=0;guard<200;guard++){
    let low=-1;
    for(let i=0;i<CELLS;i++)if(open(i)&&(low<0||sky[i]<sky[low]-.001))low=i;
    if(low<0)break;
    const y=sky[low];let end=low+1;
    while(open(end)&&Math.abs(sky[end]-y)<.18)end++;
    const run=end-low;let n=Math.min(run,4+Math.floor(5*rand()));
    if(run-n<3)n=run>9?Math.ceil(run/2):run;
    const a=rand()<.5?low:end-n,b=a+n;
    let base=y;for(let i=a;i<b;i++)base=Math.max(base,sky[i]);
    let top=base+(rand()<.35?1.45+.7*rand():.65+.65*rand());
    for(const h of [a?sky[a-1]:0,b<CELLS?sky[b]:0])if(Math.abs(h-top)<.24)top=h+.34;
    const cap=Math.max(...crest.slice(a,b));if(cap-top<.55)top=Math.max(cap,base+.3);
    stones.push([X0+a*CELL,X0+b*CELL,y,top]);
    for(let i=a;i<b;i++)sky[i]=top;
  }
  return stones;
}

// Where the old rock ended on either side at each height, eased so the new ends are one worn line. The ledges are
// drawn in towards it instead of running out over open ground.
function sides(front){
  const S=.1,N=126,ends=[[],[]];
  for(let j=0;j<=N;j++){
    const y=FLOOR-.2+j*S;let a=X0-.8,b=X1+.8;
    while(a<X1&&front(a,y)>46.6)a+=S;while(b>X0&&front(b,y)>46.6)b-=S;
    ends[0].push(a>b?-11:a);ends[1].push(a>b?-11:b);
  }
  const line=ends.map((e,k)=>{
    let q=e.map((_,j)=>{const w=e.slice(Math.max(0,j-3),j+4);return k?Math.min(...w):Math.max(...w)});
    for(let pass=0;pass<6;pass++)q=q.map((v,j)=>(q[Math.max(0,j-1)]+v+q[Math.min(N,j+1)])/3);
    return q;
  });
  const at=(e,y)=>{const v=clamp((y-FLOOR+.2)/S,0,N-.001),j=Math.floor(v);return mix(e[j],e[j+1],v-j)};
  return (x,y)=>{
    const a=at(line[0],y)+.06,b=at(line[1],y)-.06,R=Math.min(.45,Math.max(.05,(b-a)/3));
    const pull=d=>d<R?R*Math.exp((d-R)/R):d; // d: distance in from the end
    if(x<(a+b)/2){const d=pull(x-a);return [a+d,1-smooth(d/R)]}
    const d=pull(b-x);return [b-d,1-smooth(d/R)];
  };
}

// Split the triangles that bridge a step in the old faces, then set their corners back until every sample of
// every triangle is behind the old rock. Corners only ever move back, so one pass settles all neighbours.
function fit(P,K,I,front){
  const S=.05,W=Math.ceil((X1-X0+1.4)/S),H=Math.ceil(13.4/S),ox=X0-.7,oy=FLOOR-.5,G=new Float32Array((W+1)*(H+1));
  for(let i=0;i<=W;i++)for(let j=0;j<=H;j++)G[i*(H+1)+j]=Math.min(VOID,front(ox+i*S,oy+j*S)+.015);
  const limit=(x,y)=>{
    const i=clamp(Math.floor((x-ox)/S),0,W-1)*(H+1)+clamp(Math.floor((y-oy)/S),0,H-1);
    return Math.max(G[i],G[i+1],G[i+H+1],G[i+H+2]);
  };
  const long=(a,b)=>Math.hypot(P[3*a]-P[3*b],P[3*a+1]-P[3*b+1]);
  // Visit samples of one triangle: old limit there, and the depth the flat triangle has.
  const scan=(a,b,c,mode)=>{
    const n=Math.max(1,Math.ceil(Math.max(long(a,b),long(b,c),long(c,a))/.06));
    const A=3*a,B=3*b,C=3*c,ax=P[A],ay=P[A+1],az=P[A+2],bx=P[B],by=P[B+1],bz=P[B+2],cx=P[C],cy=P[C+1],cz=P[C+2];
    let result=0;
    for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){
      const u=i/n,v=j/n,w=1-u-v;
      const l=limit(u*ax+v*bx+w*cx,u*ay+v*by+w*cy);
      if(mode===2){if(l<VOID-.01)return true;continue}
      const z=u*az+v*bz+w*cz;
      if(mode===0)result=Math.max(result,l-z);
      else if(l>z)result=Math.max(result,l);
    }
    return result;
  };
  for(let pass=0;pass<4;pass++){
    const cut=new Map(),key=(a,b)=>a<b?a+','+b:b+','+a;
    for(let t=0;t<I.length;t+=3){
      const [a,b,c]=[I[t],I[t+1],I[t+2]],over=scan(a,b,c,0);
      if(over<.12)continue;
      for(const [p,q] of [[a,b],[b,c],[c,a]])if(long(p,q)>.3)cut.set(key(p,q),-1);
    }
    if(!cut.size)break;
    for(const k of cut.keys()){
      const [a,b]=k.split(',').map(Number),n=P.length/3,[x,y,z]=[0,1,2].map(d=>(P[3*a+d]+P[3*b+d])/2);
      P.push(x,y,Math.max(z,Math.min(VOID,front(x,y)+.015)));K.push(...[0,1,2].map(d=>(K[3*a+d]+K[3*b+d])/2));cut.set(k,n);
    }
    const next=[];
    for(let t=0;t<I.length;t+=3){
      let v=[I[t],I[t+1],I[t+2]],m=v.map((p,k)=>cut.get(key(p,v[(k+1)%3])));
      const n=m.filter(q=>q!==undefined).length;
      if(!n){next.push(...v);continue}
      // Turn the triangle so its first edge is cut and, with two cuts, the third edge is whole.
      while(m[0]===undefined||n===2&&m[2]!==undefined){v=[v[1],v[2],v[0]];m=[m[1],m[2],m[0]]}
      const [a,b,c]=v,[p,q,r]=m;
      if(n===1)next.push(a,p,c,p,b,c);
      else if(n===2)next.push(p,b,q,a,p,q,a,q,c);
      else next.push(a,p,r,p,b,q,r,q,c,p,q,r);
    }
    I=next;
  }
  for(let t=0;t<I.length;t+=3){
    const v=[I[t],I[t+1],I[t+2]],need=scan(...v,1);
    if(need)for(const p of v)P[3*p+2]=Math.max(P[3*p+2],need);
  }
  // Nothing is drawn where no lump stood.
  const keep=[];
  for(let t=0;t<I.length;t+=3){
    const v=[I[t],I[t+1],I[t+2]],rock=scan(...v,2);
    if(rock)keep.push(...v);
  }
  return keep;
}

// lumps: the old buttress stones, still at their original size.
export function hubFlumeRock(root,lumps){
  let seed=40961;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<5;i++)rand();
  const front=lumpFront(lumps,true),rough=wornFace(front),worn=wornFace(front,true),side=sides(front),P=[],K=[],I=[],tint=new T.Color();
  const put=(x,y,z,shade)=>{P.push(x,y,Math.max(z,Math.min(VOID,front(x,y)+.015)));K.push(tint.r*shade,tint.g*shade,tint.b*shade)};
  const strip=(first,m,rows)=>{for(let j=1;j<rows;j++)for(let i=1;i<m;i++){
    const d=first+j*m+i,c=d-1,q=d-m,p=q-1;I.push(p,c,q,q,c,d);
  }};
  const crest=Array.from({length:CELLS},(_,i)=>{
    let y=20.2;while(y>FLOOR+1&&rough(X0+(i+.5)*CELL,y)>45.9)y-=.1;return y;
  });
  // Dark bed that closes the joints.
  tint.setHex(0x9c6f50).multiplyScalar(.72);
  for(let j=0;j<=13;j++)for(let i=0;i<=11;i++){
    const y=mix(FLOOR,20,j/13),[x]=side(mix(X0,X1,i/11),y);put(x,y,worn(x,y)+.7,1);
  }
  strip(0,12,14);
  // Undercut foot, full belly, rolled lip, bedding plane: [height, reach, light].
  const rows=[[0,0,.52],[.08,.7,.66],[.27,.96,.87],[.62,1,.98],[.87,.86,1.04],[.97,.6,1.06],[1,0,1]];
  const drift=(x,y)=>(.17*Math.sin(.6*x+.45*y)+.07*Math.sin(1.4*x-.7*y+1))*smooth((y-FLOOR)/.8);
  for(const [a,b,y0,y1] of layout(crest,rand)){
    const l=b-a+.14,mid=(a+b)/2,h=y1-y0+.2,inner=Math.max(2,Math.round(l*.8/.62)),us=[-1,-.94];
    for(let i=0;i<=inner;i++)us.push(-.8+1.6*i/inner);us.push(.94,1);
    const phase=rand()*6.28,tilt=(rand()-.5)*.08,skew=(rand()-.5)*.6,set=.2*rand(),turn=(rand()-.5)*.16;
    const taper=rand()<.65?(.03+.09*rand())*(rand()<.5?-1:1):0,first=P.length/3;
    tint.setHex(PIGMENT[Math.floor(rand()*PIGMENT.length)]).multiplyScalar(.93+.12*rand());
    for(const [v,f,light] of rows)for(const u of us){
      const s=mid+u*l/2+skew*(v-.5)*Math.min(1,h)*(1-u*u);
      const tall=h*(1-Math.abs(taper)*smooth((u*Math.sign(taper)-.05)/.95));
      const y=y0-.07+v*tall+tilt*u*l/2*smooth((y0-FLOOR)/.5)+drift(s,y0+v*h),[x,edge]=side(s,y);
      const reach=.62-set+turn*u+.05*Math.sin(2.7*u+phase)+.03*Math.sin(5*u+3*v+phase);
      const z=worn(x,y)+.78-(reach+.34)*f*Math.sqrt(1-u**4);
      put(x,y,mix(z,Math.max(z,46.8),edge**8),light*mix(.7,1,smooth((1-Math.abs(u))/.14)));
    }
    strip(first,us.length,rows.length);
  }
  const index=fit(P,K,I,front),bare=new T.BufferGeometry(),stone=P.length/3;
  bare.setAttribute('position',new T.Float32BufferAttribute(P,3));bare.setIndex(index);bare.computeVertexNormals();
  // The corner planting shares this mesh and its draw. The stone comes first, unchanged, and keeps its own normals.
  root.updateMatrix();
  const plants=splashPlanting(root.matrix),shift=plants.I.map(i=>i+stone),g=new T.BufferGeometry();
  const join=(a,b)=>{const out=new Float32Array(a.length+b.length);out.set(a);out.set(b,a.length);return new T.BufferAttribute(out,3)};
  const settle=(a,normal)=>{
    const b=new T.Float32BufferAttribute(a,3),back=root.matrix.clone().invert();
    return (normal?b.applyNormalMatrix(new T.Matrix3().getNormalMatrix(back)):b.applyMatrix4(back)).array;
  };
  g.setAttribute('position',join(P,settle(plants.P)));g.setAttribute('normal',join(bare.attributes.normal.array,settle(plants.N,true)));
  g.setAttribute('color',join(K,plants.K));g.setIndex(index.concat(shift));
  const kinds=new Uint8Array(stone+plants.P.length/3).fill(ROCK.natural,0,stone);
  const m=new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true,shininess:50,specular:0x444444}));
  m.name='Hub flume · fitted ledges';m.castShadow=false;m.receiveShadow=true;root.add(m);
  // The lumps stay behind the ledges as a core, so the gate batch and the shadow pass keep the same triangles.
  for(const o of lumps){o.position.z+=1.4;o.scale.multiplyScalar(.72)}
  return stoneSkin(m,kinds,'Hub flume · fitted ledges',undefined,.24,true);
}
