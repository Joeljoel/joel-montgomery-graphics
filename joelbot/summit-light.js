import * as T from './vendor/three.module.min.js';

// Only the closed Summit run. Bake the portal mask and the spill from its
// practical lights once into the local surfaces, including the moving film.
// Neither the shadow map nor the camera position determines enclosure.
export function tunnelLight(scene,course,lamps){
  const spans=course.spans.filter(q=>q[2]==='t');
  function shade(s){
    for(const [a,b] of spans)if(s>=a&&s<=b)
      return T.MathUtils.smoothstep(Math.min(s-a,b-s),0,5.4);
    return 0;
  }
  const dye=new T.Color();
  for(const lamp of lamps)lamp.rgb=new T.Color(lamp.c);
  // Short arc-length bins keep the folded helix and open return separate.
  const points=[];
  for(const [a,b] of spans)for(let s=a-4;s<=b+4;s+=.45){
    const q=course.path(s/course.length);
    // The nearest-point radius, cover and each light's longitudinal
    // weight depend only on the authored path and lamps, not a vertex.
    const lights=lamps.filter(l=>Math.abs(s-l.s)<5).map(l=>{
      const along=Math.max(0,Math.abs(l.s-s)-l.len*.46);
      return {l,base:Math.exp(-.58*along*along),reflection:Math.round(255*(.5-.39*Math.cos(l.ang)))};
    });
    points.push({s,x:q.x,y:q.y+.8,z:q.z,cover:shade(s),lights});
  }
  const bins=new Map(),ZCELL=4;
  for(const q of points)for(let i=Math.floor(q.x)-3;i<=Math.floor(q.x)+3;i++){
    if(!bins.has(i))bins.set(i,new Map());
    const row=bins.get(i);
    // Original nearest search only accepts squared distance < 9. Include
    // a conservative margin at every +/-3 boundary and preserve traversal
    // order, including ties, while omitting impossible distant Z bins.
    for(let j=Math.floor((q.z-3.000001)/ZCELL);j<=Math.floor((q.z+3.000001)/ZCELL);j++){
      if(!row.has(j))row.set(j,[]);
      row.get(j).push(q);
    }
  }
  const installed=new WeakSet();
  function hook(mat,key,apply){
    if(installed.has(mat))return;
    installed.add(mat);
    const compile=mat.onBeforeCompile,id=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>id+'-summit-'+key;
    mat.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer);
      apply(shader);
    };
    // All hooks above/below use position-invariant varyings and fragment shading.
    if(compile===T.Material.prototype.onBeforeCompile||compile[Symbol.for('joelbot.occlusionRigid')]===true)mat.onBeforeCompile[Symbol.for('joelbot.occlusionRigid')]=true;
    mat.needsUpdate=true;
  }
  function surface(mesh,kind){
    const g=mesh.geometry,mat=mesh.material;
    if(!g.getAttribute('boreLight')){
      const p=g.attributes.position,light=new Uint8Array(4*p.count);
      const reflection=kind==='film'&&mat.defines?.CHANNEL_WASH?new Uint8Array(p.count):null;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        const nearby=bins.get(Math.floor(x))?.get(Math.floor(z/ZCELL));
        if(!nearby)continue;
        let best=9,q;
        for(const r of nearby){
          const dist=(r.x-x)**2+(r.y-y)**2+(r.z-z)**2;
          if(dist<best){q=r;best=dist}
        }
        if(!q)continue;
        const cover=q.cover;
        if(!cover)continue;
        dye.setRGB(0,0,0);
        let strongest=0;
        for(const {l,base,reflection:reflect} of q.lights){
          const side2=(x-l.p.x)**2+(y-l.p.y)**2+(z-l.p.z)**2;
          const energy=base/(1+1.4*side2);
          if(reflection&&energy>strongest){
            strongest=energy;
            reflection[i]=reflect;
          }
          dye.r+=l.rgb.r*energy;dye.g+=l.rgb.g*energy;dye.b+=l.rgb.b*energy;
        }
        const scale=kind==='film'?3.2:1;
        const at=4*i;light[at]=Math.min(255,255*dye.r*scale);light[at+1]=Math.min(255,255*dye.g*scale);light[at+2]=Math.min(255,255*dye.b*scale);light[at+3]=255*cover;
      }
      if(reflection)g.setAttribute('stripX',new T.BufferAttribute(reflection,1,true));
      g.setAttribute('boreLight',new T.BufferAttribute(light,4,true));
    }
    if(kind==='roof'){
      mesh.castShadow=true;mesh.receiveShadow=true;mat.shadowSide=T.DoubleSide;
    }
    hook(mat,kind,shader=>{
      shader.vertexShader='attribute vec4 boreLight; varying vec4 vBore;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\n vBore=boreLight;');
      const inside=kind==='roof'?'!gl_FrontFacing && ':'';
      if(g.attributes.stripX){
        shader.vertexShader='attribute float stripX; varying float vStripX;\n'+shader.vertexShader
          .replace('#include <begin_vertex>','#include <begin_vertex>\n vStripX=stripX;');
        shader.fragmentShader='varying float vStripX;\n'+shader.fragmentShader;
      }
      const light=g.attributes.stripX?`
        float facet=dot(wave+.62*chop,vec2(.69,.74));
        float dx=vNormalMapUv.x-vStripX+.13*facet;
        float glitter=(.48+.52*smoothstep(-.22,.17,facet))*exp(-92.*dx*dx);
        vec3 interior=vec3(.002,.009,.023)+.026*outgoingLight+vBore.rgb*(.075+.96*glitter);
        interior+=vec3(.055,.145,.24)*froth;
        diffuseColor.a=mix(diffuseColor.a,.65+.27*froth,vBore.a);`:
        kind==='roof'?`vec3 interior=vec3(.002,.004,.018)+.012*outgoingLight+.22*vBore.rgb;`:
        `vec3 interior=diffuseColor.rgb*vec3(.084,.10,.15)+vec3(.003,.008,.018)
           +.022*outgoingLight+vBore.rgb*(.14+.13*diffuseColor.rgb);`;
      shader.fragmentShader='varying vec4 vBore;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        if(${inside}vBore.a>.0){
          ${light}
          outgoingLight=mix(outgoingLight,interior,vBore.a);
        }
        #include <opaque_fragment>`);
    });
  }
  // The pond terrace's back face crosses the closed liner. Mask its interior
  // cross section only, so the lights continue through the underpass.
  function underpass(mat){
    const z=-65;
    const i=points.findIndex((p,i)=>i&&points[i-1].z<z&&p.z>=z&&shade(p.s)===1);
    if(i<1)return;
    const a=points[i-1],b=points[i];
    const dir=new T.Vector3(b.x-a.x,b.y-a.y,b.z-a.z);
    const centre=new T.Vector3(a.x,a.y,a.z).addScaledVector(dir,(z-a.z)/dir.z);
    hook(mat,'crossing',shader=>{
      if(!shader.fragmentShader.includes('varying vec3 vSWorld'))return;
      shader.uniforms.boreCentre={value:centre};
      shader.uniforms.boreAxis={value:dir.normalize()};
      shader.fragmentShader='uniform vec3 boreCentre,boreAxis;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        if(abs(vSWorld.z-boreCentre.z)<.003){
          vec3 rel=vSWorld-boreCentre;
          float along=dot(rel,boreAxis);
          if(dot(rel,rel)-along*along<2.36*2.36)discard;
        }`);
    });
  }
  const tint={value:new T.Vector4()},hero=scene.getObjectByName('Joelbot');
  function bind(m){
    const mat=m.material;
    if(!m.isMesh||(!mat.isMeshStandardMaterial&&!mat.isMeshPhongMaterial))return;
    hook(mat,'rider',shader=>{
      shader.uniforms.uBore=tint;
      shader.fragmentShader='uniform vec4 uBore;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        if(uBore.a>0.){
          float rim=1.-max(0.,dot(normal,normalize(vViewPosition)));
          vec3 shade=diffuseColor.rgb*vec3(.12,.15,.22)+.036*outgoingLight
            +totalEmissiveRadiance+(.033+rim*rim*.75)*uBore.rgb+rim*vec3(.012,.031,.065);
          outgoingLight=mix(outgoingLight,shade,uBore.a);
        }
        #include <opaque_fragment>`);
    });
  }
  let skin;
  function ride(active,s){
    const v=tint.value;
    v.set(0,0,0,0);
    if(!active)return;
    skin??=hero?.getObjectByName('Joelbot asset');
    skin?.traverseVisible(bind);
    v.w=shade(s);
    if(!v.w)return;
    for(const l of lamps){
      const ds=l.s-s;
      if(Math.abs(ds)>5)continue;
      const w=.28*Math.exp(-.46*ds*ds);
      v.x+=w*l.rgb.r;v.y+=w*l.rgb.g;v.z+=w*l.rgb.b;
    }
  }
  return {surface,ride,underpass};
}

// One conformal ribbon batch. Its narrow white filament, saturated surround
// and feathered spill follow the curvature instead of floating in camera space.
export function stripLights(parent,lamps,course){
  const positions=[],uv=[],colors=[],indices=[];
  const centre=new T.Vector3(),up=new T.Vector3(0,1,0),side=new T.Vector3(),axis=new T.Vector3(),top=new T.Vector3();
  const point=s=>course.path(s/course.length);
  for(const lamp of lamps){
    const start=positions.length/3;
    for(let i=0;i<=12;i++){
      const ds=(i/6-1)*(lamp.len*.5+.82),s=lamp.s+ds;
      const q=point(s),r=point(s+.5);
      axis.set(r.x-q.x,r.y-q.y,r.z-q.z).normalize();
      side.crossVectors(axis,up).normalize();top.crossVectors(side,axis);
      for(let j=0;j<=8;j++){
        const x=(j-4)*.25,a=lamp.ang+x/2.22;
        centre.set(q.x,q.y+.8,q.z).addScaledVector(side,2.22*Math.cos(a)).addScaledVector(top,2.22*Math.sin(a));
        positions.push(...centre.toArray());
        uv.push(x,ds,lamp.len*.5);
        colors.push(...lamp.rgb.toArray());
        if(i&&j){const k=start+i*9+j;indices.push(k-10,k-9,k,k-10,k,k-1)}
      }
    }
  }
  const geom=new T.BufferGeometry();
  for(const [key,data] of [['position',positions],['lampCoord',uv],['dye',colors]])
    geom.setAttribute(key,new T.Float32BufferAttribute(data,3));
  geom.setIndex(indices);
  const material=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`attribute vec3 lampCoord,dye;
      varying vec3 vLamp,vTint;
      void main(){vLamp=lampCoord;vTint=dye;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 vLamp,vTint;
      void main(){
        float tip=max(0.,abs(vLamp.y)-vLamp.z);
        float d=length(vec2(vLamp.x,tip));
        float aa=min(.08,fwidth(d));
        float core=1.-smoothstep(.026,.048+aa,d);
        float edge=1.-smoothstep(.073,.096+aa,d);
        float aura=(.69*exp(-4.7*d)+.13*exp(-2.*d))*(1.-smoothstep(.56,.82,d));
        gl_FragColor=vec4(mix(vTint,vec3(1.),.68*core),min(1.,edge+aura));
        #include <colorspace_fragment>
      }`
  });
  const lights=new T.Mesh(geom,material);lights.name='Summit · sealed strip lights';parent.add(lights);
}
