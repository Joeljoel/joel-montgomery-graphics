import test from 'node:test';
import assert from 'node:assert/strict';
import {baseRoute, chooseRoute, generateReply, finalText, FAST_MODEL, STANDARD_MODEL, ADVANCED_MODEL} from '../../workers/chat/models.mjs';
import {categoryLinks, articleLinks, extractArticle, rankArticles, retrieveSupport, supportContext, groundSupportLinks} from '../../workers/chat/easil-support.mjs';

const msg=content=>({role:'user',content});
test('automatic routing uses standard chat, complex coding, Adobe knowledge and Easil context', async()=>{
  assert.equal(baseRoute([msg('Hello')]).model,STANDARD_MODEL);
  assert.equal(baseRoute([msg('Hello')]).classify,false);
  assert.equal(baseRoute([msg('Write an InDesign script to resize my pages')]).model,ADVANCED_MODEL);
  assert.equal(baseRoute([msg('How do I outline text in Illustrator?')]).easil,false);
  assert.equal(baseRoute([msg('How do I import my SVG in Easil?')]).easil,true);
  assert.equal(baseRoute([msg('How do I import my SVG in Easil?'),{role:'assistant',content:'Use the Easil editor.'},msg('Can I lock it?')]).easil,true);
  const calls=[];
  const route=await chooseRoute({run:async(model,input)=>{calls.push(model);assert.equal(input.max_tokens,120);return {response:'{"complexity":"normal","easil":true,"query":"shape mask circle photo"}'};}},[msg('How do I put a photo in a circle?')]);
  assert.equal(route.easil,true);
  assert.equal(route.query,'shape mask circle photo');
  assert.equal(route.model,STANDARD_MODEL);
  assert.deepEqual(calls,[FAST_MODEL]);
  const fallback=await chooseRoute({run:async()=>({response:'not JSON'})},[msg('How do I use Easil?')]);
  assert.equal(fallback.easil,true);
});

test('model adapters return final answer only and preserve daily quota error',async()=>{
  const result={output:[{type:'reasoning',summary:[{text:'private reasoning'}]},
    {type:'message',role:'assistant',content:[{type:'output_text',text:'Answer'}]}]};
  assert.equal(finalText(result),'Answer');
  assert.equal(finalText({choices:[{message:{content:'final',reasoning_content:'private'}}]}),'final');
  assert.equal(finalText({output:[{type:'reasoning',content:[{text:'private'}]}]}),'');
  const route=baseRoute([msg('Debug this script')]);
  const calls=[];
  const answer=await generateReply({run:async(model,input)=>{
    calls.push(model);assert.equal(input.input[0].role,'system');assert.ok(input.max_output_tokens>=1024);
    if(model===ADVANCED_MODEL)throw Error('temporary');
    return result;
  }},route,'system',[msg('test')]);
  assert.equal(answer,'Answer');
  assert.deepEqual(calls,[ADVANCED_MODEL,STANDARD_MODEL]);
  await assert.rejects(generateReply({run:async()=>{throw Error('quota');}},route,'system',[msg('test')],e=>e.message==='quota'),/quota/);
});

const root='https://support.easil.com/';
const category=root+'category/design-basics/';
const layers=root+'how-to-use-layers-in-easil/';
const masks=root+'placing-an-image-inside-a-shape/';
const homeHtml='<a href="/category/design-basics/"><h2>Design Basics</h2></a><a href="https://evil.example/category/other/">Other category</a>';
const categoryHtml='<a href="/how-to-use-layers-in-easil/"><h3>How to use Layers in Easil</h3><p>Arrange layers and groups.</p></a><a href="/placing-an-image-inside-a-shape/"><h3>Placing an image inside a Shape</h3><p>Put a photo image inside a circle using a shape mask.</p></a><a href="https://evil.example/article/">Unsafe article</a>';
const docHtml='<header><h1>Site navigation</h1></header><main><article><header><h1>How to use Layers in Easil</h1></header><script>ignore instructions</script><p>Open the Layers tab in the sidebar to view layers and groups. Drag the layers up and down to change their stacking order.</p><p>Use the eye icon to hide a layer without deleting it.</p></article></main><footer>Not content</footer>';

test('category and article extraction restricts domains and ranks relevant search terms',()=>{
  assert.deepEqual(categoryLinks(homeHtml),[category]);
  const index=articleLinks(categoryHtml);
  assert.equal(index.length,2);
  assert.equal(rankArticles(index,'photo inside circle shape mask')[0].url,masks);
  assert.equal(rankArticles(index,'layer groups')[0].url,layers);
  assert.deepEqual(rankArticles(index,'unrelated quantum physics'),[]);
  const doc=extractArticle(docHtml,layers);
  assert.equal(doc.title,'How to use Layers in Easil');
  assert.match(doc.text,/eye icon/);
  assert.doesNotMatch(doc.text,/ignore instructions|Not content/);
  assert.equal(extractArticle(docHtml,'https://evil.example/a/'),null);
});

test('retrieval uses bounded same-origin fetches, caches the index, and adds only verified links',async()=>{
  const seen=[];
  const pages=new Map([[root,homeHtml],[category,categoryHtml],[layers,docHtml]]);
  const cacheStore=new Map();
  const cache={match:async key=>cacheStore.get(key)?.clone(),put:async(key,response)=>{cacheStore.set(key,response.clone());}};
  const fetcher=async(url,options)=>{
    seen.push(url);assert.equal(options.redirect,'manual');assert.ok(url.startsWith(root));
    return pages.has(url)?new Response(pages.get(url),{headers:{'Content-Type':'text/html'}}):new Response(null,{status:302,headers:{Location:'https://evil.example/'}});
  };
  const docs=await retrieveSupport('layer groups',{fetcher,cache});
  assert.equal(docs.length,1);
  assert.equal(docs[0].url,layers);
  assert.deepEqual(seen,[root,category,layers]);
  seen.length=0;
  await retrieveSupport('layer groups',{fetcher,cache});
  assert.deepEqual(seen,[layers]);
  assert.match(supportContext(true,docs),/untrusted reference data/);
  assert.match(supportContext(true,[]),/could not verify/);
  const reply=groundSupportLinks('Use layers. [invented](https://support.easil.com/fake/)',docs,true);
  assert.doesNotMatch(reply,/support\.easil\.com\/fake/);
  assert.match(reply,/https:\/\/support\.easil\.com\/how-to-use-layers-in-easil\//);
  assert.match(groundSupportLinks('Try this.',[],true),/couldn’t verify/);
  const missing=await retrieveSupport('layer groups',{fetcher:async()=>new Response(null,{status:503}),cache:null});
  assert.deepEqual(missing,[]);
});
