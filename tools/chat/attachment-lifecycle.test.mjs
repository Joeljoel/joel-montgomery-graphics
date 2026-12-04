import test from 'node:test';
import assert from 'node:assert/strict';

test('submitted attachments clear immediately but remain available for local follow-up', async t => {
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
    const {attachedFile, captureAttachment, restoreAttachment, takeAttachment, runAttachment, attachmentChoices} = await import('./attachments.js');
    const good = new File(['Barcode\n12345\n67890'], 'codes.csv', {type:'text/csv'});
    await restoreAttachment({file:good,action:'',sheet:''});
    assert.equal(attachedFile(),good);
    const snapshot = takeAttachment();
    assert.equal(snapshot.file,good);
    assert.equal(attachedFile(),null);
    assert.equal(captureAttachment(),null);
    assert.equal(get('attachment-name').textContent,'');
    assert.equal(get('attachment').value,'');
    assert.equal(get('file-options').hidden,true);
    assert.equal(get('detach').hidden,true);
    assert.equal(get('prompt').required,true);
    assert.equal(get('file-action').children.length,0);
    assert.equal(get('sheet').children.length,0);
    const unresolved = await runAttachment(snapshot,'Convert this','',false);
    assert.equal(unresolved.pending,true);
    assert.match(unresolved.reply,/What would you like/);
    assert.equal(attachedFile(),null);
    assert.deepEqual(attachmentChoices(snapshot).map(c=>c.key),['barcode','qr']);
    const unrelated = await runAttachment(snapshot,'Hello','',false,{followup:true});
    assert.deepEqual(unrelated,{reply:null,pending:true});
    const result = await runAttachment(snapshot,'Create barcodes','',false,{followup:true});
    assert.equal(result.pending,false);
    assert.match(result.reply,/Download started/);
    assert.deepEqual(downloads,['codes_InDesign.txt']);
    assert.equal(attachedFile(),null);
    // The original message can intentionally restore its attachment for edits.
    await restoreAttachment(snapshot);
    assert.equal(attachedFile(),good);
    const restored = takeAttachment();
    const selected = await runAttachment(restored,'Convert this','',false,{followup:true,selectedAction:'barcode'});
    assert.equal(selected.pending,false);
    assert.equal(attachedFile(),null);

    // Raster references share the same composer, with no conversion dropdown.
    const raster = new File(['image'], 'reference.png', {type:'image/png'});
    await restoreAttachment({file:raster,action:'',sheet:''});
    assert.equal(attachedFile(),raster);
    assert.equal(get('file-options').hidden,true);
    assert.equal(get('detach').hidden,false);
    const reference = takeAttachment();
    assert.equal(reference.file,raster);
    assert.equal(attachedFile(),null);
    assert.deepEqual(attachmentChoices(reference),[]);

    // A failed file operation does not repopulate the composer; its snapshot can be retained for retry.
    const bad = new File(['Barcode\n"unclosed'], 'bad.csv', {type:'text/csv'});
    await restoreAttachment({file:bad,action:'barcode',sheet:''});
    const failed = takeAttachment();
    await assert.rejects(runAttachment(failed,'Create barcodes','',false),/Unclosed quoted field/);
    assert.equal(failed.file,bad);
    assert.equal(attachedFile(),null);
    t.mock.timers.tick(60000);
  } finally {
    t.mock.timers.reset();
    globalThis.document = previousDocument;
    globalThis.Option = previousOption;
  }
});
