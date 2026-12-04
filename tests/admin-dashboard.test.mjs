import test from 'node:test';
import assert from 'node:assert/strict';
import worker,{authenticated,usageWindow,normalizeUsage,fetchUsage} from '../workers/site/index.mjs';
const origin='https://joelmontgomery.graphics';
const demo='https://joelgpt-admin-dashboard-joel-montgomery-graphics.joelmontgomery11.workers.dev';
const code='a sufficiently long private code';
const secret='a separate randomly generated signing secret of sufficient length';
const env={ADMIN_CODE:code,ADMIN_SESSION_SECRET:secret,ADMIN_LOGIN_LIMIT:{limit:async()=>({success:true})},ASSETS:{fetch:async()=>new Response('asset')}};
function call(path,{method='GET',body,cookie,host=origin,requestOrigin=host,bindings=env}={}){
  const headers={Origin:requestOrigin,'CF-Connecting-IP':'192.0.2.1'};
  if(cookie)headers.Cookie=cookie;
  if(body!==undefined)headers['Content-Type']='application/json';
  return worker.fetch(new Request(host+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)}),bindings);
}
test('private admin routes require a signed cookie; code is never sent back',async()=>{
  assert.equal((await call('/api/admin/usage')).status,401);
  assert.equal((await call('/tools/admin/')).status,303);
  assert.equal((await call('/api/admin/login',{method:'POST',body:{code:'bad'}})).status,401);
  assert.equal((await call('/api/admin/login',{method:'POST',body:{code},requestOrigin:'https://example.net'})).status,403);
  const login=await call('/api/admin/login',{method:'POST',body:{code}});
  assert.equal(login.status,200);
  const raw=login.headers.get('Set-Cookie');
  assert.match(raw,/__Host-jm-admin=/);assert.match(raw,/Secure; HttpOnly; SameSite=Strict; Max-Age=2592000/);
  const cookie=raw.split(';')[0];
  assert.equal((await (await call('/api/admin/status',{cookie})).json()).authenticated,true);
  const page=await call('/tools/admin/',{cookie});assert.equal(page.status,200);
  const html=await page.text();assert.match(html,/class="utilities-shell admin-dashboard"/);assert.match(html,/class="utilities-sidebar"/);assert.match(html,/class="card admin-panel"/);assert.match(html,/href="\/tools\/admin\/" aria-current="page"/);assert.match(html,/id="admin-lock"/);
  assert.equal((await call('/api/admin/usage',{cookie})).status,503);
  assert.equal((await call('/api/admin/status',{cookie:cookie.slice(0,-2)+'AA'}).then(r=>r.json())).authenticated,false);
  assert.equal(await authenticated(new Request(origin,{headers:{Cookie:cookie}}),{code,secret},Date.now()+31*86400000),false);
  assert.equal((await call('/api/admin/status',{cookie,bindings:{...env,ADMIN_CODE:code+' changed'}}).then(r=>r.json())).authenticated,false);
  const logout=await call('/api/admin/logout',{method:'POST',cookie});assert.match(logout.headers.get('Set-Cookie'),/Max-Age=0/);
  assert.equal((await call('/tools/qr/')).status,200);
});
test('rate limit and missing secrets fail closed; preview is isolated and never reads live credentials',async()=>{
  const blocked=await call('/api/admin/login',{method:'POST',body:{code},bindings:{...env,ADMIN_LOGIN_LIMIT:{limit:async()=>({success:false})}}});assert.equal(blocked.status,429);
  assert.equal((await call('/api/admin/login',{method:'POST',body:{code},bindings:{}})).status,503);
  assert.equal((await call('/api/admin/login',{method:'POST',body:{code:'dashboard-demo'}})).status,401);
  const preview=await call('/api/admin/login',{host:demo,method:'POST',body:{code:'dashboard-demo'},bindings:{}});
  assert.equal(preview.status,200);const cookie=preview.headers.get('Set-Cookie').split(';')[0];
  assert.equal((await call('/api/admin/usage',{host:demo,cookie,bindings:{}}).then(r=>r.json())).preview,true);
  assert.equal((await call('/api/admin/usage',{cookie})).status,401);
});
test('analytics query and seven-day aggregation use the UTC reset and account-wide total',async()=>{
  const now=Date.parse('2026-12-04T00:05:00Z');
  const window=usageWindow(now);assert.equal(window.today,'2026-12-04');assert.equal(window.first,'2026-11-28');assert.equal(window.resetAt,'2026-12-05T00:00:00.000Z');
  const row={count:2,sum:{totalNeurons:1200}};
  const account={today:[row],models:[{...row,dimensions:{modelId:'test'}}],history:[{...row,dimensions:{date:'2026-12-04'}}]};
  const result=await fetchUsage({CF_ACCOUNT_ID:'a'.repeat(32),CF_ANALYTICS_TOKEN:'secret'},now,async(url,opts)=>{
    assert.equal(url,'https://api.cloudflare.com/client/v4/graphql');assert.equal(opts.headers.Authorization,'Bearer secret');const q=JSON.parse(opts.body).query;assert.match(q,/date:"2026-12-04"/);assert.match(q,/totalNeurons/);return Response.json({data:{viewer:{accounts:[account]}}});
  });
  assert.equal(result.used,1200);assert.equal(result.remaining,8800);assert.equal(result.history.length,7);assert.equal(result.history[0].neurons,0);
  assert.throws(()=>normalizeUsage({},now));
  await assert.rejects(fetchUsage({CF_ACCOUNT_ID:'a'.repeat(32),CF_ANALYTICS_TOKEN:'secret'},now,async()=>Response.json({errors:[{message:'bad query'}]})));
});

test('configuration diagnostics report only redacted binding states and never expose preview credentials',async()=>{
  const result=await call('/api/admin/status?diagnostic=1',{bindings:{ADMIN_CODE:code,ADMIN_SESSION_SECRET:'short',CF_ACCOUNT_ID:'bad',CF_ANALYTICS_TOKEN:'private-token'}});
  const body=await result.text();
  assert.deepEqual(JSON.parse(body),{authenticated:false,configured:false,preview:false,diagnosticVersion:1,environment:'production',bindings:{ADMIN_CODE:'ok',ADMIN_SESSION_SECRET:'invalid',CF_ACCOUNT_ID:'invalid',CF_ANALYTICS_TOKEN:'ok',ADMIN_LOGIN_LIMIT:'missing'}});
  assert.ok(!body.includes(code)&&!body.includes('short')&&!body.includes('private-token'));
  const missing=await call('/api/admin/status?diagnostic=1',{bindings:{}}).then(r=>r.json());
  assert.equal(missing.bindings.ADMIN_CODE,'missing');assert.equal(missing.bindings.ADMIN_SESSION_SECRET,'missing');
  const preview=await call('/api/admin/status?diagnostic=1',{host:demo,bindings:env}).then(r=>r.json());
  assert.equal(preview.environment,'preview');assert.equal(preview.bindings,undefined);
  const normal=await call('/api/admin/status?diagnostic=1').then(r=>r.json());
  assert.equal(normal.configured,true);assert.equal(normal.bindings,undefined);
  const login=await call('/api/admin/login',{method:'POST',body:{code}});
  const cookie=login.headers.get('Set-Cookie').split(';')[0];
  const loggedIn=await call('/api/admin/status?diagnostic=1',{cookie}).then(r=>r.json());
  assert.equal(loggedIn.bindings.ADMIN_CODE,'ok');assert.equal(loggedIn.bindings.ADMIN_SESSION_SECRET,'ok');
});
