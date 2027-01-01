// Canyon Passage, picture cut. All marks are seconds after the completion
// board clears. The stage lives at the original Summit pad, +Z to the shop.
import * as T from './vendor/three.module.min.js';
import {group,part,box,ball,rod,bake,patrol} from './models.js?v=0.1731.0-dev';
import {registerWaveSouvenirStock} from './wave-souvenir-occlusion.js?v=0.1731.0-dev';
import {createCanyonCowboyProps} from './canyon-cowboy-props.js';

const PI=Math.PI, V=T.Vector3, lerp=T.MathUtils.lerp;
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=(x,a,b)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)};
const pulse=(x,a,b,c)=>ease(x,a,b)*(1-ease(x,b,c));
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const DROP=.44, IMPACT=.56, REACH=1.18, GRIP=1.82, LIFT=1.94, LOOK=2.98, SCAN=3.92;
const LOWER=3.73, CARRIED=4.33, SHOP=5.48;
const BURST=9.68, DRAW=17.98, WIDE=18.52;
const TITLE=18.72, LAST=18.8, FREEZE=18.9, PAINT=18.94, THAW=22.3, HIT=22.46, DOLLY=22.52, END=27.8;
// Five frames per beat at 25 fps, six at 30. Picture time includes the
// stamp, animation time doesn't. The last approach gets four frames at 25 fps.
// The third cup lands in time for its pop in the last wide frame.
const releases=[18.2,18.4,18.6,LAST],hits=[18.3,18.5,18.66,18.94];
const styles=['sunset','lagoon','berry','sunset'];
const closeups=[[13.68,-1,1.12],[14.88,0,1.38],[15.88,-1,.76],
  [16.68,3,.89],[17.28,-1,.48],[17.68,0,.49]];
const marks=[[0,'toy'],[DROP,'drop'],[IMPACT,'impact'],[REACH,'reach'],[GRIP,'grip'],
  [LIFT,'boom'],[LOOK,'inspect'],[SCAN,'scan'],
  [SHOP,'shop'],[7.28,'listen'],[8.32,'wait'],[BURST,'burst'],[10.44,'encircle'],
  [11.68,'shoulder'],...closeups.map(([t,id])=>[t,id<0?'hero':id===0?'leader':'deputy']),
  [DRAW,'draw'],[releases[0],'cup 1'],[releases[1],'cup 2'],[WIDE,'wide'],
  [releases[2],'cup 3'],[TITLE,'title spin'],[LAST,'cup 4'],[FREEZE,'freeze'],[PAINT,'paint'],[THAW,'incoming'],
  [HIT,'pop'],[DOLLY,'dolly'],[END,'play']];
export function canyonTiming(seconds){
  const t=Math.min(END,Math.max(0,seconds));
  // Match cut to the same travelling cup. Stretch its last 40 ms over
  // four film frames, then return to real time as the parts spring apart.
  const flight=clamp((t-THAW)/(HIT-THAW));
  const u=t<FREEZE?t:Math.round((FREEZE+.04*flight+Math.max(0,t-HIT))*1e9)/1e9;
  return {t,u,shot:marks.findLast(([a])=>a<=t)[1],
    hideSouth:t<THAW,hideNorth:t<THAW,
    bars:.211*ease(t,11.98,13.66)*(1-ease(t,DRAW,18.16)),
    paint:ease(t,PAINT,19.1)*(1-ease(t,21.85,THAW)),
    logo:ease(t,18.98,19.42)*(1-ease(t,21.65,22.12)),back:ease(t,25.5,END)};
}

// Pocket-sized boardwalk concession. Wrap the display bays around a real
// dark recess so the two pairs can cross the sill without a cut or wall.
function souvenirStand(live,d){
  const {x:siteX,z:siteZ,yaw}=d.canyon.souvenirs;
  const stand=group(live,siteX,d.orange.pad.h,siteZ),trim=group(stand),doors=[],stock=[];
  stand.name='Canyon souvenirs';stand.rotation.y=PI+yaw;
  // The park owns these samples for its lifetime. No patrol or wrist rig
  // shares geometry or materials with the shop when the cut is torn down.
  const kit=createCanyonCowboyProps(T,true);
  const walnut=0x602c28,oak=0xb05d35,honey=0xe1944b,cream=0xffe5a4,blue=0x147c81,
    gold=0xffb428,red=0xcb4132,ink=0x2d1a29;
  const board=(...a)=>box(trim,...a);
  function star(parent,x,y,z,r,c){
    const shape=new T.Shape();
    for(let i=0;i<10;i++){
      const a=PI*i/5,k=i%2?r*.52:r;
      shape[i?'lineTo':'moveTo'](k*Math.sin(a),k*Math.cos(a));
    }
    shape.closePath();
    part(parent,new T.ExtrudeGeometry(shape,{depth:.04,bevelSize:.011,bevelThickness:.012,bevelSegments:1}),c,x,y,z);
  }
  board(ink,0,1.5,-4.15,11,3,.23);
  // Close the timber shell on the playable sides and return the cornice.
  for(let i=-5;i<=5;i++)board(i%2?oak:0xbe6a39,i,1.48,-4.273,.986,3,.105);
  for(const y of [.21,2.74])board(walnut,0,y,-4.31,11.18,.23,.14);
  board(ink,0,2.55,-.1,4.3,.7,.3);
  for(let j=0;j<12;j++){
    const x=(j-5.5)*.33;
    board(0x41202b,x,1.18,-3.96,.302,2.5,.12);
    board(0x8a4730,x,1.93,-3.83,.16,.09,.13);
  }
  board(walnut,0,2.99,-2.12,11.35,.34,4.62);
  board(oak,0,2.91,.41,11.35,.16,.61);
  board(oak,0,.02,-.31,11.4,.085,2);
  for(let i=0;i<25;i++)board(i%3?honey:oak,(i-12)*.46,.03,1.02,.45,.055,.86);
  for(const s of [-1,1]){
    const x=s*3.79;
    for(let i=0;i<8;i++)board(i%2?oak:0xbe6a39,5.44*s,1.47,-.26-i*.535,.19,3,.526);
    for(const y of [.21,2.74])board(walnut,s*5.54,y,-2.09,.16,.23,4.34);
    for(const z of [-4.22,-2.11])board(honey,s*5.5,1.46,z,.19,2.91,.16);
    board(walnut,s*2.12,1.42,-1.92,.18,3,3.97);
    board(walnut,x,1.4,-.64,3.45,2.85,.44);
    for(let j=-6;j<=6;j++)board([oak,0xcc7442,0xc66b36][(j+6)%3],x+j*.256,1.45,-.24,.249,2.9,.41);
    for(const X of [2.1,5.42]){
      board(walnut,s*X,1.63,.15,.27,3.26,.41);
      board(honey,s*X,1.68,.37,.15,2.83,.046);
      for(const y of [.29,2.67])board(blue,s*X,y,.15,.34,.21,.51);
      board(cream,s*X,2.8,.15,.38,.058,.56);
      board(oak,s*(X+.29*s),2.45,.15,.11,.82,.2).rotation.z=-s*.81;
    }
    // Backlit velvet inset, lacquered frames, peg rail and two shelves.
    board(0x073342,x,1.48,.045,2.93,1.96,.19);
    board(blue,x,1.48,.15,2.72,1.72,.04);
    for(const k of [-1,1]){
      board(cream,x+k*1.41,1.46,.28,.09,1.99,.32);
      board(gold,x,1.47+k*.96,.28,2.92,.085,.34);
    }
    for(const Y of [.54,1.38]){
      board(walnut,x,Y,.41,2.9,.115,.63);
      board(cream,x,Y+.053,.45,2.95,.05,.65);
    }
    board(honey,x,2.18,.31,2.67,.068,.08);
    for(let j=-1;j<=1;j++){
      const X=x+j*.87,style=styles[1+j*s];
      const cloth=kit.bandana(style);
      cloth.position.set(X,1.33,.16);cloth.scale.setScalar(.75);
      stand.add(cloth);registerWaveSouvenirStock(stand,cloth);stock.push(cloth);
      board(gold,X,1.98,.49,.047,.42,.047);
      const toy=kit.display(styles[1-j*s]);
      toy.position.set(X,.62,.45);toy.scale.setScalar(1.33);
      toy.rotation.y=s*1.24;stand.add(toy);registerWaveSouvenirStock(stand,toy);
      board(gold,X,.537,.746,.24,.08,.025);
    }
    const door=group(stand,s*1.945,0,.18);
    doors.push({s,door});
    for(let j=0;j<12;j++){
      const h=1.105+.196*Math.cos(.44*j+1.11);
      box(door,j%2?oak:0xc7763d,-s*(.091+j*.16),.31+h/2,0,.156,h,.112);
      box(door,honey,-s*(.091+j*.16),.31+h,0,.16,.068,.146);
    }
    for(const y of [.39,1.09]){
      box(door,walnut,-s*.967,y,.078,1.91,.122,.068);
      box(door,blue,-s*.267,y,.121,.53,.14,.052);
      for(const a of [.13,.43])ball(door,gold,-s*a,y,.155,.042);
      rod(door,gold,0,y,0,.08,.31);
    }
    box(door,walnut,-s*1.835,1,.077,.13,1.413,.081);
    star(door,-s*1.03,.75,.113,.246,gold);
    bake(door);
    // Brass carriage lights and corner bolts.
    rod(trim,walnut,s*2.09,1.92,.59,.136,.42);
    rod(trim,0xffce56,s*2.09,1.92,.59,.141,.299);
    rod(trim,blue,s*2.09,2.17,.59,.195,.131,.074);
    board(blue,x,3.41,-.15,3.6,.86,.46);
    star(trim,s*4.56,3.48,.19,.29,gold);
    for(let i=0;i<9;i++){
      const col=i%2?cream:red,X=x+(i-4)*.36;
      board(col,X,2.92,.63,.361,.092,1.32).rotation.x=.3;
      ball(trim,col,X,2.689,1.25,.181,.163,.055);
    }
    const sample=kit.hat(styles[s+1]);
    sample.scale.setScalar(.93);sample.position.set(s*4.48,3.91,-.13);
    sample.rotation.z=-s*.24;stand.add(sample);registerWaveSouvenirStock(stand,sample);
  }
  board(cream,0,2.94,.73,4.39,.095,.26);
  board(walnut,0,3.58,.28,7.52,1.32,.38);
  board(gold,0,3.63,.49,7.3,1.27,.103);
  board(blue,0,3.63,.55,7.18,1.15,.08);
  for(let j=-11;j<=11;j++)ball(trim,cream,j*.305,4.135,.605,.033);
  for(const s of [-1,1])star(trim,3.23*s,3.58,.604,.22,gold);
  // Signwriter's outlines in a ten-unit square. Clipped shoulders, spurs,
  // wide slab serifs and a shallow crown across the nine raised letters.
  const letters={
    S:[[10,7, 7,7, 7,8.25, 3,8.25, 3,6.65, 8.6,5.1, 10,3.9, 10,1.4, 8.4,0, 1.7,0, 0,1.3, 0,3.2, 3,3.2, 3,1.75, 7,1.75, 7,3.51, 1.4,5.05, 0,6.2, 0,8.5, 1.7,10, 8.2,10, 10,8.7]],
    O:[[0,1.6, 0,8.4, 1.8,10, 8.2,10, 10,8.4, 10,1.6, 8.2,0, 1.8,0],
       [3,2.3, 3.7,1.75, 6.3,1.75, 7,2.3, 7,7.7, 6.3,8.25, 3.7,8.25, 3,7.7]],
    U:[[0,10, 4.45,10, 4.45,8.5, 3.45,8.3, 3.45,2.28, 4.1,1.75, 5.9,1.75, 6.6,2.28, 6.6,8.3, 5.55,8.5, 5.55,10, 10,10, 10,8.5, 9.3,8.3, 9.3,1.6, 7.5,0, 2.5,0, .7,1.6, .7,8.3, 0,8.5]],
    V:[[0,10, 4.5,10, 4.5,8.5, 3.5,8.3, 5.12,3.1, 6.72,8.3, 5.7,8.5, 5.7,10, 10,10, 10,8.5, 9.3,8.3, 6.37,0, 3.63,0, .7,8.3, 0,8.5]],
    E:[[0,0, 0,1.48, 1.1,1.72, 1.1,8.28, 0,8.52, 0,10, 10,10, 10,6.95, 7.5,6.95, 7.12,8.2, 4,8.2, 4,5.94, 6.9,6.12, 6.9,3.88, 4,4.06, 4,1.8, 7.12,1.8, 7.5,3.05, 10,3.05, 10,0]],
    N:[[0,0, 0,1.5, .85,1.72, .85,8.28, 0,8.5, 0,10, 3.5,10, 6.95,4.18, 6.95,8.28, 6,8.5, 6,10, 10,10, 10,8.5, 9.25,8.28, 9.25,0, 6.6,0, 3.13,5.84, 3.13,1.72, 4.1,1.5, 4.1,0]],
    I:[[1,0, 1,1.5, 3,1.8, 3,8.2, 1,8.5, 1,10, 9,10, 9,8.5, 7,8.2, 7,1.8, 9,1.5, 9,0]],
    R:[[0,0, 0,1.5, .9,1.75, .9,8.25, 0,8.5, 0,10, 8.1,10, 9.8,8.55, 9.8,5.9, 8.1,4.6, 9.4,1.7, 10,1.5, 10,0, 7,0, 5.1,4.1, 3.7,4.1, 3.7,1.7, 4.7,1.5, 4.7,0],
       [3.7,5.83, 6.45,5.83, 7,6.29, 7,7.78, 6.45,8.25, 3.7,8.25]]
  };
  const word='SOUVENIRS';
  for(let i=0;i<word.length;i++){
    const ch=word[i],glyph=new T.Shape(),k=i-4;
    letters[ch].forEach((pts,j)=>{
      const path=j?new T.Path():glyph;
      for(let n=0;n<pts.length;n+=2)
        path[n?'lineTo':'moveTo']((pts[n]-5)*(ch==='I'?.046:.054),(pts[n+1]-5)*.071);
      path.closePath();if(j)glyph.holes.push(path);
    });
    const geo=new T.ExtrudeGeometry(glyph,{depth:.048,bevelEnabled:false});
    const x=k*.636+(i===5?.032:i>=7?-.032:0),y=3.682-.006*k*k;
    part(trim,geo,red,x+.035,y-.043,.595).rotation.z=-.019*k;
    part(trim,geo,cream,x,y,.644).rotation.z=-.019*k;
  }
  const fixed=bake(trim);fixed.material.shininess=7;
  // canyon-town.js swaps in the authored shell and leaf skins. The hinge
  // groups below keep their transforms and choreography either way.
  fixed.name='Souvenirs fixed shell';
  for(const {door,s} of doors)door.name='Souvenirs hinge '+(s<0?'left':'right');
  function pose(time){
    const u=time-.48;
    const jostle=pulse(u,5.44,5.59,5.94)+pulse(u,6.08,6.2,6.62)+pulse(u,8,8.09,8.3);
    for(const [i,cloth] of stock.entries())cloth.rotation.z=.06*Math.sin(i*8)+jostle*.19*Math.sin(u*23+i);
    for(const {door,s} of doors){
      // Flick past the stop, rebound, then swing shut behind the second pair.
      const t=time-BURST-(s>0?.02:0),age=Math.max(0,t-.66);
      const snap=1.74*ease(t,0,.1)+.23*pulse(t,0,.1,.18)-.12*pulse(t,.1,.18,.28);
      door.rotation.y=s*(.021+jostle*(.122+.09*Math.sin(u*31+s))+
        snap*Math.cos(age*9)*Math.exp(-3.9*age));
    }
  }
  pose(0);
  return pose;
}

// Restore the park on the cut to the last patrol, before the dolly.
// Only the Canyon-facing painted panel competes with the title stamp.
export function canyonScenery(live,d){
  const pose=souvenirStand(live,d),preview=group(live);
  preview.name='Canyon preview hardware';
  return {preview,gatePrint:null,
    present(f){
      const panel=this.gatePrint,print=panel?.visible,hardware=preview.visible;
      pose(f.u);
      if(f.hideSouth)preview.visible=false;
      if(panel&&f.t>=DRAW&&f.hideNorth)panel.visible=false;
      return ()=>{
        pose(0);preview.visible=hardware;
        if(panel)panel.visible=print;
      };
    }};
}

const corners=[[3.34,3.06],[3.55,-2.8],[-3.55,-2.8],[-3.34,3.06]];
// One continuous turn. Each knot carries angular velocity through the
// palm accent instead of easing back to rest between cups.
const spin=[[DRAW,0,0],[releases[0],.82,6.4],[releases[1],2.24,8],
  [releases[2],4.03,8.6],[LAST,5.47,0]];
function yawAt(u){
  if(u<=DRAW)return 0;
  if(u>=spin.at(-1)[0])return spin.at(-1)[1];
  const i=spin.findIndex(([t])=>t>u);
  const [a,x,v]=spin[i-1],[b,y,w]=spin[i],k=(u-a)/(b-a);
  return lerp(x,y,k*k*(3-2*k))+(b-a)*k*(1-k)*((1-k)*v-k*w);
}
// The last palm leads release by 10 ms. The wrist peaks 50 ms after it.
const fanAt=u=>releases.reduce((f,r)=>f+(r===LAST
  ?pulse(u,r-.105,r-.01,r+.18):pulse(u,r-.105,r,r+.125)),0);
const bounceAt=u=>releases.reduce((f,r)=>f+(r===LAST
  ?pulse(u,r-.04,r+.05,r+.31):pulse(u,r-.02,r+.055,r+.19)),0);
// The last sweep loads the forward leg. Keep that stance through the
// title and let the arm finish its arc on the other side of the freeze.
const plantAt=u=>ease(u,18.56,LAST)*(1-ease(u,19.02,19.94));
const aimAt=u=>ease(u,DRAW,18.19)*(1-ease(u,19.12,19.96));

const idleLean=u=>.06*Math.sin(2*u),idleHeight=u=>-.215+.005*Math.cos(u*4);
const scanAt=u=>-.46*ease(u,SCAN,4.25)+1.12*ease(u,4.54,4.89)-.65*ease(u,5.13,5.4);

// Override the solved joints just before playerArt copies them to Joelbot.glb.
// Blend back into that frame's live pose, including yaw, idle and eye state.
function hero(rig,stage,{u,t,back,shot}){
  const {root,pivot,body,head,limbs,eyes}=rig;
  const turn=(o,x,y,z,order=o.rotation.order)=>{
    const q=back&&o.quaternion.clone();
    o.rotation.set(x,y,z,order);
    if(q)o.quaternion.slerp(q,back);
  };
  const set=(v,x,y,z)=>v.lerp(new V(x,y,z),1-back);
  // Keep the prior scan and door choreography in phase after the extra sand.
  const beat=u-.48;
  const impact=pulse(u,IMPACT,.70,1.44)-.19*pulse(u,.96,1.30,1.67);
  const stance=ease(beat,10.42,11.72)*(1-ease(u,19.26,20.08));
  const draw=aimAt(u),fan=fanAt(u),kick=bounceAt(u);
  const plant=plantAt(u),stretch=pulse(beat,17.44,17.52,17.65);
  const crouch=ease(u,REACH,1.77)*(1-ease(u,LIFT,2.83));
  const look=ease(u,2.11,LOOK)*(1-ease(u,LOWER,CARRIED));
  // Rock back from the last sweep, then walk back onto the real pad.
  // Each tread has its own mark. Only move it while its knee is raised.
  const step=(a,b)=>ease(t,a,a+.5)-ease(t,b,b+.68);
  const left=step(22.52,23.70),rightStep=step(23.02,24.38);
  const stride=-.24*(left+rightStep);
  const lower=.145*impact+.047*stance+.06*stretch+.046*plant+.205*crouch
    +.026*(left-rightStep)**2;
  const scan=scanAt(u);
  const cock=pulse(beat,6.8,7.1,7.77),narrow=ease(u,3.82,4.15)-.19*look-ease(beat,5.14,5.73)+
    .92*pulse(beat,7.1,7.52,8.08)+1.08*ease(beat,12.11,16)*(1-ease(u,DRAW,18.2))+.81*plant;
  const blink=pulse(u,4.25,4.31,4.39)+pulse(beat,6.95,7.02,7.1)+pulse(beat,11.9,11.97,12.05);
  const lean=idleLean(u)+.27*impact+.15*stretch-.21*kick;
  const fall=clamp((u-DROP)/(IMPACT-DROP));
  // Carry the last bit of forward travel into both planted treads.
  const at=new V(0,.68*(1-fall)*(1+.14*fall),-.18*(1-fall)**2)
    .applyQuaternion(stage.quaternion).add(stage.position);
  if(stride)at.add(new V(0,0,stride).applyAxisAngle(new V(0,1,0),stage.rotation.y+yawAt(u)));
  root.position.lerp(at,1-back);
  turn(root,0,stage.rotation.y+yawAt(u),0);
  set(root.scale,1,1,1);set(pivot.scale,1,1,1);
  set(pivot.position,-.055*plant,.65-lower,0);turn(pivot,0,0,0);
  set(body.position,.022*crouch,idleHeight(u),.084*crouch);
  turn(body,lean*.48-.18*plant+.55*crouch,.09*scan+.21*draw+.22*plant,-.08*draw-.11*plant);
  set(head.position,0,.739-.048*impact+.005*Math.sin(4*u),0);
  if(shot==='listen'){
    // The doors are on stage +Z. Cancel the chest sway under the helmet.
    head.quaternion.copy(body.quaternion).invert();
    const open=1-.70*ease(u,7.38,8.17);
    for(const eye of eyes)set(eye.scale,1,open,1);
  }else{
    turn(head,.28*crouch+.25*look+.18*impact+.08*narrow+.165*plant+.018*Math.sin(u*4),
      scan-.51*look-.18*cock+.32*Math.sin(beat*8)*pulse(beat,9.36,10.62,12.95)-.19*stance-lerp(.22,.1,ease(u,18.84,19.2))*plant,
      -.19*cock+.16*look-.24*pulse(u,3.18,3.46,3.87)-.07*scan+.092*kick);
    for(const eye of eyes)set(eye.scale,1+.45*narrow+.27*cock,Math.max(.12,1-.48*narrow-.91*blink+.32*cock),1);
  }
  for(const {side:s,arm,elbow,leg,knee,ankle} of limbs){
    // Open the last step laterally so both treads read across the cut.
    const right=s<0,spread=.056+.067*stance+(.102+s*.055)*plant;
    const foot=right?rightStep:left;
    const advance=s*(.019+.065*stance)-s*(right?.15:.119)*plant-.48*foot-stride;
    // Solve the two-link knees to level ankle targets, retaining
    // the authored .1734 m from the ankle pivot to the tread.
    const down=.2696-lower-.104*Math.sin(PI*foot);
    const reach=Math.hypot(down,spread),len=Math.max(.153,Math.hypot(reach,advance)*.503);
    const bend=Math.acos(Math.min(1,Math.hypot(reach,advance)/(2*len)));
    const thigh=-Math.atan2(advance,reach)-bend,bank=s*Math.atan2(spread,down);
    set(leg.position,s*.118,-.207,0);set(knee.position,0,-len,0);set(ankle.position,0,-len,0);
    turn(leg,thigh,0,bank,'ZXY');
    turn(knee,2*bend,0,0);
    turn(ankle,-thigh-2*bend-.29*(1-ease(u,DROP,IMPACT)),0,-bank,'XYZ');
    const lift=right?1.28*draw+1.41*look+.52*crouch+.32*pulse(u,DRAW,18.08,18.19)+.31*kick-.98*plant:.83*draw+.59*fan-.45*plant+.36*crouch;
    turn(arm,.07-lift-.67*impact+.32*stretch+s*.36*(left-rightStep),
      right?-.15*draw+.24*plant:.32*fan-.33*plant,s*(.36+.6*impact+.25*stance+.29*crouch+(right?-.32*plant:.37*plant-.78*fan)),'ZXY');
    if(right&&look)arm.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new V(0,1,0),-1.03*look));
    turn(elbow,-.22-(right?.22*draw+.85*look:.62*draw+.56*fan)-(right?.81:.24)*plant,0,0);
    set(arm.scale,.8,1.2+.16*draw+(right?.10*look:0),.82);
  }
}

// Separate the last patrol's own snap-on pieces. Save local transforms
// before the toss so backwards seeks always rebuild the intact costume.
function breakaway(root,torso,dress){
  const saved=[],bits=group(root);
  bits.name='Loose hardware';bits.visible=false;
  const nuts=Array.from({length:10},(_,j)=>{
    const g=group(bits);
    part(g,new T.TorusGeometry(.055,.023,6,6),[0xffc333,0x23dadd,0xe4eaff][j%3],0,0,0);
    if(j%2)box(g,0x473767,0,0,-.055,.048,.048,.17);
    bake(g);return g;
  });
  let hull;
  return {
    get hull(){return hull},
    reset(){
      for(const [o,p,q,s] of saved){
        o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s);
      }
      saved.length=0;bits.visible=false;hull=null;
    },
    scatter(age){
      const a=Math.max(0,age-.042);
      if(!a)return;
      hull=torso.getObjectByName('Hull');
      // Rotate about the centre of each piece, including the raised hull.
      function toss(o,height,vx,vy,vz,spin,gravity=5.6){
        if(!o)return;
        saved.push([o,o.position.clone(),o.quaternion.clone(),o.scale.clone()]);
        const pivot=new V(0,height,0);
        o.position.add(pivot).add(new V(vx*a,vy*a-gravity*a*a,vz*a));
        o.rotateZ(spin*a);o.rotateX(spin*.56*a);
        o.scale.multiplyScalar(1-ease(a,.8*vy/gravity,vy/gravity));
        o.position.sub(pivot.multiplyScalar(o.scale.y).applyQuaternion(o.quaternion));
      }
      toss(hull,.55,.78,4,-1.4,-4.8);
      toss(dress.hat,0,-1.2,4.55,-1.1,5.3,3.9);
      toss(dress.bandana,.38,1.93,2.87,-1.52,-7.3);
      toss(dress.toy,0,-3.5,3.6,-.5,8);
      toss(root.children[1],0,-2.4,2.65,.62,-8);
      toss(root.children[2],0,3.25,3.78,.55,7);
      bits.visible=a<.83;
      nuts.forEach((o,j)=>{
        const side=j%2?1:-1,v=2.9+2.2*Math.sin(j*3.4)**2;
        o.position.set(side*(.19+a*(1.35+j*.33)),.54+a*(v-6*a),.2+a*Math.cos(j*4));
        o.rotation.set(8*a,j+7*a,side*11*a);
        o.scale.setScalar(ease(a,0,.06)*(1-ease(a,v/9,v/6)));
      });
    }
  };
}

function posse(stage,kit,i){
  const base=group(stage),animate=patrol(base,'basic',false,undefined,true,'purple');
  const root=base.children[0],torso=root.children[0],dress=kit.attachEnemy(root,styles[i]);
  const [x,z]=corners[i],s=Math.sign(x),lead=z<0;
  // Both ranks travel the same narrow lane between the open leaves.
  // Only fan outward once their brims are clear of the hinge radius.
  const steps=lead?[[.86,14.42],[.86,12.43],[.95,10.13],[3.46,8.02],
    [4.58,4.83],[4.63,.31],[s*x,z]]:
    [[.86,14.42],[.86,12.43],[.95,10.13],[1.63,8.01],[2.64,5.04],[s*x,z]];
  const path=new T.CatmullRomCurve3(steps.map(([a,b])=>new V(s*a,0,b)));
  const start=BURST+(lead?0:.22)+(s>0?.04:0);
  const face=new V(0,.61,.454),out=new V(x,0,z).normalize();
  const dart=group(stage),bell=rod(dart,0xff2442,0,0,0,.153,.082,.04);
  part(dart,new T.TorusGeometry(.139,.022,8,24),0xff3d54,0,0,.047);
  bell.rotation.x=PI/2;
  rod(dart,0x00dfe9,0,0,-.155,.039,.245).rotation.x=PI/2;
  ball(dart,0xffd532,0,0,-.285,.059);bake(dart);
  const pop=group(stage);
  for(let j=0;j<12;j++){
    const a=PI*j/6;
    box(pop,[0xffd12b,0xfff3bc,0x24edf5][j%3],.47*Math.sin(a),.47*Math.cos(a),0,.055,.22,.05).rotation.z=-a;
  }
  bake(pop);
  const shadow=part(stage,new T.CircleGeometry(.61,26),new T.MeshBasicMaterial({color:0x742e21,transparent:true,opacity:.29,depthWrite:false}));
  shadow.rotation.x=-PI/2;
  const split=i===3?breakaway(root,torso,dress):null;
  let eyes,temporary;
  function move(u,picture){
    split?.reset();
    const exit=i===3?20.16:LAST;
    const age=Math.min(u,exit)-hits[i],run=u-start,t=clamp(run/(lead?1.92:1.46));
    // Fast out of the dark recess, coast around the bend, brake into a lean.
    const pathTime=t+t*t*(1-t)*.74+.26*t*(1-t);
    const p=path.getPointAt(pathTime),v=path.getTangentAt(pathTime);
    // Queue the second rank inside the recess before the doors part.
    if(!lead)p.z+=1.64*(1-ease(run,-.2,0));
    const jump=pulse(run,.08,.28,.51),brake=pulse(t,.68,.88,1);
    const from=Math.atan2(v.x,v.z),yaw=from+wrap(Math.atan2(-x,-z)-from)*ease(t,.58,1);
    const fling=i===3?0:Math.max(0,age-.04*ease(age,0,.09))/1.08;
    const surprise=pulse(age,-.02,.055,.17);
    p.addScaledVector(out,fling*10.4);
    p.y=.06*(1-ease(run,.17,.32))+(lead?.58:.39)*jump+fling*(9.8-6*fling);
    // The far pair cartwheel sideways clear of the stand.
    if(!lead&&i!==3){
      const spring=Math.max(0,age-.14);
      p.x+=s*spring*spring*8;
      p.z-=fling*4.6;
      p.y+=spring*spring*4;
    }
    base.visible=u>=BURST&&(i===3?u<exit:picture<TITLE);
    shadow.visible=base.visible&&run>.16&&age<.6;
    shadow.material.opacity=.29*ease(run,.16,.24)*(1-ease(age,.05,.6));
    shadow.position.set(p.x,.009,p.z);
    animate({x:p.x,y:p.y,z:p.z,heading:yaw,travel:14*pathTime,stun:0,generation:1},u);
    root.rotation.set(-fling*5.8,yaw,s*(fling*4+.19*surprise),'YXZ');
    torso.rotation.set(.046+.24*jump-.19*brake+.023*Math.sin(4*u+i),
      .1*Math.sin(i+u*3)*(1-ease(u,12.08,13.08)),s*(jump*.34-.24*brake+.063*Math.sin(37*t)));
    torso.scale.y=1+.016*Math.sin(u*4+i)+.09*jump-.17*pulse(run,.43,.51,.64)
      -.11*brake-.21*pulse(age,0,.045,.14);
    dress.hat.position.y=.823+.095*pulse(run,.2,.38,.54)+.23*pulse(age,0,.095,.34);
    dress.hat.rotation.z=s*(.08+.22*jump+.22*fling-.19*brake);
    dress.toy.rotation.x=-.47*jump-.16*ease(u,11.68,13.38)+.037*Math.cos(u*3);
    if(!eyes||temporary)torso.traverse(m=>{
      const mat=m.material;
      if(!mat?.userData.face)return;
      eyes=mat.userData.face;
      temporary=!root.getObjectByName('Hull');
      if(temporary)return;
      // Shape a tilted lid in the existing enemy LED lattice. This
      // material is private to a cinematic patrol, never the pooled mesh.
      const compile=mat.onBeforeCompile;
      mat.onBeforeCompile=shader=>{
        compile.call(mat,shader);
        shader.fragmentShader=shader.fragmentShader.replace('float faceLit=',
          'faceMask*=step(faceCell.y-faceEye.y,rows-.53*(faceEye.z+faceEye.x-abs(faceCell.x))); float faceLit=');
      };
      mat.customProgramCacheKey=()=>'canyon-lids-1';mat.needsUpdate=true;
    });
    if(eyes){
      eyes.faceOpen.value=1-.4*ease(u,12.78,17.45)+.35*pulse(age,-.22,-.06,.22);
      eyes.faceEye.value.z=4+1.9*ease(u,13.08,16.78);
      eyes.faceColor.value.setHex(0xff461c).multiplyScalar(1.5);
    }
    dart.visible=u>=releases[i]&&base.visible&&(!split||age<.76);
    dart.scale.set(1,1,1-.65*pulse(age,-.01,.044,.23));
    pop.visible=age>=0&&age<.38&&base.visible;
    pop.position.copy(out).multiplyScalar(Math.hypot(x,z)-.64);pop.position.y=.66;
    pop.rotation.y=split?yaw:.24*s;
    pop.scale.setScalar(1.64*pulse(age,0,.034,.29));
    if(split&&base.visible&&age>=0)split.scatter(age);
  }
  function launch(u,toy){
    if(!dart.visible)return;
    if(!toy){dart.visible=false;return}
    const phase=clamp((u-releases[i])/(hits[i]-releases[i]));
    // Show the stem on the very first released frame.
    const stretch=.125+.875*phase;
    const k=i===3?stretch*(.63+.37*stretch):lerp(.078,1,phase*(.22+.78*phase));
    const cup=stage.worldToLocal(toy.localToWorld(new V(0,.151,.37)));
    // Undo the spin since release so the cup doesn't sweep sideways with
    // the wrist. Ease into the patrol's own transform before the tumble.
    cup.applyAxisAngle(new V(0,1,0),yawAt(releases[i])-yawAt(u));
    const target=split?.hull??torso;
    const socket=stage.worldToLocal(target.localToWorld(new V(0,.59,.515)));
    dart.position.copy(cup).lerp(socket,k);
    dart.position.y+=.13*Math.sin(PI*k);
    const stuck=root.quaternion.clone().multiply(torso.quaternion);
    if(target!==torso){
      stuck.multiply(target.quaternion);
      dart.scale.multiplyScalar(target.scale.x);
    }
    stuck.multiply(new T.Quaternion().setFromAxisAngle(new V(0,1,0),PI));
    dart.quaternion.setFromUnitVectors(new V(0,0,1),socket.sub(cup).normalize()).slerp(stuck,ease(k,.5,1));
  }
  return {move,launch,base,cup:dart,pop,focus:()=>torso.localToWorld(face.clone()),root};
}

function sand(stage){
  const flecks=group(stage),dust=group(stage);
  for(let j=0;j<177;j++){
    const a=j*2.399,r=.36+1.94*((j*71)%177)/177,k=.004+.009*Math.sin(j)**2;
    box(flecks,[0xa05430,0xe19055,0xffda85][j%3],r*Math.sin(a),.002,r*Math.cos(a),2*k,k,k).rotation.y=j;
  }
  bake(flecks);
  // One lit-sand wash with a ragged, feathered perimeter. Lift it in
  // overlapping wisps from each tread, leaving the compression readable.
  const n=96,pixels=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=(i+.5)*2/n-1,y=(j+.5)*2/n-1;
    const fold=Math.sin(7*x+4*y)*Math.sin(9*y-3*x)+.45*Math.sin(16*x-8*y)*Math.cos(18*y);
    const radius=Math.hypot(x,y+.08*Math.sin(6*x))+.09*fold;
    const alpha=(1-ease(radius,.04,.97))**1.45*ease(y,-1,-.53);
    pixels.set([255,255,255,Math.round(255*alpha)],4*(j*n+i));
  }
  const map=new T.DataTexture(pixels,n,n);
  map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
  const shade=part(stage,new T.PlaneGeometry(.95,.59),new T.MeshBasicMaterial({
    map,color:0x612a26,transparent:true,depthWrite:false}),-.405,.003,.32);
  shade.rotation.set(-PI/2,0,2.4);
  const veil=new T.InstancedMesh(new T.PlaneGeometry(),mat,32),wisp=new T.Object3D();
  veil.name='Tread dust';veil.frustumCulled=false;dust.add(veil);
  for(let i=0;i<veil.count;i++)veil.setColorAt(i,new T.Color([0xffdfa4,0xe7a563,0xffcc84][i%3]));
  function landing(u){
    shade.visible=u<2.38;
    shade.material.opacity=.53*(1-ease(u,LIFT,2.38));
    const t=clamp((u-IMPACT)/1.27);
    flecks.visible=u<3.68;dust.visible=t>0&&t<1;
    if(!dust.visible)return;
    mat.opacity=.53*ease(t,0,.035)*(1-ease(t,.07,.94));
    for(let i=0;i<veil.count;i++){
      const a=2.4*i,side=i%2?-1:1,fluff=Math.sin(i*1.31)**2;
      const r=Math.sqrt(t)*(.57+.69*fluff),w=(.062+.54*t**.39)*(.85+.51*fluff);
      const h=w*(.46+.37*Math.sin(a)**2);
      wisp.position.set(side*(.16+r*(.47+.71*Math.sin(a))),.017+h*.18+
        Math.sin(PI*t)*(.05+.16*fluff)*fluff,(.069+.52*r)*Math.cos(a));
      wisp.scale.set(1.74*w,h,1);
      wisp.rotation.set(0,.065,side*(.14*Math.sin(i*3)+.17*t));
      wisp.updateMatrix();veil.setMatrixAt(i,wisp.matrix);
    }
    veil.instanceMatrix.needsUpdate=true;
  }
  landing.dispose=()=>{veil.dispose();map.dispose()};
  return landing;
}

// Stage coordinates are in metres. Use the rig itself as a focus puller
// for the macro shots. This keeps the LED rows centred even under brim tilt.
function frameCamera(camera,stage,rig,bots,{u,t,back}){
  const world=(x,y,z)=>stage.localToWorld(new V(x,y,z));
  let eye,aim,lens,roll=0;
  const shot=(x,y,z,X,Y,Z,fov)=>{eye=world(x,y,z);aim=world(X,Y,Z);lens=fov};
  const tight=(target,yaw,width,height,side)=>{
    aim=target;eye=aim.clone().add(new V(side,height,1.1).applyAxisAngle(new V(0,1,0),yaw+stage.rotation.y));
    lens=2*Math.atan(width/(2*eye.distanceTo(aim)*16/9))*180/PI;
  };
  const beat=u-.48;
  if(u<SHOP){
    // Stay on the +X side of the shop axis through the lift and listen.
    // Follow the rim up, holding the ground lens until the hand lowers.
    const boom=ease(u,LIFT,LOOK),arc=boom*(1-boom),push=ease(u,LOWER,4.18);
    const shake=u<IMPACT?0:.036*Math.sin(68*(u-IMPACT))*Math.exp(-10*(u-IMPACT));
    const rise=.175*ease(u,LIFT,2.48)+.652*ease(u,2.34,2.926)+.058*pulse(u,2.15,2.39,2.57)+.022*pulse(u,2.5,2.666,2.815);
    const x=lerp(-.32,-.295,boom)*(1-push);
    shot(x+1.094-.699*boom-.45*arc-.065*push,.34+.29*boom+.28*arc+.45*push+shake,
      1.90+.09*boom+.18*arc-.39*push,x,.145+rise+.034*boom+.086*push,.34-.115*boom,25);
  }else if(u<7.28){
    shot(0,1.26,1.18+ease(beat,5,6.8)*.81,0,2.03,13,32.4);
  }else if(u<8.32){
    shot(.24,1.056,1.33,0,1.092,.23,25-3*ease(beat,6.8,7.62));
  }else if(u<10.44){
    const burst=ease(u,BURST,10.44);
    shot(0,1.02-.51*burst,2.1-1.03*burst,0,1.85-.72*burst,13-4*burst,29.2+13*burst);
  }else if(u<11.68){
    const k=ease(beat,9.96,11.24);
    shot(-5.69+4.46*k,7.48+1.52*k,-5.71,0,.28,3.22-3.22*k,55);
  }else if(u<13.68){
    const k=ease(beat,11.2,13.2);
    shot(3.29+.18*k,1.49-.34*k,6.1-.21*k,0,.71,0,42-3*k);
  }else if(u<DRAW){
    const i=closeups.findLastIndex(([a])=>u>=a);
    const [start,id,width]=closeups[i],end=closeups[i+1]?.[0]??DRAW;
    const k=(u-start)/(end-start),enemy=id!==-1;
    const helmet=rig.root.getObjectByName('Joelbot asset')?.getObjectByName('Helmet');
    const target=enemy?bots[id].focus():helmet?helmet.localToWorld(new V(0,.009,.386)):world(0,1.04,.38);
    tight(target,enemy?bots[id].root.rotation.y:0,width*(1-.115*k),enemy?-.046:.012,
      (enemy?.17:-.16)*width);
  }else if(u<WIDE){
    const k=(u-DRAW)/(WIDE-DRAW);
    const a=-.3+2.06*k*k,r=2.94-.24*k;
    const lead=.33*ease(k,0,.4);
    shot(r*Math.sin(a),.21,r*Math.cos(a),lead*Math.cos(a),.76-.05*k,-lead*Math.sin(a),38+3*k);
    roll=.046*Math.sin(PI*k);
  }else if(t<TITLE){
    const k=ease(u,WIDE,LAST);
    shot(.45-.95*k,3.55-.45*k,-9.48,0,1.06,-.86,49);
  }else if(t<THAW){
    // Cut on the turn, staying on the wide camera's side of the
    // outgoing cup. Keep the palm and the flight clear of the sign.
    const k=ease(u,18.66,18.87),r=3.02-.21*k,a=-2.025+.19*ease(u,18.68,LAST);
    const lead=.96-.06*k,X=lead*Math.cos(a),Z=-lead*Math.sin(a);
    shot(Math.sin(a)*r+X,.67,Math.cos(a)*r+Z,X,.56,Z,36);
    roll=-.085;
  }else{
    // On the final patrol's sightline, crane above the player before
    // crossing the pad. Stay on this axis until the live view takes over.
    const [x,z]=corners[3],distance=Math.hypot(x,z);
    const pull=ease(t,23.65,27.7),rise=ease(t,DOLLY,23.51);
    const along=distance-2.98-4.68*ease(t,DOLLY,24.45)-5.57*pull;
    const h=.52+1.73*rise+.91*pull;
    const pitch=lerp(-.060,.365,ease(t,22.61,23.66))-.105*pull;
    shot(x*along/distance,h,z*along/distance,x*(along+1)/distance,h-Math.tan(pitch),
      z*(along+1)/distance,33+7*ease(t,DOLLY,23.22)+16*pull);
  }
  const fov=2*Math.atan(Math.tan(lens*PI/360)*Math.max(1,1.77778/camera.aspect))*180/PI;
  const live=camera.clone(),view=live.view;
  if(view?.enabled)camera.clearViewOffset();
  camera.position.copy(eye);camera.lookAt(aim);camera.rotateZ(roll);
  if(back){
    camera.position.lerp(live.position,back);
    camera.quaternion.slerp(live.quaternion,back);
    if(view?.enabled)camera.setViewOffset(view.fullWidth,view.fullHeight,view.offsetX*back,view.offsetY*back,view.width,view.height);
  }
  camera.fov=lerp(fov,live.fov,back);camera.updateProjectionMatrix();
  return ()=>{camera.position.copy(live.position);camera.quaternion.copy(live.quaternion);
    camera.fov=live.fov;camera.view=view;camera.updateProjectionMatrix();camera.updateMatrixWorld()};
}

// Transparent dry-brush glazes in screen composition space. Coordinates
// follow the rising baseline of the existing sign, in a 960 x 540 sketch.
// Each loaded brush has its own curved path and split, tapering fibres.
function canyonBrushes(splash){
  const w=960,h=540,data=new Uint8Array(w*h*4);
  let seed=2719;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function stroke(rgb,opacity,x0,y0,x1,y1,bow,width){
    const red=rgb>>16,green=rgb>>8&255,blue=rgb&255;
    let comb=0,load=0;
    for(let i=-width;i<=width;i++){
      const a=i/width;
      comb=.76*comb+.24*(rand()-.5);load=.84*load+.16*(rand()-.5);
      const start=.09*a*a+comb+.044*(rand()-.5);
      const end=1-.15*a*a+load+.07*(rand()-.5);
      const ink=opacity*(1-.81*a*a)*(.83+.33*rand()+load);
      for(let x=Math.max(0,Math.ceil(lerp(x0,x1,start)));x<Math.min(w,lerp(x0,x1,end));x++){
        const t=(x-x0)/(x1-x0),curve=4*t*(1-t);
        const y=Math.round(lerp(y0,y1,t)+bow*curve+i*(.73+.27*curve)+1.3*Math.sin(t*22+a));
        if(y<0||y>=h)continue;
        const edge=clamp(Math.min(t-start,end-t)*7),tooth=rand();
        if(tooth>.97*edge+.025)continue;
        const k=clamp(ink*(.8+.2*tooth)*(.5+.5*edge));
        const j=4*((h-1-y)*w+x);
        // Store premultiplied colour so broken tips filter cleanly.
        data[j]=lerp(data[j],red,k);data[j+1]=lerp(data[j+1],green,k);
        data[j+2]=lerp(data[j+2],blue,k);data[j+3]=lerp(data[j+3],255,k);
      }
    }
  }
  if(splash){
    // Sea glazes over both cliffs, chalk light under the sign, warm paving.
    // The middle top stays open: the real sign is the only title.
    stroke(0x0b5f86,.58,-90,60,300,-30,-30,70);
    stroke(0x2fc4cf,.60,-80,170,250,60,-34,40);
    stroke(0xc8fbf0,.62,-60,214,226,118,-20,12);
    stroke(0x0b6f96,.56,690,-20,1050,90,-26,74);
    stroke(0x31cbd2,.62,720,70,1050,190,-30,38);
    stroke(0xd6fff4,.64,742,128,1040,222,-16,11);
    stroke(0xffe2ae,.58,150,336,820,298,-14,54);
    stroke(0xfff3d2,.64,236,304,742,278,-8,18);
    stroke(0xf58a3c,.56,-80,404,330,334,12,34);
    stroke(0xffc463,.62,610,342,1050,402,10,30);
    stroke(0xe8583a,.48,700,396,1060,450,8,16);
    stroke(0x1fa9b8,.38,-70,502,420,472,6,22);
    stroke(0xffdf9c,.54,420,510,1060,476,8,26);
    stroke(0xfff6dc,.58,90,531,640,515,4,8);
  }else{
  // Cool upper corners, chalky sun behind the visor and free hand.
  stroke(0x397787,.56,-92,68,509,-55,-31,64);
  stroke(0xffdca4,.72,-103,244,679,99,-46,105);
  stroke(0xfff1cd,.82,56,294,661,57,-4,83);
  stroke(0xffebbb,.73,127,388,580,149,8,84);
  stroke(0xffedbf,.65,-58,222,269,117,-18,33);
  stroke(0xfff1ca,.66,304,128,626,17,-15,13);
  stroke(0xffcb80,.63,-41,428,464,306,7,41);
  stroke(0xffeca9,.74,68,410,529,262,-22,16);
  // Carry the vermilion and ochre off both ends of the logo. Let the
  // canyon show through the gaps, especially near the boots and horizon.
  stroke(0x983e36,.60,518,344,1078,99,-12,97);
  stroke(0xf15a23,.81,426,322,1012,64,-39,56);
  stroke(0xff9d3b,.81,382,363,868,181,-18,20);
  stroke(0xd7321b,.86,483,294,1027,122,-14,45);
  stroke(0xff7921,.78,519,392,1032,198,-1,46);
  stroke(0xffc355,.81,466,427,1051,226,0,15);
  stroke(0xffeeac,.81,570,430,908,324,-13,5);
  stroke(0xf14c20,.64,723,144,991,33,-9,9);
  stroke(0xffeca8,.72,-59,468,266,426,10,14);
  stroke(0xd6743f,.66,-90,543,328,484,5,22);
  stroke(0xffdf8e,.64,523,516,1085,390,14,38);
  }
  const tex=new T.DataTexture(data,w,h);
  tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
  return tex;
}

// Render only the visible articulated meshes and the flying cup to a
// matte once per hold. Borrow their geometry without touching scene layers,
// parentage, shadow flags or any costume materials.
// Splash uses the same painting without a stamp. Wide strokes lay the held
// frame over the live one, then lift off it the same way.
export const splashPaint=(renderer,subjects)=>titlePass(renderer,null,subjects,true);
function titlePass(renderer,art,subjects,splash=false){
  const scene=new T.Scene(),cam=new T.Camera(),size=new T.Vector2(),zero=new T.Vector2();
  const matte=new T.Scene(),white=new T.MeshBasicMaterial({side:T.DoubleSide});
  matte.background=new T.Color(0);
  const mask=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
  function silhouette(camera){
    mask.setSize(size.x,size.y);
    const previous=renderer.getRenderTarget();
    try{
      for(const root of subjects)root.traverseVisible(m=>{
        if(!m.isMesh||!camera.layers.test(m.layers)||m.material.visible===false)return;
        const proxy=new T.Mesh(m.geometry,white);
        proxy.matrixAutoUpdate=false;proxy.matrix.copy(m.matrixWorld);
        matte.add(proxy);
      });
      renderer.setRenderTarget(mask);
      renderer.render(matte,camera);
    }finally{
      renderer.setRenderTarget(previous);matte.clear();
    }
  }
  const logo=new T.Texture(art),brush=canyonBrushes(splash);
  const uniforms={frame:{value:null},stamp:{value:logo},res:{value:size},
    matte:{value:mask.texture},glaze:{value:brush},
    paint:{value:0},reveal:{value:0},zoom:{value:1}};
  const mat=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
    transparent:splash,defines:splash?{SPLASH:1}:{},
    vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
    uniform sampler2D frame,stamp,matte,glaze;
    uniform vec2 res;
    uniform float paint,reveal,zoom;
    varying vec2 v;
    float grain(vec2 p){
      vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));
      h+=dot(h,h.yzx+33.33);
      return fract((h.x+h.y)*h.z);
    }
    float wash(vec2 p){
      vec2 i=floor(p),k=fract(p);k=k*k*(3.-2.*k);
      return mix(mix(grain(i),grain(i+vec2(1,0)),k.x),
        mix(grain(i+vec2(0,1)),grain(i+1.),k.x),k.y)-.5;
    }
    float value(vec3 c){return dot(c,vec3(.24,.62,.14));}
    // Six loaded strokes, each leaving at its own moment with a split tip.
    float sweep(vec2 q,float k){
      float row=q.y*6.+.5*wash(vec2(q.x*3.,q.y*5.));
      float tip=.13*wash(vec2(q.x*4.,q.y*95.))+.07*wash(vec2(q.x*11.,q.y*240.));
      float bow=.10*pow(fract(row)-.5,2.);
      return smoothstep(0.,.045,1.76*k-.12-.42*grain(vec2(floor(row)+3.,7.))-q.x-bow+tip);
    }
    void main(){
      float ratio=res.x/res.y;
      #ifdef SPLASH
      vec2 lay=vec2((v.x+.22*v.y)/1.22,v.y-.16*v.x);
      float cover=sweep(lay,paint)*(1.-sweep(lay+vec2(0.,.37),reveal));
      if(cover<.004)discard;
      #endif
      vec2 uv=(v-.5)/zoom+.5,px=vec2(1./ratio,1.)/1080.;
      vec2 p=uv/px;
      vec3 src=texture2D(frame,uv).rgb;
      float paper=grain(floor(p))-.5;
      float body=texture2D(matte,uv).r;
      float fleck=wash(p/vec2(7.,5.));
      float mass=wash(p/vec2(66.,39.));
      // Lose distant edges in desert haze. Reject foreground samples so
      // no ghost of a dark boot or bright red cup bleeds into the sky.
      vec3 c;
      if(body<.5){
        vec2 o=uv+px*vec2(19.*mass,12.*wash(p/29.)+3.*fleck);
        float ground=1.-smoothstep(.13,.32,uv.y);
        vec3 sum=src;
        float count=1.;
        for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
          vec2 d=vec2(float(i),float(j));
          vec2 s=o+px*(1.-.68*ground)*(mat2(12.,3.,-1.,6.)*d);
          float weight=1.-texture2D(matte,s).r;
          sum+=weight*texture2D(frame,s).rgb;count+=weight;
        }
        vec3 base=sum/count;
        float sun=1.-smoothstep(.05,.61,length((uv-vec2(.32,.55))*vec2(1.36,1.)));
        vec3 stone=mix(base,vec3(1.,.723,.50),.37+.27*sun);
        vec3 sky=mix(vec3(.21,.49,.61),vec3(.97,.83,.63),.34+.48*sun);
        float air=smoothstep(.06,.48,base.b-base.r);
        #ifdef SPLASH
        // Open sky only. Navy enamel is just as blue but darker.
        air*=smoothstep(.36,.46,value(base));
        stone=mix(base,vec3(1.,.80,.58),.15+.17*sun);
        sky=mix(vec3(.06,.55,.80),vec3(.66,.93,.92),.18+.5*sun);
        #endif
        c=mix(stone,sky,air);
        c=mix(c,mix(base*vec3(1.09,1.,.92),vec3(1.,.78,.45),.22),ground);
        vec4 strokes=texture2D(glaze,uv);
        c=c*(1.-strokes.a)+strokes.rgb;
        c+=.057*mass+.023*fleck+.034*paper;
        // Tight occlusion directly underneath the two actual treads.
        float foot=.48*texture2D(matte,uv+px*vec2(0.,3.)).r
          +.34*texture2D(matte,uv+px*vec2(-2.,8.)).r
          +.18*texture2D(matte,uv+px*vec2(-5.,14.)).r;
        c=mix(c,vec3(.22,.094,.13),.79*foot*(1.-smoothstep(.17,.22,uv.y)));
      }else{
        // Small facets follow enamel and cloth. Keep glass, LEDs and
        // reflected glints clean. Split light and shade at the contours.
        vec2 edge=px*(3.5+2.*fleck);
        float light=1.-texture2D(matte,uv+edge*vec2(-.85,1.)).r;
        float shade=1.-texture2D(matte,uv+edge*vec2(.65,-.84)).r;
        vec2 o=uv+px*vec2(2.*fleck,2.*wash(p/9.));
        vec3 pigment=src;float n=1.;
        for(int i=0;i<6;i++){
          float a=float(i)*1.0472+mass;
          vec2 q=o+px*vec2(cos(a),sin(a))*5.;
          vec3 d=texture2D(frame,q).rgb;
          float w=texture2D(matte,q).r*(1.-smoothstep(.09,.32,length(d-src)));
          pigment+=d*w;n+=w;
        }
        pigment/=n;
        float l=value(pigment);
        float enamel=smoothstep(.08,.21,l)*(1.-smoothstep(.69,.93,l));
        float block=floor(l*8.+.5+mass*.45)/8.-l;
        c=mix(vec3(l),pigment,1.14)*vec3(1.07,1.01,.95);
        c+=vec3(.031,.018,.093)*(1.-smoothstep(.08,.54,l));
        c+=enamel*(vec3(1.,.83,.5)*(block*.64+.055*mass+.026*fleck)+.016*paper);
        c+=vec3(.10,.065,.02)*smoothstep(.51,.9,l);
        c=mix(c,vec3(.12,.055,.105),.69*shade);
        c=mix(c,vec3(1.,.904,.60),.87*light);
      }
      #ifdef SPLASH
      // A thin wet edge travels with the brush and dries as it covers.
      gl_FragColor=vec4(mix(c,vec3(.88,1.,.97),2.*cover*(1.-cover)),cover);
      #else
      vec2 centre=ratio>1.2?vec2(.743,.51):vec2(.51,.765);
      float w=min(.576,.82/ratio)*(.88+.12*reveal+.045*sin(3.14159*reveal));
      vec2 st=(v-centre)/vec2(w,w*ratio/1.5)+.5;
      vec4 title=texture2D(stamp,st);
      float inside=step(0.,min(st.x,st.y))*step(max(st.x,st.y),1.);
      // Leave original lettering and keyline at full opacity. Let the
      // red/orange pigment interleave with the longer painted sweeps.
      float red=smoothstep(.26,.54,title.r-title.b);
      float cover=mix(1.,.32+.12*mass,red);
      gl_FragColor=vec4(mix(mix(src,c,paint),title.rgb,title.a*inside*reveal*cover),1.);
      #endif
    }`});
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat);quad.frustumCulled=false;scene.add(quad);
  let saved=false;
  if(splash)renderer.compile(scene,cam);
  function render(f,camera){
    if(splash?!(f.paint>0&&f.clear<1):f.t<FREEZE||f.t>=THAW||f.raw){saved=false;return}
    renderer.getDrawingBufferSize(size);
    const old=uniforms.frame.value;
    if(old?.image.width!==size.x||old.image.height!==size.y){
      old?.dispose();saved=false;
      uniforms.frame.value=new T.FramebufferTexture(size.x,size.y);
      uniforms.frame.value.magFilter=uniforms.frame.value.minFilter=T.LinearFilter;
    }
    if(!saved){
      renderer.copyFramebufferToTexture(zero,uniforms.frame.value);
      silhouette(camera);saved=true;
    }
    if(art?.naturalWidth&&!logo.version)logo.needsUpdate=true;
    uniforms.paint.value=f.paint;
    if(splash){
      // Blend over the live frame, so nothing pops at either end.
      uniforms.reveal.value=f.clear;
      const clear=renderer.autoClear;renderer.autoClear=false;
      try{renderer.render(scene,cam)}finally{renderer.autoClear=clear}
      return;
    }
    uniforms.reveal.value=logo.version?f.logo:0;
    uniforms.zoom.value=1+.036*ease(f.t,PAINT,21.88)*(1-ease(f.t,21.88,THAW));
    renderer.render(scene,cam);
  }
  render.dispose=()=>{
    quad.geometry.dispose();mat.dispose();logo.dispose();brush.dispose();
    mask.dispose();white.dispose();uniforms.frame.value?.dispose();
  };
  return render;
}

// Pose only the carrying arm in a steady chest frame. Match the live
// chassis at either end of the shot and move between those two frames
// during the authored lowering, never with the head tilt or scan.
const chestAt=u=>new T.Quaternion().setFromEuler(new T.Euler(.48*idleLean(u),.09*scanAt(u),0));
const raisedChest=chestAt(LOOK),loweredChest=chestAt(SHOP);
function steadyArm(arm,u){
  const body=arm.parent,k=ease(u,LOWER,CARRIED);
  const position=arm.position.clone(),rotation=arm.quaternion.clone();
  const inverse=body.quaternion.clone().invert();
  const chest=raisedChest.clone().slerp(loweredChest,k);
  arm.position.applyQuaternion(chest);
  arm.position.y+=lerp(idleHeight(LOOK),idleHeight(SHOP),k)-body.position.y;
  arm.position.applyQuaternion(inverse);
  arm.quaternion.premultiply(inverse.multiply(chest));
  // bindPlayer resets arm rotation each frame, but not the shoulder position.
  return ()=>{arm.position.copy(position);arm.quaternion.copy(rotation)};
}

// Picture seconds. Swing clear of the tread as the dolly crosses the pad.
// The turn fits in the last forward step, before the live blend at 25.5.
const OPEN=22.84, FLICK=24.27, CATCH=24.67, HIP=24.84, STOW=24.97, REST=25.5;
const sideGrip=new T.Quaternion().setFromEuler(new T.Euler(.20,-.12,1.93,'ZYX'));
const turnGrip=new T.Quaternion().setFromEuler(new T.Euler(.20,-.055,1.93,'ZYX'));
const spindle=new V(0,1,0);
// Overlap the turn with its follow-through. One revolution at CATCH,
// still rolling at full follow-through speed as the hand draws in.
const follow=t=>2.48*ease(t,24.37,STOW)-.36*pulse(t,23.92,24.14,24.40);
const sweep=2*PI-follow(CATCH)+follow(FLICK);
function flourish(toy,wrist,t){
  const elbow=wrist.parent,arm=elbow.parent;
  const shoulder=arm.quaternion.clone(),bend=elbow.quaternion.clone();
  const hold=1-ease(t,STOW,REST),reach=ease(t,OPEN,FLICK)*hold;
  const spread=ease(t,OPEN,23.65)*hold,tuck=ease(t,24.48,STOW)**1.25;
  const lift=pulse(t,24.00,24.43,24.76);
  // Elbow forward, forearm swept back to the side seam.
  arm.rotation.x=lerp(arm.rotation.x,-.84+.09*lift-.63*tuck,reach);
  arm.rotation.z=lerp(arm.rotation.z,-1.46-.39*lift+1.12*tuck,spread);
  elbow.rotation.x=lerp(elbow.rotation.x,1.51+.12*ease(t,24.32,24.62)+.35*tuck,reach);
  // Seat the handle a little farther into the fingers to clear the cuff.
  // Cancel the returning wrist yaw so the roll never backs up on release.
  if(toy.visible){
    const seat=ease(t,OPEN,23.24);
    toy.position.y-=.026*seat;
    const ready=ease(t,23.24,23.98);
    toy.quaternion.slerp(sideGrip,seat).slerp(turnGrip,ready);
    const spin=sweep*ease(t,FLICK,CATCH)+follow(t)-.58*ready-wrist.rotation.y;
    toy.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(spindle,spin));
  }
  return ()=>{arm.quaternion.copy(shoulder);elbow.quaternion.copy(bend)};
}

// One toy, from the sand to the palm. Rest it on the rubber rim,
// side badge and end of the handle. The wrist approaches from above.
const carry=new T.Quaternion().setFromEuler(new T.Euler(.15,-.35,0));
const onSand=new V(-.216,.1004,.378),gripOffset=.035;
// Rest on the opposite badge, with the handle towards Joelbot and the cup still left.
const across=new T.Quaternion().setFromAxisAngle(new V(0,1,0),-.285);
const forward=new V(-Math.sqrt(1-.032**2),.032,0);
const handle=new V(-.29*.032/forward.x,.29,0);
handle.z=Math.sqrt(1-handle.lengthSq());
const palmPose=across.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(-.19,-.075,-.12)));
const floorPose=across.clone().multiply(new T.Quaternion().setFromRotationMatrix(
  new T.Matrix4().makeBasis(handle.clone().cross(forward),handle,forward)));
// Solve elbow length, then shoulder direction, then the palm in world
// space. Before lifting, the claw closes on a stationary grip.
function pickUp(stage,asset,toy,wrist,u){
  const grasp=ease(u,1.69,GRIP),rise=ease(u,LIFT,2.85);
  const reach=ease(u,REACH,1.62)*(1-rise);
  const elbow=wrist.parent,arm=elbow.parent;
  if(reach){
    // Enter above the exposed end, then descend between the cap and housing.
    const over=onSand.clone().add(new V(0,.119,-gripOffset).applyQuaternion(palmPose));
    over.y+=.36*ease(u,LIFT,2.59)+.12*(1-ease(u,1.5,1.76));
    const target=arm.parent.worldToLocal(stage.localToWorld(over)).sub(arm.position);
    const a=elbow.position.length(),b=wrist.position.length();
    const angle=Math.acos(T.MathUtils.clamp((target.lengthSq()-a*a-b*b)/(2*a*b),-1,1));
    // Blend the bend only while the target is inside the arm span.
    elbow.rotation.x=lerp(elbow.rotation.x,-angle,ease(u,1.6,1.72)*(1-ease(u,2.18,2.4)));
    const hand=arm.parent.worldToLocal(wrist.getWorldPosition(new V())).sub(arm.position);
    const q=new T.Quaternion().setFromUnitVectors(hand.normalize(),target.normalize()).multiply(arm.quaternion);
    arm.quaternion.slerp(q,reach);
    const palm=arm.getWorldQuaternion(new T.Quaternion()).multiply(elbow.quaternion).invert().multiply(stage.quaternion).multiply(palmPose);
    wrist.quaternion.slerp(palm,reach);
  }
  const parent=u<GRIP?stage:wrist;
  if(toy.parent!==parent)parent.add(toy);
  if(u<GRIP){
    toy.position.copy(onSand);toy.quaternion.copy(floorPose);
  }else{
    toy.position.set(0,-.119,gripOffset*(1-ease(u,2.44,2.9)));
    const inspect=new T.Quaternion().setFromEuler(new T.Euler(-.57,-1.23,-.03,'YXZ'));
    const roll=floorPose.clone().slerp(inspect,ease(u,LIFT,2.94));
    // The arm stretches on one axis. Compose its joints directly to avoid
    // a jump from decomposing the sheared wrist matrix during the lift.
    const hand=wrist.getWorldQuaternion(new T.Quaternion());
    if(u<2.94){
      const rigid=arm.getWorldQuaternion(new T.Quaternion()).multiply(elbow.quaternion).multiply(wrist.quaternion);
      const sign=hand.dot(rigid)<0?-1:1,settle=ease(u,2.81,2.94);
      for(const k of ['x','y','z','w'])hand[k]=lerp(sign*rigid[k],hand[k],settle);
    }
    const held=hand.invert().multiply(stage.quaternion).multiply(roll);
    // Follow the handle with the claw, preserving the authored inspection angle.
    if(u>LIFT&&u<2.85){
      const align=new T.Quaternion().setFromUnitVectors(new V(0,0,1),new V(0,1,0).applyQuaternion(held).normalize());
      align.slerp(new T.Quaternion(),1-ease(u,LIFT,2.25)*(1-ease(u,2.62,2.85)));
      wrist.quaternion.multiply(align);
      held.premultiply(align.invert());
    }
    toy.quaternion.slerp(held,1-ease(u,3.77,4.31));
  }
  if(u<GRIP)for(const name of ['Thumb','FingerFront','FingerBack']){
    const joint=asset.getObjectByName('Right'+name);
    joint.rotation.z=(name==='Thumb'?1:-1)*(.47*reach*(1-grasp)-.22*grasp);
  }
}

// The real Summit landing runs independently in game.js for the checkpoint.
export function canyonSet(scene,d,rig,renderer,art){
  const stage=group(scene),kit=createCanyonCowboyProps(T),pad=d.orange.pad;
  stage.name='Canyon Passage opening';stage.position.set(pad.x,pad.h,pad.z);
  stage.rotation.y=d.canyon.souvenirs.yaw;
  const landing=sand(stage);
  const bots=styles.map((_,i)=>posse(stage,kit,i));
  // A short fan of kicked-up mica behind the last palm sweep.
  const glints=group(stage);
  for(let i=0;i<24;i++){
    const a=i*2.4,r=.71+.42*Math.sin(i*3.1)**2;
    box(glints,[0xffcf31,0xfff4c2,0x08cdda][i%3],Math.sin(a)*r,Math.cos(a)*r,0,
      .023,.046+.135*(i%4)/3,.027).rotation.z=-a;
  }
  bake(glints);glints.position.set(.55,.83,.06);glints.rotation.y=-1.76;
  const post=renderer&&titlePass(renderer,art,[rig.root,bots[3].cup]);
  let toy,wrist,asset,restore,lens,inspectGrip;
  const privateMeshes=new Set();
  stage.traverse(m=>{if(m.isMesh)privateMeshes.add(m)});
  return {
    stage,bots,
    get ready(){return !!asset&&bots.every(bot=>!!bot.root.getObjectByName('Hull'))},
    pose(f){
      landing(f.u);
      glints.visible=f.t>=TITLE&&f.t<THAW;
      glints.scale.setScalar(.04+1.53*pulse(f.u,18.68,18.93,19.2));
      glints.rotation.z=.55*(f.u-LAST);
      for(const bot of bots)bot.move(f.u,f.t);
      hero(rig,stage,f);
    },
    camera(camera,f){
      let resetArm;
      asset??=rig.root.getObjectByName('Joelbot asset');
      if(asset){
        if(!toy){toy=kit.attachJoelbot(asset,'lagoon');wrist=toy.parent}
        const weight=1-ease(f.t,HIP,STOW);
        toy.visible=weight>0;toy.scale.setScalar(weight);
        if(toy.visible){
          wrist.rotation.set(0,lerp(wrist.rotation.y,0,ease(f.u,REACH,1.76)*weight),0);
          for(const name of ['Thumb','FingerFront','FingerBack']){
            const joint=asset.getObjectByName('Right'+name);
            joint.rotation.z=lerp(joint.rotation.z,name==='Thumb'?-.22:.22,weight);
          }
          toy.rotation.set(PI/2+.96*(1-aimAt(f.u))-.75*pulse(f.u,DRAW,18.07,18.18)+.23*plantAt(f.u)-.18*bounceAt(f.u),0,.13*fanAt(f.u));
          // Carry it beside the hip again as he lowers his arm to stow it.
          const tucked=1-ease(f.u,DRAW,18.14)+ease(f.u,19.21,19.94);
          if(tucked)toy.quaternion.slerp(carry,tucked);
          if(f.u>=LOOK&&f.u<SHOP)resetArm=steadyArm(wrist.parent.parent,f.u);
          // Every inspection frame has the same arm pose, including a
          // direct seek. Solve the grip once, then keep it wrist-local.
          const inspecting=f.u>=LOOK&&f.u<=LOWER;
          if(f.u<4.31&&!(inspecting&&inspectGrip)){
            pickUp(stage,asset,toy,wrist,f.u);
            if(inspecting)inspectGrip=toy.quaternion.clone();
          }else{
            if(toy.parent!==wrist)wrist.add(toy);
            toy.position.set(0,-.119,0);
            if(inspecting)toy.quaternion.copy(inspectGrip);
          }
          // Swing the free palm over the button, in shoulder space.
          const fan=fanAt(f.u)*(1-.29*plantAt(f.u));
          if(fan){
            const arm=asset.getObjectByName('LeftArm'),hand=asset.getObjectByName('LeftWrist');
            const local=v=>arm.parent.worldToLocal(v).sub(arm.position);
            const a=local(hand.localToWorld(new V(0,-.116,0))).normalize();
            const b=local(toy.localToWorld(new V(.119,.28,-.05))).normalize();
            const q=new T.Quaternion().setFromUnitVectors(a,b).multiply(arm.quaternion);
            arm.quaternion.slerp(q,fan);arm.scale.y+=.45*fan;
          }
        }
        if(f.t>OPEN&&f.t<REST)resetArm=flourish(toy,wrist,f.t);
      }
      for(const bot of bots)bot.launch(f.u,toy);
      lens=camera;
      const reset=frameCamera(camera,stage,rig,bots,f),visible=rig.root.visible;
      if(f.u<DROP)rig.root.visible=false; // no advance shadow on the prop
      restore=()=>{
        resetArm?.();
        rig.root.visible=visible;
        // bindPlayer owns wrist yaw, but doesn't reapply roll or pitch.
        if(wrist&&f.u<2.85)wrist.rotation.set(0,wrist.rotation.y,0);
        reset();
      };
    },
    finish(f){
      try{post?.(f,lens)}finally{restore?.();restore=lens=null}
      if(f.bars>0){
        const size=renderer.getSize(new T.Vector2()),h=Math.ceil(size.y*f.bars);
        const scissor=renderer.getScissor(new T.Vector4()),on=renderer.getScissorTest();
        const color=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();
        renderer.setClearColor(0,1);renderer.setScissorTest(true);
        for(const y of [0,size.y-h]){renderer.setScissor(0,y,size.x,h);renderer.clear(true,false,false)}
        renderer.setScissor(scissor);renderer.setScissorTest(on);renderer.setClearColor(color,alpha);
      }
    },
    dispose(){
      restore?.();stage.removeFromParent();toy?.removeFromParent();post?.dispose();landing.dispose();
      // Patrol geometry and the primitive library are pooled. Only release
      // the sequence's baked batches, private visor materials and effects.
      const geos=new Set(),mats=new Set();
      for(const m of privateMeshes){
        if(m.material.isMeshBasicMaterial||m.material.isMeshPhongMaterial&&m.material.vertexColors){
          geos.add(m.geometry);mats.add(m.material);
        }
      }
      for(const bot of bots)bot.root.traverse(m=>{
        if(m.isMesh&&(m.material.userData.face||m.material.name==='Fleet coating'))mats.add(m.material);
      });
      for(const g of geos)g.dispose();
      for(const m of mats)m.dispose();
      stage.clear();kit.dispose();
    }
  };
}

// Extend the board's input and pause ownership through the cut. Its original
// Continue callback remains the sole owner of Splash Heights completion.
export function canyonController(board,build,show){
  let set=null,frame=null,preroll=null,armed=false,landed=false,skip=false,elapsed=0;
  function begin(){
    set??=build();elapsed=0;frame=canyonTiming(0);armed=false;
    if(!preroll)show(true);
    preroll=null;
  }
  function end(){
    if(set){set.dispose();set=null}
    if(frame||preroll)show(false);
    frame=preroll=null;skip=armed=landed=false;
  }
  return {
    get active(){return !!frame||board.active},
    get waiting(){return board.waiting},
    get view(){return board.active&&!preroll?board.view:null},
    get preroll(){return preroll},
    get picture(){return frame},
    get scale(){return frame?(landed?0:1):board.scale},
    get actors(){return set},
    start(stats,commit){
      return board.start(stats,()=>{commit();armed=true;set=build();set.stage.visible=false});
    },
    tick(dt){
      if(!frame){
        board.tick(dt);
        // At full black, hush the results and draw the ground shot live.
        // No picture clock, score origin, skip or award until the hold ends.
        if(armed&&board.view.revealing&&!preroll){
          preroll=canyonTiming(0);set.stage.visible=true;show(true);
        }
        if(armed&&!board.active){begin();set.stage.visible=true}
        return;
      }
      // Discard sub-nanosecond drift at authored cuts, including the exclusive end.
      elapsed+=Math.min(.1,Math.max(0,dt));
      const time=Math.round(elapsed*1e9)/1e9;
      if(time>=END||skip&&landed)end();
      else frame=canyonTiming(time);
    },
    // A real saved Canyon landing may predate the picture or interrupt it.
    // Restart at frame zero on the pad without replaying the tally or flight.
    resumeCanyon(){
      if(frame||armed||board.active)return false;
      begin();landed=true;return true;
    },
    touchdown(){landed=true},
    focus(){if(!frame)board.focus()},
    confirm(){
      if(!frame)return board.confirm();
      if(frame.t>.4)skip=true;
      return skip;
    },
    cancel(){board.cancel();end()},
    preview(render,canvas,mode){
      begin();landed=true;
      let playing=0;
      const seek=(seconds,raw=false)=>{
        if(!Number.isFinite(seconds))throw Error('Expected seconds');
        frame={...canyonTiming(seconds),raw};elapsed=frame.t;render();return frame.shot;
      };
      const stop=()=>{cancelAnimationFrame(playing);playing=0};
      const api={duration:END,marks,seek,stop,
        frame(index,fps=30){return seek(index/fps)},
        jpeg(index,fps=30,quality=.96){seek(index/fps);return canvas.toDataURL('image/jpeg',quality)},
        source(){seek(FREEZE,true);return canvas.toDataURL('image/png')},
        play(){
          stop();let last;
          const loop=now=>{
            const t=last==null?0:frame.t+Math.min(.1,(now-last)/1000);
            last=now;seek(t);playing=t<END?requestAnimationFrame(loop):0;
          };
          playing=requestAnimationFrame(loop);
        }};
      seek(0);
      if(mode==='play')api.play();
      return api;
    }
  };
}
