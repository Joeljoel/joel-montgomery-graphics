// Five happy park shots, then Joelbot taking it all in, between the entrance and the visor
// close-up. They run on their own
// picture clock while the opening's story clock holds at the flyout cut, so nothing after
// them is retimed. View only: the park is dressed as open inside present()/restore() around
// one draw. No door, water level, guest state or save is changed outside that draw.
import * as T from './vendor/three.module.min.js';
import {group} from './models.js?v=0.10.0';
import {guest} from './plaza-guests.js?v=0.742.0-dev-style1161-hull1162';
import {guestRings} from './palm-feed.js?v=0.1295.0-dev-public';

// Picture cuts in seconds. They sit on the score's beats (.422 s).
export const montageCuts=[0,1.342,2.608,3.874,5.140,6.752,8.440];
const HUB=0,POOL=1,BOWL=2,RIVER=3,SPLASH=4,WONDER=5;
export const wonderAt=montageCuts[WONDER];
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const mix=(a,b,t)=>a+(b-a)*t;
const pink=0xff5fa0,yellow=0xffcc18,teal=0x16b6c4,violet=0x8a55e0,coral=0xff6b3d,mint=0x2fd49c,blue=0x3f8df5;

// Cutscene-only presentation groups do not submit hidden descendants.
// A visible group (including its first visible frame) updates normally.
function sleepHidden(root){root.updateMatrixWorld=function(force){if(this.visible)T.Group.prototype.updateMatrixWorld.call(this,force)};return root}

export function openingMontage(live,d,splash,player){
  const O=d.origin,P=8,wave=d.pools.wave,W=wave.waves,river=d.canopy.river;
  let cast=null,shot=-1,at=0,hold=null;
  const focus=new T.Vector3(),eye=new T.Vector3(),aim=new T.Vector3(),up=new T.Vector3();
  const Q=new T.Quaternion(),M=new T.Matrix4(),X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3();

  function build(){
    const root=sleepHidden(group(live));root.name='Opening montage guests';root.visible=false;
    const sets=montageCuts.slice(1).map((_,i)=>{const g=sleepHidden(group(root));g.name='Montage cast '+(i+2);return g});
    const make=(i,color,{seated=false,kid=false,scale=1}={})=>{
      const b=guest(sets[i],color,seated,undefined,true,{freeLegs:seated,kid});
      b.root.rotation.order='YXZ';if(scale!==1)b.root.scale.multiplyScalar(scale);b.cast(true);return b;
    };
    const tubes=(i,colors)=>{const m=guestRings(sets[i],colors);m.frustumCulled=false;return m};
    const drops=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),
      new T.MeshBasicMaterial({color:0xe2fdff,transparent:true,opacity:.82,depthWrite:false}),300);
    drops.name='Montage spray';drops.frustumCulled=false;drops.renderOrder=4;drops.count=0;root.add(drops);
    return {root,sets,drops,
      walkers:[make(HUB,violet),make(HUB,yellow,{kid:true}),make(HUB,teal),make(HUB,pink,{kid:true})],
      bathers:[yellow,pink,blue,mint,coral,violet,teal].map((c,i)=>make(POOL,c,{seated:true,kid:i%3===1})),
      poolTubes:tubes(POOL,[pink,teal,yellow,coral,blue,mint,yellow]),
      waders:[coral,yellow,violet,mint].map((c,i)=>make(POOL,c,{kid:i%2===1})),
      rider:make(BOWL,yellow,{seated:true,scale:1.3}),
      floaters:[teal,violet,pink,yellow].map((c,i)=>make(RIVER,c,{seated:true,kid:i===3})),
      riverTubes:tubes(RIVER,[pink,yellow,blue,mint]),
      sliders:[pink,mint].map(c=>make(SPLASH,c,{seated:true,kid:true})),
      players:[teal,coral,violet,yellow,blue,pink].map(c=>make(SPLASH,c,{kid:true})),
      greeters:[make(WONDER,yellow,{kid:true}),make(WONDER,pink,{kid:true}),make(WONDER,violet),make(WONDER,teal),make(WONDER,mint,{kid:true})]};
  }

  // ---- small gestures ----
  const arm=(b,j,lift,swing=0)=>{b.arms[j].rotation.z=(j?1:-1)*lift;b.arms[j].rotation.x=swing};
  function cheer(b,t,rate=7,reach=2.35){
    for(let j=0;j<2;j++){arm(b,j,reach+.24*Math.sin(t*rate+j*1.1),0);b.arms[j].scale.y=1.6}
  }
  function hail(b,t,j=1){arm(b,1-j,.28,.1);arm(b,j,2.42+.38*Math.sin(t*11));b.arms[j].scale.y=1.65}
  function stride(b,phase,amount=1){
    for(let j=0;j<2;j++){
      const s=(j?1:-1)*Math.sin(phase)*amount;
      b.legs[j].rotation.x=.62*s;arm(b,j,.2,-.55*s);
    }
    b.body.position.y=.03*Math.abs(Math.cos(phase))*amount;
  }
  function kick(b,t,rate=8){for(let j=0;j<2;j++)b.legs[j].rotation.x=.16+(j?1:-1)*.3*Math.sin(t*rate)}
  function put(b,x,y,z,h){b.root.position.set(x,y,z);b.root.rotation.set(0,h,0)}
  // A hop which leaves the floor, tucks and lands, repeated on the beat.
  function hop(b,x,y,z,h,t,{height=.62,rate=1/.633,phase=0}={}){
    const f=((t*rate+phase)%1+1)%1,air=clamp((f-.14)/.72),up=4*air*(1-air),crouch=Math.max(0,1-Math.abs(f-(f>.5?1:0))/.14);
    put(b,x,y+height*up,z,h);
    b.body.position.y=-.07*crouch;
    for(let j=0;j<2;j++){b.legs[j].rotation.x=-.75*up*(j?1:.55);arm(b,j,.5+1.95*smooth(up*1.4),-.2)}
    b.head.rotation.x=-.18*up;
  }
  function ring(mesh,i,x,y,z,h,size,tilt=0){
    Q.setFromEuler(new T.Euler(tilt,h,.4*tilt,'YXZ'));
    mesh.setMatrixAt(i,M.compose(X.set(x,y,z),Q,Y.set(size,1,size)));
  }
  let used=0;
  function dot(x,y,z,r,tall=1.25){
    if(used>=300)return;
    cast.drops.setMatrixAt(used++,M.makeScale(r,r*tall,r).setPosition(x,y,z));
  }

  // ---- shots. t is seconds inside the shot, u is 0..1 across it ----
  const view=(from,to,look,lookTo,u,fov)=>{
    eye.set(...from).lerp(X.set(...to),u);aim.set(...look).lerp(X.set(...lookTo),u);return fov;
  };
  const bowl=d.orange.bowl,course=bowl.course,track=course.route.length;
  const onBowl=(s,rise=0,inward=0)=>{
    const p=course.path(clamp(s/track)),r=Math.hypot(p.x,p.z)||1;
    const q=bowl.world({x:p.x*(1-inward/r),y:p.y+rise,z:p.z*(1-inward/r)});q.x-=O;return q;
  };
  const riderAt=t=>22.5+13.2*t;
  const loopAt=(m,side)=>{
    // Metres along the real river loop, offset across the channel.
    const L=d.canopy.geom.loop,n=d.canopy.geom.loopLen,k=(((m/n)%1+1)%1)*L.length,i=Math.floor(k)%L.length,f=k-Math.floor(k);
    const a=L[i],b=L[(i+1)%L.length],p=L[(i+L.length-2)%L.length],q=L[(i+3)%L.length];
    const l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,tx=(q[0]-p[0])/l,tz=(q[1]-p[1])/l;
    return {x:mix(a[0],b[0],f)+tz*side,z:mix(a[1],b[1],f)-tx*side,h:Math.atan2(tx,tz),tx,tz};
  };
  const RIVER_AT=262,DRIFT=1.5;
  const [fx,fz]=[-68.5,-33.25];

  const cameras=[
    (t,u)=>view([9.6,9.2,21.6],[6.2,9.75,19.6],[-9,11.0,0],[-11.8,11.7,-1.6],u,56),
    (t,u)=>view([37.9,9.35,10.6],[40.9,9.6,8.7],[50.5,7.5,-6],[53.6,7.8,-7.7],u,57),
    t=>{
      const s=riderAt(t),a=onBowl(s+3.2+.35*t,1.25,.75),b=onBowl(s+.1,.62,.2),c=onBowl(s),e=onBowl(s,1,1.1);
      // Bank part of the way with the wall, so the rider stays readable and the bowl still tips.
      up.set(e.x-c.x,e.y-c.y,e.z-c.z).normalize().lerp(Z.set(0,1,0),.42).normalize();
      eye.set(a.x,a.y,a.z);aim.set(b.x,b.y,b.z);return 58;
    },
    (t,u)=>{
      const a=loopAt(RIVER_AT+5.9+2.3*t,2.6-2.2*u),b=loopAt(RIVER_AT+DRIFT*t-1.4,-.1);
      eye.set(a.x,22.15+.45*u,a.z);aim.set(b.x,20.75,b.z);return 52;
    },
    (t,u)=>view([fx+4.7,P+1.6,fz+9.3],[fx+3.5,P+2.75,fz+5.0],[fx+1.0,P+2.8,fz-1.6],[fx+1.55,P+3.7,fz-2.4],u,57),
    // Over Joelbot's right shoulder, drifting out as he looks round. He stands where the walk left him.
    // A tall screen brings the lens in behind him so he and the park both stay in frame.
    (t,u,narrow)=>{
      const x=player.x-O,y=player.y,z=player.z,k=.45+.55*clamp((narrow-.46)/.54);
      return view([x+1.45*k,y+1.25,z+2.55],[x+2.15*k,y+1.6,z+2.85],[x-1.6*k,y+1.9,z-11],[x-2.6*k,y+2.2,z-11],u,54);
    }
  ];
  // Bucket beat, in seconds inside the last shot. The water lands on the beat at .844.
  const bucket={tip:.34,land:.844,gone:1.30};

  const actors=[
    t=>{
      const [a,b,c,e]=cast.walkers;
      put(a,5.0-1.06*t,P,14.6+.9*t,-.86);stride(a,t*8.2);hail(a,t);a.head.rotation.y=1.0;
      put(b,6.5-1.2*t,P,14.0+1.02*t,-.86);stride(b,t*12);b.root.position.y+=.13*Math.abs(Math.sin(t*12));cheer(b,t);b.head.rotation.y=.7;
      put(c,-1.6+1.0*t,P,16.6-.8*t,2.28);stride(c,t*7.4+1);hail(c,t+.3,0);c.head.rotation.y=-.9;
      put(e,-3.4+2.1*t,P,17.1-1.7*t,2.28);stride(e,t*14,1.2);
    },
    (t,s)=>{
      const spots=[[44.6,4.4],[48.8,1.2],[45.0,-2.2],[50.6,-4.0],[53.8,-7.8],[51.6,4.4],[56.0,-1.2]];
      cast.bathers.forEach((b,i)=>{
        const [x0,z0]=spots[i],sway=Math.sin(s.time*.9+i*1.9),x=x0+.3*sway-.35*t,z=z0+.25*Math.cos(s.time*.8+i)+.13*t;
        const y=W.contact(x,z,s.time)+.05,ahead=W.contact(x-.8,z+.3,s.time)+.05,tilt=clamp((y-ahead)*.6+.5)-.5;
        const h=-.72+.5*Math.sin(i*2.1)+.25*sway;
        put(b,x,y-.06,z,h);b.root.rotation.x=tilt;kick(b,s.time+i,6);
        if(i%2)hail(b,t+i*.2);else cheer(b,t+i*.23,8);
        b.head.rotation.z=.1*sway;
        ring(cast.poolTubes,i,x,y,z,h,i%3===1?.70:.83,tilt);
      });
      cast.waders.forEach((b,i)=>{
        const x=[42.4,47.6,41.2,48.4][i],z=[1.2,4.4,-3.0,-7.6][i],y=W.contact(x,z,s.time)-.62;
        hop(b,x,Math.max(y,wave.depth(x,z)),z,-1.0+i*.3,t,{height:.55,phase:i*.27});
      });
    },
    t=>{
      const b=cast.rider,s=riderAt(t),p=onBowl(s),q=onBowl(s+.5),r=onBowl(s-.5),m=onBowl(s,1,1.1);
      Z.set(q.x-r.x,q.y-r.y,q.z-r.z).normalize();
      Y.set(m.x-p.x,m.y-p.y,m.z-p.z).addScaledVector(Z,-Z.dot(Y)).normalize();
      X.crossVectors(Y,Z);b.root.quaternion.setFromRotationMatrix(M.makeBasis(X,Y,Z));
      b.root.position.set(p.x,p.y,p.z).addScaledVector(Y,-.2);
      cheer(b,t,9,2.05+.3*smooth(t/.4));b.root.rotateZ(.09*Math.sin(t*5));
      for(let j=0;j<2;j++)b.legs[j].rotation.x=-.12+(j?1:-1)*.22*Math.sin(t*13);
      b.head.rotation.set(-.05,.12*Math.sin(t*4),0);
      // Twin bow wakes thrown off the film beside the seat.
      const side=new T.Vector3().crossVectors(Y,Z).normalize(),up=Y.clone();
      for(let i=0;i<120;i++){
        const f=(t*2.6+i*.6180339)%1,k=i%2?1:-1,back=onBowl(s-.15-f*2.5),w=.36+f*(.55+.5*((i*.37)%1));
        const rise=-.2+(.12+.34*((i*.73)%1))*4*f*(1-f);
        dot(back.x+side.x*k*w+up.x*rise,back.y+side.y*k*w+up.y*rise+.05,back.z+side.z*k*w+up.z*rise,(.02+.038*((i*.29)%1))*(1.15-f));
      }
    },
    t=>{
      const y=river.surface;
      cast.floaters.forEach((b,i)=>{
        const [m,side]=[[2.9,.95],[0,-.75],[-2.9,.75],[-5.4,-1.1]][i];
        const p=loopAt(RIVER_AT+m+DRIFT*t,side+.14*Math.sin(t*1.7+i)),turn=p.h+[.35,-.5,.2,.6][i]+.28*t*(i%2?-1:1);
        const bob=.028*Math.sin(t*4.2+i*1.7);
        put(b,p.x,y-.06+bob,p.z,turn);b.root.rotation.z=.05*Math.sin(t*3+i);
        kick(b,t+i*.4,7);
        if(i===0)hail(b,t,0);else if(i===1)cheer(b,t,6,2.2);else if(i===2)hail(b,t+.2);
        else{arm(b,0,.7);arm(b,1,.7)}
        b.head.rotation.y=.25*Math.sin(t*2.4+i);
        ring(cast.riverTubes,i,p.x,y+.08+bob,p.z,turn,i===3?.70:.83,.02*Math.sin(t*3+i));
      });
    },
    t=>{
      const plan=splash.plan,h=plan.deck[4];
      cast.sliders.forEach((b,i)=>{
        const [x,z,e]=plan.slides[i],f=clamp((t-[.02,.52][i])/[.82,.86][i]),run=f*f*.75+f*.25,k=run;
        const fall=.034+h*(1-k*k*(3-2*k))*.985,slope=Math.atan(h*6*k*(1-k)/(e-z)),out=clamp((t-[.84,1.38][i])/.5);
        put(b,fx+x,P+fall+.03,fz+mix(z,e,run)+.7*out,0);b.root.rotation.x=slope*.8;cheer(b,t+i,9);kick(b,t+i,9);
      });
      const [a,b,c,e,g,k]=cast.players,wet=t>bucket.land;
      hop(a,fx+5.3,P,fz+1.9,-.35+.5*t,t,{height:.78,phase:.12});
      hop(b,fx-1.9,P,fz+4.9,.6,t,{height:.66,phase:.55});
      // One runs across the jets.
      put(c,fx-3.4+3.1*t,P,fz+6.9-.2*t,1.62);stride(c,t*15,1.15);c.root.position.y+=.09*Math.abs(Math.sin(t*15));arm(c,1,1.7+.3*Math.sin(t*9));
      // Two wait under the bucket and take the whole load.
      const under=[[1.05,-.72,.15],[2.45,-.45,-.3]];
      [e,g].forEach((q,i)=>{
        const [x,z,face]=under[i];
        if(wet){hop(q,fx+x,P+h,fz+z,face,t-bucket.land,{height:.34,rate:2.37,phase:i*.35+.14});cheer(q,t+i,13,2.5)}
        else{put(q,fx+x,P+h,fz+z,face);cheer(q,t+i*.4,10,2.2);q.head.rotation.x=-.42*smooth((t-.1)/.3);q.body.position.y=.03*Math.abs(Math.sin(t*9+i))}
      });
      hop(k,fx+6.4,P,fz+1.5,-.8,t,{height:.6,phase:.4});
      // The slug breaks on the deck, over the edge and into the shallow pad.
      const lip=bucket.land-.2;
      if(t>lip)for(let i=0;i<90;i++){
        // Heavy strands inside the kit's falling sheet, from the lip to the deck.
        const born=lip+(bucket.gone-lip)*((i*.6180339)%1),age=t-born;if(age<0||age>.5)continue;
        const drop=.4*age+8.8*age*age,y=P+5.0-drop;if(y<P+h+.05)continue;
        const x=fx+1.68+(((i*.37)%1)-.5)*(1.0+1.2*age);
        dot(x,y,fz-2.55+2.9*age+.1*Math.sin(i),.075+.055*((i*.29)%1),2.6+4*age);
      }
      if(wet)for(let i=0;i<200;i++){
        const born=bucket.land-.03+.44*((i*.6180339)%1)**1.4,age=t-born;if(age<=0)continue;
        const a=i*2.399963,out=1.3+2.9*((i*.37)%1),up=2+3.6*((i*.71)%1);
        const x=fx+1.68+Math.cos(a)*(.35+out*age),z=fz-1.0+Math.sin(a)*(.3+out*.8*age)+.5*age,y=P+h+.12+up*age-5.6*age*age;
        const floor=Math.sin(a)>.1&&z>fz+.4?P+.06:P+h+.05;if(y<floor)continue;
        dot(x,y,z,(.045+.06*((i*.29)%1))*clamp(1.5-age));
      }
    },
    // Faces from the park shots play in the plaza ahead of him. Two kids race across; one guest waves him in.
    t=>{
      const x=player.x-O,z=player.z,[a,b,c,e,k]=cast.greeters;
      put(a,x+4.6-2.1*t,P,z-6.6-.5*t,-1.8);stride(a,t*14,1.15);a.root.position.y+=.1*Math.abs(Math.sin(t*14));cheer(a,t,9);a.head.rotation.y=.5;
      put(b,x+5.9-2.15*t,P,z-6.9-.45*t,-1.78);stride(b,t*13+1,1.15);b.root.position.y+=.1*Math.abs(Math.sin(t*13+1));arm(b,1,1.7+.3*Math.sin(t*9));
      put(c,x+.1+.1*t,P,z-9.5+.75*t,.13);stride(c,t*7.4,.8);hail(c,t);
      put(e,x-2.4,P,z-11.5,.35);hail(e,t+.3,0);
      hop(k,x-1.5,P,z-10.8,.3,t,{height:.6,phase:.2});
    }
  ];

  const find=t=>{let i=0;while(i<cameras.length-1&&t>=montageCuts[i+1])i++;return i};
  // Set the lens before the world draws, so its culling and detail follow this shot.
  function frame(camera,t,index=find(t)){
    shot=index;at=t-montageCuts[index];
    const span=montageCuts[index+1]-montageCuts[index],narrow=Math.min(1,camera.aspect);
    up.set(0,1,0);const fov=cameras[index](at,at/span,narrow);
    camera.position.set(eye.x+O,eye.y,eye.z);camera.up.copy(up);camera.lookAt(aim.x+O,aim.y,aim.z);camera.up.set(0,1,0);
    const lens=Math.min(88,fov/Math.max(.5,narrow));
    if(camera.fov!==lens){camera.fov=lens;camera.updateProjectionMatrix()}
    // Joelbot is drawn only in his own shot, and the light and shadows follow him there.
    const joelbot=index===WONDER;
    if(joelbot)focus.set(player.x,player.y,player.z);else focus.set(aim.x+O,aim.y,aim.z);
    return {lens,focus,joelbot};
  }

  // Dress the park as open for one draw. Everything touched here goes back in restore().
  let phase=null;
  function present(s,warm=false){
    if(shot<0)return null;
    cast??=build();
    const C=d.canopy,WT=C.wavePool.tracker;
    hold={open:C.open,fill:C.fill,surface:river.surface,guestAt:C.guestAt,WT:{...WT},
      frame:splash.frame,powered:splash.powered,splash:{age:splash.age,cycle:splash.cycle,fill:splash.fill,tip:splash.tip,spill:splash.spill}};
    C.open=true;C.fill=1;river.surface=C.levels.water;
    Object.assign(WT,{onAt:-1e9,seenOff:false,epoch:C.waveEpoch});
    // Meet the swell at the same point of its run however long the walk took.
    if(!warm&&phase===null){const run=W.spacing/W.speed;phase=(((1.35-s.time)%run)+run)%run}
    const at0=at;
    // Close up the real riders' spacing for this one pass of the river.
    C.guestAt=(j,t)=>{
      const p=loopAt(RIVER_AT-8.6-3.2*j+DRIFT*at0,[.9,-.8,.2][j%3]+.2*Math.sin(t*.9+j));
      return {x:p.x,z:p.z,y:river.surface,h:p.h+.4*Math.sin(j*2.3+t*.35),group:j};
    };
    splash.powered=()=>true;
    splash.frame=function(){
      const q=shot===SPLASH?at0:0;
      this.age=1e4+q;this.cycle=q<bucket.tip?17.9:18.08+(q-bucket.tip)*1.2;
      this.tip=1.49*smooth((q-bucket.tip)/.54);
      this.spill=smooth((q-bucket.land+.2)/.17)*(1-smooth((q-bucket.gone)/.27));
      this.fill=.97*(1-smooth((q-bucket.land+.14)/.6));
    };
    cast.root.visible=true;cast.sets.forEach((g,i)=>{g.visible=i===shot});
    const time=Object.create(s,{time:{value:s.time+(warm?0:phase)},elapsed:{value:warm?0:s.elapsed}});
    used=0;actors[shot](at,time);cast.drops.count=used;cast.drops.visible=used>0;
    if(used)cast.drops.instanceMatrix.needsUpdate=true;
    if(shot===POOL)cast.poolTubes.instanceMatrix.needsUpdate=true;
    if(shot===RIVER)cast.riverTubes.instanceMatrix.needsUpdate=true;
    return time;
  }
  function restore(){
    const C=d.canopy,h=hold;if(!h)return;hold=null;
    C.open=h.open;C.fill=h.fill;river.surface=h.surface;C.guestAt=h.guestAt;Object.assign(C.wavePool.tracker,h.WT);
    splash.frame=h.frame;splash.powered=h.powered;Object.assign(splash,h.splash);
  }
  function clear(){shot=-1;phase=null;if(cast)cast.root.visible=false}
  const keys=[{zone:'canopy'},{zone:'canopy'},{zone:'canopy'},{zone:'canopy'}];
  // The river's own wake batch also trails the added tubes.
  function wakes(track){
    if(shot!==RIVER||!hold)return;
    cast.floaters.forEach((b,i)=>{const p=b.root.position;track?.(keys[i],{x:p.x,y:p.y,z:p.z,seated:true},false)});
  }
  return {cuts:montageCuts,frame,present,restore,clear,wakes,get active(){return shot>=0}};
}
