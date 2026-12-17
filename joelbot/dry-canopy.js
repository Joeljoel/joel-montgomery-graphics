import {bedMarks} from './bed-marks.js?v=0.173.0-dev';
// Pre-refill finishes only. The river bed and the spillway share the playable
// contours. Switching the colour buffer does not displace any vertices.
import * as T from './vendor/three.module.min.js';
import {box,group,bake,part} from './models.js?v=0.10.0';

export function dryCanopy(live,cn,fall,poolY){
  const {groundAt,channelAt,levels}=cn.geom;
  const details=group(live);
  bedMarks(details,cn);
  const hollows=[...cn.puddles,{x:73,z:-13,r:2.05},{x:84,z:-7,r:1.45},
    {x:204,z:-70,r:2.45},{x:213,z:-54,r:1.95}];
  // Uneven wet margins and a narrow sky reflection around the far lip.
  const corners=[],tones=[],tint=new T.Color();
  function triangle(a,b,c,color){
    corners.push(...a,...b,...c);
    tint.setHex(color);for(let i=0;i<3;i++)tones.push(tint.r,tint.g,tint.b);
  }
  for(const {x,z,r} of hollows){
    const y=groundAt(x,z)+.038;
    const point=(i,k,lift=0)=>{
      const a=i*Math.PI/16,f=k*r*(1+.14*Math.cos(3*a+x)+.07*Math.sin(5*a+z));
      return [x+f*Math.cos(a),y+lift,z+.64*f*Math.sin(a)];
    };
    for(let i=0;i<32;i++){
      const a=point(i,1),b=point(i+1,1),c=point(i,1.21),d=point(i+1,1.21);
      triangle([x,y,z],b,a,0x67adb3);triangle(a,b,d,0x987550);triangle(a,d,c,0x987550);
      if(i>16&&i<29)triangle(a,point(i+1,.91,.012),b,0xb7e0d7);
    }
  }
  const patches=new T.BufferGeometry();
  patches.setAttribute('position',new T.Float32BufferAttribute(corners,3));
  patches.setAttribute('color',new T.Float32BufferAttribute(tones,3));
  patches.computeVertexNormals();
  part(details,patches,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide})).castShadow=false;
  const feet=group(details);
  function footing(x,z){
    const h=groundAt(x,z);
    if(h>levels.water-.24)return;
    box(feet,0xb19873,x,h+.09,z,.76,.49,.76);
    box(feet,0xe6cfa5,x,h+.34,z,.74,.09,.74);
    box(feet,0x514942,x,h+.43,z,.53,.11,.53);
  }
  const waterline={value:-100};
  function shoreline(material){
    material.onBeforeCompile=shader=>{
      shader.uniforms.courtSurface=waterline;
      const vary='varying vec3 submerged; varying float bankHeight;\n';
      shader.vertexShader=vary+'attribute vec3 wetTint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nsubmerged=wetTint;bankHeight=position.y;');
      shader.fragmentShader=vary+'uniform float courtSurface;\n'+shader.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\nfloat immersed=1.-smoothstep(courtSurface-.055,courtSurface,bankHeight);diffuseColor.rgb=mix(diffuseColor.rgb,submerged*.78,immersed);')
        .replace('#include <specularmap_fragment>','#include <specularmap_fragment>\nspecularStrength*=1.+immersed*.6;');
    };
  }
  let terrain,wet,dry;
  function prepare(geo){

    terrain=geo;wet=geo.attributes.color;dry=wet.clone();
    const pos=geo.attributes.position,sand=new T.Color(0xeac992),damp=new T.Color(0x926d4e);
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i),lane=channelAt(x,z);
      if(!lane||lane===3||y>levels.water+.35)continue;
      const a=Math.sin(x*.52+z*.23),b=Math.cos(z*.73-x*.19);
      let stain=.16+.09*a+.06*b+.05*Math.sin(x*2.7-z*4.1);
      stain+=.33*Math.max(0,1-5*Math.abs(y-levels.water+.32+.11*a));
      for(const q of hollows){
        const dx=x-q.x,dz=(z-q.z)*1.45;
        stain+=.48*Math.max(0,1-(dx*dx+dz*dz)/(4*q.r*q.r));
      }
      tint.copy(sand).lerp(damp,Math.min(1,stain));
      dry.setXYZ(i,tint.r,tint.g,tint.b);
    }
    geo.setAttribute('wetTint',wet);
    geo.setAttribute('color',dry);
  }
  // One curved stone lining, UVs follow the same wall stations as the grate.
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
  const ctx=canvas.getContext('2d');
  let seed=71;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const grad=ctx.createLinearGradient(0,0,0,256);
  for(const [p,c] of [[0,'#655545'],[.1,'#ab946f'],[.64,'#998663'],[.91,'#627059'],[1,'#3d5145']])grad.addColorStop(p,c);
  ctx.fillStyle=grad;ctx.fillRect(0,0,512,256);
  // Mottled mineral blooms break up the vertical drip lines.
  for(let i=0;i<2700;i++){
    const x=rand()*512,y=rand()*256;
    ctx.fillStyle=i%3?'rgba(48,42,30,.046)':'rgba(250,229,190,.078)';
    ctx.beginPath();ctx.ellipse(x,y,2+rand()*9,2+rand()*14,rand(),0,Math.PI*2);ctx.fill();
  }
  for(let i=0;i<740;i++){
    const x=rand()*512,h=rand()**2*225+15;
    ctx.fillStyle=i%3?'rgba(49,48,39,.045)':'rgba(255,221,170,.09)';
    ctx.fillRect(x,rand()*70,rand()*4,h);
  }
  for(let j=0;j<13;j++){
    const x=j*42;
    ctx.fillStyle='#44352866';ctx.fillRect(x,0,1,256);
    ctx.fillStyle='#fff6cb44';ctx.fillRect(x+1,0,1,256);
    for(let i=0;i<75;i++){
      const u=rand()*2-1;
      ctx.fillStyle=i%2?'#40532388':'#78823399';
      ctx.fillRect(x+u*11,rand()**2*(1-Math.abs(u))*(70+50*Math.sin(j)),1+rand()*4,3+rand()*12);
    }
  }
  const verts=[],uv=[],idx=[];
  fall.wall.forEach(([x,z],i)=>{
    const [a,b]=fall.path[i],n=i*3;
    for(const f of [0,.18,1]){
      // The coping projects farther than the wall. Splay out the stone toe
      // to meet the curved waterline between the lower-resolution rim points.
      const offset=f===1 ? .62 : .82;
      verts.push(x+offset*(a-x),poolY-.15+f*(fall.top-poolY+.15),z+offset*(b-z));
      uv.push(i/(fall.wall.length-1),f);
    }
    if(i)for(const k of [n,n+1])idx.push(k-3,k-2,k,k,k-2,k+1);
  });
  const face=new T.BufferGeometry();face.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  face.setAttribute('uv',new T.Float32BufferAttribute(uv,2));face.setIndex(idx);face.computeVertexNormals();
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const lining=part(live,face,new T.MeshBasicMaterial({map,side:T.DoubleSide}));lining.castShadow=false;
  return {footing,prepare,shoreline,finish(){bake(feet).castShadow=false},update(){
    lining.visible=cn.fill<1;
    details.visible=cn.fill===0;
    waterline.value=cn.fill>0?cn.river.surface:-100;
  }};
}
