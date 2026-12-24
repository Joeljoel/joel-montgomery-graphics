import {quarry} from './pond-entrance.js?v=0.866.0-dev';
// Battery Pond north bank. The authored Scalloped_banks face is one smooth sheet with a full-width
// wavy shelf. Set separate bedded blocks into that sheet: they lap one another, step back towards the
// crown and break the bed lines. Art only; the pond's collision and the authored GLB are unchanged.
const mix=(a,b,t)=>a+(b-a)*t,clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const FROM=-84.3,TO=-50.5,BACK=-115.1;

// The old shelves reach as far out as the new blocks and cut through them as flat wedges. Ease that
// covered strip of the sheet back behind the joints. No triangle is removed, so it stays closed.
// This runs in the install callback, before the first upload, so no version bump is needed. The moved
// bytes are the ones pondSpineOccluders certifies: change this and rerun qa/certify.mjs for its hash.
export function recess(sheet){
  const p=sheet.geometry.attributes.position,n=sheet.geometry.attributes.normal;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    if(x<FROM||x>TO||y<22.5||y>30||z<-113.75||z>-112)continue;
    const t=smooth(Math.min(x-FROM,TO-x)/2);
    p.setZ(i,mix(z,-113.75,t));
    if(y<29.7){
      const a=mix(n.getX(i),0,t),b=mix(n.getY(i),0,t),c=mix(n.getZ(i),1,t),l=Math.hypot(a,b,c)||1;
      n.setXYZ(i,a/l,b/l,c/l);
    }
  }
}

export function pondBank(live){
  const sheet=live.getObjectByName?.('Scalloped_banks');
  if(sheet)recess(sheet);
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
  const bank=mesh('Battery Pond · north bank sandstone',live),g=bank.geometry,p=g.attributes.position,keep=[];
  // Faces in or behind the authored sheet are dropped; that sheet stays closed behind every joint.
  const buried=q=>q.reduce((s,i)=>s+p.getZ(i),0)/3<-113.55&&q.every(i=>p.getY(i)<29.7);
  for(let t=0;t<g.index.count;t+=3){
    const q=[0,1,2].map(k=>g.index.getX(t+k));
    if(!buried(q))keep.push(...q);
  }
  g.setIndex(keep);
  return bank;
}
