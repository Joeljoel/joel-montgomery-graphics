import test from 'node:test';
import assert from 'node:assert/strict';
import {previewResponse} from './preview-tests.mjs';
import {readChatReply, replyParts} from './reply-format.mjs';

const host = 'joelgpt-prompt-safety-and-links-joel-montgomery-graphics.joelmontgomery11.workers.dev';
const run = n => previewResponse(host, 'initiate test ' + n);

test('preview test messages are disabled on production and unrelated hosts', () => {
  for (const hostname of ['joelmontgomery.graphics','www.joelmontgomery.graphics',
    'joel-montgomery-graphics.joelmontgomery11.workers.dev','example.com',
    host + '.example.com']) {
    for (let n=1;n<=13;n++) assert.equal(previewResponse(hostname, 'initiate test '+String(n).padStart(2,'0')),null);
  }
  for (const text of ['initiate test 00','initiate test 12','please initiate test 01','initiate test 01 now','hello'])
    assert.equal(previewResponse(host,text),null);
  assert.equal(previewResponse(host,' INITIATE TEST 01 ').status,429);
  assert.equal(previewResponse('localhost','initiate test 01').status,429);
});

test('preview fixtures exercise the production chat response reader', async () => {
  await assert.rejects(readChatReply(run('13')), /^Error: JoelGPT is not available in your region$/);
  await assert.rejects(readChatReply(run('01')), /daily AI usage limit.*10 am AEST.*File conversions/);
  await assert.rejects(readChatReply(run('02')), /Message limit reached/);
  await assert.rejects(readChatReply(run('03')), /Chat is unavailable/);
  assert.throws(() => run('04'), TypeError);
  await assert.rejects(readChatReply(run('06')), /No reply received/);
  assert.match(await readChatReply(run('07')), /successful preview reply/);
  assert.match(await readChatReply(run('08')), /can’t share internal instructions/);
});

test('preview link fixture exercises the actual link formatter', async () => {
  const reply = await readChatReply(run('05'));
  const links = replyParts(reply,'https://'+host).filter(part => part.href);
  assert.deepEqual(links.map(part=>part.text), [
    'Shape Mask Converter','PDF Inspector','Bulk QR Code Generator',
    'Stretch & Repeat Converter','Cloudflare Dashboard'
  ]);
  assert.deepEqual(links.slice(0,3).map(part=>part.internal),[true,true,true]);
  assert.equal(links[4].internal,false);
});

test('Easil preview fixtures show source and no-documentation states', async () => {
  const good = await readChatReply(run('09'));
  assert.equal(replyParts(good,'https://'+host).find(p=>p.href).href,'https://support.easil.com/how-to-use-layers-in-easil/');
  assert.match(await readChatReply(run('10')),/couldn’t verify/);
});
