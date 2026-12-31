import * as T from './vendor/three.module.min.js';

// Last level tangent. Coordinates in the crash wall frame, metres back
// from impact. The broken handle falls to starboard, away from this deck.
const {PI,sin,cos}=Math;
const oak=0x9b5734,pine=0xc88852,walnut=0x65362a,iron=0x39465a,
  nickel=0xb4c3c8,brass=0xf2af51,oxblood=0x943d2a,yellow=0xffc443;
const V=(...a)=>new T.Vector3(...a);

// A small repeating linear albedo modulation. The park's Cedar uniforms
// are private to the ride renderer. Run the grain along every cut, even
// on the diagonal knee braces.
function grain(){
  const data=new Uint8Array(128*128*4);
  for(let j=0;j<128;j++)for(let i=0;i<128;i++){
    const x=i*PI/64,y=j*PI/64,k=y+.06*sin(x+3*y)+.026*cos(2*x-y);
    const a=211+19*sin(13*k)+12*cos(31*k+x)-39*Math.pow(.5+.5*sin(19*k),8);
    data.set([a,a,a,255],4*(i+128*j));
  }
  const map=new T.DataTexture(data,128,128);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=map.needsUpdate=true;
  return map;
}

// Eight-sided sawn section with clipped arrises and separate end caps.
function stock(){
  const corners=[[-.42,-.5],[.42,-.5],[.5,-.42],[.5,.42],[.42,.5],[-.42,.5],[-.5,.42],[-.5,-.42]];
  const p=[],uv=[];
  for(let i=0;i<8;i++){
    const [x,z]=corners[i],[X,Z]=corners[(i+1)%8];
    p.push(x,0,z,x,1,z,X,1,Z,x,0,z,X,1,Z,X,0,Z,
      0,0,0,x,0,z,X,0,Z,0,1,0,X,1,Z,x,1,z);
    uv.push(0,0,1,0,1,1,0,0,1,1,0,1,0,0,x,z,X,Z,0,0,X,Z,x,z);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  return g;
}

export function unload(parent){
  const root=new T.Group(),map=grain();
  root.name='West drift • unloading bay';parent.add(root);
  const up=V(0,1,0),dummy=new T.Object3D(),batches=[];
  function batch(name,geo,roughness,metalness,options={}){
    const rows=[];
    batches.push({name,geo,rows,mat:new T.MeshStandardMaterial({roughness,metalness,...options})});
    return (color,x,y,z,w,h,d,rotation)=>{
      dummy.position.set(x,y,z);dummy.scale.set(w,h,d);
      if(rotation?.isVector3)dummy.quaternion.setFromUnitVectors(up,rotation);
      else dummy.rotation.set(...(rotation||[0,0,0]));
      dummy.updateMatrix();
      const tint=new T.Color(color);
      // Static warm pools on the hardware. No extra scene lights or
      // variations in the rider shader as the train passes each lamp.
      if(y>.48&&y<2.5&&x>-3){
        const dz=z-8.35-2.96*Math.round((z-8.35)/2.96);
        const spill=.46/(.5+dz*dz+(x+1.68)**2+(y-2.7)**2);
        tint.r*=1+spill;tint.g*=1+.49*spill;
      }
      rows.push([dummy.matrix.clone(),tint]);
    };
  }
  const timber=batch('Sawn timber',stock(),.82,0,{map});
  const plate=batch('Straps and nosing',new T.BoxGeometry(),.55,.24);
  const tube=batch('Forged rails',new T.CylinderGeometry(1,1,1,8),.34,.56);
  const bend=batch('Bent returns',new T.TorusGeometry(.13,.038,6,6,PI/2),.32,.55);
  const boss=batch('Collars',new T.SphereGeometry(1,8,5),.31,.58);
  const hood=batch('Spun shades',new T.CylinderGeometry(.095,.32,.19,12),.42,.47);
  const glass=batch('Amber glass',new T.SphereGeometry(1,10,7),.27,0,
    {emissive:0xffac42,emissiveIntensity:2.4});
  function beam(c,a,b,w,d=w){
    const v=V(...b).sub(V(...a)),l=v.length();
    timber(c,...a,w,l,d,v.normalize());
  }
  function rod(c,a,b,r){
    const v=V(...b).sub(V(...a)),mid=V(...a).lerp(V(...b),.5);
    tube(c,...mid.toArray(),r,v.length(),r,v.normalize());
  }
  const first=6.8,last=18.8;
  root.position.y=-.42;
  root.position.z=globalThis.CanyonCrash.stationBack-(first+last)/2;
  // Mortared plinth bears the full set of cross bents on compacted rock.
  plate(0x563b37,-3.46,-.395,12.8,4.59,.34,12);
  for(let i=0;i<12;i++){
    plate(i%3?0x92604b:0x815044,-3.46,-.374,first+i+.5,4.67,.212,.981);
  }
  // Deck just above the rail head. Continuous steel fascia, inset
  // painted warning line and worn metal end plates on each tread.
  for(let i=0;i<48;i++){
    const z=first+.125+i*.25;
    const warm=.84+.13*cos(PI*(z-8.3)/1.5)+.06*sin(i*17);
    beam(new T.Color(i%3?pine:0xb77342).multiplyScalar(warm),[-5.76,.38,z],[-1.06,.38,z],.16,.243);
    plate(iron,-1.36,.465,z,.065,.012,.064);
  }
  plate(iron,-1.06,.351,12.8,.052,.22,12);
  plate(yellow,-1.16,.466,12.8,.18,.018,12);
  plate(yellow,-1.03,.394,12.8,.014,.075,12);
  for(const x of [-1.39,-3.08,-5.48])beam(walnut,[x,.16,first],[x,.16,last],.32,.30);

  // Cross bents seated deep in the cavern floor. Twin-pitch standing
  // seam roof, cantilevered out over the gate line from the inner posts.
  for(let j=0;j<=4;j++){
    const z=7+j*2.9;
    beam(oak,[-5.78,-.13,z],[-1.15,-.13,z],.35,.34);
    for(const x of [-2.98,-5.46]){
      beam(oak,[x,-.35,z],[x,3.48,z],.33);
      for(const y of [.57,3.13])plate(iron,x,y,z,.37,.19,.37);
      for(const v of [-1,1])rod(brass,[x,3.13,z],[x,3.13,z+v*.213],.044);
    }
    beam(pine,[-3,2.32,z],[-1.8,3.38,z],.23);
    beam(oak,[-5.46,2.42,z],[-4.52,3.38,z],.22);
    beam(oak,[-5.94,3.43,z],[-.96,3.43,z],.27,.28);
    beam(pine,[-3.45,3.5,z],[-3.45,4.52,z],.21);
    for(const v of [-1,1]){
      beam(pine,[-3.45,4.5,z],[-3.45+v*2.56,3.51,z],.21,.2);
      beam(oak,[-3.45,3.45,z],[-3.45+v*1.26,4,z],.145);
    }
  }
  for(const v of [-1,1]){
    const x=-3.45+v*2.56;
    beam(walnut,[x,3.53,6.39],[x,3.53,19.21],.22,.27);
    plate(oxblood,-3.45+v*1.28,4.13,12.8,2.81,.13,12.87,[0,0,-v*.369]);
    for(let i=0;i<=24;i++){
      const z=6.4+i*12.8/24;
      plate(0xc27549,-3.45+v*1.28,4.21,z,2.81,.068,.047,[0,0,-v*.369]);
    }
  }
  rod(iron,[-3.45,4.63,6.31],[-3.45,4.63,19.29],.102);

  // Planked back wall with recessed paired doors and barred clerestory.
  for(let i=0;i<48;i++){
    const z=first+.125+i*.25,door=Math.abs(z-11.3)<1;
    beam(door?oxblood:i%2?oak:walnut,[-5.68,.46,z],[-5.68,2.63,z],.13,.244);
  }
  for(const z of [10.24,12.36])beam(pine,[-5.54,.46,z],[-5.54,2.67,z],.17);
  beam(walnut,[-5.59,.46,11.3],[-5.59,2.63,11.3],.08);
  for(const z of [11.15,11.45]){
    rod(brass,[-5.54,1.28,z],[-5.54,1.7,z],.043);
    for(const y of [1.28,1.7])rod(brass,[-5.68,y,z],[-5.54,y,z],.043);
  }
  for(const y of [2.65,3.29])beam(oak,[-5.62,y,first],[-5.62,y,last],.2,.15);
  beam(walnut,[-1.68,3.76,6.5],[-1.68,3.76,19.1],.15,.18);
  for(let j=0;j<4;j++){
    const z=8.35+2.96*j;
    for(let i=-3;i<=3;i++)rod(iron,[-5.6,2.67,z+i*.36],[-5.6,3.3,z+i*.36],.034);
    // Pendant, rolled rim and protective cage.
    rod(iron,[-1.68,3.85,z],[-1.68,2.92,z],.035);
    hood(0x32605d,-1.68,2.94,z,1,1,1);
    tube(brass,-1.68,2.84,z,.33,.04,.33);
    glass(0xffebae,-1.68,2.7,z,.137,.2,.137);
    for(let k=0;k<4;k++){
      const x=-1.68+.16*cos(k*PI/2),Z=z+.16*sin(k*PI/2);
      rod(iron,[x,2.84,Z],[x,2.5,Z],.014);
    }
    tube(iron,-1.68,2.5,z,.178,.042,.178);
  }

  // Brass queue dividers return into bolted feet. Each closed nickel
  // leaf has two hinge knuckles on one stile and a catch on the other.
  // Bring the end stile and its adjoining leaf into the loading-deck sightline.
  const openingStileOffset=.75;
  for(let i=0;i<=8;i++){
    // Keep the loading opening clear along the warning stripe.
    if(i===4||i===5)continue;
    const z=7+i*1.45+(i===3?openingStileOffset:0);
    for(const x of [-1.51,-2.59]){
      plate(iron,x,.48,z,.21,.04,.21);
      rod(iron,[x,.48,z],[x,1.47,z],.059);
      for(const y of [.56,.95,1.46])tube(brass,x,y,z,.074,.068,.074);
      boss(brass,x,1.47,z,.078,.078,.078);
    }
    rod(brass,[-1.51,.95,z],[-2.59,.95,z],.032);
    rod(brass,[-1.64,1.6,z],[-2.46,1.6,z],.038);
    bend(brass,-1.64,1.47,z,1,1,1);
    bend(brass,-2.46,1.47,z,1,1,1,[0,0,PI/2]);
    if(i===0||i===8){
      for(const y of [.95,1.56])rod(brass,[-2.59,y,z],[-5.49,y,z],.042);
      for(let k=1;k<14;k++)rod(iron,[-2.59-k*.2,.46,z],[-2.59-k*.2,1.56,z],.023);
    }
    if(i===3||i===8)continue;
    const extension=i===2?openingStileOffset:0;
    const intervals=i===2?11:7;
    for(const y of [.68,1.46]){
      tube(brass,-1.51,y,z+.09,.06,.151,.06);
      rod(nickel,[-1.51,y,z+.09],[-1.51,y,z+1.33+extension],.041);
    }
    for(let k=0;k<=intervals;k++){
      const Z=z+.09+k*(1.24+extension)/intervals;
      rod(nickel,[-1.51,.68,Z],[-1.51,1.46,Z],k===0||k===intervals?.036:.022);
    }
    plate(brass,-1.51,1.34,z+1.38+extension,.115,.108,.16);
  }
  for(const {name,geo,mat,rows} of batches){
    const mesh=new T.InstancedMesh(geo,mat,rows.length);
    mesh.name=name;
    rows.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)});
    root.add(mesh);
  }
  return {root,map};
}
