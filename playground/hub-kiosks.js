import * as T from './vendor/three.module.min.js';

// Promenade v418 ends with two counter inserts. bindTrim keeps the entire
// storefront prefix first in all four salvage states. Retire just that tail
// when BOTH optional kits are here, in either order. Until then the original
// models (including their independent break / restore bindings) still work.
export function concessionRefit(){
  const storefront=27204; // first index of the two removable inserts
  let trim,huts;
  function fit(){
    if(!trim||!huts)return;
    const models=huts.map((m,i)=>model(m.geometry,!!i));
    const maps=finishes();
    huts.forEach((m,i)=>{
      const old=m.geometry;
      m.geometry=models[i];
      old.dispose();
      // A later Promenade load can encounter an active combat fade.
      const canopy=m.userData.canopy;
      for(const mat of canopy?[canopy.src,canopy.faded]:[m.material]){
        Object.assign(mat,maps);
        mat.needsUpdate=true;
      }
    });
    trim.setDrawRange(0,storefront);
  }
  return {
    joinery(m){
      const g=m.geometry,p=g.attributes.position,ix=g.index;
      if(ix?.count!==31824||p.count!==20976||g.groups.length||g.drawRange.count!==Infinity)return;
      for(let i=0;i<ix.count;i+=3){
        const j=ix.getX(i),x=p.getX(j),z=p.getZ(j),y=p.getY(j);
        const counter=y>0&&y<2.75&&((Math.abs(x+26.5)<1.78&&Math.abs(z+10.3)<1.58)||
          (Math.abs(x+21.5)<1.78&&Math.abs(z+10.5)<1.58));
        if(counter!==(i>=storefront))return;
      }
      trim=g;fit();
    },
    huts(floaties,snow){
      for(const [m,n,count,end] of [[floaties,3011,7347,3117],[snow,2979,7020,3450]]){
        const {index,attributes:a}=m.geometry;
        if(index?.count!==count||![a.position,a.normal,a.color].every(v=>v?.count===n&&v.itemSize===3))return;
        // Keep the original extruded type only. Check the sign plane.
        for(let i=2352;i<end;i++){
          const j=index.getX(i),z=a.position.getZ(j),y=a.position.getY(j);
          if(!(z>1&&z<1.04&&y>2.5&&y<2.71&&a.color.getX(j)>.9))return;
        }
      }
      huts=[floaties,snow];fit();
    }
  };
}

const pi=Math.PI,half=pi/2;
const enamel=0,polish=1,cloth=2,vinyl=3,ice=4,paint=5,wafer=6,canvas=7;

// Linear roughness in green. The neutral sRGB swatches use the first
// sixteen rows. The next sixteen are canvas, the last 32 baked waffle.
function finishes(){
  const albedo=new Uint8Array(128*64*4),rough=new Uint8Array(albedo.length);
  const roughness=[.48,.33,.86,.29,.72,.61];
  for(let y=0;y<64;y++)for(let x=0;x<128;x++){
    const k=4*(128*y+x);
    let value=255,r=roughness[Math.min(5,x>>4)];
    if(y>=32){
      const a=2*pi*(x+.5)/16,b=2*pi*(y-32)/10;
      const ridge=Math.max(Math.cos(a+b),Math.cos(a-b));
      value=212+42*Math.max(0,ridge)**3;
      r=.81-.11*ridge;
    }else if(y>=16){
      value=248+3*(x%2)+3*(y%2);
      r=.83+.055*Math.sin(x*1.8+y*5);
    }
    albedo[k]=albedo[k+1]=albedo[k+2]=value;albedo[k+3]=255;
    rough[k+1]=Math.round(255*r);rough[k+3]=255;
  }
  function texture(data){
    const t=new T.DataTexture(data,128,64);
    t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
    t.generateMipmaps=true;t.needsUpdate=true;
    return t;
  }
  const map=texture(albedo);
  map.colorSpace=T.SRGBColorSpace;
  return {map,roughnessMap:texture(rough),roughness:1,metalness:0};
}

function model(source,snow){
  const xyz=[],normals=[],rgb=[],uv=[],indices=[];
  const dye=new T.Color(),p=new T.Vector3(),n=new T.Vector3();
  const ink=0x193c55,cream=0xffedca,gold=snow?0xecc86f:0xf4b250;
  const body=snow?0x619fbe:0x409887,deep=snow?0x285c80:0x17615e;
  const roof=snow?0xe77594:0xf46b4e,shade=snow?0xb54c6a:0xc74b34;
  const white=0xfff3dc,timber=0xb5693c;
  let lastColor;
  function vertex(x,y,z,nx,ny,nz,color,finish,light=1,u=0,v=0){
    const j=xyz.length/3;
    xyz.push(x,y,z);normals.push(nx,ny,nz);
    if(color!==lastColor){dye.setHex(color);lastColor=color}
    rgb.push(dye.r*light,dye.g*light,dye.b*light);
    if(finish===wafer)uv.push(u,.53+.44*v);
    else if(finish===canvas)uv.push(.02+.96*u,.28+.19*v);
    else uv.push((finish+.5)/8,.125);
    return j;
  }
  function quad(a,b,c,d){indices.push(a,b,d,b,c,d)}
  function place(first,x,y,z,axis){
    const orient=axis==='front'?v=>v.set(v.x,-v.z,v.y):
      axis==='right'?v=>v.set(v.y,-v.z,-v.x):
      axis==='left'?v=>v.set(-v.y,-v.z,v.x):null;
    for(let i=first;i<xyz.length;i+=3){
      p.fromArray(xyz,i);
      if(orient){orient(p);orient(n.fromArray(normals,i)).toArray(normals,i)}
      p.set(p.x+x,p.y+y,p.z+z).toArray(xyz,i);
    }
  }

  // Sweep a profile around a circular or radiused rectangular footprint.
  // Each station stores height, radius, normal elevation, paint and wash.
  // Coincident stations split hard shoulders and different finishes.
  function turn(x,y,z,steps,rows,axis='',w=0,d=0){
    const first=xyz.length,rect=w>0,N=rect?4*(steps+1):steps;
    let prev;
    for(const [h,r,angle,color,finish=enamel,light=1] of rows){
      const start=xyz.length/3,span=finish===wafer?N+1:N;
      for(let i=0;i<span;i++){
        const q=Math.floor(i/(steps+1));
        const t=rect?(q+i%(steps+1)/steps)*half:2*pi*i/N;
        const a=Math.sin(t),b=Math.cos(t),c=Math.cos(angle);
        vertex((q<2?w:-w)+a*r,h,(q===0||q===3?d:-d)+b*r,a*c,Math.sin(angle),b*c,
          color,finish,light,i/N,h/.82);
      }
      if(prev&&(h!==prev.h||r!==prev.r)){
        for(let i=0;i<N;i++){
          const j=(i+1)%span;
          quad(prev.start+i,prev.start+j,start+j,start+i);
        }
      }
      prev={h,r,start};
    }
    for(const top of [false,true]){
      const [h,,angle,color,finish,light]=rows.at(top?-1:0);
      let a=top?prev.start:first/3;
      if(Math.abs(angle)!==half){
        const start=xyz.length/3;
        for(let i=0;i<N;i++){
          const j=3*(a+i);
          vertex(xyz[j],h,xyz[j+2],0,top?1:-1,0,color,finish,light);
        }
        a=start;
      }
      for(let i=1;i<N-1;i++)indices.push(a,a+i+(top?0:1),a+i+(top?1:0));
    }
    place(first,x,y,z,axis);
  }
  function slab(x,y,z,w,h,d,r,b,color,finish=enamel,steps=2,axis=''){
    const t=h/2;
    const rows=[[-t+b,r,0,color,finish,.84],[t-b,r,0,color,finish]];
    if(b){
      rows.unshift([-t,r-b,-half,color,finish,.84]);
      rows.push([t,r-b,half,color,finish]);
    }
    turn(x,y,z,steps,rows,axis,w/2-r,d/2-r);
  }
  function rod(a,b,r,color,steps=6){
    const start=new T.Vector3(...a),along=new T.Vector3(...b).sub(start);
    const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),along.clone().normalize());
    const first=xyz.length;
    turn(0,0,0,steps,[[0,r,0,color,polish],[along.length(),r,0,color,polish]]);
    for(let i=first;i<xyz.length;i+=3){
      p.fromArray(xyz,i).applyQuaternion(rotation).add(start).toArray(xyz,i);
      n.fromArray(normals,i).applyQuaternion(rotation).toArray(normals,i);
    }
  }

  // One continuous stepped plinth, painted carcase, recessed belt and
  // polished bullnose. The top lands at the original 1.355 m service level.
  turn(0,0,0,3,[
    [0,.202,0,0xc6a581,paint,.63],[.117,.202,0,0xe5cdac,paint],
    [.16,.164,half,cream],[.16,.164,0,ink],[.245,.164,0,ink],
    [.255,.145,.83,deep],[.32,.145,0,body],[1.063,.145,0,body,enamel,.82],
    [1.073,.158,-.82,deep],[1.118,.158,0,deep],
    [1.118,.158,-half,gold,polish],[1.14,.198,0,gold,polish],[1.196,.198,0,gold,polish],
    [1.196,.198,0,ink],[1.229,.198,0,ink]
  ],'',1.069,.693);
  turn(0,0,.085,4,[
    [1.224,.174,-half,0xd5b68a],[1.242,.208,0,0xe7c999],
    [1.284,.208,0,cream,polish],[1.332,.192,.69,cream,polish],
    [1.355,.15,half,0xffefcf,polish]
  ],'',1.102,.692);
  // Narrow fielded front boards. Leave the Snow maker's badge a flat seat.
  for(let i=-6;i<=6;i++){
    if(snow&&Math.abs(i)<=2)continue;
    // Only the fluted face is exposed between the two rails.
    const base=xyz.length/3;
    for(const [j,x] of [-.079,-.067,.067,.079].entries()){
      const edge=j===0||j===3;
      for(const y of [.279,1.03]){
        vertex(i*.164+x,y,edge?.836:.858,edge?Math.sign(x)*.8:0,0,edge?.6:1,
          body,paint,(edge?.64:1)*(1-.045*(i%3)));
      }
      if(j)quad(base+j*2-2,base+j*2,base+j*2+1,base+j*2-1);
    }
  }
  if(snow)slab(0,.654,.837,.81,.8,.05,.024,.008,body,paint);
  for(const y of [.286,1.028])slab(0,y,.854,2.175,.05,.045,.018,.008,gold,polish);
  // Side access doors with a recessed vent grille and brass pulls.
  for(const s of [-1,1]){
    const face=s<0?'left':'right';
    slab(s*1.212,.66,0,1.195,.024,.692,.09,0,deep,paint,2,face);
    slab(s*1.223,.66,0,1.151,.03,.65,.07,.009,body,enamel,2,face);
    for(let i=0;i<4;i++)slab(s*1.24,.5+i*.1,-.204,.52,.016,.048,.022,0,deep,paint,1,face);
    slab(s*1.243,.78,.358,.24,.058,.068,.026,.01,gold,polish,1,face);
  }

  // Painted backboard and turned columns with socket feet and capitals.
  slab(0,1.931,-.718,2.27,1.164,.177,.08,.018,deep,paint,2);
  // Rear service hatch above the counter return. Two knuckles pick up
  // its outer edge. The louvres open downwards on the compressor side.
  slab(-.444,1.898,-.816,1.01,.046,.968,.069,.011,body,paint,1,'front');
  for(const y of [1.578,2.206])
    slab(-.943,y,-.843,.091,.052,.142,.026,0,0xb2cad1,polish,1,'front');
  slab(-.114,1.898,-.86,.193,.071,.059,.025,0,gold,polish,1,'front');
  for(let j=0;j<5;j++){
    const y=1.688+j*.106;
    for(const x of [.305,.891]){
      vertex(x,y,-.81,0,0,-1,ink,paint);
      vertex(x,y+.044,-.843,0,.42,-.90752,ink,paint);
      const v=vertex(x,y+.072,-.8,0,.84,-.54259,body,enamel);
      if(x>.305){
        quad(v-5,v-4,v-1,v-2);
        quad(v-4,v-3,v,v-1);
      }
    }
  }
  for(const x of [-1.154,1.154])for(const z of [-.665,.65]){
    turn(x,0,z,9,[
      [1.349,.105,0,gold,polish],[1.452,.105,0,gold,polish],
      [1.48,.073,.79,gold,polish],[1.48,.073,0,cream],[1.52,.062,0,white],
      [2.31,.062,0,white,enamel,.85],[2.31,.062,-.66,gold,polish],
      [2.35,.087,0,gold,polish],[2.415,.087,0,gold,polish],
      [2.415,.087,-.68,timber],[2.485,.134,0,timber]
    ]);
    if(z>0){
      rod([x,2.175,z],[x,2.443,.013],.025,gold);
      rod([x,2.322,z],[x,2.197,1.68],.026,timber);
    }
  }
  // Recessed soffit, fascia pinstripe and domed cap.
  turn(0,0,0,3,[
    [2.445,.138,-half,ink],[2.493,.206,-.49,ink],[2.569,.206,0,ink],
    [2.569,.206,0,gold,polish],[2.596,.206,0,gold,polish],
    [2.596,.206,0,shade],[2.63,.235,0,roof],
    [2.693,.235,0,roof],[2.753,.196,.84,roof],[2.778,.117,half,roof],
    [2.778,.117,half,deep],[2.793,.071,half,deep]
  ],'',1.18,.73);
  slab(0,2.615,.96,2.384,.077,.356,.099,.016,gold,polish,3,'front');
  slab(0,2.615,.997,2.326,.033,.304,.076,.01,ink,enamel,3,'front');
  // Copy lettering without regenerating a font or adding a sign draw.
  const letters=new Map(),a=source.attributes;
  for(let i=2352;i<(snow?3450:3117);i++){
    const j=source.index.getX(i);
    // The Floaties lettering includes two zero-area, collinear cap triangles.
    if(i%3===0&&a.position.getY(j)===a.position.getY(source.index.getX(i+1))&&
       a.position.getY(j)===a.position.getY(source.index.getX(i+2))&&
       a.position.getZ(j)===a.position.getZ(source.index.getX(i+1))&&
       a.position.getZ(j)===a.position.getZ(source.index.getX(i+2))){i+=2;continue}
    if(!letters.has(j)){
      p.fromBufferAttribute(a.position,j);n.fromBufferAttribute(a.normal,j).normalize();
      letters.set(j,vertex(...p,...n,0xf8efda,enamel));
    }
    indices.push(letters.get(j));
  }

  // Bent canvas over the projecting stays. Each gore shares its seam
  // positions with its neighbours. Carry an ivory binding around each drop.
  rod([-1.28,2.19,1.686],[1.28,2.19,1.686],.034,gold);
  const bend=[[2.449,.9,.08,.81],[2.414,1.201,.17,1],[2.349,1.493,.34,1],
    [2.292,1.648,.583,1],[2.239,1.73,1.026,.98],[2.189,1.756,half,.93]];
  for(let i=0;i<8;i++){
    const color=i%2?white:roof,base=xyz.length/3;
    for(const [k,[y,z,r,light]] of bend.entries()){
      for(const t of [i,i+1]){
        vertex(-1.324+t*.331,y,z,0,Math.cos(r),Math.sin(r),color,canvas,light,t/8,k/8);
      }
      if(k)quad(base+2*k-2,base+2*k,base+2*k+1,base+2*k-1);
    }
    const start=xyz.length/3-2;
    for(let j=0;j<=6;j++){
      const t=j/6,x=-1.324+(i+t)*.331,y=2.145-.396*t*(1-t),u=(i+t)/8;
      const v=vertex(x,y+.022,1.766,0,0,1,color,canvas,.9,u,.8);
      vertex(x,y+.022,1.766,0,0,1,white,canvas,.93,u,.8);
      vertex(x,y,1.766,0,0,1,white,canvas,1,u,1);
      if(j){
        indices.push(j<=3?start:start+1,v-3,v);
        quad(v-2,v-1,v+2,v+1);
      }
      if(j===3)indices.push(start,v,start+1);
    }
  }
  for(const side of [-1,1]){
    // Split the welt normals from the fabric along the outer seams.
    const x=side*1.324;
    for(const [j,[y,z]] of bend.entries()){
      const v=vertex(x,y,z,side,0,0,shade,cloth);
      vertex(x,y-.034,z-.025,side,0,0,shade,cloth);
      if(j){
        if(side<0)quad(v-2,v-1,v+1,v);
        else quad(v-2,v,v+1,v-1);
      }
    }
  }

  // Smooth inflatable sections, with pigment boundaries following the bend.
  function tube(x,y,z,radius,thickness,steps,sides,color,wraps=false){
    // Share a cross section along the tube, split only at a colour change.
    let last,tint;
    for(let i=0;i<steps;i++){
      const pigment=wraps&&i%(steps/4)<3?white:color;
      const first=pigment===tint?last:xyz.length/3;
      for(let k=pigment===tint?i+1:i;k<=i+1;k++){
        const theta=2*pi*k/steps+.26,c=Math.cos(theta),s=Math.sin(theta);
        for(let j=0;j<sides;j++){
          const a=j*2*pi/sides,b=Math.cos(a),h=Math.sin(a),r=radius+thickness*b;
          vertex(x+r*c,y+r*s,z+thickness*h,c*b,s*b,h,pigment,vinyl,.91+.09*b);
        }
      }
      last=first+sides;tint=pigment;
      for(let j=0;j<sides;j++){
        const b=first+j,d=first+(j+1)%sides;
        quad(b,b+sides,d+sides,d);
      }
    }
  }
  if(!snow){
    slab(0,2.826,0,1.16,.102,.428,.129,.03,ink);
    for(const x of [-.379,.379])slab(x,2.934,0,.152,.17,.309,.062,.024,gold,polish);
    tube(0,3.47,0,.528,.176,36,10,0xffae32,true);
    for(const [i,c] of [0xfbb543,0x72dbdb,0xf0785c].entries()){
      const x=(i-1)*.689;
      rod([x,2.015,-.65],[x,2.015,-.365],.042,gold);
      tube(x,1.91,-.495,.217,.081,16,8,c);
    }
    // Towel rolls on a shallow tray, contrast selvedge and rolled cores.
    slab(0,1.384,-.014,2,.073,.614,.08,.018,timber,paint);
    for(let i=0;i<4;i++)for(let j=0;j<2;j++){
      const color=[0xffb739,0x1ea899,0xffd86c,0x278ab4][(i+2*j)%4];
      turn((i-1.5)*.46,1.554+j*.265,.056,12,[
        [-.262,.136,0,color,cloth],[.107,.136,0,color,cloth],
        [.107,.136,0,white,cloth],[.155,.136,0,white,cloth],
        [.155,.136,0,color,cloth],[.208,.136,0,color,cloth],[.224,.116,half,color,cloth],
        [.224,.079,half,cream,cloth],[.204,.036,half,color,cloth,.47]
      ],'front');
    }
  }else{
    // Baked waffle with rolled lip, strawberry ice and a mint scoop.
    turn(0,0,0,18,[
      [2.77,.32,0,deep],[2.826,.32,0,deep],[2.869,.229,.81,gold,polish],
      [2.869,.229,0,gold,polish],[2.935,.229,0,gold,polish]
    ]);
    turn(0,2.91,0,28,[[0,.176,-.365,0xffcc85,wafer],[.765,.465,-.365,0xffcc85,wafer]]);
    turn(0,0,0,28,[
      [3.602,.433,-.51,0xd78a47],[3.651,.508,0,0xffc376],
      [3.717,.51,0,cream],[3.763,.47,half,cream]
    ]);
    function scoop(x,y,z,r,h,color,steps){
      const rows=[];
      for(let i=0;i<=8;i++){
        const t=-1.22+2.72*i/8;
        rows.push([h*Math.sin(t),r*Math.cos(t),Math.atan2(r*Math.sin(t),h*Math.cos(t)),color,ice,.86+.14*Math.sin(t)]);
      }
      turn(x,y,z,steps,rows);
    }
    scoop(-.048,3.952,-.02,.567,.472,0xff99ae,24);
    scoop(.251,4.22,.188,.306,.275,0xb1eee4,18);
    // Sample cones sit in a rear rack, behind the dispensing row.
    slab(0,1.982,-.521,1.81,.058,.276,.062,.014,timber,paint);
    for(const [i,color] of [0xff8b87,0xb1eee4,0xffbf55].entries()){
      turn((i-1)*.574,2.002,-.475,10,[
        [0,.086,0,gold,polish],[.047,.086,0,gold,polish],
        [.053,.071,.74,cream,paint],[.202,.13,-.39,white,paint],
        [.202,.13,0,roof],[.231,.13,0,roof],
        [.231,.13,0,color,ice],[.293,.115,.52,color,ice],[.348,.062,1.1,color,ice],[.36,.02,half,color,ice]
      ]);
    }
    // Syrup caddy, moulded shoulders, ivory labels, dispensing spouts.
    slab(0,1.399,-.003,2.005,.105,.524,.113,.02,deep);
    slab(0,1.454,-.003,1.987,.041,.494,.106,.011,gold,polish);
    for(const [i,c] of [0xe0483c,0x28b7ce,0xff793d,0xffb62e,0x189a87].entries()){
      turn((i-2)*.374,1.47,0,10,[
        [0,.103,-half,c,vinyl],[.032,.121,0,c,vinyl],[.102,.121,0,c,vinyl],
        [.102,.121,0,cream,paint],[.215,.121,0,cream,paint],
        [.215,.121,0,c,vinyl],[.288,.121,0,c,vinyl],[.341,.095,.85,c,vinyl],
        [.363,.056,.98,c,vinyl],[.363,.056,0,ink],[.414,.056,0,ink],
        [.421,.041,.82,white],[.501,.014,.28,white]
      ]);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('normal',new T.Int16BufferAttribute(normals.map(v=>Math.round(v*32767)),3,true));
  g.setAttribute('color',new T.Uint16BufferAttribute(rgb.map(v=>Math.round(v*65535)),3,true));
  g.setAttribute('uv',new T.Uint16BufferAttribute(uv.map(v=>Math.round(v*65535)),2,true));
  g.setIndex(indices);
  g.computeBoundingBox();g.computeBoundingSphere();
  return g;
}
