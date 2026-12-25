import {tightStaticFrustum} from './works-occlusion.js?v=0.1200.0-dev';
import {quarry} from './pond-entrance.js?v=0.1222.0-dev';
// Battery Pond north-west bank, past the rest tree. One stretch of the plain authored sheet, where its two
// wavy shelves ran the full width, gets separate bedded sandstone. Scalloped_banks is only read:
// works-occlusion.js certifies its exact bytes. Art only: collision, water, cable and plants are unchanged.
// The stone has no collider, so the wall a swimmer can touch stays the plain old rock and whole blocks bed above it,
// over the undercut lip. Any stone below `reachable` could stand at most `skin` proud of the exact sheet; above it never more than .05 past the furthest the old
// shelves reach in the same column (`lip` leaves room for sampling).
export const NORTHWEST={from:-116.5,to:-99,low:26.1,reachable:25.5,open:25.6,skin:.03,lip:.035};
const mix=(a,b,t)=>a+(b-a)*t,clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const {from:FROM,to:TO,low:LOW}=NORTHWEST,X=-118.5,Y=20,STEP=.25,W=88,H=53; // sample grid over the wall
const col=x=>Math.max(0,Math.min(W-1.001,(x-X)/STEP));
const grid=(a,x,y)=>{
  const c=col(x),r=Math.max(0,Math.min(H-1.001,(y-Y)/STEP)),i=Math.floor(c),q=Math.floor(r)*W+i;
  return mix(mix(a[q],a[q+1],c-i),mix(a[q+W],a[q+W+1],c-i),r-Math.floor(r));
};
const line=(a,x)=>{const c=col(x),i=Math.floor(c);return mix(a[i],a[i+1],c-i)};

// The authored triangles in quarter-metre bins: the exact outer face at any point, not a sampled one.
function exactFace(sheet){
  const p=sheet.geometry.attributes.position,I=sheet.geometry.index,bins=Array.from({length:W*H},()=>[]);
  for(let t=0;t<I.count;t+=3){
    const a=I.getX(t),b=I.getX(t+1),c=I.getX(t+2),az=p.getZ(a),bz=p.getZ(b),cz=p.getZ(c);
    if(Math.min(az,bz,cz)>-109.5)continue;
    const ax=p.getX(a),ay=p.getY(a),bx=p.getX(b),by=p.getY(b),cx=p.getX(c),cy=p.getY(c),area=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
    if(Math.abs(area)<1e-9)continue;
    const T=[ax,ay,az,bx-ax,by-ay,bz-az,cx-ax,cy-ay,cz-az,area];
    const i0=Math.max(0,Math.floor((Math.min(ax,bx,cx)-X)/STEP)),i1=Math.min(W-1,Math.floor((Math.max(ax,bx,cx)-X)/STEP));
    const j0=Math.max(0,Math.floor((Math.min(ay,by,cy)-Y)/STEP)),j1=Math.min(H-1,Math.floor((Math.max(ay,by,cy)-Y)/STEP));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)bins[j*W+i].push(T);
  }
  return (x,y)=>{
    const i=Math.floor((x-X)/STEP),j=Math.floor((y-Y)/STEP);let m=-999;if(i<0||j<0||i>=W||j>=H)return m;
    for(const [ax,ay,az,dx,dy,dz,ex,ey,ez,area] of bins[j*W+i]){
      const px=x-ax,py=y-ay,u=(px*ey-ex*py)/area,v=(dx*py-px*dy)/area;if(u<-1e-6||v<-1e-6||u+v>1+1e-6)continue;
      const z=az+u*dz+v*ez;if(z<-109.5&&z>-115&&z>m)m=z;
    }
    return m;
  };
}
// The sheet's own face, the furthest its shelves reach in each column, and where its crown rolls back.
function survey(sheet){
  const p=sheet.geometry.attributes.position,I=sheet.geometry.index,face=new Float32Array(W*H).fill(-999);
  for(let t=0;t<I.count;t+=3){
    const a=I.getX(t),b=I.getX(t+1),c=I.getX(t+2),az=p.getZ(a),bz=p.getZ(b),cz=p.getZ(c);
    if(Math.min(az,bz,cz)>-109.5)continue;
    const ax=(p.getX(a)-X)/STEP,ay=(p.getY(a)-Y)/STEP,bx=(p.getX(b)-X)/STEP,by=(p.getY(b)-Y)/STEP,cx=(p.getX(c)-X)/STEP,cy=(p.getY(c)-Y)/STEP;
    if(Math.max(ax,bx,cx)<0||Math.min(ax,bx,cx)>W)continue;
    const dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay,area=dx*ey-ex*dy;if(Math.abs(area)<1e-6)continue;
    const i1=Math.min(W-1,Math.max(ax,bx,cx)),j1=Math.min(H-1,Math.max(ay,by,cy));
    for(let j=Math.max(0,Math.ceil(Math.min(ay,by,cy)));j<=j1;j++)for(let i=Math.max(0,Math.ceil(Math.min(ax,bx,cx)));i<=i1;i++){
      const u=((i-ax)*ey-ex*(j-ay))/area,v=(dx*(j-ay)-(i-ax)*dy)/area;if(u<-1e-6||v<-1e-6||u+v>1+1e-6)continue;
      const z=az+u*(bz-az)+v*(cz-az);if(z<-109.5&&z>-115)face[j*W+i]=Math.max(face[j*W+i],z);
    }
  }
  const reach=new Float32Array(W).fill(-999),roll=new Float32Array(W),crest=new Float32Array(W);
  for(let i=0;i<W;i++)for(let j=10;j<40;j++)for(let k=-2;k<=2;k++)reach[i]=Math.max(reach[i],face[j*W+Math.max(0,Math.min(W-1,i+k))]);
  for(let i=0;i<W;i++){let j=H-1;while(j>30&&reach[i]-face[j*W+i]>.95)j--;roll[i]=Y+j*STEP}
  for(let i=0;i<W;i++){let sum=0;for(let k=-6;k<=6;k++)sum+=roll[Math.max(0,Math.min(W-1,i+k))];crest[i]=Math.min(roll[i]+.25,sum/13)}
  for(let i=0;i<W;i++){
    for(let j=1;j<H;j++)if(face[j*W+i]<-900)face[j*W+i]=face[(j-1)*W+i];
    for(let j=H-2;j>=0;j--)if(face[j*W+i]<-900)face[j*W+i]=face[(j+1)*W+i];
  }
  // The shelf lips fall between samples: seat the stone on the furthest neighbour.
  const seat=new Float32Array(W*H);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    let m=-999;for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++)m=Math.max(m,face[Math.max(0,Math.min(H-1,j+v))*W+Math.max(0,Math.min(W-1,i+u))]);
    seat[j*W+i]=Math.min(m,face[j*W+i]+.3);
  }
  return {face,seat,reach,crest};
}
// The nearest any reed, vine or cable comes to the sheet; no stone passes it.
function plantLine(live,face){
  const room=new Float32Array(W*H).fill(9);
  for(const name of ['Canopy_west','Planting_west','Canopy_feed_fig','Canopy_feed_rim','Fixed_line','Feed_line']){
    const p=live.getObjectByName(name)?.geometry?.attributes.position;
    if(p)for(let v=0;v<p.count;v++){
      const x=p.getX(v),y=p.getY(v),z=p.getZ(v);if(x<X||x>X+(W-1)*STEP||y<Y||y>33||z>-107.5)continue;
      const clear=z-grid(face,x,y);if(clear<.03||clear>1.8)continue;
      const c=(x-X)/STEP,r=(y-Y)/STEP;
      for(let j=Math.max(0,Math.ceil(r-1.6));j<=Math.min(H-1,r+1.6);j++)for(let i=Math.max(0,Math.ceil(c-1.6));i<=Math.min(W-1,c+1.6);i++)
        room[j*W+i]=Math.min(room[j*W+i],clear-.04);
    }
  }
  return room;
}

export async function pondNorthwest(live,slice){
  const sheet=live.getObjectByName('Scalloped_banks');if(!sheet)return null;
  const {face,seat,reach,crest}=survey(sheet);await slice('pondNorthwest survey');
  const plants=plantLine(live,face);await slice('pondNorthwest planting');
  const {stone,mesh,rand}=quarry();for(let i=0;i<211;i++)rand(); // its own run of sizes
  const ends=x=>smooth((x-FROM)/2.4)*smooth((TO-x)/2.4),top=x=>line(crest,x)-.1+.1*Math.sin(.8*x);
  // Each block beds on the lowest open seat, so joints and beds step and no course runs through.
  const cell=.5,n=Math.round((TO-FROM)/cell),bed=Array.from({length:n},(_,i)=>LOW+.3*(Math.floor(i/5)%2));
  let blocks=0;
  for(let guard=0;guard<200;guard++){
    let i=-1;for(let k=0;k<n;k++)if(bed[k]<top(FROM+(k+.5)*cell)-.4&&(i<0||bed[k]<bed[i]))i=k;
    if(i<0)break;
    const y=bed[i];let a=i,b=i+1;
    while(a>0&&Math.abs(bed[a-1]-y)<.42)a--;
    while(b<n&&Math.abs(bed[b]-y)<.42)b++;
    let size=Math.round((2.2+3.4*rand()**1.3)/cell);if(b-a-size<3)size=b-a>10?Math.ceil((b-a)/2):b-a;
    if(i-a<size&&(b-i>size||rand()<.5))b=a+size;else if(b-i<=size)a=b-size;else{a=Math.min(i,b-size);b=a+size}
    // Both open ends are toothed, not cut straight.
    const inset=()=>rand()<.65?Math.min(1.4*rand(),.4*(b-a)*cell):0,x0=FROM+a*cell+(a?0:inset()),x1=FROM+b*cell-(b<n?0:inset());
    const mid=(x0+x1)/2,len=x1-x0,rise=Math.min((rand()<.24?.55+.25*rand():1+1.05*rand())*(len<1.9?.85:1),Math.max(.4,top(mid)-y));
    for(let k=a;k<b;k++)bed[k]=y+rise;
    if(len<.8)continue;
    const out=.35+.85*rand(),back=-.8;
    stone(mid,y-.04,(out+back)/2,0,len*1.13+.1,rise*1.08+.06,out-back,true);blocks++;
  }
  await slice('pondNorthwest blocks');
  const exact=exactFace(sheet),shelf=new Float32Array(W).fill(-999);
  for(let i=0;i<W;i++)for(let y=22.5;y<30;y+=.05)shelf[i]=Math.max(shelf[i],exact(X+i*STEP+1e-4,y));
  const {reachable,open,skin,lip}=NORTHWEST;
  // The furthest out any stone may stand. Past the crown there is no sheet to measure, so the last one below counts.
  const limit=(x,y)=>{
    let f=exact(x,y);if(f<-900)f=grid(face,x,y);
    const h=smooth((y-reachable)/(open-reachable))*ends(x);return f+skin+h*Math.max(0,line(shelf,x)+lip-f-skin);
  };
  await slice('pondNorthwest envelope');
  const o=mesh('Battery Pond · north-west sandstone',live),g=o.geometry,p=g.attributes.position,buried=new Uint8Array(p.count);
  for(let v=0;v<p.count;v++){
    const x=p.getX(v),y=p.getY(v),out=p.getZ(v),f=grid(face,x,y),e=ends(x),high=smooth((y-reachable)/(open-reachable))*e;
    // Rounded fronts end at the envelope; the joints between them run back towards the sheet.
    const L=limit(x,y)-f,room=mix(.12,.5,high),base=L-room,cap=Math.max(.02,grid(plants,x,y));
    let d=out>0?L-room*Math.exp(-1.6*out/room):base*(base>0?Math.max(0,1+out/.7):1)+out;
    d-=.3*(1-e); // the ends sink into the plain sheet
    if(d>0)d=(d**-4+cap**-4)**-.25;
    buried[v]=d<-.1;p.setZ(v,f+d);
  }
  const keep=[],ix=g.index;
  for(let t=0;t<ix.count;t+=3){const a=ix.getX(t),b=ix.getX(t+1),c=ix.getX(t+2);if(!(buried[a]&&buried[b]&&buried[c]))keep.push(a,b,c)}
  await slice('pondNorthwest fitting');
  // A flat triangle can bridge a hollow that its corners respect. Pull it back until its inside is within the envelope too.
  const N=6,mark=[];for(let i=0;i<=N;i++)for(let j=0;j<=N-i;j++)mark.push([i/N,j/N,1-(i+j)/N]);
  const caps=new Map(),near=[];
  for(let t=0;t<keep.length;t+=3){const [a,b,c]=[keep[t],keep[t+1],keep[t+2]];
    near.push(mark.map(([u,v,w])=>limit(u*p.getX(a)+v*p.getX(b)+w*p.getX(c),u*p.getY(a)+v*p.getY(b)+w*p.getY(c))-.002));
    if(t%6000===0)await slice('pondNorthwest clearance');}
  for(let pass=0;pass<4;pass++){
    caps.clear();
    for(let t=0;t<keep.length;t+=3){
      const q=[keep[t],keep[t+1],keep[t+2]],[za,zb,zc]=q.map(i=>p.getZ(i)),L=near[t/3];let over=0;
      for(let k=0;k<mark.length;k++)over=Math.max(over,mark[k][0]*za+mark[k][1]*zb+mark[k][2]*zc-L[k]);
      if(over>0)for(const i of q)caps.set(i,Math.max(caps.get(i)??0,over));
    }
    if(!caps.size)break;
    for(const [i,over] of caps)p.setZ(i,p.getZ(i)-over);
    await slice('pondNorthwest clearance');
  }
  g.setIndex(keep);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  // The authored wall casts no shadow on the water, so neither does its facing.
  o.castShadow=false;
  if(o.geometry.index?.count===9483){o.userData.exactTight1216=o.name;tightStaticFrustum(o);}
  o.userData.pondNorthwest={blocks,triangles:keep.length/3,crest:[Math.min(...crest),Math.max(...crest)]};
  return o;
}
