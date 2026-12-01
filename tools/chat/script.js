import { attachedFile, clearAttachment, lockAttachment, runAttachment } from './attachments.js';

const endpoint = 'https://jm-chat.joelmontgomery11.workers.dev/api/chat';
const form = document.querySelector('#composer');
const prompt = document.querySelector('#prompt');
const log = document.querySelector('#messages');
const status = document.querySelector('#status');
const reset = document.querySelector('#reset');
const send = document.querySelector('#send');
const live = ['joelmontgomery.graphics', 'www.joelmontgomery.graphics'].includes(location.hostname);
let history = [];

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
  history = [];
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
  const messages = [...history.slice(-6), { role: 'user', content }];
  send.disabled = reset.disabled = prompt.disabled = true;
  lockAttachment(true);
  const outgoing = appendMessage('user', file ? [file.name, content].filter(Boolean).join('\n') : content);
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
    appendMessage('assistant', reply);
    if (!file) history = [...messages, { role: 'assistant', content: reply.slice(0, 2000) }];
    reset.hidden = false;
    status.textContent = '';
  } catch (error) {
    outgoing.remove();
    prompt.value = draft;
    status.textContent = error instanceof TypeError ? 'Could not connect to the chat service.' : error.message;
  } finally {
    clearTimeout(indicatorTimer);
    pending?.remove();
    lockAttachment(false);
    send.disabled = reset.disabled = prompt.disabled = false;
    prompt.focus();
  }
};
