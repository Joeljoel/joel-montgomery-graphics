// Preview-only fixtures: use the same response reader and composer as live chat,
// without contacting the Worker or exposing any real internal instructions.
const previewHost = /^[a-z0-9-]+-joel-montgomery-graphics\.joelmontgomery11\.workers\.dev$/i;

export function previewResponse(hostname, message) {
  if (!previewHost.test(hostname) && !['localhost','127.0.0.1','[::1]'].includes(hostname)) return null;
  const command = /^initiate test (0[1-9]|1[014])$/i.exec(message?.trim() || '');
  if (!command) return null;
  switch (command[1]) {
    case '14': return Response.json({error:'overseas_chat_limit'}, {status:429});
    case '01': return Response.json({error:'daily_ai_limit'}, {status:429});
    case '02': return new Response(null, {status:429});
    case '03': return new Response(null, {status:503});
    case '04': throw new TypeError('Simulated network failure');
    case '05': return Response.json({reply:
      'Try /tools/shape-mask/, [PDF Inspector](/tools/pdf-inspector/), ' +
      '[/tools/qr/](/tools/qr/) or https://joelmontgomery.graphics/tools/stretch-repeat/. ' +
      'External: [Cloudflare Dashboard](https://dash.cloudflare.com/).'});
    case '06': return Response.json({reply:''});
    case '07': return Response.json({reply:
      'This is a successful preview reply. Open [Design Utilities](/tools/) to choose a tool.'});
    case '08': return Response.json({reply:
      'I can’t share internal instructions. I can help with the design utilities, file conversions and other questions.'});
    case '09': return Response.json({reply:'In this simulated Easil support response, open the Layers tab to arrange your design elements.\n\nEasil guides retrieved:\n[How to use Layers in Easil](https://support.easil.com/how-to-use-layers-in-easil/)'});
    case '10': return Response.json({reply:'I couldn’t verify this against a relevant Easil support article. You can check [Easil Support](https://support.easil.com/).'});
    case '11': return Response.json({reply:"## Adding a table\n\n1. **Open your design** in the editor.\n2. **Add a table element**\n   - Choose *Elements* → **Tables**.\n   - Pick a layout.\n3. Enter your data and press `Tab`.\n\n### Formatting options\n\n| Option | Purpose |\n| --- | --- |\n| **Bold** | Emphasis |\n| Colour | Cell background |\n\n> Tip: Check your layout before exporting.\n\n---\n\nExample script:\n```javascript\nconst name = \"Table\";\nconsole.log(name);\n```\n\nSee [Design Utilities](/tools/) or /tools/shape-mask/.\n\n~~Old setting~~ → New setting."});
  }
  return null;
}
