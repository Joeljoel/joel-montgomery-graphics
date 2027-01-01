import {readdirSync,readFileSync,writeFileSync,mkdirSync,renameSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
// Run only inside a public deployment's generated working tree. The original
// source GLBs remain unchanged and available as a compatibility fallback.
export function packJoelbotModels(directory='joelbot'){
const root=resolve(directory);
if(!existsSync(join(root,'assets')))return {models:0};
const dest=join(root,'packed-models');mkdirSync(dest,{recursive:true});const manifest={};let original=0,encoded=0;
for(const name of readdirSync(join(root,'assets')).filter(n=>/^[a-zA-Z0-9][a-zA-Z0-9_.-]*\.glb$/i.test(n)).sort()){
 const raw=readFileSync(join(root,'assets',name)),packed=gzipSync(raw,{level:6});
 if(packed.length>=raw.length)continue;
 if(!gunzipSync(packed).equals(raw))throw Error('Non-exact packed model '+name);
 const hash=createHash('sha256').update(raw).digest('hex'),file=hash+'.glb.gz';
 writeFileSync(join(dest,file),packed);manifest[name]={file,bytes:raw.length,encoded:packed.length};original+=raw.length;encoded+=packed.length;
}
writeFileSync(join(root,'packed-models.json.tmp'),JSON.stringify(manifest));renameSync(join(root,'packed-models.json.tmp'),join(root,'packed-models.json'));
const result={models:Object.keys(manifest).length,original,encoded};
console.log(JSON.stringify(result));return result;
}
