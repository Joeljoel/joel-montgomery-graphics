// Pure costume props, drawn in the avatar view. No aiming, ammunition, projectile or attack API.
import * as T from './vendor/three.module.min.js';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {matchAct} from './match-idle.js?v=0.689.0-dev';
const TAU=Math.PI*2, W=Math.PI,up=new T.Vector3(0,1,0),right=new T.Vector3(1,0,0);
const cl=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=cl(x);return x*x*(3-2*x)};
const edge=(t,a,b)=>ease((t-a)/b);
const colors={
  dark:new T.MeshStandardMaterial({color:0x3c2b4a,roughness:.54,metalness:.17}),
  warm:new T.MeshStandardMaterial({color:0xffa025,roughness:.49,metalness:.12}),
  metal:new T.MeshStandardMaterial({color:0xe6f1f1,roughness:.32,metalness:.41}),
  scarf:new T.MeshStandardMaterial({color:0x7b2545,roughness:.66}),
  foam:new T.MeshStandardMaterial({color:0xd56aae,roughness:.44}),
};
colors.bone=new T.MeshStandardMaterial({color:0xffe6aa,roughness:.45});
colors.turquoise=new T.MeshStandardMaterial({color:0x1aa4aa,roughness:.35});
colors.indigo=new T.MeshStandardMaterial({color:0x253b60,roughness:.54});
const orb=(color)=>new T.MeshBasicMaterial({color,transparent:true,depthWrite:false});
const light=orb(0x78f9ff),pink=orb(0xfa76fd),amber=orb(0xffe424);
function mount(parent,geo,material,x=0,y=0,z=0){
  const m=new T.Mesh(geo,material);m.position.set(x,y,z);parent.add(m);return m;
}
function block(p,m,x,y,z,w,h,d,r=.022){
  return mount(p,new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/3,h/3,d/3)),m,x,y,z);
}
function tube(p,m,x,y,z,r,h,r2=r){
  return mount(p,new T.CylinderGeometry(r,r2,h,12),m,x,y,z);
}
function token(p,m,points,depth=.014){
  const s=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  return mount(p,new T.ExtrudeGeometry(s,{depth,steps:1,bevelEnabled:true,bevelSegments:1,bevelSize:.012,bevelThickness:.009}),m);
}
function toy(p){
  // Bubble-toy proportion, big emission cap and an orange plastic handle.
  block(p,colors.warm,.002,-.047,0,.101,.154,.102).rotation.z=-.28;
  block(p,colors.foam,.065,.041,0,.197,.116,.126);
  block(p,colors.scarf,.042,.044,-.068,.118,.081,.02);
  block(p,colors.scarf,.042,.044,.068,.118,.081,.02);
  const nose=tube(p,colors.warm,.189,.061,0,.061,.072,.048);
  nose.rotation.z=W*.5;
  const plug=tube(p,colors.turquoise,.225,.061,0,.043,.019);
  plug.rotation.z=W*.5;
  const toyBadge=stars(p,colors.bone,.035);
  toyBadge.position.set(.057,.041,.071);toyBadge.rotation.z=.37;
  const back=tube(p,colors.turquoise,.017,.047,0,.038,.123);back.rotation.x=W*.5;
}
function danceProp(p,short){
  const grip=new T.Group(),steel=new T.Group();p.add(grip,steel);
  const silhouette=short?[[0,0],[-.050,.037],[-.075,.16],[-.058,.32],[-.008,.419],[.047,.427],[.080,.357],[.056,.212],[.045,.055]]:[[0,0],[-.040,.051],[-.050,.47],[-.037,.568],[.008,.638],[.038,.629],[.054,.504],[.043,.046]];
  steel.position.y=.055;
  token(steel,colors.metal,silhouette,.018);
  const l=short?.42:.638;
  const accent=token(steel,short?colors.bone:colors.turquoise,[[0,.015],[-.016,l*.76],[.009,l*.91],[.021,l*.67],[.017,.027]],.003);
  accent.position.z=.021;
  const reverse=accent.clone();reverse.position.z=-.010;steel.add(reverse);
  block(grip,short?colors.warm:colors.indigo,0,.051,0,short?.156:.142,.032,.102);
  tube(grip,short?colors.scarf:colors.dark,0,-.015,0,.033,.125);
  tube(grip,short?colors.bone:colors.warm,0,-.079,0,.037,.026);
  for(let j=0;j<2;j++)block(grip,colors.bone,0,-.008-j*.032,.03,.053,.014,.008).rotation.z=.5;
  p.userData.steel=steel;
}
function stars(p,m,r,n=5){
  const points=Array.from({length:n*2},(_,i)=>{
    const a=W*i/n,r0=r*(i%2?.34:1);
    return [r0*Math.sin(a),r0*Math.cos(a)];
  });
  return token(p,m,points,.006);
}
function prop(parent,name,make){
  const g=new T.Group();g.name=name;make(g);g.visible=false;parent.add(g);return g;
}
export function rareProps(rig){
  let avatar=rig.root,kit=null,mask=null,pop=false,lastKind='',lastT=-1,match=null;
  const v=new T.Vector3(),p=new T.Vector3(),home=new T.Vector3(),dir=new T.Vector3(),worldQ=new T.Quaternion(),rootQ=new T.Quaternion();
  const mix=(a,b,u)=>a+(b-a)*u;
  function bodyDirection(item,body,axis,x,y,z){
    rig.root.getWorldQuaternion(rootQ).invert();body.getWorldQuaternion(worldQ);
    worldQ.premultiply(rootQ);dir.set(x,y,z).normalize().applyQuaternion(worldQ);
    item.quaternion.setFromUnitVectors(axis,dir);
  }
  function build(){
    const root=rig.root;
    const western=prop(root,'Rare • Western cartoon prop',toy);
    const japanese=prop(root,'Rare • Japanese ceremonial prop',p=>danceProp(p,false));
    const arabian=prop(root,'Rare • Arabian ornamental prop',p=>danceProp(p,true));
    const caseP=prop(root,'Rare • Japanese costume sheath',p=>{
      block(p,colors.indigo,0,-.295,0,.086,.618,.078,.03);
      block(p,colors.turquoise,0,-.081,0,.09,.032,.085,.01);
      block(p,colors.warm,0,-.041,0,.101,.029,.091,.009);
      block(p,colors.scarf,0,-.582,0,.094,.063,.085,.021);
      for(const y of [-.18,-.43])block(p,colors.bone,0,y,.041,.082,.028,.016,.006);
    });
    const pocket=prop(root,'Rare • Western costume holster',p=>{
      block(p,colors.scarf,0,-.01,-.048,.151,.165,.103,.026);
      block(p,colors.warm,0,.054,-.015,.138,.026,.054,.007);
    });
    const fx=prop(root,'Rare • Comic pop',p=>{stars(p,amber,.14);for(let i=0;i<4;i++)mount(p,new T.BoxGeometry(.064,.023,.016),pink,.09*Math.sin(i*W/2),.09*Math.cos(i*W/2),-.019).rotation.z=i*W/2});
    const boots=[0,1].map(i=>prop(root,'Rare • Diagnostics '+i,p=>{
      const m=i?pink:light;
      const ring=mount(p,new T.TorusGeometry(.074,.008,6,16),m,0,.021,.034);ring.rotation.x=W*.5;
      stars(p,m,.085,4).position.z=.056;
    }));
    kit={western,japanese,arabian,caseP,pocket,fx,boots};
  }
  function hide(){
    if(kit)for(const v of Object.values(kit)){
      if(Array.isArray(v)){for(const o of v)o.visible=false}else v.visible=false;
    }
    match?.hide();
    if(mask){mask.position.set(0,0,0);mask.rotation.x=0;mask=null}
  }
  function mark(name){
    return avatar.getObjectByName(name)||rig.root.getObjectByName(name);
  }
  function at(o,node,x,y,z){
    node.localToWorld(v.set(x,y,z));rig.root.worldToLocal(v);o.position.copy(v);
    rig.root.getWorldQuaternion(rootQ).invert();
    node.getWorldQuaternion(worldQ);
    o.quaternion.copy(rootQ).multiply(worldQ);
  }
  return {
    avatar(o){avatar=o},
    update(ep){
      hide();
      if(!ep?.active||ep.kind!=='arabianMatch')match?.stop();
      if(!ep?.active){lastKind='';lastT=-1;pop=false;return}
      if(ep.kind==='arabianMatch'){
        const s=avatar!==rig.root?'Wrist':'Elbow';
        lastKind=ep.kind;lastT=ep.t;match??=matchAct(rig.root);
        match.update(ep,mark('Chassis')||rig.body,mark('Right'+s),mark('Left'+s),s==='Wrist');
        return;
      }
      if(!kit&&ep.kind!=='swimmer')build();
      const {kind,t}=ep;
      if(kind!==lastKind||t<lastT)pop=false;
      const old=lastT;lastT=t;lastKind=kind;
      if(kind==='swimmer'){
        mask=mark('Outfit Helmet 1');
        if(mask?.visible){mask.position.y=.203*ep.mask;mask.position.z=-.055*ep.mask;mask.rotation.x=-.24*ep.mask}
        return;
      }
      const body=mark('Chassis'),skin=avatar!==rig.root;
      const wrist=mark(skin?'RightWrist':'RightElbow');
      if(!body||!wrist)return;
      if(kind==='future'){
        for(let i=0;i<2;i++){
          const o=kit.boots[i],b=mark(i?'RightBoot':'LeftBoot'),u=t-(i?1.48:1.18);
          if(b&&u>0&&u<2.18){
            o.visible=true;at(o,b,0,-.056,.14);
            const flick=i&&u>1.39?Math.pow(Math.sin(37*u),2):1;
            const strength=cl(u/.2)*cl((2.18-u)/.31)*flick;
            o.scale.setScalar(.42+strength*(.75+.15*Math.sin(u*17)));
          }
        }
        return;
      }
      const item=kit[kind];if(!item)return;
      const palm=skin?-.092:-.196;
      if(kind==='western'){
        const holster=kit.pocket;
        at(holster,body,-.363,-.086,-.026);holster.rotateZ(-.28);holster.visible=true;
        at(item,wrist,0,palm,0);
        // Pantomime: the oversized toy rolls about the actual grip, never
        // follows a target, and remains one object when pocketed.
        const held=ep.prop,tip=edge(t,2.98,.54)*(1-edge(t,3.73,.55));
        home.set(0,.075,.009);holster.updateMatrix();home.applyMatrix4(holster.matrix);
        item.position.lerp(home,1-held);
        bodyDirection(item,body,right,mix(-.92,-.22,tip),mix(.33,.96,tip),.31*(1-tip)+.08);
        const swivel=edge(t,1.21,.85)*TAU;
        const tuck=(1-held)*1.06;
        item.rotateY(.34*Math.sin(swivel)+.12*tuck);item.rotateZ(.26*Math.sin(swivel)+.65*tuck);
        item.rotateX(swivel+.36*tuck);
        item.visible=t>.24&&t<5.64;item.scale.setScalar(1);
        if(t>=3.59&&t<3.91){
          const b=cl((t-3.59)/.32);kit.fx.visible=true;
          kit.fx.position.copy(item.position).add(p.set(.262,.061,0).applyQuaternion(item.quaternion));
          kit.fx.quaternion.copy(item.quaternion);kit.fx.rotateY(.57);kit.fx.scale.setScalar(.74+.95*b);
          if(!pop&&t<3.72&&old<3.59){pop=true;globalThis.joelAudio?.play?.('pop')}
        }
      }else if(kind==='japanese'){
        const sheath=kit.caseP;
        at(sheath,body,-.161,.057,.209);
        bodyDirection(sheath,body,up,.56,.15,.81);sheath.visible=t>.14&&t<6.95;
        at(item,wrist,0,palm,0);
        item.position.lerp(sheath.position,1-ep.prop);
        const launch=edge(t,1.19,.63),upBeat=edge(t,1.81,.48),sweep=edge(t,2.83,.91),lift=edge(t,4.60,.60),home=edge(t,5.46,.88);
        bodyDirection(item,body,up,mix(-.56,mix(-.82,-.31,upBeat)+1.14*sweep-.38*lift,launch*(1-home)),
          mix(-.15,.56+.40*upBeat-1.36*sweep+.61*lift,launch*(1-home)),mix(-.81,.25+.57*sweep-.31*lift,launch*(1-home)));
        item.rotateY(-.39+.50*sweep-.39*lift);
        item.visible=t>.14&&t<6.95;item.scale.setScalar(1);
        item.userData.steel.scale.y=Math.max(.002,ep.prop);item.userData.steel.visible=ep.prop>.015;
      }else{
        at(item,wrist,0,palm,0);
        const crest=edge(t,1.02,.67)*(1-edge(t,2.14,.52)),cloth=ep.hold;
        bodyDirection(item,body,up,-.41-.12*cloth,.69+.29*crest,.34-.21*crest);
        item.rotateY(-.26-.44*cloth);
        item.visible=ep.prop>.007;item.scale.setScalar(1);
        item.userData.steel.scale.y=Math.max(.002,ep.prop);
      }
    }
  };
}
