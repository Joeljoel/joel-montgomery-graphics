// Wide climb only. The original rig still supplies the expressions, sockets,
// health meter and pose. The simulation owns all movement and cue times.
import * as T from './vendor/three.module.min.js';
import {group,box,rod,bake} from './models.js?v=0.1566.0-dev';
import {reverseDive} from './summit-escape-wide-view.js?v=0.1441.0-dev';
import {eruption} from './summit-eruption-wide.js?v=0.1298.0-dev';

const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const mix=(a,b,t)=>a+(b-a)*t,pi=Math.PI;
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

// Shade the existing curved front of the smoked shield in helmet space.
// The legacy eye pivots still carry the live expression and damage signal,
// but neither of their tile meshes is submitted to the renderer.
function display(rig,stage){
  const glass=rig.root.getObjectByName('Head_Smoked');
  const left=rig.root.getObjectByName('Pixels_L_LED'),right=rig.root.getObjectByName('Pixels_R_LED');
  left.visible=right.visible=false;
  const material=glass.material=glass.material.clone(),state=new T.Vector4();
  const brows=['Brow_L','Brow_R'].map(name=>rig.root.getObjectByName(name));
  const rest=brows.map(b=>b.position.y);
  material.customProgramCacheKey=()=>'summit-wide-glass-2';
  material.onBeforeCompile=shader=>{
    shader.uniforms.wardenEyes={value:state};
    shader.vertexShader='varying vec3 shield;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n shield=vec3(position.xy,normal.z);');
    shader.fragmentShader='varying vec3 shield; uniform vec4 wardenEyes;\n'+shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        vec2 grid=(shield.xy-vec2(0.,.021))/.012;
        vec2 cell=floor(grid)+.5;
        float blue=wardenEyes.x, lid=wardenEyes.y, scan=wardenEyes.z;
        float x=abs(cell.x-scan)-16.;
        vec2 eye=vec2(x,cell.y-(.34+wardenEyes.w)*x);
        vec2 size=vec2(11.,5.1+.09*x);
        float radius=1.9,cut=1.;
        if(blue>.5){
          // Joelbot's pre-crush ledFear, fit to the shorter shield.
          // As the two glances resolve, raise the inner corners and
          // crop whole rows toward the outside of each eye.
          float brace=wardenEyes.w;
          float centre=-2.2+.68*mix(1.,1.9,brace)+1.35*sign(cell.x)*(1.-brace);
          eye=vec2(x,cell.y-centre);
          size=.68*mix(vec2(6.9,15.),vec2(6.3,14.7),brace);
          radius=.68*mix(2.6,2.5,brace);
          cut=step(eye.y,lid*mix(size.y,.68*12.4-.65*x,brace));
        }
        size.y=max(.6,size.y*lid);
        float r=min(size.y,radius);
        vec2 edge=abs(eye)-size+r;
        float mask=cut*step(length(max(edge,0.)),r)*step(.6,shield.z);
        // Same derivative coverage as Joelbot. Integrate the grid when
        // individual phosphors shrink below one screen pixel.
        vec2 footprint=max(fwidth(grid),vec2(.001));
        vec2 cover=clamp((.396-abs(grid-cell))/footprint+.5,0.,1.);
        float dots=mix(cover.x*cover.y,.80,smoothstep(.29,.96,max(footprint.x,footprint.y)));
        totalEmissiveRadiance*=mask*(dots+.055);
      `);
  };
  const red=new T.Color(1.55,.012,.004),cyan=new T.Color(.035,.82,1.36);
  return c=>{
    const t=c.t-stage.blue,blue=c.active&&t>=.07;
    const blink=(at,width)=>smooth(Math.abs(t-at)/width);
    const open=c.active?Math.min(blink(.07,.14),blink(.84,.085)):1;
    const brace=blue?smooth((t-.62)/.49):0;
    const scan=blue?2*smooth((t-.13)/.16)-4*smooth((t-.53)/.15)+2*smooth((t-.84)/.14):0;
    brows.forEach((b,i)=>b.position.y=rest[i]+.062*brace);
    state.set(+blue,open,scan,blue?brace:left.parent.rotation.z);
    const power=left.material.emissiveIntensity/1.45;
    material.emissive.copy(blue?cyan:red).multiplyScalar(power>0?.34+.66*power:0);
  };
}

export function summitFinaleView(root,w,rig,{burst,spark,flow}){
  const O=w.d.origin,B=w.boss,stage=w.finaleStaging,TOP=B.y;
  // A compact electronic control module: a plug, pins, traces and a physical
  // printed badge. RIVAL PARK is deliberately provisional, not a final brand.
  const chip=group(root);chip.name='Warden sabotage control chip';chip.scale.setScalar(.78);
  box(chip,0x102a32,0,0,0,.77,.105,.54,.025);
  box(chip,0x1b5d57,0,.054,0,.70,.042,.48,.014);
  box(chip,0x171f28,0,.075,-.017,.60,.052,.38,.015);
  for(let i=0;i<6;i++)box(chip,0xe7ac37,(i-2.5)*.097,-.004,.298,.052,.032,.13,.006);
  box(chip,0x293b49,0,-.022,.245,.68,.06,.10,.009);
  // The rear plug and the front contact tips are the two points
  // the ejected module can rock between on the paving.
  const pitch=.73,heel=.020+(.363+.08)*Math.tan(pitch);
  box(chip,0x102a32,0,-(heel+.04)/2,-.15,.42,heel-.04,.14);
  for(const k of [-1,1])for(const l of [-1,1])rod(chip,0xaabdc4,k*.325,.077,l*.20,.025,.021);
  for(const k of [-1,1])for(let i=0;i<3;i++)box(chip,0xba943f,k*.326,.08,-.11+i*.085,.028,.006,.058);
  bake(chip);
  const labelArt=document.createElement('canvas');labelArt.width=512;labelArt.height=320;const ctx=labelArt.getContext('2d');
  ctx.fillStyle='#11253d';ctx.fillRect(0,0,512,320);ctx.strokeStyle='#f7bd42';ctx.lineWidth=12;ctx.strokeRect(14,14,484,292);
  // A simple fictional park pennant, intentionally generic.
  ctx.fillStyle='#f7bd42';ctx.beginPath();ctx.moveTo(256,35);ctx.lineTo(326,78);ctx.lineTo(256,121);ctx.lineTo(186,78);ctx.closePath();ctx.fill();
  ctx.fillStyle='#11253d';ctx.beginPath();ctx.moveTo(255,50);ctx.lineTo(287,78);ctx.lineTo(255,106);ctx.lineTo(223,78);ctx.closePath();ctx.fill();
  ctx.fillStyle='#fff7e7';ctx.font='bold 87px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('RIVAL',256,171);
  ctx.font='bold 75px sans-serif';ctx.fillText('PARK',256,246);
  const texture=new T.CanvasTexture(labelArt);texture.colorSpace=T.SRGBColorSpace;
  const label=new T.Mesh(new T.PlaneGeometry(.57,.35),new T.MeshBasicMaterial({map:texture}));
  label.name='Provisional rival theme park mark';label.rotation.x=-Math.PI/2;label.position.set(0,.104,-.017);chip.add(label);label.visible=false;
  const launchMount=new T.Vector3(),mountQ=new T.Quaternion(),worldQ=new T.Quaternion(),landQ=new T.Quaternion().setFromEuler(new T.Euler(pitch,.10,0,'YXZ')),turnQ=new T.Quaternion(),axisX=new T.Vector3(1,0,0),axisZ=new T.Vector3(0,0,1),mountTurn=new T.Quaternion().setFromAxisAngle(axisX,Math.PI/2);
  let takeoff=null,startQ=null;
  const blast=eruption(root,w,rig,flow),core=new T.Vector3(),landing=new T.Vector3();
  let screen=null,serial=-1;
  function mounted(){
    if(rig.chipMount){
      rig.chipMount.getWorldPosition(launchMount);root.worldToLocal(launchMount);
      rig.chipMount.getWorldQuaternion(mountQ);
      root.getWorldQuaternion(worldQ).invert().multiply(mountQ);
      chip.quaternion.copy(worldQ).multiply(mountTurn);
      chip.position.copy(launchMount);
    }else chip.position.set(B.x-.72,TOP+4.52,B.z+.88);
  }
  function update(){
    const c=w.cinematic;
    if(rig.ready)(screen??=display(rig,stage))(c);
    if(serial!==c.serial){
      serial=c.serial;takeoff=startQ=null;
      blast.reset();
    }
    chip.visible=!!rig.ready&&!c.exploded&&(c.active||!w.cleared);
    label.visible=c.active&&c.t>=stage.eject;
    if(!c.active&&!c.exploded){
      if(c.done)blast.reset();
      if(!w.cleared)mounted();
      return;
    }
    if(c.t<stage.eject)mounted();
    else if(!takeoff){
      mounted();takeoff=chip.position.clone();startQ=chip.quaternion.clone();
      landing.copy(c.chipLand);
      landing.y=TOP+.018+.78*(.363*Math.sin(pitch)+.020*Math.cos(pitch));
      for(let i=0;i<18;i++)spark(takeoff.x,takeoff.y,takeoff.z);
    }
    if(takeoff&&chip.visible){
      const u=clamp((c.t-stage.eject)/(stage.chipLand-stage.eject));
      const bounce=clamp((c.t-stage.chipLand)/.21),rock=.14*Math.sin(pi*bounce);
      chip.position.lerpVectors(takeoff,landing,u);
      chip.position.y+=6.25*u*(1-u)+.39*bounce*(1-bounce);
      chip.position.z+=.085*(bounce*(2-bounce)-u);
      chip.quaternion.copy(startQ).slerp(landQ,u);
      chip.quaternion.multiply(turnQ.setFromAxisAngle(axisX,2*pi*u+rock));
      chip.quaternion.multiply(turnQ.setFromAxisAngle(axisZ,Math.sin(pi*u)*.65));
    }
    rig.sockets.core.getWorldPosition(core);root.worldToLocal(core);
    blast.update(c.burstClock,core,takeoff,burst,spark);
  }

  // A two-subject lens in world space. Leave the saved follow orbit alone.
  const eye=new T.Vector3(),look=new T.Vector3(),tmp=new T.Vector3(),offset=new T.Vector3();
  const bx=O+B.x,bz=B.z;
  function camera(cam,p){
    const c=w.cinematic,t=c.t,age=t-c.blastAt,jump=t-c.jumpAt;
    const portrait=clamp((1.45-cam.aspect)/.9);
    let lens=50,roll=0;
    if(t<stage.faceCut){
      // One descending dolly. Leave headroom above the flying chip,
      // then let it fall below the horizon into the near foreground.
      const kick=Math.sin(clamp(t/.34)*pi),side=c.from.x<B.x-1.25?1:-1;
      const find=smooth((t-.2)/.64),drop=smooth((t-stage.eject)/1.22);
      const settle=smooth((t-stage.chipLand+.14)/1.12);
      const range=.805-.103*settle+portrait*.36+Math.max(0,.56-cam.aspect)*1.6;
      eye.set(mix(bx+side*(5.35-2.35*find),O+c.chipLand.x+.10-.035*settle,drop)+.91*Math.sin(pi*drop),
        TOP+mix(1.98+.9*find,.25+.06*portrait,drop)+.26*kick,
        mix(bz+7.1,c.chipLand.z+range,drop)+.7*kick);
      look.set(bx,TOP+2.62+1.04*find,bz+1.58).sub(eye).normalize();
      if(t>=stage.eject){
        tmp.copy(chip.position);tmp.x+=O;
        look.lerp(tmp.sub(eye).normalize(),.81*smooth((t-stage.eject)/.59));
        look.lerp(offset.set(.11-.118*portrait,.233,-1).normalize(),smooth((t-stage.chipLand+.39)/.4));
      }
      look.add(eye);
      lens=53-5*find+37*drop-2*settle;roll=side*.032*kick;
    }else if(age<.25){
      // Keep the reaction and the turn in one shot. Track from the
      // south side of the run, with the shut leaves left of the core.
      const start=smooth((t-stage.alarm-.63)/1.56);
      const run=smooth((t-stage.escape)/Math.max(.4,c.blastAt-stage.escape));
      const dx=p.x-bx,dz=p.z-bz,l=Math.max(.01,Math.hypot(dx,dz));
      // Choose the shoulder once. Crossing the centre line during
      // the turn mustn't reverse the last part of the camera move.
      const flank=c.from.x-B.x;
      const side=(flank<-.001?-1:1)*(Math.abs(flank)>.66*(c.from.z-B.z)?-1:1);
      const back=2.35+portrait*.86+Math.max(0,l-5)*.32;
      eye.set(p.x+(side*dz*4.7+dx*back)/l,TOP+1.25,p.z+(dz*back-side*dx*4.7)/l);
      look.set(mix(p.x,bx,.38),TOP+2.32,mix(p.z,bz,.38));
      eye.lerp(tmp.set(p.x+1.3-.7*run,TOP+2.08-.84*run+1.1*portrait,p.z+5.84+portrait*3.8),start);
      look.lerp(tmp.set(p.x-.32,TOP+1.48,p.z),start);
      lens=58-3*start+7*run;
      // Pan back into the breakup just before the runner clears frame.
      // The cap, hand and tanks need space on both sides of the column.
      const pan=smooth((age+.67)/.65);
      offset.set(bx,TOP+4.45,bz).sub(eye).normalize();
      look.sub(eye).normalize().lerp(offset,pan*(.53+.08*portrait)).multiplyScalar(6).add(eye);
      // Start backing out as the last frightened glance settles. Pass
      // the alarm on the way to Joelbot, keeping the core in the shot.
      const leaveFace=stage.alarm-.80,pull=smooth((t-leaveFace)/1.22);
      if(pull<1){
        const u=smooth((t-stage.faceCut)/(leaveFace-stage.faceCut));
        if(rig.face)rig.face.getWorldPosition(tmp);
        else tmp.set(bx,TOP+4.85,bz+.56);
        const nod=rig.face?rig.face.getWorldDirection(offset).y:0;
        offset.set(.35-.52*u,nod*.79+.022,1.65-.37*u).add(tmp);
        tmp.y+=.019;
        eye.lerp(offset,1-pull);
        // A flank strike carries the lens past the outstretched glove.
        eye.z+=4*pull*(1-pull)*Math.abs(dx)/l;
        look.lerp(tmp,1-pull);
        lens=mix(34-2*u,lens,pull);
      }
    }else if(age<.68){
      // See the whole north slope open and the centre sheets come up
      // with the crest. The lens retreats outside their flight paths.
      const u=(age-.25)/.43;
      eye.set(bx-15-3*u,TOP+20+4*u,bz+17-2*u);
      look.set(bx-.7,TOP+9.3+3.4*u,bz+2);lens=57;
    }else{
      // Stay close to the hand until the glove releases. Pull back
      // with the landing stride so chain three opens in the reverse.
      const v=t-c.vaultAt,wide=smooth((v-.055)/.39);
      const u=clamp(jump/stage.jumpLength);
      lens=reverseDive(eye,look,p,portrait,TOP,jump,u);
      roll=-.023*4*u*(1-u);
      if(wide<1){
        const near=smooth((v+.50)/.46)*(1-smooth((v-.04)/.55));
        const bearing=.40-.135*near,yaw=bearing+.21-.057*near-.063*portrait;
        const height=TOP+1.44+.58*(1-smooth((v+.29)/.29));
        tmp.set(p.x-2.59*Math.sin(bearing),height,p.z+2.59*Math.cos(bearing));
        offset.set(2.59*Math.sin(yaw),p.y+.99-.32*near-height,-2.59*Math.cos(yaw)).add(tmp);
        eye.lerp(tmp,1-wide);look.lerp(offset,1-wide);
        lens=mix(58-5*near,lens,wide);
      }
    }
    if(!reduced?.matches){
      const shock=age>=0?.22*Math.sin(age*64)*Math.exp(-age*5.5):0;
      eye.y+=shock+(t<.3?.115*Math.sin(t*70)*Math.exp(-t*12):0);
      eye.x+=.5*shock;
      const peak=t-c.burstAt.climax;
      if(peak>=0){
        const k=.115*Math.sin(peak*51)*Math.exp(-peak*7);
        eye.y+=k;roll+=.14*k;
      }
    }
    cam.position.copy(eye);cam.lookAt(look);
    if(!reduced?.matches)cam.rotateZ(roll);
    return Math.min(88,lens+portrait*mix(19,30,smooth((lens-41)/10)));
  }
  return {update,camera};
}
