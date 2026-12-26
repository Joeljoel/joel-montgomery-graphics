import * as T from './vendor/three.module.min.js';

// The one Shade tree that grows through the Canopy Court rest pavilion. The kit gives every Shade a seven-sided trunk
// with five single-triangle root fins, which turf and ferns hide everywhere except in this open planter, beside the
// seat. Only this tree gets a rounded, fluted trunk whose buttresses run down into the planter soil. Boughs and leaves
// are copied from the kit unchanged, and so are the material, the distant tree and the distance tiers.
const TRUNK_V=57,TRUNK_I=240;        // trunk and fins lead both kit buffers
const SOIL=.128,YAW=.7,HALF=1.36;    // planter soil in tree space, the tree's turn, half the soil bed
const SPREAD=[0,.13,.31,.52,.71,.88],COLS=42;   // six columns a buttress: crest, shoulder, hollow, shoulder
// Kit trunk: height, centre x, centre z, radius. Followed all the way up, so the boughs still meet it.
const AXIS=[[-.3,0,0,.53],[1.2,.05,-.02,.43],[3.4,.16,-.06,.335],[5.6,.07,-.1,.265],[7.6,-.08,-.06,.185],[9.2,0,0,.095]];
const LOW=[-.1,.1,.22,.38,.6,.9,1.3,1.85,2.6,3.5],HIGH=[4.6,5.6,7.6,9.2];
// Buttresses: angle, reach at the soil, height up the trunk, half width. They run between the five small plants.
const ROOTS=[[.65,1.27,2.5,.23],[1.95,1.18,1.9,.22],[2.64,1.02,2.7,.19],[3.5,.74,1.3,.19],[4.24,1,1.8,.19],[5.02,1.27,2.6,.22],[5.74,1.12,1.7,.2]];

export const restLayout=g=>g.attributes.position?.count===2790&&g.attributes.color?.itemSize===3&&g.index?.count===4983;

const chance=(a,b)=>{const v=Math.sin(a*12.9898+b*78.233)*43758.5453;return v-Math.floor(v)};
function axis(y){
  let i=0;while(i<AXIS.length-2&&y>AXIS[i+1][0])i++;
  const a=AXIS[i],b=AXIS[i+1],t=(y-a[0])/(b[0]-a[0]);
  return [1,2,3].map(k=>a[k]+(b[k]-a[k])*t);
}
// Each root wanders sideways as it leaves the trunk.
const sway=(k,t)=>.16*Math.sin(2.3*k+1)*(1-t)**2;
// Column angles ride the root crests at the soil and even out up the trunk.
function column(i,y){
  const k=Math.floor(i/6),n=(k+1)%7,at=q=>ROOTS[q][0]+sway(q,Math.min(1,Math.max(0,(y-.1)/(ROOTS[q][2]-.1))));
  const a=at(k),b=at(n)+(n?0:2*Math.PI),even=ROOTS[0][0]+i/COLS*2*Math.PI;
  return T.MathUtils.lerp(a+(b-a)*SPREAD[i%6],even,T.MathUtils.smoothstep(y,1.3,3.5));
}
// Radius of the wood, and how much of it is buttress.
function wood(a,y){
  const r=axis(y)[2];let flare=0;
  ROOTS.forEach(([at,reach,top,width],k)=>{
    const t=Math.min(1,Math.max(0,(y-.1)/(top-.1))),f=(1-t)**2.1;
    if(!f)return;
    let d=a-at-sway(k,t);d-=2*Math.PI*Math.round(d/(2*Math.PI));
    flare+=(reach-r)*f*Math.exp(-((d/(width+.2*t))**2));
  });
  // Long flutes wander a little as they climb.
  const flute=.03*Math.sin(5*a+.5*y+.6)+.022*Math.sin(9*a-.7*y);
  return {r:r*(1+flute)+flare,flare};
}

export function restTree(source){
  const P=[],C=[],I=[],start=source.attributes;
  const ring=(y,step)=>{
    const [x,z]=axis(y),first=P.length/3;
    for(let i=0;i<COLS;i+=step){
      // Bark plates: every column stands proud or sinks by its own amount, fading in and out up the trunk.
      const a=column(i,y),plate=(2*chance(i,3)-1)*(.6+.4*Math.sin(1.6*y+2.4*i));
      const w=wood(a,y),r=w.r+(y>4?.004:.013)*plate;
      P.push(x+r*Math.cos(a),y,z+r*Math.sin(a));
      const foot=T.MathUtils.smoothstep(y,SOIL-.05,.75),crest=Math.min(1,w.flare/(.08+.5*Math.max(0,1-y/2.6)));
      const tone=(.74+.2*plate+.14*(chance(i,y)-.5)+.5*crest*T.MathUtils.smoothstep(2.9-y,0,1.2)+.2*T.MathUtils.smoothstep(y,1.2,3.4))*(.56+.44*foot)*(1+.03*Math.max(0,y));
      // Damp earth stains the toes before they go under.
      C.push(.25*tone,(.118+.008*foot)*tone,(.057+.005*foot)*tone);
    }
    return first;
  };
  const band=(a,b,n)=>{for(let i=0;i<n;i++){const j=(i+1)%n;I.push(a+i,b+i,b+j,a+i,b+j,a+j)}};
  let last=ring(LOW[0],1);
  for(const y of LOW.slice(1)){const next=ring(y,1);band(last,next,COLS);last=next}
  // Half as many columns once the trunk is up among the boughs.
  const half=COLS/2;let high=ring(HIGH[0],2);
  for(let i=0;i<half;i++){
    const j=(i+1)%half,a=last+2*i,m=a+1,b=last+2*j;
    I.push(a,high+i,m,m,high+i,high+j,m,high+j,b);
  }
  for(const y of HIGH.slice(1)){const next=ring(y,2);band(high,next,half);high=next}
  // Planter earth banked against the wood, feathering out level with the bed.
  const [cx,cz]=axis(SOIL),banks=[[-.05,.085,.8],[.1,.05,1],[.27,-.012,1]].map(([out,up,tone],k)=>{
    const first=P.length/3;
    for(let i=0;i<COLS;i++){
      const a=column(i,SOIL),w=a-YAW,edge=HALF/Math.max(Math.abs(Math.cos(w)),Math.abs(Math.sin(w)));
      const r=Math.min(edge,wood(a,SOIL).r+out*(k?.75+.5*chance(i,k):1));
      const y=SOIL+up*(k<2?.7+.6*chance(i,k+5):1),c=tone*(.88+.24*chance(i,k+9));
      P.push(cx+r*Math.cos(a),y,cz+r*Math.sin(a));C.push(.05*c,.024*c,.013*c);
    }
    return first;
  });
  band(banks[1],banks[0],COLS);band(banks[2],banks[1],COLS);

  const own=new T.BufferGeometry();
  own.setAttribute('position',new T.Float32BufferAttribute(P,3));own.setIndex(I);own.computeVertexNormals();
  const n=P.length/3,keep=start.position.count-TRUNK_V,g=new T.BufferGeometry();
  for(const [key,mine] of [['position',P],['normal',own.attributes.normal.array],['color',C]]){
    const a=start[key],out=new Float32Array((n+keep)*3);out.set(mine);
    for(let i=0;i<keep;i++){const s=i+TRUNK_V,o=3*(n+i);out[o]=a.getX(s);out[o+1]=a.getY(s);out[o+2]=a.getZ(s)}
    g.setAttribute(key,new T.BufferAttribute(out,3));
  }
  own.dispose();
  const index=new Uint16Array(I.length+source.index.count-TRUNK_I);index.set(I);
  for(let i=TRUNK_I;i<source.index.count;i++)index[I.length+i-TRUNK_I]=source.index.getX(i)-TRUNK_V+n;
  g.setIndex(new T.BufferAttribute(index,1));g.computeBoundingBox();g.computeBoundingSphere();
  return g;
}
