// The service deck is local to the chase station. One fixed-step clock
// drives the live marker, fracture, spray, ice front and camera cuts.
import * as T from './vendor/three.module.min.js';
import {group,part,box,rod,ring,bake} from './models.js?v=0.1314.0-dev';

const {sin,cos,PI}=Math,tau=2*PI;
const smooth=t=>T.MathUtils.smoothstep(t,0,1);
const steel=0x2b4056,edge=0x788ea1,pale=0xcce5e0,blue=0x107ec6,ice=0x58e6ff,gold=0xffbf28;
export function serviceBay(parent,c,sign,custom=null){
  const f=c.end,b=c.boss,h=c.pad.h,line=c.exitZ;
  const deck=group(parent,c.pad.x,h,line),trim=group(deck);
  // Flush catch trays and outer conduit returns. No raised obstacles
  // on the evasion lines, and no arch between the camera and the lock.
  // The campaign arena keeps its fighting floor open: no rails, tank banks or end sill there.
  if(!custom)for(const s of [-1,1]){
    const x=s*4.39;
    box(trim,steel,x,-.48,1.6,.5,1.13,10.8);
    for(const z of [-3.72,-.18,3.34,6.88]){
      box(trim,steel,x,.58,z,.27,1.27,.28);
      box(trim,gold,x,1.2,z,.32,.18,.34);
    }
    for(const y of [.56,1.03])box(trim,y===.56?edge:gold,x,y,1.58,.11,.12,10.7);
    box(trim,steel,x*.89,.013,1.65,.52,.024,10.55);
    for(let j=0;j<47;j++)box(trim,edge,x*.89,.031,-3.49+.22*j,.41,.013,.071);
    box(trim,steel,x*1.12,-.19,.99,.78,.58,6.32);
    rod(trim,blue,x*1.12,.35,.99,.31,6.05).rotation.x=PI*.5;
    for(let i=-2;i<=4;i++)rod(trim,i%2?edge:steel,x*1.12,.35,i,.356,.12).rotation.x=PI*.5;
  }
  for(const z of [-3.6,6.72]){
    box(trim,steel,0,.013,z,8.6,.025,.32);
    for(let i=-11;i<=11;i++)box(trim,gold,i*.37,.032,z,.16,.013,.265).rotation.y=-.39;
  }
  // Safety sill at the actual end of the existing floor.
  if(!custom){
    box(trim,steel,0,.16,6.94,8.86,.36,.18);
    box(trim,gold,0,.36,6.94,8.86,.05,.2);
  }
  const port=group(deck,f.pipeX-c.pad.x,0,f.pipeZ-line),body=group(port);
  box(body,steel,1.91,.038,0,2.74,.074,.81);
  rod(body,blue,2.19,-.27,0,.48,2.63).rotation.z=PI/2;
  for(const dx of [1.43,2.12,2.71])rod(body,edge,dx,-.24,0,.52,.11).rotation.z=PI/2;
  rod(body,steel,0,.045,0,f.port,.09);
  rod(body,edge,0,.1,0,1.15,.072);
  ring(body,ice,0,.143,0,1.18,.048).rotation.x=-PI/2;
  rod(body,0x162739,0,.15,0,.91,.05);
  for(let i=0;i<12;i++)rod(body,steel,1.03*cos(i*PI/6),.155,1.03*sin(i*PI/6),.067,.055);
  const cap=group(port);rod(cap,blue,0,.18,0,.9,.072);
  for(let j=0;j<3;j++)box(cap,pale,0,.223+j*.006,0,1.42,.008,.102).rotation.y=j*PI/3;
  for(let j=0;j<6;j++)for(const s of [-1,1]){
    const u=j*PI/3;
    box(cap,pale,.475*cos(u)-s*.086*sin(u),.248,.475*sin(u)+s*.086*cos(u),.29,.017,.081).rotation.y=-u-s*.77;
  }
  port.scale.y=.38;
  bake(cap);bake(trim);bake(body);
  if(sign){
    const label=sign(deck,'COOLANT',2.33,.47,'#06365c','#c4ffff');
    label.position.set(2.03,.038,2.83);label.rotation.x=-PI/2;
  }

  const target=group(parent);
  target.name='Claw strike';
  function decal(geo,col,opacity,y){
    const m=part(target,geo,new T.MeshBasicMaterial({color:col,opacity,transparent:true,depthWrite:false}),0,y,0);
    // Trim the marker to the real floor along both curbs and the end sill.
    // World XZ has the gallery offset and quarter turn. Clip the
    // campaign footprint in bay coordinates, before the parent transform.
    if(custom){
      m.material.onBeforeCompile=shader=>{
        shader.uniforms.clawCenter={value:target.position};
        shader.vertexShader='varying vec2 localFloor; uniform vec3 clawCenter;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nlocalFloor=clawCenter.xz+vec2(position.x,-position.y);');
        shader.fragmentShader='varying vec2 localFloor;\n'+shader.fragmentShader.replace('#include <color_fragment>',
          '#include <color_fragment>\nif(abs(localFloor.x)>12.0||localFloor.y<145.0||localFloor.y>175.2) discard;');
      };
      m.renderOrder=5;
    }else m.material.onBeforeCompile=shader=>{
      shader.uniforms.limit={value:new T.Vector3(c.pad.x,c.pad.w/2-.19,c.botZ-.14)};
      shader.vertexShader='varying vec2 deckXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ndeckXZ=(modelMatrix*vec4(position,1.)).xz;');
      shader.fragmentShader='varying vec2 deckXZ; uniform vec3 limit;\n'+shader.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\nif(abs(deckXZ.x-limit.x)>limit.y||deckXZ.y>limit.z) discard;');
    };
    m.rotation.x=-PI/2;m.castShadow=m.receiveShadow=false;return m;
  }
  const disc=decal(new T.CircleGeometry(f.radius,48),0xff4725,.27,0);
  const rim=decal(new T.RingGeometry(f.radius-.082,f.radius,60),custom?0xff6019:0xff4421,1,.005);
  const count=decal(new T.RingGeometry(f.radius-.065,f.radius,60),custom?0x65faff:0xffee87,1,.01);
  if(custom){
    decal(new T.RingGeometry(f.radius-.14,f.radius-.09,60),0xffedac,.95,.008);
    count.renderOrder=6;
  }
  for(let j=0;j<4;j++){
    const a=j*PI/2,m=decal(new T.PlaneGeometry(.4,.079),0xffedc9,1,.014);
    m.position.x=cos(a)*1.34;m.position.z=sin(a)*1.34;m.rotation.z=-a;
  }
  const mist=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),
    new T.MeshBasicMaterial({color:0xc6ffff,transparent:true,opacity:.22,depthWrite:false}),48);
  const drops=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshPhongMaterial({color:ice,emissive:0x146ba4}),83);
  const facets=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshPhongMaterial({color:0xabedff,flatShading:true}),80);
  for(const m of [mist,drops,facets]){m.frustumCulled=false;parent.add(m)}
  const dot=new T.Object3D();
  function put(m,x,y,z,w,l,d,rx,rz){
    dot.position.set(x,y,z);dot.scale.set(w,l,d);dot.rotation.set(rx,0,rz);
    dot.updateMatrix();m.setMatrixAt(m.count++,dot.matrix);
  }
  function spray(t){
    for(let i=0;i<82;i++){
      const delay=i*.02,u=(t-delay)/(.6+.05*(i%7));if(u<0||u>1)continue;
      const a=i*2.4,s=sin(u*PI),w=.139*s*(1+.43*cos(a)),q=.27+1.49*u;
      const x=f.pipeX+(b.x-f.pipeX)*u+cos(a)*q,z=f.pipeZ+(b.z+1.45-f.pipeZ)*u+sin(a)*q;
      const y=h+.23+u*(2.3+1.14*cos(i*7))+s*(1.87+.83*sin(i*3));
      put(drops,x,y,z,w,w*4.6,w,-1.3+1.25*cos(u*PI),.33*cos(a));
      if(i%2===0)put(mist,x,y,z,s*.93,s*.84,s*1.03,0,0);
    }
  }
  const frost={value:-1};
  // Clone only this actor's finishes, including the fallback. Preserve
  // independent visor shader and avoid recolouring the two drums.
  const seen=new WeakSet();
  function coat(rig){
    if(!rig||seen.has(rig))return;
    seen.add(rig);
    const copies=new Map();
    rig.traverse(m=>{
      if(!m.isMesh||m.name==='Glass'||m.name==='Boss chase visor'||m.material.map||m.material.isMeshBasicMaterial)return;
      let mat=copies.get(m.material);
      if(!mat){
        mat=m.material.clone();copies.set(m.material,mat);
        mat.customProgramCacheKey=()=>'chase-rime-1';
        mat.onBeforeCompile=shader=>{
          shader.uniforms.front=frost;
          shader.vertexShader='varying vec3 posIce;\n'+shader.vertexShader.replace('#include <begin_vertex>',
            '#include <begin_vertex>\nposIce=(modelMatrix*vec4(position,1.)).xyz;');
          shader.fragmentShader='varying vec3 posIce;uniform float front;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
            #include <color_fragment>
            if(front>=0.){
              vec3 v=posIce*vec3(4.1,5.4,3.9);
              float h=sin(v.x+sin(v.z))+sin(v.y+v.z)+.28*sin(5.*v.x+3.*v.y);
              float edge=posIce.y+.22*h-front;
              float rim=1.-smoothstep(.0,.12,abs(edge));
              vec3 iceTint=mix(vec3(.025,.45,.98),vec3(.61,1.,1.),.46+.19*h);
              diffuseColor.rgb=mix(diffuseColor.rgb,iceTint,.85*(1.-smoothstep(-.32,.14,edge)))+.32*rim;
            }
          `);
        };
      }
      m.material=mat;
    });
  }
  return (root,backup)=>{
    const t=f.time,final=c.state==='freeze'||c.state==='frozen';
    deck.visible=b.z>line-84;
    if(custom){
      port.visible=!custom.loaded;
      custom.burst=final;
    }
    cap.visible=!final;
    target.visible=c.state==='slam'&&f.mark&&t>=0&&t<f.lock+.29;
    if(target.visible){
      const k=smooth(t/f.lock);
      target.position.set(f.x,h+(custom?.loaded&&Math.abs(f.z-f.pipeZ)<2.9?.245:.105),f.z);
      rim.material.opacity=1-smooth((t-f.lock)/.29);
      disc.material.opacity=.23+.17*sin(20*t)**2;
      count.scale.setScalar(1-.87*k);
      if(custom)count.material.opacity=1-smooth((t-f.lock)/.22);
      target.scale.setScalar(1+smooth((t-f.lock)/.29)*.28);
      if(t>=f.lock)disc.material.opacity=.64*(1-smooth((t-f.lock)/.29));
    }
    coat(root.getObjectByName('Crawler asset')||backup);
    // v0.415: the campaign arena floor is at y20; the demo pad (h .24) keeps its exact front.
    frost.value=final?(h>1?h:0)+9*smooth((t-.45)/5.1):-1;
    mist.count=drops.count=facets.count=0;
    if(final){
      if(t<2.7)spray(t);
      // Small glint and three loose ice flecks on the harmless tap.
      if(t>=5.09&&t<5.44){
        const dt=t-5.09;
        for(let i=0;i<3;i++)put(drops,b.x-.66-dt*(2.8-i),h+1.15+(i+2)*dt-9*dt*dt,b.z+7.23-dt*i,.044,.093,.04,i,t*26);
      }
      const grow=smooth((t-.52)/2.47);
      if(grow>0)for(let i=0;i<46;i++){
        const a=i*2.4,w=(.16+.115*sin(i*17))*grow;
        const port=i<14;
        const x=port?f.pipeX+.88*cos(a):b.x+2.71*cos(a);
        const z=port?f.pipeZ+.88*sin(a):b.z+2.06*sin(a);
        put(facets,x,h+.13,z,w,w*(port?1.9:3.92),w,.42*sin(a),-.36*cos(a));
      }
      for(const a of c.arms)for(let i=0;i<10;i++){
        const u=i*2.4,r=i<5?.49:.55;
        const elbow=i<5,w=.14*smooth((t-(elbow?2.46:3.6)-.087*i)/.62);
        if(w>0)put(facets,b.x+(elbow?a.ex:a.x)+cos(u)*r,h+(elbow?a.ey:a.y)-.18,b.z+(elbow?a.ez:a.z)+sin(u)*r,w,w*(2.2+.74*sin(i)),w,.27*sin(u),-.29*cos(u));
      }
    }else if(c.state==='slam'&&f.struck){
      const u=(t-f.lock)/.45;
      if(u<1)for(let i=0;i<16;i++){
        const a=i*2.4,r=.48+u*(.9+.66*sin(i*3)),w=.106*(1-u);
        put(drops,f.x+r*cos(a),h+.12+u*(1-u)*(1.1+.7*cos(a)),f.z+r*sin(a),w,1.6*w,w,a,u);
      }
    }
    drops.material.color.setHex(final?ice:gold);
    for(const m of [mist,drops,facets]){
      m.visible=m.count>0;if(m.visible)m.instanceMatrix.needsUpdate=true;
    }
  };
}

// Live target and hand positions keep the action framed on both rigs.
export function bayCamera(camera,c,p){
  const f=c.end,b=c.boss,t=f.time,h=c.pad.h;
  const portrait=Math.max(1,1.36/camera.aspect);
  const point=(x,y,z)=>new T.Vector3(b.x+x,h+y,b.z+z);
  function shot(from,to,k=1,fit=0){
    from.sub(to).multiplyScalar(fit||portrait).add(to);
    if(c.state==='freeze'&&t<5.58&&!fit)from.x=Math.max(from.x,b.x-3.94);
    const old=camera.quaternion.clone();
    camera.position.lerp(from,k);camera.lookAt(to);
    camera.quaternion.slerp(old,1-k);
  }
  if(c.state==='closing'||c.state==='slam'){
    // Keep the last metre of floor above the keyboard legend on long retreats.
    const z=f.stopZ-b.z,k=smooth((p.z-c.exitZ-1.25)/4.6);
    shot(point(0,8.75+1.1*k,17.88+z+4.54*k),point(0,2.08-.63*k,6.24+z+2.58*k),c.state==='closing'?smooth(c.stateT/.59):1);
  }else if(c.state==='freeze'){
    if(t<1.37)shot(point(-3.39,1.65,10.81),point(.42,2.4,2.61));
    else if(c.pad.works&&t<2.52){
      // Over the claw's shoulder onto his left front quarter: the whole recoil, coolant pipe running away at left.
      const u=(t-1.37)/1.15,tall=1+.17*(portrait-1);
      shot(point(-1.42+.07*u,1.90-.09*u,6.30+.08*u),point(-.56,.83,7.74),1,tall);
    }else if(c.pad.works&&t<3.79){
      // Same side of the line, low and wide: he backs away at right as the claw climbs over him.
      // A tall screen steps back along the open floor instead of scaling the low ray through the deck.
      const u=smooth((t-2.52)/1.27),tall=Math.min(1,(portrait-1)/1.2);
      shot(point(-7.6+.6*u-2.5*tall,1.45-.25*u,8.9-.4*tall),point(-.3,2.95+.25*u,4.9+.4*u+.4*tall),1,1);
    }
    else if(t<2.52)shot(point(.08,1.16,5.14+.51*(t-1.37)),point(-.65,.82,7.65));
    else if(t<3.79)shot(point(-2.78,.71,13.24),point(-.78,4.14,3.28));
    else if(t<5.58){
      const a=c.arms[0],q=smooth((t-3.79)/1.15);
      shot(point(-3.92,3.58-2.04*q,8.03-3.17*q),point(a.x,.72*a.y+.61-1.26*q,a.z+.69*q));
    }else shot(point(-6.4,3.87,13.32),point(0,2.23,3.08),1-smooth((t-6.08)/1.17));
  }
}
