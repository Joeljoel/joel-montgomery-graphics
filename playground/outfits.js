import {robotopiaCap} from './robotopia-cap.js';
import {discoGroove} from './disco-groove.js?v=0.1381.0-dev';
import {dressShoe} from './dress-shoes.js?v=0.1406.0-dev';
import {journeys} from './journeys.js?v=0.1614.0-dev';
import {parkAsset} from './park-assets.js?v=0.1614.0-dev';
import {finish} from './lighting.js';
import {fitPoncho} from './poncho.js?v=0.1513.0-dev';
import {standaloneWardrobe} from './standalone-wardrobe.js?v=0.1513.0-dev';
import {vintageSurfTee} from './surf-tee.js?v=raglan-1';
import * as T from './vendor/three.module.min.js';
import {group,part,box,rod,bake} from './models.js?v=0.1614.0-dev';

const cream=0xffedc3, ink=0x153150, aqua=0x10ddcf, yellow=0xffbf23;
const leather=0x8c4323, dark=0x492528, ochre=0xe39848, red=0xea2443;

// Sweep a closed profile around the joint. Each row supplies the colour
// of its band, letting curved trim and fabric share the same baked mesh.
function bands(g,rows,warp=()=>0,recess=0){
  const n=32;
  for(let i=1;i<rows.length;i++){
    const [a,b]=[rows[i-1],rows[i]];
    const geo=new T.CylinderGeometry(1,1,1,n,1,true),p=geo.attributes.position;
    for(let j=0;j<p.count;j++){
      const row=p.getY(j)>0?b:a,x=p.getX(j),z=p.getZ(j);
      p.setXYZ(j,x*row[0],row[1]+warp(x,z,row[0]),z*row[2]+recess*Math.max(0,-z)**8);
    }
    geo.computeVertexNormals();
    part(g,geo,b[3]);
  }
}

function mask(g){
  // An open gasket frames the actual blinking lights.
  const loop=[];
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16,rounded=v=>Math.sign(v)*Math.sqrt(Math.abs(v));
    const x=rounded(Math.cos(a)),y=rounded(Math.sin(a));
    loop.push(new T.Vector3(x*.356,y*.192+.01,.521-.112*x*x));
  }
  const frame=new T.CatmullRomCurve3(loop,true);
  part(g,new T.TubeGeometry(frame,40,.043,8,true),ink);
  part(g,new T.TubeGeometry(frame,40,.031,8,true),aqua,0,0,.027);
  bands(g,[[.456,.015,.403],[.456,.102,.403,aqua]]);
  for(const s of [-1,1])box(g,yellow,s*.433,.024,.211,.066,.127,.105,.017);
  const path=new T.CatmullRomCurve3([[0,-.23,.451],[.27,-.25,.416],[.527,-.17,.219],
    [.56,.11,.143],[.605,.56,.115]].map(v=>new T.Vector3(...v)));
  part(g,new T.TubeGeometry(path,24,.05,9),aqua);
  box(g,ink,0,-.23,.456,.166,.093,.082,.024);
  for(const [y,c,r,h] of [[.42,ink,.062,.055],[.516,yellow,.069,.15],[.62,red,.073,.065],[.655,ink,.048,.01]])
    rod(g,c,.605+(y-.56)*.10,y,.115,r,h).rotation.z=-.10;
}

function stetson(g){
  bands(g,[[.24,.238,.24],[.738,.205,.639,leather],[.75,.228,.65,dark],
    [.735,.252,.64,ochre],[.416,.29,.394,0xc57b3b],[.418,.37,.39,dark],
    [.405,.39,.38,ochre],[.355,.605,.322,0xbe7033],[.31,.648,.30,ochre],
    [.229,.65,.186,0xd58b40],[.192,.596,.163,leather],[0,.59,0,leather]],
    (x,z,r)=>Math.max(0,r-.42)*(.76*x**4-.1*z));
  box(g,yellow,0,.342,.395,.09,.09,.028,.009).rotation.z=Math.PI/4;
  box(g,aqua,0,.342,.414,.048,.048,.014).rotation.z=Math.PI/4;
}

function trunks(g){
  bands(g,[[.16,-.072,.13],[.33,-.068,.25,red],[.349,.046,.269,red],
    [.347,.066,.268,cream],[.338,.101,.266,red]]);
  for(const s of [-1,1])box(g,cream,s*.026,.016,.273,.019,.089,.02).rotation.z=s*.33;
}

function poncho(g){
  const sage=0x325e55;
  // Scoop the back around the animated charge indicator.
  bands(g,[[.22,-.025,.233],[.403,-.025,.365,dark],[.414,.004,.372,cream],
    [.411,.026,.37,leather],[.406,.044,.37,ochre],[.397,.067,.369,sage],
    [.389,.083,.366,cream],[.377,.144,.357,sage],[.374,.161,.353,cream],
    [.365,.192,.35,sage],[.352,.269,.346,sage],[.283,.327,.263,0xb54029],[.2,.349,.21,red]],
    (x,z)=>-.032*z+.065*Math.abs(x)+.052*Math.max(0,-z)**6,.095);
  for(const s of [-1,1]){
    for(const i of [1,2]){
      const patch=box(g,cream,s*i*.088,.093+i*.016,.368-i*i*.009,.054,.054,.014);
      patch.rotation.order='YXZ';patch.rotation.y=s*i*.215;patch.rotation.z=Math.PI/4;
    }
  }
}

function fin(g){
  box(g,aqua,0,-.061,.014,.316,.09,.362,.024);
  box(g,yellow,0,.011,.125,.315,.056,.066,.018);
  box(g,aqua,0,-.067,.213,.303,.158,.119,.042);
  // Flared fin with a shallow upturned split tip and stiffening ribs.
  const geo=new T.BoxGeometry(1,1,1,4,1,3),p=geo.attributes.position;
  for(let j=0;j<p.count;j++){
    const x=p.getX(j),u=p.getZ(j)+.5;
    p.setXYZ(j,x*(.274+.193*u),p.getY(j)*.047+.074*u*u,.168+.408*u-.075*u**5*(1-2*Math.abs(x)));
  }
  geo.computeVertexNormals();part(g,geo,0x28e5df,0,-.122,0);
  for(const s of [-1,1]){
    const rib=box(g,ink,s*.168,-.07,.373,.029,.035,.42);
    rib.rotation.set(-.18,s*.205,0);
  }
}

function boot(g,side){
  box(g,dark,0,-.168,.057,.298,.071,.471,.03);
  box(g,leather,0,-.091,.074,.302,.17,.465,.073);
  box(g,ochre,0,-.092,.27,.24,.094,.084,.041);
  rod(g,leather,0,.004,0,.161,.198,.133);
  rod(g,ochre,0,.097,0,.17,.044,.161);
  rod(g,dark,0,-.009,0,.161,.039);
  box(g,yellow,side*.157,-.01,0,.016,.067,.067).rotation.x=Math.PI/4;
}

// The belt is fixed to the pelvis, not the spinning chest. Split the load
// smoothly across the shared seat, then drive each cuff from its own thigh.
function fitBoardshorts(root,piece,item){
  const hips=root.getObjectByName('Chassis');
  const legs=['LeftLeg','RightLeg'].map(n=>root.getObjectByName(n));
  const knees=['LeftKnee','RightKnee'].map(n=>root.getObjectByName(n));
  const joint=new T.Vector3(),hinge=new T.Quaternion();
  const mesh=item.getObjectByProperty('isMesh',true);
  const a=mesh.geometry.attributes.position,rest=a.array.slice();
  const q=new T.Quaternion(),v=new T.Vector3(),axis=new T.Vector3();
  const cloth=[];
  for(let i=0;i<a.count;i++){
    const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
    if(y>=-.023||z>.206)continue;
    const w=T.MathUtils.smoothstep(-y,.023,.155);
    // The centre seam is shared through the seat. Below the gusset,
    // even the inner edges belong completely to the individual cuffs.
    const split=Math.max(T.MathUtils.smoothstep(Math.abs(x),0,.065),T.MathUtils.smoothstep(-y,.125,.154));
    cloth.push({i,w,side:x>0?0:1,split,front:T.MathUtils.smoothstep(z,-.04,.095)});
  }
  a.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;
  hips.parent.add(piece);
  return ()=>{
    if(!piece.visible)return;
    piece.position.copy(hips.position);
    for(const {i,w,side,split,front} of cloth){
      const leg=legs[side],x=rest[3*i],y=rest[3*i+1],z=rest[3*i+2];
      const t=w*split;
      // Rotate the free cloth around the hinge. Soften the deepest folds
      // where raised knees would otherwise turn the front inside out.
      q.identity().slerp(leg.quaternion,t*.91);
      v.set(x-leg.position.x,y-.008,z).applyQuaternion(q);
      axis.copy(leg.position).sub(hips.position);
      // Pull the fold clear of the hip when the knee rises past the belt.
      const fold=T.MathUtils.smoothstep(-leg.rotation.x,.65,1.9);
      const forward=fold*front*split;
      v.x+=leg.position.x;
      v.y+=.008+t*(axis.y-.008);
      v.z+=t*axis.z+forward*(.096*w+.038*w*(1-w));
      // At a high tuck the foot folds back below the thigh. Carry the
      // opening around the knee instead of projecting past the hinge.
      const knee=knees[side];
      const bend=fold*T.MathUtils.smoothstep(knee.rotation.x,.38,1.43);
      if(bend>0){
        hinge.identity().slerp(knee.quaternion,.77);
        joint.set(x-leg.position.x,y+.145+.022*(1-front),z*.87).applyQuaternion(hinge)
          .add(knee.position).applyQuaternion(leg.quaternion).add(axis);
        v.lerp(joint,t*t*bend);
      }
      a.setXYZ(i,v.x,v.y,v.z);
    }
    a.needsUpdate=true;
    mesh.geometry.computeVertexNormals();
  };
}

// Build only selected pieces, once per joint. Preview swaps never reparent
// the rig, replace its pose function, or affect simulation bounds.
export function outfitModel(root,tailored=false){
  const pieces=[];
  const travel=tailored?journeys(root):null;
  const standalone=tailored?standaloneWardrobe(root):null;
  const surfTee=tailored?vintageSurfTee(root):null;
  let hem,swim,western,shorts,groove;
  // Fetch once on first use. Each piece retains its own wardrobe visibility
  // and the existing procedural gear stays in place until the kit is ready.
  function swimPiece(piece,joint){
    if(!swim)swim=new Promise(resolve=>{
      parkAsset('Swim',model=>{
        const rubber=new T.MeshPhongMaterial({vertexColors:true,shininess:38,specular:0x333333});
        const fabric=new T.MeshPhongMaterial({vertexColors:true,shininess:6,specular:0x101010});
        finish(rubber,'lacquer');
        resolve({model,rubber,fabric});
      },'0.360.0-dev');
    });
    swim.then(({model,rubber,fabric})=>{
      const name=joint==='Helmet'?'Mask':joint==='Chassis'?'Waist':joint;
      const item=model.getObjectByName(name);
      if(!item){
        if(name.endsWith('Leg')&&shorts)piece.clear();
        return;
      }
      item.name='Swim '+name;
      item.position.setScalar(0);
      item.traverse(m=>{
        if(!m.isMesh)return;
        m.material=name==='Waist'?fabric:rubber;
        m.castShadow=false;
      });
      piece.clear();
      piece.scale.setScalar(1);
      piece.add(item);
      if(name==='Waist'){
        fabric.side=T.DoubleSide;
        shorts=fitBoardshorts(root,piece,item);
      }
    });
  }
  // The hat and boots share a file, but each attaches independently.
  function westernPiece(piece,joint){
    if(!western)western=new Promise(resolve=>{
      parkAsset('Western',model=>{
        const felt=new T.MeshPhongMaterial({vertexColors:true,shininess:7,specular:0x1d1510});
        const hide=new T.MeshPhongMaterial({vertexColors:true,shininess:30,specular:0x382420});
        resolve({model,felt,hide});
      },'0.272.0-dev.2');
    });
    western.then(({model,felt,hide})=>{
      const hat=joint==='Helmet';
      const item=model.getObjectByName(hat?'Stetson':joint);
      if(!item)return;
      item.name='Western '+joint;
      item.position.setScalar(0);
      item.traverse(m=>{
        if(!m.isMesh)return;
        m.material=hat?felt:hide;
        m.castShadow=false;
      });
      piece.clear();
      piece.scale.setScalar(1);
      piece.add(item);
    });
  }
  function attach(slot,id,joint,build,side){
    const parent=root.getObjectByName(joint);
    const shoe=build===boot?parent.children.find(o=>o.isMesh||o.userData.name===joint+' shell'):null;
    let piece;
    pieces.push(selection=>{
      const active=selection[slot]===id;
      if(active&&!piece){
        piece=group(parent);
        piece.name='Outfit '+joint+' '+id;
        if(!tailored&&build===robotopiaCap)piece.scale.set(1.3,1.31,1.32);
        if(tailored){
          if(build===mask)piece.scale.set(.79,.8,.8);
          if(build===stetson)piece.scale.set(.75,.78,.75);
          if(build===trunks||build===poncho)piece.scale.set(.75,.9,.77);
          if(build===boot)piece.scale.set(.735,.67,.81);
          if(build===fin)piece.scale.set(.75,.69,.86);
        }
        build(piece,side);
        const mesh=bake(piece);
        mesh.material.shininess=20;
        mesh.castShadow=false;
        if(tailored&&(build===stetson||build===boot))westernPiece(piece,joint);
        if(tailored&&id===1)swimPiece(piece,joint);
        if(tailored&&build===poncho)hem=fitPoncho(piece,mesh);
      }
      if(piece)piece.visible=active;
      if(shoe)shoe.visible=!active&&selection.feet!==7;
    });
  }
  attach('head',1,'Helmet',mask);
  attach('head',2,'Helmet',stetson);
  attach('head',7,'Helmet',robotopiaCap);
  attach('torso',1,'Chassis',trunks);
  attach('torso',2,'Chassis',poncho);
  for(const [name,side] of [['Left',1],['Right',-1]]){
    attach('torso',1,name+'Leg',g=>{
      rod(g,red,0,-.054,0,.14,.129,.133);
      rod(g,cream,0,-.113,0,.135,.017);
      box(g,cream,side*.138,-.054,0,.015,.099,.034);
    });
    attach('feet',1,name+'Boot',fin);
    attach('feet',2,name+'Boot',boot,side);
    const ankle=root.getObjectByName(name+'Boot');
    let oxford;
    pieces.push(selection=>{
      if(selection.feet===7)oxford??=dressShoe(ankle,tailored,side);
      if(oxford)oxford.visible=selection.feet===7;
    });
  }
  const dress=selection=>{
    for(const update of pieces)update(selection);
    travel?.(selection);standalone?.set(selection);surfTee?.(selection.torso);
    if(tailored&&selection.torso===8)groove??=discoGroove(root);
    groove?.(selection.torso===8);
  };
  dress.tick=(p,s,pose)=>{hem?.(p,s);shorts?.();travel?.tick(p,s,pose);standalone?.tick(p,s);surfTee?.tick?.();groove?.tick()};
  return dress;
}
