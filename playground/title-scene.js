// Main-menu hero. A small composed set drawn with the park's own renderer.
// The simulation, crowd and physics never run here. Everything allocated by
// this scene is released on stop() and rebuilt from the HTTP cache on return.
import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';
import {parkPaving,pavingUV} from './sandstone-paving.js?v=0.655.0-dev';

const cl=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=cl(x);return x*x*(3-2*x)};
const env=(t,a,b,c,d)=>smooth((t-a)/(b-a))*(1-smooth((t-c)/(d-c)));
const mix=(a,b,t)=>a+(b-a)*t;
const still=matchMedia('(prefers-reduced-motion: reduce)');
// Joelbot stands at the origin, on the optical axis, 3.6 units from the lens.
// "at" places scenery by its horizontal angle and distance from that lens.
const lens={y:.95,z:3.6,aim:.76};
const at=(tan,depth)=>[tan*depth,lens.z-depth];
const idle={flight:'ordinary',resetId:'title',time:0,airborne:false,gait:0,attack:0,spinDuration:1,extraTurns:0,
  impact:0,landingForce:0,landingAge:9,moveAge:9,protection:0,health:3,maxHealth:3,regen:false,rechargeFlash:0,
  canDash:true,canDouble:true,combo:0,dashTime:0,dashDuration:1,brakeTime:0,flipTime:0,diveTime:0,hangDuration:0,
  slide:0,skim:0,dazed:0,tumble:0,tumbleAge:0,tumbleSpeed:0,waterJet:0,rideLean:0,rideHop:0,pipeAge:0,npcLean:0,
  // A vanishing fit amount holds the idle clock, so he never sits down with his
  // pocket game here. Breathing and blinking continue.
  fitAmount:1e-6,worksStartle:0,beachBlend:0,ladderY:null,slamLimp:null,chutePitch:null,rareAllowed:()=>false,
  outfit:{head:0,torso:0,feet:0},equippedHead:0,equippedOutfit:{head:0,torso:0,feet:0}};

function load(name,revision){
  return new Promise(resolve=>{parkAsset(name,resolve,revision).then(()=>resolve(null))});
}

export function titleStage({renderer,finish,robot,playerArt,lagoon,sunDirection}){
  let session=null;

  async function build(run){
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.1,240);
    run.scene=scene;run.camera=camera;
    const time={value:0},sway={value:0};run.time=time;run.sway=sway;
    camera.position.set(0,lens.y,lens.z);camera.lookAt(0,lens.aim,0);
    // The same sun, sky fill and bounce as the park, with one tight shadow map.
    const sun=new T.DirectionalLight(0xffd09a,3.22),bounce=new T.DirectionalLight(0xffebcc,.5);
    sun.target.position.set(-.8,0,.4);
    sun.position.copy(sun.target.position).addScaledVector(sunDirection,16);
    sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.5,far:30});
    sun.shadow.normalBias=.012;sun.shadow.bias=-.0004;
    bounce.position.set(4,1,-5);
    scene.add(new T.HemisphereLight(0xb1d8ff,0x8faded,1.27),sun,sun.target,bounce);

    const mat=(color,o={})=>new T.MeshPhongMaterial({color,shininess:14,specular:0x222222,...o});
    const cream=mat(0xffe9c8),stone=mat(0xe8c79c),navy=mat(0x17335a,{shininess:50}),gold=mat(0xffae2b);
    const orange=mat(0xf4701c,{shininess:40}),blue=mat(0x1583e6,{shininess:70,side:T.DoubleSide}),rim=mat(0x9fdcff);
    const add=(geometry,material,x=0,y=0,z=0,parent=scene)=>{
      const m=new T.Mesh(geometry,material);m.position.set(x,y,z);parent.add(m);return m;
    };
    const rod=(m,x,y,z,r,h,r2=r,n=24)=>add(new T.CylinderGeometry(r,r2,h,n),m,x,y+h/2,z);

    // Sky. Same display blues as the park dome, plus a few soft clouds.
    const sky=add(new T.SphereGeometry(180,32,16),new T.ShaderMaterial({
      side:T.BackSide,depthWrite:false,uniforms:{time},
      vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec3 dir;uniform float time;
      float puff(vec2 p,vec2 c,float r){vec2 q=(p-c)/r;q.y*=1.9;return exp(-dot(q,q)*1.7);}
      void main(){vec3 d=normalize(dir);
        vec3 c=mix(vec3(.76,.95,1.),vec3(.045,.49,.98),smoothstep(-.085,.35,d.y));
        vec2 p=vec2(d.x/max(.2,-d.z)-.0012*time,d.y);
        float a=puff(p,vec2(.04,.178),.034)+puff(p,vec2(.068,.187),.03)+puff(p,vec2(.012,.172),.024)+puff(p,vec2(.094,.175),.026)
          +puff(p,vec2(-.48,.17),.07)+puff(p,vec2(-.42,.16),.05)+puff(p,vec2(.27,.12),.05);
        gl_FragColor=vec4(mix(c,vec3(1.,.99,.96),smoothstep(.22,1.15,a)*.86),1.);}`
    }));
    sky.renderOrder=-10;

    // The real sandstone courses on a round terrace, with a pool beyond it.
    const paving=parkPaving().material,R=14,Z=7.6;
    const pave=(geometry,x,y,z,color)=>{
      geometry.rotateX(-Math.PI/2);
      const p=geometry.attributes.position,uv=geometry.attributes.uv,tint=new T.Color(color),c=new Float32Array(p.count*3);
      for(let i=0;i<p.count;i++){uv.setXY(i,...pavingUV(p.getX(i)+x,p.getZ(i)+z));tint.toArray(c,i*3)}
      geometry.setAttribute('color',new T.BufferAttribute(c,3));
      const m=add(geometry,paving,x,y,z);m.receiveShadow=true;return m;
    };
    pave(new T.CircleGeometry(R,96),0,0,Z,0xeaae7c);
    const arc=(r0,r1,y,m)=>{const o=add(new T.RingGeometry(r0,r1,96,1),m,0,y,Z);o.rotation.x=-Math.PI/2;o.receiveShadow=true;return o};
    arc(R-.62,R-.5,.004,mat(0xb96f46));arc(R-.34,R+.12,.05,cream);
    add(new T.CylinderGeometry(R-.34,R-.34,.05,96,1,true),mat(0xc9a27a,{side:T.BackSide}),0,.025,Z);
    add(new T.CylinderGeometry(R+.12,R+.12,.5,96,1,true),stone,0,-.2,Z);
    const water=mat(0x07aece);lagoon(water,time);
    const pool=add(new T.PlaneGeometry(70,22),water,0,-.16,-14);pool.rotation.x=-Math.PI/2;
    // Lounge terrace on the right and the planted far bank.
    const deck=add(new T.BoxGeometry(14,.9,12),stone,9.4,-.12,-18);deck.name='Lounge';
    pave(new T.PlaneGeometry(14,12),9.4,.335,-18,0xf0c48c);
    add(new T.BoxGeometry(14.3,.1,.4),cream,9.35,.33,-11.95);
    add(new T.BoxGeometry(.4,.1,12.2),cream,2.35,.33,-18);
    add(new T.BoxGeometry(110,.7,40),mat(0x7fa24a),0,-.1,-42.6);
    add(new T.BoxGeometry(110,.34,.5),cream,0,.1,-22.6);

    // Tower, rotunda and an open blue flume wound around its own mast.
    const [tx,tz]=at(-.185,47);
    rod(cream,tx,0,tz,2.05,8.1,2.3);rod(navy,tx,5.7,tz,2.12,1.15);rod(gold,tx,5.45,tz,2.3,.2);
    for(let i=0;i<10;i++){const a=i*Math.PI/5;rod(cream,tx+2.12*Math.sin(a),5.7,tz+2.12*Math.cos(a),.13,1.15,.13,8)}
    rod(cream,tx,7.5,tz,2.75,.26);rod(orange,tx,8.1,tz,2.55,.62,3.05);rod(cream,tx,8.02,tz,3.08,.14);
    const dome=add(new T.SphereGeometry(1.25,24,10,0,Math.PI*2,0,Math.PI/2),blue,tx,8.7,tz);dome.scale.y=.62;
    rod(gold,tx,9.35,tz,.07,2.1,.07,8);
    rod(cream,tx-4.3,0,tz+1,2.5,4.7,2.6);rod(navy,tx-4.3,2.9,tz+1,2.56,.95);rod(orange,tx-4.3,4.6,tz+1,2.4,.6,2.95);
    rod(gold,tx-4.3,5.2,tz+1,.06,1.7,.06,8);
    const flags=[];
    for(const [x,y,z,s] of [[tx,10.85,tz,1],[tx-4.3,6.45,tz+1,.8]]){
      const g=new T.Shape([new T.Vector2(0,.42),new T.Vector2(1.5,0),new T.Vector2(0,-.42)]);
      const f=add(new T.ShapeGeometry(g),mat(0xff7a22,{side:T.DoubleSide}),x,y,z);f.scale.setScalar(s);flags.push(f);
    }
    const helix=[],cx=tx+5.9,cz=tz+4;
    for(let i=0;i<=30;i++){const a=2.5+i*.36;helix.push(new T.Vector3(cx+3.7*Math.cos(a),8-i*.185,cz+2.8*Math.sin(a)))}
    helix.unshift(new T.Vector3(tx+2,8.15,tz+1.5));
    const end=helix.at(-1);
    helix.push(new T.Vector3(end.x-3.2,end.y-.6,end.z+2.6),new T.Vector3(end.x-6.5,end.y-1.3,end.z+4.4));
    const path=new T.CatmullRomCurve3(helix),steps=150,sides=9,r=.82;
    const flume=(radius,span,lift)=>{
      const pos=[],uv=[],index=[],q=new T.Vector3(),d=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3();
      for(let i=0;i<=steps;i++){
        path.getPoint(i/steps,q);path.getTangent(i/steps,d);
        side.set(-d.z,0,d.x).normalize();up.crossVectors(side,d).normalize();
        for(let j=0;j<=sides;j++){
          const a=(j/sides-.5)*span,s=radius*Math.sin(a),h=lift-radius*Math.cos(a);
          pos.push(q.x+side.x*s+up.x*h,q.y+side.y*s+up.y*h,q.z+side.z*s+up.z*h);uv.push(j/sides,i*.22);
          if(i<steps&&j<sides){const k=i*(sides+1)+j;index.push(k,k+1,k+sides+1,k+1,k+sides+2,k+sides+1)}
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setIndex(index);g.computeVertexNormals();return g;
    };
    const shell=flume(r,Math.PI*1.08,0);add(shell,blue);
    for(const j of [0,sides]){
      const p=shell.attributes.position,line=[];
      for(let i=0;i<=steps;i+=3)line.push(new T.Vector3().fromBufferAttribute(p,i*(sides+1)+j));
      add(new T.TubeGeometry(new T.CatmullRomCurve3(line),steps,.09,6),rim);
    }
    rod(gold,cx,0,cz,.3,9.2);add(new T.SphereGeometry(.45,16,10),gold,cx,9.35,cz);
    for(let i=6;i<helix.length-3;i+=5){const h=helix[i];rod(gold,h.x,0,h.z,.13,Math.max(.1,h.y-r),.13,10)}

    // One falling-water shader for the cascade, the flume film and the splash.
    const falls=new T.ShaderMaterial({
      uniforms:{time},transparent:true,depthWrite:false,side:T.DoubleSide,
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 v;uniform float time;
      float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){
        float y=v.y-time*1.7;
        float a=n(vec2(v.x*15.,y*1.35)),b=n(vec2(v.x*34.+7.,y*2.7-time*.4));
        float foam=smoothstep(.47,.86,.62*a+.46*b);
        vec3 c=mix(vec3(.16,.66,.86),vec3(.93,1.,1.),foam);
        float edge=smoothstep(0.,.09,v.x+.05*a-.03)*smoothstep(0.,.09,1.-v.x+.05*b-.03);
        gl_FragColor=vec4(c,edge*mix(.80,.97,foam));}`
    });
    add(flume(r*.94,1.15,.03),falls);
    const [fx]=at(-.225,24),profile=[[3.42,-21.7],[3.38,-21.05],[3.1,-20.72],[1.75,-20.55],[1.55,-20.1],[1.2,-19.82],[-.16,-19.6]];
    {
      const line=new T.CatmullRomCurve3(profile.map(([y,z])=>new T.Vector3(0,y,z))),pos=[],uv=[],index=[],n=44,q=new T.Vector3();
      for(let i=0;i<=n;i++){
        line.getPointAt(i/n,q);const w=.82+.4*smooth((i/n-.42)/.2);
        for(let j=0;j<=8;j++){
          const u=j/8*2-1;pos.push(fx+u*w,q.y,q.z-.16*u*u);uv.push(j/8,i/n*4.6);
          if(i<n&&j<8){const k=i*9+j;index.push(k,k+9,k+1,k+1,k+9,k+10)}
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setIndex(index);add(g,falls);
    }
    const spray=add(new T.PlaneGeometry(4.6,2.2),new T.ShaderMaterial({
      uniforms:{time},transparent:true,depthWrite:false,
      vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 v;uniform float time;void main(){
        float r=length(v),w=.5+.5*sin(r*17.-time*4.+2.*sin(v.x*5.+time));
        gl_FragColor=vec4(.9,1.,1.,(1.-smoothstep(.2,1.,r))*(.42+.45*w));}`
    }),fx,-.13,-19.1);spray.rotation.x=-Math.PI/2;

    // Swim ring.
    const ringGeo=new T.TorusGeometry(.42,.155,14,40),tint=new Float32Array(ringGeo.attributes.position.count*3);
    for(let i=0;i<tint.length/3;i++)new T.Color(Math.floor((i%41)/5.01)%2?0xfff4e4:0xf0492f).toArray(tint,i*3);
    ringGeo.setAttribute('color',new T.BufferAttribute(tint,3));ringGeo.rotateX(-Math.PI/2);
    const [rx,rz]=at(-.185,14.5),float=add(ringGeo,mat(0xffffff,{vertexColors:true,shininess:60}),rx,-.1,rz);

    // Navy rail around the terrace edge, open behind Joelbot.
    for(const [a,b] of [[-.6,-.175],[.135,.6]]){
      const p=k=>[(R-.75)*Math.sin(mix(a,b,k)),Z-(R-.75)*Math.cos(mix(a,b,k))];
      for(const y of [.4,.8])add(new T.TubeGeometry(new T.CatmullRomCurve3([0,.25,.5,.75,1].map(k=>new T.Vector3(p(k)[0],y,p(k)[1]))),24,.035,8),navy);
      for(let k=0;k<=1;k+=.25){const [x,z]=p(k);rod(navy,x,0,z,.05,.84,.05,10);add(new T.SphereGeometry(.075,12,8),gold,x,.87,z)}
    }
    // Banner with the established helmet mark.
    {
      const [x,z]=at(.232,16),g=new T.Group();g.position.set(x,.33,z);scene.add(g);
      const pole=add(new T.CylinderGeometry(.055,.055,4,10),navy,0,2,0,g);pole.name='Banner pole';
      add(new T.SphereGeometry(.11,12,8),gold,0,4.05,0,g);
      const arm=add(new T.CylinderGeometry(.03,.03,.95,8),gold,-.45,3.75,0,g);arm.rotation.z=Math.PI/2;
      const cloth=new T.Shape([[-.38,0],[.38,0],[.38,-1.7],[0,-1.42],[-.38,-1.7]].map(p=>new T.Vector2(...p)));
      const flag=new T.Group();flag.position.set(-.48,3.72,.02);g.add(flag);run.banner=flag;
      add(new T.ShapeGeometry(cloth),mat(0xff8a24,{side:T.DoubleSide}),0,0,0,flag);
      const pill=(w,h,c,px,py,pz)=>{
        const s=new T.Shape(),k=Math.min(w,h)*.42;w/=2;h/=2;
        s.moveTo(-w+k,-h);s.lineTo(w-k,-h);s.quadraticCurveTo(w,-h,w,-h+k);s.lineTo(w,h-k);s.quadraticCurveTo(w,h,w-k,h);
        s.lineTo(-w+k,h);s.quadraticCurveTo(-w,h,-w,h-k);s.lineTo(-w,-h+k);s.quadraticCurveTo(-w,-h,-w+k,-h);
        add(new T.ShapeGeometry(s),new T.MeshBasicMaterial({color:c}),px,py,pz,flag);
      };
      pill(.56,.42,0xfff1da,0,-.62,.012);pill(.46,.32,0x081930,0,-.62,.024);
      pill(.07,.17,0x15eef2,-.09,-.62,.036);pill(.07,.17,0x15eef2,.09,-.62,.036);
    }

    // The existing player rig, art, visor and idle solver, with a menu gesture on top.
    const actor=new T.Group();scene.add(actor);
    const pose=robot(actor,(rig,animate)=>playerArt(rig,(p,s,ease)=>{const f=animate(p,s,ease);gesture(rig,s.time);return f},finish));
    const player={x:0,y:0,z:0,vx:0,vy:0,vz:0,face:-.27};
    run.pose=t=>pose(player,{...idle,time:t},smooth);
    run.actor=actor;run.float=float;run.flags=flags;

    // Everything below already belongs to the park's own download list.
    const [gardens,cliff,ledge,picnic]=await Promise.all([load('Gardens','0.539.0-dev'),load('CliffGarden','0.541.0-dev'),
      load('PalmLedge','title-1'),load('CourtPicnic','0.618.0-dev')]);
    run.kits=[gardens,cliff,ledge,picnic].filter(Boolean);
    if(run.stopped)return;
    const leafy=(kit,k)=>{
      let map=null;kit.traverse(o=>{map??=o.material?.map});
      const m=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});
      // Trunks stay planted; tips carry the breeze.
      m.customProgramCacheKey=()=>'title-breeze-'+k;
      m.onBeforeCompile=shader=>{
        shader.uniforms.breeze=sway;
        shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
          {float lift=max(0.,position.y)*${k};float reach=length(position.xz);
          float beat=breeze*1.25+position.x*.55+position.z*.4
          #ifdef USE_INSTANCING
            +instanceMatrix[3].x*.7
          #endif
          ;transformed.x+=lift*lift*(.055*sin(beat)+.02*sin(beat*2.3));
          transformed.y+=lift*reach*.035*sin(beat*1.4+reach);}`);
      };
      return m;
    };
    const plant=(kit,m,name,sites)=>{
      const source=kit.getObjectByName(name);if(!source?.isMesh)return null;
      const mesh=new T.InstancedMesh(source.geometry,m,sites.length),o=new T.Object3D();
      sites.forEach(([x,y,z,s,a=0],i)=>{o.position.set(x,y,z);o.rotation.y=a;o.scale.setScalar(s);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)});
      mesh.frustumCulled=false;scene.add(mesh);return mesh;
    };
    if(gardens){
      const m=leafy(gardens,.16),site=(tan,depth,y,s,a)=>{const [x,z]=at(tan,depth);return [x,y,z,s,a]};
      plant(gardens,m,'SunPalm',[site(.178,21,.33,.92,.6),site(-.42,9.4,0,.6,2.2),site(-.33,33,.2,1,1.4)]);
      plant(gardens,m,'ArcPalm',[site(.3,13,.33,.74,2.6),site(-.27,38,.2,1.05,.3),site(.135,36,.2,1.05,4)]);
      plant(gardens,m,'SkyPalm',[site(-.02,52,.2,1.15,1),site(.24,40,.2,1.1,2),site(-.4,46,.2,1.2,3)]);
      const row=[];for(let i=0;i<17;i++)row.push(site(-.62+i*.066,30+7*((i*5)%4),-.1+.3*(i%3),.46+.1*(i%3),i*2.1));
      plant(gardens,m,'Crown0',row.filter((_,i)=>i%2));plant(gardens,m,'Crown1',row.filter((_,i)=>!(i%2)));
      const bloom=[];for(let i=0;i<9;i++)bloom.push([2.9+.72*i,.35,-22.6+.5*(i%2),1.05,i*1.7]);
      plant(gardens,m,'Coral',bloom);
      plant(gardens,m,'Honey',[[3.1,.35,-12.7,.62,1],[-8.8,.1,-20.6,1.1,2],[-2.4,.1,-21,1,0],[1.2,.1,-23.2,1.2,1]]);
      // Out of frame towards the sun: leaf shade across the terrace.
      const shade=plant(gardens,m,'SunPalm',[[-4.9,0,2.5,.74,.8]]);
      if(shade)shade.castShadow=true;
    }
    if(cliff){
      const m=leafy(cliff,.4);
      plant(cliff,m,'Vase1',[[...at(-.3,7.4),1.02,.4]].map(([x,z,s,a])=>[x,.2,z,s,a]));
      plant(cliff,m,'Bloom',[[fx-2.2,.5,-19.7,.9,0],[fx+2.15,.35,-19.7,.85,1.2],[fx+1.7,3.15,-21,.75,2]]);
      plant(cliff,m,'Clump',[[fx-1.75,3.2,-21.1,.9,0],[fx+3.6,.6,-20.1,1,2],[fx-3.7,.6,-20,1.1,1]]);
      plant(cliff,m,'Trail1',[[fx-1.6,3.1,-20.7,.8,0],[fx+1.75,2.9,-20.6,.8,0]]);
    }
    if(ledge){
      ledge.updateMatrixWorld(true);
      for(const [x,y,z,s,a] of [[0,-1,-22.2,.79,0],[-2.05,-.75,-21,.62,.2],[2.1,-.85,-21.1,.62,-.25],[-3.9,-.5,-21.6,.72,.1],
        [4,-1.3,-21.8,.66,.15],[-1.75,-1.9,-20,.5,.4],[1.85,-2.05,-20,.5,-.35],[0,-2.5,-21.15,.7,0]]){
        const g=ledge.clone();g.position.set(fx+x,y,z);g.scale.set(s*1.16,s,s);g.rotation.y=a;scene.add(g);
      }
    }
    if(picnic){
      const [x,z]=at(.2,18.5),g=new T.Group();g.position.set(x,.33,z);g.scale.setScalar(.86);scene.add(g);
      const base=picnic.getObjectByName('Guava')?.position.clone();
      if(base)for(const o of [...picnic.children])if(o.position.distanceTo(base)<.1){o.position.set(0,0,0);g.add(o)}
    }
    // Do not go live with the procedural stand-in.
    for(let i=0;i<240&&!run.stopped&&!actor.getObjectByName('Joelbot asset');i++)await new Promise(r=>setTimeout(r,50));
    if(run.stopped)return;
    if(!actor.getObjectByName('Joelbot asset'))throw Error('Title Joelbot unavailable');
    run.pose(0);frameCamera(run);
    await renderer.compileAsync(scene,camera);
  }

  function gesture(rig,t){
    const c=t%12.5,wave=env(c,.5,1.05,3.6,4.15),left=env(c,4.7,5.2,6.4,6.9),right=env(c,7,7.5,8.7,9.3);
    const hop=c>10&&c<10.62?Math.sin(Math.PI*(c-10)/.62):0,crouch=env(c,9.7,9.95,10,10.12)+env(c,10.56,10.66,10.7,11);
    const {pivot,body,head,eyes,limbs}=rig,beat=Math.sin(c*8.4);
    pivot.position.y+=.13*hop-.028*crouch;
    pivot.rotation.z+=.035*wave;
    body.rotation.z+=.018*Math.sin(t*1.1);
    head.rotation.y+=.02-.42*left+.46*right+.05*wave;
    head.rotation.x+=-.1*right+.05*left-.035*wave-.07*hop;
    head.rotation.z+=-.085*wave+.05*left-.07*right-.025;
    const blink=c>4.42&&c<4.6||c>6.86&&c<7.02||c>9.35&&c<9.5||c>9.62&&c<9.76;
    for(const eye of eyes){if(blink)eye.scale.y=Math.min(eye.scale.y,.12);else eye.scale.y*=1+.05*wave+.08*hop}
    for(const {side,arm,elbow} of limbs){
      const k=side<0?Math.max(wave,.9*hop):1-hop,up=side<0||hop>.5;
      const to=(o,x,y,z)=>o.rotation.set(mix(o.rotation.x,x,k),mix(o.rotation.y,y,k),mix(o.rotation.z,z,k));
      if(up){
        to(arm,-.2,0,side*(2.2+.07*beat*wave));
        to(elbow,-.18,0,side*(.78+.32*beat*wave));
        arm.position.x=mix(arm.position.x,side*.335,k);arm.position.y=mix(arm.position.y,.255,k);
      }else{
        // Relaxed hand on hip.
        to(arm,.12,0,side*(.93+.018*Math.sin(t*1.7)));
        to(elbow,-.3,0,-side*1.42);
      }
    }
  }

  // Shift the lens, not the actor, so he is undistorted beside the menu in
  // landscape and above it in portrait.
  function frameCamera(run){
    const size=renderer.getSize(new T.Vector2()),w=Math.max(1,size.x),h=Math.max(1,size.y),{camera}=run;
    if(run.w===w&&run.h===h)return;
    run.w=w;run.h=h;
    const portrait=h>w,x=portrait?.5:.735,y=portrait?.285:.515;
    const scale=portrait?Math.min(.36*h/1.5,w/1.62):Math.min(.75*h/1.5,w*.44/1.25);
    camera.fov=2*Math.atan(h/scale/2/lens.z)*180/Math.PI;camera.aspect=w/h;
    camera.setViewOffset(w,h,(.5-x)*w,(.5-y)*h,w,h);camera.updateProjectionMatrix();
  }

  function draw(){
    const run=session;if(!run?.live)return;
    frameCamera(run);
    const t=run.clock;
    run.time.value=run.sway.value=t;
    run.pose(t);
    run.float.position.y=-.1+.03*Math.sin(t*1.3);run.float.rotation.set(.05*Math.sin(t),t*.08,.05*Math.cos(t*1.2));
    run.flags.forEach((f,i)=>{f.rotation.y=.35*Math.sin(t*1.6+i);f.scale.y=f.scale.x*(1+.07*Math.sin(t*4+i))});
    run.banner.rotation.set(.05*Math.sin(t*1.1),.09*Math.sin(t*.8),.018*Math.sin(t*1.4));
    const auto=renderer.autoClear,shadows=renderer.shadowMap.autoUpdate;
    renderer.autoClear=true;renderer.shadowMap.autoUpdate=true;
    renderer.setRenderTarget(null);renderer.setScissorTest(false);renderer.setViewport(0,0,run.w,run.h);
    try{renderer.render(run.scene,run.camera)}
    finally{renderer.autoClear=auto;renderer.shadowMap.autoUpdate=shadows}
  }

  function release(run){
    run.stopped=true;run.live=false;cancelAnimationFrame(run.frame);
    const geometries=new Set(),materials=new Set(),maps=new Set();
    const collect=root=>root?.traverse(o=>{
      if(o.isInstancedMesh)o.dispose();
      if(o.isLight)o.dispose?.();
      // The hidden procedural rig shares cached park geometry and never uploads.
      for(let p=o;p;p=p.parent)if(p===run.actor){
        for(p=o;p&&p.name!=='Joelbot asset';)p=p.parent;
        if(!p)return;
        break;
      }
      if(o.geometry)geometries.add(o.geometry);
      for(const m of [o.material].flat())if(m){materials.add(m);if(m.map)maps.add(m.map)}
    });
    collect(run.scene);run.kits?.forEach(collect);
    // The reflection probe is the park's; only this scene's own maps go.
    for(const set of [geometries,materials,maps])for(const item of set)item.dispose();
    run.scene?.clear();
  }

  function start({live,failed}){
    if(session)return;
    const run=session={clock:0,frame:0,last:0,live:false,stopped:false};
    const fail=error=>{
      if(run.stopped)return;
      console.warn('Keeping the still title backdrop',error);
      if(session===run)session=null;
      release(run);failed?.();
    };
    const lost=()=>fail(Error('WebGL context lost'));
    renderer.domElement.addEventListener('webglcontextlost',lost,{once:true});
    run.off=()=>renderer.domElement.removeEventListener('webglcontextlost',lost);
    const tick=now=>{
      if(run.stopped)return;
      run.frame=requestAnimationFrame(tick);
      // Cap high-refresh displays near 60 Hz. Reduced motion holds one friendly pose.
      if(run.last&&now-run.last<14)return;
      const size=renderer.getSize(new T.Vector2()),resized=size.x!==run.w||size.y!==run.h;
      if(still.matches){if(run.drawn&&!resized&&run.clock===2)return;run.clock=2}
      else run.clock+=run.last?Math.min(.05,(now-run.last)/1000):0;
      run.last=now;
      try{draw();if(!run.drawn){run.drawn=true;live?.()}}catch(error){fail(error)}
    };
    build(run).then(()=>{
      if(run.stopped){release(run);return}
      run.live=true;run.frame=requestAnimationFrame(tick);
    }).catch(fail);
  }
  function stop(){
    const run=session;if(!run)return;
    session=null;run.off?.();release(run);
  }
  return {start,stop,draw,get live(){return !!session?.live},get clock(){return session?.clock??0},get memory(){return {...renderer.info.memory}},
    // Verification only: hold a chosen instant of the loop.
    seek(t){if(session)session.clock=t}};
}
