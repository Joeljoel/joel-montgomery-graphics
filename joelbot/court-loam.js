import * as T from './vendor/three.module.min.js';

// One linear packed texture and readiness flag for both terrain materials.
// Red relief, green soil mask, blue leaf litter. Keep the untextured tint
// while loading, including when the image is unavailable.
let kit;
export function courtLoam(){
  if(!kit){
    const grassReady={value:0};
    const detail=new T.TextureLoader().load(new URL('./assets/CourtLoam.png',import.meta.url).href,()=>grassReady.value=1);
    detail.wrapS=detail.wrapT=T.RepeatWrapping;
    kit={grassKit:{value:detail},grassReady};
  }
  return kit;
}

// Both projections are world anchored. Mips soften the fine strokes at distance.
export const courtGrass=`        vec3 turf=texture2D(grassKit,courtUV).rgb;
        float fleck=texture2D(grassKit,mat2(.38,.29,-.29,.38)*courtUV).g;
        vec3 base=diffuseColor.rgb;
        float grass=smoothstep(-.055,.065,base.g-base.r+.085*(turf.g-.5));
        float wear=smoothstep(.62,.87,.64*turf.g+.36*fleck);
        vec3 lawn=mix(base,vec3(.22,.153,.056),wear*.58);
        lawn=mix(lawn,vec3(.51,.315,.057),turf.b*smoothstep(.28,.65,fleck)*.77);
        vec3 ground=mix(base,lawn,grass);
        ground*=1.+(.24+.62*grass)*(turf.r-.5)+.22*(fleck-.5);`;
