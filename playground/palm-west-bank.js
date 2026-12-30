import * as T from './vendor/three.module.min.js';
import {ROCK,stoneSkin} from './splash-sandstone.js?v=0.1513.0-dev';
import {cuts} from './weathered-stone-geo.js?v=0.491.0-dev';

// Local park coordinates. The planted hollow beneath the two return lines
// is scenery. Only the short coping runs at the walking edges are solid.
export function palmWestBank(parent,coping){
  const P=[],C=[],K=[],I=[],tint=new T.Color();
  const {sin,cos}=Math;
  function vertex(x,y,z,c,k=1,stone=0){
    P.push(x,y,z);
    tint.setHex(c).multiplyScalar(k);
    C.push(tint.r,tint.g,tint.b);
    return K.push(stone)-1;
  }
  const quad=(a,b,c,d)=>I.push(a,b,c,a,c,d);

  // Sections run from inside the ridge to just under the adjoining bed.
  // Tuck under the grate, then turn the corner under the grove. The
  // highest fold is below the lower turf and the Summit support saddles.
  const banks=[[-69,-145,-123.7],[-61,-155,-123.7],[-54,-165,-123.7],
    [-49,-171,-123.7],[-44.8,-177,-123.7],[-40,-181,-129.7],
    [-26,-183,-129.7],[-20.9,-183,-129.65],[-12,-182,-149.7],
    [-4,-187,-149.7],[5,-186,-149.7],[12.5,-185,-149.7],
    [19,-181,-163]];
  const rise=(x,z)=>4.83+1.09*sin(.21*x+.09*z)+.79*cos(.36*z-.13*x)+.25*sin(x+.6*z);
  // Keep the original faces separate for the lawn pass. Cool the hollows
  // without baking a second grass colour into the blade and soil texture.
  const n=15,ground=[],shade=[],faces=[];
  function row(z,left,right){
    const start=ground.length/3;
    for(let i=0;i<=n;i++){
      const x=left+(right-left)*i/n;
      // Keep the entire overlap beneath the 6.5-high chute bed.
      const h=z>=-40&&z<=-26&&x>-135?Math.min(5.9,rise(x,z)):rise(x,z);
      ground.push(x,h,z);
      const low=T.MathUtils.smoothstep(6.4-h,0,3.6);
      shade.push(1-.68*low,1-.44*low,1-.18*low);
      if(start&&i){
        const a=start+i-1;
        faces.push(a-n-1,a,a+1,a-n-1,a+1,a-n);
      }
    }
  }
  for(let i=0;i<banks.length;i++){
    const end=banks[i],from=banks[i-1]||end,steps=Math.max(1,Math.ceil((end[0]-from[0])/2.25));
    for(let j=1;j<=steps;j++)row(...end.map((v,k)=>from[k]+(v-from[k])*j/steps));
  }

  // Soil follows the foot of the ridge, the west return and the lower
  // lawn corner. Same [x,z,X,Z,radius] as the grove planting beds.
  const beds=[
    [-149,-67,-157,-61,11.7],[-157,-61,-168,-52,11.6],
    [-168,-52,-177,-41,11.3],[-177,-41,-182,-28,11.5],
    [-182,-28,-181,-14,11.9],[-187,-2,-185,14,10.4],
    [-164,12.62,-150,11.92,.93],[-124,-61,-124,-45,1.2]
  ];
  // Reuse the park's sculpted talus and its authored dark bedding.
  let variant=0;
  function ledge(x,y,z,w,h,d,angle){
    const [p,,light,indices]=cuts['Talus'+(1+variant++%3)],base=K.length;
    const c=cos(angle),s=sin(angle);
    for(let i=0;i<p.length;i+=3){
      const u=p[i]*w,v=p[i+2]*d;
      vertex(x+u*c-v*s,y+h*p[i+1],z+v*c+u*s,0xc5885e,light[i/3],ROCK.natural);
    }
    for(const i of indices)I.push(base+i);
  }
  // Offset pairs break up the straight foundations seen from the summit ride.
  for(const [x,z,w,d,top,a] of [
    [-150.3,-16,4.7,11,11.9,.06],[-150,-7,5.2,10,11.8,-.14],
    [-150,2,4,10,11.7,.08],[-150.2,9,5,7,11.85,.15],
    [-145,-21,12,6,11.8,.07],[-135,-21,10,5,11.85,-.1],
    [-132,-24.3,5,4,10,.2],[-132,-39.9,6,4,10,.04],
    [-126,-61.1,6,7.4,15.7,.07],[-129,-63,10,6,10,.22],
    [-167,-21,9,10,9,.28],[-174,-6,9,13,9.5,-.36],
    [-154,-49,12,8,10,.32],[-144,-35,11,6,9,-.43]
  ]){
    const h=top-2;
    ledge(x,2+h*.34,z,w,h*.72,d,a);
    ledge(x-.15,2+h*.79,z+.12,w*.92,h*.42,d*.95,a-.07);
    // Follow the long axis of each rotated base, extending just past the stone.
    const run=Math.abs(w-d)*.5,axis=w>d?a:a+Math.PI/2;
    const dx=cos(axis)*run,dz=sin(axis)*run;
    beds.push([x-dx,z-dz,x+dx,z+dz,.5*Math.min(w,d)+.85]);
  }

  // Folded broadleaf fans, dark at the heart and light at the tips.
  function fan(x,y,z,size,phase){
    for(let j=0;j<7;j++){
      const a=phase+2.4*j,r=size*(.63+.23*sin(3*a)),u=cos(a),v=sin(a);
      const h=size*(.58+.27*cos(5*a)),w=r*.26,c=[0x297645,0x7fac34,0x48943a][j%3];
      const leaf=(t,b,l,k)=>vertex(x+u*r*t-v*w*b,y+h*l,z+v*r*t+u*w*b,c,k);
      const root=leaf(0,0,0,.41),mid=leaf(.5,0,.95,1.12),tip=leaf(1,0,.74,1.24);
      for(const side of [-1,1]){
        const edge=leaf(.56,side,.76,.83);
        if(side>0)quad(root,edge,tip,mid);
        else quad(root,mid,tip,edge);
      }
    }
  }
  for(const [x,z] of [[-134,-56],[-138,-56],[-143,-53],[-151,-48],[-154,-47],[-159,-38],
      [-164,-26],[-166,-24],[-168,-11],[-171,0],[-169,7],[-156,3],[-154,4],[-154,9],[-162,-4],[-142,-31],[-139,-30],[-137,-40],[-136,-39],[-136,-25]]){
    fan(x,rise(x,z)-.48,z,2.3,x+z);
    beds.push([x,z,x,z,.52]);
  }

  // Continuous backing under a rolled, jointed lip. The service corner
  // uses the same bevel as its three capsules, clear of the net and belt.
  function normal(line,j,u,v){
    if(!j||j===line.length-1)return [-v,u];
    const [x,z]=line[j], [a,b]=line[j-1], [c,d]=line[j+1];
    const l=Math.hypot(x-a,z-b),r=Math.hypot(c-x,d-z);
    const nx=(b-z)/l+(z-d)/r,nz=(x-a)/l+(c-x)/r,k=nz*u-nx*v;
    return [nx/k,nz/k];
  }
  for(const [y,line] of coping)for(let j=1;j<line.length;j++){
    const [x,z]=line[j-1],[X,Z]=line[j],len=Math.hypot(X-x,Z-z);
    const u=(X-x)/len,v=(Z-z)/len,panels=Math.ceil(len/1.65);
    const service=line.length>2,depth=service?.19:.23;
    const foot=service?-.1:-1.1;
    const profile=[[-depth-.2,foot],[-depth-.04,.49],[-depth,.59],
      [-depth+.065,.64],[depth-.065,.64],[depth,.58],[depth+.12,foot]];
    const m=profile.length;
    for(let i=0;i<=panels*3;i++){
      const t=i%3===1?.14:i%3===2?.86:0;
      const atStart=!i&&j===1,atEnd=i===3*panels&&j===line.length-1;
      const s=(Math.floor(i/3)+t)*len/panels+(atStart?-.38:atEnd?(service?.38:.15):0);
      const [nx,nz]=!i?normal(line,j-1,u,v):i===3*panels?normal(line,j,u,v):[-v,u];
      const joint=i&&i<3*panels&&!t,base=K.length;
      for(const [b,h] of profile){
        const offset=b*(joint?.91:1);
        vertex(x+s*u+nx*offset,y+h-(joint?.024:0),z+s*v+nz*offset,
          h>.45?0xe0ac77:0xaf754e,joint?.70:1+.055*sin(s*2+x),ROCK.cut);
      }
      if(i)for(let k=1;k<m;k++){
        const a=base+k;
        quad(a-m-1,a-m,a,a-1);
      }
      if(i)quad(base-m,base,base+m-1,base-1);
      if(atStart||atEnd)for(let k=2;k<m;k++){
        if(i)I.push(base,base+k-1,base+k);
        else I.push(base,base+k,base+k-1);
      }
    }
    if(!service)for(let i=0;i<panels;i++){
      const s=(i+.42)*len/panels;
      if(i%4!==2)fan(x+u*s-v*.125,y+.57,z+v*s+u*.125,.45+.19*cos(i*4),i);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('color',new T.Float32BufferAttribute(C,3));
  g.setIndex(I);g.computeVertexNormals();
  const bank=new T.Mesh(g,new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,shininess:3,specular:0x101010}));
  stoneSkin(bank,K,'Palm River west hollow',undefined,0,true);
  bank.receiveShadow=true;
  parent.add(bank);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(ground,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(shade,3));
  geometry.setIndex(faces);geometry.computeVertexNormals();
  return {geometry,beds};
}
