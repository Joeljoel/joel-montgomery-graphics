// Private r160 play trace only. Observe the existing timed calls, never bind,
// read back or modify a resource. Only fixed labels may leave this module.
const tags=new Set([
  'Scrub Rig','ScrubBruiser asset','Drive tread','Soap trails','Cell display','Hat arcade',
  'Splash Heights status','Gondola supply','Hub supply','Hub lift assembly','Breaker charge',
  'Shopkeeper Pip','Jorts','Pond frog','PondFrog asset','Poncho asset','Joelbot asset',
  'ReedwaterPassage asset','Scalloped_banks','Shoals_route','Planting_east','Planting_west',
  'Canopy_east','Canopy_west','Pond floor and growth','Pond island grass','Promenade asset',
  'Hub concession kiosks','Palm meadow turf','Palm approach turf','Palm return drums',
  'Raft crossing water','Palm outlet stream','Palm outlet splash','Canopy Gap stream',
  'Palm River launch deck finish','Palm dispatch','Bucket sheet and fill thread',
  'Food Court • splash play','Wet footprints','Post-swim drips','Fallback sweep',
  'Palm lip wash','Splash pad ripples','Hub splash pad','Splash pad water','Fountain pool',
  'Fountain splashes','Fountain foam','Fountain crown','Fountain jets 0','Fountain jets 1',
  'Crowd far staff gear','Crowd far land wardrobes','Crowd far bow hats','Wave guest tubes',
  'Wave Pool waterfall foam','Sandstone · Basin Plaza rock banking and wave toes',
  'Canopy arch planting stationary','Shelves asset','Sandstone · Canopy Court rocky outcrops, bluffs and seams',
  'Canopy ridge · Blender sandstone stair footings','Canopy Court dry arch sandstone',
  'Sandstone · Canopy spill backing and lagoon shelves','Canopy pavilion tables','Canopy understory',
  'Treats_millwork','Drinks_millwork',
  ...Array.from({length:9},(_,i)=>'Bruiser debris '+i)
]);
const slots=new Set(('index position normal tangent uv uv1 color instanceMatrix instanceColor skinIndex skinWeight '+
  'guestPose guestDress wardrobe region finishSlot soap soapLane spot beat place shape slope waveY aeration '+
  'waveGrid wavePack0 wavePack1 waveTint parkMR station _far _rock').split(' '));
const samplers=new Set(('map normalMap alphaMap emissiveMap envMap roughnessMap metalnessMap aoMap '+
  'uSoap lawnBlades lawnField cells waveHeightPack waveGeometryPack ssMineral courses walkField field waterField').split(' '));
const LIMIT=1024, EXTRA_TEXTURES=64, SOURCES=16384, DETAIL=16, RECENT=3;

// External format and type, independent of storage format. Exclude packing,
// conversion, mip generation and allocation. Unknown is never a zero estimate.
function pixelBytes(f,t){
  if(t===33635||t===32819||t===32820)return 2;
  if(t===33640||t===35899||t===35902||t===34042)return 4;
  const n=f===6408||f===36249?4:f===6407||f===36248?3:f===33319||f===33320||f===6410?2:
    f===6403||f===36244||f===6406||f===6409||f===6402?1:0;
  return n*(t===5121||t===5120?1:t===5122||t===5123||t===5131||t===36193?2:
    t===5124||t===5125||t===5126?4:0);
}
function payload(name,a){
  if(name==='bufferData'||name==='bufferSubData'){
    const i=name==='bufferData'?1:2,src=a[i];
    if(typeof src==='number')return {bytes:0,reserved:src};
    if(!ArrayBuffer.isView(src)&&!(src instanceof ArrayBuffer))return {bytes:null};
    const unit=src.BYTES_PER_ELEMENT||1,offset=a[3]??0;
    return {src,bytes:a[4]?a[4]*unit:src.byteLength-offset*unit};
  }
  // texImage2D and texSubImage2D, both the TexImageSource and sized forms.
  const sub=name==='texSubImage2D',sized=a.length>=9,k=sized?6:sub?4:3;
  const src=a[k+2],i=sub?4:3,format=a[k],type=a[k+1];
  const width=sized?a[i]:src?.videoWidth??src?.naturalWidth??src?.width;
  const height=sized?a[i+1]:src?.videoHeight??src?.naturalHeight??src?.height;
  const bpp=pixelBytes(format,type),size=width*height*bpp;
  const bytes=src===null?0:bpp&&Number.isSafeInteger(size)&&typeof src==='object'?size:null;
  return {src,bytes,width,height,format,type,level:a[1],empty:src===null};
}

// Compact replay sink for startProgramTrace. No draw attribution or retained sources.
export function createBufferCounters(){
  let bytes,unknown;
  return {
    begin(){bytes=unknown=0},
    call(name,args){
      if(name!=='bufferData')return;
      const size=payload(name,args).bytes;
      if(size===null)unknown++;else bytes+=size;
    },
    end(frame){frame.bytes=bytes;frame.unknown=unknown},
    mark(){},draw(){},clear(){},
    report(){return {scope:'bufferData only'}}
  };
}

function matchSampler(R,m,o,src){
  const matches=t=>t?.isTexture&&(t.image===src||t.image?.data===src);
  let slot,tex=o.skeleton?.boneTexture;
  if(matches(tex))slot='boneTexture';
  else{
    const uniforms=R.properties.get(m).uniforms;
    for(const k of samplers){
      tex=uniforms?.[k]?.value??m[k];
      if(matches(tex)){slot=k;break}
    }
  }
  return slot?{slot,texture:tex.id,version:tex.version,source:tex.source?.id}:null;
}

// When individual calls must be trimmed, also retain the busiest materials
// across all inspected calls, including small transfers from many meshes.
function leaders(events){
  const groups=new Map();
  for(const e of events){
    const c=e.consumer;
    if(!c)continue;
    const key=c.material[1]+'|'+c.pass+'|'+c.asset+'|'+e.op;
    let group=groups.get(key);
    if(!group){
      group={material:c.material,pass:c.pass,asset:c.asset,op:e.op,calls:0,bytes:0,unknown:0,ms:0};
      groups.set(key,group);
    }
    group.calls++;group.ms+=e.ms;
    if(e.bytes===null)group.unknown++;else group.bytes+=e.bytes;
  }
  const rows=[...groups.values()];
  return [...new Set([...rows.sort((a,b)=>b.calls-a.calls).slice(0,4),...rows.sort((a,b)=>b.bytes-a.bytes).slice(0,4)])];
}

// Fixed asset categories only; no arbitrary object labels leave the trace.
function assetOf(o,g){
  for(let p=o,i=0;p&&i<12;i++,p=p.parent){const name=p.name;if(tags.has(name))return name;}
  if(o.isInstancedMesh&&g.attributes.guestPose&&g.attributes.region)
    return o.instanceColor?'Crowd far accent':'Crowd far fixed';
  return null;
}
export function createUploadTrace(R,owner){
  const sources=new WeakMap(),partialWrites=new WeakSet(),pending=new Map(),textures=[],events=[],recent=[];
  const bySubmit=[[],[]],byGap=[[],[]],byBytes=[];
  let ids=0,totals,omitted,bytes,seq,observed=0,untracked=0;
  function clear(){pending.clear();events.length=textures.length=0}
  function begin(next){
    clear();seq=next;totals={};omitted=bytes=0;
  }
  function call(name,args,ms){
    const {src,...data}=payload(name,args),n=data.bytes;
    const stat=totals[name]??={calls:0,bytes:0,unknown:0,ms:0};
    stat.calls++;stat.ms+=ms;
    if(n===null)stat.unknown++;else{stat.bytes+=n;bytes+=n}
    if(data.reserved)stat.reserved=(stat.reserved||0)+data.reserved;
    // A cold projection can fill the buffer budget before the first sampler.
    const buffer=name==='bufferData'||name==='bufferSubData';
    if(events.length>=LIMIT&&(buffer||events.length>=LIMIT+EXTRA_TEXTURES)){omitted++;return}
    const row={op:name,...data,ms};
    if(name==='bufferData'&&src&&((args[3]??0)!==0||n!==src.byteLength))partialWrites.add(row);
    events.push(row);
    if(!src||typeof src!=='object')return;
    let seen=sources.get(src);
    if(!seen&&ids<SOURCES){seen={id:++ids,first:seq};sources.set(src,seen)}
    if(seen){
      row.input=seen.id;row.firstSeq=seen.first;row.previousSeq=seen.last;seen.last=seq;
    }else untracked++;
    if(buffer){
      // Attribute updates happen during projection, before renderBufferDirect.
      // A range list can generate several calls with the very same view.
      let list=pending.get(src);
      if(!list)pending.set(src,list=[]);
      list.push(row);
    }else textures.push({src,row});
  }
  function draw(mark,scene,g,m,o){
    if(!pending.size&&mark===textures.length)return;
    let consumer;
    function describe(){
      if(consumer)return consumer;
      const asset=assetOf(o,g);
      return consumer={...owner(o,m,g),asset,pass:scene===null?'shadow':R.getRenderTarget()?'target':'main'};
    }
    function attribute(key,a){
      const attr=a?.isInterleavedBufferAttribute?a.data:a,list=pending.get(attr?.array);
      if(!list)return;
      pending.delete(attr.array);
      for(const row of list){
        row.consumer=describe();row.slot=slots.has(key)?key:'other';row.version=attr.version;
        if(a.isInterleavedBufferAttribute)row.interleaved=true;
      }
    }
    if(pending.size){
      attribute('index',g.index);
      if(o.isInstancedMesh){attribute('instanceMatrix',o.instanceMatrix);attribute('instanceColor',o.instanceColor)}
      for(const key in g.attributes)attribute(key,g.attributes[key]);
    }
    // Only claim a texture inside its own direct call. A nested call consumes
    // its own entries before returning. Keep unmatched draw context separate.
    for(let i=mark;i<textures.length;i++){
      const {row,src}=textures[i],sampler=matchSampler(R,m,o,src);
      if(sampler){row.consumer=describe();Object.assign(row,sampler)}
      else row.context=describe();
    }
    textures.length=mark;
  }
  // Called only by a certified ordinary wall/corner rejection. Rows are
  // counted only if still unmatched after every direct draw (including shadows).
  function reject(g,o){
    if(!pending.size)return;
    let asset,classified=false;
    function mark(key,a){
      const attr=a?.isInterleavedBufferAttribute?a.data:a;
      const list=pending.get(attr?.array);
      if(!list)return;
      for(const row of list)if(row.op==='bufferData'&&!row.occlusionRejected){
        // First certified rejecting reference only. Later consumption removes
        // this row from the rejected/unconsumed summary, even if shared.
        row.occlusionRejected=true;
        if(!partialWrites.has(row)){
          if(!classified){asset=assetOf(o,g);classified=true;}
          row.rejectedAsset=asset;
          row.rejectedSlot=slots.has(key)?key:'other';
        }
      }
    }
    mark('index',g.index);
    if(o.isInstancedMesh){mark('instanceMatrix',o.instanceMatrix);mark('instanceColor',o.instanceColor)}
    for(const key in g.attributes)mark(key,g.attributes[key]);
  }
  function retain(list,f,key,limit){
    if(list.length===limit&&list.at(-1)[key]>=f[key])return;
    list.push(f);list.sort((a,b)=>b[key]-a[key]);if(list.length>limit)list.pop();
  }
  function summarize({pf,stats}){
    const {seq,raf,xyz,camera,yaw,pending,added,submitMs,nextGapMs,gl}=pf;
    return {seq,raf,xyz,camera,yaw,pending,added,submitMs,nextGapMs,gl,
      draws:pf.calls,triangles:pf.triangles,shadowMs:pf.shadowMs,shadowCalls:pf.shadowCalls,
      programs:[pf.programsBefore,pf.programs],geometries:[pf.geometriesBefore,pf.geometries],
      textures:[pf.texturesBefore,pf.textures],...stats};
  }
  function end(pf){
    observed++;
    let matched=0;
    const rejectedUnconsumed={calls:0,bytes:0,unknown:0,ms:0,maxMs:0,omitted};
    let rejectedGroups;
    for(const e of events){
      if(e.consumer){matched++;continue}
      if(e.op==='bufferData'&&e.occlusionRejected){
        rejectedUnconsumed.calls++;rejectedUnconsumed.ms+=e.ms;
        rejectedUnconsumed.maxMs=Math.max(rejectedUnconsumed.maxMs,e.ms);
        if(e.bytes===null)rejectedUnconsumed.unknown++;else rejectedUnconsumed.bytes+=e.bytes;
        if(partialWrites.has(e))continue;
        rejectedGroups??=new Map();
        const asset=e.rejectedAsset??'other',slot=e.rejectedSlot??'other',key=asset+'|'+slot;
        let g=rejectedGroups.get(key);
        if(!g){g={asset,slot,calls:0,bytes:0,unknown:0,ms:0};rejectedGroups.set(key,g)}
        g.calls++;g.ms+=e.ms;
        if(e.bytes===null)g.unknown++;else g.bytes+=e.bytes;
      }
    }
    // Reserve detail for the most expensive CPU calls and for both kinds
    // of payload even in a burst of hundreds of cold geometry uploads.
    let calls=events.slice(),top;
    if(calls.length>DETAIL){
      top=leaders(events);
      const keep=new Set(calls.sort((a,b)=>b.ms-a.ms).slice(0,4));
      calls.sort((a,b)=>b.bytes-a.bytes);
      for(const e of calls)if(e.op.startsWith('tex')&&keep.size<10)keep.add(e);
      for(const e of calls){if(keep.size===DETAIL)break;keep.add(e)}
      calls=[...keep];
    }
    const rejectedOwners=rejectedGroups?[...rejectedGroups.values()].sort((a,b)=>b.bytes-a.bytes||b.calls-a.calls).slice(0,8):[];
    recent.push({pf,stats:{totals,bytes,matched,unmatched:events.length-matched,rejectedUnconsumed,rejectedOwners,omitted,trimmed:events.length-calls.length,top,calls}});
    // Pacing attaches nextGapMs and the caller attaches pose after end().
    if(recent.length>RECENT){
      const f=summarize(recent.shift()),group=Number(f.added>0);
      retain(bySubmit[group],f,'submitMs',8);
      if(f.nextGapMs!=null)retain(byGap[group],f,'nextGapMs',4);
      if(f.bytes)retain(byBytes,f,'bytes',4);
    }
    clear();
  }
  return {begin,clear,mark:()=>textures.length,draw,reject,call,end,report(){
    const frames=[...new Set([...bySubmit.flat(),...byGap.flat(),...byBytes,...recent.map(summarize)])];
    return {observed,untracked,frames:frames.sort((a,b)=>a.seq-b.seq),
      note:'Submitting seq, following gap. Top submit and gap split by observed program additions, largest payloads and recent. CPU ms overlap. rejectedUnconsumed counts only inspected bufferData rows associated with a certified wall/corner rejection and not consumed by a later observed draw in that submitting frame; omitted rows are not attributed. rejectedOwners reports up to eight largest inspected unconsumed first rejecting whole-view bufferData asset/attribute categories (not unique ownership; partial writes remain in the old ledger only); categories are fixed labels. Logical input bytes only. Unknown byte counts, unmatched inspected calls, omitted beyond 1024 plus 64 late textures and trimmed details are separate. input identifies a JS source, not GPU residency. consumer is first direct attribute view match or in-draw sampler source match, possibly shared. context alone is unverified.'};
  }};
}
