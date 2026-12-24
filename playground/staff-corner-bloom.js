import * as T from './vendor/three.module.min.js';

// The three flowering clumps at the foot of the rock beside the Service & Staff
// bay. Players stand in arm's reach of them, where the shared kit Bloom shows
// its eight-point leaves, plank stem and five-point flower chips. Same roots,
// leaf directions, tips, pigments and wax-leaf texture, with curved surfaces.
// The result keeps the kit's attribute layout, so it merges into the same draw.
export const staffCorner=p=>Math.abs(p.z+6)<.01&&p.y<8&&p.x>-87.1&&p.x<-83.8;

const mix=T.MathUtils.lerp,LEAVES=9,LEAF=8,STEM=72,BRACT=76,Y=new T.Vector3(0,1,0);
// A narrow channelled base, broadest before the middle, then a long point.
const blade=s=>s>=1?0:.2*(1-s)**2+s**.85*(1-s)**.8/.43;

export function staffCornerBloom(source,seed=0){
  const {position,uv,color}=source.attributes;
  if(position.count!==96)return source.clone(); // an unfamiliar kit keeps its own model
  const P=[],U=[],C=[],I=[],lift=[];
  const at=i=>new T.Vector3().fromBufferAttribute(position,i);
  const rgb=i=>[0,1,2].map(k=>color.getComponent(i,k));
  const v=new T.Vector3(),tan=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3();

  // Sweep one leaf or petal along a curve. `form` gives the height of a lane.
  function sweep(curve,steps,lanes,wide,shape,form,bow,twist,tint){
    const base=P.length/3,m=lanes.length;
    for(let i=0;i<=steps;i++){
      const s=i/steps,w=wide*shape(s);
      curve.getPointAt(s,v);curve.getTangentAt(s,tan);
      side.crossVectors(tan,Y).normalize();
      v.addScaledVector(side,bow*Math.sin(Math.PI*s));
      up.crossVectors(side,tan);
      const roll=twist*Math.sin(Math.PI*s);
      side.multiplyScalar(Math.cos(roll)).addScaledVector(up,Math.sin(roll));
      up.crossVectors(side,tan);
      for(const a of i===steps?[0]:lanes){
        const h=w*form(a,s);
        P.push(v.x+side.x*a*w+up.x*h,Math.max(-.02,v.y+side.y*a*w+up.y*h),v.z+side.z*a*w+up.z*h);
        lift.push(up.x,up.y,up.z);
        U.push(.25+.223*a,mix(.992,.508,s));
        C.push(...tint(a,s));
      }
    }
    for(let i=0;i<steps;i++)for(let j=0;j<m-1;j++){
      const a=base+i*m+j,c=a+m;
      if(i===steps-1)I.push(a,a+1,base+steps*m);
      else if(j*2<m-1)I.push(a,a+1,c+1,a,c+1,c); // mirror the diagonals about the rib
      else I.push(a,a+1,c,c,a+1,c+1);
    }
  }

  for(let n=0;n<LEAVES;n++){
    const f=n*LEAF,ribs=[f,f+2,f+5,f+7].map(at),tip=ribs[3],out=Math.hypot(tip.x,tip.z);
    // Seat the stalks round a small crown instead of one shared point.
    ribs[0].set(tip.x/out*.035,0,tip.z/out*.035);
    const curve=new T.CatmullRomCurve3(ribs,false,'centripetal');
    const wide=.5*at(f+4).distanceTo(at(f+6)),shade=[f,f+2,f+5,f+7].map(rgb);
    const phase=n*2.4+seed,bow=.05*Math.sin(phase*1.7+1),twist=.24*Math.sin(phase+.6);
    const tone=1+.07*Math.sin(phase*2.3);
    sweep(curve,9,[-1,-.5,0,.5,1],wide,blade,(a,s)=>{
      // Sunken rib, raised shoulders, and a margin that rolls down and ripples.
      const A=Math.abs(a),open=Math.min(1,s*4);
      return mix(.8*A,A===1?-.1+.08*Math.sin(s*11+phase+a):A?.13:0,open);
    },bow,twist,(a,s)=>{
      const q=Math.min(2.999,s*3),i=Math.floor(q),A=Math.abs(a);
      return shade[i].map((c,k)=>mix(c,shade[i+1][k],q-i)*(A===1?.86:A?.97:1.06)*tone);
    });
  }

  // A round tapered flower stalk along the old plank's line.
  const foot=at(STEM).lerp(at(STEM+1),.5),head=at(BRACT+15),green=rgb(STEM+1),base=P.length/3;
  const stalk=new T.CatmullRomCurve3([foot,foot.clone().lerp(at(BRACT),.5).add(new T.Vector3(-.015,0,.02)),at(BRACT),head]);
  for(let i=0;i<=6;i++){
    const s=i/6,r=mix(.024,.011,s);stalk.getPointAt(s,v);
    for(let j=0;j<=5;j++){
      const a=-j*Math.PI*2/5,x=Math.cos(a),z=Math.sin(a);
      P.push(v.x+r*x,v.y,v.z+r*z);lift.push(x,0,z);U.push(.75,.25);
      C.push(...green.map(c=>c*mix(.7,1.1,s)));
      if(i&&j){const b=base+i*6+j;I.push(b-7,b-6,b-1,b-1,b-6,b)}
    }
  }

  // Each old chip becomes a cupped bract, with two shorter ones closing its whorl.
  for(let n=0;n<4;n++){
    const f=BRACT+n*5,root=at(f),reach=at(f+4).sub(root),wide=.5*at(f+1).distanceTo(at(f+3));
    const deep=rgb(f),body=rgb(f+2),tip=rgb(f+4);
    for(let k=0;k<3;k++){
      const size=k?.8-.05*n:1,dir=reach.clone().applyAxisAngle(Y,k*2.094+(k?.12*Math.sin(n*3+seed):0)).multiplyScalar(size);
      const curve=new T.QuadraticBezierCurve3(root,
        root.clone().addScaledVector(dir,.45).addScaledVector(Y,-.03*size),root.clone().add(dir));
      sweep(curve,5,[-1,0,1],wide*size*.8,s=>s>=1?0:.24*(1-s)+s**.7*(1-s)**.65/.4*.94,
        a=>a?.42:0,0,0,(a,s)=>deep.map((c,j)=>{
          const hue=s<.25?mix(mix(c,body[j],.6),body[j],s/.25):mix(body[j],tip[j],(s-.25)/.75);
          return hue*(a?1:.95);
        }));
    }
  }

  const g=new T.BufferGeometry(),count=P.length/3;
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setIndex(I);g.computeVertexNormals();
  // Rounded light across each surface, with only a trace of the facets.
  const N=g.attributes.normal;
  for(let i=0;i<count;i++){
    v.fromBufferAttribute(N,i).multiplyScalar(.65).addScaledVector(up.fromArray(lift,i*3),.35).normalize();
    N.setXYZ(i,v.x,v.y,v.z);
  }
  g.setAttribute('uv',new T.BufferAttribute(new uv.array.constructor(count*2),2,uv.normalized));
  g.setAttribute('color',new T.BufferAttribute(new color.array.constructor(count*color.itemSize),color.itemSize,color.normalized));
  for(let i=0;i<count;i++){
    g.attributes.uv.setXY(i,U[i*2],U[i*2+1]);
    for(let k=0;k<color.itemSize;k++)g.attributes.color.setComponent(i,k,k<3?Math.min(1,C[i*3+k]):1);
  }
  return g;
}
