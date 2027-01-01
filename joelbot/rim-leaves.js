import * as T from './vendor/three.module.min.js';

const {sin,cos,PI}=Math;
const emerald=[0x125c41,0x176a46,0x217945,0x33804a,0x418e40,0x529d38];
const spring=[0x207340,0x33843b,0x418f3e,0x509a38,0x74ae37,0x93c343];

// In the rail frame, X runs along the bank, -Z faces the court. A bent
// midrib, cupped margins and offset tip share smooth normals within each
// blade. Give backs their own winding and normals for both light passes.
function spray(wall,detail,rail){
  const pos=[],idx=[],paint=[],rough=[],color=new T.Color();
  function vertex(p,gain,wax){
    // Curl lower blades back into the stone seam where a handrail
    // passes close to the roots. Ease out of the bend above the bar.
    if(wall&&rail!=null&&p.z<-.84){
      const blend=T.MathUtils.smoothstep(p.y-rail,.22,.77);
      const edge=-.84-.24*Math.tanh((-p.z-.84)/.24);
      p.z=edge+(p.z-edge)*blend;
    }
    pos.push(p.x,p.y,p.z);
    paint.push(color.r*gain,color.g*gain,color.b*gain);
    rough.push(Math.round(255*wax));
  }
  function leaf(root,u,h,v,arch,width,phase,tone,upper=false){
    color.setHex(tone);
    const run=new T.Vector3(u,h,-v);
    const across=(wall?new T.Vector3(-h,u,0):new T.Vector3(v,0,u)).normalize();
    const bow=wall?new T.Vector3(0,.13,-arch*(upper?.62:1)):new T.Vector3(0,arch,0);
    const angle=.42*sin(phase),bias=cos(phase*1.63),wax=.68+.045*bias;
    const start=rough.length,rib=detail&&(wall?h<-.45||Math.abs(u)>1.18:h>.89);
    const lanes=rib?[-1,-.105,0,.105,1]:[-1,0,1];
    vertex(root,.34,wax+.1);
    let last;
    // The upper blades use the same rows, with the shoulder closer to
    // the crevice and a longer taper into the tip.
    for(const t of upper?[.19,.43,.72]:detail?[.26,.56,.81]:[.34,.72]){
      const f=4*t*(1-t);
      const profile=upper?f**1.09*(1.04-(.48+.15*bias)*t):f**.79*(1+(t-.5)*(.38+.45*bias));
      const w=width*profile;
      const tangent=run.clone().addScaledVector(bow,4-8*t).normalize();
      const side=across.clone().applyAxisAngle(tangent,angle*(1.9*t-.42));
      const normal=side.clone().cross(tangent).normalize();
      const p=root.clone().addScaledVector(run,t).addScaledVector(bow,f)
        .addScaledVector(across,width*bias*.64*t*t);
      const row=rough.length;
      for(const j of lanes){
        const edge=Math.abs(j)===1;
        const q=p.clone().addScaledVector(side,j*w*(1+.13*bias*j))
          .addScaledVector(normal,edge?-.37*w:j?-.025*w:.021*w).addScaledVector(tangent,-.075*w*j*bias);
        const pigment=edge?.89+.15*j:j?1.1:rib?2.2:upper?1.72:1.48;
        vertex(q,(.48+.68*t)*pigment,wax+(edge?.05:-.05));
      }
      for(let j=0;j<lanes.length-1;j++){
        if(last===undefined){idx.push(start,row+j+1,row+j);continue}
        const a=last+j,b=row+j;
        idx.push(a,a+1,b,a+1,b+1,b);
      }
      last=row;
    }
    const tip=rough.length;
    vertex(root.clone().add(run).addScaledVector(across,width*bias*.64),1.14,wax);
    for(let j=1;j<lanes.length;j++)idx.push(last+j-1,last+j,tip);
  }
  function finish(){
    const geo=new T.BufferGeometry(),n=rough.length;
    geo.setAttribute('position',new T.Float32BufferAttribute(pos.concat(pos),3));
    geo.setIndex(idx.concat(idx.map(j=>j+n).reverse()));
    geo.computeVertexNormals();
    // Reuse the Wave bake's linear pigments and per-vertex GGX finish.
    geo.userData.shrub={paint,rough};
    return geo;
  }
  return {leaf,finish};
}

// Three staggered fans per interval. Follow the grade between the actual
// post feet. Long outer leaves fall across the joints, young ones stand up
// clear of the drape but below the timber handrail.
export function hedgeLeaves(x,y,z,span,dx,dz,ground){
  const near=x<96,plant=spray(false,near),a=x*2.71-z*3.17;
  const slope=(ground(x+dx*span/2,z+dz*span/2)-y)/span;
  for(let k=-1;k<=1;k++){
    const p=a+k*2.4,u=k*span*.34+.043*sin(p),s=sin(.9*x+u+z);
    const v=.064*cos(p),grade=ground(x+dx*u-dz*v,z+dz*u+dx*v)-y;
    const root=new T.Vector3(u,-.49+grade,v);
    const tones=sin(p*3.19)>.33?spring:emerald;
    const high=1.07+.062*s+.061*cos(p*2.2)-Math.min(0,grade)*.33;
    for(let j=0;j<7;j++){
      const lower=j<4,phase=p+j*2.39,f=sin(phase*3.61);
      const t=(lower?j*PI/2+PI/4:(j-4)*PI*2/3)+.38*sin(p)+.16*f;
      const reach=lower?.74+.07*f:.45+.08*f;
      // Bias the tips on steep spans to follow the bar, including the
      // short dip where the rail bridges a rise in the ground mesh.
      const along=reach*cos(t);
      const ceiling=.68+slope*(span*.5+u+along)-root.y;
      const lift=lower?.16+.135*f:Math.min(high-.079*(j-4)+.039*f,ceiling+.04*f);
      plant.leaf(root,along,lift,
        reach*sin(t),lower?.458+.071*sin(phase):.171+.05*f,
        (lower?.321:.28)+.035*f,phase,tones[lower?j%3:3+(j+k+1)%3]);
    }
  }
  return plant.finish();
}

// Distance towards the court in cm from the old leaf centres to the drawn
// stone. Sampled at -92, 0 and +92 cm along each ledge, in column order.
// Regenerate with the rim survey when fitting a different sandstone face.
const pockets={
  south:[
    [51,59,55],[26,28,26],[49,39,58],[49,66,72],[63,60,46],
    [21,40,46],[31,44,30],[52,36,49],[56,48,52],[22,26,26],
    [59,54,66],[34,35,37],[62,53,62],[73,77,54],[42,41,46],
    [58,67,61],[55,38,50],[45,59,25],[58,64,46],[57,57,51],
    [77,31,23],[76,56,60]
  ],
  east:[
    [64,60,89],[99,104,102],[129,126,114],[111,127,125],[111,110,103],
    [100,108,89],[100,109,107],[100,104,101],[92,108,94],[113,112,103],
    [77,55,34],[2,38,112],[111,115,110],[97,106,89],[97,108,91],
    [96,107,90],[110,112,104]
  ],
  northwest:[
    [116,112,106],[106,106,103],[99,108,111],[100,109,90],[99,109,108],
    [112,112,103],[89,106,93],[99,107,88],[94,106,109],[106,118,117],
    [125,128,134],[110,102,109],[107,104,92],[92,91,68],[117,142,136],
    [105,109,98]
  ]
};

export function ledgeLeaves(sector,index,phase,rail){
  const south=sector==='south',near=south&&index<5;
  const plant=spray(true,near,rail),depth=pockets[sector][index];
  // The east shelf at the pipe return steps sharply back above its lip.
  const reach=south?1.07:sector==='east'&&index===12?1.13:.77;
  for(let k=-1;k<=1;k++){
    const p=phase+2.39*k,root=new T.Vector3(.92*k,0,.085-.01*depth[k+1]);
    const tones=sin(phase*1.26+k*.78)>-.12?spring:emerald;
    const lean=.33*cos(p*.97),size=1+.105*sin(p*2.71);
    // A loose horseshoe around the crevice. The two lowest leaves
    // spill over the course below, and one side sends a longer runner.
    for(let j=0;j<8;j++){
      const t=j*PI/4+lean,r=p+j*2.37,w=sin(3.6*r),low=sin(t)<-.3;
      const long=low&&k===(cos(phase)>0?1:-1)&&j===6;
      const u=(1.23+.14*w)*cos(t)+.13*k;
      const h=(long?1.48:(low?1.13:1.02)+.13*w)*sin(t)*size;
      const out=reach+.145*w+(low?.12:0);
      plant.leaf(root,u,h,out,.29+.083*cos(r),.312+.059*w,r,tones[(low?1:2)+j%4],near&&h>0);
    }
    if(near)plant.leaf(root,.49*sin(p),.64+.15*cos(p),1.17,.22,.25,p,tones[5],true);
  }
  return plant.finish();
}
