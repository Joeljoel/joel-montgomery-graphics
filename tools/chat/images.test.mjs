import test from 'node:test';
import assert from 'node:assert/strict';
import {imageInput,handleImage,IMAGE_MODEL} from '../../workers/chat/images.mjs';
import {imageIntent,imageSize,isImageEdit,generatedBlob,imageError,sampleURL} from './images.mjs';
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1sAAAAASUVORK5CYII=';
const req=body=>new Request('https://example.com/api/image',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
const basic={prompt:'a beaver building a dam',size:'1024x1024'};
test('image intent distinguishes common generation from utility and explanatory requests',()=>{
  assert.equal(imageIntent('Generate an image of a beaver'),true);
  assert.equal(imageIntent('Can u create an abstract blue background'),true);
  assert.equal(imageIntent('How do I generate an image?'),false);
  assert.equal(imageIntent('Create a QR code'),false);
  assert.equal(imageIntent('Make it brighter',{previousImage:true}),true);
  assert.equal(imageIntent('Make it brighter'),false);
  assert.equal(imageIntent('a beaver',{mode:true}),true);
  assert.equal(isImageEdit('remove the text'),true);
  assert.equal(imageSize('16:9'), '1024x576');
  assert.equal(imageSize('portrait'), '1024x1536');
  assert.match(sampleURL,/beaver_1024\.png$/);
});
test('image inputs validate sizes, prompt and bounded raster references',()=>{
  assert.equal(imageInput({...basic,size:'5000x5000'}),null);
  assert.equal(imageInput({...basic,prompt:''}),null);
  assert.equal(imageInput({...basic,reference:'not image'}),null);
  assert.equal(imageInput({...basic,reference:png}).reference[0],137);
});
test('image worker uses the documented multipart fields, preserves provider errors and rate limits',async()=>{
  let calls=0;
  const env={IMAGE_LIMIT:{limit:async()=>({success:true})},AI:{run:async(model,input)=>{
    calls++;assert.equal(model,IMAGE_MODEL);
    const form=await new Response(input.multipart.body,{headers:{'Content-Type':input.multipart.contentType}}).formData();
    assert.equal(form.get('prompt'),basic.prompt);assert.equal(form.get('width'),'1024');
    assert.equal(form.get('input_image_0').type,'image/png');return {image:png};
  }}};
  const headers={'Cache-Control':'no-store'};
  const result=await handleImage(req({...basic,reference:png}),env,headers,()=>false);
  assert.equal(result.status,200);assert.equal(generatedBlob(await result.json()).type,'image/png');
  env.IMAGE_LIMIT.limit=async()=>({success:false});
  assert.equal((await handleImage(req(basic),env,headers,()=>false)).status,429);
  assert.equal(calls,1);
  env.IMAGE_LIMIT.limit=async()=>({success:true});env.AI.run=async()=>{throw Error('content safety rejected');};
  assert.equal((await handleImage(req(basic),env,headers,()=>false)).status,422);
  const quota=await handleImage(req(basic),env,headers,()=>true);assert.equal(quota.status,429);
  assert.match(imageError(429,await quota.json()),/10 am AEST/);
});
