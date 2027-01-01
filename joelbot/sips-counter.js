import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';

// SplashSips v1 has one indexed enamel body. The loose jars, cups and fruit
// form a contiguous run between the sign frame and the little menu. Leave
// other exports alone, and keep the entire refit in the original draw.
export function fitSipsCounter(body){
  const src=body.geometry,{position,normal,color}=src.attributes;
  if(src.index?.count!==12024||![position,normal,color].every(a=>
    a?.count===4823&&a.itemSize===3&&a.array instanceof Float32Array&&!a.isInterleavedBufferAttribute))return;
  const first=2574,menu=4391;
  if(Math.abs(position.getX(1608)+2.255)>.001||Math.abs(position.getY(3924)-1.257)>.001)return;
  const shell=new T.BufferGeometry(),parts=[shell];
  for(const [name,attr] of Object.entries({position,normal,color})){
    const data=new Float32Array((first+position.count-menu)*3);
    data.set(attr.array.subarray(0,first*3));
    data.set(attr.array.subarray(menu*3),first*3);
    shell.setAttribute(name,new T.BufferAttribute(data,3));
  }
  const index=src.index.array,keep=[];
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2];
    const lo=Math.min(a,b,c),hi=Math.max(a,b,c);
    if(hi<first)keep.push(a,b,c);
    else if(lo>=menu)keep.push(a-menu+first,b-menu+first,c-menu+first);
    else if(lo<first||hi>=menu)return; // a different export straddles the cut
  }
  if(keep.length!==5628)return;
  shell.setIndex(keep);
  const p=shell.attributes.position,paint=shell.attributes.color;
  const cream=0xffefce,mint=0xb4e0d2,steel=0xb2cad1,ink=0x183f57,
    teal=0x278f87,brass=0xedae4c,wood=0xad793e;
  function box(hex,x,y,z,w,h,d,tilt=0){
    const b=new T.BoxGeometry(w,h,d);
    if(tilt)b.rotateX(tilt);
    b.translate(x,y,z);
    b.deleteAttribute('uv');
    const tint=new T.Color(hex),a=new T.BufferAttribute(new Float32Array(72),3);
    for(let i=0;i<a.count;i++)a.setXYZ(i,tint.r,tint.g,tint.b);
    parts.push(b.setAttribute('color',a));
  }
  function surface(v,rgb,idx){
    const g=new T.BufferGeometry().setIndex(idx);
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.computeVertexNormals();parts.push(g);
  }

  // Seat the posts below the canvas and tuck its roller behind the scallops.
  // The two side rails carry the roller on short, pitched timber stays.
  for(let i=744;i<1224;i++)if(p.getY(i)>2.7)p.setY(i,2.66);
  for(let i=1224;i<1248;i++)if(p.getY(i)>2.6)p.setY(i,2.927);
  for(let i=1416;i<1464;i++)p.setZ(i,p.getZ(i)<0?-.804:.92);
  for(let i=1536;i<1608;i++)p.setXYZ(i,p.getX(i),p.getY(i)-.041,p.getZ(i)-.144);
  // Pick up the actual scallop edge, including the shared stripe seams,
  // and turn a narrow ivory binding under it.
  const hem=[],threads=[],faces=[],ivory=new T.Color(cream),coral=new T.Color(0xff654e);
  const pigment=new T.Color();
  let edge=-Infinity;
  for(let i=1608;i<2334;i++){
    pigment.fromBufferAttribute(paint,i);
    pigment.lerp(pigment.g<.4?coral:ivory,.64).toArray(paint.array,i*3);
    if(p.getZ(i)<1.4||p.getX(i)<=edge)continue;
    const j=hem.length/3,y=p.getY(i);
    edge=p.getX(i);
    hem.push(edge,y,p.getZ(i),edge,y-.027,1.397);
    threads.push(ivory.r,ivory.g,ivory.b,ivory.r,ivory.g,ivory.b);
    if(j)faces.push(j-2,j-1,j,j,j-1,j+1);
  }
  if(hem.length!==45*6)return;
  surface(hem,threads,faces);
  for(const side of [-1,1]){
    const x=side*1.9;
    box(wood,x,2.36,1.005,.11,.09,.61,-.486);
    box(brass,x,1.309,.73,.244,.115,.274);
    // Corner stiles and two inset pulls on the slatted cabinet.
    box(wood,side*1.823,.653,.925,.133,.748,.13);
    box(ink,side*.254,.771,.965,.205,.104,.033);
    box(brass,side*.254,.797,.994,.182,.041,.055);
  }
  box(wood,0,.65,.951,.086,.584,.064);
  // Carry the brass inlay around the same two facets as the stone nosing.
  const gold=new T.Color(brass),trim=[],tints=[],join=[];
  for(const side of [-1,1]){
    for(const corner of (side<0?[3,2,1,0]:[0,1,2,3])){
      const a=Math.min(corner,2)*Math.PI/4;
      const j=trim.length/3;
      for(const [r,y] of [[.155,1.167],[.166,1.16],[.166,1.128],[.155,1.121]]){
        trim.push(side*(1.962+r*Math.sin(a)),y,corner===3?-.822:1.062+r*Math.cos(a));
        tints.push(gold.r,gold.g,gold.b);
      }
      if(j)for(let i=j;i<j+3;i++)join.push(i-4,i-3,i,i,i-3,i+1);
    }
  }
  surface(trim,tints,join);

  // Re-seat the four brass strips outside the logo. The old sides were
  // exactly coplanar with its canvas at z=.706.
  for(const [start,horizontal] of [[2430,true],[2454,false],[2502,true],[2526,false]]){
    for(let i=start;i<start+24;i++){
      const x=p.getX(i),y=p.getY(i)-3.42;
      const u=horizontal||Math.abs(x)>1.8 ? 1.853 : 1.809;
      const v=horizontal&&Math.abs(y)>.48 ? .499 : .456;
      p.setXYZ(i,Math.sign(x)*u,3.42+Math.sign(y)*v,p.getZ(i)>.7 ? .729 : .684);
      gold.toArray(paint.array,i*3);
    }
  }

  // Turn a stack of coloured rings. Each profile runs up the outside and
  // in over the lid or down the inside of the top paper cup.
  function turn(x,z,steps,profile){
    const v=[],rgb=[],idx=[];
    for(const [y,r,hex,gloss] of profile){
      const tint=new T.Color(hex);
      for(let j=0;j<steps;j++){
        const a=2*Math.PI*j/steps,i=v.length/3,k=i+(j===steps-1?1-steps:1);
        v.push(x+r*Math.sin(a),y,z+r*Math.cos(a));
        // A slim moulded highlight along the left shoulder of each tank.
        const light=gloss&&j===steps-2 ? .34 : 0;
        rgb.push(tint.r+(1-tint.r)*light,tint.g+(1-tint.g)*light,tint.b+(1-tint.b)*light);
        if(i>=steps)idx.push(i-steps,k-steps,i,i,k-steps,k);
      }
    }
    const top=v.length/3-steps;
    for(let j=1;j<steps-1;j++)idx.push(top,top+j,top+j+1);
    surface(v,rgb,idx);
  }

  // One cooled plinth with a recessed drain under all three spouts.
  const mid=-.71;
  box(ink,mid,1.296,.013,1.69,.09,.902);
  box(steel,mid,1.338,.274,1.65,.05,.352);
  box(ink,mid,1.361,.272,1.57,.018,.283);
  box(teal,mid,1.46,-.164,1.65,.308,.545);
  box(cream,mid,1.617,-.164,1.69,.073,.578);
  const flavours=[0xffbd3e,0xfa7589,0x92d754];
  for(let j=0;j<3;j++){
    const x=mid+(j-1)*.54,juice=flavours[j];
    turn(x,-.155,16,[
      [1.65,.229,ink],[1.69,.229,steel],[1.706,.21,juice,true],
      [2.044,.21,juice,true],[2.087,.201,cream],[2.096,.232,teal],
      [2.137,.232,mint],[2.182,.177,cream],[2.182,.105,cream],
      [2.211,.095,teal]
    ]);
    // Paddle, valve and downturned outlet above a cup-height opening.
    box(steel,x,1.713,.162,.116,.09,.275);
    box(ink,x,1.675,.27,.081,.118,.082);
    box(ink,x,1.803,.237,.059,.137,.06,-.24);
    box(cream,x,1.877,.218,.153,.079,.085,-.24);
    for(const dz of [-.083,0,.083])box(steel,x,1.371,.27+dz,.435,.012,.031);
  }

  // Matching nested paper cups, held in a lipped caddy. Leave the middle
  // of the stone sill free for passing a drink across.
  box(teal,.98,1.295,.65,.963,.089,.382);
  box(ink,.98,1.336,.65,.903,.021,.321);
  box(brass,.98,1.32,.844,.963,.027,.016);
  for(let j=0;j<3;j++){
    const rings=[[1.34,.081,cream],[1.39,.087,cream],[1.4,.089,flavours[j]],
      [1.465,.096,flavours[j]],[1.476,.097,cream]];
    let y=1.523;
    for(let k=0;k<4-j;k++,y+=.043)rings.push([y,.103,steel],[y+.012,.112,cream],[y+.028,.112,cream]);
    rings.push([y-.015,.096,cream],[y-.187,.073,ink]);
    turn(.98+(j-1)*.299,.65,10,rings);
  }
  const fitted=mergeGeometries(parts);
  fitted.computeBoundingBox();fitted.computeBoundingSphere();
  body.geometry=fitted;src.dispose();
}
