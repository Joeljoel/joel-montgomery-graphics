import {poolLight} from './lighting.js';
import * as T from './vendor/three.module.min.js';
import {group,part,box,ball,ring,tube,rod,bake} from './models.js?v=0.1597.0-dev';

const cream=0xfff9e6,red=0xff4135,teal=0x008eaf;
const tileMaps=new Map();
// One repeating ceramic texture per colour. Box UVs are scaled in world units.
function ceramic(color){
  if(tileMaps.has(color))return tileMaps.get(color);
  const image=document.createElement('canvas');image.width=image.height=256;
  const pen=image.getContext('2d');
  pen.fillStyle=color;pen.fillRect(0,0,256,256);
  pen.fillStyle='#eaffff8c';pen.fillRect(0,0,256,256);
  for(let i=0;i<16;i++){
    const x=i%4*64,y=Math.floor(i/4)*64;
    pen.fillStyle=color;pen.fillRect(x+1,y+1,62,62);
    pen.fillStyle='rgba(255,255,255,'+(.055+.05*Math.sin(i*13))+')';pen.fillRect(x+1,y+1,62,62);
    const glaze=pen.createLinearGradient(x,y,x+58,y+65);
    glaze.addColorStop(0,'#faffff43');glaze.addColorStop(.53,'#ffffff06');glaze.addColorStop(1,'#00659213');
    pen.fillStyle=glaze;pen.fillRect(x+1,y+1,62,62);
    pen.fillStyle='#ffffff88';pen.fillRect(x+2,y+1,60,1);
    pen.fillStyle='#00487b28';pen.fillRect(x+2,y+61,60,2);
  }
  const tex=new T.CanvasTexture(image);tex.colorSpace=T.SRGBColorSpace;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;
  tileMaps.set(color,tex);return tex;
}
function slab(g,w,h,d,y,color,unit){
  const geo=new T.BoxGeometry(w,h,d);
  const uv=geo.attributes.uv;
  for(let i=0;i<uv.count;i++){
    const face=Math.floor(i/8);
    uv.setXY(i,uv.getX(i)*Math.max(1,Math.round((face===0?d:w)/unit))/4,
      uv.getY(i)*Math.max(1,Math.round((face===1?d:h)/unit))/4);
  }
  return part(g,geo,new T.MeshPhongMaterial({map:ceramic(color),shininess:66,specular:0x234466}),0,y,0);
}
function palm(g,x,y,z,size){
  const p=group(g,x,y,z);p.scale.setScalar(size);
  tube(p,0xac612c,[[0,0,0],[-.055,.34,0],[-.031,.72,0],[.062,1,0]],.042);
  // Ceramic planters and the raised bands on a palm trunk.
  rod(p,0x017d9e,0,.048,0,.184,.115,.153);
  rod(p,cream,0,.113,0,.193,.039);
  rod(p,0xf7cc71,0,.135,0,.164,.018);
  for(let i=1;i<=6;i++){
    const t=i/7;
    const x=-.07*Math.sin(t*Math.PI)+.062*t*t;
    rod(p,0xd38a41,x,t,0,.049,.03,.052);
  }
  const crown=group(p,.06,1,0);
  crown.name='Fronds';
  for(let i=0;i<10;i++){
    const a=i*2.4,leaf=group(crown);
    leaf.rotation.y=a;leaf.rotation.z=.3*(i%3)-.5;
    const geo=new T.BufferGeometry(),v=[],idx=[];
    const rib=[];
    for(let j=0;j<=24;j++){
      const t=j/24,w=.105*Math.sin(t*Math.PI)**.55;
      const h=.84*t*(1-t)-.08*t;
      const l=j===9||j===17?.36:1,r=j===12||j===20?.39:1;
      v.push(.61*t,h-w*.58*l,-w*l,.61*t,h,0,.61*t,h-w*.58*r,w*r);
      if(j%4===0)rib.push([.61*t,h,0]);
      if(j)for(const k of [j*3,j*3+1])idx.push(k-3,k-2,k,k,k-2,k+1);
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();
    const frond=part(leaf,geo,[0x1aaf67,0x7cd531,0x00996e][i%3]);
    const vein=tube(leaf,0xb3dc44,rib,.004);
    leaf.updateMatrix();
    for(const m of [frond,vein]){m.applyMatrix4(leaf.matrix);crown.add(m)}
    crown.remove(leaf);
  }
  for(let i=0;i<3;i++)ball(p,0xe8831f,.055+.061*Math.cos(i*2),.93,.061*Math.sin(i*2),.056);
  bake(p);
  bake(crown).material.side=T.DoubleSide;
  return p;
}
function platform(scene,b){
  const {w,d,h,x,z}=b,g=group(scene,x,h,z),depth=b.thickness||1.6;
  g.name=b.track?'Sprint track':'Tiled deck';
  const band=b.track?'#913dee':b.turf?'#007bcf':'#14b4ca';
  slab(g,w,depth-.22,d,-(depth+.22)/2,band,.5);
  const color=b.track?'#ff834f':b.turf==='#f1c074'?'#ffc342':b.turf?'#2bd4c1':'#93e7ef';
  slab(g,w,.22,d,-.11,color,.76);
  box(g,0x037eac,0,-.269,0,w+.024,.098,d+.024);
  for(const sign of [-1,1]){
    const n=Math.ceil(w/.68);
    for(let i=0;i<n;i++){
      box(g,i%2?cream:b.track?0xff3686:red,-w/2+(i+.5)*w/n,-.11,sign*(d/2-.074),w/n,.242,.19,.037);
    }
    box(g,cream,sign*(w/2-.055),-.11,0,.135,.235,d-.33,.03);
    if(b.track)box(g,cream,sign*2,.009,0,.08,.012,d);
    if(b.runway)for(const dz of [.7,1.17]){
      box(g,teal,.31*sign,.016,-d/2+dz,.764,.024,.155).rotation.y=-sign*.51;
    }
  }
  if(b.thickness){
    // Spaced chevrons give the tall wall-jump faces a sense of scale.
    for(const side of [-1,1])for(let y=1.35;y<h;y+=2.6){
      for(const dir of [-1,1])box(g,0xffdf62,side*(w/2+.015),y-h,.29*dir,.034,.135,.71).rotation.x=dir*.53;
    }
  }
  if(b.track)for(let i=0;i<23;i++)box(g,cream,-2.4,.018,d/2-4.5-i*5,.8,.014,.13);
  bake(g);
  return g;
}
function wheel(scene,x,z){
  const station=group(scene,x,-5,z);
  for(const sign of [-1,1]){
    box(station,red,sign*3.1,6,0,.8,13.6,.84).rotation.z=sign*.47;
  }
  box(station,cream,0,0,0,19,1.3,6,.48);bake(station);
  const hub=group(station,0,12,.76),cabins=[];
  for(const r of [8,9])ring(hub,cream,0,0,0,r,.15);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    box(hub,cream,Math.cos(a)*4.5,Math.sin(a)*4.5,0,9,.13,.18).rotation.z=a;
    const cabin=group(hub,Math.cos(a)*9,Math.sin(a)*9,.75);
    box(cabin,[red,teal,0xffae00][i%3],0,-.68,0,1.8,1.53,1.7,.31);
    box(cabin,0xb7f4ff,0,-.44,0,1.84,.57,1.73,.12);
    bake(cabin);cabins.push(cabin);
  }
  ball(hub,0xffc115,0,0,.46,1.3,1.3,.67);bake(hub);
  return t=>{hub.rotation.z=t*.107;for(const c of cabins)c.rotation.z=-hub.rotation.z};
}
function parasol(g,x,y,z,col){
  rod(g,cream,x,y+1.25,z,.066,2.5);
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5;
    const panel=part(g,new T.SphereGeometry(1.76,4,5,a,Math.PI/5,0,1.39),i%2?col:cream,x,y+2,z);
    panel.scale.y=.49;
    const t=a+Math.PI/10;
    const hem=ball(g,i%2?col:cream,x-1.66*Math.cos(t),y+2.16,z+1.66*Math.sin(t),.12,.19,.54);
    hem.rotation.y=t;
  }
  ball(g,col,x,y+2.91,z,.134);
}
function resort(scene){
  const animate=wheel(scene,23,-51);
  for(const [x,z,dir] of [[-25,-41,1],[37,-72,-1],[-35,-115,1],[31,-132,-1],[-26,-182,1],[34,-197,-1]]){
    const g=group(scene,x,-5,z);g.scale.x=dir;
    ball(g,0xffdb8b,1,-1,0,13,1.9,9);
    box(g,cream,-3,5,0,8,11,6,.65);
    for(let i=1;i<4;i++){
      box(g,0x269fc9,-3,i*3,0,8.06,1.67,6.05,.35);
      box(g,cream,-3,i*3-.9,0,8.78,.4,6.84,.18);
    }
    for(let i=0;i<12;i++)box(g,i%2?red:cream,-7+i*.72,10.7,3,.72,.94,1.1);
    rod(g,cream,0,12,0,.113,4);box(g,red,1,13.5,0,2,1,.1);
    for(const dx of [4,9])rod(g,cream,dx,3,2,.19,6);
    const path=[[0,10.67,0],[3,10,0],[5,7.5,1],[10,6.4,2],[11,5,5],[7,3.7,7],[4,2,5],[4,1,2]];
    tube(g,0xff7409,path,.99);
    tube(g,0xffcc39,path.map(([x,y,z])=>[x,y+.91,z]),.145);
    palm(g,-7,1,5,4.7);
    parasol(g,-3,.65,5.3,red);parasol(g,.55,.55,6.2,teal);
    for(const i of [-1,1]){
      box(g,cream,-3+i*.7,.89,6.5,.75,.21,1.87,.097);
      box(g,red,-3+i*.7,1.02,6.5,.63,.095,1.8);
    }
    bake(g);
    g.traverse(o=>{o.castShadow=false});
  }
  const clouds=group(scene),puff=new T.SphereGeometry(1,10,7);
  for(let i=0;i<24;i++){
    const x=Math.sin(i*2.4)*73,z=-53+Math.cos(i*2.4)*104,y=10+Math.sin(i*4)*7;
    // Keep the low backdrop clear of the relocated Canopy bridges.
    if(z>32&&x>-28&&x<32)continue;
    if(z< -100&&Math.abs(x)<24)continue;
    if(x>40&&z> -68&&z<25||x< -40)continue;
    for(let j=-2;j<=2;j++)part(clouds,puff,0xffffff,x+j*3,y-.48*j*j,z).scale.set(5,3-.38*j*j,3.8);
  }
  const bank=bake(clouds);bank.castShadow=false;
  return animate;
}
export function park(scene,{platforms,wall,blocksCamera},tide){
  const spin=resort(scene),obstacles=[];
  function register(g,b,bottom){
    const bounds={min:{x:b.x-b.w/2,y:bottom,z:b.z-b.d/2},max:{x:b.x+b.w/2,y:b.h,z:b.z+b.d/2}};
    const mats=[];
    g.traverse(m=>{if(m.isMesh)mats.push(m.material)});
    obstacles.push({bounds,mats,fade:1});
  }
  for(const b of platforms)if(!b.fragile&&!b.demo)register(platform(scene,b),b,b.h-(b.thickness||1.6));
  for(const [x,y,z,h] of [[-2.98,0,-1.58,2.15],[3.03,0,2.8,2.5],[3.94,.35,-21,2.6],[-4.48,.24,-44,2.4],[-3.4,3.15,-102,2.7]]){
    register(palm(scene,x,y,z,h),{x,z,h:y+h*1.28,w:h*.72,d:h*.72},y);
  }
  const g=group(scene,0,0,wall.z);
  // A see-through diamond fence marks surfaces that reject wall kicks.
  for(let x=-6;x<=6;x+=3){
    box(g,0x124674,x,2.16,0,.144,4.51,1.12,.048);
    box(g,0xffbf14,x,4.41,0,.25,.21,1.29,.05);
  }
  for(const sign of [-1,1])for(let k=-23;k<=23;k++){
    const base=k*.45;
    const low=Math.max(.16,2.25-6-base),high=Math.min(4.36,2.25+6-base);
    if(high<=low)continue;
    const y=(low+high)/2;
    const strand=box(g,0x215a80,sign*(base+y-2.25),y,sign*.025,.037,(high-low)*Math.SQRT2,.044);
    strand.rotation.z=-sign*Math.PI/4;
  }
  for(const side of [-1,1])box(g,0xff9d14,0,2,side*.53,1.88,1.76,.082,.04);
  // Lane flags sag between the posts above the dive gate.
  for(const sign of [-1,1]){
    rod(g,cream,sign*5.77,5.08,0,.052,1.37);
    ball(g,red,sign*5.77,5.83,0,.105);
  }
  const cord=x=>5.22+.016*x*x;
  tube(g,cream,[-5.77,-3,0,3,5.77].map(x=>[x,cord(x),0]),.022);
  const flags=group(g);
  for(let i=-8;i<=8;i++){
    const x=i*.66;
    const geo=new T.ConeGeometry(.37,.46,4);
    const flag=part(flags,geo,[red,cream,0xffbb13,teal][(i+8)%4],x,cord(x)-.22,0);
    flag.rotation.z=Math.PI;flag.scale.z=.045;
  }
  const cloth=bake(flags).geometry.attributes.position;
  cloth.setUsage(T.DynamicDrawUsage);
  const rest=cloth.array.slice(),palms=[];
  scene.traverse(o=>{if(o.name==='Fronds')palms.push(o)});
  box(g,cream,0,4.4,0,12.08,.135,1.24);
  box(g,red,0,.125,0,12.1,.195,1.25);
  for(const sign of [-1,1]){
    for(const x of [-3.8,3.8]){
      for(let i=0;i<8;i++){
        part(g,new T.TorusGeometry(.46,.135,8,8,Math.PI/4),i%2?cream:red,x,2.25,sign*.73).rotation.z=i*Math.PI/4;
      }
    }
    for(const y of [1.56,2.28])for(const side of [-1,1]){
      box(g,cream,side*.36,y,sign*.627,.88,.205,.044).rotation.z=side*.51;
    }
  }
  bake(g);register(g,wall,-.25);
  for(const sign of [-1,1]){
    for(const b of [{x:sign*5.08,z:-33,w:.16,d:14,h:0},{x:0,z:-33+sign*7.08,w:10,d:.16,h:0}]){
      const side=group(scene,b.x,0,b.z);
      poolLight(slab(side,b.w,15,b.d,-7.5,'#058abc',.72).material,tide);
      register(side,b,-15);
    }
  }
  poolLight(slab(group(scene,0,0,-33),10,.3,14,-14,'#069bb6',1).material,tide);
  const buoys=group(scene);
  for(const z of [-30.2,-35.8]){
    box(buoys,cream,0,.015,z,10,.026,.026);
    for(let i=-4;i<=4;i++)ball(buoys,i%2?red:cream,i,.01,z,.145,.115,.115);
  }
  bake(buoys);
  return (s,eye)=>{
    spin(s.time);buoys.position.y=.027*Math.sin(3*s.time);
    // A shared breeze travels across the park. Only the free tips flutter.
    const breeze=s.time*1.65;
    palms.forEach((crown,i)=>{
      crown.rotation.x=.055*Math.sin(breeze+i);
      crown.rotation.z=.079*Math.sin(breeze+i*.83)+.028*Math.sin(breeze*2.4+i);
    });
    for(let i=0;i<cloth.count;i++){
      const x=rest[i*3],y=rest[i*3+1],z=rest[i*3+2];
      const distance=Math.max(0,cord(x)-y-.05);
      const a=.34+.26*Math.sin(breeze*2.6-x*1.7)+.11*Math.sin(breeze*5-x);
      cloth.setXYZ(i,x,y+distance*(1-Math.cos(a)),z+distance*Math.sin(a));
    }
    cloth.needsUpdate=true;
    for(const o of obstacles){
      const target=blocksCamera(o.bounds,eye)?.13:1;
      o.fade+=(target-o.fade)*(1-Math.exp(-21*s.elapsed));
      const ghost=o.fade<.994;
      for(const m of o.mats){
        if(m.transparent!==ghost){m.transparent=ghost;m.depthWrite=!ghost;m.needsUpdate=true}
        m.opacity=ghost?o.fade:1;
      }
    }
  };
}
