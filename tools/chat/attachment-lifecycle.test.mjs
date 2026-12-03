import test from 'node:test';
import assert from 'node:assert/strict';

test('file submission consumes the attachment only when the workflow finishes', async t => {
  const elements = new Map();
  const downloads = [];
  class Element {
    constructor() { this.children = []; this.value = ''; this.textContent = ''; this.hidden = true; this.disabled = false; }
    replaceChildren(...children) { this.children = children; this.value = children[0]?.value ?? ''; }
    append(...children) { this.children.push(...children); }
    click() { if (this.download) downloads.push(this.download); }
    remove() {}
  }
  const get = id => {
    if (!elements.has(id)) elements.set(id, new Element());
    return elements.get(id);
  };
  const previousDocument = globalThis.document, previousOption = globalThis.Option;
  globalThis.document = {getElementById:get, createElement:() => new Element(), body:new Element()};
  globalThis.Option = class { constructor(text,value) { this.text = text; this.value = value; } };
  t.mock.timers.enable({apis:['setTimeout']});
  try {
    const {attachedFile, captureAttachment, restoreAttachment, runAttachment, clearAttachment} = await import('./attachments.js');
    const good = new File(['Barcode\n12345\n67890'], 'codes.csv', {type:'text/csv'});
    await restoreAttachment({file:good,action:'barcode',sheet:''});
    const snapshot = captureAttachment();
    assert.equal(attachedFile(),good);
    assert.equal(get('prompt').required,false);
    assert.match(await runAttachment('Create barcodes', '', false), /Download started/);
    assert.deepEqual(downloads,['codes_InDesign.txt']);
    assert.equal(attachedFile(),null);
    assert.equal(captureAttachment(),null);
    assert.equal(get('attachment-name').textContent,'');
    assert.equal(get('attachment').value,'');
    assert.equal(get('file-options').hidden,true);
    assert.equal(get('detach').hidden,true);
    assert.equal(get('prompt').required,true);
    assert.equal(get('file-action').children.length,0);
    assert.equal(get('sheet').children.length,0);

    // Editing an earlier turn can still restore its file and selected utility.
    await restoreAttachment(snapshot);
    assert.equal(attachedFile(),good);
    assert.equal(get('file-action').value,'barcode');
    clearAttachment();

    // An ambiguous request offers a utility choice without discarding the file.
    await restoreAttachment({file:good,action:'',sheet:''});
    assert.equal(await runAttachment('Convert this', '', false),'Which utility would you like to use?');
    assert.equal(attachedFile(),good);
    assert.equal(get('file-choices').children.length,2);
    get('file-action').value='barcode';
    await runAttachment('Create barcodes', '', false);
    assert.equal(attachedFile(),null);
    assert.equal(get('file-choices').children.length,0);

    // Failed conversion keeps the file in the composer for correction or retry.
    const bad = new File(['Barcode\n"unclosed'], 'bad.csv', {type:'text/csv'});
    await restoreAttachment({file:bad,action:'barcode',sheet:''});
    await assert.rejects(runAttachment('Create barcodes', '', false),/Unclosed quoted field/);
    assert.equal(attachedFile(),bad);
    assert.equal(captureAttachment().file,bad);
    assert.equal(get('attachment-name').textContent,'bad.csv');
    assert.equal(get('file-options').hidden,false);
    clearAttachment();
    t.mock.timers.tick(60000);
  } finally {
    t.mock.timers.reset();
    globalThis.document = previousDocument;
    globalThis.Option = previousOption;
  }
});
