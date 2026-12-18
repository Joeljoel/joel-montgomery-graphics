import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';

// Separate scrolling phases for Palm (which coasts to a stop) and Summit.
// One tile in metres, sampled along the track rather than in world space.
const films=new Map();
export function filmMap(key){
  if(films.has(key))return films.get(key);
  const c=document.createElement('canvas'),w=c.width=256,h=c.height=768;
  const center=key==='summit'?'#bcf3ff53':'#70ddff83';
  const g=c.getContext('2d'),wash=g.createLinearGradient(0,0,w,0);
  for(const [u,color] of [[0,'#b3f6ff49'],[.16,'#92e7ff95'],[.5,center],[.84,'#92e7ff95'],[1,'#b3f6ff49']])wash.addColorStop(u,color);
  g.fillStyle=wash;g.fillRect(0,0,w,h);
  let seed=25;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<210;i++){
    const edge=i<68, x=edge?(i%2?35:221)+19*(rand()-.5):w*rand(),y=h*rand();
    const len=12+rand()**2*(edge?146:72),width=.55+rand()*(edge?2:1.35);
    for(const offset of [-h,0]){
      const a=y+offset;
      const fade=g.createLinearGradient(x,a,x,a+len);
      fade.addColorStop(0,'#ceffff00');fade.addColorStop(.69,edge?'#e2ffffa0':'#deffff57');fade.addColorStop(1,'#ceffff00');
      g.beginPath();g.moveTo(x,a);g.bezierCurveTo(x+4,a+.45*len,x-4,a+.7*len,x+1,a+len);
      g.strokeStyle=fade;g.lineWidth=width;g.stroke();
      if(i%4===0){g.fillStyle='#e6ffff85';g.beginPath();g.ellipse(x+3,a+.62*len,.9,1.8,0,0,Math.PI*2);g.fill()}
    }
  }
  for(let i=0;i<32;i++){
    const x=rand()*w,y=10+rand()*(h-20),r=4+rand()*12;
    g.beginPath();g.moveTo(x-r,y-6*rand());g.quadraticCurveTo(x,y+5*rand(),x+r,y-7*rand());
    g.strokeStyle='#efffff55';g.lineWidth=.65+rand();g.stroke();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapT=T.RepeatWrapping;
  films.set(key,map);return map;
}

export function pressureJets(root,stations){
  const count=stations.length;
  const fallback=new T.CylinderGeometry(.105,.17,.32,10).rotateX(Math.PI/2).translate(0,0,-.16);
  const metal=new T.MeshStandardMaterial({color:0x24466a,roughness:.34,metalness:.38,side:T.DoubleSide});
  // Short batches keep the opposite side of the park out of the frustum.
  const batches=[];
  for(let i=0;i<count;i+=16){
    const mounts=new T.InstancedMesh(fallback,metal,Math.min(16,count-i));
    mounts.name='Pressure shoes';root.add(mounts);batches.push(mounts);
  }
  parkAsset('PressureJet',model=>{
    const geo=model.getObjectByName('PressureJet')?.geometry;
    if(!geo?.attributes.color)return;
    for(const mounts of batches){mounts.geometry=geo;mounts.boundingSphere=null;}
    metal.vertexColors=true;metal.color.set(0xffffff);metal.needsUpdate=true;
    fallback.dispose();
  },'0.315.0-dev');
  // A narrowing core and feathered impact. V follows the jet, +Z is uphill.
  const pos=[],uv=[],idx=[],colors=[];
  for(let i=0;i<=12;i++){
    const t=i/12,r=.084+.044*t+.1*t**5;
    for(let j=0;j<=8;j++){
      const a=j*Math.PI/4;
      pos.push(r*Math.cos(a),r*Math.sin(a)*.72-.31*t*t,t*1.94);
      uv.push(j/8,t*.52);
      colors.push(1,1,1,(1-t**6)*(.67+.28*Math.cos(a*3)));
      if(i&&j){const k=i*9+j;idx.push(k-10,k-9,k,k-10,k,k-1)}
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,4));geometry.setIndex(idx);
  const map=filmMap('spray');
  const water=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,depthWrite:false,opacity:1.52}),count);
  water.renderOrder=2;
  const mist=new T.InstancedMesh(new T.OctahedronGeometry(1,0),new T.MeshBasicMaterial({
    color:0xe8ffff,transparent:true,opacity:.6,depthWrite:false}),count*4);
  mist.renderOrder=3;root.add(water,mist);
  const matrix=new T.Matrix4(),drop=new T.Matrix4(),p=new T.Vector3();
  stations.forEach(({base,dir,up},i)=>{
    const x=up.clone().cross(dir).normalize(),y=dir.clone().cross(x);
    matrix.makeBasis(x,y,dir).setPosition(base);
    batches[i>>4].setMatrixAt(i%16,matrix);water.setMatrixAt(i,matrix);
  });
  mist.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mist.boundingSphere=new T.Sphere();water.computeBoundingSphere();mist.boundingSphere.copy(water.boundingSphere);mist.boundingSphere.radius+=1;
  return (t,flow)=>{
    water.visible=mist.visible=flow>0;
    if(!flow)return;
    map.offset.y=-t*2.4%1;water.material.opacity=1.52*flow;mist.material.opacity=.58*flow;
    for(let i=0;i<count;i++){
      water.getMatrixAt(i,matrix);
      for(let j=0;j<4;j++){
        const u=(t*3.7+i*.317+j*.25)%1,r=.038*Math.sin(u*Math.PI);
        p.set((j-1.5)*.088,u*(.47-.82*u),.24+u*1.77).applyMatrix4(matrix);
        mist.setMatrixAt(i*4+j,drop.makeScale(r,r,r*1.23).setPosition(p));
      }
    }
    mist.instanceMatrix.needsUpdate=true;
  };
}
