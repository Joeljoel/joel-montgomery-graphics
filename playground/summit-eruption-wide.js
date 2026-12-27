// Wide arena only. All trajectories are sampled from cinematic time.
// Positions here are local to the Warden's foot, including the pressure jet.
import * as T from './vendor/three.module.min.js';
const {sin,cos,PI}=Math,full=2*PI;
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>(x=clamp(x),x*x*(3-2*x));
const noise=i=>{const v=sin(i*41.317+3)*1749.53;return v-Math.floor(v)};

// A turbulent central column with a rolling crown and individual sheets
// breaking out above the opening. One indexed surface for all streams.
// Reuse the flowing streaks from the actual hydraulic cannon.
function fountain(root,flow){
  const uv=[],index=[],streams=[];
  function stream(rows,sides,i){
    const start=uv.length/2;
    for(let j=0;j<=rows;j++)for(let k=0;k<=sides;k++){
      const a=uv.length/2;
      uv.push((i?1:3)*k/sides,(i?1.28:2.47)*j/rows+i*.29);
      if(j&&k)index.push(a-sides-2,a-1,a,a-sides-2,a,a-sides-1);
    }
    streams.push({start,rows,sides,i,angle:i*2.4,height:7+noise(i)*11,reach:2.2+noise(i+7)*4.65});
  }
  stream(32,48,0);
  for(let i=1;i<=13;i++)stream(16,7,i);
  const geo=new T.BufferGeometry(),buffer=()=>new T.BufferAttribute(new Float32Array(uv.length/2*3),3).setUsage(T.DynamicDrawUsage);
  const pos=buffer(),tint=buffer();
  geo.setAttribute('position',pos);geo.setAttribute('color',tint);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index);
  const skin=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,map:flow,side:T.DoubleSide}));
  skin.name='Summit pressure column and curling jets';skin.frustumCulled=false;root.add(skin);
  return (age,tank,main,final)=>{
    const t=age-.074;
    skin.visible=t>0&&final<1.74;
    if(!skin.visible)return;
    // Keep pressure on screen right through the turn. The last surge
    // overtakes the older column from below and opens into a white fan.
    const fade=1-ease((final-.69)/1.05);
    const swell=ease(tank/.39)+.8*ease(main/.42),surge=ease(final/.34);
    const head=(21+5.2*swell+14*surge+1.09*sin(5*t)+.52*sin(11*t))*fade;
    const rise=Math.min(head,56*t-26*Math.min(.8,t)**2);
    for(const {start,rows,sides,i,angle,height,reach} of streams){
      const a=angle+.09*sin(t*3+i),dx=cos(a),dz=sin(a);
      const grow=ease((t-.17-.07*noise(i))/.48)*fade;
      for(let j=0;j<=rows;j++){
        const u=j/rows;
        let x=0,y=0,z=0,r=0;
        if(!i){
          y=u*rise;
          const crown=ease((y-7)/15),roll=ease((final-y*.006)/.19);
          x=.45*sin(y*.46-t*4)*u+.79*crown*sin(t*3);
          z=(.72+swell)*ease(y/9)+.27*sin(y*.49-t*4.9);
          r=(1.37+.61*(1-ease(y/6))+.26*sin(y*.8-t*9)+2.35*crown+
            .69*swell+roll*(2.55+2.1*crown))*fade*ease(t/.14);
          r*=1-ease((u-.91)/.09);
        }else{
          // Alternating high crests and lower curling fans. The lower
          // ones reach across the fire with a distinct blue silhouette.
          const low=i%2,roll=ease((final-.11*u-.07*noise(i))/.24);
          const d=(.78+reach*(1+.23*swell)*u*u+roll*(low?10:6)*u)*grow;
          const base=(7.36-low*(2*swell+1.5*roll))*fade;
          y=Math.min(rise,base+height*grow*(1+.17*swell+.48*roll)*(low?.68:1)*(2.84*u-2.14*u*u));
          x=dx*d;z=(.65+swell)*fade+dz*d;
          r=(.66+.24*swell+roll*1.32+.21*sin(24*u-t*12+i))*(1-u**3)*grow;
        }
        for(let k=0;k<=sides;k++){
          const at=start+j*(sides+1)+k,b=full*k/sides;
          const ridge=.5+.5*sin(9*b+1.35*sin(u*9-8*t)+sin(b*5+u*7-t*4));
          const amp=1+.19*sin(5*b+u*6-3*t)+.19*ridge+.08*sin(b*15+u*18-10*t);
          const rr=r*amp,crest=i?0:ease((u-.61)/.39)*ease((t-.18)/.23);
          const yy=y+crest*(1.26*sin(4*b+t*3)+1.46*sin(7*b-t*3.2)+.32*sin(16*b+9*t))*(1-ease((u-.96)/.04));
          pos.setXYZ(at,x+cos(b)*rr,yy,z+sin(b)*rr*(i?.78:1));
          const light=clamp(.24*ridge+.59*ridge**6+.85*ease((u-.58)/.39)+.18*cos(b+2));
          tint.setXYZ(at,.41+light*2.2,1.02+light*.68,1.32+light*.24);
        }
      }
    }
    pos.needsUpdate=tint.needsUpdate=true;
  };
}

// Freeze the *visible* assemblies at the handoff, including visor, digits,
// hoses, console and splash rail. The rig keeps sole ownership of its
// buffers and paint. An already severed elbow can't reappear in this pass.
function wreckage(root,rig,c){
  // delay, sideways / up / downstage velocity, angular velocity
  const flight={
    Neck:[.055,-4.7,6.5,8.4,4.2],Core:[0,2.4,5.4,8,8],
    Torso:[.095,-7.2,6.8,3.9,-3.6],Bellows:[.13,4.2,7.4,5.8,6.4],
    Pauldron_R:[0,-7.95,7.1,-.18,8.5],Pauldron_L:[.015,8.3,6,3.9,-7],
    Shoulder_R:[.05,-6.6,6.8,.9,-5.2],Shoulder_L:[.07,6.1,5,2.4,6.5],
    Wrist_R:[.03,-6.7,5.1,3.7,5.7],
    Tank_R:[.085,-8.48,6.3,6.1,4.1],Tank_L:[.11,6.8,7.6,1.2,-4.8],
    Ram_R:[.17,-4.7,6.4,5,-7],Ram_L:[.135,6.5,7.3,4.6,6],
    Flex_R:[.09,-6.2,4.5,1,6],Flex_L:[.12,3.8,4.4,3,8],
    Valve:[.075,2.8,5.9,6,9],Yaw:[.165,-1.2,6.8,4,4],
    'Summit Warden stand-in':[.04,-5.4,6.9,4.8,-4]
  };
  const debris=new T.Group(),pieces=[],inv=new T.Matrix4(),v=new T.Vector3(),bounds=new T.Box3();
  debris.name='Warden flying assemblies';root.add(debris);
  function capture(){
    const station=rig.root.parent,byName=new Map();
    station.updateWorldMatrix(true,true);inv.copy(root.matrixWorld).invert();
    function collect(src){
      if(!src.isMesh)return;
      let pivot=src;
      while(pivot!==station&&!Object.hasOwn(flight,pivot.name))pivot=pivot.parent;
      const name=pivot===station?'Footing':pivot.name;
      let part=byName.get(name);
      if(!part){
        const mount=new T.Group();mount.name='Warden wreckage · '+name;
        debris.add(mount);
        part={name,mount,centre:new T.Vector3(),box:new T.Box3(),path:flight[name]};
        byName.set(name,part);pieces.push(part);
      }
      const m=new T.Mesh(src.geometry,src.material);
      m.name=src.name;m.matrixAutoUpdate=false;
      m.matrix.multiplyMatrices(inv,src.matrixWorld);
      if(!src.geometry.boundingBox)src.geometry.computeBoundingBox();
      part.box.union(bounds.copy(src.geometry.boundingBox).applyMatrix4(m.matrix));
      part.mount.add(m);
    }
    // station.visible may already have been culled on a skipped frame.
    for(const child of station.children)child.traverseVisible(collect);
    for(const [i,part] of pieces.entries()){
      const {name,box,mount,centre,path}=part;
      box.getCenter(centre);
      for(const m of mount.children){
        const a=m.matrix.elements;a[12]-=centre.x;a[13]-=centre.y;a[14]-=centre.z;
      }
      if(!path)continue;
      const spin=path[4],vy=path[2];
      part.axis=new T.Vector3(.4+sin(i*5),.45*cos(i),cos(i*5)).normalize();
      // Pick a landing rotation, measure its underside from the actual
      // transformed vertices once, then solve the arc to that contact.
      const fall=(vy+Math.sqrt(vy*vy+32*centre.y))/16;
      part.turn=spin*fall;
      mount.quaternion.setFromAxisAngle(part.axis,part.turn);
      let y=0;
      for(const m of mount.children){
        const {attributes:{position},index}=m.geometry;
        for(let j=0;j<(index?.count??position.count);j++){
          v.fromBufferAttribute(position,index?index.getX(j):j).applyMatrix4(m.matrix).applyQuaternion(mount.quaternion);
          y=Math.min(y,v.y);
        }
      }
      part.floor=.002-y;
      const impact=c.partLand.find(e=>e.piece===name);
      part.contact=impact?impact.at-c.blastAt-path[0]:fall;
      part.lift=8*part.contact+(part.floor-centre.y)/part.contact;
    }
  }
  return age=>{
    if(age<0){debris.clear();pieces.length=0;return}
    if(!pieces.length)capture();
    for(const {mount,centre,path,axis,contact,turn,floor,lift} of pieces){
      mount.position.copy(centre);
      if(!path){
        // The base buckles under the jet and leaves a low broken skirt.
        mount.position.y-=1.35*ease((age-.065)/.57);
        continue;
      }
      const [delay,vx,,vz]=path,t=Math.max(0,age-delay),u=Math.min(t,contact);
      const after=t-u,skid=u+.13*(1-Math.exp(-after*5));
      mount.position.x+=vx*skid;mount.position.z+=vz*skid;
      mount.position.y=after>0?floor+Math.max(0,after*(2.55-8*after)):centre.y+u*(lift-8*u);
      mount.quaternion.setFromAxisAngle(axis,turn*u/contact);
    }
  };
}

export function eruption(parent,w,rig,flow){
  const root=new T.Group(),B=w.boss,stage=w.finaleStaging;
  root.name='Warden boiler rupture';parent.add(root);root.position.copy(B);
  const jet=fountain(root,flow),wreck=wreckage(root,rig,w.cinematic);
  const batches=[],m=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3();
  const up=new T.Vector3(0,1,0),dir=new T.Vector3(),color=new T.Color();
  function pool(name,n,geo,mat){
    const mesh=new T.InstancedMesh(geo,mat,n);
    mesh.name=name;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    batches.push(mesh);root.add(mesh);
    return (x,y,z,r,l,rgb,vx=0,vy=1,vz=0)=>{
      if(!(r>0&&l>0)||mesh.count>=n)return;
      q.setFromUnitVectors(up,dir.set(vx,vy,vz).normalize());
      mesh.setMatrixAt(mesh.count,m.compose(p.set(x,y,z),q,scale.set(r,l,r)));
      mesh.setColorAt(mesh.count++,rgb.isColor?rgb:color.setHex(rgb));
    };
  }
  const round=new T.IcosahedronGeometry(1,1);
  const white=pool('Aerated crest and rain',224,round,new T.MeshBasicMaterial());
  const sparks=pool('Pressure streaks',144,new T.OctahedronGeometry(1),new T.MeshBasicMaterial());
  const flakes=pool('Enamel chips',68,new T.OctahedronGeometry(1),new T.MeshPhongMaterial({flatShading:true,shininess:54}));
  const cloud=new T.SphereGeometry(1,16,10),a=cloud.attributes.position;
  for(let i=0;i<a.count;i++){
    p.fromBufferAttribute(a,i);
    p.multiplyScalar(1+.086*sin(5*p.y+4*p.z)*cos(6*p.x-3*p.y)+.04*sin(11*p.x+p.z));
    a.setXYZ(i,p.x,p.y,p.z);
  }
  cloud.computeVertexNormals();
  // One small repeating noise table. R and G hold neighbouring depth
  // slices so each octave costs one bilinear lookup. Both plumes sample
  // in station space, with the same hot currents rising through the soot.
  const table=new Uint8Array(64*64*4),clock={value:0};
  for(let i=0;i<4096;i++){
    table[4*i]=255*noise(i);
    table[4*i+1]=255*noise(((i+17)&63)+64*(((i>>6)+23)&63));
  }
  const eddies=new T.DataTexture(table,64,64);
  eddies.minFilter=eddies.magFilter=T.LinearFilter;
  eddies.wrapS=eddies.wrapT=T.RepeatWrapping;eddies.needsUpdate=true;
  function cloudPaint(steam){
    const paint=new T.MeshBasicMaterial({transparent:true,depthWrite:false});
    paint.customProgramCacheKey=()=>steam?'summit-exhaust-2':'summit-ignition-2';
    paint.onBeforeCompile=s=>{
      s.uniforms.eddies={value:eddies};s.uniforms.burnTime=clock;
      s.vertexShader='varying vec4 plume;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        plume.xyz=(instanceMatrix*vec4(transformed,1.)).xyz;
        plume.w=normalize(normalMatrix*mat3(instanceMatrix)*position).z;
      `);
      s.fragmentShader=`
        varying vec4 plume;
        uniform sampler2D eddies;
        uniform float burnTime;
        float currentAt(vec3 p){
          vec3 cell=floor(p),u=fract(p);
          u=u*u*(3.-2.*u);
          vec2 uv=cell.xy+cell.z*vec2(17.,23.)+u.xy+.5;
          vec2 pair=texture2D(eddies,uv/64.).rg;
          return mix(pair.x,pair.y,u.z);
        }
      `+s.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 flow=plume.xyz*vec3(1.1,.72,1.1)-vec3(.19,2.68,.35)*burnTime;
        float turbulence=.54*currentAt(flow)+.30*currentAt(flow*2.1-burnTime)+.16*currentAt(flow*4.3);
        float heat=.67*plume.w+1.52*(turbulence-.5);
        float veil=smoothstep(.02,.41,plume.w)*smoothstep(.065,.47,heat);
        ${steam?`
          diffuseColor.a*=.42*veil;
          outgoingLight*=vec3(1.15,.90,.92)*(.49+.74*turbulence);
        `:`
          diffuseColor.a*=veil;
          vec3 amber=mix(vec3(.65,.014,.002),vec3(1.24,.16,.007),smoothstep(.13,.58,heat));
          outgoingLight=mix(amber,outgoingLight,smoothstep(.45,.85,heat));
          outgoingLight+=vec3(.5,.4,.62)*smoothstep(.83,1.,heat);
        `}
        #include <opaque_fragment>
      `);
    };
    return paint;
  }
  const smoke=pool('Rolling exhaust',38,cloud,cloudPaint(true));
  const flame=pool('Expanding ignition front',56,cloud,cloudPaint(false));
  const wave=new T.Mesh(new T.RingGeometry(.926,1,72),new T.MeshBasicMaterial({color:0xffdb90,transparent:true,depthWrite:false,side:T.DoubleSide}));
  wave.rotation.x=-PI/2;wave.position.y=.14;root.add(wave);
  const art=document.createElement('canvas');art.width=art.height=128;
  const ctx=art.getContext('2d'),glow=ctx.createRadialGradient(64,64,1,64,64,63);
  glow.addColorStop(0,'#fffecd');glow.addColorStop(.28,'rgba(255,211,83,.82)');
  glow.addColorStop(.62,'rgba(255,110,26,.37)');glow.addColorStop(1,'rgba(255,60,0,0)');
  ctx.fillStyle=glow;ctx.fillRect(0,0,128,128);
  const tex=new T.CanvasTexture(art);tex.colorSpace=T.SRGBColorSpace;
  const flash=new T.Sprite(new T.SpriteMaterial({map:tex,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
  flash.renderOrder=8;root.add(flash);

  function spray(t,final){
    // A short packet leaves the hole with each crest. Stretch the drops
    // along their actual velocity; trade long streaks for beads at the apex.
    if(t<=0)return;
    for(let i=0;i<224;i++){
      // The first 104 streams run until the surge. Reuse the other
      // slots only after their early packet has already fallen away.
      const peak=i>=104&&final>=0;
      const span=t-final-(i<104?0:1.55);
      const u=peak?final-noise(i)*.51:t-noise(i)*Math.max(0,span);
      if(u<0||u>1.55)continue;
      const a=i*2.4,s=(peak?13:3)+10*noise(i+5),v=(peak?6:11)+18*noise(i+31);
      const d=1.12+s*u,y=(peak?4:9.36)+v*u-10.7*u*u;
      const r=(.048+.17*noise(i+59))*(peak?1.55:1)*(1-ease((u-1.05)/.5));
      if(y>0)white(cos(a)*d,y,1+sin(a)*d,r,r*(1+.13*Math.abs(v-21.4*u)),i%3?0xf1ffff:0x96e4ff,cos(a)*s,v-21.4*u,sin(a)*s);
    }
  }
  const palette=[0xffb52d,0x16354d,0x90abbc,0xf8edd8,0x168fa8];
  function breakUp(x,y,z,t,count,size){
    if(t<0||t>1.6)return;
    for(let i=0;i<count;i++){
      const a=i*2.4,v=(3.3+9*noise(i))*size,d=t*v,s=(.07+.27*noise(i+7))*size*(1-ease((t-1.15)/.44));
      const h=y+t*(2.63+noise(i+21)*5.24)-8.9*t*t;
      if(h>.05)flakes(x+cos(a)*d,h,z+sin(a)*d,s,s*1.84,palette[i%5],sin(t*9+a),cos(t*8+i),sin(t*5));
    }
  }
  // Positions are station-local. The two side failures run under opposite
  // slopes before the dive opens a much larger, higher front around the jet.
  const beats=[
    {id:'blastAt',x:0,y:3.6,z:-.8,size:.64,count:10},
    {id:'chain1',x:0,y:9.6,z:.75,size:.89,count:12},
    {id:'chain2',x:2.55,y:3.5,z:-.7,size:1.14,count:15},
    {id:'chain3',x:-3.9,y:2.7,z:2.2,size:1.32,count:18},
    {id:'climax',x:-2.6,y:2.7,z:2.4,size:3.4,count:32}
  ];
  function ignition(t,{x:cx,y:cy,z:cz,size,count},index){
    if(t<0||t>1.92)return;
    const peak=index===4;
    for(let i=0;i<count;i++){
      const seed=i+index*47,u=t-.19*noise(seed+31);
      if(u<0)continue;
      const a=seed*2.4;
      const side=(i%2?1:-1)*(.97+.16*cos(a)),depth=.12+.65*sin(a);
      const dx=peak?.54*side-.84*depth:cos(a),dz=peak?.84*side+.54*depth:sin(a);
      const d=(2.68+2.25*noise(seed))*(1-Math.exp(-u*(peak?9:6)))*size;
      // Staggered low and high lobes, lifted onto the outer shoulders of
      // the plume. Keep a clear blue channel down the centre at the peak.
      const x=cx+dx*d,z=cz+dz*d,y=cy+size*(.45+1.81*noise(seed+9)+u*(1.44+3.7*noise(seed+24)));
      const tail=1-ease((u-.29)/.57);
      const r=size*(1.19+1.36*noise(seed+41))*(.23+.84*ease(u/.21))*tail;
      if(r>0)flame(x,y,z,r,r*(1+.65*noise(seed)),color.setRGB(1.83,1.19-.96*ease(u/.79),.07+.39*noise(seed)*(1-clamp(u*2))),dx*.64,1,dz*.64);
      if(i%2===0&&u>.26){
        const rad=size*(1.12+1.38*noise(seed+26))*ease((u-.26)/.45)*(1-ease((t-.76)/1.16));
        const k=.12+.15*noise(seed+66)+.34*ease(u/1.7);
        smoke(x+dx*u*size,y+u,z+dz*u*size,rad,rad*1.34,color.setRGB(k+.28*(1-ease(u)),k,k*1.1),dx*.67,1,dz*.67);
      }
    }
    for(let i=0;i<count*2;i++){
      const u=t-.14*noise(i);
      if(u<0||u>.84)continue;
      const a=i*2.4+index,v=(6+10*noise(i+13))*Math.min(1.68,size),vy=(1+10*noise(i+44))*size;
      const tail=1-ease((u-.32)/.52),d=v*u,h=cy+(vy-9*u)*u;
      if(h>0)sparks(cx+cos(a)*d,h,cz+sin(a)*d,(peak?.105:.065)*tail,
        (.45+.63*noise(i))*tail*size,i%3?0xffc64a:0xffffdd,v*cos(a),vy-18*u,v*sin(a));
    }
    if(index>4)return;
    if(t<.48){
      flash.position.set(cx,cy,cz+1);
      flash.scale.setScalar(size*(9+12*ease(t/.48)));
      flash.material.opacity=(peak?1:.82)*(1-ease(t/.48));
      flash.visible=true;
    }
    if(t<.62){
      wave.visible=true;
      wave.position.set(cx,index===1?cy+t*5:.15,cz);
      wave.scale.setScalar(1+size*t*(peak?11:17));
      wave.material.opacity=.67*(1-ease(t/.62));
    }
  }
  let launched=false,lastSpark=-1;
  function reset(){
    root.visible=launched=false;lastSpark=-1;wreck(-1);
  }
  reset();
  function update(t,core,takeoff,burst,spark){
    const c=w.cinematic,at=c.burstAt,age=t-c.blastAt,final=t-at.climax;
    clock.value=age;
    root.visible=final<1.92;
    if(!root.visible)return;
    for(const b of batches)b.count=0;
    const local=v=>p.copy(v).sub(B);
    if(takeoff){local(takeoff);breakUp(p.x,p.y,p.z,t-stage.eject,16,.37)}
    local(core);
    if(t<.75)breakUp(p.x,p.y,p.z,t,18,.48);
    const alarm=clamp((t-stage.alarm)/(c.blastAt-stage.alarm));
    flash.visible=alarm>0||t<.25;
    wave.visible=false;
    if(age<0){
      // Two small relief ports blow as he turns away. Keep the body and
      // canopy intact until the normal rupture. Neither owns the main flash.
      ignition(t-at.leftPop,{x:-2.02,y:1.62,z:1.58,size:.195,count:6},5);
      ignition(t-at.rightPop,{x:1.86,y:2.44,z:1.05,size:.245,count:7},6);
      local(core);
      flash.position.copy(p);flash.position.z+=.39;
      flash.scale.setScalar(t<.25?3.25:1.3+alarm*3.94);
      flash.material.opacity=t<.25?1-ease(t/.25):(.17+.58*alarm)*(.74+.26*sin(46*t));
      const frame=Math.floor(t*45);
      if(alarm&&frame!==lastSpark){
        lastSpark=frame;
        spark(core.x+sin(t*31),core.y+sin(t*16),core.z);
      }
    }else{
      if(!launched){
        launched=true;root.updateWorldMatrix(true,false);
        burst(B.x,B.y+3.4,B.z,36,8);
      }
      wreck(age);breakUp(0,3.3,0,age,48,1);
      flash.visible=false;
      for(let i=0;i<beats.length;i++)ignition(t-at[beats[i].id],beats[i],i);
      breakUp(0,9,.9,t-at.roofPunch,20,1.13);
      breakUp(-1,6,1.4,final,56,1.62);
      spray(t-at.roofPunch,final);
    }
    jet(age,t-at.chain2,t-at.chain3,final);
    for(const b of batches){
      b.visible=b.count>0;
      if(b.visible){b.instanceMatrix.needsUpdate=true;b.instanceColor.needsUpdate=true}
    }
  }
  return {reset,update};
}
