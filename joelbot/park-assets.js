// Optional local art. Keep the procedural view until the entire replacement is ready.
export async function parkAsset(name, install, revision){
  try {
    const {GLTFLoader}=await import('./vendor/GLTFLoader.js');
    const url=new URL('./assets/'+name+'.glb',import.meta.url);
    if(revision)url.searchParams.set('v',revision);
    const {scene}=await new GLTFLoader().loadAsync(url.href);
    scene.name=name+' asset';
    scene.traverse(o=>{if(o.isMesh)o.receiveShadow=true});
    install(scene);
  } catch(error){ console.warn('Keeping procedural '+name,error) }
}
