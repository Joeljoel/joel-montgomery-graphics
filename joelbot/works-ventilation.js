// Filter Works. Formed parts share the hall compressor shader and reflection
// cards. Linear base colour and two normalized finish channels per vertex.
import * as T from './vendor/three.module.min.js';
import {finishShader} from './park-finishes.js?v=0.1620.0-dev';

const coat=(hex,metal,rough)=>[new T.Color(hex),Math.round(metal*255),Math.round(rough*255)];
const lagoon=coat(0x208aa0,0,.42),petrol=coat(0x14566a,0,.48),navy=coat(0x19344d,0,.53),
  enamel=coat(0x29a4b2,0,.34),amber=coat(0xffb922,0,.32),rubber=coat(0x142132,0,.84),
  throat=coat(0x081622,0,.77),steel=coat(0xb5c7d1,.88,.39),rim=coat(0xe2e9e7,.92,.26),
  vane=coat(0xc5d5dc,.78,.34),iron=coat(0x6f8698,.69,.48),zinc=coat(0x8da9b7,.54,.46);

// All profiles advance towards +Z in tool space. Split rings at material
// changes and hard shoulders. Smooth around a turned or rolled circumference.
function tooling(){
  const pos=[],norm=[],rgb=[],mr=[],ix=[];
  const point=new T.Vector3(),normal=new T.Vector3();
  const frame=new T.Matrix4();
  function vertex([c,m,r],x,y,z,nx,ny,nz,light=1){
    point.set(x,y,z).applyMatrix4(frame);
    normal.set(nx,ny,nz).transformDirection(frame);
    pos.push(point.x,point.y,point.z);
    norm.push(Math.round(normal.x*32767),Math.round(normal.y*32767),Math.round(normal.z*32767));
    const scale=65535*light;
    rgb.push(Math.round(c.r*scale),Math.round(c.g*scale),Math.round(c.b*scale));mr.push(m,r);
    return pos.length/3-1;
  }
  function quad(a,b,c,d){ix.push(a,b,d,b,c,d)}
  function sheet(c,x0,x1,y0,y1,z){
    const k=vertex(c,x0,y0,z,0,0,1);
    vertex(c,x1,y0,z,0,0,1);vertex(c,x1,y1,z,0,0,1);vertex(c,x0,y1,z,0,0,1);
    quad(k,k+1,k+2,k+3);
  }
  // [radius, axial station, optional contact tint] around a circle or the
  // rounded offset of a rectangular core. A terminal zero closes the face.
  function profile(x,y,steps,n=16,w=0,h=0){
    const path=[];
    for(let i=0;i<n;i++){
      const corner=Math.floor(4*i/n),a=(w||h)?(corner+(i%(n/4))/(n/4-1))*Math.PI/2:i*2*Math.PI/n;
      path.push([Math.cos(a),Math.sin(a),x+(corner===0||corner===3?w:-w),y+(corner<2?h:-h)]);
    }
    let [r,z,t=1]=steps[0];
    for(const [c,R,Z,T=1] of steps.slice(1)){
      const a=pos.length/3;
      if(R<=0){
        const facing=R<0?-1:1;
        for(const [u,v,X,Y] of path)vertex(c,X+r*u,Y+r*v,z,0,0,facing,t);
        for(let i=1;i<n-1;i++){
          if(facing<0)ix.push(a,a+i+1,a+i);
          else ix.push(a,a+i,a+i+1);
        }
        return;
      }
      for(const [u,v,X,Y] of path)vertex(c,X+r*u,Y+r*v,z,u*(Z-z),v*(Z-z),r-R,t);
      for(const [u,v,X,Y] of path)vertex(c,X+R*u,Y+R*v,Z,u*(Z-z),v*(Z-z),r-R,T);
      for(let i=0;i<n;i++){
        const j=(i+1)%n;
        quad(a+i,a+j,a+n+j,a+n+i);
      }
      r=R;z=Z;t=T;
    }
  }
  // A stamped grille. Each folded vane doubles back into shadow
  // between each rolled lip. The ends die inside the flanged surround.
  function register(x,y,w,h,z,depth,rows){
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2;
    const front=z+depth;
    sheet(throat,l+.077,r-.077,b+.077,t-.077,z+.005);
    profile(x,y,[[.145,z],[navy,.145,front-.022],[zinc,.115,front],
      [petrol,.045,front],[iron,.038,z+.009,.48]],8,w/2-.145,h/2-.145);
    const pitch=(h-.24)/rows;
    for(let i=0;i<rows;i++){
      const top=b+.12+pitch*(i+1);
      const fold=(c,y0,z0,y1,z1,s0,s1)=>{
        const k=pos.length/3;
        for(const [u,v,d,s] of [[l+.084,y0,z0,s0],[r-.084,y0,z0,s0],[r-.084,y1,z1,s1],[l+.084,y1,z1,s1]])
          vertex(c,u,v,d,0,z0-z1,y1-y0,s);
        quad(k,k+1,k+2,k+3);
      };
      fold(iron,top-.74*pitch,z+.008,top-.59*pitch,front-.037,.18,.48);
      fold(zinc,top-.59*pitch,front-.037,top-.43*pitch,front-.031,.85,1);
      fold(steel,top-.43*pitch,front-.031,top,z+.008,1,.32);
    }
    // Wide grilles have a folded central stiffener crimped under the frame.
    if(w>2){
      const web=(a,d0,q,d1,c)=>{
        const k=pos.length/3;
        for(const [u,v,z] of [[a,b+.095,d0],[q,b+.095,d1],[q,t-.095,d1],[a,t-.095,d0]])
          vertex(c,x+u,v,z,d0-d1,0,q-a);
        quad(k,k+1,k+2,k+3);
      };
      web(-.058,z+.007,-.037,front-.004,iron);
      web(-.037,front-.004,.037,front-.004,petrol);
      web(.037,front-.004,.058,z+.007,iron);
    }
    for(const u of [l+.145,r-.145])for(const v of [b+.074,t-.074])
      profile(u,v,[[.031,front+.002],[steel,0]],6);
  }
  // Six swept blades. The broad suction face unwinds towards the tip,
  // with a returned leading edge and a clipped outer corner. Sample the
  // surface tangents for a continuous specular roll across each blade.
  function impeller(x,y,z,s,depth=s){
    for(let i=0;i<6;i++){
      const blade=(t,f)=>{
        const r=s*(.165+t*(.55-.029*(2*f-1)**2*t**3));
        const a=i*Math.PI/3+.38*t*t+(.78-.23*t-.063*t**4)*(f-.5);
        return new T.Vector3(x+r*Math.cos(a),y+r*Math.sin(a),
          z+depth*(.028+.103*(1-f)*(.75+.25*t)+.031*4*f*(1-f)));
      };
      for(let j=0;j<=5;j++){
        const t=j/5;
        for(const f of [0,.45,1]){
          const p=blade(t,f),n=blade(t+.001,f).sub(p).cross(blade(t,f+.001).sub(p));
          const k=vertex(vane,p.x,p.y,p.z,n.x,n.y,n.z,.66+.34*t);
          if(j&&f)quad(k-4,k-1,k,k-3);
        }
      }
      for(let j=0;j<=5;j++){
        const p=blade(j/5,0),q=blade(j/5+.001,0).sub(p);
        const k=vertex(iron,p.x,p.y,p.z-.024*depth,q.y,-q.x,0);
        vertex(iron,p.x,p.y,p.z,q.y,-q.x,0);
        if(j)quad(k-2,k,k+1,k-1);
      }
    }
    const turn=(steps,n)=>profile(x,y,steps.map(([c,r,d])=>
      c?[c,r*s,z+d*depth]:[r*s,z+d*depth]),n);
    turn([[null,.212,-.068],[iron,.212,.122],[rim,.188,.146],[rubber,.168,.146],
      [amber,.151,.178],[amber,.102,.204],[amber,.057,.204]],16);
    turn([[null,.069,.204],[steel,.058,.222],[iron,0,.222]],6);
  }
  function geometry(){
    const g=new T.BufferGeometry();
    g.setIndex(ix);
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('normal',new T.Int16BufferAttribute(norm,3,true));
    g.setAttribute('color',new T.Uint16BufferAttribute(rgb,3,true));
    g.setAttribute('parkMR',new T.Uint8BufferAttribute(mr,2,true));
    return g;
  }
  return {profile,register,impeller,sheet,geometry,
    place(x,y,z,yaw=0,pitch=0){frame.makeRotationFromEuler(new T.Euler(pitch,yaw,0)).setPosition(x,y,z)}};
}

function condenser(w,h,d,rise){
  const {profile,register,impeller,sheet,place,geometry}=tooling();
  // A rolled case set back from the grille. Carry the load on a closed
  // plinth instead of leaving daylight under the hazard stripe.
  const face=d/2-.29;
  place(0,0,-.145,0,-Math.PI/2);
  const side=w/2-.22,end=d/2-.365;
  profile(0,0,[[.18,0],[navy,.18,.3],[petrol,.22,.36],[lagoon,.22,h-.32],
    [rubber,.19,h-.29],[petrol,.19,h-.24]],12,side,end);
  place(0,0,0,0,-Math.PI/2);
  profile(0,0,[[.17,h-.26],[navy,-1]],12,w/2-.15,d/2-.15);
  profile(0,0,[[.17,h-.26],[steel,.2,h-.223],[navy,.2,h-.092],[petrol,.115,h],[petrol,0,h]],12,w/2-.15,d/2-.15);
  // Swaged supply flange, insulating sleeve, brushed barrel and roof seat.
  profile(1.6,.6,[[.51,h],[iron,.51,h+.065],[rim,.46,h+.097],[rubber,.39,h+.097],
    [lagoon,.39,h+.42],[enamel,.42,h+.46],[steel,.42,h+.53],[rim,.36,h+.56],
    [steel,.36,rise-.24],[iron,.42,rise-.19],[petrol,.42,rise]],12);
  place(0,0,face-.04);
  for(let i=0;i<7;i++)sheet(i%2?rubber:amber,(i/7-.5)*(w-.36),((i+1)/7-.5)*(w-.36),.035,.292,.006);
  for(const sign of [-1,1]){
    place(sign*(w/2-.002),0,-.145,sign*Math.PI/2);
    profile(0,h/2,[[.16,0],[petrol,.16,.024],[enamel,.112,.05],[lagoon,.058,.05],
      [petrol,.05,0]],8,d/2-.61,h/2-.65);
    for(const u of [-.89,.89])for(const y of [.72,h-.72])
      profile(u,y,[[.052,.004],[iron,.052,.028],[steel,0]],6);
  }
  place(0,0,face);
  const x=-.78,y=h/2+.05;
  profile(x,y,[[1.56,0],[petrol,1.56,.184],[enamel,1.49,.25],[steel,1.395,.25],
    [iron,1.34,.21],[rubber,1.34,.02],[throat,0,.02]],28);
  impeller(x,y,.027,1.77,.99);
  // Fixed safety guard. Shallow, concentric steel ribs tie into four
  // radial stays, clear of the fan and within the original face plane.
  for(const r of [.58,.94,1.26])profile(x,y,[[r+.022,.252],[iron,r+.022,.273],[zinc,r-.022,.281]],24);
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2;
    profile(x+1.445*Math.cos(a),y+1.445*Math.sin(a),[[.061,.254],[navy,0]],6);
  }
  for(const sign of [-1,1]){
    sheet(iron,x+sign*.9-.55,x+sign*.9+.55,y-.028,y+.028,.265);
    sheet(iron,x-.028,x+.028,y+sign*.9-.55,y+sign*.9+.55,.265);
  }
  profile(x,y,[[.4,.258],[iron,.4,.271],[zinc,.32,.279]],16);
  register(1.62,y,1.29,2.92,.002,.186,9);
  return geometry();
}

export function worksVentilation(finishAsset){
  const material=new T.MeshStandardMaterial({vertexColors:true});
  material.name='Works ventilation';
  material.onBeforeCompile=finishShader;
  material.customProgramCacheKey=()=>'park-mr-1';
  finishAsset?.visor?.(material);
  material.envMapIntensity=1.06;
  const rotor=tooling();
  rotor.impeller(0,0,-.022,1);
  const blades=rotor.geometry();
  function batch(parent,name,geometry,poses){
    const mesh=new T.InstancedMesh(geometry,material,poses.length);
    mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;
    for(const [i,[x,y,z,angle=0]] of poses.entries())
      mesh.setMatrixAt(i,new T.Matrix4().makeRotationY(angle).setPosition(x,y,z));
    parent.add(mesh);
  }
  return {
    fan(anchor){
      const mesh=new T.Mesh(blades,material);
      mesh.name='Pump impeller';mesh.castShadow=mesh.receiveShadow=true;
      anchor.add(mesh);
    },
    arena(parent,d){
      const {site,arena413:A}=d.works;
      const first=A.units[0];
      const housing=condenser(first.w,first.h-A.floor,first.d,A.roof-A.floor);
      batch(parent,'Arena condensers',housing,A.units.map(u=>[u.x-d.origin-site.dx,A.floor,u.z-site.dz]));
      const high=tooling();
      high.register(0,0,2.6,1.76,0,.072,5);
      batch(parent,'Arena extractors',high.geometry(),[158.6,161.9].map(x=>[x,31,A.inner[2]+.115]));
    },
    // Seat the frames into the .05 wall lining and keep their faces
    // inside the existing .393 louvre projection on both sides.
    service(parent){
      const vent=tooling(),poses=[];
      vent.register(0,0,2.16,1.31,0,.349,5);
      for(const x of [170,176,182,188])poses.push([x,31.75,-5.96],[x,28.25,29.96,Math.PI]);
      batch(parent,'Service extractors',vent.geometry(),poses);
    }
  };
}
