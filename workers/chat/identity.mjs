// A friendly conversational guess only. Never treat writing style as authentication.
export const krisQuestion = 'Is this Kris?';

const plainText = text => text
  .replace(/\x60{3}[\s\S]*?(?:\x60{3}|$)/g, ' ')
  .replace(/\x60[^\x60\n]*\x60/g, ' ')
  .replace(/https?:\/\/\S+/gi, ' ')
  .replace(/"[^"\n]*"|“[^”\n]*”|'[^'\n]+'|‘[^’\n]*’/g, ' ')
  .replace(/^>\s.*$/gm, ' ');
const shorthand = /(?:^|[^\p{L}\p{N}_])u(?=$|[^\p{L}\p{N}_])/iu;
const dots = /(?<![\d.])\.{2,}(?![\d.])|…/u;
const introduced = /\b(?:my name is|call me)\s+\p{L}+\b/iu;
const informalIntro = /\b(?:I(?:['’]m| am)|[Tt]his is|[Ii]t['’]s)\s+[A-Z][a-z]+\b/;
const identityDiscussion = /\bKris\b/i;

export function shouldAskKris(messages, alreadyAsked = false) {
  if (alreadyAsked) return false;
  if (messages.some(m => m.role === 'assistant' && /\bis this kris\s*\?/i.test(m.content))) return false;
  const users = messages.filter(m => m.role === 'user').map(m => plainText(m.content));
  if (!users.length || users.some(t => identityDiscussion.test(t))) return false;
  // Do not guess when someone has already explicitly introduced themselves.
  if (users.some(t => introduced.test(t) || informalIntro.test(t))) return false;
  const latest = users.at(-1);
  if (!shorthand.test(latest) && !dots.test(latest)) return false;
  return users.some(t => shorthand.test(t)) && users.some(t => dots.test(t));
}

export function addIdentityQuestion(reply, messages, alreadyAsked) {
  if (!shouldAskKris(messages, alreadyAsked) || /\bis this kris\s*\?/i.test(reply)) return reply;
  return reply.trimEnd() + '\n\n' + krisQuestion;
}
