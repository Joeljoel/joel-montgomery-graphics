import test from 'node:test';
import assert from 'node:assert/strict';
import {reserveImage,HOUR,OverseasImageQuota,accessPolicy} from '../../workers/chat/region.mjs';
import {handleImage,IMAGE_MODELS} from '../../workers/chat/images.mjs';
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1sAAAAASUVORK5CYII=';
test('strict rolling hour allows four attempts then waits for oldest reservation',()=>{
  let timestamps=[];const now=100000000;
  for(let i=0;i<4;i++){const r=reserveImage(timestamps,now+i*1000);assert.equal(r.allowed,true);timestamps=r.timestamps;}
  const denied=reserveImage(timestamps,now+4000);assert.equal(denied.allowed,false);assert.equal(denied.retryAfter,3596);
  assert.equal(reserveImage(timestamps,now+HOUR).allowed,true);
});
test('durable quota persists across instances and blocks fifth reservation',async()=>{
  let stored;let chain=Promise.resolve();
  const storage={transaction(fn){const p=chain.then(()=>fn({get:async()=>stored,put:async(_key,value)=>{stored=value;}}));chain=p.catch(()=>{});return p;}};
  const make=()=>new OverseasImageQuota({storage});
  const request=()=>new Request('https://quota.internal/reserve',{method:'POST'});
  const results=await Promise.all(Array.from({length:5},()=>make().fetch(request()).then(r=>r.json())));
  assert.equal(results.filter(r=>r.allowed).length,4);
});
test('overseas image API enforces model and hourly quota before inference',async()=>{
  let calls=0,reservations=0;
  const env={OVERSEAS_IMAGE_QUOTA:{idFromName:key=>key,get:()=>({fetch:async()=>Response.json({allowed:++reservations<=4,retryAfter:1234})})},AI:{run:async(model)=>{calls++;assert.equal(model,IMAGE_MODELS.schnell);return {image:png};}}};
  const basic={prompt:'a beaver',size:'1024x1024'};
  const run=body=>handleImage(new Request('https://example.com/api/image',{method:'POST',headers:{'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.1'},body:JSON.stringify(body)}),env,{},()=>false,true);
  for(const model of ['klein-4b','klein-9b'])assert.equal((await run({...basic,model,confirmed:true})).status,403);
  assert.equal((await run({...basic,model:'schnell',reference:png})).status,403);
  for(let i=0;i<4;i++)assert.equal((await run(basic)).status,200);
  const denied=await run({...basic,model:'schnell'});assert.equal(denied.status,429);
  assert.equal(denied.headers.get('Retry-After'),'1234');assert.equal(calls,4);assert.equal(reservations,5);
});
