import { captureAttachment, restoreAttachment, attachedFile, clearAttachment, lockAttachment, runAttachment, takeAttachment, attachmentChoices } from './attachments.js';

import { createAttachmentRenderer } from './message-attachments.mjs?v=thread-gallery-1';

import { imageHistory, appendVersion, stepVersion, displayedVersion } from './image-history.mjs?v=thread-gallery-1';
import { readChatReply } from './reply-format.mjs';
import { renderMarkdown } from './markdown.mjs';
import { previewResponse } from './preview-tests.mjs';
import { imageIntent, imageSize, isImageEdit, isRasterImage, prepareReference, requestImage, previewImage, appendGeneratedImage, registerAttachmentLightbox, fetchAccessPolicy, overseasImageNote, imageError } from './images.mjs?v=thread-gallery-2';

const endpoint = 'https://jm-chat.joelmontgomery11.workers.dev/api/chat';
const form = document.querySelector('#composer');
const prompt = document.querySelector('#prompt');
const log = document.querySelector('#messages');
const status = document.querySelector('#status');
const reset = document.querySelector('#reset');
const send = document.querySelector('#send');
const imageURLs = new Set();
const attachmentRenderer = createAttachmentRenderer(document, URL, (card,file,url)=>
  registerAttachmentLightbox(card,file,url,()=>!send.disabled));
const chatCard=log.closest('.card');
// The embedded frame grows with its contents. Its own viewport height is not
// a stable budget; use the outer document's viewport instead.
function resizeChat() {
  let viewport=window.innerHeight, top=chatCard.getBoundingClientRect().top+window.scrollY;
  try {
    if(window.parent!==window){
      viewport=window.parent.innerHeight;
      const frame=window.frameElement;
      const slot=frame?.closest('.utilities-frame-slot')||frame;
      if(slot)top+=slot.getBoundingClientRect().top+window.parent.scrollY;
    }
  }catch{/* Use the local viewport when embedded across origins. */}
  const overhead=chatCard.getBoundingClientRect().height-log.getBoundingClientRect().height;
  const available=Math.max(160,Math.floor(viewport-top-overhead-24));
  const value=available+'px';
  if(log.style.getPropertyValue('--chat-available-height')!==value){
    const atEnd=log.scrollHeight-log.scrollTop-log.clientHeight<24;
    log.style.setProperty('--chat-available-height',value);
    if(atEnd)log.scrollTop=log.scrollHeight;
  }
}
const chatResizeObserver=new ResizeObserver(resizeChat);
chatResizeObserver.observe(chatCard);
chatResizeObserver.observe(form);
window.addEventListener('resize',resizeChat);
try{if(window.parent!==window)window.parent.addEventListener('resize',resizeChat);}catch{}
resizeChat();
const live = ['joelmontgomery.graphics', 'www.joelmontgomery.graphics'].includes(location.hostname);
const regionNote=document.querySelector('#region-note');
let overseas=false, policyPromise=null, previewReservations=0, preview9BTest=false, preview9BReservations=0;
function showRegion(value){overseas=value;regionNote.hidden=!value;regionNote.textContent=value?overseasImageNote:'';}
function accessPolicy(){
  if(!live)return Promise.resolve({overseas,defaultModel:overseas?'schnell':'klein-4b'});
  if(!policyPromise)policyPromise=fetchAccessPolicy(endpoint).then(result=>{showRegion(result.overseas);return result;}).catch(error=>{policyPromise=null;throw error;});
  return policyPromise;
}
if(live)accessPolicy().catch(()=>{});
function reservePreview(model){
  if(overseas&&previewReservations>=4)throw Error('Image generation limit reached. Try again later.');
  if(preview9BTest&&model==='klein-9b'){
    if(preview9BReservations>=2)throw Error(imageError(429,{error:'klein_9b_limit'}));
    preview9BReservations++;
  }
  if(overseas)previewReservations++;
}
const root = {};
const forks = new Map();
let active = {turns: [], choices: new Map(), draft: '', attachment: null, pendingFile: null, imageVariants:new Map()};

function forkAt(i, draft = '', attachment = null) {
  const turns = active.turns.slice(0, i);
  const point = turns.at(-1) || root;
  const options = forks.get(point) || [active];
  const choices = new Map();
  for (const ancestor of [root, ...turns]) {
    if (active.choices.has(ancestor)) choices.set(ancestor, active.choices.get(ancestor));
  }
  choices.set(point, options.length);
  const branch = {turns, choices, draft, attachment, pendingFile: turns.at(-1)?.pendingFile ?? null, imageVariants:new Map(turns.filter(turn=>active.imageVariants.has(turn)).map(turn=>[turn,active.imageVariants.get(turn)]))};
  options.push(branch);
  forks.set(point, options);
  return branch;
}

function saveDraft() {
  active.draft = prompt.value;
  active.attachment = captureAttachment();
}

async function selectBranch(branch, point) {
  const oldAnchor = log.querySelector('[data-switching]');
  const top = oldAnchor?.getBoundingClientRect().top;
  saveDraft();
  active = branch;
  for (const ancestor of [root, ...active.turns]) {
    const options = forks.get(ancestor);
    if (options) options[active.choices.get(ancestor) || 0] = active;
  }
  prompt.value = active.draft;
  status.textContent = '';
  log.replaceChildren();
  if (forks.has(root)) {
    const row = document.createElement('div');
    log.append(row);
    addNavigator(row, root);
  }
  active.turns.forEach(renderTurn);
  const anchor = log.querySelectorAll('.branch-nav')[[root, ...active.turns].filter(key => forks.has(key)).indexOf(point)];
  if (anchor && top !== undefined) log.scrollTop += anchor.getBoundingClientRect().top - top;
  await restoreAttachment(active.attachment);
  showFileChoices();
  prompt.focus({preventScroll: true});
}

function addNavigator(parent, point) {
  const options = forks.get(point);
  const index = active.choices.get(point) || 0;
  const nav = document.createElement('span');
  nav.className = 'branch-nav';
  for (const step of [-1, 1]) {
    const arrow = document.createElement('button');
    arrow.type = 'button';
    const path = step < 0 ? 'M10 3 5 8l5 5' : 'm6 3 5 5-5 5';
    arrow.innerHTML = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + path + '"/></svg>';
    arrow.setAttribute('aria-label', step < 0 ? 'Previous branch' : 'Next branch');
    arrow.disabled = !options[index + step];
    arrow.onclick = () => {
      if (send.disabled) return;
      nav.dataset.switching = '';
      selectBranch(options[index + step], point);
    };
    nav.append(arrow);
    if (step < 0) nav.append((index + 1) + '/' + options.length);
  }
  parent.prepend(nav);
}

function addAction(message, label, start) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'turn-action';
  button.title = label;
  button.setAttribute('aria-label', label);
  const glyph = message.classList.contains('user')
    ? '<path d="m4 16-1 5 5-1L20 8l-4-4zM14 6l4 4"/>'
    : '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="6" r="2"/><path d="M6 7v10m0-3c7 0 12-1 12-6"/>';
  button.innerHTML = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + glyph + '</svg>';
  button.onclick = () => {
    if (send.disabled) return;
    button.dataset.switching = '';
    const branch = start();
    selectBranch(branch, branch.turns.at(-1) || root);
  };
  message.append(button);
}

function addTurnActions(user, assistant, turn, i) {
  addAction(user, 'Edit', () => forkAt(i, turn.draft, turn.attachment));
  addAction(assistant, 'Branch from here', () => forkAt(i + 1));
  if (forks.has(turn)) {
    const controls = document.createElement('span');
    controls.className = 'fork-controls';
    controls.append(assistant.querySelector('.turn-action'));
    addNavigator(controls, turn);
    assistant.append(controls);
  }
}

function renderTurn(turn, i) {
  const user = appendMessage('user', turn.display, turn.attachment);
  const assistant = appendMessage('assistant', turn.reply);
  if (turn.image) renderImage(assistant.querySelector('.message-body'),turn);
  addTurnActions(user, assistant, turn, i);
}


function appendMessage(role, content, attachment = null) {
  const message = document.createElement('div');
  const author = document.createElement('strong');
  message.className = role;
  author.className = 'message-author';
  author.textContent = role === 'user' ? 'You' : 'JoelGPT';
  message.append(author);
  if (role === 'user' && attachment?.file) {
    message.append(attachmentRenderer.render(attachment.file));
  }
  const body = document.createElement('div');
  body.className = 'message-body';
  if (role === 'assistant') renderMarkdown(body, content, location.origin);
  else body.textContent = content;
  message.append(body);
  log.append(message);
  log.scrollTop = log.scrollHeight;
  return message;
}

reset.onclick = () => {
  clearAttachment();
  for (const url of imageURLs) URL.revokeObjectURL(url);
  imageURLs.clear();
  attachmentRenderer.clear();
  forks.clear();
  active = {turns: [], choices: new Map(), draft: '', attachment: null, pendingFile: null, imageVariants:new Map()};
  log.replaceChildren();
  status.textContent = '';
  reset.hidden = true;
  showFileChoices();
  prompt.focus();
};

function historyFor(turn,branch=active) {
  return imageHistory(turn.image,branch.imageVariants.get(turn));
}
function renderImage(parent,turn) {
  const branch=active;
  const current=()=>historyFor(turn,branch);
  const image=displayedVersion(current());
  function refreshInline() {
    parent.querySelector('.generated-image')?.remove();
    renderImage(parent,turn);
  }
  appendGeneratedImage(parent,image,{
    history:current,
    selectVersion:step=>{
      if(send.disabled||active!==branch)return current();
      const next=stepVersion(current(),step);
      branch.imageVariants.set(turn,next);
      refreshInline();
      return next;
    },
    canRegenerate:()=>!send.disabled,
    regenerate:async(model,confirmed)=>{
      if(send.disabled)throw Error('Finish the current request first.');
      if(active!==branch)throw Error('Switch back to this conversation first.');
      send.disabled=reset.disabled=true;lockAttachment(true);log.classList.add('waiting');
      try {
        const policy=await accessPolicy();
        const reference=image.reference;
        if(policy.overseas&&(model!=='schnell'||reference))throw Error(overseasImageNote);
        const encoded=live&&reference?await prepareReference(reference):undefined;
        if(!live)reservePreview(model);
        const blob=live?await requestImage(endpoint,image.prompt,image.size,encoded,model,confirmed):await previewImage(model);
        const url=URL.createObjectURL(blob);imageURLs.add(url);
        const nextImage={...image,blob,url,model,overseas:policy.overseas};
        branch.imageVariants.set(turn,appendVersion(current(),nextImage));
        refreshInline();
        if(!document.querySelector('.image-lightbox[open]'))parent.querySelector('.regenerate-main')?.focus({preventScroll:true});
        return nextImage;
      }finally{
        log.classList.remove('waiting');lockAttachment(false);send.disabled=reset.disabled=false;
      }
    }
  });
}

async function getReply(messages) {
  if (!live) {
    await new Promise(resolve => setTimeout(resolve, 950));
    const simulated = previewResponse(location.hostname, messages.at(-1)?.content);
    if (simulated) return readChatReply(simulated);
    return 'This is a preview reply from JoelGPT. Send another message to try the conversation layout.';
  }
  const response = await fetch(endpoint, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, identityPrompted: active.turns.some(turn => /\bis this kris\s*\?/i.test(turn.reply)) }), signal: AbortSignal.timeout(60000)
  });
  return readChatReply(response);
}

prompt.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
    event.preventDefault();
    if (!event.repeat && !send.disabled) form.requestSubmit();
  }
});

let selectedAction = '';

function showFileChoices() {
  const choices = document.querySelector('#file-choices');
  choices.replaceChildren();
  if (!active.pendingFile) return;
  for (const {key,label} of attachmentChoices(active.pendingFile.attachment)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.onclick = () => {
      if (send.disabled || attachedFile()) return;
      selectedAction = key;
      prompt.value = label;
      form.requestSubmit();
    };
    choices.append(button);
  }
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.textContent = 'Cancel file task';
  cancel.onclick = () => {
    if (send.disabled || attachedFile()) return;
    prompt.value = 'Cancel file task';
    form.requestSubmit();
  };
  choices.append(cancel);
}

const cancelFile = text => /^(?:cancel(?: (?:the )?file(?: task)?)?|forget (?:the |this )?file|never mind|nevermind)[.!]?$/i.test(text);
const ordinaryQuestion = text => /^(?:what (?:is|are) (?!the (?:trim|bleed|page|size)|this\b)|how (?:do|can) i (?!.*\b(?:this|attached|file)\b)|tell me about|explain|who |when |where |hello\b|hi\b|thanks\b|initiate test\b)/i.test(text);

form.onsubmit = async event => {
  event.preventDefault();
  const draft = prompt.value;
  const content = draft.trim();
  const file = attachedFile();
  if ((!file && !content) || send.disabled) return;
  let attachment;
  try { attachment = file ? takeAttachment() : null; }
  catch (error) { status.textContent = error.message; return; }
  const chosen = selectedAction;
  selectedAction = '';
  const priorPending = active.pendingFile;
  const task = attachment ? {attachment, instruction:content} : priorPending;
  const lastTurn=active.turns.at(-1);
  const lastImage = lastTurn?.image ? displayedVersion(historyFor(lastTurn)) : null;
  const demo = !live && /^initiate test (12|13|15)$/i.test(content);
  if(demo){showRegion(/13$/i.test(content));previewReservations=0;preview9BTest=/15$/i.test(content);preview9BReservations=0;}
  const rasterTask = isRasterImage(task?.attachment.file);
  const explicitNew = /\b(?:from scratch|without (?:the|this|a) reference|ignore (?:the|this) (?:image|reference))\b/i.test(content);
  const referenceFile = rasterTask && !explicitNew ? task.attachment.file : null;
  const imaging = (!attachment || rasterTask) && !chosen && (demo || imageIntent(content,{hasReference:!!referenceFile,previousImage:!!lastImage}));
  const previous = active.turns.filter(turn => !turn.fileTurn).slice(-3);
  const messages = previous.flatMap(turn => [
    {role:'user', content:turn.draft.trim()}, {role:'assistant', content:turn.reply.slice(0, 2000)}
  ]);
  messages.push({role:'user', content});
  log.classList.add('waiting');
  send.disabled = reset.disabled = true;
  lockAttachment(true);
  const display = content;
  const outgoing = appendMessage('user', display, attachment);
  prompt.value = '';
  prompt.focus({preventScroll: true});
  status.textContent = '';
  let pending;
  const indicatorTimer = setTimeout(() => {
    pending = document.createElement('p');
    pending.className = 'assistant pending';
    pending.textContent = imaging ? 'Generating image…' : task && (attachment || chosen || !ordinaryQuestion(content)) ? 'Processing file…' : 'Thinking…';
    log.append(pending);
    log.scrollTop = log.scrollHeight;
  }, 220);
  try {
    let reply, image, fileTurn = false;
    let nextPending = priorPending;
    if (imaging) {
      try {
        const editing = !referenceFile && lastImage && isImageEdit(content);
        const size = demo || !live ? '1024x1024' : imageSize(content, editing ? lastImage.size : undefined);
        const policy=await accessPolicy();
        const reference = referenceFile || (editing && lastImage.blob) || null;
        if(policy.overseas&&reference)throw Error(overseasImageNote+' Reference-image editing is not available.');
        const model=policy.defaultModel;
        const encoded = live && reference ? await prepareReference(reference) : undefined;
        if(!live)reservePreview(model);
        const blob = live ? await requestImage(endpoint,content,size,encoded,model) : await previewImage(model);
        const url = URL.createObjectURL(blob); imageURLs.add(url);
        image = {blob,url,size,sample:!live,model,overseas:policy.overseas,prompt:demo?'a beaver building a dam':content,reference};
        reply = live ? 'Here’s your generated image.' : 'Preview: a published sample, not a new generation.';
        if (rasterTask) nextPending = null;
      } catch (error) {
        if (!rasterTask) throw error;
        nextPending = task;
        reply = (error.message || 'Could not generate an image.') + '\nYour reference is still available. Try your image request again or cancel the file task.';
        fileTurn = true;
      }
    } else if (!attachment && task && cancelFile(content)) {
      reply = 'File task cancelled.';
      nextPending = null;
      fileTurn = true;
    } else if (rasterTask) {
      if (attachment) {
        nextPending = task;
        reply = 'What would you like me to create or change using this image?';
        fileTurn = true;
      } else if (!ordinaryQuestion(content) && /\b(?:image|photo|picture|reference|describe|analyse|analyze)\b/i.test(content)) {
        reply = 'I can generate or edit images using your reference. Image analysis is not currently supported.';
        fileTurn = true;
      }
    } else if (task && (attachment || chosen || !ordinaryQuestion(content))) {
      const instruction = attachment ? content : [task.instruction, content].filter(Boolean).join('\n');
      try {
        const result = await runAttachment(task.attachment, instruction, endpoint, live, {
          followup:!attachment, selectedAction:chosen
        });
        reply = result.reply;
        nextPending = result.pending ? {...task, instruction:instruction.slice(-2000)} : null;
        fileTurn = reply !== null;
        if (!fileTurn) nextPending = task;
      } catch (error) {
        // A file submission is already in the conversation. Keep it there and
        // retain its local snapshot for a retry, not in the next composer.
        reply = 'Could not process the file: ' + (error.message || 'Unknown error') + '\nYou can retry or cancel the file task.';
        nextPending = task;
        fileTurn = true;
      }
    }
    if (reply == null) reply = await getReply(messages);
    const assistant = appendMessage('assistant', reply);
    active.pendingFile = nextPending;
    const turn = {draft, display, reply, attachment, fileTurn: fileTurn || (rasterTask && !!attachment), image, pendingFile:nextPending};
    active.turns.push(turn);
    if(image)renderImage(assistant.querySelector('.message-body'),turn);
    showFileChoices();
    addTurnActions(outgoing, assistant, turn, active.turns.length - 1);
    reset.hidden = false;
    status.textContent = '';
  } catch (error) {
    outgoing.remove();
    if (!prompt.value) prompt.value = draft;
    status.textContent = error instanceof TypeError ? 'Could not connect to the chat service.' : error.message;
  } finally {
    clearTimeout(indicatorTimer);
    pending?.remove();
    log.scrollTop = log.scrollHeight;
    log.classList.remove('waiting');
    lockAttachment(false);
    send.disabled = reset.disabled = false;
    prompt.focus();
  }
};
