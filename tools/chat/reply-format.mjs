const siteNames = {
  '/': 'Joel Montgomery’s portfolio', '/#work': 'Selected Work', '/tools/': 'Design Utilities',
  '/tools/shape-mask/': 'Shape Mask Converter', '/tools/stretch-repeat/': 'Stretch & Repeat Converter',
  '/tools/repeat/': 'Repeating Shape Converter', '/tools/stretchable/': 'Stretchable Shape Converter',
  '/tools/trim/': 'Trim SVG Contents', '/tools/barcode/': 'Barcode Data Merge',
  '/tools/qr/': 'Bulk QR Code Generator', '/tools/image-grid/': 'Image Reference Grid',
  '/tools/pdf-inspector/': 'PDF Inspector', '/tools/chat/': 'JoelGPT',
  '/calculator/': 'Joelculator', '/joeldle/': 'Joeldle', '/basketball/': 'Joelsketball',
  '/iphone-duo/': 'Joelport Lab'
};

function labelFor(url, internal, label, raw) {
  const descriptive = label && !/^(?:https?:\/\/|\/|www\.)/i.test(label.trim()) &&
    !/^(?:here|click here|link|this link)$/i.test(label.trim());
  if (descriptive) return label;
  const path = url.pathname.replace(/\/?$/, '/');
  if (internal) return siteNames[path + url.hash] || siteNames[path] || label || raw;
  return url.hostname.replace(/^www\./i, '') + (url.port ? ':' + url.port : '');
}

export function replyParts(content, origin) {
  const links = /\[([^\]\n]+)\]\(((?:https?:\/\/|\/(?!\/))[^ \t\r\n<>)]*)\)|(?:https?:\/\/|\/tools(?:\/|(?=[\s.,!?;:)\]]|$))|\/(?:calculator|joeldle|basketball|iphone-duo)(?:\/|(?=[\s.,!?;:)\]]|$))|\/#work)[^\s<>"\x60)\]]*/gi;
  const parts = [];
  let end = 0;
  for (const match of content.matchAll(links)) {
    if (!match[2] && match.index > 0 && /[\w\/]/.test(content[match.index - 1])) continue;
    const raw = match[2] || match[0].replace(/[.,!?;:]+$/, '');
    let url;
    try { url = new URL(raw, origin); } catch { continue; }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
        (raw.startsWith('/') && url.origin !== origin)) continue;
    const internal = url.origin === origin || ['joelmontgomery.graphics','www.joelmontgomery.graphics'].includes(url.hostname);
    if (end < match.index) parts.push({text:content.slice(end, match.index)});
    parts.push({text:labelFor(url, internal, match[1], raw), href:url.href, internal:url.origin === origin});
    end = match.index + (match[2] ? match[0].length : raw.length);
  }
  if (end < content.length) parts.push({text:content.slice(end)});
  return parts;
}

export async function chatErrorMessage(response) {
  if (response.status === 403) {
    const body = await response.json().catch(() => null);
    if (body?.error === 'region_unavailable') return 'JoelGPT is not available in your region';
  }
  if (response.status === 429) {
    const body = await response.json().catch(() => null);
    if (body?.error === 'daily_ai_limit')
      return 'JoelGPT has reached its daily AI usage limit. Try again after 10 am AEST (Queensland time). File conversions are still available.';
    return 'Message limit reached. Try again in a minute.';
  }
  return 'Chat is unavailable. Try again later.';
}

export async function readChatReply(response) {
  if (!response.ok) throw new Error(await chatErrorMessage(response));
  const {reply} = (await response.json()) || {};
  if (typeof reply !== 'string' || !reply.trim()) throw new Error('No reply received. Try again.');
  return reply;
}
