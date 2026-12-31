import {bladeUV,clayUV,glazeUV,soilUV} from './planter-finish.js?v=0.1624.0-dev';
import * as T from './vendor/three.module.min.js';

// Front of the stalls is +Z. Cut the whole picture into a single surface
// so the seams stay closed even across a grazing view of the plaza.
export function concessionPaving(pad,pavers,radius){
  pavers.batch('Hub concessions · sunset paving').draw(pad,face=>{
    const n=64,edge=radius-.1,field=edge-.63,y=.02;
    const arc=(i,r,h=y)=>{
      const a=(i%n)*2*Math.PI/n;
      return [r*Math.cos(a),h,i%(n/2)?-r*Math.sin(a):0];
    };
    function course(i,lo,hi,col,laid=false){
      face(col,[arc(i,lo),arc(i,hi),arc(i+1,hi),arc(i+1,lo)],laid);
    }
    // Rolled outside edge, individually grouted pool tiles and a honey keyline.
    const mix=(p,q)=>p.map((v,j)=>v+.055*(q[j]-v));
    const glaze=[0x126878,0x138786,0x208c8b,0x11797f,0xf2e2b6,0xe79035,0xf2e2b6,0x097779];
    const inner=[0x198393,0x279a92,0x30a39a,0x248d8c,0xffefcc,0xffae49,0xffefcc,0x258b88];
    for(let i=0;i<n;i++){
      const a=arc(i,field+.17),b=arc(i,edge-.055),c=arc(i+1,edge-.055),d=arc(i+1,field+.17);
      const e=mix(a,d),f=mix(b,c);
      face(0x244e58,[arc(i,edge,-.001),arc(i+1,edge,-.001),c,f,b]);
      face(0x92a195,[a,b,f,e]);
      face(glaze[i%8],[[...e,inner[i%8]],f,c,[...d,inner[i%8]]]);
      face(0xffebc5,[arc(i+1,field+.085),arc(i,field+.085),a,e,d]);
      course(i,field,field+.085,0xb86d36);
    }
    // A low sun between the awnings. The pale fan uses the park's existing
    // running bond. The round enamel and edge tiles sample one swatch.
    const sun=1.13;
    for(let i=0;i<n/2;i++){
      const a=arc(i,sun),b=arc(i+1,sun);
      face(0xf89a37,[[0,y,0,0xffcf4d],a,b]);
      course(i,sun,sun+.095,0xffedc4);
      course(i,sun+.095,field,i%4<2?0xe6b37f:0xf6d9a1,true);
    }

    // Three interlocking sweeps of glass below the horizon. Reuse each
    // outline in both cuts, including the lip that curls back into the foam.
    const left=arc(n/2,field),right=arc(0,field);
    function sweep(...curves){
      const path=[left];
      for(const [x1,z1,x2,z2,x3,z3] of curves){
        const [x0,,z0]=path.at(-1);
        const steps=12;
        for(let k=1;k<=steps;k++){
          const t=k/steps,s=1-t;
          path.push([s*s*s*x0+3*s*s*t*x1+3*s*t*t*x2+t*t*t*x3,y,
                     s*s*s*z0+3*s*s*t*z1+3*s*t*t*z2+t*t*t*z3]);
        }
      }
      return path;
    }
    const crest=sweep([-3.02,1.32,-2.11,-.47,-.85,.31],[-1.49,.24,-1.53,.70,-.76,.61],
      [.45,.43,1.42,-.32,2.25,.31],[1.58,.13,1.64,.64,2.34,.6],[2.97,.56,3.52,.28,field,0]);
    const curl=sweep([-3.36,1.13,-2.54,.58,-1.83,.38],[-2.1,.69,-1.54,1.07,-.48,.79],
      [.17,.62,1.08,.32,1.44,.33],[1.24,.73,1.96,1.19,field,0]);
    const wake=sweep([-2.78,2.15,-.78,.87,.46,.86],[1.42,.83,2.45,1.67,field,0]);
    function cut(col,upper,lower,laid=false){
      const loop=upper.concat(lower.slice(1,-1).reverse());
      for(const ids of T.ShapeUtils.triangulateShape(loop.map(([x,,z])=>new T.Vector2(x,-z)),[]))
        face(col,ids.map(i=>loop[i]),laid);
    }
    const horizon=[left,arc(n/2,sun+.095),arc(n/2,sun),[0,y,0],arc(0,sun),arc(0,sun+.095),right];
    cut(0xffedc9,horizon,crest);
    cut(0x158e92,crest,curl);
    cut(0x64c7ba,curl,wake);
    cut(0xf2d299,wake,Array.from({length:n/2+1},(_,i)=>arc(n/2+i,field)),true);
  });
}

// One opaque draw per breakable pot. The cyan lip and clay reveal pick up
// the actual Glaze fragments. Orient the oval to the neighbouring counter:
// the west plinth leaves just .240 m at the foot, .315 m at the shoulder.
export function concessionPot(side){
  const p=[],c=[],uv=[],index=[],color=new T.Color(),n=16;
  function point(x,y,z,tint,light=1){
    const j=p.length/3;
    p.push(x,y,z);
    color.setHex(tint).multiplyScalar(light).toArray(c,j*3);
    return j;
  }
  const profile=[
    [.195,.018,0x134953],[.213,.061,0x007877],[.22,.091,0xffbf84],
    [.225,.185,0x007570],[.287,.301,0x008a87],[.33,.398,0x00a7a1],
    [.334,.422,0x005c69],[.361,.441,0x61d6bb],[.37,.49,0x008a87],
    [.359,.514,0x4dcbba],[.318,.514,0xffcd92],[.307,.475]
  ];
  const scale=side<0?.81:.9;
  function ring(r,h,tint,light,course){
    const start=p.length/3;
    for(let k=0;k<n;k++){
      const a=k*2*Math.PI/n;
      const u=.5+.5*Math.cos(a);
      if(!course)uv.push(...soilUV(Math.cos(a),Math.sin(a)));
      else uv.push(...(course===3||course===11?clayUV:glazeUV)(u,h/.514));
      point(scale*r*Math.cos(a),h,r*Math.sin(a),tint,light);
    }
    return start;
  }
  for(let j=1;j<profile.length;j++){
    const [r,y,col]=profile[j-1],[R,Y]=profile[j];
    const a=ring(r,y,col,j===1?.56:.91,j),b=ring(R,Y,col,1,j);
    for(let i=0;i<n;i++){
      const k=(i+1)%n;
      index.push(a+i,b+i,b+k,a+i,b+k,a+k);
    }
  }
  const soil=ring(.307,.475,0x48271c),heart=point(0,.49,0,0x925125);
  uv.push(...soilUV(0,0));
  for(let i=0;i<n;i++)index.push(heart,soil+(i+1)%n,soil+i);

  // Arch the broad lower blades out over the lip. The inner leaves have a
  // stiffer spine, taller on the east pot. Keep the counter side tucked in.
  const greens=[0x15845c,0x449949,0x85c74c,0x2a9b60,0xa6d646];
  for(let j=0;j<12;j++){
    const outer=j<7,a=(outer?j/7:(j-7)/5)*2*Math.PI+(side<0?.32:-.16)+(outer?0:.51);
    const u=Math.cos(a),v=Math.sin(a),tint=greens[(j*3+(side<0?0:2))%5];
    const reach=outer?.40+.055*(j%3):.15+.044*(j%4);
    const height=outer?.30+.034*(j%3):.48+.08*(j%3)+side*.04;
    const w=(outer?.121:.091)+.009*(j%2);
    function blade(t,h,s,l){
      const r=reach*t,across=w*s+.04*t*t*(j%2?1:-1);
      const x=Math.max(side<0?-.266:-.294,r*u-across*v);
      uv.push(...bladeUV(s,t));
      return point(side*x,.463+h*height,r*v+across*u,tint,l);
    }
    const k=blade(.06,0,0,.27);
    for(const [t,h,span] of [[.32,.61,.88],[.73,1,1]]){
      blade(t,h-.09,-span,.72);blade(t,h,0,1.13);blade(t,h-.07,span,.93);
    }
    blade(1,outer?.69:1.24,0,1.19);
    index.push(k,k+1,k+2,k,k+2,k+3,
               k+1,k+4,k+5,k+1,k+5,k+2,k+2,k+5,k+6,k+2,k+6,k+3,
               k+4,k+7,k+5,k+5,k+7,k+6);
  }
  const g=new T.BufferGeometry();
  g.setIndex(index);
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  return g.rotateY(-side*.28);
}
