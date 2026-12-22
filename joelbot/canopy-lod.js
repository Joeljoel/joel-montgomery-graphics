import * as T from './vendor/three.module.min.js';

// v0.611 Canopy Court distance tiers. Every tree changes detail on its own distance, never by bank. Through a
// ten-metre band both tiers draw with complementary grain, so the crown is always fully covered and nothing
// swaps in a single frame. At either end of the band the grain is empty or complete, which means moving a tree
// between batches is invisible and no dead zone is needed. Only trees in the band, or beside the lens, pay for
// the discard; the rest keep the plain opaque materials.
const eye={value:new T.Vector3()},actor={value:new T.Vector3()};
const LENS=15.5,PIVOT=3,SPLIT=138,FEW=5;
// Call once a frame, before the tiers update.
export function canopyView(position,player){eye.value.copy(position);actor.value.copy(player||position);if(player)actor.value.y+=.85}

const grain='fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))';
// near: keeps the grain above the blend, and opens a soft window from the lens to the player so a crown beside
// the path never hides the robot. far: exactly the complement.
function mixed(base,band,tier){
  const m=base.clone(),before=base.onBeforeCompile,key=base.customProgramCacheKey();
  m.name=base.name+' '+tier+' blend';
  m.customProgramCacheKey=()=>key+' canopy-lod-611 '+tier;
  m.onBeforeCompile=(s,renderer)=>{
    before.call(base,s,renderer);
    Object.assign(s.uniforms,{canopyEye:eye,canopyActor:actor,canopyBand:{value:new T.Vector2(...band)}});
    s.vertexShader='uniform vec3 canopyEye,canopyActor;uniform vec2 canopyBand;varying float vTier;varying vec3 vLens,vActor;\n'+
      s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
        #ifdef USE_INSTANCING
          vTier=smoothstep(canopyBand.x,canopyBand.y,distance((modelMatrix*instanceMatrix*vec4(0.,${PIVOT}.,0.,1.)).xyz,canopyEye));
        #else
          vTier=0.;
        #endif
        vLens=mvPosition.xyz;vActor=(viewMatrix*vec4(canopyActor,1.)).xyz;`);
    s.fragmentShader='varying float vTier;varying vec3 vLens,vActor;\n'+
      s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
        float canopyGrain=${grain};
        ${tier==='far'?'if(canopyGrain>=vTier)discard;':`if(canopyGrain<vTier)discard;
        float reach=clamp(dot(vLens,vActor)/max(dot(vActor,vActor),.01),0.,1.);
        if(canopyGrain>=smoothstep(.95,2.1,distance(vLens,vActor*reach)+2.1*smoothstep(.84,1.,reach)))discard;`}`);
  };
  return m;
}
// Shared per material, so every species uses the same two extra programs.
export function blendPair(base,band){return {near:mixed(base,band,'near'),far:mixed(base,band,'far')}}

// rows: {name, near, far (geometries), material, blend, items:[{matrix,color?}], casts}
export function canopyTiers(parent,band){
  const rows=[],last=new T.Vector3(Infinity,0,0);
  let warm=3;
  return {
    rows,
    add({name,near,far,material,blend,items,casts}){
      const make=(geometry,mat,tier,cast)=>{
        const m=new T.InstancedMesh(geometry,mat,items.length);
        m.name=name+' '+tier;m.castShadow=cast;m.receiveShadow=true;
        if(items[0]?.color)m.setColorAt(0,items[0].color);
        m.count=0;
        // Compile all four programs behind the first frames, not at the first crossing.
        m.frustumCulled=false;parent.add(m);
        return m;
      };
      // The near blend keeps the full shadow. Its far twin would only repeat it.
      const list=items.map(({matrix,color})=>{
        const e=matrix.elements;
        return {matrix,color,x:e[12]+PIVOT*e[4],y:e[13]+PIVOT*e[5],z:e[14]+PIVOT*e[6],state:-1};
      });
      const meshes=[make(near,material,'close',casts),make(near,blend.near,'close blend',casts),
        make(far,blend.far,'far blend',false),make(far,material,'far',casts)];
      // The first three batches are local already. Only the far one spans the court, so split it for culling.
      if(list.some(t=>t.x<SPLIT)&&list.some(t=>t.x>=SPLIT))meshes.push(make(far,material,'east far',casts));
      rows.push({items:list,meshes});
      last.set(Infinity,0,0);
    },
    // 0 close · 1 close beside the lens · 2 both tiers · 3 far
    update(from,origin){
      if(warm&&!--warm)for(const {meshes} of rows)for(const m of meshes){m.frustumCulled=true;m.visible=m.count>0}
      if(last.distanceToSquared(from)<.36)return;
      last.copy(from);
      const ex=from.x-origin.x,ey=from.y-origin.y,ez=from.z-origin.z,[near,far]=band;
      for(const {items,meshes} of rows){
        let changed=false;
        for(const it of items){
          const d=Math.hypot(ex-it.x,ey-it.y,ez-it.z);
          // One metre of margin covers the eye's travel between these checks.
          const state=d<LENS?1:d<near-1?0:d>far+1?3:2;
          if(state!==it.state){it.state=state;changed=true}
        }
        if(!changed)continue;
        // A handful of plain close trees is cheaper in the blend batch, where they draw identically.
        const few=items.filter(t=>!t.state).length<=FEW,split=meshes.length>4;
        meshes.forEach((m,tier)=>{
          let n=0;
          for(const {state,matrix,color,x} of items){
            if(tier===0?state||few:tier===1?state>2||!state&&!few:tier===2?state!==2:
              state!==3||split&&(x<SPLIT)!==(tier===3))continue;
            m.setMatrixAt(n,matrix);if(color)m.setColorAt(n,color);n++;
          }
          m.count=n;m.visible=n>0||warm>0;
          if(!n)return;
          m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;
          m.computeBoundingSphere();
        });
      }
    }
  };
}

// Low planting has no far tier. Each plant settles below the turf on its own distance, in the vertex stage only:
// no discard, no transparency, and no whole bank blinking out.
export function settling(base,[from,to],depth){
  const m=base.clone();
  m.name=base.name+' settling';
  m.customProgramCacheKey=()=>'canopy-settle-611';
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{canopyEye:eye,canopySettle:{value:new T.Vector3(from,to,depth)}});
    s.vertexShader='uniform vec3 canopyEye,canopySettle;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      transformed.y-=canopySettle.z*smoothstep(canopySettle.x,canopySettle.y,distance((modelMatrix*vec4(position,1.)).xz,canopyEye.xz));`);
  };
  return m;
}
