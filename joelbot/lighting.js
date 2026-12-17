import * as T from './vendor/three.module.min.js';

// Keep the sun's real shadow term. Compress the diffuse falloff into broad,
// softly separated bands and add a studio reflection to moulded toy parts.
const lacquer=`
  vec3 eyeDir = normalize(vViewPosition);
  float edge = 1.0 - clamp(dot(eyeDir,normal),0.,1.);
  vec3 ray = reflect(-eyeDir,normal);
  vec3 tint = diffuseColor.rgb;
  float top = smoothstep(-.65,.7,normal.y);
  float rim = smoothstep(.42,.94,edge);
  float window = smoothstep(.90,.96,dot(ray,normalize(vec3(-.56,.8,.34))));
  float strip = smoothstep(.83,.96,dot(ray,normalize(vec3(.83,.21,-.47))));
  outgoingLight += tint * vec3(.20,.17,.12);
  outgoingLight += mix(vec3(.08,.21,.28),vec3(.99,.80,.46),top)*rim*.54;
  outgoingLight += vec3(1.,.97,.82) * (.39*window + .19*strip);
  outgoingLight += vec3(.09,.18,.23)*smoothstep(.52,.98,-ray.y)*.34;
`;
const glass=`
  vec3 V=normalize(vViewPosition);
  vec3 R=reflect(-V,normal);
  float rim=pow(1.-max(0.,dot(normal,V)),3.);
  float shine=smoothstep(.39,.47,R.y-.12*R.x);
  outgoingLight=vec3(.003,.012,.031)+vec3(.016,.059,.095)*smoothstep(-.4,.6,R.y)
    +vec3(.095,.21,.24)*shine+vec3(.22,.5,.66)*rim
    +.21*reflectedLight.directSpecular;
`;
const brass=`
  vec3 reflected = reflect(-normalize(vViewPosition),normal);
  float phase=4.3*reflected.y+1.2*reflected.x;
  float glint=mix(.34,smoothstep(.04,.94,sin(phase)),1.-smoothstep(.32,1.8,fwidth(phase)));
  outgoingLight = mix(outgoingLight,vec3(.97,.38,.013),.27)
    +vec3(.59,.42,.15)*glint + vec3(.28,.15,.02)*max(0.,reflected.y);
`;

export function finish(material,kind){
  const code={lacquer,glass,brass}[kind];
  material.customProgramCacheKey=()=>'poolside-'+kind;
  material.onBeforeCompile=shader=>{
    const light=T.ShaderChunk.lights_phong_pars_fragment.replace(
      'vec3 irradiance = dotNL * directLight.color;',
      `float band=.55*smoothstep(.02,.16,dotNL)+.45*smoothstep(.51,.73,dotNL);
       vec3 irradiance = mix(dotNL,band,.58)*directLight.color;`);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <lights_phong_pars_fragment>',light)
      .replace('#include <opaque_fragment>',code+'\n#include <opaque_fragment>');
  };
}
// Three r160 has no built-in edge fade. Feather the last 12% of the
// tracking sun map on receivers, without changing point/spot light code.
// Match its exact directional lookup once and leave other revisions alone.
function featherSun(){
  const chunks=T.ShaderChunk;
  const lookup='getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] )';
  const direct='? '+lookup;
  if(!chunks.lights_fragment_begin.includes(direct))return;
  chunks.lights_fragment_begin=chunks.lights_fragment_begin.replace(direct,
    `? mix( ${lookup}, 1.0,
      smoothstep(0.44, 0.5, max(abs(vDirectionalShadowCoord[ i ].x - 0.5), abs(vDirectionalShadowCoord[ i ].y - 0.5))) )`);
}
export function lightPark(scene){
  featherSun();
  const sun=new T.DirectionalLight(0xffeac5,2.28);
  const fill=new T.HemisphereLight(0xe4f5ff,0xb5d6ff,1.83);
  const bounce=new T.DirectionalLight(0x93eaff,.48);
  bounce.position.set(5,2,-6);
  scene.add(fill,sun,sun.target,bounce);
  sun.castShadow=true;
  // One PCF map on both profiles. Keep a smaller caster footprint on touch.
  const half=globalThis.matchMedia?.('(pointer:coarse),(max-width:720px)').matches?16.5:18;
  // A 27-unit-high flume sits ~33 units up the sun ray from its
  // shadow. Include the whole overhead park even at the edge of the
  // map. Only extend towards the sun, keeping 34 units below the target.
  const upstream=72,near=.5,far=upstream+34;
  Object.assign(sun.shadow.camera,{left:-half,right:half,top:half,bottom:-half,near,far});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1536,1536);
  // Depth bias is normalized. Preserve the previous world-space offset.
  sun.shadow.normalBias=.012;
  sun.shadow.bias=-.00019*63.5/(far-near);
  // Anchor the shadow map to whole texels as the camera tracks the player.
  const direction=new T.Vector3(-10,17,6).setLength(upstream);
  const right=new T.Vector3().crossVectors(sun.up,direction).normalize();
  const up=new T.Vector3().crossVectors(direction,right).normalize();
  const unit=2*half/sun.shadow.mapSize.x;
  return player=>{
    const center=sun.target.position.copy(player);
    for(const axis of [right,up]){
      const d=center.dot(axis);
      center.addScaledVector(axis,Math.round(d/unit)*unit-d);
    }
    sun.position.copy(center).add(direction);
  };
}

// A contact patch stays directly below a moving character, even in shade.
// Clip the feathered edge to the receiving deck.
export function contact(scene){
  const mat=new T.ShaderMaterial({
    uniforms:{halfSize:{value:new T.Vector2()},offset:{value:new T.Vector2()},alpha:{value:1}},
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 v;void main(){
      v=position.xy;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 v;uniform vec2 halfSize,offset;uniform float alpha;
    void main(){
      if(any(greaterThan(abs(offset+vec2(v.x,-v.y)),halfSize)))discard;
      float falloff=1.-smoothstep(.04,.57,length(v));
      gl_FragColor=vec4(.018,.095,.24,alpha*falloff*falloff);
    }`
  });
  const patch=new T.Mesh(new T.PlaneGeometry(1.16,1.16),mat);
  patch.rotation.x=-Math.PI/2;scene.add(patch);
  return (x,y,z,b)=>{
    patch.visible=!!b&&y-b.h<1.7;
    if(!patch.visible)return;
    patch.position.set(x,b.h+.026,z);
    mat.uniforms.halfSize.value.set(b.w/2,b.d/2);
    mat.uniforms.offset.value.set(x-b.x,z-b.z);
    mat.uniforms.alpha.value=.54/(1+4*Math.max(0,y-b.h));
  };
}

export function lagoon(mat,time){
  mat.onBeforeCompile=shader=>{
    shader.uniforms.tide=time;
    shader.vertexShader='varying vec2 seaPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n seaPoint=position.xy;');
    shader.fragmentShader='varying vec2 seaPoint; uniform float tide;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=seaPoint;
      float a=sin(p.x*.83+p.y*.42+tide*.52)+cos(p.y*1.8-tide*.6);
      float b=sin(p.x*2.3-p.y*5.7+tide)+sin(p.y*7.3+tide*.8+a);
      float foam=smoothstep(1.55,1.92,b)*smoothstep(.25,1.5,a);
      float sparkle=smoothstep(1.4,1.94,b)*smoothstep(.65,1.,sin(p.y*31.+a+tide));
      outgoingLight=mix(vec3(.007,.28,.59),vec3(.014,.73,.75),.53+.105*a+.03*b);
      outgoingLight+=vec3(.47,.71,.74)*(foam*.43+sparkle*.75)*(1.-smoothstep(18.,60.,length(vViewPosition)));
      #include <opaque_fragment>
    `);
  };
}

// Project two crossing ripple fields in world space, so the moving light
// wraps continuously over the pool corners and the underside of the bridge.
export function poolLight(material,time){
  material.customProgramCacheKey=()=>'poolside-caustics';
  material.onBeforeCompile=shader=>{
    shader.uniforms.tide=time;
    shader.vertexShader='varying vec3 poolPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n poolPoint=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader='varying vec3 poolPoint; uniform float tide;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=poolPoint.xz*2.45+poolPoint.y*vec2(1.28,2.16);
      vec2 warp=sin(p.yx*1.21+tide*.92)+.5*cos(p*1.66-tide*1.25);
      vec2 wave=sin(p+warp+tide*.45);
      float band=pow(1.-min(1.,abs(wave.x+wave.y)),5.);
      float fade=(1.-smoothstep(.0,2.65,poolPoint.y))*
        (1.-smoothstep(14.,32.,length(vViewPosition)));
      outgoingLight+=vec3(.08,.44,.48)*fade*(.12+.48*band);
      #include <opaque_fragment>
    `);
  };
}
