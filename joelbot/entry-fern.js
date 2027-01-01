import * as T from './vendor/three.module.min.js';

// Bird's-nest ferns in the bed beside the Canopy Court entry paving. The kit
// Fern stands in arm's reach of the camera here, where its five-row fronds read
// as folded stars. Same nine midribs, reach and distant landing points, with a
// channelled stalk, an arched blade and a drawn-out tip. Built once at install
// and merged into the existing planting cells.
export const entryBed=it=>it.key==='Fern'&&it.src==='pocket'&&it.x>39&&it.x<47.5&&it.z>-77&&it.z<-56;

// The two big ferns nearest the boardwalk in the north-east lawn pocket get the same frond, with side veins.
const COURT=[[106.46,-128.05],[104.87,-127.57]];
export const courtBed=it=>it.key==='Fern'&&it.src==='pocket'&&COURT.some(([x,z])=>Math.hypot(it.x-x,it.z-z)<.1);
export const courtStyle={rows:13,vein:.15,stalk:.024};

const LANES=[-1,-.52,0,.52,1],mix=T.MathUtils.lerp;
// Quick to open above the stalk, broadest before the middle, then a long taper.
const blade=b=>b<=0||b>=1?0:b**.72*(1-b)**1.08/.2985;

export function entryFern(source,{rows:outer=11,vein=0,stalk:stem=.017}={}){
  const {position,color,_far:landing}=source.attributes;
  const P=[],C=[],F=[],I=[],lift=[];
  const v=new T.Vector3(),tan=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3(),Y=new T.Vector3(0,1,0);
  // Pull the separate frond pigments gently towards one family of greens.
  const family=[0,1,2].map(k=>{let n=0;for(let i=0;i<color.count;i++)n+=color.getComponent(i,k);return n/color.count});
  // A kit frond is a root, rows of [left, rib, right] and a tip.
  function frond(first,rows,steps,lanes,n){
    const row=(attribute,q,a,k)=>{
      const at=r=>{
        if(r<=0)return attribute.getComponent(first,k);
        if(r>rows)return attribute.getComponent(first+1+rows*3,k);
        const rib=first+2+(r-1)*3;
        return mix(attribute.getComponent(rib,k),attribute.getComponent(rib+Math.sign(a),k),Math.abs(a));
      };
      const r=Math.min(rows,Math.floor(q));
      return mix(at(r),at(r+1),q-r);
    };
    const ribs=[0,...Array.from({length:rows},(_,r)=>2+r*3),1+rows*3].map(i=>new T.Vector3().fromBufferAttribute(position,first+i));
    const tip=ribs.at(-1),reach=Math.hypot(tip.x,tip.z);
    // Separate the stalks around a small crown instead of one shared point.
    ribs[0].set(tip.x/reach*.045,-.01,tip.z/reach*.045);
    const curve=new T.CatmullRomCurve3(ribs,false,'centripetal');
    let wide=0;
    for(let r=0;r<rows;r++){
      const a=first+1+r*3;
      wide=Math.max(wide,.5*Math.hypot(position.getX(a)-position.getX(a+2),position.getY(a)-position.getY(a+2),position.getZ(a)-position.getZ(a+2)));
    }
    const base=P.length/3,turn=Math.sin(n*2.4+.6),bow=.055*reach*Math.sin(n*4.1+1);
    for(let i=0;i<=steps;i++){
      const s=i/steps,t=curve.getUtoTmapping(s),q=t*(rows+1);
      const open=blade((s-.1)/.9),w=stem*(1-s)+.86*wide*open;
      curve.getPoint(t,v);curve.getTangent(t,tan);
      side.crossVectors(tan,Y).normalize();
      v.addScaledVector(side,bow*Math.sin(Math.PI*s));
      up.crossVectors(side,tan);
      const roll=.27*turn*Math.sin(Math.PI*s*.9);
      side.multiplyScalar(Math.cos(roll)).addScaledVector(up,Math.sin(roll));
      up.crossVectors(side,tan);
      for(const a of i===steps?[0]:lanes){
        const A=Math.abs(a),leaf=Math.min(1,open*2.2);
        // Sunken rib, raised shoulders and a margin that rolls down and ripples.
        const arch=A===1?-.17+.10*Math.sin(s*13+n*1.9+a*1.1):A?.115:0;
        const h=w*mix(.75*A,arch,leaf);
        P.push(v.x+side.x*a*w+up.x*h,v.y+side.y*a*w+up.y*h,v.z+side.z*a*w+up.z*h);
        lift.push(up.x,up.y,up.z);
        for(let k=0;k<3;k++){
          F.push(row(landing,q,a,k));
          const own=mix(row(color,Math.max(q,.75),0,k),family[k],.16);
          const rib=A?(A===1?.93:.98):mix(1,[1.45,1.15,1][k],leaf*(1-.6*s));
          const stalk=mix([1.55,1.12,.8][k],1,Math.min(1,s/.24));
          // Paired side veins sweep from the rib to the margin; each frond keeps its own age, with a warmer tip.
          const line=vein?(1+(A?vein*leaf*(i%2===(A===1?1:0)?1:-1):0))*(1+vein*.6*Math.sin(n*2.3+1))*(1+vein*s*s*[1.6,.7,-.4][k]):1;
          C.push(own*rib*stalk*mix(.6,1,Math.min(1,s/.3))*line);
        }
      }
    }
    const m=lanes.length;
    for(let i=0;i<steps;i++)for(let j=0;j<m-1;j++){
      const a=base+i*m+j,c=a+m;
      if(i===steps-1)I.push(a,a+1,base+steps*m);
      else if(vein&&j*2<m-1)I.push(a,a+1,c+1,a,c+1,c); // mirror the diagonals about the rib
      else I.push(a,a+1,c,c,a+1,c+1);
    }
  }
  for(let n=0;n<9;n++)frond(n*17,5,outer,LANES,n);
  for(let n=0;n<3;n++)frond(153+n*8,2,7,[-1,0,1],n+9); // young centre leaves
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setIndex(I);g.computeVertexNormals();
  // Rounded light across the whole frond, with only a trace of each facet.
  const N=g.attributes.normal;
  for(let i=0;i<N.count;i++){
    v.fromBufferAttribute(N,i).multiplyScalar(.68).addScaledVector(up.fromArray(lift,i*3),.32).normalize();
    N.setXYZ(i,v.x,v.y,v.z);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(C,3));
  g.setAttribute('_far',new T.Float32BufferAttribute(F,3));
  return g;
}

// A small steady shift per plant, warm to cool, so neighbours are not clones.
export function entryTint(geometry,x,z){
  const c=geometry.attributes.color,hue=Math.sin(x*1.31+z*.83),tone=1+.06*Math.cos(x*.77-z*1.9);
  for(let i=0;i<c.count;i++)c.setXYZ(i,c.getX(i)*tone*(1+.13*hue),c.getY(i)*tone,c.getZ(i)*tone*(1-.1*hue));
}
