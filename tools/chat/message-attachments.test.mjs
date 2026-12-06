import test from 'node:test';
import assert from 'node:assert/strict';
import { attachmentExtension, attachmentSize, createAttachmentRenderer } from './message-attachments.mjs';

class Element {
  constructor(tag) { this.tag = tag; this.children = []; this.handlers = {}; this.hidden = false; }
  append(...children) { for (const child of children) { child.parent = this; this.children.push(child); } }
  setAttribute(name, value) { this[name] = value; }
  addEventListener(name, handler) { this.handlers[name] = handler; }
  remove() { this.parent.children = this.parent.children.filter(child => child !== this); }
}
const document = { createElement: tag => new Element(tag) };
function setup() {
  const created = [], revoked = [];
  const renderer = createAttachmentRenderer(document, {
    createObjectURL(file) { created.push(file); return 'blob:preview-' + created.length; },
    revokeObjectURL(url) { revoked.push(url); }
  });
  return { renderer, created, revoked };
}

test('file extensions and sizes remain concise and handle unusual names', () => {
  assert.equal(attachmentExtension('Kitchen.PNG'), 'PNG');
  assert.equal(attachmentExtension('report.final.doc'), 'DOC');
  assert.equal(attachmentExtension('example.exe'), 'EXE');
  assert.equal(attachmentExtension('README'), 'FILE');
  assert.equal(attachmentSize(512), '512 B');
  assert.equal(attachmentSize(2048), '2 KB');
  assert.equal(attachmentSize(1572864), '1.5 MB');
});

test('raster previews reuse one local URL when branches render again and clear on reset', () => {
  const { renderer, created, revoked } = setup();
  const file = { name: 'Kitchen.png', type: 'image/png', size: 2048 };
  const first = renderer.render(file);
  const [visual, details] = first.children;
  const [badge, thumbnail] = visual.children;
  assert.equal(badge.textContent, 'PNG');
  assert.equal(thumbnail.src, 'blob:preview-1');
  assert.equal(thumbnail.hidden, true);
  thumbnail.handlers.load();
  assert.equal(badge.hidden, true);
  assert.equal(thumbnail.hidden, false);
  assert.equal(details.children[0].textContent, 'Kitchen.png');
  assert.equal(details.children[1].textContent, 'PNG · 2 KB');
  const again = renderer.render(file);
  assert.equal(again.children[0].children[1].src, thumbnail.src);
  assert.deepEqual(created, [file]);
  renderer.clear();
  assert.deepEqual(revoked, ['blob:preview-1']);
  renderer.render(file);
  assert.equal(created.length, 2);
  renderer.clear();
  assert.deepEqual(revoked, ['blob:preview-1', 'blob:preview-2']);
});

test('non-previewable files render a safe text badge and never create a URL', () => {
  const { renderer, created } = setup();
  for (const [name, type, extension] of [
    ['report.pdf', 'application/pdf', 'PDF'],
    ['example.doc', 'application/msword', 'DOC'],
    ['example.exe', 'application/octet-stream', 'EXE'],
    ['<img onerror=alert(1)>.html', 'text/html', 'HTML'],
    ['vector.svg', 'image/svg+xml', 'SVG']
  ]) {
    const card = renderer.render({ name, type, size: 0 });
    assert.equal(card.children[0].children.length, 1);
    assert.equal(card.children[0].children[0].textContent, extension);
    assert.equal(card.children[1].children[0].textContent, name);
  }
  assert.deepEqual(created, []);
});

test('failed image decoding falls back to the extension badge', () => {
  const { renderer } = setup();
  const visual = renderer.render({ name: 'broken.webp', type: 'image/webp', size: 12 }).children[0];
  const [badge, thumbnail] = visual.children;
  thumbnail.handlers.error();
  assert.equal(visual.children.length, 1);
  assert.equal(badge.hidden, false);
  assert.equal(badge.textContent, 'WEBP');
});

test('only successfully decoded images become interactive gallery entries', () => {
  const registered=[];
  const renderer=createAttachmentRenderer(document,{createObjectURL:()=> 'blob:preview',revokeObjectURL(){}},(...args)=>registered.push(args));
  const file={name:'photo.png',type:'image/png',size:100};
  const card=renderer.render(file);
  assert.equal(card.tag,'button');
  assert.equal(card.disabled,true);
  assert.equal(registered.length,0);
  card.children[0].children[1].handlers.load();
  assert.equal(card.disabled,false);
  assert.deepEqual(registered,[[card,file,'blob:preview']]);
  const broken=renderer.render({name:'broken.png',type:'image/png',size:100});
  broken.children[0].children[1].handlers.error();
  assert.equal(broken.disabled,true);
  assert.equal(registered.length,1);
  assert.equal(renderer.render({name:'document.pdf',type:'application/pdf',size:100}).tag,'div');
});
