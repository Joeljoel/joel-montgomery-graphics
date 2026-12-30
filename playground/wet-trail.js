import * as T from './vendor/three.module.min.js';
import {fountainWater} from './fountain-kit.js?v=0.1513.0-dev';

const PRINTS=28, DROPS=16, PRINT_LIFE=7, DROP_LIFE=.48;

export function wetContact(d,p,s,pool){
  if(s.raft?.seat||s.flume||s.pipeAge||s.grinding) return 0;
  if(pool){
    const level=pool===d?.wave&&pool.waves?.contact
      ? pool.waves.contact(p.x-d.origin,p.z,s.time) : pool.surface;
    const bottom=pool.floorAt?.(p.x,p.z)??pool.h;
    if(level>p.y+.025&&(bottom==null||p.y>=bottom-.25)){
      return s.flight==='float'||s.flight==='submerged'||s.flight==='swim'?2:1;
    }
  }
  if(!d?.greybox||s.airborne) return 0;
  if(d.splashPad?.wetAt(p))return 1;
  if(d.evac?.offline)return 0;
  if(d.palm?.court?.splash?.wetAt(p))return 1;
  const f=d.fountain,w=fountainWater;
  if((s.cut?.fountain??0)<.96&&Math.abs(p.y-f.h)<.11){
    const r=Math.hypot(p.x-f.x,p.z-f.z);
    if(r>w.basin.inner&&r<w.basin.r) return 1;
  }
  return 0;
}

function batch(scene,name,limit,drip){
  const base=new T.PlaneGeometry(2,2);
  const geometry=new T.InstancedBufferGeometry();
  geometry.setIndex(base.index);
  geometry.setAttribute('position',base.attributes.position);
  base.dispose();
  const place=new T.InstancedBufferAttribute(new Float32Array(limit*4),4).setUsage(T.DynamicDrawUsage);
  const shape=new T.InstancedBufferAttribute(new Float32Array(limit*4),4).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('place',place);
  geometry.setAttribute('shape',shape);
  const slope=new T.InstancedBufferAttribute(new Float32Array(limit*2),2).setUsage(T.DynamicDrawUsage);
  if(!drip) geometry.setAttribute('slope',slope);
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    // Wet substrate loses reflected light rather than receiving an opaque grey tint.
    // Multiply its already-lit RGB by (1 - alpha), including its grain and shadows.
    // Airborne droplets keep ordinary translucent highlights.
    ...(drip?{}:{
      blending:T.CustomBlending,
      blendEquation:T.AddEquation,blendSrc:T.ZeroFactor,blendDst:T.OneMinusSrcAlphaFactor,
      blendEquationAlpha:T.AddEquation,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor
    }),
    vertexShader:`
      attribute vec4 place;
      attribute vec4 shape;
      ${drip?'':'attribute vec2 slope;'}
      varying vec2 mark;
      varying float opacity;
      ${drip?'':'varying vec2 sole;'}
      void main(){
        mark=position.xy; opacity=place.w;
        ${drip ? `
          vec4 eye=modelViewMatrix*vec4(place.xyz,1.);
          eye.xy+=mark*vec2(.031,.067)*shape.x;
          gl_Position=projectionMatrix*eye;
        ` : `
          sole=shape.zw;
          // Swim marks reserve extra space for the feathered edge and droplets.
          mark*=1.+.59*shape.w;
          vec2 halfSole=vec2(.125,.203);
          if(shape.z==1.) halfSole=vec2(.243,.36);
          else if(shape.z==2.) halfSole=vec2(.128,.225);
          else if(shape.z==3.) halfSole=vec2(.141,.221);
          else if(shape.z==4.) halfSole=vec2(.147,.223);
          else if(shape.z==5.) halfSole=vec2(.113,.207);
          vec2 local=mark*halfSole;
          float s=sin(shape.x),c=cos(shape.x);
          vec2 xz=vec2(c*local.x+s*local.y,c*local.y-s*local.x);
          mark.x*=sign(shape.y);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(place.xyz+vec3(xz.x,dot(slope,xz),xz.y),1.);
        `}
      }`,
    fragmentShader:`
      varying vec2 mark;
      varying float opacity;
      ${drip?'':'varying vec2 sole;'}
      ${drip?'':`
        float pad(vec2 v){return 1.-smoothstep(.82,1.,length(v));}
        float softBox(vec2 v,vec2 halfSize,float feather){
          return 1.-smoothstep(0.,feather,length(max(abs(v)-halfSize,0.)));
        }
        float splash(vec2 uv,vec2 center,float radius){
          return 1.-smoothstep(radius*.43,radius,length((uv-center)*vec2(1.,.83)));
        }
      `}
      void main(){
        ${drip ? `
          float edge=1.-smoothstep(.7,1.,length(vec2(mark.x*(1.+.32*mark.y),mark.y)));
          vec3 color=vec3(.59,.86,.94);
          float a=edge*opacity;
        ` : `
          vec2 uv=mark;
          float kind=sole.x;
          float heel=pad((uv-vec2(-.08,-.53))/vec2(.55,.38));
          float toe=pad((uv-vec2(.04,.32))/vec2(.79,.62));
          float core=max(toe,heel);
          if(kind==1.){
            // A narrow foot pocket flares into the broad webbed blade.
            float width=mix(.32,.9,clamp((uv.y+.66)/1.47,0.,1.));
            float blade=softBox(uv-vec2(0.,.26),vec2(width,.65),.11);
            float channels=.78+.22*smoothstep(.045,.18,abs(fract(uv.x*2.6)-.5));
            core=max(heel*.68,blade*channels);
          }else if(kind==2.){
            float pointedToe=pad(vec2((uv.x-.12)*mix(1.25,2.9,clamp(uv.y,0.,1.)),(uv.y-.24)*1.51));
            float stackedHeel=softBox(uv-vec2(-.02,-.64),vec2(.55,.24),.09);
            core=max(pointedToe,stackedHeel);
          }else if(kind==3.){
            // The two transverse wooden teeth are the only contact surfaces.
            core=softBox(uv-vec2(0.,.46),vec2(.84,.12),.075)
                +softBox(uv+vec2(0.,.46),vec2(.84,.12),.075);
          }else if(kind==4.){
            float track=softBox(uv,vec2(.73,.86),.13);
            float lugs=smoothstep(.07,.20,abs(fract((uv.y+abs(uv.x)*.24)*3.45)-.5));
            core=track*(.56+.44*lugs);
          }else if(kind==5.){
            float leather=pad((uv-vec2(.04,.03))/vec2(.64,.93));
            core=leather*(.89+.11*smoothstep(0.,.25,abs(uv.y)));
          }else{
            core*=.82+.18*smoothstep(.06,.15,abs(fract(uv.y*3.2)-.5));
          }

          float spread=1.-smoothstep(.62,1.26,length((uv-vec2(.04,.07))*vec2(.94,1.02))
                       +.09*sin(uv.x*10.+uv.y*6.)+.06*sin(uv.y*18.));
          float specks=max(splash(uv,vec2(-1.10,.41),.13),splash(uv,vec2(.98,-.70),.105));
          specks=max(specks,splash(uv,vec2(.94,.64),.095));
          specks=max(specks,splash(uv,vec2(-.72,-1.12),.09));
          vec3 color=vec3(0.); // RGB source contributes zero under this blend.
          float a=max(core*.86,sole.y*max(spread*.56,specks*.78))*opacity;
        `}
        if(a<.006) discard;
        gl_FragColor=vec4(color,${drip?'a':'.54*a'});
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geometry,material);
  mesh.name=name;
  mesh.frustumCulled=false;
  mesh.visible=false;
  mesh.renderOrder=4;
  scene.add(mesh);
  return {mesh,place,shape,slope,geometry};
}

export function wetTrail(scene){
  const prints=Array.from({length:PRINTS},()=>({time:-Infinity}));
  const drops=Array.from({length:DROPS},()=>({time:-Infinity}));
  let printSlot=0,dropSlot=0, reset, map, contact=0, soaked=false, grounded=false;
  let printUntil=0,dripUntil=0,nextDrop=0,nextPrint=0,printBatch,dropBatch,struck=null;

  function draw(pool,now,b,life,drip){
    if(!b) return;
    let n=0;
    for(const mark of pool){
      const age=now-mark.time;
      if(age<0||age>=life) continue;
      const fade=1-age/life;
      const y=drip?mark.y-age*(1.45+5*age):mark.y;
      if(drip&&y<mark.floor) continue;
      b.place.setXYZW(n,mark.x+(drip?mark.vx*age:0),y,mark.z+(drip?mark.vz*age:0),
        mark.strength*(drip?Math.min(1,fade*3):fade*fade));
      if(!drip) b.slope.setXY(n,mark.dx,mark.dz);
      b.shape.setXYZW(n++,mark.heading,mark.size,mark.footwear??0,mark.spread??0);
    }
    b.geometry.instanceCount=n;
    b.mesh.visible=n>0;
    if(n) b.place.needsUpdate=b.shape.needsUpdate=b.slope.needsUpdate=true;
  }

  return (d,p,s,pose,pool,deck)=>{
    const now=s.time;
    if(reset!==s.resetId||map!==d){
      reset=s.resetId;map=d;
      for(const mark of prints) mark.time=-Infinity;
      for(const mark of drops) mark.time=-Infinity;
      contact=0;soaked=grounded=false;
      printUntil=dripUntil=nextDrop=nextPrint=0;
      if(printBatch) printBatch.mesh.visible=false;
      if(dropBatch) dropBatch.mesh.visible=false;
    }
    if(!s.free&&!s.openingAge&&!s.fitAmount){
      const wet=wetContact(d,p,s,pool);
      const onGround=!s.airborne&&s.flight==='ordinary'&&!s.slide&&!s.grinding&&!s.raft?.seat&&!s.flume;
      if(wet){
        soaked ||= wet===2;
        printUntil=dripUntil=0;
      }else if(contact){
        printUntil=now+(soaked?5.2:3.1);
        dripUntil=soaked?now+1.2:0;
        nextDrop=nextPrint=now;
        soaked=false;
      }
      contact=wet;
      if(!wet&&now<dripUntil&&now>=nextDrop&&!s.raft?.seat){
        const mark=drops[dropSlot++%DROPS], side=dropSlot%2?1:-1;
        const sway=side*(.09+.1*Math.abs(Math.sin(dropSlot*2.4)));
        mark.time=now;mark.x=p.x+sway;mark.z=p.z+sway*.5;
        mark.y=p.y+.66+.26*Math.abs(Math.sin(dropSlot));mark.floor=onGround?p.y:-Infinity;
        mark.vx=p.vx*.31+sway;mark.vz=p.vz*.31;mark.heading=.75+.4*Math.abs(Math.sin(dropSlot));
        mark.size=1;mark.strength=.68;
        nextDrop=now+.093;
        dropBatch??=batch(scene,'Post-swim drips',DROPS,true);
      }
      const landing=!grounded&&onGround;
      grounded=onGround;
      // The Food Court film answers the same planted boots that leave prints on dry paving.
      const splash=d?.palm?.court?.splash,blow=s.impact&&s.impact!==struck;
      struck=s.impact||null;
      if(blow&&splash?.wetAt(s.impact))splash.step(now,s.impact.x,s.impact.y,s.impact.z,2.5,0);
      else if(wet&&onGround&&(pose.foot||landing)&&splash?.wetAt(p)){
        const heading=pose.heading??p.face,side=(pose.foot||0)*.205,pace=Math.min(9,Math.hypot(p.vx,p.vz));
        splash.step(now,p.x+Math.cos(heading)*side+Math.sin(heading)*.17,p.y,p.z-Math.sin(heading)*side+Math.cos(heading)*.17,
          landing?1.25+.8*(s.landingForce||0):.72+.075*pace,heading);
      }
      if(!wet&&onGround&&now<printUntil&&now>=nextPrint&&(pose.foot||landing)){
        const heading=pose.heading??p.face,side=pose.foot||1, lateral=side*.205;
        const mark=prints[printSlot++%PRINTS];
        mark.time=now;mark.heading=heading;mark.size=side;
        mark.x=p.x+Math.cos(heading)*lateral+Math.sin(heading)*.17;
        mark.z=p.z-Math.sin(heading)*lateral+Math.cos(heading)*.17;
        mark.y=p.y+.022;
        mark.dx=mark.dz=0;
        if(deck?.topAt&&Math.abs(deck.topAt(p.x,p.z)-p.y)<.08){
          const h=deck.topAt(mark.x,mark.z);
          if(Number.isFinite(h)&&Math.abs(h-p.y)<.16){
            const dx=(deck.topAt(mark.x+.08,mark.z)-h)/.08;
            const dz=(deck.topAt(mark.x,mark.z+.08)-h)/.08;
            if(Number.isFinite(dx)&&Number.isFinite(dz)&&Math.abs(dx)+Math.abs(dz)<1.7){
              mark.y=h+.022;mark.dx=dx;mark.dz=dz;
            }
          }
        }
        mark.footwear=s.outfit?.feet??0;
        mark.spread=Math.max(0,Math.min(1,(dripUntil-now)/.72));
        mark.strength=.45+.26*mark.spread;
        nextPrint=now+.105;
        printBatch??=batch(scene,'Wet footprints',PRINTS,false);
      }
    }
    if(printBatch?.mesh.visible||now<printUntil) draw(prints,now,printBatch,PRINT_LIFE,false);
    if(dropBatch?.mesh.visible||now<dripUntil) draw(drops,now,dropBatch,DROP_LIFE,true);
    return contact?3:now<dripUntil?2:now<printUntil?1:0;
  };
}
