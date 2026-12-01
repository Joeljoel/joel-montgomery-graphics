const preview = /^https:\/\/[a-z0-9-]+-joel-montgomery-graphics\.joelmontgomery11\.workers\.dev$/;

const systemPrompt = `You’re JoelGPT, the assistant on Joel Montgomery’s design site.
Use Australian English and a dry, understated tone. Give the direct answer first.
Keep simple answers to a sentence or two, and go into detail when asked.
If someone asks about Joel and you don’t know the answer, say so.`;

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/chat') return new Response(null, { status: 404 });
    const origin = request.headers.get('Origin');
    if (origin !== 'https://joelmontgomery.graphics' && !preview.test(origin)) return new Response(null, { status: 403 });
    const headers = {
      'Access-Control-Allow-Origin': origin, 'Vary': 'Origin',
      'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type',
      'Cache-Control': 'no-store'
    };
    const reject = status => new Response(null, { status, headers });
    if (request.method === 'OPTIONS') return reject(204);
    if (request.method !== 'POST') return reject(405);
    if (!request.headers.get('Content-Type')?.startsWith('application/json')) return reject(415);
    const length = Number(request.headers.get('Content-Length'));
    if (!length || length > 64000) return reject(413);
    let messages;
    try {
      ({ messages } = await request.json());
    } catch {
      return reject(400);
    }
    if (!Array.isArray(messages) || !messages.length || messages.length > 7 || messages.length % 2 === 0) return reject(400);
    if (!messages.every((m, i) => m?.role === (i % 2 ? 'assistant' : 'user') &&
      typeof m.content === 'string' && m.content.trim() && m.content.length <= 2000)) return reject(400);
    try {
      const limit = await env.CHAT_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') || 'unknown' });
      if (!limit.success) return reject(429);
      const result = await env.AI.run('@cf/meta/llama-3.1-8b-instruct-fp8-fast', {
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages.map(({ role, content }) => ({ role, content }))
        ],
        max_tokens: 384
      });
      if (!result.response?.trim()) return reject(502);
      return Response.json({ reply: result.response }, { headers });
    } catch {
      return reject(503);
    }
  }
};
