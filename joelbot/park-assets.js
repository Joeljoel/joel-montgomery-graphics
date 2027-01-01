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
    const bitmap=typeof ImageBitmap!=="undefined"&&image instanceof ImageBitmap&&image.width===256&&image.height===256;
    // GLTFLoader deliberately uses decoded HTML images in Safari. Keep source types separate.
    const html=typeof HTMLImageElement!=="undefined"&&image instanceof HTMLImageElement&&image.complete&&image.naturalWidth===256&&image.naturalHeight===256&&image.width===256&&image.height===256;
    if(!bitmap&&!html)return;
    const kind=bitmap?"bitmap":"html";
    const key=[t.wrapS,t.wrapT,t.minFilter,t.magFilter,t.anisotropy,t.format,t.type,t.colorSpace,t.generateMipmaps,t.flipY,t.premultiplyAlpha,t.unpackAlignment,t.internalFormat].join("/");
    if(!gardenAtlas){gardenAtlas={bytes:bytes.slice(),source:t.source,image,key,kind};return}
    if(gardenAtlas.kind!==kind||gardenAtlas.key!==key||gardenAtlas.source.data!==gardenAtlas.image||
       !bytes.every((v,i)=>v===gardenAtlas.bytes[i]))return;
    t.source=gardenAtlas.source;
  }catch{/* Any unsupported or changed art keeps its original texture. */}
}
// The Canyon GLBs use these same six embedded PNGs at these image indices.
const canyonPngs=[
  ['Cedar-normal',5,46498,'f568992605efc702d39203d3ee53b14e63d64c1022b9c7785e9c49a3b9fa4c52'],
  ['Cedar-color',6,65404,'8112f2273f1a870070c265cad42c7c09b26859630613e4dc441f0350a01ef16b'],
  ['Cedar-mr',7,75682,'476bd915fb92fc82ecae9206ceb816425219efeabc03d154cd350d3d15857f36'],
  ['Zinc-normal',13,108141,'40c740447f3170d16ce2edd33fe15dee8d6784c59cc01ce7d299c513d5fb69a2'],
  ['Zinc-color',14,66775,'d3a5c34d9b3dc6a6a2912cc37806d1d626d233853cbd4bb2c4798763f225e5ac'],
  ['Zinc-mr',15,68930,'c0480e475f0e17163eb828d197b3f25b185e4a45b0e18006f95364553cd8c5c7'],
];
const canyonSources=canyonPngs.map(()=>Object.create(null));
function canyonImageKind(image){
  if(image?.width!==512||image.height!==512)return;
  if(typeof ImageBitmap!=='undefined'&&image instanceof ImageBitmap)return 'bitmap';
  if(typeof HTMLImageElement!=='undefined'&&image instanceof HTMLImageElement&&image.complete&&
     image.naturalWidth===512&&image.naturalHeight===512)return 'html';
}
function canyonTextureKey(t){
  // WebGLTextures.getTextureCacheKey in the bundled Three r160.
  return [t.wrapS,t.wrapT,t.wrapR||0,t.magFilter,t.minFilter,t.anisotropy,t.internalFormat,
    t.format,t.type,t.generateMipmaps,t.premultiplyAlpha,t.flipY,t.unpackAlignment,t.colorSpace].join();
}
function canyonMapIndex(json,materialIndex,prop,imageIndex){
  const material=json.materials?.[materialIndex];
  const pbr=material?.pbrMetallicRoughness;
  const info=imageIndex%3===0&&prop==='normalMap'?material?.normalTexture:
    imageIndex%3===1&&prop==='map'?pbr?.baseColorTexture:
    imageIndex%3===2&&(prop==='metalnessMap'||prop==='roughnessMap')?pbr?.metallicRoughnessTexture:null;
  return info?.index;
}
async function shareCanyonSources(gltf){
  if(!globalThis.crypto?.subtle)return;
  try{
    const {parser,scene}=gltf;
    const {json,associations,sourceCache}=parser;
    const uses=new Map(),materials=new Set();
    scene.traverse(o=>{
      if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);
    });
    for(const material of materials){
      for(const [prop,texture] of Object.entries(material??{})){
        if(!texture?.isTexture)continue;
        const source=texture.source;
        if(!source?.isSource)continue;
        if(!uses.has(source)){
          const image=source.data,kind=canyonImageKind(image);
          if(!kind)continue;
          uses.set(source,{image,kind,version:source.version,key:canyonTextureKey(texture),bindings:[],
            imageURL:kind==='html'?image.currentSrc:undefined,imageSrc:kind==='html'?image.src:undefined});
        }
        uses.get(source).bindings.push({material,prop,texture});
      }
    }

    await Promise.all(canyonPngs.map(async ([label,view,length,sha256],index)=>{
      try{
        const def=json.images?.[index],sampler=json.samplers?.[0],bufferView=json.bufferViews?.[view];
        if(def?.name!==label||def.mimeType!=='image/png'||def.uri!==undefined||def.bufferView!==view||
           bufferView?.buffer!==0||bufferView.byteLength!==length||json.buffers?.[0]?.uri!==undefined||
           sampler?.magFilter!==9729||sampler.minFilter!==9987||
           (sampler.wrapS??10497)!==10497||(sampler.wrapT??10497)!==10497)return;

        // The loader's decoded source links the parser image to its texture aliases
        // and to UV clones that have no texture association of their own.
        const decoded=await sourceCache?.[index];
        const source=decoded?.source,observed=uses.get(source);
        if(!observed)return;
        const {image,kind,key,imageURL,imageSrc,version,bindings}=observed;
        const validBindings=()=>decoded.source===source&&source.data===image&&source.version===version&&
          canyonImageKind(image)===kind&&
          (kind!=='html'||(image.currentSrc===imageURL&&image.src===imageSrc))&&
          bindings.every(({material,prop,texture})=>{
            const materialIndex=associations.get(material)?.materials;
            const textureIndex=canyonMapIndex(json,materialIndex,prop,index);
            const actualIndex=associations.get(texture)?.textures??textureIndex;
            const matches=i=>{
              const t=json.textures?.[i];
              return t?.source===index&&t.sampler===0&&t.extensions===undefined;
            };
            return material[prop]===texture&&texture.source===source&&texture.version>0&&
              texture.mipmaps.length===0&&canyonTextureKey(texture)===key&&matches(textureIndex)&&matches(actualIndex);
          });
        if(!validBindings())return;
        const encoded=new Uint8Array(await parser.getDependency('bufferView',view));
        if(encoded.length!==length)return;
        const bytes=encoded.slice();
        const digest=await crypto.subtle.digest('SHA-256',bytes);
        if(Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')!==sha256||
           !bytes.every((v,i)=>v===encoded[i])||!validBindings())return;

        // Commit synchronously after decode and verification. An installed scene
        // can supply the source, but only textures in this new scene are rebound.
        const pool=canyonSources[index];
        const shared=pool[kind];
        if(!shared||shared.source.data!==shared.image||canyonImageKind(shared.image)!==kind||
           (kind==='html'&&(shared.image.currentSrc!==shared.imageURL||shared.image.src!==shared.imageSrc))){
          pool[kind]={bytes,source,image,key,imageURL,imageSrc};
          return;
        }
        if(shared.key!==key||!bytes.every((v,i)=>v===shared.bytes[i]))return;
        for(const {texture} of bindings)texture.source=shared.source;
      }catch{/* Keep this image's original source if it cannot be verified. */}
    }));
  }catch{/* Keep the decoded scene if the parser does not expose its sources. */}
}
export async function parkAsset(name, install, revision, options){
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
    if(name==='CanyonBoardwalk'||name==='CanyonGallery'||name==='CanyonSouvenirs'||name==='OreTram')await shareCanyonSources(gltf);
    // Let requests/decode overlap construction, but never install into a partial park.
    if(globalThis.__parkBuildGate)await globalThis.__parkBuildGate;
    mark(name,'fetch+decode',request);
    if(name==='CourtDetails'&&options?.slicedInstall===true){
      let installStart=performance.now();
      scene.name=name+' asset';
      // Keep the original asset pending across all slices. Trace each actual
      // CPU portion, excluding inter-task waits; never expose partial detail.
      const markSlice=final=>{
        mark(name,'install',installStart);
        if(events){
          // Observable actual callback state, diagnostic only. No synthetic
          // timing or pending values, and no retained geometry.
          const event=events.events.at(-1);
          event.court_details={final,attached:scene.parent!==null,park_pending:loads.pending,trace_pending:events.pending};
        }
      };
      const slice=async()=>{
        if(scene.parent!==null)throw Error('CourtDetails partial root became visible');
        markSlice(false);
        await new Promise(resolve=>setTimeout(resolve,0));
        installStart=performance.now();
      };
      slice.needed=()=>performance.now()-installStart>=5;
      try{scene.traverse(o=>{if(o.isMesh)o.receiveShadow=true});await install(scene,slice)}
      finally{markSlice(true)}
    }else{
      const installStart=trace?performance.now():0;
      scene.name=name+' asset';
      try{scene.traverse(o=>{if(o.isMesh)o.receiveShadow=true});install(scene)}
      finally{mark(name,'install',installStart)}
    }
  } catch(error){ if(events)events.failures.push({name,error:String(error).slice(0,120)});console.warn('Keeping procedural '+name,error) }
  finally{loads.pending--;loads.done++;if(events)events.pending--;}
}
