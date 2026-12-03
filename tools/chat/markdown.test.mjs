import test from 'node:test';
import assert from 'node:assert/strict';
import {renderMarkdown} from './markdown.mjs';
import {previewResponse} from './preview-tests.mjs';

// Minimal DOM double: no HTML parser, so this also catches accidental innerHTML usage.
class Node {
  constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.style={};}
  append(...items){this.children.push(...items);}
  set textContent(value){this.children=[value];}
  get textContent(){return this.children.map(x=>typeof x==='string'?x:x.textContent).join('');}
  set innerHTML(_){throw Error('Raw HTML is forbidden');}
}
const doc={createElement:tag=>new Node(tag,doc)};
const origin='https://joelmontgomery.graphics';
function render(text){const root=doc.createElement('div');renderMarkdown(root,text,origin);return root;}
function find(root,tag){return root.children.flatMap(x=>typeof x==='string'?[]:[...(x.tag===tag?[x]:[]),...find(x,tag)]);}
test('preview fixture renders semantic Markdown without losing link labels',async()=>{
  const {reply}=await previewResponse('localhost','initiate test 11').json();
  const root=render(reply);
  assert.equal(find(root,'h3')[0].textContent,'Adding a table');
  assert.equal(find(root,'strong')[0].textContent,'Open your design');
  assert.equal(find(root,'em')[0].textContent,'Elements');
  const ol=find(root,'ol')[0];assert.equal(ol.children.length,3);
  assert.equal(find(ol.children[1],'ul')[0].children.length,2);
  assert.equal(find(root,'table').length,1);
  assert.equal(find(root,'th').length,2);
  assert.equal(find(root,'blockquote').length,1);
  assert.equal(find(root,'hr').length,1);
  assert.equal(find(root,'pre')[0].textContent,'const name = "Table";\nconsole.log(name);');
  assert.deepEqual(find(root,'a').map(a=>[a.textContent,a.href]),[['Design Utilities',origin+'/tools/'],['Shape Mask Converter',origin+'/tools/shape-mask/']]);
  assert.equal(find(root,'del')[0].textContent,'Old setting');
});
test('unsafe markup and code stay text, links retain the existing URL policy',()=>{
  const root=render('<img src=x onerror=alert(1)> <script>alert(1)</script>\n\n[Bad](javascript:alert(1)) [Bad](//evil.example) https://user@evil.example/\n\n'+String.fromCharCode(96)+'https://example.com/'+String.fromCharCode(96)+'\n\n**[PDF Inspector](/tools/pdf-inspector/)**');
  assert.equal(find(root,'img').length,0);assert.equal(find(root,'script').length,0);
  assert.match(root.textContent,/<img src=x/);
  assert.equal(find(root,'code')[0].textContent,'https://example.com/');
  assert.equal(find(root,'a').length,1);
  assert.equal(find(root,'a')[0].href,origin+'/tools/pdf-inspector/');
  assert.equal(find(root,'a')[0].rel,'noopener noreferrer');
});
test('ordinary text, unclosed code fences and identifiers remain readable',()=>{
  assert.equal(render('One line\nAnother line').textContent,'One line\nAnother line');
  assert.equal(render('file_name_here').textContent,'file_name_here');
  assert.equal(find(render('~~~js\nconst x = 1;'),'pre')[0].textContent,'const x = 1;');
});
