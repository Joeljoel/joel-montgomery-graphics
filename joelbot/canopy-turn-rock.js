import {ROCK,rockPart} from './splash-sandstone.js?v=0.1513.0-dev';
import * as T from './vendor/three.module.min.js';
import {part} from './models.js?v=0.1586.0-dev';

// The last skyline bluff, behind the boardwalk stairs at the east turn (198,-99).
// Its upper course was one 5.7 m drum with two flat faces to the court. Set those
// faces back and lay separate worn masses in front, inside the old surface.
// Visual only: the rim collider, lower course, crown and planting stay as they were.
const LEVELS=[0,.19,.73,.96,1],SIDES=10,SET=.75,DEEP=.8;
// s counts the drum's own corners (5 is its west end, 5-7 the two court faces);
// v is height through the course. No joint crosses the whole face either way.
// [left foot, left head, right foot, right head, v: foot l, foot r, head l, head r, reach, tone]
const stones=[
  [4.50,4.50,5.38,5.30,-.02,-.02,.44,.40,-.06,0],
  [5.38,5.33,6.66,6.52,-.02,-.02,.27,.22,-.20,2],
  [6.66,6.46,7.30,7.30,-.02,-.02,.36,.41,-.05,1],
  [5.32,5.30,5.88,5.95,.265,.245,.40,.42,-.02,3],
  [5.90,5.96,6.50,6.38,.245,.225,.60,.63,-.27,4],
  [4.50,4.50,5.94,5.90,.435,.415,.54,.505,0,1],
  [6.48,6.36,7.30,7.30,.35,.41,.63,.67,-.13,0],
  [4.50,4.50,5.18,5.30,.535,.52,.97,.97,-.22,3],
  [5.20,5.27,5.93,6.02,.52,.505,.73,.78,-.05,2],
  [5.97,6.03,7.30,7.30,.61,.67,.79,.85,0,4],
  [5.28,5.36,6.58,6.44,.73,.80,.97,.97,-.30,0],
  [6.56,6.42,7.30,7.30,.80,.85,.97,.97,-.09,1]
];
const tones=[0xda9865,0xc98d60,0xc6885e,0xd6a071,0xbd8057];
// [height, relief]: tucked underside, worn belly, rounded upper lip
const profile=[[0,0],[.09,.62],[.24,.93],[.62,1],[.84,.88],[.95,.52],[1,0]];

// core: the drum just laid by stratum(). Returns the vertices added to its bake.
export function turnRock(host,core){
  const p=core.geometry.attributes.position;
  if(p.count!==SIDES*LEVELS.length)return 0;
  const box=new T.Box3().setFromBufferAttribute(p),W=(box.max.x-box.min.x)/2,D=(box.max.z-box.min.z)/2;
  const old=p.array.slice(),corner=(r,j,c)=>old[3*(r*SIDES+j%SIDES)+c],mix=T.MathUtils.lerp;
  // Horizontal way out of the drum, square to its oval plan.
  const away=(x,z)=>{const a=x/W**2,b=z/D**2,l=Math.hypot(a,b);return [a/l,b/l]};
  const face=(s,v,out)=>{
    const h=T.MathUtils.clamp(v,0,1),j=Math.floor(s),t=s-j;
    let r=0;while(r<LEVELS.length-2&&h>LEVELS[r+1])r++;
    const k=(h-LEVELS[r])/(LEVELS[r+1]-LEVELS[r]);
    const [x,y,z]=[0,1,2].map(c=>mix(mix(corner(r,j,c),corner(r,j+1,c),t),mix(corner(r+1,j,c),corner(r+1,j+1,c),t),k));
    const [a,b]=away(x,z);
    return [x+a*out,y,z+b*out];
  };
  for(let r=0;r<LEVELS.length-1;r++)for(const j of [5,6,7]){
    const i=r*SIDES+j,[a,b]=away(p.getX(i),p.getZ(i));
    p.setX(i,p.getX(i)-a*SET);p.setZ(i,p.getZ(i)-b*SET);
  }
  p.needsUpdate=true;core.geometry.computeVertexNormals();core.geometry.computeBoundingSphere();

  let seed=7193,added=0;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(const [l0,l1,r0,r1,bl,br,tl,tr,reach,tone] of stones){
    const wide=r0-l0>1,cuts=wide?[0,.04,.14,.32,.5,.68,.86,.96,1]:[0,.07,.25,.5,.75,.93,1];
    const phase=6.3*rand(),twist=.2*(rand()-.5),blunt=4+4*rand(),pos=[],index=[],m=profile.length;
    for(const [i,u] of cuts.entries()){
      const e=Math.abs(2*u-1),end=1-.92*e**blunt,close=1-.2*e**5;
      const lo=mix(bl,br,u)-.012,hi=mix(tl,tr,u)+(tl===.97?0:.012),mid=(lo+hi)/2;
      const worn=.07*Math.sin(phase+u*(wide?7:4.2))+.04*Math.sin(2*phase+u*11);
      for(const [k,[q,relief]] of profile.entries()){
        const s=mix(mix(l0,l1,q),mix(r0,r1,q),u)+(u-.5)*.05,v=mid+(lo+(hi-lo)*q-mid)*close;
        const out=Math.min(0,-DEEP+(DEEP+reach+worn+twist*(u-.5)+.05*Math.sin(phase+5*q))*relief*end);
        pos.push(...face(s,v,out));
        if(i&&k){const d=i*m+k,c=d-1,b=d-m,a=b-1;index.push(a,c,d,a,d,b)}
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setIndex(index);geo.computeVertexNormals();
    const {x,y,z}=core.position;
    const laid=rockPart(part(host,geo,tones[tone],x,y,z),ROCK.natural);
    laid.name='East turn ledge';added+=index.length;
  }
  return added;
}
