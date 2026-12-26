import * as T from './vendor/three.module.min.js';

// The guest-side rock beside the Service & Staff bay (x -88..-83, z -7). The
// swept cliff gave it five metre-wide columns, flat end caps and an open notch
// where it met the east face. This sheet keeps that section's volume, its jamb
// edge and its crest, beds it in uneven courses, and rolls it round the corner
// until it runs out beneath the east face. Scenery only: no collision here.
const WEST=-88,FACE=-7,BASE=8;
const clamp=T.MathUtils.clamp,ease=T.MathUtils.smoothstep,mix=T.MathUtils.lerp;
const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
function noise(x,y){
  const a=Math.floor(x),b=Math.floor(y),u=ease(x-a,0,1),v=ease(y-b,0,1);
  return mix(mix(hash(a,b),hash(a+1,b),u),mix(hash(a,b+1),hash(a+1,b+1),u),v)*2-1;
}
// Mean height, dip, sway, phase and depth of the joint under each bed.
const JOINTS=[
  [1.18,.05,.2,.6,.2],[2.02,-.13,.26,2.9,.13],[3.62,.09,.33,4.4,.25],
  [4.72,-.07,.24,1.3,.15],[6.7,.1,.34,5.5,.22],[8.9,-.06,.3,3.4,.2]
];
// Upright breaks: bed, distance along the face, lean, depth.
const BREAKS=[[0,1.5,.2,.1],[0,4.35,-.3,.13],[1,3.05,.35,.09],[2,2.25,-.42,.14],[2,5.3,.25,.1],
  [3,3.75,.3,.11],[4,1.25,.35,.1],[4,4.5,-.5,.13],[5,2.8,.4,.12]];
const STEPS=[0,.07,.21,.47,.76,.93];
const FRONT=31,TURN=8,TUCK=2,ARC=4.4; // front columns, corner columns, buried columns

// The planted lump that used to be stuck on the face, as [height, girth] of its
// swept section. It is now a swelling in the beds, still carrying its planting.
const CROWN={x:-84.67,y:12.36,z:-6.98,rx:1.81,ry:1.62,rz:1.05};
const GIRTH=[[-1.25,0],[-1,.34],[-.66,.8],[-.2,.95],[.22,1],[.7,.88],[.96,.62],[1.06,0]];
function crown(x,y){
  const h=(y-CROWN.y)/CROWN.ry;
  let i=1;if(h<=GIRTH[0][0]||h>=GIRTH.at(-1)[0])return -1;
  while(GIRTH[i][0]<h)i++;
  const [a,k]=GIRTH[i-1],[b,l]=GIRTH[i],girth=.96*mix(k,l,ease(h,a,b));
  const q=(x-CROWN.x-CROWN.rx*h*.08)/(CROWN.rx*girth+1e-4);
  return Math.abs(q)>=1?-1:CROWN.z-FACE+CROWN.rz*girth*Math.sqrt(1-q*q);
}
const swell=(a,b,k)=>{const h=Math.max(0,k-Math.abs(a-b))/k;return Math.max(a,b)+h*h*k*.25};

export function staffRock(rows,cutZ){
  const cols=rows.map(c=>({t:c[0].x-WEST,p:c.map(q=>[q.y,q.z-FACE])}));
  const along=(c,y)=>{
    let j=1;while(j<c.p.length-1&&c.p[j][0]<y)j++;
    const [a,d]=c.p[j-1],[b,e]=c.p[j];
    return mix(d,e,clamp((y-a)/(b-a||1),0,1));
  };
  const between=(t,f)=>{
    let i=1;while(i<cols.length-1&&cols[i].t<t)i++;
    const a=cols[i-1],b=cols[i];
    return mix(f(a),f(b),clamp((t-a.t)/(b.t-a.t),0,1));
  };
  const old=(t,y)=>between(t,c=>along(c,y));
  const top=t=>between(t,c=>c.p.at(-1)[0]);
  const broad=(t,y)=>{
    let sum=0,all=0;
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
      const w=Math.exp(-(i*i+j*j)/3);
      sum+=w*old(clamp(t+i*.34,0,5),clamp(y+j*.42,BASE+.55,18.6));all+=w;
    }
    return sum/all;
  };
  const joint=(j,s,t)=>{
    if(j===0)return BASE-.06;
    if(j>JOINTS.length)return top(t);
    const [h,dip,sway,phase]=JOINTS[j-1];
    return BASE+h+dip*(s-2.8)+sway*(.62*Math.sin(s*.93+phase)+.38*Math.sin(s*2.17+phase*2.3))+.07*noise(s*2.6,j*9);
  };
  const beds=JOINTS.length+1,high=beds*STEPS.length+1,wide=FRONT+TURN+TUCK+1;
  const P=[],C=[],tint=new T.Color(),shade=new T.Color(),pale=new T.Color();
  for(let i=0;i<wide;i++){
    // Run along the front, round the shoulder, then dive under the east face.
    const turn=clamp((i-FRONT)/TURN,0,1),tuck=Math.max(0,i-FRONT-TURN)/TUCK;
    const s=i<=FRONT?ARC*i/FRONT:ARC+1.25*turn+.9*tuck,t=Math.min(s,4.62),angle=turn*Math.PI/2;
    const free=ease(s,.05,.75);
    for(let r=0;r<high;r++){
      const j=Math.min(beds-1,Math.floor(r/STEPS.length)),f=r===high-1?1:STEPS[r%STEPS.length];
      const lo=joint(j,s,t),hi=Math.max(lo+.3,joint(j+1,s,t)),y=mix(lo,hi,f);
      const under=j?JOINTS[j-1][4]:.07,over=j<beds-1?JOINTS[j][4]:0;
      // Joints open and close along their length, so some beds nearly fuse.
      const open=k=>.38+.62*ease(noise(s*.72+k*5.3,k*3.1),-.55,.5);
      const seam=1.4*under*open(j)*Math.exp(-f*(hi-lo)/.13)+over*open(j+1)*Math.exp(-(1-f)*(hi-lo)/.075);
      let crack=0;
      for(const [bed,at,lean,deep] of BREAKS)if(bed===j){
        const q=(s-at-lean*(f-.5)-.05*Math.sin(y*5))/.13;
        crack+=deep*Math.exp(-q*q)*Math.sin(Math.PI*clamp(f*1.1,0,1))**.5;
      }
      const belly=.09*Math.sin(Math.PI*f**1.25),step=.11*Math.sin(j*2.4+s*.55);
      const wear=.075*noise(s*.95+j*3.7,y*.8)+.032*noise(s*2.5,y*2.2+j);
      const relief=belly+step+wear-seam-crack-.07;
      const crest=ease(y,16.2,18.2),face0=old(t,Math.max(y,BASE+.55));
      const lump=i>FRONT?-1:crown(WEST+s,y),was=Math.max(face0,lump);
      let d=mix(face0,broad(t,y)+relief,free*(1-crest));
      if(lump>-1)d=swell(d,lump+.8*relief,.3);
      d=Math.min(d,was+.09);                       // never outside the approved face
      d=Math.max(d,Math.min(was,.13));             // nor through the core behind it
      if(r===high-1)d=-.18;
      let x=WEST+s,z=FACE+d;
      if(i>FRONT){
        const reach=.94+.55*relief*(1-crest);
        x=WEST+ARC+reach*Math.sin(angle)-.5*tuck;
        z=FACE-.08+(d+.08)*Math.cos(angle)-.95*tuck;
      }
      const p=new T.Vector3(x,y,z);p.z=cutZ(p);P.push(p);
      const bed=.5+.5*Math.sin(j*2.1+.7);
      tint.setHex(0xc57c49).lerp(pale.setHex(0xefb47a),clamp(.2+.4*bed+.3*f+.25*noise(s*.8,y*.9+7),0,1));
      tint.lerp(shade.setHex(0x6f3f27),clamp((seam+crack)*3.6,0,.85));
      if(!j)tint.multiplyScalar(mix(.84,1,f));     // a little splash dust at the paving
      C.push([tint.r,tint.g,tint.b]);
    }
  }
  const N=P.map(()=>new T.Vector3()),I=[],e=new T.Vector3(),g=new T.Vector3();
  const face=(a,b,c)=>{
    e.subVectors(P[b],P[a]);g.subVectors(P[c],P[a]);e.cross(g);
    if(e.lengthSq()<1e-12)return;
    I.push(a,b,c);for(const k of [a,b,c])N[k].add(e);
  };
  for(let i=1;i<wide;i++)for(let r=0;r<high-1;r++){
    const a=(i-1)*high+r,b=a+high;
    if((i+r)%2){face(a,b,b+1);face(a,b+1,a+1)}
    else{face(a,b,a+1);face(b,b+1,a+1)}
  }
  // Close the edge behind the bay's steel jamb, as the old cap did.
  for(let r=0;r<high-1;r++){
    const n=P.length;
    for(const q of [P[r],P[r+1]]){const p=new T.Vector3(WEST,q.y,FACE-.13);p.z=cutZ(p);P.push(p.clone(),q.clone());}
    for(let k=0;k<4;k++){N.push(new T.Vector3());C.push([.38,.16,.07])}
    face(n,n+1,n+3);face(n,n+3,n+2);
  }
  for(const n of N)n.normalize();
  const position=[],normal=[],color=[];
  for(const k of I){position.push(...P[k].toArray());normal.push(...N[k].toArray());color.push(...C[k])}
  return {position,normal,color};
}
