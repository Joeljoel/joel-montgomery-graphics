// Optional local art. Keep the procedural view until the entire replacement is ready.
// Title preview waits until park assets settle.
const loads=globalThis.joelParkAssets??={pending:0,done:0};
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
export async function parkAsset(name, install, revision){
  loads.pending++;
  try {
    const {GLTFLoader}=await import('./vendor/GLTFLoader.js');
    const url=new URL('./assets/'+name+'.glb',import.meta.url);
    if(revision)url.searchParams.set('v',revision);
    const loader=new GLTFLoader();
    const packed=packMode?await modelBuffer(name):null;
    let gltf;
    if(packed){try{gltf=await loader.parseAsync(packed,new URL('.',url).href)}catch{}}
    const {scene}=gltf??await loader.loadAsync(url.href);
    // Let requests/decode overlap construction, but never install into a partial park.
    if(globalThis.__parkBuildGate)await globalThis.__parkBuildGate;
    scene.name=name+' asset';
    scene.traverse(o=>{if(o.isMesh)o.receiveShadow=true});
    install(scene);
  } catch(error){ console.warn('Keeping procedural '+name,error) }
  finally{loads.pending--;loads.done++;}
}
