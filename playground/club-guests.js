import * as T from './vendor/three.module.min.js';
import {guest} from './plaza-guests.js?v=0.1517.0-dev&npc=1';
import {visitorWardrobe,wardrobeParts} from './npc-wardrobe.js?v=0.1368.0-dev';
import {visitorLook,visitorShoulders} from './crowd-personality.js?v=0.1513.0-dev-style1161-hull1162';
import {ease,clamp,tau} from './club-kit.js?v=0.1350.0-dev';

// Walk in from the listening booths and soda fountain. These are lanes
// across the settled deck in the shutter frame, independent of tile IDs.
// [end u, entry depth from front, end depth, facing, routine, hub slot, junior, enamel]
const cast=[
  [-4.05,1.55,2.28,.84,0,6,false,0x18afa8],
  [-5.78,3.34,3.03,2.31,2,7,true,0x8c68d4],
  [-8.4,6.9,7.3,.91,1,3,false,0x4094d6],
  [-3.4,9.42,9.97,1.89,1,7,false,0xe3a53c],
  [-6.3,12,11.5,.58,3,1,true,0x14b49f],
  [-7.3,15.65,16.07,1.3,0,0,false,0x8879dc],
  [-3.45,17.22,16.99,.48,2,5,false,0x229dcc],
  [7.6,2.15,2.86,-1.94,3,11,false,0x41b4bb],
  [3.56,4.22,4.79,-.57,1,2,true,0x9cac43],
  [6.75,7.42,8.08,-1.01,2,17,false,0xbb83dc],
  [5.18,9.14,9.06,-.84,0,9,false,0x37b793],
  [7.05,10.82,9.81,-2.34,1,4,true,0x4393ce],
  [3.27,15.56,15.81,-1.95,3,2,false,0xca8edc],
  [7.56,17.12,16.97,-.61,2,6,false,0xe2af43]
];
const mix=(a,b,k)=>a+(b-a)*k;
function lane(s,u,entry,depth,lanes){
  const dir=Math.sign(u),x=u*s.half/15,edge=dir*(s.half-1.85);
  const front=s.apron??s.front, v=d=>front-d*(front-s.gate)/18.6;
  // If a case moves on a larger deck, slide the entire approach along
  // the wall. Check the swept lane, including the pivot at its end.
  for(let i=0;i<80;i++){
    const shift=Math.ceil(i/2)*(i%2?-.25:.25);
    const start=v(entry)+shift,end=v(depth)+shift;
    if(Math.max(start,end)>front-1.5||Math.min(start,end)<s.gate+1.34)continue;
    // Keep neighbours in order even if both would choose the same
    // opening next to a relocated monitor.
    if(lanes.some(l=>Math.sign(l.x)===dir&&
      (Math.abs(l.start-start)<1.3||Math.hypot(l.x-x,l.end-end)<1.55||
       (l.start-start)*(l.end-end)<0)))continue;
    if(s.cabinets.some(b=>{
      const near=clamp((dir*b.x-b.w/2-.67-Math.abs(x))/Math.abs(edge-x));
      const far=clamp((dir*b.x+b.w/2+.67-Math.abs(x))/Math.abs(edge-x));
      if(dir*b.x+b.w/2+.67<Math.abs(x)||dir*b.x-b.w/2-.67>Math.abs(edge))return false;
      const a=mix(end,start,near),c=mix(end,start,far);
      return Math.min(a,c)<b.z+b.d/2+.67&&Math.max(a,c)>b.z-b.d/2-.67;
    }))continue;
    const path={x,edge,start,end,yaw:Math.atan2(x-edge,end-start)};
    lanes.push(path);
    return path;
  }
}

// Both templates have a rigid boot below -0.226. Keep its vertices and
// its contact transform intact. Flex only the upper shin into the moving
// socket, like the park reaction hinge, on a private dynamic copy.
function flex(leg,hip){
  const mesh=leg.children[0];
  let h=leg.userData.flex;
  if(!h||h.mesh!==mesh){
    const src=mesh.geometry.attributes.position,geo=mesh.geometry.clone();
    const w=new Float32Array(src.count);
    for(let j=0;j<src.count;j++)w[j]=ease((src.getY(j)+.225)/.19);
    mesh.geometry=geo;
    h=leg.userData.flex={mesh,src,w,p:geo.attributes.position.setUsage(T.DynamicDrawUsage)};
  }
  const {p,src,w}=h,dx=hip.x-leg.position.x,dy=hip.y-leg.position.y,dz=hip.z-leg.position.z;
  const sn=Math.sin(leg.rotation.y),cs=Math.cos(leg.rotation.y);
  const x=dx*cs-dz*sn,z=dx*sn+dz*cs,bend=Math.min(.085,Math.max(0,-dy)*.54);
  for(let j=0;j<p.count;j++){
    const f=w[j];if(!f)continue;
    p.setXYZ(j,src.getX(j)+x*f,src.getY(j)+dy*f,src.getZ(j)+z*f+4*f*(1-f)*bend);
  }
  p.needsUpdate=true;
}

// Use the actual landing marks, including any lane adjustments. Face
// between both neighbours, taking the short turn from the walk-in yaw.
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function partners(paths,ids){
  if(ids.some(i=>!paths[i]))return;
  const trio=ids.length===3;
  const cue=role=>1+(trio?2:4)*role;
  const eye=j=>cast[j][6] ? .74 : .96;
  ids.forEach((i,role)=>{
    const path=paths[i],{x,end,yaw}=path;
    const bearing=j=>Math.atan2(paths[j].x-x,paths[j].end-end);
    const previous=(role+ids.length-1)%ids.length;
    const next=ids[(role+1)%ids.length],prev=ids[previous];
    const arc=wrap(bearing(next)-bearing(prev))/2;
    const pitch=j=>Math.atan2(eye(i)-eye(j),Math.hypot(paths[j].x-x,paths[j].end-end));
    path.social={trio,style:cast[i][4],mirror:!trio&&role===1?-1:1,
      send:cue(role),receive:cue(previous),watch:cue((role+1)%ids.length),
      facing:yaw+wrap(bearing(prev)+arc-yaw),arc,inPitch:pitch(prev),outPitch:pitch(next)};
  });
}

// The duet trades the lead every four beats. In the triangle a gesture
// travels from visor to visor, then all three open out on the last accent.
function exchange(rig,p,look,b,note,first,swing){
  const {body,head,arms}=rig,{trio,style,mirror,arc,inPitch,outPitch,send,receive,watch}=p;
  const dance=ease(1+b/.64),walk=ease(note-first)*(1-dance);
  const stride=mirror*walk*Math.sin(Math.PI*note);
  const t=Math.max(0,b)%8,delay=style===1 ? .085 : style===2 ? .04 : 0;
  const call=phrase(t,send-.74,send-.06,send+.13,send+.8);
  const r=t-receive-delay;
  const reply=phrase(r,.07,.76,1,1.62);
  const nod=phrase(r,-.17,.23,.35,.83);
  const open=trio?phrase(t,6.15,6.94,7.3,8):phrase(t%4,2.58,3.17,3.41,4);
  // The third dancer follows the pass before turning to receive it.
  const focus=trio?phrase(t,send-1,send-.45,send+.57,send+1.42)
    -phrase(t,receive-1,receive-.49,receive+.91,receive+1.6)
    +.68*phrase(t,watch-.86,watch-.26,watch+.08,watch+.93):0;
  // The duet switches hands with the lead, readable from either side.
  const hand=!trio&&t>=4?-mirror:mirror;
  const pulse=Math.cos(tau*(b-delay)),rock=mirror*Math.sin(Math.PI*(b-delay));
  const turn=arc*focus,twist=(.64*turn+.18*rock+hand*.18*(reply-call))*dance;
  const roll=(.12*rock+hand*.105*(call-reply))*dance+.042*stride;
  const lean=.053*walk+(.07+.055*pulse+.13*call-.09*reply+.08*nod)*dance;
  const gaze=mix(inPitch,outPitch,.5+.5*focus);
  body.rotation.set(lean,twist+.116*stride,roll,'YXZ');
  const dip=(.038+.009*style)*(.5+.5*pulse)+.04*nod;
  body.position.set(.36*roll,.022*walk*swing-dip*dance,-.36*lean);
  head.rotation.set(mix(look.pitch,gaze-lean+.17*nod+.055*pulse+look.pitch*.36,dance),
    mix(look.yaw,turn-twist+.11*rock+.36*look.yaw,dance),-.55*roll,'YXZ');
  // Rotate only. A late GLB install owns the shoulder socket height.
  const armSwing=-.54*mirror*walk*Math.cos(Math.PI*note);
  for(let j=0;j<2;j++){
    const dir=j?1:-1;
    const point=dir===hand?call:0,wave=dir===(trio?-1:hand)?reply:0;
    const raise=-.43-.24*dir*rock-.94*point-.23*wave-.62*(reply-wave);
    const spread=.39+.18*dir*rock+1.8*wave+(1.29+.23*style)*open+.35*point;
    arms[j].rotation.set(mix(dir*armSwing,raise,dance),-.17*dir*dance,dir*mix(.09,spread,dance),'ZXY');
  }
}

// The song drives choreography. Use the park clock only for contact age.
// A brace takes over the gesture, then blends back into the current beat.
function partyGuest(s,registry,rig,kid,seated,sample){
  if(!registry)return;
  function anchor(p){
    const [x,z]=s.site.point(p.x,p.z);
    const q={x,z,y:s.floor+p.y,h:s.site.angle+(p.h??rig.root.rotation.y)};
    // Both visible recesses sit past the movement stop (u = ±14.22).
    // The deeper booth cushions are at -16.04. Allow a close spin at
    // the open front only, with all other solids still intervening.
    if(seated){q.fixture='house wall';if(p.x<0)q.spinReach=.78}
    return q;
  }
  const fixed=sample?null:anchor(rig.root.position);
  const entry={zone:'club',role:'guest',kid,seated,anchored:true,
    shown:()=>s.clear&&s.buried&&!s.ride,
    pose(time){
      if(fixed)return fixed;
      // Arrest the step at contact, including a mid-entrance hit. Catch
      // up along the original lane without changing the song or partner.
      let beat=(s.cheer-s.finale.loop)/s.dance.unit;
      const r=entry.contact.react;
      if(r&&time!=null)beat=mix(r.q0.beat,beat,ease((time-r.t0-.15)/(r.end-.15)));
      const q=anchor(sample(beat));q.beat=beat;
      return q;
    }};
  registry.register(entry);
  return entry;
}

function braceRig(rig,r,seated){
  if(!r)return 0;
  const {body,head,arms}=rig;
  const k=Math.min(1,seated?-r.tilt*2.35:r.stagger);
  if(!seated){
    body.rotation.set(mix(body.rotation.x,-.29,k),body.rotation.y*(1-k),mix(body.rotation.z,.12*r.side,k),'YXZ');
    body.position.set(.36*body.rotation.z,mix(body.position.y,-.045,k),-.36*body.rotation.x);
  }
  head.rotation.set(mix(head.rotation.x,.24,k),head.rotation.y*(1-k),mix(head.rotation.z,.14*r.side,k),'YXZ');
  for(const [j,arm] of arms.entries()){
    const side=j?1:-1;
    arm.rotation.set(mix(arm.rotation.x,-1.19,k),arm.rotation.y*(1-k),
      mix(arm.rotation.z,side*(seated?.48:1.05),k),'ZXY');
  }
  return k;
}

function dancer(group,s,row,i,path,registry){
  if(!path)return;
  const [,,,solo,style,slot,kid,accent]=row,{social}=path;
  const outfit=visitorWardrobe({role:'guest',zone:'hub'},kid,slot);
  const rig=guest(group,accent,false,null,true,{kid,wardrobe:outfit?.join('.')??'',clothes:wardrobeParts(outfit,kid)});
  const {root,body,head,legs,arms}=rig,k=root.scale.x,seed=19+i*7;
  root.name=['Groove','Shuffle','Bounce','Point'][style]+' '+i;
  const {x,edge,start,end,yaw}=path,length=Math.hypot(x-edge,end-start);
  const steps=Math.ceil(length/(.34*k)),turn=social?6:3;
  const facing=social?.facing??solo,mirror=social?.mirror??1;
  const phase=social?(social.trio ? .5 : 0):[0,.25,.5,.125,.75][i%5];
  const fast=!social&&style===1?2:1;
  // Half-beat walking or triplets for the long entrances. On a still
  // wider deck use the next subdivision that fits the same downbeat.
  const travel=1/Math.max(2,Math.ceil((steps+turn+1)/(17.44+phase)));
  const hip=new T.Vector3(),feet=[{},{}];
  const lift=[.075,.064,.147,.113][style],dip=[.038,.029,.069,.035][style];
  const twist=[.32,.21,.1,.39][style],lean=[.135,.071,.043,.158][style];
  // n is a contact index. At zero both feet have arrived. Each moving
  // foot interpolates between its own last and next contacts while its
  // partner stays locked in room coordinates, including through turns.
  function contact(n,side){
    const a=clamp(1+(n+turn)/steps);
    const angle=mix(yaw,facing,ease((n+turn)/(social?turn-1:turn)));
    // Open the stance during the entrance pivot so the inside boot
    // clears the planted toe, even when turning nearly half a circle.
    const pivot=n>=-turn&&n< -1;
    let dx=side*(social ? (pivot ? .183 : .15) : .134),dz=0,toe=0;
    if(social&&n>0){
      const count=n%8;
      if(social.trio){
        // Step into the pass, rock back for the catch.
        if(count===social.send){dz=.17;toe=.22}
        if(count===social.receive+1){dz=-.114;toe=-.19}
        if(count===7){dx+=.14;toe=.16}
      }else{
        // Mirrored support feet travel together across the room.
        if(count===1||count===4){dx+=side*(.145+.017*style);toe=side*.18}
        if(count===2||count===5)dz=.14;
        if(count===7)dz=-.09;
      }
    }else if(n>0){
      const bar=n%4;
      if(style===0){dx+=side*(bar<2?.103:0);dz=.055*side}
      if(style===1){dz=bar===1||bar===2?.151:-.096;toe=side*(bar<2?.26:.07)}
      if(style===2){dx+=side*(bar<2?.052:0);dz=bar===0||bar===1?.084:0}
      if(style===3){dx+=side*.06;dz=side*(bar<2?.098:-.098);toe=side*.21}
    }
    const sn=Math.sin(angle),cs=Math.cos(angle);
    return {x:mix(edge,x,a)+k*(dx*cs+dz*sn),z:mix(start,end,a)+k*(dz*cs-dx*sn),yaw:angle+toe};
  }
  // Cache the approach once. All footfalls can be sampled directly after a reset.
  const first=-steps-turn-1,cycle=social?8:4;
  const sideAt=n=>n%2?mirror:-mirror;
  const contacts=Array.from({length:cycle+2-first},(_,j)=>contact(first-1+j,sideAt(first-1+j)));
  const at=n=>contacts[(n>cycle?1+(n-1)%cycle:n)-first+1];
  // Sample the same support transfer for attacks between draws. Do not
  // run any mesh deformation, shadow or joint work in the contact loop.
  const mark={};
  function place(beat){
    if(mark.beat===beat)return mark;
    mark.beat=beat;
    const b=beat-phase,walk=b<0,note=walk?Math.max(first,b/travel):b*fast;
    const n=Math.floor(note),u=note-n,side=sideAt(n);
    const f=ease((u-.083)/.834),swing=4*f*(1-f);
    const stance=at(n),from=at(n-1),to=at(n+1);
    const support=feet[side>0?1:0],moving=feet[side>0?0:1];
    Object.assign(support,stance,{lift:0});
    moving.x=mix(from.x,to.x,f);moving.z=mix(from.z,to.z,f);
    moving.yaw=mix(from.yaw,to.yaw,f);
    // Rock through the trio's pauses without marching in place.
    // Identical cached marks still allow the weight transfer below.
    const hold=!walk&&social?.trio&&from.x===to.x&&from.z===to.z&&from.yaw===to.yaw;
    moving.lift=hold?0:swing*(walk?.081:lift);
    const h=(support.yaw+moving.yaw)/2;
    const weight=.5+(walk?.086:.178)*Math.sin(Math.PI*u);
    const X=mix(moving.x,support.x,weight),Z=mix(moving.z,support.z,weight);
    // Heights are relative to the hall. A moving tile provider can use
    // yaw and scale to return the highest surface under the sole.
    for(const foot of feet)foot.y=s.danceHeight?.(foot.x,foot.z,foot.yaw,k)??.014;
    const Y=mix(moving.y,support.y,weight);
    mark.x=X;mark.y=Y;mark.z=Z;mark.h=h;
    mark.b=b;mark.walk=walk;mark.note=note;mark.swing=swing;
    return mark;
  }
  const entry=partyGuest(s,registry,rig,kid,false,place);
  return (beat,seconds,shadow,time)=>{
    // The wrapped pose has already sampled the delayed footfalls.
    const hit=entry?.contact.react&&entry.pose(time);
    if(!hit)place(beat);
    const {x:X,y:Y,z:Z,h,b,walk,note,swing}=mark;
    const sn=Math.sin(h),cs=Math.cos(h);
    root.position.set(X,Y,Z);root.rotation.y=h;
    const look=visitorLook(seconds,seed,walk&&!social,false);
    if(social){
      exchange(rig,social,look,b,note,first,swing);
    }else{
      const rock=Math.sin(Math.PI*note),pulse=Math.cos(tau*b),sway=Math.sin(Math.PI*b);
      const dance=ease((b+.64)/.94),walking=ease(note-first)*(1-dance);
      visitorShoulders(rig,Math.PI*(note-.5),walking,look,seed);
      const roll=lean*rock*dance+.042*walking*rock;
      const pitch=(style===1?.17:.065)*dance+.053*walking+.065*pulse*dance;
      body.rotation.set(pitch,twist*sway*dance+.116*walking*rock,roll,'YXZ');
      // Rotate around the pelvis, not a point on the ground.
      body.position.set(.36*roll,-dip*(.48+.52*pulse)*dance+.022*walking*swing,-.36*pitch);
      head.rotation.set(look.pitch+(.139*pulse-.035)*dance,look.yaw-.18*sway*dance,-.48*roll);
      for(let j=0;j<2;j++){
        const dir=j?1:-1;
        const arm=arms[j],reach=.5+.5*dir*sway;
        let raise,spread;
        if(style===0){raise=-.82-.71*dir*sway;spread=.69+.49*Math.cos(Math.PI*b)}
        if(style===1){raise=-.45+dir*1.08*Math.cos(Math.PI*note);spread=.18+.14*sway}
        if(style===2){raise=-.4-.17*pulse;spread=1.31-1.08*pulse}
        if(style===3){raise=-.74+.58*reach;spread=.36+2.04*reach**2}
        arm.rotation.set(mix(arm.rotation.x*walking,raise,dance),-.21*dir*dance,
          dir*mix(.09,spread,dance),'ZXY');
      }
    }
    const brace=hit&&braceRig(rig,hit.react,false);
    if(brace)mark.beat=null; // feet below are modified only for this draw
    body.updateMatrix();
    for(let j=0;j<2;j++){
      const dir=j?1:-1,leg=legs[j],foot=feet[j];
      // Lower both boots under the hips during a dance interruption.
      // Also lower the swinging boot on an interrupted walk-in.
      if(brace){
        foot.lift*=1-brace;
        foot.x=mix(foot.x,X+dir*.14*k*cs,brace);
        foot.z=mix(foot.z,Z-dir*.14*k*sn,brace);
        foot.yaw=mix(foot.yaw,h,brace);
      }
      const dx=(foot.x-X)/k,dz=(foot.z-Z)/k;
      leg.position.set(dx*cs-dz*sn,.37+foot.lift+(foot.y-Y)/k,dx*sn+dz*cs);
      leg.rotation.y=foot.yaw-h;
      flex(leg,hip.set(dir*.107,.37,0).applyMatrix4(body.matrix));
      shadow(foot,k);
    }
  };
}

// Seats face +z in each alcove's frame (lounge in club-room). Positions
// are on the cushions, clear of the lamp tables and the counter lip.
// [place, period, offset, ...guests] with each guest specified by
// [across, depth, facing, hub wardrobe slot, enamel, junior].
const conversations=[
  ['Booth',8.7,1.2,
    [-1.062,-1.014,1.04,3,0x22bcb2],
    [ 1.062,-1.04,-.86,7,0x9670df,true]],
  ['Soda',10.3,4.9,
    [-1.53,.10,2.03,17,0xf29355],
    [  .158,.10,-2.03,3,0x49c5cd]],
  ['Gallery',9.4,7.1,
    [-9.75,-32.13,1.48,6,0x6da7ee],
    [-8.19,-32.61,-1.72,7,0xef895f]],
  ['Gallery',7.9,2.6,
    [7.03,-27.54,2.37,2,0xb875db,true],
    [8.53,-28.12,-1.74,9,0x26ad99]],
  ['Booth',11.1,0,[2.368,-1.016,1.05,2,0xe9ad48]]
];

function phrase(t,a,b,c,d){
  return ease((t-a)/(b-a))*ease((d-t)/(d-c));
}

function* bystanders(group,s,registry){
  const mid=(s.front+s.apron)/2,updates=[],contacts=[];
  for(const [place,period,offset,...pair] of conversations){
    const bar=place==='Soda',seated=place!=='Gallery';
    const wall=seated?(bar?1:-1):0,seatTop=bar ? .8575 : .84;
    for(const [i,[x,z,yaw,slot,accent,kid=false]] of pair.entries()){
      const outfit=visitorWardrobe({role:'guest',zone:'hub'},kid,slot);
      const rig=guest(group,accent,seated,null,true,{
        kid,freeLegs:bar,wardrobe:outfit?.join('.')??'',clothes:wardrobeParts(outfit,kid)
      });
      const {root,body,head,arms,legs}=rig;
      root.name=place+' guest '+updates.length;
      const k=root.scale.x,dir=i?-1:1,partner=pair[1-i];
      const facing=yaw-wall*Math.PI/2;
      root.rotation.y=facing;
      // The park's seated heels and thighs start .02 above the origin.
      // Separate the legs on stools so a lean never rotates the boots.
      if(seated){
        root.position.set(wall*(s.half-z),seatTop-.02*k,mid+wall*x);
        const inset=(bar ? .21 : .11)*k;
        contacts.push({x:root.position.x+Math.sin(facing)*inset,y:seatTop,
          z:root.position.z+Math.cos(facing)*inset,yaw:facing,lift:0,k:k*1.13});
        if(bar)root.add(...legs);
      }else{
        // The gallery tiles are flush with the slab, below the glass deck.
        const y=s.support?.(x,z)??0;
        root.position.set(x,y,z);
        for(const leg of legs)contacts.push({x:x+leg.position.x*Math.cos(yaw)*k,
          z:z-leg.position.x*Math.sin(yaw)*k,y,yaw,lift:0,k});
      }
      const gaze=partner?Math.atan2(partner[0]-x,partner[1]-z)-yaw:0;
      // Aim at the other visor, including the adult/junior height difference.
      const heightGap=partner && !!partner[5]!==kid ? (kid?-.21:.21) : 0;
      const pitch=partner?Math.atan2(heightGap,Math.hypot(partner[0]-x,partner[1]-z)):0;
      const hand=seated?-dir:dir,hip=bar ? .12 : .37;
      const away=bar ? .54*dir : seated ? -.79*dir : gaze+.78;
      const entry=partyGuest(s,registry,rig,kid,seated);
      updates.push((time,clock)=>{
        // A phrase, a delayed nod and a reply. In the pause both look
        // away briefly. The lone listener follows the action on stage.
        const phase=((time+offset)/period+i*.5)%1;
        const breath=Math.sin(time*1.83+offset+i*2),beat=Math.sin(phase*tau*9);
        const speak=partner?phrase(phase,.03,.105,.23,.32)*(.91+.09*breath):0;
        const nod=phrase(phase,.61,.647,.654,.7)+(.46+.32*breath)*phrase(phase,.7,.73,.74,.79);
        const glance=partner?phrase(phase,.32,.39,.445,.5):phrase(phase,.2,.32,.58,.74);
        let lean=0;
        if(!seated||bar){
          lean=(bar ? .085 : .025)+.062*speak+.044*nod+.012*breath;
          body.rotation.set(lean,0,0);
          body.position.set(0,hip*(1-Math.cos(lean)),-hip*Math.sin(lean));
        }
        // Match the upright neck clearance above the new shoulder line.
        if(seated)head.position.y=kid ? .644 : .70;
        const look=pitch-(bar ? .32*glance : 0);
        head.rotation.set(look+.16*nod+.046*beat*speak+.032*breath-lean,
          mix(gaze,partner?away:.24,glance)+.044*breath,dir*(.064*nod-.067*speak),'YXZ');
        for(let j=0;j<2;j++){
          const side=j?1:-1,active=side===hand?speak:0;
          const shrug=!seated&&i?speak*.23:0;
          if(seated)arms[j].position.y=kid ? .352 : .37;
          const rest=bar ? (side===hand ? .14 : .25) : .09;
          arms[j].rotation.set(-.31-.034*breath-active*(.98+.15*beat),side*.18*active,
            side*(rest+shrug+.26*active),'ZXY');
        }
        if(entry?.contact.react)braceRig(rig,entry.pose(clock).react,seated);
      });
      yield; // One articulated social guest per preparation frame.
    }
  }
  return {contacts,updates};
}

export function* prepareDanceGuests(parent,s,attachEarly=false,registry){
  // Detached while hidden: the park renderer does not traverse the
  // afterparty transforms or submit any of their meshes during combat.
  const group=new T.Group();group.name='Afterparty';group.visible=false;
  if(attachEarly)parent.add(group);
  const lanes=[],paths=cast.map(([u,entry,depth])=>lane(s,u,entry,depth,lanes));
  partners(paths,[0,1]);      // Booth side, teal and lavender
  partners(paths,[9,10,11]); // Soda side, lilac to jade to blue
  const actors=[];
  for(const [i,row] of cast.entries()){
    const animate=dancer(group,s,row,i,paths[i],registry);
    if(animate){
      actors.push(animate);
      // Prime each private leg buffer in isolation, hidden at the same
      // opening pose used by the victory choreography.
      animate(-s.finale.loop/s.dance.unit,0,()=>{});
    }
    yield;
  }
  const {contacts,updates}=yield* bystanders(group,s,registry);
  const shade=new T.InstancedMesh(new T.CircleGeometry(1,14).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0x110c28,transparent:true,opacity:.49,depthWrite:false,fog:false}),cast.length*2+contacts.length);
  shade.instanceMatrix.setUsage(T.DynamicDrawUsage);shade.frustumCulled=false;group.add(shade);
  const pose=new T.Object3D();
  function shadow(foot,k){
    const size=k*(1-.93*foot.lift);
    pose.position.set(foot.x,foot.y+.002,foot.z);
    pose.scale.set(.157*size,1,.21*size);pose.rotation.y=foot.yaw;pose.updateMatrix();
    shade.setMatrixAt(shade.count++,pose.matrix);
  }
  // Only the dancers change their contacts.
  shade.count=0;
  for(const contact of contacts)shadow(contact,contact.k);
  return time=>{
    group.visible=s.clear;
    if(!s.clear){if(!attachEarly&&group.parent)group.removeFromParent();return}
    if(group.parent!==parent)parent.add(group);
    shade.count=contacts.length;
    const beat=(s.cheer-s.finale.loop)/s.dance.unit;
    for(const animate of actors)animate(beat,s.cheer,shadow,time);
    for(const update of updates)update(s.cheer,time);
    shade.instanceMatrix.needsUpdate=true;
  };
}

// The synchronous adapter is useful for exact offline scene fixtures.
export function danceGuests(parent,s){
  const build=prepareDanceGuests(parent,s,true);
  let step;do{step=build.next()}while(!step.done);
  return step.value;
}
