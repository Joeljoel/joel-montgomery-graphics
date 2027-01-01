// Fixed steelwork on the wall around the Battery Pond lift. A channel ties
// each rear lift post to the wall and carries the louvre's cowl on two
// straps. It joins the existing wall draw, with no new collision.
import * as T from './vendor/three.module.min.js';

const teal=[0x238886,.02,.39],shade=[0x206d6e,.02,.5],navy=[0x203952,.03,.55],
  cream=[0xffefd3,.06,.44],zinc=[0x8799a3,.68,.38],bolt=[0x9a8673,.56,.43];

// u runs out from the lift centreline, y is up and z leaves the wall face.
// Recess wall-mounted returns into the -0.012 joint bed as well as the
// 0.05 precast faces and the 0.08 enamel band.
const seat=-.025;
export function liftFacade(centre,face,side){
  const p=[],n=[],uv=[],c=[],mr=[],ix=[],colour=new T.Color();
  let metal,rough;
  function paint([hex,m,r]){colour.setHex(hex);metal=Math.round(255*m);rough=Math.round(255*r)}
  function vertex(u,y,z,a,b,d){
    const x=centre+side*u;
    p.push(x,y,face+z);n.push(side*a,b,d);uv.push(x/4,y/4+z/8);
    c.push(colour.r,colour.g,colour.b);mr.push(metal,rough);
    return p.length/3-1;
  }
  const tri=(a,b,d)=>ix.push(a,side>0?b:d,side>0?d:b);

  // Rounded rectangle about (u,y). Profile entries are [corner radius, z,
  // normal angle], from the wall outwards. du and dy place the corners.
  function roll(mat,u,y,du,dy,profile,steps,cap=false){
    paint(mat);
    const start=p.length/3,rows=profile.length;
    let count=0;
    for(let i=0;i<4*(steps+1);i++){
      const q=Math.floor(i/(steps+1)),t=(q+i%(steps+1)/steps)*Math.PI/2;
      if(!dy&&q%2===0&&i%(steps+1)===0)continue; // a round end has no side edge
      count++;
      const a=Math.cos(t),b=Math.sin(t),x=q===0||q===3?du:-du,v=q<2?dy:-dy;
      for(const [r,z,angle] of profile){
        const k=angle*Math.PI/180,l=Math.cos(k);
        vertex(u+x+r*a,y+v+r*b,z,l*a,l*b,Math.sin(k));
      }
    }
    for(let i=0;i<count;i++)for(let j=1;j<rows;j++){
      const a=start+i*rows+j-1,b=start+(i+1)%count*rows+j-1;
      tri(a,b,b+1);tri(a,b+1,a+1);
    }
    if(cap){
      const z=profile[rows-1][1],middle=vertex(u,y,z,0,0,1);
      for(let i=0;i<count;i++)tri(middle,start+(i+1)*rows-1,start+((i+1)%count+1)*rows-1);
    }
  }
  function plate(mat,u,y,w,h,r,z,bevel,steps=3){
    roll(mat,u,y,w/2-r,h/2-r,[[r,seat,0],[r,z-bevel,0],[r-.3*bevel,z-.3*bevel,45],[r-bevel,z,90]],steps,true);
  }
  // Flat-sided heads, matching the hexes already on the precast panels.
  function hex(u,y,z){
    paint(bolt);
    const r=.048,at=i=>[u+r*Math.cos(i*Math.PI/3),y+r*Math.sin(i*Math.PI/3)];
    for(let i=0;i<6;i++){
      const [a,b]=at(i),[d,e]=at(i+1),t=(i+.5)*Math.PI/3,l=Math.cos(t),m=Math.sin(t);
      const k=vertex(a,b,z-.01,l,m,0);
      vertex(d,e,z-.01,l,m,0);vertex(d,e,z+.032,l,m,0);vertex(a,b,z+.032,l,m,0);
      tri(k,k+1,k+2);tri(k,k+2,k+3);
    }
    const top=p.length/3;
    for(let i=0;i<6;i++)vertex(...at(i),z+.032,0,0,1);
    for(let i=1;i<5;i++)tri(top,top+i,top+i+1);
  }

  // Open channel. The existing lamp stem runs up inside it, through both
  // flanges. The post shoe bridges the 0.04-unit gap from the wall end
  // to the rear Tower_5 post (|x|=2.34, rear face z=-48.85).
  const beam=20.62,u0=2.30,u1=10.02;
  const section=[[-.13,seat],[-.13,.214],[-.116,.23],[-.096,.23],[-.083,.216],[-.083,.12],
    [.083,.12],[.083,.216],[.096,.23],[.116,.23],[.13,.214],[.13,seat]];
  const spans=[];
  for(let i=1;i<section.length;i++){
    const [y,z]=section[i-1],[v,w]=section[i],l=Math.hypot(v-y,w-z),b=(z-w)/l,d=(v-y)/l;
    paint(i===6?navy:teal);
    const k=vertex(u0,beam+y,z,0,b,d);
    vertex(u1,beam+y,z,0,b,d);vertex(u1,beam+v,w,0,b,d);vertex(u0,beam+v,w,0,b,d);
    if([1,3,9,11].includes(i))spans.push([ix.length,ix.length+6]);
    tri(k,k+1,k+2);tri(k,k+2,k+3);
  }
  for(const [u,w] of [[2.575,.55],[10.02,.40]]){
    plate(navy,u,beam,w,.46,.09,.262,.026);
    for(const v of [-.13,.13])hex(u+(u<3?.14:0),beam+v,.262);
  }

  // Splayed cast surround over the raw edges of the original louvre box.
  // It falls away at the outer corners to clear the planter's leaves. The
  // steel conduit union still seats in the lower inner corner.
  const vu=8.4,vy=19.1;
  roll(teal,vu,vy,1.4,.41,[[.22,seat,0],[.22,.185,0],[.214,.212,28],[.198,.232,52],[.108,.318,46],[.094,.327,90]],5);
  roll(zinc,vu,vy,1.4,.41,[[.094,.327,90],[.074,.327,90],[.062,.316,140],[.06,.302,180],[.06,.19,180]],5);

  // Straps leave the back of the channel and disappear under the cowl.
  for(const s of [-1,1]){
    plate(teal,vu+.86*s,20.18,.15,.86,.045,.105,.018,2);
    hex(vu+.86*s,20.15,.105);
  }

  // Rolled rain cowl, with a bull-nosed plan at both ends. Each run is
  // smooth by itself, leaving the folded cream edge crisp.
  const ends=[0,22.5,45,67.5,90].map(a=>a*Math.PI/180);
  const stations=[...ends.toReversed().map(a=>[-1.46-.24*Math.sin(a),Math.cos(a)]),
    ...ends.map(a=>[1.46+.24*Math.sin(a),Math.cos(a)])];
  function cowl(mat,path){
    paint(mat);
    const start=p.length/3,rows=path.length,from=ix.length;
    for(const [u,k] of stations)for(const [y,z] of path)vertex(vu+u,vy+y,seat+(z-seat)*k,0,0,0);
    for(let i=0;i<stations.length-1;i++)for(let j=1;j<rows;j++){
      const a=start+i*rows+j-1,b=a+rows;
      tri(a,a+1,b+1);tri(a,b+1,b);
    }
    // Area-weighted normals, within this one run only.
    const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3();
    for(let i=from;i<ix.length;i+=3){
      A.fromArray(p,3*ix[i]);B.fromArray(p,3*ix[i+1]).sub(A);C.fromArray(p,3*ix[i+2]).sub(A);
      B.cross(C);
      for(let j=i;j<i+3;j++){n[3*ix[j]]+=B.x;n[3*ix[j]+1]+=B.y;n[3*ix[j]+2]+=B.z}
    }
    for(let i=start;i<p.length/3;i++)A.fromArray(n,3*i).normalize().toArray(n,3*i);
    return [from,ix.length];
  }
  spans.push(cowl(teal,[[.77,seat],[.768,.13],[.75,.26],[.716,.38],[.665,.47]]));
  spans.push(cowl(cream,[[.665,.47],[.65,.488],[.605,.496],[.588,.48]]));
  cowl(shade,[[.588,.48],[.615,.44],[.622,.3],[.625,.17],[.626,seat]]);

  // Two pressed stiffeners in the broad enamel band beyond the conduit.
  for(const y of [15.59,16.05])
    roll(teal,vu,y,2.4,0,[[.085,seat,0],[.085,.075,12],[.06,.112,48],[.022,.125,82]],4,true);

  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geometry.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setAttribute('color',new T.Float32BufferAttribute(c,3));
  geometry.setAttribute('parkMR',new T.Uint8BufferAttribute(mr,2,true));
  geometry.setIndex(ix);
  // Only the channel and cowl stand far enough out to need sun depth.
  return {geometry,depth:spans.flatMap(([a,b])=>ix.slice(a,b))};
}

// Rain-sheltered concrete is a little deeper under the coping and above the
// plinth. A smooth function of height leaves the panel layout alone.
export function facadeTone(y){
  const ease=(a,b)=>{const t=Math.max(0,Math.min(1,(y-a)/(b-a)));return t*t*(3-2*t)};
  return 1-.12*ease(19.1,21.4)-.14*(1-ease(12.7,15));
}
