import test from 'node:test';
import assert from 'node:assert/strict';
import {imageInput,handleImage,IMAGE_MODEL,IMAGE_MODELS} from '../../workers/chat/images.mjs';
import {imageIntent,imageSize,isImageEdit,isRasterImage,generatedBlob,imageError,sampleURL,availableImageModels} from './images.mjs';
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
  assert.equal(imageIntent('Draw a beaver in a hat'),true);
  assert.equal(imageIntent('Turn this into a watercolour',{hasReference:true}),true);
  assert.equal(imageIntent('Remove the background',{hasReference:true}),true);
  assert.equal(imageIntent('What is this?',{hasReference:true}),false);
  assert.equal(imageIntent('Describe this image',{hasReference:true}),false);
  assert.equal(imageIntent('',{hasReference:true}),false);
  assert.equal(isRasterImage(new File(['x'],'test.png',{type:'image/png'})),true);
  assert.equal(isRasterImage(new File(['x'],'test.pdf',{type:'application/pdf'})),false);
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

test('image models are allowlisted; 9B requires confirmation and Schnell cannot take references',()=>{
  assert.equal(imageInput({...basic,model:'klein-9b'}),null);
  assert.equal(imageInput({...basic,model:'klein-9b',confirmed:true}).model,'klein-9b');
  assert.equal(imageInput({...basic,model:'other',confirmed:true}),null);
  assert.equal(imageInput({...basic,model:'schnell',reference:png}),null);
  assert.equal(availableImageModels({}).find(m=>m.key==='schnell').disabled,true);
  assert.equal(availableImageModels(null).find(m=>m.key==='schnell').disabled,false);
});
test('regeneration sends the correct request for each selected model',async()=>{
  let model,input;
  const env={IMAGE_LIMIT:{limit:async()=>({success:true})},OVERSEAS_IMAGE_QUOTA:{idFromName:key=>key,get:()=>({fetch:async()=>Response.json({allowed:true})})},AI:{run:async(m,i)=>{model=m;input=i;return {image:png};}}};
  const run=body=>handleImage(req(body),env,{},()=>false);
  assert.equal((await run({...basic,model:'schnell'})).status,200);
  assert.equal(model,IMAGE_MODELS.schnell);assert.deepEqual(input,{prompt:basic.prompt,steps:4});
  assert.equal((await run({...basic,model:'klein-9b',confirmed:true,reference:png})).status,200);
  assert.equal(model,IMAGE_MODELS['klein-9b']);
  const form=await new Response(input.multipart.body,{headers:{'Content-Type':input.multipart.contentType}}).formData();
  assert.equal(form.get('prompt'),basic.prompt);assert.equal(form.get('width'),'1024');assert.equal(form.get('input_image_0').type,'image/png');
});

test('overseas model and hourly quota errors are distinct',()=>{
  assert.match(imageError(403,{error:'overseas_image_model'}),/FLUX.1 Schnell/);
  assert.equal(imageError(429,{error:'overseas_image_limit'}),'Image generation limit reached. Try again later.');
  assert.equal(availableImageModels(null,true).filter(m=>!m.disabled).map(m=>m.key).join(','),'schnell');
});

test('Klein 9B limit uses the requested message without numerical allowances',()=>{
  assert.equal(imageError(429,{error:'klein_9b_limit'}),'Klein 9B is an expensive model and generations are limited. Switch to a cheaper model, or try again later');
});

import {imageHistory,appendVersion,stepVersion,displayedVersion,defaultRegenerationModel} from './image-history.mjs';
test('regenerated versions are retained, selected and isolated across branches',()=>{
  const original={model:'klein-4b',url:'first'}, second={model:'klein-9b',url:'second'}, third={model:'schnell',url:'third'};
  const start=imageHistory(original);
  const two=appendVersion(start,second);
  const old=stepVersion(two,-1);
  const three=appendVersion(old,third);
  assert.equal(displayedVersion(two),second);
  assert.equal(displayedVersion(old),original);
  assert.deepEqual(three.versions,[original,second,third]);
  assert.equal(displayedVersion(three),third);
  assert.equal(displayedVersion(stepVersion(three,-1)),second);
  assert.equal(stepVersion(start,-1),start);
  assert.equal(stepVersion(three,1),three);
  assert.equal(start.versions.length,1);
  assert.equal(two.versions.length,2);
});
test('9B is never the default regeneration model even when viewing a 9B result',()=>{
  assert.equal(defaultRegenerationModel({model:'klein-9b'}),'klein-4b');
  assert.equal(defaultRegenerationModel({model:'klein-4b'}),'klein-4b');
  assert.equal(defaultRegenerationModel({model:'schnell'}),'schnell');
  assert.equal(defaultRegenerationModel({model:'klein-9b',overseas:true}),'schnell');
});
