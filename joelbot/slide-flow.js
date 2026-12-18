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
  if(key==='spray'){
    g.clearRect(0,0,w,h);
    g.fillStyle=wash;g.fillRect(0,0,w,h);
    for(let i=0;i<1800;i++){
      const x=w*rand(),y=h*rand(),r=1+rand()**2*9;
      g.fillStyle=i%3?'#fafffff0':'#a4edfabb';
      for(const offset of [-h,0,h]){
        g.beginPath();g.ellipse(x,y+offset,r,2.1*r,.18*rand(),0,2*Math.PI);g.fill();
      }
    }
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapT=T.RepeatWrapping;
  films.set(key,map);return map;
}

export function flowingSurface(map){
  return new T.MeshPhongMaterial({map,side:T.DoubleSide,transparent:true,
    depthWrite:false,forceSinglePass:true,specular:0x446675,shininess:38});
}

// Substitute the upper wall quads, sharing the sweep's actual boundary
// vertices. The hole follows the rolled wall even on the steep jet climb.
export function jetPockets(course,points,indices,jets){
  const step=course.length/(course.track.length-1);
  const vertex=i=>new T.Vector3().fromArray(points,i*3);
  const add=p=>points.push(p.x,p.y,p.z)/3-1;
  const omit=new Set(),patch=[],blend=[];
  // Preserve the smooth shading of the uncut sweep around the emboss.
  const smooth=new T.BufferGeometry();
  smooth.setAttribute('position',new T.Float32BufferAttribute(points,3));
  smooth.setIndex(indices);
  smooth.computeVertexNormals();
  const original=i=>new T.Vector3().fromBufferAttribute(smooth.attributes.normal,i);
  for(const [a,b,tag] of course.spans){
    if(tag!=='b')continue;
    // Leave a clear reach at the change of pitch on the steep return.
    // The first pair sits high, then the ports follow the low hand clearance.
    const steep=course.leg==='b'&&a<60;
    const count=Math.ceil((b-a-1)/3.2);
    for(let pair=0;pair<count;pair++)for(const side of [-1,1]){
      const low=steep&&pair>0;
      const s=low?T.MathUtils.lerp(a+6.1,b-2.88,(pair-1)/(count-2))
        :T.MathUtils.lerp(a+1,b-2.25,pair/(count-1));
      const start=Math.floor((s-.44)/step),end=Math.ceil((s+.94)/step);
      const toe=i=>i*6+(side>0?4:1),lip=i=>toe(i)+side;
      for(let i=start;i<end;i++)omit.add(Math.min(toe(i),lip(i)));
      const wall=(k,v)=>{
        const j=Math.min(end-1,Math.floor(k));
        const row=i=>vertex(toe(i)).lerp(vertex(lip(i)),v);
        return row(j).lerp(row(j+1),k-j);
      };
      const k=s/step,v=low?.274:.634;
      const center=wall(k,v);
      const along=wall(k+.15,v).sub(wall(k-.15,v)).normalize();
      const rise=wall(k,1).sub(wall(k,0)).normalize();
      const normal=along.clone().cross(rise).multiplyScalar(side).normalize();
      const up=normal.clone().cross(along).multiplyScalar(side).normalize();
      const dir=along.clone().multiplyScalar(.94).addScaledVector(normal,.34).normalize();
      const base=center.clone().addScaledVector(normal,-.055);
      const across=up.clone().cross(dir).normalize();
      jets.push({base,dir,up,course,s,v,side});

      // Wind from the short upstream cheek around the longer downstream
      // scallop. The last ring is welded to both edges of the channel.
      const border=[];
      const n=end-start;
      const split=j=>{
        const i=Math.floor(j*n/8),lo=Math.ceil(i*8/n),hi=Math.ceil((i+1)*8/n);
        return i+(j-lo)/(hi-lo);
      };
      for(let j=0;j<8;j++)border.push([start+split(j),0]);
      for(let j=0;j<4;j++)border.push([end,j/4]);
      for(let j=0;j<8;j++)border.push([end-split(j),1]);
      for(let j=0;j<4;j++)border.push([start,1-j/4]);
      const rings=[];
      for(let row=0;row<=7;row++){
        const ids=[];
        for(let j=0;j<24;j++){
          const [u,h]=border[j];
          if(row===7){
            ids.push(Number.isInteger(u)&&(h===0||h===1)?(h?lip(u):toe(u)):add(wall(u,h)));
            continue;
          }
          // Match the 24-sided machined bezel. Local X is reversed
          // on the opposite bank so both scallops point uphill.
          const angle=(j-10)*Math.PI/12,cs=Math.cos(angle),sn=Math.sin(angle);
          const rim=base.clone().addScaledVector(across,side*cs*.04897).addScaledVector(up,sn*.04897);
          const t=row/6;
          const outer=wall(k+cs*(cs>0?.88:.4)/step,v+(low?.164:.27)*sn);
          // Ease the pressed cheek back to the original wall tangent.
          const depth=outer.clone().sub(rim).dot(normal);
          const p=rim.lerp(outer,t).addScaledVector(normal,depth*t*(1-t)*(2*t-1));
          ids.push(add(p));
        }
        rings.push(ids);
      }
      for(let j=0;j<24;j++){
        const [u,h]=border[j],i=Math.min(end-1,Math.floor(u));
        const at=k=>original(toe(k)).lerp(original(lip(k)),h);
        const target=at(i).lerp(at(i+1),u-i);
        for(let r=4;r<=7;r++)blend.push([rings[r][j],target,(r-3)/4]);
      }
      for(let r=1;r<rings.length;r++)for(let j=0;j<24;j++){
        const i=(j+1)%24,A=rings[r-1],B=rings[r];
        const tri=(x,y,z)=>{if(x!==y&&y!==z&&z!==x)patch.push(x,side>0?z:y,side>0?y:z)};
        // On a steep wall the outer band can become concave near a
        // station corner. Choose its interior diagonal in the wall plane.
        const forward=(a,b,c)=>{
          const p=vertex(a);
          return vertex(b).sub(p).cross(vertex(c).sub(p)).dot(normal)*side;
        };
        if(r===7&&(forward(A[j],B[j],B[i])<0||forward(A[j],B[i],A[i])<0)){
          tri(A[j],B[j],A[i]);tri(A[i],B[j],B[i]);
        }else{
          tri(A[j],B[j],B[i]);tri(A[j],B[i],A[i]);
        }
      }
    }
  }
  let write=0;
  for(let i=0;i<indices.length;i+=6){
    if(omit.has(indices[i]))continue;
    for(let j=0;j<6;j++)indices[write++]=indices[i+j];
  }
  indices.length=write;
  for(const i of patch)indices.push(i);
  return normals=>{
    const value=new T.Vector3();
    for(const [id,target,t] of blend){
      value.fromBufferAttribute(normals,id).lerp(target,t).normalize();
      normals.setXYZ(id,value.x,value.y,value.z);
    }
  };
}

export function pressureJets(root,stations){
  const count=stations.length;
  const fallback=new T.CylinderGeometry(.082,.083,.01,24).rotateX(Math.PI/2).translate(0,0,-.005);
  const metal=new T.MeshStandardMaterial({color:0x24466a,roughness:.34,metalness:.38,side:T.DoubleSide});
  // Short batches keep the opposite side of the park out of the frustum.
  const batches=[];
  for(let i=0;i<count;i+=16){
    const mounts=new T.InstancedMesh(fallback,metal,Math.min(16,count-i));
    mounts.name='Pressure ports';root.add(mounts);batches.push(mounts);
  }
  parkAsset('PressureJet',model=>{
    const geo=model.getObjectByName('PressureJet')?.geometry;
    if(!geo?.attributes.color)return;
    for(const mounts of batches){mounts.geometry=geo;mounts.boundingSphere=null;}
    metal.vertexColors=true;metal.color.set(0xffffff);metal.needsUpdate=true;
    fallback.dispose();
  },'0.319.0-dev');
  // Pre-sweep each plume over the actual bank. The first few centimetres
  // leave the ferrule, then the fan washes down the cheek onto the film.
  const pos=[],uv=[],idx=[],colors=[],centres=[];
  const matrix=new T.Matrix4(),drop=new T.Matrix4(),p=new T.Vector3();
  const rows=16,cols=6;
  stations.forEach(({base,dir,up,course,s,v,side},i)=>{
    const x=up.clone().cross(dir).normalize(),y=dir.clone().cross(x);
    matrix.makeBasis(x,y,dir).setPosition(base);
    batches[i>>4].setMatrixAt(i%16,matrix.scale(new T.Vector3(.59,.59,.59)));
    const span=Math.min(2.85+.25*Math.sin(i*3),course.length-s-.04);
    for(let j=0;j<=rows;j++){
      const t=j/rows,dist=t*span;
      const q=course.path((s+dist)/course.length);
      const width=.044+.33*(1-Math.exp(-7*t))*(1-.34*t);
      for(let h=0;h<=cols;h++){
        const u=h/cols,lateral=2*u-1;
        const at=1.42+.54*v*Math.exp(-5*t)-.68*t+width*lateral;
        const dx=side*at;
        const z=.05+.20*T.MathUtils.clamp((at-1)/.42,0,1)+.88*Math.max(0,at-1.42)/.54;
        const crest=(1-lateral*lateral)*(.074+.03*Math.sin(21*t+i))*(1-t);
        const height=z+.022+crest;
        if(q.roll)p.fromArray(course.section(q,dx,height));
        else p.set(q.x+dx*Math.cos(q.face),q.y+height+.26*dx*q.bank,q.z-dx*Math.sin(q.face));
        if(j===0)p.copy(base).addScaledVector(up,.042*lateral).addScaledVector(dir,.012);
        if(h===cols/2)centres.push(p.clone());
        const k=pos.length/3;
        pos.push(p.x,p.y,p.z);uv.push(u,t*1.23+i*.31);
        colors.push(1,1,1,(1-lateral*lateral)*(1-t*t)*(1-.68*t));
        if(j&&h)idx.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1);
      }
    }
  });
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,4));geometry.setIndex(idx);
  const map=filmMap('spray');
  const water=new T.Mesh(geometry,new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,
    depthWrite:false,side:T.DoubleSide,forceSinglePass:true}));
  water.renderOrder=2;
  const mist=new T.InstancedMesh(new T.OctahedronGeometry(1,0),new T.MeshBasicMaterial({
    color:0xe8ffff,transparent:true,opacity:.6,depthWrite:false}),count*4);
  mist.renderOrder=3;root.add(water,mist);
  mist.instanceMatrix.setUsage(T.DynamicDrawUsage);
  geometry.computeBoundingSphere();mist.boundingSphere=geometry.boundingSphere.clone();mist.boundingSphere.radius+=.3;
  return (t,flow)=>{
    water.visible=mist.visible=flow>0;
    if(!flow)return;
    map.offset.y=-t*3.3%1;water.material.opacity=flow;mist.material.opacity=.73*flow;
    for(let i=0;i<count;i++)for(let j=0;j<4;j++){
      const u=(t*3.7+i*.317+j*.25)%1,r=.046*Math.sin(Math.PI*Math.sqrt(u));
      const k=u*rows*.76,a=Math.floor(k),b=i*(rows+1)+a;
      p.lerpVectors(centres[b],centres[b+1],k-a);
      p.y+=r*(1+j*.43);
      mist.setMatrixAt(i*4+j,drop.makeScale(r,r*.86,r).setPosition(p));
    }
    mist.instanceMatrix.needsUpdate=true;
  };
}
