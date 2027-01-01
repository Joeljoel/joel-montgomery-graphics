import * as T from './vendor/three.module.min.js';

// Two exposed side crowns of Gardens.glb: Ridge 0, stations 0 and 2.
// Seats and branch tips are in Crown1 space, fitted against the current
// sandstone. Each fan starts inside the rock and emerges into the old crown.
const POCKETS=[
  [
    {seat:[.06,-1.18,.08],fork:[-.87,.44,1.24],out:[-.81,.24,.58],tips:[
      [-3.7,-.47,.24],[-3.45,.38,.32],[-2.97,.9,-.42],[-2.74,.25,2.18],
      [-2.29,-.36,2.84],[-1.15,-1.15,.98],[-1.45,-.53,3.67],[-.33,-.42,3.72],
      [1.05,.02,3.48],[2.22,.25,2.74],[1.71,1.32,1.88],[.8,.7,-1.45],[-2.95,-.29,1.35],[2.68,.38,2.85]
    ]},
    {seat:[-.64,1.29,.54],fork:[-1.25,1.68,1.52],out:[-.81,.37,.58],tips:[
      [-2.72,.66,-.32],[-2.47,1.57,.83],[-1.97,2.51,.67],[-1.14,3.13,1.93],
      [-.61,3.32,1.1],[-1.75,1.97,3.51],[-.91,2.37,3.11],[.31,1.97,2.78],
      [.27,2.82,1.78],[1.33,1.24,2.85],[1.18,2.72,.32],[-1.1,2.54,-1.63]
    ]}
  ],
  [
    {seat:[1.09,-.33,-1.19],fork:[1.8,.64,.51],out:[.62,.39,.78],tips:[
      [2.10,.22,3.46],[2.61,.88,2.49],[2.95,1.34,1.73],[2.19,-.47,1.95],
      [2.46,-.52,.52],[2.85,-.12,-.75],[3.52,.5,1.38],[3.37,.96,.22],
      [3.76,1.2,-.38],[3.17,1.48,-1.02],[2.51,1.94,.34],[.83,.94,2.88],
      [.72,1.42,-1.91],[1.17,1.38,2.12],[3.79,1.57,-.38],[2.48,.46,2.78]
    ]},
    {seat:[-.32,3.65,-.26],fork:[.73,2.73,-.45],out:[.62,.5,.78],tips:[
      [.24,3.7,.43],[.69,4.22,-.32],[1.29,3.35,-2.95],[1.84,3.19,-.12],
      [1.85,2.41,-1.34],[1.52,1.99,-1.09],[1.44,2.48,.18],[.61,2.63,1.35],
      [.29,3.19,1.55],[1.38,3.92,-.89],[-1.02,3.21,-2.48],[.3,2.87,-3.46],[1.97,2.65,-1.64]
    ]}
  ]
];

const PALETTE=[[.057,.218,.032],[.084,.32,.041],[.12,.389,.047],[.191,.478,.056]];
const ROWS=[[.24,.67,.12],[.52,1,.17],[.78,.69,.10]];
const WOOD=[.15,.093,.046];
const PLACES=[[-135.95,19.92,-104],[-135.95,14.913960823837538,-78.65000406624222]];

export function batteryCliffCrown(source,pose){
  const e=pose.elements;
  const site=PLACES.findIndex(([x,y,z])=>Math.hypot(x-e[12],y-e[13],z-e[14])<.01);
  const {position:oldPosition,normal:oldNormal,uv:oldUv,color:oldColor}=source.attributes;
  if(site<0||oldPosition.count!==242||source.index?.count!==876||
     !(oldColor?.array instanceof Uint16Array)||oldColor.itemSize!==4||!oldColor.normalized||
     !(oldPosition.array instanceof Float32Array)||!(oldNormal?.array instanceof Float32Array)||
     !(oldUv?.array instanceof Float32Array))return null;

  const envelope=new T.Box3().setFromBufferAttribute(oldPosition);
  const p=[],uv=[],color=[],indices=[];
  const v=xyz=>new T.Vector3(...xyz);
  function vertex(point,u,w,tint,gain){
    point.clamp(envelope.min,envelope.max);
    p.push(point.x,point.y,point.z);
    uv.push(u,w);
    color.push(tint[0]*gain,tint[1]*gain,tint[2]*gain,1);
    return p.length/3-1;
  }

  for(const [fan,{seat,fork,out,tips}] of POCKETS[site].entries()){
    const root=v(seat),crown=v(fork),facing=v(out).normalize();
    const axis=crown.clone().sub(root).normalize();
    const across=new T.Vector3().crossVectors(axis,facing).normalize();
    const radial=new T.Vector3().crossVectors(axis,across);
    const bend=root.clone().lerp(crown,.54).addScaledVector(facing,.11);
    const stations=[[root,.107],[bend,.083],[crown,.049]];
    const stem=p.length/3;
    for(const [center,radius] of stations){
      for(let j=0;j<5;j++){
        const angle=j*2*Math.PI/5;
        const point=center.clone().addScaledVector(across,radius*Math.cos(angle))
          .addScaledVector(radial,radius*Math.sin(angle));
        vertex(point,.25,.75,WOOD,.74+.16*Math.cos(angle));
      }
    }
    for(let row=0;row<2;row++)for(let j=0;j<5;j++){
      const a=stem+5*row+j,b=stem+5*row+(j+1)%5;
      indices.push(a,b,a+5,b,b+5,a+5);
    }
    indices.push(stem+10,stem+11,stem+12,stem+10,stem+12,stem+13,stem+10,stem+13,stem+14);

    for(const [i,xyz] of tips.entries()){
      const start=bend.clone().lerp(crown,.16+.84*((i*7)%tips.length)/(tips.length-1));
      const run=v(xyz).sub(start),length=run.length();
      const along=run.clone().divideScalar(length);
      const roll=(i%5-2)*.17;
      const bias=facing.clone().addScaledVector(across,roll).addScaledVector(radial,fan ? .21 : -.13);
      const side=new T.Vector3().crossVectors(along,bias).normalize();
      const top=new T.Vector3().crossVectors(side,along);
      const width=Math.min(.87,length*(.25+.019*((i*3)%5)));
      const arch=Math.min(.38,length*(.13+.016*(i%4)));
      const tint=PALETTE[(i*3+fan)%PALETTE.length];
      const first=p.length/3;
      function blade(t,w,rib,gain){
        const lift=Math.sin(Math.PI*t)*arch;
        const point=start.clone().addScaledVector(run,t).addScaledVector(side,w*width)
          .addScaledVector(top,lift+rib*width);
        // Same diffuse atlas strip as the existing folded crown leaves.
        vertex(point,.25+.232*w,.992-.484*t,tint,gain);
      }
      blade(0,0,0,.53);
      for(const [t,w,rib] of ROWS){
        const tone=.68+.37*t;
        blade(t,-w,0,tone*.90);
        blade(t,0,rib,tone*1.08);
        blade(t,w,0,tone);
      }
      blade(1,0,0,1.03);
      indices.push(first,first+2,first+1,first,first+3,first+2);
      for(const j of [1,4]){
        const a=first+j,b=a+3;
        indices.push(a,b+1,b,a,a+1,b+1,a+1,b+2,b+1,a+1,a+2,b+2);
      }
      indices.push(first+7,first+8,first+10,first+8,first+9,first+10);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const pigment=new T.BufferAttribute(new Uint16Array(color.length),4,true);
  for(let i=0;i<color.length;i+=4)pigment.setXYZW(i/4,color[i],color[i+1],color[i+2],1);
  geometry.setAttribute('color',pigment);
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
