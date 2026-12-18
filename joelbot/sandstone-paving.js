import * as T from './vendor/three.module.min.js';

// The fountain walk sets the module. Coordinates are in the park's local
// horizontal plane (+Z toward the ticket gate), never a mesh bounding box.
const width=1.8,depth=1.12,across=12,rows=16,density=50;
const dx=width*across,dz=depth*rows;
const gain=1.205; // the middle stone swatch is sRGB 235, not white
export function pavingUV(x,z){return [x/dx,-z/dz]}

function swatch(){
  const canvas=document.createElement('canvas'),w=Math.round(width*density),h=Math.round(depth*density);
  canvas.width=across*w+w/2;canvas.height=rows*h;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#b6aaa2';ctx.fillRect(0,0,canvas.width,canvas.height);
  let seed=778;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const tones=['#e7e5e2','#eeedeb','#e4e0df','#edebe8','#f3f2ee','#edecea','#eae9e7','#e8e5e3'];
  for(let j=0;j<rows;j++)for(let i=0;i<across;i++){
    const x=i*w+(j%2)*w/2,y=j*h;
    ctx.save();ctx.translate(x,y);
    ctx.fillStyle=tones[Math.floor(rand()*tones.length)];
    ctx.fillRect(1,1,w-2,h-2);
    ctx.fillStyle='#ffffffa8';ctx.fillRect(1,1,w-2,1.5);ctx.fillRect(1,2,1,h-3);
    ctx.fillStyle='#92654f24';ctx.fillRect(2,h-2,w-3,1);ctx.fillRect(w-2,2,1,h-4);
    // Sparse, bedded flecks and short worn patches along the joint.
    for(let k=0;k<86;k++){
      const u=rand()*(w-6)+3,v=rand()*(h-6)+3;
      ctx.fillStyle=rand()<.45?'#9266490c':'#ffffff30';
      ctx.fillRect(u,v,Math.min(w-u-2,1+rand()**3*17),.6+rand()*2.4);
    }
    for(let k=0;k<6;k++){
      ctx.fillStyle='#95766124';
      ctx.fillRect(3+rand()*(w-14),k%2?1:h-3,1+rand()*9,1+rand()*1.5);
    }
    ctx.restore();
    // Wrap the *same* half-block and its grain across the repeat.
    if(j%2&&i===across-1){
      ctx.drawImage(canvas,x+w/2,y,w/2,h,0,y,w/2,h);
    }
  }
  const repeat=document.createElement('canvas');repeat.width=w*across;repeat.height=rows*h;
  repeat.getContext('2d').drawImage(canvas,0,0);
  const map=new T.CanvasTexture(repeat);
  map.name='Park sandstone · running bond';
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
  map.anisotropy=4;
  return map;
}

export function parkPaving(){
  const map=swatch();
  const material=new T.MeshPhongMaterial({map,vertexColors:true,shininess:4,specular:0x151515});
  material.color.setScalar(gain);
  material.name='Park sandstone';
  // The existing plaza artwork stays in its original UVs. Its alpha
  // separates exposed stone from rubber and the segmented pool coping.
  function plaza(art){
    const m=new T.MeshPhongMaterial({map:art,shininess:4,specular:0x151515});
    m.name='Painted plaza sandstone';
    m.customProgramCacheKey=()=>'park-paving-v1';
    m.onBeforeCompile=shader=>{
      shader.uniforms.courses={value:map};
      shader.fragmentShader='uniform sampler2D courses;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        vec4 paintLayer=texture2D(map,vMapUv);
        vec2 stoneXZ=(vMapUv*vec2(1536.,1152.)-vec2(768.,612.))*.1;
        vec3 stoneColor=texture2D(courses,stoneXZ/vec2(${dx.toFixed(2)},${dz.toFixed(2)})).rgb*${gain};
        float mask=clamp(2.-2.*paintLayer.a,0.,1.);
        diffuseColor.rgb*=paintLayer.rgb*mix(vec3(1.),stoneColor,mask);
      `);
    };
    return m;
  }

  function batch(name){
    const pos=[],uv=[],tint=[],v=new T.Vector3(),c=new T.Color();
    function point(x,y,z){
      pos.push(x,y,z);uv.push(x/dx,-z/dz);tint.push(c.r,c.g,c.b);
    }
    function triangle(a,b,d,y,col){
      c.setHex(col);
      for(const [x,z] of [a,b,d])point(x,y,z);
    }
    function quad(a,b,d,e,y,col){
      c.setHex(col);
      for(const [x,z] of [a,b,d,a,d,e])point(x,y,z);
    }
    function rect(x0,x1,z0,z1,y,col){
      quad([x0,z0],[x0,z1],[x1,z1],[x1,z0],y,col);
    }
    // Move selected horizontal triangles out of the source bake. No new
    // layer, no overlapping cap and no material change on the fascia.
    function cap(m,col,omit=false){
      m.updateMatrix();c.setHex(col);
      const geo=m.geometry.clone(),{position:p,normal:n}=geo.attributes,idx=geo.index;
      const keep=[],index=i=>idx?idx.getX(i):i;
      const axis=new T.Matrix3().getNormalMatrix(m.matrix);
      for(let i=0;i<(idx?idx.count:p.count);i+=3){
        if(v.fromBufferAttribute(n,index(i)).applyMatrix3(axis).normalize().y<.999){
          keep.push(index(i),index(i+1),index(i+2));continue;
        }
        if(!omit)for(let j=0;j<3;j++){
          v.fromBufferAttribute(p,index(i+j)).applyMatrix4(m.matrix);point(v.x,v.y,v.z);
        }
      }
      geo.clearGroups();geo.setIndex(keep);m.geometry=geo;
    }
    function draw(parent){
      const geo=new T.BufferGeometry();
      for(const [key,data,count] of [['position',pos,3],['uv',uv,2],['color',tint,3]])
        geo.setAttribute(key,new T.Float32BufferAttribute(data,count));
      geo.computeVertexNormals();
      const mesh=new T.Mesh(geo,material);mesh.name=name;mesh.receiveShadow=true;parent.add(mesh);
    }
    return {triangle,quad,rect,cap,draw};
  }
  return {material,plaza,batch};
}
