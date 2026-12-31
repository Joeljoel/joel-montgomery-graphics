import * as T from './vendor/three.module.min.js';
import {quarry,pondWork,quarryNormals} from './pond-entrance.js?v=0.1616.0-dev';
// Battery Pond cable gate, ridge side. Scalloped_banks builds this wall from three closed rocks (north jamb,
// arch, south jamb) that only push into one another, so their crossings show as thin dark shards on both
// sides of the arch. One continuous skin now spans all three and turns into the opening, and fitted
// sandstone beds on it. Scalloped_banks is only read: works-occlusion.js certifies its exact bytes.
// Art only: the net, the cable, the water and every collision volume are unchanged.
const mix=(a,b,t)=>a+(b-a)*t,clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
// s runs south along the wall from Z0; depth is metres west of x=-80.
const Z0=-113.95,Y0=20.2,STEP=.25,W=101,H=57,LENGTH=(W-1)*STEP,GAP=.075;
const grid=(a,s,y)=>{
  const c=Math.max(0,Math.min(W-1.001,s/STEP)),r=Math.max(0,Math.min(H-1.001,(y-Y0)/STEP)),i=Math.floor(c),q=Math.floor(r)*W+i;
  return mix(mix(a[q],a[q+1],c-i),mix(a[q+W],a[q+W+1],c-i),r-Math.floor(r));
};
const spread=async(a,r,pick,work)=>{
  const o=new Float32Array(W*H);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    if(i===0&&work.needed())await work('pondArch survey');
    let m=-9,sum=0,n=0;
    for(let v=Math.max(0,j-r);v<=Math.min(H-1,j+r);v++)for(let u=Math.max(0,i-r);u<=Math.min(W-1,i+r);u++){const d=a[v*W+u];m=Math.max(m,d);sum+=d;n++}
    o[j*W+i]=pick?m:sum/n;
  }
  return o;
};

async function survey(sheet,work){
  const p=sheet.geometry.attributes.position,I=sheet.geometry.index,raw=new Float32Array(W*H).fill(-9);
  // The opening: its two jambs, and the underside of the arch rock between them.
  let zl=-103.5,zr=-95;
  for(let v=0;v<p.count;v++){
    if(v%1024===0&&work.needed())await work('pondArch survey');
    const y=p.getY(v),z=p.getZ(v);if(y>24.5||p.getX(v)<-93||p.getX(v)>-84)continue;
    if(z>-103.5&&z<-100)zl=Math.max(zl,z);else if(z<-95&&z>-98)zr=Math.min(zr,z);
  }
  const N=257,under=new Float64Array(N).fill(99),uz=k=>mix(zl,zr,(k+.5)/N);
  const X=[0,0,0],Y=[0,0,0],Z=[0,0,0];
  await work.scan(I.count,3,32,'pondArch survey',t=>{
    for(let j=0;j<3;j++){const i=I.getX(t+j);X[j]=p.getX(i);Y[j]=p.getY(i);Z[j]=p.getZ(i)}
    const z0=Math.min(Z[0],Z[1],Z[2]),z1=Math.max(Z[0],Z[1],Z[2]);
    if(z1<Z0-.3||z0>Z0+LENGTH+.3||Math.max(X[0],X[1],X[2])<-94||Math.min(X[0],X[1],X[2])>-84)return;
    const y0=Math.min(Y[0],Y[1],Y[2]),y1=Math.max(Y[0],Y[1],Y[2]);
    if(y0>24.3&&z1>=zl&&z0<=zr)for(let k=0;k<N;k++){
      const z=uz(k);if(z<z0||z>z1)continue;
      for(let e=0;e<3;e++){
        const f=(e+1)%3;if((Z[e]-z)*(Z[f]-z)>0||Z[e]===Z[f])continue;
        under[k]=Math.min(under[k],mix(Y[e],Y[f],(z-Z[e])/(Z[f]-Z[e])));
      }
    }
    const dz=Z[1]-Z[0],dy=Y[1]-Y[0],ez=Z[2]-Z[0],ey=Y[2]-Y[0],area=dz*ey-ez*dy;if(Math.abs(area)<1e-7)return;
    for(let j=Math.max(0,Math.ceil((y0-Y0)/STEP));j<=Math.min(H-1,(y1-Y0)/STEP);j++)
      for(let i=Math.max(0,Math.ceil((z0-Z0)/STEP));i<=Math.min(W-1,(z1-Z0)/STEP);i++){
        const pz=Z0+i*STEP-Z[0],py=Y0+j*STEP-Y[0],u=(pz*ey-ez*py)/area,v=(dz*py-pz*dy)/area;
        if(u<-1e-6||v<-1e-6||u+v>1+1e-6)continue;
        const d=-80-(X[0]+u*(X[1]-X[0])+v*(X[2]-X[0]));
        if(d>7&&d<12.6)raw[j*W+i]=Math.max(raw[j*W+i],d);
      }
  });
  // Carry the rock's depth a little way into the opening, so the lip has something to read.
  for(let pass=0;pass<60;pass++){
    if(work.needed())await work('pondArch survey');
    let open=0;const next=raw.slice();
    for(let j=0;j<H;j++)for(let i=0;i<W;i++)if(raw[j*W+i]<0){
      const k=j*W+i;
      const m=Math.max(i?raw[k-1]:-9,i+1<W?raw[k+1]:-9,j+1<H?raw[k+W]:-9,j?raw[k-W]:-9);
      next[j*W+i]=m;if(m<0)open++;
    }
    raw.set(next);if(!open)break;
  }
  // In the north corner the bank wall crosses the same view; it is not part of this face.
  for(let j=0;j<H;j++)for(let i=0;i<11;i++)raw[j*W+i]=Math.min(raw[j*W+i],raw[j*W+11]+.35);
  const outer=await spread(raw,2,true,work),soft=await spread(outer,1,false,work);
  const hull=await spread(soft,1,false,work);
  const top=z=>{const k=Math.max(0,Math.min(N-1.001,(z-zl)/(zr-zl)*N-.5)),i=Math.floor(k);return mix(under[i],under[i+1],k-i)+GAP};
  return {raw,hull,top,zl:zl-GAP,zr:zr+GAP};
}
// Room in front of the wall before stone would swallow a vine, a reed or the gate's own steel.
async function plantLine(live,raw,work){
  const room=new Float32Array(W*H).fill(9);
  for(const name of ['Canopy_west','Planting_west','Canopy_east','Gate_steel','Fixed_line']){
    const p=live.getObjectByName(name)?.geometry?.attributes.position;
    if(p)await work.scan(p.count,1,256,'pondArch planting',v=>{
      const x=p.getX(v),y=p.getY(v),s=p.getZ(v)-Z0;if(x>-88||x<-94||y<Y0||y>34||s<-.5||s>LENGTH+.5)return;
      const clear=-80-x-grid(raw,s,y);if(clear<.03||clear>1.6)return;
      const c=s/STEP,r=(y-Y0)/STEP;
      for(let j=Math.max(0,Math.ceil(r-2));j<=Math.min(H-1,r+2);j++)for(let i=Math.max(0,Math.ceil(c-2));i<=Math.min(W-1,c+2);i++)
        room[j*W+i]=Math.min(room[j*W+i],clear-.04);
    });
  }
  return room;
}

// The south jamb's inner face, seen from the north pond: the same stone carries on round the corner, up the jamb and
// onto the turn of the arch, and stops at the gate's steel. [from, to] is metres in from the lip, then [foot, top] along
// the profile below. Nearly flush, as a swimmer can touch it.
const LIP=-91.72,RETURN=[[0,2,.1,2],[1.95,3.2,.1,2.7],[0,2,1.98,3.5],[1.95,3.2,2.68,4.3],[0,1.2,3.48,5],
  [1.15,2,3.48,4.3],[1.15,3.2,4.28,5.9],[0,1.2,4.98,6.9],[1.15,3.2,5.88,6.7]];
// Authored face as [z, y], read off Scalloped_banks: plumb jamb, then the arch curve.
const TURN=[[-96,20.4],[-96,25.21],[-96.32,25.67],[-97.04,26.17],[-97.75,26.355],[-99.5,26.4]];
function jamb(t){
  let i=1;for(;i<TURN.length-1;i++){const l=Math.hypot(TURN[i][0]-TURN[i-1][0],TURN[i][1]-TURN[i-1][1]);if(t<=l)break;t-=l}
  const way=k=>{const a=TURN[Math.max(0,k-1)],b=TURN[Math.min(TURN.length-1,k+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/l,(b[1]-a[1])/l]};
  const a=TURN[i-1],b=TURN[i],q=t/Math.hypot(b[0]-a[0],b[1]-a[1]),k=clamp(q),u=way(i-1),v=way(i);
  // Out of the rock is a quarter turn from the way up the profile.
  const dz=mix(u[0],v[0],k),dy=mix(u[1],v[1],k),m=Math.hypot(dz,dy);
  return [mix(a[0],b[0],q),mix(a[1],b[1],q),-dy/m,dz/m];
}

export async function pondArch(live,slice){
  const work=pondWork(slice);
  const sheet=live.getObjectByName('Scalloped_banks');if(!sheet)return null;
  const {raw,hull,top,zl,zr}=await survey(sheet,work);await work('pondArch survey');
  const plants=await plantLine(live,raw,work);await work('pondArch planting');
  const ends=s=>smooth((s-.2)/1.6)*smooth((LENGTH-.2-s)/2.2);
  // Flush with the authored rock at swimming height, over its crossings above, and sunk into it at every edge.
  const surface=(s,y)=>{const r=grid(raw,s,y);
    return mix(r-.08,mix(r+.04,grid(hull,s,y)+.03,smooth((y-22.8)/1.8)),ends(s)*smooth((33.3-y)/.9))};

  // Blocks take the lowest open seat, so beds and joints step and no course runs through the wall.
  const {stone,meshForFit,rand}=quarry();for(let i=0;i<113;i++)rand();
  const cell=.5,n=Math.floor(LENGTH/cell),gate=i=>i>=23&&i<36,over=[];
  const seat=Array.from({length:n},(_,i)=>gate(i)?26.15+.5*(Math.floor((i-23)/5)%2):20.7-.5*(Math.floor(i/5)%2));
  const crest=s=>32.25+.35*Math.sin(.6*s);let lintel=0;
  for(let guard=0;guard<240;guard++){
    if(work.needed())await work('pondArch blocks');
    let i=-1;for(let k=0;k<n;k++)if(seat[k]<crest((k+.5)*cell)-.4&&(i<0||seat[k]<seat[i]))i=k;
    if(i<0)break;
    const y=seat[i];let a=i,b=i+1;
    // Under the arch the jambs are separate piers.
    const joins=(p,q)=>y>26||gate(p)===gate(q);
    while(a>0&&joins(a-1,a)&&Math.abs(seat[a-1]-y)<.42)a--;
    while(b<n&&joins(b,b-1)&&Math.abs(seat[b]-y)<.42)b++;
    let size=Math.round((2.2+3.8*rand()**1.25)/cell);if(b-a-size<3)size=b-a>11?Math.ceil((b-a)/2):b-a;
    if(i-a<size&&(b-i>size||rand()<.5))b=a+size;else if(b-i<=size)a=b-size;else{a=Math.min(i,b-size);b=a+size}
    const mid=(a+b)/2*cell,len=(b-a)*cell,thin=rand()<.24;
    const rise=Math.min((thin?.5+.28*rand():1+1.1*rand())*(len<1.9?.85:1),Math.max(.4,crest(mid)-y));
    for(let k=a;k<b;k++)seat[k]=y+rise;
    if(len<.9)continue;
    const out=.3+.85*rand(),back=-.7,l=len*1.13+.1,d=out-back;
    // The raised seats over the crown stand clear of the curve. The first stone there reaches down to it, like its
    // neighbours, or a strip of plain skin shows under it. Its bed above, its sides and the run of sizes stay put.
    const foot=a>=28&&b<=33&&y<26.7?.4:0;if(foot)lintel++;
    stone(mid,y-.04-foot,(out+back)/2,0,l,rise*1.08+.06+foot,d,true);
    over.push([8*Math.max(16,Math.min(34,2*Math.round((l+d)/.56)))+2,y>25.9]);
  }
  // Laid with x running out to the lip, so the stones keep their winding when they turn to face north.
  for(const [a,b,foot,top] of RETURN){
    if(work.needed())await work('pondArch blocks');
    const out=.35+.5*rand(),l=(b-a)*1.06,d=out+.6;
    stone(-(a+b)/2,foot-.03,(out-.6)/2,0,l,(top-foot)*1.05+.04,d,true);
    over.push([8*Math.max(16,Math.min(34,2*Math.round((l+d)/.56)))+2,false,true]);
  }
  if(work.needed())await work('pondArch blocks');
  const o=await meshForFit('Battery Pond · cable gate sandstone',live,work,'pondArch mesh'),g=o.geometry,p=g.attributes.position,c=g.attributes.color;
  if(over.reduce((m,[k])=>m+k,0)!==p.count)throw Error('Pond arch block count');
  await work('pondArch blocks');
  // The opening cuts the facing off along its curve. Roll that cut edge back towards the skin, so the arch has a
  // worn, rounded lip and not a sliced shelf. The factor never passes 1, and is exactly 1 beyond .6m.
  const roll=(z,y)=>{
    const side=Math.max(zl-z,z-zr,0),up=Math.max(0,y-top(z)),t=clamp(Math.hypot(side,up)/.6);
    return mix(.3,1,Math.sqrt(t*(2-t)));
  };
  const flat=new Float32Array(p.count),P=[],C=[],I=[];
  let v=0,most=0;
  for(const [count,arch,inner] of over)for(const end=v+count;v<end;v++){
    if(v%256===0&&work.needed())await work('pondArch fitting');
    if(inner){
      const out=p.getZ(v),[z,y,nz,ny]=jamb(p.getY(v)),room=mix(.08,.15,smooth((y-22.4)/1.4));
      const d=out>0?room*(1-Math.exp(-1.6*out/room)):out;
      flat[v]=out;P.push(LIP-p.getX(v),y+ny*d,z+nz*d);C.push(c.getX(v),c.getY(v),c.getZ(v));continue;
    }
    let z=Z0+p.getX(v),y=p.getY(v);const out=p.getZ(v);flat[v]=out;
    // No stone enters the opening: arch blocks stop at its curve, pier blocks at its sides.
    if(z>zl&&z<zr&&y<top(z)){if(arch)y=top(z);else z=z<(zl+zr)/2?zl:zr}
    const s=z-Z0,room=Math.max(.04,mix(.13,.8,smooth((y-23.5)/2.3))*ends(s)*mix(.3,1,smooth((33-y)/1.2)));
    const d=out>0?room*(1-Math.exp(-1.6*out/room))*roll(z,y):out;
    const base=surface(s,y),r=grid(raw,s,y),cap=Math.max(.05,grid(plants,s,y));
    let rise=base+d-r;if(d>0&&rise>0)rise=(rise**-4+cap**-4)**-.25;
    most=Math.max(most,rise);
    P.push(-80-r-rise,y,z);C.push(c.getX(v),c.getY(v),c.getZ(v));
  }
  for(let t=0;t<g.index.count;t+=3){
    if(t%1536===0&&work.needed())await work('pondArch fitting');
    const a=g.index.getX(t),b=g.index.getX(t+1),c=g.index.getX(t+2);
    if(!(flat[a]<-.12&&flat[b]<-.12&&flat[c]<-.12))I.push(a,b,c);
  }
  const blocks=I.length/3;await work('pondArch fitting');

  // The continuous skin. Its columns meet the jambs exactly; under the arch its rows gather on the curve.
  const cols=[],run=(a,b,step)=>{const m=Math.ceil((b-a)/step);for(let i=0;i<m;i++)cols.push(mix(a,b,i/m))};
  run(Z0,zl,.4);const left=cols.length;run(zl,zr,.2);const right=cols.length;run(zr,Z0+LENGTH,.4);cols.push(Z0+LENGTH);
  const rows=33,ids=[],low=[],lip=[];
  const put=(x,y,z,light)=>{P.push(x,y,z);C.push(.462*light,.205*light,.093*light);return P.length/3-1};
  for(let i=0;i<cols.length;i++){
    if(work.needed())await work('pondArch skin');
    const z=cols[i];
    const inside=i>left&&i<right,edge=i===left||i===right,open=inside||edge?top(Math.max(zl+.02,Math.min(zr-.02,z))):-1;
    const yAt=j=>Y0+.4*j;let last=-1;for(let j=0;j<rows;j++)if(yAt(j)<=open)last=j;
    const s=z-Z0,at=y=>{const r=grid(raw,s,y);return -80-r-Math.min(surface(s,y)-r,Math.max(.05,grid(plants,s,y)))};
    const line=[];let gathered=-1;
    for(let j=0;j<rows;j++){
      if(inside&&j<=last){if(gathered<0)gathered=put(at(open),open,z,.8);line.push(gathered)}
      else{const y=edge&&j===last?open:yAt(j);line.push(put(at(y),y,z,.8))}
    }
    ids.push(line);low.push(last);
    if(i===left)for(let j=0;j<=last;j++)lip.push(line[j]);
    else if(inside)lip.push(gathered);
    else if(i===right)for(let j=last;j>=0;j--)lip.push(line[j]);
  }
  const face=(i,j,k,l,m,n)=>{
    if(j<=low[i]&&l<=low[k]&&n<=low[m])return;
    const a=ids[i][j],b=ids[k][l],d=ids[m][n];if(a!==b&&b!==d&&a!==d)I.push(a,b,d);
  };
  for(let i=0;i<cols.length-1;i++){
    if(work.needed())await work('pondArch skin');
    for(let j=0;j<rows-1;j++){face(i,j,i+1,j,i,j+1);face(i+1,j,i+1,j+1,i,j+1)}
  }
  // Turn the skin into the opening, so its edge is never seen as a sheet.
  let front=-1,rear=-1;
  for(const i of lip){
    const x=P[3*i],y=P[3*i+1],z=P[3*i+2],f=put(x,y,z,.8),b=put(x+.6,y,z,.72);
    if(front>=0)I.push(front,rear,f,rear,b,f);
    front=f;rear=b;
  }
  if(work.needed())await work('pondArch skin');
  const count=P.length/3;
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));
  g.setAttribute('ssKind',new T.BufferAttribute(new Uint8Array(count).fill(1),1));
  g.deleteAttribute('normal');g.setIndex(I);
  g.setAttribute('normal',new T.BufferAttribute(new Float32Array(P.length),3));
  await quarryNormals(g,work,'pondArch normals');
  if(work.needed())await work('pondArch normals');
  g.computeBoundingBox();g.computeBoundingSphere();
  // The authored wall casts no shadow on the water, so neither does its facing.
  o.castShadow=false;
  o.userData.pondArch={stones:over.length,lintel,triangles:I.length/3,skin:I.length/3-blocks,most,opening:[zl,zr,top((zl+zr)/2)]};
  return o;
}
