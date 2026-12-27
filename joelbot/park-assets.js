// Optional local art. Keep the procedural view until the entire replacement is ready.
// The full-park diagnostic measures loader timing without changing the load order.
const trace=new URLSearchParams(globalThis.location?.search).get('sweep')==='1';
// Read by the main-menu preview: go live only on a settled park.
const loads=globalThis.joelParkAssets??={pending:0,done:0};
const events=trace?(globalThis.__assetTrace??={pending:0,events:[],failures:[]}):null;
function mark(name,phase,start){
  if(!events)return;
  const end=performance.now();
  events.events.push({name,phase,start,end,ms:end-start});
  if(events.events.length>600)events.events.shift();
}
// On HTTPS deployments the build may provide content-addressed, losslessly
// compressed copies. Local HTTP uses its ordinary server-side compression.
// The source GLB is always the fallback, including unsupported browsers,
// missing packs, interrupted deploys or any invalid archive.
const packMode=typeof DecompressionStream==='function'&&location.protocol==='https:';
const packedIndexKey=Symbol.for('joelbot.packed-model-index');
function modelPacks(){
  return globalThis[packedIndexKey]??=fetch(new URL('./packed-models.json',import.meta.url)).then(r=>r.ok?r.json():null).catch(()=>null);
}
async function modelBuffer(name){
  if(!packMode)return null;
  const entry=(await modelPacks())?.[name+'.glb'];
  if(!entry||!/^[a-f0-9]{64}\.glb\.gz$/.test(entry.file)||!Number.isSafeInteger(entry.bytes)||entry.bytes<20||entry.bytes>32*1024*1024)return null;
  try{
    const response=await fetch(new URL('./packed-models/'+entry.file,import.meta.url));
    if(!response.ok||!response.body)return null;
    // The object is stored as gzip data rather than relying on a hosting
    // provider to apply a Content-Encoding header for the binary MIME type.
    const raw=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    if(raw.byteLength!==entry.bytes||new DataView(raw).getUint32(0,true)!==0x46546c67)return null;
    return raw;
  }catch{return null;}
}
// These three existing foliage kits embed the same immutable PNG. Verify
// the actual encoded bytes (not merely a filename or a visual similarity)
// before sharing its decoded Source. Keep every Texture sampler and map
// object, UV transform, material, and missing-asset fallback independent.
const gardenAtlasNames={Forest:"Forest",Grove:"Grove",Gardens:"Nursery"};
let gardenAtlas=null;
async function shareGardenAtlas(name,gltf){
  const expected=gardenAtlasNames[name];if(!expected)return;
  try{
    const parser=gltf.parser,images=parser?.json?.images;
    if(images?.length!==1||images[0].name!==expected||images[0].mimeType!=="image/png"||
       !Number.isInteger(images[0].bufferView))return;
    const bytes=new Uint8Array(await parser.getDependency("bufferView",images[0].bufferView));
    if(bytes.length!==68904)return;
    const maps=new Set();gltf.scene.traverse(o=>{
      if(!o.isMesh)return;
      for(const m of Array.isArray(o.material)?o.material:[o.material])
        if(m?.map?.name===expected)maps.add(m.map);
    });
    if(maps.size!==1)return;
    const t=[...maps][0],image=t.image;
    if(typeof ImageBitmap==="undefined"||!(image instanceof ImageBitmap)||image.width!==256||image.height!==256)return;
    const key=[t.wrapS,t.wrapT,t.minFilter,t.magFilter,t.anisotropy,t.format,t.type,t.colorSpace,t.generateMipmaps,t.flipY,t.premultiplyAlpha,t.unpackAlignment,t.internalFormat].join("/");
    if(!gardenAtlas){gardenAtlas={bytes:bytes.slice(),source:t.source,image,key};return}
    if(gardenAtlas.key!==key||gardenAtlas.source.data!==gardenAtlas.image||
       !bytes.every((v,i)=>v===gardenAtlas.bytes[i]))return;
    t.source=gardenAtlas.source;
  }catch{/* Any unsupported or changed art keeps its original texture. */}
}
export async function parkAsset(name, install, revision){
  loads.pending++;
  const request=trace?performance.now():0;if(events)events.pending++;
  try {
    const {GLTFLoader}=await import('./vendor/GLTFLoader.js');
    const url=new URL('./assets/'+name+'.glb',import.meta.url);
    if(revision)url.searchParams.set('v',revision);
    const loader=new GLTFLoader();
    // Both load paths leave the input intact for the parser. Each bufferView
    // still gets its own writable bytes for the installers.
    loader.borrowGLBBuffer=true;
    if(trace){const parse=loader.parse;loader.parse=function(...a){const t=performance.now();try{return parse.apply(this,a)}finally{mark(name,'parse-sync',t)}}}
    const packed=packMode?await modelBuffer(name):null;
    let gltf;
    if(packed){try{gltf=await loader.parseAsync(packed,new URL('.',url).href)}catch{}}
    gltf??=await loader.loadAsync(url.href);
    const {scene}=gltf;
    if(gardenAtlasNames[name])await shareGardenAtlas(name,gltf);
    // Let requests/decode overlap construction, but never install into a partial park.
    if(globalThis.__parkBuildGate)await globalThis.__parkBuildGate;
    mark(name,'fetch+decode',request);
    const installStart=trace?performance.now():0;
    scene.name=name+' asset';
    try{scene.traverse(o=>{if(o.isMesh)o.receiveShadow=true});install(scene)}
    finally{mark(name,'install',installStart)}
  } catch(error){ if(events)events.failures.push({name,error:String(error).slice(0,120)});console.warn('Keeping procedural '+name,error) }
  finally{loads.pending--;loads.done++;if(events)events.pending--;}
}
