// Optional local art. Keep the procedural view until the entire replacement is ready.
// Title preview waits until park assets settle.
const loads=globalThis.joelParkAssets??={pending:0,done:0};
export async function parkAsset(name, install, revision){
  loads.pending++;
  try {
    const {GLTFLoader}=await import('./vendor/GLTFLoader.js');
    const url=new URL('./assets/'+name+'.glb',import.meta.url);
    if(revision)url.searchParams.set('v',revision);
    const {scene}=await new GLTFLoader().loadAsync(url.href);
    // Let requests/decode overlap construction, but never install into a partial park.
    if(globalThis.__parkBuildGate)await globalThis.__parkBuildGate;
    scene.name=name+' asset';
    scene.traverse(o=>{if(o.isMesh)o.receiveShadow=true});
    install(scene);
  } catch(error){ console.warn('Keeping procedural '+name,error) }
  finally{loads.pending--;loads.done++;}
}
