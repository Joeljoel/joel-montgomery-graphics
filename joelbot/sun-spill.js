import * as T from './vendor/three.module.min.js';
import {tau} from './sun-fabrication.js?v=0.1731.0-dev';

// UV.y is flight time in seconds, so rivulets stretch with gravity. Tile in
// both directions, including the white flecks, without a frame-rate dependency.
function film(){
  const w=256,h=128,rgba=new Uint8Array(w*h*4);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=tau*i/w,v=tau*j/h,k=(j*w+i)*4;
    const a=u+.008*Math.sin(7*u+3*v)+.004*Math.sin(21*u-6*v);
    const vein=.5+.21*Math.cos(15*a+v)+.16*Math.cos(43*a-2*v)+.13*Math.sin(66*a+4*v);
    const foam=Math.max(0,vein-.59)*Math.max(0,Math.cos(5*v+21*a))*2.45;
    rgba[k]=16+43*vein+172*foam;rgba[k+1]=130+87*vein+36*foam;
    rgba[k+2]=177+68*vein+9*foam;rgba[k+3]=154+96*vein;
  }
  const map=new T.DataTexture(rgba,w,h);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

export function spillway(parent,H,floor){
  const root=new T.Group(),t=H.turbine,map=film();
  root.name='Sun race · water';root.visible=false;parent.add(root);
  const water=new T.MeshStandardMaterial({map,roughness:.23,metalness:.06,
    transparent:true,side:T.DoubleSide,depthWrite:false});
  water.forceSinglePass=true;
  const gravity=9.8,width=t.width-.32,lip=H.outlet.y-.68;
  const flight=Math.sqrt(2*(lip-t.y-.24)/gravity),tail=Math.sqrt(2*(t.y+.22-floor+.04)/gravity);
  function sheet(name,n,duration,at){
    const g=new T.PlaneGeometry(width,1,48,n),{position:p,uv}=g.attributes;
    for(let i=0;i<p.count;i++){
      const u=uv.getX(i),time=(1-uv.getY(i))*duration;
      p.setXYZ(i,...at(u,time));uv.setXY(i,u,time);
    }
    g.computeVertexNormals();
    const m=new T.Mesh(g,water);m.name=name;m.receiveShadow=true;root.add(m);return g;
  }
  sheet('Sun race · drop',26,flight,(u,s)=>{
    const f=s/flight;
    return [t.x+width*(u-.5)*(1-.055*f),lip-gravity*s*s/2,
      -104.26+.86*s+(.017+.039*f)*Math.sin(u*31+f*3)+.019*Math.sin(106*u)];
  });
  // The drum sheds narrow ribbons between the cheek plates, leaving the
  // forward blades visible. Drop behind the guard and fan out at grate level.
  const returnGeo=sheet('Sun race · tailwater',8,tail,(u,s)=>{
    const f=s/tail;
    return [t.x+width*(u-.5),t.y+.22-gravity*s*s/2,
      t.z+.91+.54*(1-(1-f)**5)+.71*f**4+.046*Math.cos(44*u+2*f)];
  });
  const cut=[];
  for(let i=0;i<returnGeo.index.count;i+=6){
    const column=(i/6)%48;
    if([2,3,7,8,9,13,14].includes(column%16))
      for(let j=0;j<6;j++)cut.push(returnGeo.index.getX(i+j));
  }
  returnGeo.setIndex(cut);
  const pool=new T.Mesh(new T.PlaneGeometry(9.16,1.39),water);
  pool.rotation.x=-Math.PI/2;pool.position.set(t.x,floor-.067,-102.17);pool.receiveShadow=true;root.add(pool);

  pool.name='Sun race · drain';
  const count=96,bead=new T.IcosahedronGeometry(1,0);
  const mist=new T.InstancedMesh(bead,new T.MeshStandardMaterial({color:0xcffafc,roughness:.24}),count);
  mist.name='Sun race · blade and grate spray';root.add(mist);
  mist.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mist.boundingSphere=new T.Sphere(new T.Vector3(t.x,t.y,t.z+1.55),5.4);
  const pose=new T.Object3D(),lanes=[2.5,7.9,13.5];
  // First intersection of the ballistic sheet with the swept bucket tips.
  let lo=0,hi=flight;
  for(let i=0;i<18;i++){
    const s=(lo+hi)/2;
    if(Math.hypot(lip-gravity*s*s/2-t.y,-104.26+.86*s-t.z)>t.r)lo=s;else hi=s;
  }
  const hitY=lip-gravity*hi*hi/2,hitZ=-104.26+.86*hi;
  return (time,q,spin)=>{
    root.visible=q>.01;
    if(!root.visible)return;
    water.opacity=Math.min(1,q*1.6);
    map.offset.y=-(time%1);
    const pulse=.5+.5*Math.cos(spin*12);
    for(let i=0;i<count;i++){
      const drain=i%2===1,seed=i*7.919;
      const offset=drain?((Math.floor(i/32)*16+lanes[i%3])/48-.5):((i*.381966)%1)-.5;
      const u=(time*(2.23+.51*Math.sin(seed))+i*.618034)%1;
      const age=u*(drain?.28:.42),lift=(drain?1.22:1.75)+.32*Math.sin(seed);
      const size=(.041+.033*(1-u))*(.9+.26*Math.sin(seed))*(1-.7*u*u);
      pose.position.set(t.x+width*offset+age*.81*Math.cos(seed),
        (drain?floor+.025:hitY-.09+pulse*.1)+age*(lift-gravity*age/2),
        (drain?-101.86:hitZ)+age*(drain?.58:1.28)+.096*Math.sin(seed));
      pose.scale.set(size,size*(1.2+u),size);
      pose.updateMatrix();mist.setMatrixAt(i,pose.matrix);
    }
    mist.instanceMatrix.needsUpdate=true;
  };
}
