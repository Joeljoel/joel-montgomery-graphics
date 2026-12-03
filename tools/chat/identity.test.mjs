import test from 'node:test';
import assert from 'node:assert/strict';
import {shouldAskKris, addIdentityQuestion} from '../../workers/chat/identity.mjs';

const user = content => ({role:'user',content});
const assistant = content => ({role:'assistant',content});

test('requires both style cues, tolerates dot variants and uses recent context',()=>{
  for(const punctuation of ['..','...','....','…'])
    assert.equal(shouldAskKris([user('can u help'+punctuation)]),true);
  assert.equal(shouldAskKris([user('can u help?')]),false);
  assert.equal(shouldAskKris([user('can you help...')]),false);
  assert.equal(shouldAskKris([user('can u help'),assistant('Sure.'),user('just checking...')]),true);
  assert.equal(shouldAskKris([user('u and 1..2')]),false);
  assert.equal(shouldAskKris([user('https://example.com/u ...')]),false);
  assert.equal(shouldAskKris([user('He wrote "can u help..."')]),false);
});

test('does not ask again or infer a name after an introduction or correction',()=>{
  const input=[user('hey u....')];
  assert.equal(shouldAskKris(input,true),false);
  assert.equal(shouldAskKris([...input,assistant('Is this Kris?'),user('no...')]),false);
  assert.equal(shouldAskKris([user("I'm Non, can u help...")]),false);
  assert.equal(shouldAskKris([user('not Kris, can u help...')]),false);
  assert.equal(shouldAskKris([user('I am trying to see if u can help...')]),true);
  assert.equal(addIdentityQuestion('Sure. Is this Kris?',input,false),'Sure. Is this Kris?');
  assert.equal(addIdentityQuestion('Sure.',input,false),'Sure.\n\nIs this Kris?');
});
