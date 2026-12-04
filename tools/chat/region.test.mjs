import test from 'node:test';
import assert from 'node:assert/strict';
import {reserveImage,HOUR,KLEIN_9B_WINDOW,OverseasImageQuota,accessPolicy} from '../../workers/chat/region.mjs';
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

test('global Klein 9B rolling window permits two attempts then expires the oldest',()=>{
  const now=100000000;
  const first=reserveImage([],now,2,KLEIN_9B_WINDOW);
  const second=reserveImage(first.timestamps,now+1000,2,KLEIN_9B_WINDOW);
  assert.equal(second.allowed,true);
  const denied=reserveImage(second.timestamps,now+2000,2,KLEIN_9B_WINDOW);
  assert.equal(denied.allowed,false);assert.equal(denied.retryAfter,598);
  assert.equal(reserveImage(second.timestamps,now+KLEIN_9B_WINDOW,2,KLEIN_9B_WINDOW).allowed,true);
});
test('global quota is shared across IPs and concurrent requests; cheaper models remain available',async()=>{
  const stored=new Map();let chain=Promise.resolve();
  const storage={transaction(fn){const p=chain.then(()=>fn({get:async key=>stored.get(key),put:async(key,value)=>stored.set(key,value)}));chain=p.catch(()=>{});return p;}};
  const keys=[];const models=[];
  const env={IMAGE_LIMIT:{limit:async()=>({success:true})},OVERSEAS_IMAGE_QUOTA:{
    idFromName:key=>{keys.push(key);return key;},
    get:()=>({fetch:(url,init)=>new OverseasImageQuota({storage}).fetch(new Request(url,init))})
  },AI:{run:async(model)=>{models.push(model);return {image:png};}}};
  const basic={prompt:'a beaver',size:'1024x1024'};
  const run=(ip,model,overseas=false)=>handleImage(new Request('https://example.com/api/image',{method:'POST',headers:{'Content-Type':'application/json','CF-Connecting-IP':ip},body:JSON.stringify({...basic,model,confirmed:true})}),env,{},()=>false,overseas);
  assert.equal((await run('192.0.2.1','klein-9b',true)).status,403);
  assert.equal(keys.length,0);
  const replies=await Promise.all([1,2,3].map(i=>run('192.0.2.'+i,'klein-9b')));
  assert.deepEqual(replies.map(r=>r.status).sort(),[200,200,429]);
  const denied=replies.find(r=>r.status===429);
  assert.deepEqual(await denied.json(),{error:'klein_9b_limit'});
  assert.ok(Number(denied.headers.get('Retry-After'))>0);
  assert.deepEqual(keys,['global:klein-9b','global:klein-9b','global:klein-9b']);
  assert.equal(models.length,2);
  assert.equal((await run('192.0.2.4','klein-4b')).status,200);
  assert.equal((await run('192.0.2.4','schnell')).status,200);
  assert.equal(keys.length,3);
  assert.equal(models.length,4);
});
test('global quota failure fails closed and failed inference still consumes a reservation',async()=>{
  let calls=0,reservations=0;
  const env={IMAGE_LIMIT:{limit:async()=>({success:true})},OVERSEAS_IMAGE_QUOTA:{idFromName:key=>key,get:()=>({fetch:async()=>Response.json({allowed:++reservations<=2})})},AI:{run:async()=>{calls++;throw Error('Temporary outage');}}};
  const run=()=>handleImage(new Request('https://example.com/api/image',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:'a beaver',size:'1024x1024',model:'klein-9b',confirmed:true})}),env,{},()=>false);
  assert.equal((await run()).status,503);
  assert.equal((await run()).status,503);
  assert.equal((await run()).status,429);
  assert.equal(calls,2);
  delete env.OVERSEAS_IMAGE_QUOTA;
  assert.equal((await run()).status,503);
  assert.equal(calls,2);
});
