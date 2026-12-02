import { captureAttachment, restoreAttachment, attachedFile, clearAttachment, lockAttachment, runAttachment } from './attachments.js';

const endpoint = 'https://jm-chat.joelmontgomery11.workers.dev/api/chat';
const form = document.querySelector('#composer');
const prompt = document.querySelector('#prompt');
const log = document.querySelector('#messages');
const status = document.querySelector('#status');
const reset = document.querySelector('#reset');
const send = document.querySelector('#send');
const live = ['joelmontgomery.graphics', 'www.joelmontgomery.graphics'].includes(location.hostname);
const root = {};
const forks = new Map();
let active = {turns: [], choices: new Map(), draft: '', attachment: null};

function forkAt(i, draft = '', attachment = null) {
  const turns = active.turns.slice(0, i);
  const point = turns.at(-1) || root;
  const options = forks.get(point) || [active];
  const choices = new Map();
  for (const ancestor of [root, ...turns]) {
    if (active.choices.has(ancestor)) choices.set(ancestor, active.choices.get(ancestor));
  }
  choices.set(point, options.length);
  const branch = {turns, choices, draft, attachment};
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
  const user = appendMessage('user', turn.display);
  const assistant = appendMessage('assistant', turn.reply);
  addTurnActions(user, assistant, turn, i);
}


function appendReply(message, content) {
  const links = /\[([^\]\n]+)\]\(((?:https?:\/\/|\/(?!\/))[^\s<>)]*)\)|(?:https?:\/\/|\/tools\/)[^\s<>"\x60)\]]*/gi;
  let end = 0;
  for (const match of content.matchAll(links)) {
    const target = match[2] || match[0].replace(/[.,!?;:]+$/, '');
    let url;
    try {
      url = new URL(target, location.origin);
    } catch {
      continue;
    }
    if (!['http:', 'https:'].includes(url.protocol) ||
        (target.startsWith('/') && url.origin !== location.origin)) continue;
    const link = document.createElement('a');
    link.href = url.href;
    link.textContent = match[1] || target;
    link.target = url.origin === location.origin ? '_top' : '_blank';
    link.rel = 'noopener noreferrer';
    message.append(content.slice(end, match.index), link);
    end = match.index + (match[2] ? match[0].length : target.length);
  }
  message.append(content.slice(end));
}

function appendMessage(role, content) {
  const message = document.createElement('p');
  const author = document.createElement('strong');
  message.className = role;
  author.textContent = role === 'user' ? 'You' : 'JoelGPT';
  message.append(author);
  if (role === 'assistant') appendReply(message, content);
  else message.append(content);
  log.append(message);
  log.scrollTop = log.scrollHeight;
  return message;
}

reset.onclick = () => {
  clearAttachment();
  forks.clear();
  active = {turns: [], choices: new Map(), draft: '', attachment: null};
  log.replaceChildren();
  status.textContent = '';
  reset.hidden = true;
  prompt.focus();
};

async function getReply(messages) {
  if (!live) {
    await new Promise(resolve => setTimeout(resolve, 950));
    return 'This is a preview reply from JoelGPT. Send another message to try the conversation layout.';
  }
  const response = await fetch(endpoint, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }), signal: AbortSignal.timeout(60000)
  });
  if (!response.ok) throw new Error(response.status === 429 ? 'Message limit reached. Try again in a minute.' : 'Chat is unavailable. Try again later.');
  const { reply } = await response.json();
  if (typeof reply !== 'string' || !reply.trim()) throw new Error('No reply received. Try again.');
  return reply;
}

prompt.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
    event.preventDefault();
    if (!event.repeat && !send.disabled) form.requestSubmit();
  }
});

form.onsubmit = async event => {
  event.preventDefault();
  const draft = prompt.value;
  const content = draft.trim();
  const file = attachedFile();
  if ((!file && !content) || send.disabled) return;
  const attachment = captureAttachment();
  const previous = active.turns.filter(turn => !turn.attachment).slice(-3);
  const messages = previous.flatMap(turn => [
    {role:'user', content:turn.draft.trim()}, {role:'assistant', content:turn.reply.slice(0, 2000)}
  ]);
  messages.push({role:'user', content});
  log.classList.add('waiting');
  send.disabled = reset.disabled = true;
  lockAttachment(true);
  const display = file ? [file.name, content].filter(Boolean).join('\n') : content;
  const outgoing = appendMessage('user', display);
  prompt.value = '';
  prompt.focus({preventScroll: true});
  status.textContent = '';
  let pending;
  const indicatorTimer = setTimeout(() => {
    pending = document.createElement('p');
    pending.className = 'assistant pending';
    pending.textContent = file ? 'Processing file…' : 'Thinking…';
    log.append(pending);
    log.scrollTop = log.scrollHeight;
  }, 220);
  try {
    const reply = file ? await runAttachment(content, endpoint, live) : await getReply(messages);
    const assistant = appendMessage('assistant', reply);
    const turn = {draft, display, reply, attachment};
    active.turns.push(turn);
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
