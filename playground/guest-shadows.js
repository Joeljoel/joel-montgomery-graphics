import {uploadGuestPrefix} from './guest-upload.js?v=0.788.0-dev';
import * as T from './vendor/three.module.min.js';
import {sunDirection} from './lighting.js?v=0.1611.0-dev';

// A single receiver batch. Project a coarse guest (helmet, torso, boots)
// down the sun ray. Only admit footprints supported by one dry walk surface.
export function guestShadows(parent,d,capacity){
  if(!d.platforms)return;
  const floors=d.platforms.filter(b=>/^(hub|palm|terrace|meadow|trail|path|canopyFloor|canopyDeck)$/.test(b.kind));
  const dx=-sunDirection.x/sunDirection.y,dz=-sunDirection.z/sunDirection.y;
  const geo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const data=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('shape',data);
  const mat=new T.ShadowMaterial({color:0x132645,depthWrite:false,transparent:true});
  mat.customProgramCacheKey=()=>'guest-project-1';
  mat.onBeforeCompile=s=>{
    s.uniforms.ray={value:new T.Vector2(dx,dz)};
    const common='varying vec4 guestShape; varying vec2 plane; uniform vec2 ray;\n';
    s.vertexShader=common+'attribute vec4 shape;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      plane=position.xz*2.+ray*.55;
      transformed.xz=plane;
      guestShape=shape;
    `);
    s.fragmentShader=common+s.fragmentShader.replace('void main() {',`
      float guestBox(vec2 p,vec2 radius){
        vec2 q=abs(p)-radius;
        return length(max(q,vec2(0.)))+min(max(q.x,q.y),0.);
      }
      void main() {
    `).replace('gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );',`
      // Project the same reduced volumes on either side of the mesh LOD.
      float seat=guestShape.z;
      mat2 local=mat2(guestShape.x,guestShape.y,-guestShape.y,guestShape.x);
      vec2 head=local*(plane-ray*(.96-.31*seat));
      vec2 body=local*(plane-ray*(.46-.24*seat));
      vec2 foot=local*(plane-ray*.12);
      float edge=min(guestBox(head,vec2(.235,.18))-.115,
                     guestBox(body,vec2(.22,.13))-.095);
      edge=min(edge,guestBox(vec2(abs(foot.x)-.11,foot.y-.04-.19*seat),vec2(.061,.10))-.042);
      float coverage=1.-smoothstep(-.10,.095,edge);
      if(coverage<=0.)discard;
      float light=1.;
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
        vec2 edgeNear=abs(vDirectionalShadowCoord[0].xy-.5);
        float blend=smoothstep(.44,.5,max(edgeNear.x,edgeNear.y));
        float nearby=1.,scenery=1.;
        if(blend<1.){
          DirectionalLightShadow a=directionalLightShadows[0];
          nearby=getShadow(directionalShadowMap[0],a.shadowMapSize,a.shadowBias,a.shadowRadius,vDirectionalShadowCoord[0]);
        }
        #if NUM_DIR_LIGHT_SHADOWS > 1 && (!defined(PARK_FIXED) || NUM_DIR_LIGHT_SHADOWS == 3)
          if(blend>0.){
            DirectionalLightShadow b=directionalLightShadows[1];
            scenery=getShadow(directionalShadowMap[1],b.shadowMapSize,b.shadowBias,b.shadowRadius,vDirectionalShadowCoord[1]);
          }
        #endif
        light=mix(nearby,scenery,blend);
        // As the real caster fades at the edge of the dynamic frustum,
        // fill only its missing fraction. Never stack two full shadows.
        if(guestShape.w<0.)light=blend*scenery;
        #ifdef PARK_FIXED
          // A projected guest fills only the unblocked fraction of sunlight.
          light=min(light,parkVisibility());
        #endif
      #endif
      gl_FragColor=vec4(color,coverage*light*abs(guestShape.w));
    `);
  };
  const batch=new T.InstancedMesh(geo,mat,capacity);
  batch.name='Guest sun projections';batch.frustumCulled=false;batch.count=0;
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
  parent.add(batch);
  const M=new T.Matrix4(),p=new T.Vector3();
  function dry(b,x,y,z){
    if(Math.abs(x-b.x)>b.w/2||Math.abs(z-b.z)>b.d/2||b.contains&&!b.contains(x,z))return false;
    if(b.topAt&&Math.abs(b.topAt(x,z)-y)>.012)return false;
    const water=d.waterAt?.(p.set(x,y,z));
    return !water||water.surface<y-.04;
  }
  function add(f,casting){
    const {x,y,z,h,kid,seat,dist}=f.shadow,X=x+parent.position.x;
    const strength=.54*T.MathUtils.smoothstep(dist,8,16)*(1-T.MathUtils.smoothstep(dist,47,63));
    if(!strength)return;
    for(const b of floors){
      if(b.broken||(!b.topAt&&Math.abs(y-b.h)>.015)||!dry(b,X,y,z))continue;
      if(!dry(b,X-.33,y,z-.8)||!dry(b,X+.98,y,z-.8)||
         !dry(b,X-.33,y,z+.35)||!dry(b,X+.98,y,z+.35))continue;
      const i=batch.count++,k=kid?.83:1;
      batch.setMatrixAt(i,M.makeScale(k,1,k).setPosition(x,y+.033,z));
      data.setXYZW(i,Math.cos(h),Math.sin(h),seat,casting?-strength:strength);
      break;
    }
  }
  return {batch,add,flush(){
    batch.visible=!!batch.count;
    if(batch.count){uploadGuestPrefix(data,batch.count);uploadGuestPrefix(batch.instanceMatrix,batch.count)}
  }};
}
