import { captureAttachment, restoreAttachment, attachedFile, clearAttachment, lockAttachment, runAttachment } from './attachments.js';

const endpoint = 'https://jm-chat.joelmontgomery11.workers.dev/api/chat';
const form = document.querySelector('#composer');
const prompt = document.querySelector('#prompt');
const log = document.querySelector('#messages');
const status = document.querySelector('#status');
const reset = document.querySelector('#reset');
const send = document.querySelector('#send');
const live = ['joelmontgomery.graphics', 'www.joelmontgomery.graphics'].includes(location.hostname);
const picker = document.querySelector('#branch');
const branches = [];
let active;
function createBranch(turns = [], draft = '', attachment = null) {
  const name = branches.length ? 'Branch ' + branches.length : 'Original';
  branches.push({turns, draft, attachment});
  picker.add(new Option(name, branches.length - 1));
  picker.hidden = branches.length === 1;
  return branches.at(-1);
}
active = createBranch();

function saveDraft() {
  active.draft = prompt.value;
  active.attachment = captureAttachment();
}

async function selectBranch(index) {
  active = branches[index];
  picker.value = String(index);
  prompt.value = active.draft;
  status.textContent = '';
  log.replaceChildren();
  active.turns.forEach((turn, i) => {
    renderTurn(turn, i);
  });
  await restoreAttachment(active.attachment);
  prompt.focus();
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
    saveDraft();
    start();
    selectBranch(branches.length - 1);
  };
  message.append(button);
}

function addTurnActions(user, assistant, turn, i) {
  addAction(user, 'Edit', () => createBranch(active.turns.slice(0, i), turn.draft, turn.attachment));
  addAction(assistant, 'Branch from here', () => createBranch(active.turns.slice(0, i + 1)));
}

function renderTurn(turn, i) {
  const user = appendMessage('user', turn.display);
  const assistant = appendMessage('assistant', turn.reply);
  addTurnActions(user, assistant, turn, i);
}

picker.onchange = () => {
  saveDraft();
  selectBranch(Number(picker.value));
};

function appendMessage(role, content) {
  const message = document.createElement('p');
  const author = document.createElement('strong');
  message.className = role;
  author.textContent = role === 'user' ? 'You' : 'JoelGPT';
  message.append(author, content);
  log.append(message);
  log.scrollTop = log.scrollHeight;
  return message;
}

reset.onclick = () => {
  clearAttachment();
  branches.length = 0;
  picker.replaceChildren();
  active = createBranch();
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
    if (!event.repeat) form.requestSubmit();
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
  picker.disabled = true;
  log.classList.add('waiting');
  send.disabled = reset.disabled = prompt.disabled = true;
  lockAttachment(true);
  const display = file ? [file.name, content].filter(Boolean).join('\n') : content;
  const outgoing = appendMessage('user', display);
  prompt.value = '';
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
    prompt.value = draft;
    status.textContent = error instanceof TypeError ? 'Could not connect to the chat service.' : error.message;
  } finally {
    clearTimeout(indicatorTimer);
    pending?.remove();
    log.scrollTop = log.scrollHeight;
    picker.disabled = false;
    log.classList.remove('waiting');
    lockAttachment(false);
    send.disabled = reset.disabled = prompt.disabled = false;
    prompt.focus();
  }
};
