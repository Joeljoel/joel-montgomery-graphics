import * as T from './vendor/three.module.min.js';
import {ROCK} from './splash-sandstone.js?v=0.1513.0-dev';

// The short walk between the arena gate (z 91) and the SPLASH HEIGHTS sign
// (z 54.5). The gate's coursed stone turns the corner along both returns and is
// toothed into the cliff. The arena's painted dado comes round with it, then
// carries on along the flume parapet as one glazed line to the park.
// View only. Every face stays inside the walls' existing foot clearance, so
// tutorialTerrain() and the ticket walls keep sole charge of collision. From
// knee height up, relief is .08 or less: the follow boom stops .137 off a wall and
// its near plane needs .057 of that.
const STONE=[0xd7b88f,0xcfae84,0xdcc09a,0xc9a67b,0xd3b28a],TRIM=0xe0c6a2,JOINT=0x8d6c49;
const NAVY=0x185370,MINT=0x24b6ac,AMBER=0xffb834,CREAM=0xfff1d2,CLAY=0xb8683f;
const F=8,FACE=7,NORTH=91,CUT=ROCK.cut;

// Coloured flat faces, with the shared sandstone mask beside each vertex.
function pile(){
  const P=[],N=[],C=[],K=[],tint=new T.Color();
  function face(points,normal,color,shade=1,kind=0){
    tint.setHex(color).multiplyScalar(shade);
    const [a,b,c]=points,u=b.map((v,i)=>v-a[i]),w=c.map((v,i)=>v-a[i]);
    const out=(u[1]*w[2]-u[2]*w[1])*normal[0]+(u[2]*w[0]-u[0]*w[2])*normal[1]+(u[0]*w[1]-u[1]*w[0])*normal[2];
    const ring=out<0?[...points].reverse():points,l=Math.hypot(...normal);
    for(let i=2;i<ring.length;i++)for(const v of [ring[0],ring[i-1],ring[i]]){
      P.push(...v);N.push(normal[0]/l,normal[1]/l,normal[2]/l);C.push(tint.r,tint.g,tint.b);K.push(kind);
    }
  }
  return {face,done(){
    const g=new T.BufferGeometry();
    for(const [k,v] of [['position',P],['normal',N],['color',C]])g.setAttribute(k,new T.Float32BufferAttribute(v,3));
    g.setAttribute('ssKind',new T.BufferAttribute(Uint8Array.from(K),1));
    return g;
  }};
}

// A wall plane seen face on. s runs along it, y up, d out toward the walk.
function wall(out,at,along,front){
  const spot=(s,y,d)=>at(s,y,d);
  const dir=(s,y,d)=>[along[0]*s+front[0]*d,y,along[2]*s+front[2]*d];
  // A dressed block: one face and four chamfered returns, no hidden back.
  function block(s0,s1,y0,y1,d0,d1,color,shade=1,kind=CUT,bevel=.035){
    const e=Math.min(bevel,(s1-s0)*.3,(y1-y0)*.3),a=[[s0,y0],[s1,y0],[s1,y1],[s0,y1]],b=[[s0+e,y0+e],[s1-e,y0+e],[s1-e,y1-e],[s0+e,y1-e]];
    out.face(b.map(p=>spot(...p,d1)),dir(0,0,1),color,shade,kind);
    for(const [i,s,y] of [[0,0,-1],[1,1,0],[2,0,1],[3,-1,0]]){
      const j=(i+1)%4;
      out.face([spot(...a[i],d0),spot(...a[j],d0),spot(...b[j],d1),spot(...b[i],d1)],dir(s,y,.8),color,shade*(y<0?.72:y>0?1.05:.9),kind);
    }
  }
  const flat=(points,d,color,shade=1,kind=0)=>out.face(points.map(p=>spot(...p,d)),dir(0,0,1),color,shade,kind);
  return {block,flat,spot,dir};
}

export function ticketForecourt(parent,d,material){
  const gate=d.tutorial?.gate;
  if(!gate||!material||gate.back!==NORTH||gate.sill!==F)return null;
  const out=pile();
  const lane=side=>wall(out,(s,y,q)=>[side*(FACE-q),y,s],[0,0,1],[-side,0,0]);
  const noise=i=>{const v=Math.sin(i*127.1+11.7)*43758.5453;return v-Math.floor(v)};
  const stone=i=>STONE[Math.floor(noise(i)*5)],worn=i=>.93+.11*noise(i+.37);

  // Gatehouse returns. Courses share the gate's joints: impost at 14.58, string at 21.
  const NICHE={z:87.6,r:1.72,sill:10.02,spring:12.02}; // Its head stays below the impost string.
  for(const side of [-1,1]){
    const w=lane(side),south=NORTH-.02,north=side<0?80:84,seed=side<0?300:700;
    // Mortar bed. On the west it also closes the pier the collider already stands on.
    w.flat([[north,F],[south,F],[south,21],[north,21]],.012,JOINT,.8,CUT);
    // Painted dado, carried round from the arena wall at the same heights.
    for(let z=north,i=0;z<south-.05;i++){
      const end=Math.min(south,z+(south-north)/Math.round((south-north)/1.38));
      w.block(z+.006,end-.006,F,F+.34,.012,.135,TRIM,.9*worn(seed+i),CUT,.05);
      w.block(z+.006,end-.006,F+.34,9.24,.012,.05,NAVY,.96+.08*noise(seed+i+9),0,.02);
      z=end;
    }
    w.block(north,south,9.28,9.52,.012,.08,MINT,1,0,.03);
    w.block(north,south,9.52,9.68,.012,.062,TRIM,1,CUT,.03);
    // Running-bond ashlar, cut to the glazed niche.
    const {z:cz,r,sill,spring}=NICHE,ringOut=r+.42;
    const rows=[9.68,10.62,11.60,12.58,13.56,14.54];
    const course=(y0,y1,row)=>{
      const edge=y0>=spring?Math.sqrt(Math.max(0,ringOut**2-(y0-spring)**2)):ringOut;
      const gap=y1>sill-.24&&y0<spring+ringOut?[cz-edge,cz+edge]:null;
      // Spandrel stones follow the back of the arch ring.
      if(gap&&y1>spring)for(const e of [-1,1]){
        const lo=Math.max(y0,spring),wide=y=>Math.sqrt(Math.max(0,ringOut**2-(y-spring)**2)),curve=[];
        for(let i=0;i<=5;i++){const y=lo+(y1-.012-lo)*i/5;curve.push([cz+e*wide(y),y])}
        const end=cz+e*(edge+.012);
        for(let i=0;i<5;i++)w.flat([curve[i],curve[i+1],[end,curve[i+1][1]],[end,curve[i][1]]],.044,stone(seed+60+row+e),worn(seed+60+row),CUT);
      }
      const step=1.75;
      for(let k=-1;k<9;k++){
        const a=Math.max(north,south-(k+1)*step-(row%2?step/2:0)),b=Math.min(south,south-k*step-(row%2?step/2:0));
        for(const [lo,hi] of gap?[[a,Math.min(b,gap[0])],[Math.max(a,gap[1]),b]]:[[a,b]]){
          if(hi-lo<.16)continue;
          const id=seed+row*31+k*7;
          w.block(lo+.012,hi-.012,y0+.012,y1-.012,.012,.034+.026*noise(id+3),stone(id),worn(id));
        }
      }
    };
    for(let i=0;i<5;i++)course(rows[i],rows[i+1],i);
    w.block(north,south,14.58,14.74,.012,.06,TRIM,1,CUT,.03);
    w.block(north,south,14.74,14.98,.012,.08,TRIM,1.03,CUT,.03);
    for(let i=0,y=14.98;i<5;i++,y+=1.1)course(y,y+1.1,i+7);
    w.block(north,south,20.48,20.70,.012,.06,TRIM,1,CUT,.03);
    w.block(north,south,20.70,21.02,.012,.08,TRIM,1.03,CUT,.03);

    // Niche: moulded sill, jambs and two-order arch round a glazed panel.
    w.block(cz-ringOut-.1,cz+ringOut+.1,sill-.24,sill,.012,.08,TRIM,1.04,CUT,.03);
    for(const e of [-1,1])for(let y=sill,i=0;y<spring-.1;i++){
      const y1=Math.min(spring,y+(spring-sill)/4),a=cz+e*r,b=cz+e*ringOut;
      w.block(Math.min(a,b),Math.max(a,b),y+.01,y1-.01,.012,i%2?.066:.076,stone(seed+90+i+e),worn(seed+i*3+e));y=y1;
    }
    const polar=(q,a)=>[cz+q*Math.cos(a),spring+q*Math.sin(a)];
    for(let i=0;i<11;i++){
      const a0=Math.PI*i/11+.006,a1=Math.PI*(i+1)/11-.006,key=i===5,r1=ringOut+(key?.16:0),q=key?.08:i%2?.066:.075;
      const ring=[polar(r,a0),polar(r1,a0),polar(r1,a1),polar(r,a1)],c=key?TRIM:stone(seed+130+i),k=worn(seed+i);
      w.flat(ring,q,c,k,CUT);
      for(const [m,n] of [[0,1],[1,2],[2,3],[3,0]]){
        const A=ring[m],B=ring[n],mid=(a0+a1)/2,t=n-m===1&&m===1?1:m===3?-1:0;
        const normal=t?w.dir(t*Math.cos(mid),t*Math.sin(mid),.2):w.dir((m?1:-1)*-Math.sin(m?a1:a0),(m?1:-1)*Math.cos(m?a1:a0),.2);
        out.face([w.spot(...A,.012),w.spot(...B,.012),w.spot(...B,q),w.spot(...A,q)],normal,c,k*(t<0?.7:.88),CUT);
      }
    }
    glaze(w,{cz,r,sill,spring},polar);
  }

  // East: long and short stones bite into the end of the cliff.
  {
    const w=lane(1);let y=9.68;
    for(let i=0;i<11;i++){
      const y1=i===10?20.48:y+(20.48-9.68)/11,reach=[1.52,1.06,1.78,1.14,1.6,1.05][i%6];
      // The impost runs through the join. Trim the stones above and below to it.
      for(const [lo,hi] of y<14.98&&y1>14.58?[[y,14.58],[14.98,y1]]:[[y,y1]])if(hi-lo>.12)
        w.block(84-reach,84-.012,lo+.012,hi-.012,-.35,.072+.008*(i%2),stone(860+i),worn(860+i),CUT,.05);
      y=y1;
    }
    w.flat([[82.95,F],[84,F],[84,20.6],[82.95,20.6]],.012,JOINT,.8,CUT);
    w.block(84-1.3,84,14.58,14.98,-.35,.08,TRIM,1,CUT,.03);
    w.block(82.9,84,F,9.68,-.2,.08,TRIM,.95,CUT,.05);
    // Low kerb along the foot of the rock. It ends behind the sign post.
    for(let z=56.2,i=0;z<82.88;i++){
      const z1=Math.min(82.9,z+1.45+.5*noise(i+40)),h=.27+.05*noise(i+60);
      w.block(z+.012,z1-.012,F,F+h,-.5,.125,stone(900+i),worn(900+i),CUT,.05);
      out.face([[6.92,F+h-.05,z+.03],[6.92,F+h-.05,z1-.03],[7.5,F+h+.02,z1-.03],[7.5,F+h+.02,z+.03]],[-.1,1,0],stone(900+i),worn(900+i),CUT);
      z=z1;
    }
  }

  // West: the flume leaves its channel through a bored end wall at z 80.
  {
    const bore={x:-10.5,y:11.4,r:1.9},x0=-13.8,x1=-FACE,z=80,n=[0,0,-1],R=bore.r+.36;
    const w=wall(out,(s,y,q)=>[s,y,z-q],[1,0,0],n);
    const steps=24,edge=a=>{ // Out to the rectangle from the bore.
      const c=Math.cos(a),s=Math.sin(a),k=Math.min(c>0?(x1-bore.x)/c:c<0?(x0-bore.x)/c:1e9,s>0?(21-bore.y)/s:s<0?(F-bore.y)/s:1e9);
      return [bore.x+c*k,bore.y+s*k];
    };
    const marks=[...Array.from({length:steps},(_,i)=>i*Math.PI*2/steps),...[[x0,F],[x1,F],[x1,21],[x0,21]].map(([x,y])=>(Math.atan2(y-bore.y,x-bore.x)+Math.PI*2)%(Math.PI*2))].sort((a,b)=>a-b);
    marks.forEach((a,i)=>{
      const b=marks[(i+1)%marks.length]+(i+1===marks.length?Math.PI*2:0);if(b-a<1e-4)return;
      const p=q=>[bore.x+bore.r*Math.cos(q),bore.y+bore.r*Math.sin(q)];
      w.flat([p(a),edge(a),edge(b),p(b)],.0,STONE[3],.86,CUT);
    });
    // Collar stones, with a short dark throat behind them.
    for(let i=0;i<14;i++){
      const a=Math.PI*2*i/14+.012,b=Math.PI*2*(i+1)/14-.012,p=(q,t)=>[bore.x+q*Math.cos(t),bore.y+q*Math.sin(t)];
      const c=stone(1000+i),k=worn(1000+i),m=(a+b)/2;
      w.flat([p(bore.r,a),p(R,a),p(R,b),p(bore.r,b)],.08,c,k,CUT);
      out.face([w.spot(...p(R,a),0),w.spot(...p(R,b),0),w.spot(...p(R,b),.08),w.spot(...p(R,a),.08)],[Math.cos(m),Math.sin(m),0],c,k*.9,CUT);
      out.face([w.spot(...p(bore.r,a),.08),w.spot(...p(bore.r,b),.08),w.spot(...p(bore.r,b),-1.1),w.spot(...p(bore.r,a),-1.1)],[-Math.cos(m),-Math.sin(m),0],JOINT,.62,CUT);
    }
    // Quoins turn the corner beside the walk.
    for(let i=0,y=9.68;i<11;i++){
      const y1=y+(20.48-9.68)/11;
      if(bore.x+Math.sqrt(Math.max(0,R*R-Math.max(0,y-bore.y,bore.y-y1)**2))<x1-(i%2?.95:.6))
        w.block(x1-(i%2?.95:.6),x1-.02,y+.012,y1-.012,0,.075,stone(1040+i),worn(1040+i),CUT,.05);
      y=y1;
    }
    // Courses resume above the collar, bonded into the corner stones.
    for(let row=0,h=(20.48-13.8)/6;row<6;row++)for(let k=0;k<5;k++){
      const a=Math.max(x0+.3,x1-.97-(k+1)*1.7+(row%2?.35:0)),b=Math.min(x1-.97,x1-.97-k*1.7+(row%2?.35:0)),id=1080+row*7+k;
      if(b-a>.2)w.block(a+.012,b-.012,13.8+row*h+.012,13.8+(row+1)*h-.012,0,.05+.03*noise(id),stone(id),worn(id));
    }
    w.block(x0,x1,20.48,21.02,0,.08,TRIM,1.02,CUT,.06);
    out.face([[x0,21,80],[x1,21,80],[x1,21,84],[x0,21,84]],[0,1,0],TRIM,.86,CUT);

    // Coursed retaining wall behind the flume, in place of one bare face.
    const back=wall(out,(s,y,q)=>[x0+q,y,s],[0,0,1],[1,0,0]);
    for(let row=0,y=F;row<9;row++){
      const y1=y+13/9;
      for(let k=-1;k<8;k++){
        const a=Math.max(61.1,61.1+k*2.7+(row%2?1.35:0)),b=Math.min(80,61.1+(k+1)*2.7+(row%2?1.35:0));
        if(b-a>.2)back.block(a+.015,b-.015,y+.015,y1-.015,0,.04+.035*noise(1100+row*17+k),stone(1100+row*17+k),.95*worn(1100+row*17+k),CUT,.05);
      }
      y=y1;
    }
    back.block(61.1,80,20.62,21.02,0,.08,TRIM,1,CUT,.06);

    // Parapet: plinth, dressed face, the glazed line and a flush coping. The far
    // end meets the headland rock at z 58.
    const p=lane(-1);
    for(let z=58.4,i=0;z<79.95;i++){
      const z1=Math.min(80,z+1.6);
      p.block(z+.01,z1-.01,F,F+.3,0,.13,stone(1300+i),.95*worn(1300+i),CUT,.05);
      p.block(z+.01,z1-.01,F+.3,8.72,0,.035+.015*noise(1320+i),stone(1340+i),worn(1340+i),CUT,.03);
      p.block(z+.01,z1-.01,8.96,9.21,0,.08,TRIM,worn(1360+i),CUT,.04);
      out.face([[-6.94,9.211,z+.01],[-6.94,9.211,z1-.01],[-8.28,9.211,z1-.01],[-8.28,9.211,z+.01]],[0,1,0],TRIM,worn(1360+i),CUT);
      z=z1;
    }
    // A plain stop stone finishes the run against the rock.
    p.block(57.9,58.39,F,9.24,-.3,.08,TRIM,1,CUT,.04);
    p.block(58.4,80,8.74,8.94,0,.06,MINT,1,0,.025);
    out.face([[-8.28,8.95,58.4],[-8.28,8.95,80],[-8.28,9.211,80],[-8.28,9.211,58.4]],[-1,0,0],TRIM,.8,CUT);
  }

  gateLining(out,gate,stone,worn);

  const mesh=new T.Mesh(out.done(),material);
  mesh.name='Ticket forecourt · gatehouse returns and glazed line';
  mesh.castShadow=false;mesh.receiveShadow=true; // Shallow relief: the walls behind already cast.
  parent.add(mesh);
  return mesh;
}

// Sun over three swells, in the park's own sign colours. Large flat tesserae
// keep it legible at a glancing angle and free of shimmer on a small screen.
function glaze(w,{cz,r,sill,spring},polar){
  const inside=.016,rim=r-.02,head=s=>spring+Math.sqrt(Math.max(0,rim*rim-(s-cz)**2));
  const N=20,s=i=>cz-rim+2*rim*i/N;
  // One layer: everything below its own crest line, clipped to the arch.
  const layer=(crest,depth,color,shade=1)=>{
    for(let i=0;i<N;i++){
      const a=s(i),b=s(i+1),ya=Math.min(head(a),crest(a)),yb=Math.min(head(b),crest(b));
      w.flat([[a,sill],[b,sill],[b,yb],[a,ya]],depth,color,shade*(1+.05*((i*7)%3-1)));
    }
  };
  layer(()=>99,inside,0x8fdcec);
  const sun=[cz+.12,12.32],disc=(q,depth,color)=>w.flat(Array.from({length:20},(_,i)=>[sun[0]+q*Math.cos(i*Math.PI/10),sun[1]+q*Math.sin(i*Math.PI/10)]),depth,color);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,t=.085,p=(q,e)=>[sun[0]+q*Math.cos(a+e),sun[1]+q*Math.sin(a+e)];
    w.flat([p(.80,-t),p(1.08,-t*.8),p(1.08,t*.8),p(.80,t)],inside+.003,CREAM);
  }
  disc(.69,inside+.003,CREAM);disc(.60,inside+.006,AMBER);
  const swell=(y,h,k,f)=>v=>y+h*Math.sin((v-cz)*k+f);
  for(const [y,h,k,f,c,q] of [[11.86,.15,2.6,.4,0x35c3c4,.018],[11.26,.17,2.3,2.2,0x1787a5,.03],[10.66,.16,2.7,4.1,NAVY,.042]]){
    layer(v=>swell(y,h,k,f)(v)+.085,inside+q-.005,CREAM);
    layer(swell(y,h,k,f),inside+q,c);
  }
}

// Laid into the ticket paving's own batch and matte finish: a clay border with a
// cream margin down both sides, one plain course at each end of the gatehouse,
// and worn flags over the gate sill.
export function forecourtPaving(d){
  const gate=d.tutorial?.gate;
  if(!gate||gate.back!==NORTH||gate.sill!==F)return undefined;
  return add=>{
    const shade=new T.Color(),noise=i=>{const v=Math.sin(i*127.1+11.7)*43758.5453;return v-Math.floor(v)};
    const rect=(x0,x1,z0,z1,y,color,k)=>add(shade.setHex(color).multiplyScalar(k).getHex(),[[x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0]]);
    const top=F+.014;
    for(const side of [-1,1]){
      const span=(a,b)=>side<0?[-b,-a]:[a,b];
      for(let i=0;i<30;i++){
        const z=57+i*1.107,z1=z+1.107;
        rect(...span(6.2,6.5),z+.012,z1-.012,top,CLAY,.92+.16*noise(1500+i+side));
        rect(...span(6.525,6.9),z+.012,z1-.012,top,CREAM,.84+.08*noise(1530+i+side));
      }
    }
    for(const [z,limit] of [[90.33,6.9],[83.8,6.17]])for(let i=0,n=Math.round(limit*2/.9),w=limit*2/n;i<n;i++)
      rect(-limit+i*w+.012,-limit+(i+1)*w-.012,z,z+.34,top,CLAY,.92+.16*noise(1600+i));
    // Clear of the leaves' .035 sweep, and stopping where they stand shut.
    const R=gate.half,z0=NORTH+.02,deep=(gate.z-.02-z0)/3;
    for(let row=0;row<3;row++)for(let k=0;k<5;k++){
      const step=2*R/4,off=row%2?.5:0,x0=Math.max(-R,-R+(k-off)*step),x1=Math.min(R,-R+(k+1-off)*step),id=1900+row*7+k;
      if(x1-x0>.2)rect(x0+.016,x1-.016,z0+row*deep+.016,z0+(row+1)*deep-.016,F+.024,STONE[Math.floor(noise(id)*5)],.94+.1*noise(id+.37));
    }
  };
}

// The passage through the gate wall, seen close behind the player on arrival.
function gateLining(out,gate,stone,worn){
  const {half:R,sill,spring,z}=gate,z0=NORTH+.02,z1=z-gate.thick-.14;
  for(const side of [-1,1]){
    const w=wall(out,(s,y,q)=>[side*(R-q),y,s],[0,0,1],[-side,0,0]);
    for(let y=sill,i=0;y<spring-.45;i++){
      const top=Math.min(y+(i?.86:1.15),spring-.42),cut=i?z0+(z1-z0)*(i%2?.36:.64):z1;
      for(const [a,b] of i?[[z0,cut],[cut,z1]]:[[z0,z1]])w.block(a+.012,b-.012,y+.012,top-.012,0,i?.04:.075,stone(1700+i*2+(a>z0?1:0)+side),worn(1700+i+a),CUT,.03);
      y=top;
    }
    w.block(z0,z1,spring-.42,spring-.02,0,.08,TRIM,1,CUT,.04);
  }
  // Voussoirs follow the same seventeen joints as the arch face.
  for(let i=0;i<17;i++){
    const a=Math.PI*i/17+.006,b=Math.PI*(i+1)/17-.006,m=(a+b)/2,q=R-.045,p=(t,Z)=>[q*Math.cos(t),spring+q*Math.sin(t),Z];
    const cut=z0+(z1-z0)*(i%2?.4:.62);
    for(const [s,e] of [[z0,cut-.01],[cut+.01,z1]])out.face([p(a,s),p(b,s),p(b,e),p(a,e)],[-Math.cos(m),-Math.sin(m),0],stone(1800+i*2+(s>z0?1:0)),.94*worn(1800+i),CUT);
  }
}
