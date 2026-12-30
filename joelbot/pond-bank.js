import {quarry} from './pond-entrance.js?v=0.1513.0-dev';
// Battery Pond north bank. The authored Scalloped_banks face is one smooth sheet with a full-width
// wavy shelf. Set separate bedded blocks into that sheet: they lap one another, step back towards the
// crown and break the bed lines. Art only; the pond's collision and the authored GLB are unchanged.
const mix=(a,b,t)=>a+(b-a)*t,clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const FROM=-84.3,TO=-50.5,BACK=-115.1;

// The old shelves reach as far out as the new blocks and cut through them as flat wedges. Ease that
// covered strip of the sheet back behind the joints. No triangle is removed, so it stays closed.
// This runs in the install callback, before the first upload, so no version bump is needed. The moved
// bytes are the ones pondSpineOccluders certifies: change this and rerun qa/certify.mjs for its hash.
export function recess(sheet,start=0,end=sheet.geometry.attributes.position.count){
  const p=sheet.geometry.attributes.position,n=sheet.geometry.attributes.normal;
  for(let i=start;i<Math.min(p.count,end);i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    // The shelf projects beyond the return. Round its hard lighting seam
    // between beds without moving the certified face or its crest.
    if(x>TO&&x< -40.5&&z< -105&&z> -113&&Math.abs(y-26.2)<.001&&i+1<p.count&&
       p.getX(i+1)===x&&p.getY(i+1)===y&&p.getZ(i+1)===z){
      const a=n.getX(i)+n.getX(i+1),b=n.getY(i)+n.getY(i+1),c=n.getZ(i)+n.getZ(i+1),l=Math.hypot(a,b,c);
      if(l>0){n.setXYZ(i,a/l,b/l,c/l);n.setXYZ(i+1,a/l,b/l,c/l)}
    }
    if(x<FROM||x>TO||y<22.5||y>30||z<-113.75||z>-112)continue;
    const t=smooth(Math.min(x-FROM,TO-x)/2);
    p.setZ(i,mix(z,-113.75,t));
    if(y<29.7){
      const a=mix(n.getX(i),0,t),b=mix(n.getY(i),0,t),c=mix(n.getZ(i),1,t),l=Math.hypot(a,b,c)||1;
      n.setXYZ(i,a/l,b/l,c/l);
    }
  }
}

// The spine face round the shaft-side net. Read off the authored sheet every metre from z=-114, as
// metres east of x=-80: the sheet at five heights, then the furthest it reaches at any height.
// The sheet itself stays as authored: works-occlusion.js certifies those bytes.
const SPINE=[
  [24,-6.7,-6.4,-6.3,-6.5,-6.8,-7.1,-7.1,-6.9,-6.4,-5.8,-5.3,-5,-5.1,-5.2,-5.3,-5.5,-5.7,-5.9,-6.3,-6.6,-6.9,-7.1,-7.2,-7.2,-7.2,-7.2],
  [25.5,-6.6,-6.3,-6.1,-6.1,-6.3,-6.5,-6.5,-6.5,-6.2,-5.7,-5.4,-5.2,-5.1,-5.2,-5.3,-5.4,-5.5,-5.6,-5.9,-6.3,-6.6,-6.9,-7,-7,-7,-7],
  [28,-7.5,-7.2,-6.9,-6.9,-7.1,-7.3,-7.2,-7.1,-6.6,-6.1,-5.7,-5.5,-5.3,-5.5,-5.6,-5.7,-5.7,-5.8,-6.2,-6.7,-7.2,-7.6,-7.7,-7.7,-7.5,-7.5],
  [31,-7.3,-7,-6.9,-7,-7.3,-7.6,-7.6,-7.3,-6.8,-6.2,-5.7,-5.4,-5.8,-6,-6.2,-6.4,-6.6,-6.7,-6.6,-7,-7.4,-7.7,-7.8,-7.8,-7.7,-7.7],
  [33,-7.6,-7.3,-7.1,-7.2,-7.5,-7.7,-7.7,-7.5,-7,-6.6,-6.2,-5.9,-5.9,-6,-6.3,-6.5,-6.7,-6.9,-7.1,-7.4,-7.6,-7.7,-7.9,-7.8,-7.8,-7.9]];
const REACH=[0,-6.4,-6.2,-6.1,-6.1,-6.3,-6.5,-6.5,-6.5,-6.2,-5.6,-5.1,-4.8,-4.8,-5,-5.2,-5.2,-5.3,-5.3,-5.7,-6.3,-6.6,-6.9,-7,-6.9,-6.9,-7];
const along=(row,z)=>{const t=Math.max(0,Math.min(24.999,z+114)),i=Math.floor(t);return mix(row[i+1],row[i+2],t-i)};
const sheetAt=(y,z)=>{
  let i=1;while(i<SPINE.length-1&&SPINE[i][0]<y)i++;
  const a=SPINE[i-1],b=SPINE[i];return mix(along(a,z),along(b,z),clamp((y-a[0])/(b[0]-a[0])));
};
// The netted opening, with its authored lip. No block may enter it.
const ARCH={z0:-102.72,z1:-95.95,top:26.6};

// The north ledges turn round the last shoal. Stations ~1.3 m apart on
// the inside of the bend, from the overlap to the reeds on the east wall.
const TURN=[[-52.30,-112.91],[-50.94,-112.96],[-49.55,-113],[-48.19,-112.98],[-46.90,-112.84],
  [-45.60,-112.50],[-44.47,-111.85],[-43.50,-110.98],[-42.67,-110],[-41.97,-108.95],
  [-41.41,-107.78],[-41.03,-106.52],[-40.69,-105.28],[-40.36,-104.04],[-40.08,-102.80],
  [-39.88,-101.55],[-39.81,-100.26],[-39.88,-98.94]];
// One quarry block has eight rings and two cap centres.
const blockSize=(l,d)=>8*Math.max(16,Math.min(34,2*Math.round((l+d)/.56)))+2;
function turnBlocks(stone){
  let count=0;
  // Start, end, foot, rise and setback. The low feet step over the reeds.
  // Thicker beds straddle the shelf, thinning into the existing east face.
  for(const [a,b,y,h,back] of [
    [1.7,6.1,22.16,1.83,.14],[3.8,7.4,23.65,1.16,.04],[6.6,10.9,24.02,1.55,.01],
    [10.1,13.4,23.67,1.67,.05],[12.8,17.7,23.85,1.12,.02],[17.1,19.7,24.3,1.32,.14],
    [1.6,4.6,23.66,1.27,.13],[3.3,7.9,24.64,1.85,.03],[7.4,10.2,25.39,1.37,.11],
    [9.8,14.5,25.02,1.81,.02],[14.1,17.6,24.78,2.23,.09],[16.9,20.6,25.65,.79,.02],
    [1.8,5.2,26.15,1.33,.08],[4.4,8.8,26.39,1.8,.02],[8.1,11.5,26.51,1.19,.08],
    [10.8,15.7,26.54,1.57,.21],[15.3,19.6,26.84,1.07,.32],[18.3,21.3,26.31,.65,.16],
    [.9,4.4,27.16,1.78,.21],[3.6,6.5,27.99,1.13,.08],[6,10.1,27.71,1.57,.04],
    [9.6,12.8,27.49,1.17,.18],[12.2,16.6,27.85,.56,.48],[2.8,7.7,28.86,.84,.26]
  ]){
    const d=y>26?1.8:1.32;
    stone((a+b)/2,y,-d/2-back,0,b-a,h,d,true);
    count+=blockSize(b-a,d);
  }
  return count;
}

// Lay the blocks in a straightened wall (x=0 is the sheet); fitSpine bends them onto the real one.
async function spineBlocks(stone,rand,work){
  let vertices=0;const over=[];
  const lay=(z,y,len,tall,front,arch=false)=>{
    const back=-.7,d=front-back;
    stone((front+back)/2,y,z,Math.PI/2,len,tall,d,true);
    const n=blockSize(len,d);
    vertices+=n;over.push([n,arch]);
  };
  // Broken voussoirs over the lip, then heavy blocks in front of the old brow slab.
  for(const [z,y,len,tall,front] of [
    [-103.5,26.25,3.2,2.05,1.5],[-100.75,26.75,3.5,1.55,1.9],[-98.25,26.7,2.7,1.95,1.6],[-95.7,26.15,3.3,2.2,1.9],
    [-102.75,28.05,3.5,2.5,2.2],[-99.9,28.1,3.9,1.75,1.9],[-99.3,29.55,3.7,1.15,2.3],[-96.75,28.4,3.6,2.05,2]])
    lay(z,y,len,tall,front,true);
  for(let y=20.7,k=0;y<32.2;k++){
    const thin=k%3===1,rise=thin?.6+.25*rand():1.2+.75*rand();
    const mid=y+rise/2,low=mid<26.3,gap=low?[ARCH.z0+.1,ARCH.z1-.1]:mid<30.2?[-104.4,-94.9]:null;
    const end=-90.6-1.8*rand();
    for(const [from,to] of gap?[[-112.6,gap[0]],[gap[1],end]]:[[-112.6,end]]){
      let z=from-(from<-112?.9*rand():0);
      while(z<to-.3){
        if(work.needed())await work("north spine blocks");
        let len=2.6+3.4*rand()**1.3;
        if(to-z-len<1.5)len=to-z;
        const c=z+len/2,room=32.35+.45*Math.sin(.6*c)-y;
        if(room>.5){
          const tall=Math.min(rise*(1.1+.12*rand())*(!thin&&rand()<.2?1.5:1),room+.2,low&&Math.abs(c+99.3)<6?27.3-y:9);
          lay(c,y+(rand()-.5)*.3,len*1.2,tall*1.06,(.5+.85*rand())*(c>-93?.75:1));
        }
        z+=len;
      }
    }
    y+=rise;
  }
  // Append last so the seeded cuts and colours of every earlier stone stay fixed.
  return {vertices:vertices+turnBlocks(stone),over};
}
// How far the rock may stand out before it would swallow a vine that hangs against the sheet.
async function vineRoom(live,work){
  const Z=-113.5,Y=21,W=49,H=27,room=new Float32Array(W*H).fill(9);
  for(const name of ['Canopy_east','Planting_east']){
    const p=live.getObjectByName?.(name)?.geometry.attributes.position;
    if(p)for(let i=0;i<p.count;i++){
      if(i%2048===0&&work.needed())await work("north vines");
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      if(x>-84||x<-88.5||y<Y||y>34||z<Z||z>-89.5)continue;
      const clear=x+80-sheetAt(y,z);
      if(clear<.03||clear>1.4)continue;
      const c=(z-Z)*2,r=(y-Y)*2;
      for(let j=Math.max(0,Math.ceil(r-1.2));j<=Math.min(H-1,r+1.2);j++)
        for(let k=Math.max(0,Math.ceil(c-1.2));k<=Math.min(W-1,c+1.2);k++)
          room[j*W+k]=Math.min(room[j*W+k],clear-.03);
    }
  }
  return (y,z)=>{
    const c=Math.max(0,Math.min(W-1.001,(z-Z)*2)),r=Math.max(0,Math.min(H-1.001,(y-Y)*2)),k=Math.floor(c),j=Math.floor(r);
    const q=j*W+k;
    return mix(mix(Math.min(1.2,room[q]),Math.min(1.2,room[q+1]),c-k),mix(Math.min(1.2,room[q+W]),Math.min(1.2,room[q+W+1]),c-k),r-j);
  };
}
async function fitSpine(g,{vertices,over},vines,work){
  const p=g.attributes.position,first=p.count-vertices,ids=[],buried=new Uint8Array(p.count);
  let v=first;
  for(const [n,arch] of over)for(const end=v+n;v<end;v++){
    if(v%1024===0&&work.needed())await work("north fitting");
    const x=p.getX(v);let y=p.getY(v),z=p.getZ(v);
    buried[v]=x<-.12;
    if(y<ARCH.top&&z>ARCH.z0&&z<ARCH.z1){
      if(arch)y=ARCH.top;else z=z<(ARCH.z0+ARCH.z1)/2?ARCH.z0:ARCH.z1;
    }
    const sheet=sheetAt(y,z);
    // Almost flush where a swimmer can touch it; full relief only well overhead.
    // The south end eases back into the sheet, and the vines keep their hanging room.
    const room=Math.max(.05,Math.min(vines(y,z),
      mix(.14,Math.max(.16,along(REACH,z)+.16-sheet),smooth((y-23.4)/2))*smooth((-90.4-z)/4.5)));
    p.setXYZ(v,-80+sheet+(x>0?room*(1-Math.exp(-1.6*x/room)):x),y,z);
  }
  // Bend the remaining stones along the return. Keep the closed sheet and
  // its lip intact, with the rounded fronts set back inside the bank.
  for(;v<p.count;v++){
    if(v%1024===0&&work.needed())await work("north return");
    const s=p.getX(v)/1.3,i=Math.floor(s),t=s-i,a=TURN[i],b=TURN[i+1];
    const prev=TURN[i-1]||a,next=TURN[i+2]||b;
    const dx=mix(b[0]-prev[0],next[0]-a[0],t),dz=mix(b[1]-prev[1],next[1]-a[1],t);
    const y=p.getY(v),inset=Math.max(.065,.07-p.getZ(v)),r=inset/Math.hypot(dx,dz);
    // The sheet recedes further behind the top course and the north toe.
    const back=y>26.7?(s>7.5?1.08:.92):s<5?.76:.56;
    buried[v]=inset>back;
    p.setXYZ(v,mix(a[0],b[0],t)+dz*r,y,mix(a[1],b[1],t)-dx*r);
  }
  for(let t=0;t<g.index.count;t++){if(t%3072===0&&work.needed())await work("north indices");if(g.index.getX(t)>=first)ids.push(g.index.getX(t))}
  // Only the new blocks need new normals; the north bank keeps its own.
  // Only positions are read by computeVertexNormals; keep the original
  // immutable position attribute and allocate a scratch normal/index only.
  // No copying the large colour, position and index buffers just for the fit.
  const fit=new g.constructor();fit.setAttribute('position',p);fit.setIndex(ids);fit.computeVertexNormals();
  const a=fit.attributes.normal,n=g.attributes.normal;
  for(let i=first;i<p.count;i++)n.setXYZ(i,a.getX(i),a.getY(i),a.getZ(i));
  if(work.needed())await work('north fitted normals');
  fit.deleteAttribute('position');fit.dispose();g.boundingBox=g.boundingSphere=null;
  return {first,sunk:q=>q.every(i=>buried[i])};
}

export async function pondBank(live,slice){
  let budget=performance.now();const work=async name=>{await slice(name);budget=performance.now()};work.needed=()=>performance.now()-budget>=5;
  const sheet=live.getObjectByName?.('Scalloped_banks');
  if(sheet)for(let i=0,count=sheet.geometry.attributes.position.count;i<count;i+=2048){recess(sheet,i,i+2048);if(work.needed())await work("north sheet recess")}
  const {stone,mesh,rand}=quarry();
  // Slow swells, so the face has bays and noses instead of one plane.
  const swell=x=>.24*Math.sin(.43*x+.8)+.13*Math.sin(1.07*x-.6);
  const crest=x=>30.95+.5*Math.sin(.37*x+1.2)+.28*Math.sin(.93*x);
  // At the water the stone stays inside the old shoreline; above head height it may stand proud.
  const face=(x,y)=>mix(-112.98,-112.42,smooth((y-22.6)/2.6))-.75*smooth((y-28.2)/2.6)+swell(x)*mix(.3,1,smooth((y-22.6)/2.6));
  for(let y=20.9,k=0;y<31;k++){
    // Thin ledges between the heavy beds.
    const thin=k%3===1,rise=thin?.42+.2*rand():.85+.8*rand();
    let x=FROM-(k%2?1.1:0)-.8*rand();
    while(x<TO){
      if(work.needed())await work("north blocks");
      const len=2.3+3.6*rand()**1.4,cx=x+len/2,room=crest(cx)-y;
      if(room>.4){
        const ends=smooth(Math.min(cx-FROM+1,TO+1-cx)/3);
        // A few blocks stand through two courses.
        const tall=Math.min(rise*(1.1+.14*rand())*(!thin&&rand()<.24?1.75:1),room+.2);
        const front=face(cx,y+tall/2)+(y>23.4?.42:.12)*(rand()-.5)-.8*(1-ends);
        stone(cx,y+(rand()-.5)*(thin?.14:.3),(front+BACK)/2,(rand()-.5)*.07,len*1.2,tall*1.07,front-BACK,true);
      }
      x+=len;
    }
    y+=rise;
  }
  const spine=await spineBlocks(stone,rand,work);if(work.needed())await work("north spine blocks");
  const bank=mesh('Battery Pond · north bank sandstone',live),g=bank.geometry,p=g.attributes.position,keep=[];if(work.needed())await work('north mesh');
  const vines=await vineRoom(live,work),{first,sunk}=await fitSpine(g,spine,vines,work);
  // Faces in or behind the authored sheet are dropped; that sheet stays closed behind every joint.
  const ix=g.index;
  for(let t=0;t<ix.count;t+=3){
    if(t%3072===0&&work.needed())await work("north triangles");
    const a=ix.getX(t),b=ix.getX(t+1),c=ix.getX(t+2);
    if(a<first){
      if(!(((0+p.getZ(a))+p.getZ(b)+p.getZ(c))/3<-113.55&&p.getY(a)<29.7&&p.getY(b)<29.7&&p.getY(c)<29.7))keep.push(a,b,c);
    }else if(!sunk([a,b,c]))keep.push(a,b,c);
  }
  g.setIndex(keep);
  bank.userData.spineFirst=first;
  // The authored spine casts no shadow on the water, so neither do its new blocks.
  const north=keep.findIndex(i=>i>=first);
  bank.onBeforeShadow=()=>g.setDrawRange(0,north);
  bank.onAfterShadow=()=>g.setDrawRange(0,Infinity);
  return bank;
}
