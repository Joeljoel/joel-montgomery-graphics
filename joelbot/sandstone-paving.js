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

// One signed distance field in metre coordinates. Resolve the edge and both
// narrow border courses per fragment, independently of the painted tile map.
function fountainWalk(){
  const size=768,ppm=6,half=size/(2*ppm);
  const field=new Float32Array(size*size),band=1.25,radius=2.14;
  const union=(a,b,k)=>{
    const h=Math.max(0,k-Math.abs(a-b));
    return Math.min(a,b)-h*h/(4*k);
  };
  for(let j=0;j<size;j++){
    const z=(j+.5)/ppm-half;
    for(let i=0;i<size;i++){
      const x=(i+.5)/ppm-half;
      field[j*size+i]=Math.abs(Math.sqrt(x*x+z*z)-16.35)-radius;
    }
  }
  // Trim each branch to its nearest point *before* rounding its junctions
  // with the network. Shared widths therefore survive even tight bends.
  function run(points,fillet=4.8){
    const curve=new T.CubicBezierCurve(...points.map(([x,z])=>new T.Vector2(x,z-8)));
    const path=curve.getSpacedPoints(Math.ceil(curve.getLength()*1.6));
    const pad=radius+5.4+band;
    const lo=k=>Math.max(0,Math.floor((half+Math.min(...path.map(p=>p[k]))-pad)*ppm));
    const hi=k=>Math.min(size,Math.ceil((half+Math.max(...path.map(p=>p[k]))+pad)*ppm));
    const x0=lo('x'),x1=hi('x'),z0=lo('y'),z1=hi('y'),w=x1-x0;
    const nearest=new Float32Array(w*(z1-z0)).fill(Infinity);
    for(let n=1;n<path.length;n++){
      const a=path[n-1],b=path[n],dx=b.x-a.x,dz=b.y-a.y,inv=1/(dx*dx+dz*dz);
      const left=Math.floor((half+Math.min(a.x,b.x)-pad)*ppm),right=Math.ceil((half+Math.max(a.x,b.x)+pad)*ppm);
      const top=Math.floor((half+Math.min(a.y,b.y)-pad)*ppm),bottom=Math.ceil((half+Math.max(a.y,b.y)+pad)*ppm);
      for(let j=top;j<bottom;j++){
        const z=(j+.5)/ppm-half-a.y;
        for(let i=left;i<right;i++){
          const x=(i+.5)/ppm-half-a.x,t=Math.max(0,Math.min(1,(dx*x+dz*z)*inv));
          const index=(j-z0)*w+i-x0;
          nearest[index]=Math.min(nearest[index],(x-t*dx)**2+(z-t*dz)**2);
        }
      }
    }
    for(let j=z0;j<z1;j++)for(let i=x0;i<x1;i++){
      const index=j*size+i;
      field[index]=union(field[index],Math.sqrt(nearest[(j-z0)*w+i-x0])-radius,fillet);
    }
  }
  // Twin approaches at the Gap and ticket gate, separated by rounded
  // sandstone islands. East leg turns inboard before the beach shoulder.
  run([[-.6,-42],[-2,-29],[-13.6,-27],[-13.6,-1]]);
  run([[.6,-42],[2,-29],[7.5,-26],[5,-7.5]]);
  run([[-.55,58],[-.55,42],[-12.8,39],[-10.4,20.6]]);
  run([[.55,58],[.55,42],[12.8,39],[10.4,20.6]]);
  // The shop forecourt, Palm gate and Filter Works threshold. Stay north
  // of the slide catch pool and south of the wave basin.
  run([[-35.7,-20.3],[-28,-14.5],[-24,-4],[-15,1.6]],3.3);
  run([[-51,1],[-37,1],[-30,5.9],[-16.2,6.5]],3.3);
  run([[48,25],[34,25],[22,20],[13.6,17]],3.3);
  // Branch fillets belong on the outside of the circuit only.
  const mid=size/2,inner=Math.ceil(16.35*ppm);
  for(let j=mid-inner;j<mid+inner;j++)for(let i=mid-inner;i<mid+inner;i++){
    const x=(i+.5-mid)/ppm,z=(j+.5-mid)/ppm;
    field[j*size+i]=Math.max(field[j*size+i],16.35-radius-Math.sqrt(x*x+z*z));
  }
  const pixels=new Uint8Array(field.length);
  for(let i=0;i<field.length;i++)pixels[i]=Math.round(255*T.MathUtils.clamp(.5+field[i]/(2*band),0,1));
  const map=new T.DataTexture(pixels,size,size,T.RedFormat);
  map.name='Fountain walk · signed distance';
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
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
    const walk=fountainWalk();
    const m=new T.MeshPhongMaterial({map:art,shininess:4,specular:0x151515});
    m.name='Painted plaza sandstone';
    m.customProgramCacheKey=()=>'park-paving-v2';
    m.onBeforeCompile=shader=>{
      shader.uniforms.courses={value:map};
      shader.uniforms.walkField={value:walk};
      shader.fragmentShader='uniform sampler2D walkField; uniform sampler2D courses;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        vec4 paintLayer=texture2D(map,vMapUv);
        vec2 stoneXZ=(vMapUv*vec2(1536.,1152.)-vec2(768.,612.))*.1;
        vec3 stoneColor=texture2D(courses,stoneXZ/vec2(${dx.toFixed(2)},${dz.toFixed(2)})).rgb*${gain};
        float mask=clamp(2.-2.*paintLayer.a,0.,1.);
        vec2 plan=vec2(stoneXZ.x,-stoneXZ.y-8.);
        float edge=(texture2D(walkField,plan/128.+.5).r-.5)*2.5;
        float aa=clamp(.58*fwidth(edge),.006,.65);
        vec3 border=mix(vec3(.51,.212,.103),vec3(.947,.738,.478),smoothstep(-.045-aa,-.045+aa,edge));
        vec3 walk=mix(vec3(.712,.366,.191),border,smoothstep(-.17-aa,-.17+aa,edge));
        // Alpha reserves the existing segmented coping. Retain the original
        // mottling and baked contact shade in the coloured courses.
        float ink=(1.-smoothstep(.115-aa,.115+aa,edge))*mask;
        paintLayer.rgb*=mix(vec3(1.),walk/vec3(.863,.631,.347),ink);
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
    function draw(parent,detail){
      const geo=new T.BufferGeometry();
      if(detail){
        // Keep the original flat vertices intact. Index the fitted faces in the
        // same material, sampling inside one tile for surfaces without joints.
        const indices=Array.from({length:pos.length/3},(_,i)=>i);
        detail((col,points,laid=false)=>{
          const first=pos.length/3;
          for(const [x,y,z,tone=col] of points){
            c.setHex(tone);
            pos.push(x,y,z);tint.push(c.r,c.g,c.b);
            if(laid)uv.push(x/dx,-z/dz);
            else uv.push(.5/across,1-.5/rows);
          }
          for(let j=2;j<points.length;j++)indices.push(first,first+j-1,first+j);
        });
        geo.setIndex(indices);
      }
      for(const [key,data,count] of [['position',pos,3],['uv',uv,2],['color',tint,3]])
        geo.setAttribute(key,new T.Float32BufferAttribute(data,count));
      geo.computeVertexNormals();
      const mesh=new T.Mesh(geo,material);mesh.name=name;mesh.receiveShadow=true;parent.add(mesh);
    }
    return {triangle,quad,rect,cap,draw};
  }
  return {material,plaza,batch};
}

// The upper Palm landing between the lift, gondola and Battery Pond. Cut
// the four openings from the running bond itself. The box underneath has
// no top face. All coordinates are local to the park, in metres.
export function pondTerrace(face){
  const y=22,holes=[];
  const at=([x,z],h=y)=>[x,h,z];
  const join=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  // Clockwise on plan, starting at the north-west chamfer.
  const outline=(x,z,w,d,k)=>[
    [x-w+k,z-d],[x+w-k,z-d],[x+w,z-d+k],[x+w,z+d-k],
    [x+w-k,z+d],[x-w+k,z+d],[x-w,z+d-k],[x-w,z-d+k]
  ];
  const band=(outer,inner,tone)=>{
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      face(tone,[outer[i],inner[i],inner[j],outer[j]]);
    }
  };

  // The spreading fig has a broader collar than the spire. A thin mortar
  // reveal separates eight cut sandstone blocks from the surrounding
  // field. The bevel drops inwards, keeping the walking edge flush.
  function well(x,z,w,d,k,seed){
    const loop=(s,h=0)=>outline(x,z,w-s,d-s,k-(2-Math.SQRT2)*s).map(p=>at(p,y+h));
    const edge=loop(0),rim=loop(.04),lip=loop(.245),liner=loop(.29,-.03),toe=loop(.298,-.066);
    holes.push(edge);
    const joint=(a,b)=>join(a,b,.032/Math.hypot(a[0]-b[0],a[2]-b[2]));
    const stone=[0xffd99e,0xe9ad76,0xf8c98b,0xeeb379,0xffd69b,0xe8a86f,0xfbd199,0xedb77e];
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      // Carry the end of each mortar joint into the two adjacent strips.
      const a=joint(rim[i],rim[j]),b=joint(lip[i],lip[j]);
      face(0x966243,[edge[i],rim[i],a,rim[j],edge[j]]);
      face(0x966243,[rim[i],lip[i],b,a]);
      face(stone[(i+seed)%8],[a,b,lip[j],rim[j]]);
      face(0xb77349,[liner[j],lip[j],b,lip[i],liner[i]]);
    }
    band(liner,toe,0x593723);

    // Sloped loam, shaded under the lip and highest at the trunk. Keep a
    // level centre for both Forest tiers and the cold-load trunk.
    const centre=[x,y,z],core=[],earth=[];
    const soil=[0x79462a,0x633820,0x875233,0x714025,0x905c36];
    for(let i=0;i<8;i++){
      const a=toe[i],b=toe[(i+1)%8];
      for(let j=0;j<2;j++){
        const n=i*2+j,t=n*2.39+seed,pt=join(a,b,j*(.47+.11*Math.sin(t)));
        earth.push(join(centre,pt,.74+.065*Math.cos(t*3)));
        earth[n][1]=y-.042+.014*Math.sin(t*4);
        earth[n].push(soil[(n+seed)%5]);
        const base=join(centre,pt,.51+.04*Math.sin(t*2));
        core.push([base[0],y,base[2],soil[(3*n+seed)%5]]);
      }
    }
    centre.push(0x3f261a);
    for(let i=0;i<16;i++){
      const j=(i+1)%16,a=toe[i>>1],b=toe[((i>>1)+1)%8];
      if(i%2===0)face(0x50301e,[a,earth[i],earth[j]]);
      else{
        face(0x5f3922,[a,earth[i],b]);
        face(0x4f2d1b,[b,earth[i],earth[j]]);
      }
      face(0x633820,[earth[i],core[i],core[j],earth[j]]);
      face(0x633820,[core[i],centre,core[j]]);
    }
  }
  well(-118,-62,1.72,1.48,.78,2);
  well(-104,-52,1.36,1.24,.43,0);

  // Two flush shoe scrapers match the clear openings, set back from the
  // actual sill and gate. Powder-coated returns, a brass safety edge and
  // crosswise metal treads alternate with the dark drainage slots.
  function threshold(x,w,end){
    const start=-51.52,mid=(start+end)/2,d=(end-start)/2;
    const loop=(s,k)=>outline(x,mid,w-s,d-s,k).map(p=>at(p));
    const cut=loop(0,.26),frame=loop(.042,.23),trim=loop(.125,.18),lip=loop(.174,.15);
    holes.push(cut);
    band(cut,frame,0x614334);
    band(frame,trim,0x225467);
    band(trim,lip,0x83b8ba);
    const l=x-w+.27,r=x+w-.27,n=start+.27,s=end-.27;
    const left=[[l,y,n]],right=[[r,y,n]];
    const strip=(z,h,col)=>{
      const a=[l,y+h,z],b=[r,y+h,z];
      face(col,[left.at(-1),a,b,right.at(-1)]);
      left.push(a);right.push(b);
    };
    const step=(s-.21-n)/8;
    for(let i=0;i<8;i++){
      strip(n+(i+.24)*step,-.012,0x254554);
      strip(n+(i+.42)*step,0,0xafcace);
      strip(n+(i+1)*step,0,0x678e9b);
    }
    strip(s-.15,0,0x143446);
    strip(s,0,0xffbc28);
    // The two inner cheeks follow every tread, including the shallow slots.
    const sides=[[left[0],right[0]],right,[right.at(-1),left.at(-1)],left.reverse()];
    for(let i=0;i<4;i++){
      face(0x143446,[lip[2*i],...sides[i],lip[2*i+1]]);
      face(0x143446,[lip[2*i+1],sides[i].at(-1),lip[(2*i+2)%8]]);
    }
  }
  threshold(-117.5,1.94,-49.56);
  threshold(-112,1.8,-49.56);

  const border=[[-124,-65],[-100,-65],[-100,-49],[-124,-49]].map(p=>at(p));
  const plan=loop=>loop.map(([x,,z])=>new T.Vector2(x,z));
  const points=border.concat(...holes);
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(plan(border),holes.map(plan)))
    face(0xe7bb89,[points[a],points[c],points[b]],true);
}
