export const labels = {
  bleed: 'Set PDF bleed', layup: 'Lay up PDF', inspect: 'Inspect PDF',
  'shape-mask': 'Shape Mask Converter', 'stretch-repeat': 'Stretch & Repeat',
  repeat: 'Repeating Shape', stretchable: 'Stretchable Shape', trim: 'Trim SVG',
  barcode: 'Barcode Data Merge', qr: 'Bulk QR Code Generator', 'image-grid': 'Image Reference Grid'
};
export const formats = {
  pdf: ['bleed', 'layup', 'inspect'],
  svg: ['shape-mask', 'stretch-repeat', 'repeat', 'stretchable', 'trim'],
  csv: ['barcode', 'qr'], tsv: ['barcode', 'qr'], xlsx: ['barcode', 'qr'],
  txt: ['barcode', 'qr', 'image-grid'], html: ['image-grid'], htm: ['image-grid']
};

export function normalisePlan(plan, allowed) {
  if (!allowed.includes(plan?.action)) return {};
  const result = { action: plan.action };
  if (['bleed', 'layup'].includes(plan.action) && Number.isFinite(plan.bleedMm) && plan.bleedMm >= 0)
    result.bleedMm = plan.bleedMm;
  if (plan.action === 'bleed' && typeof plan.marks === 'boolean') result.marks = plan.marks;
  if (plan.action === 'layup') {
    for (const key of ['columns', 'rows']) {
      if (Number.isInteger(plan[key]) && plan[key] >= 1 && plan[key] <= 32) result[key] = plan[key];
    }
  }
  if (plan.action === 'stretchable' && ['horizontal','vertical','both'].includes(plan.direction))
    result.direction = plan.direction;
  return result;
}

// Previews and offline fallback can exercise the same local utilities.
export function localPlan(text, allowed) {
  const rules = [
    ['layup', /\blay\b.*?\b(?:up|out)\b|layup|layout|impos|\b\d+\s*-?\s*up\b|to an? a[0-6]/i],
    ['bleed', /bleed|crop marks/i], ['inspect', /inspect|measure|trim size/i],
    ['stretch-repeat', /end\s*caps?|stretch.*repeat|repeat.*centre/i],
    ['shape-mask', /mask/i], ['repeat', /repeat|tile/i], ['stretchable', /stretch/i],
    ['trim', /trim|transparent space/i], ['barcode', /bar\s?code|data merge/i],
    ['qr', /\bqr\b/i], ['image-grid', /grid|images?/i]
  ];
  const action = rules.find(([key, re]) => allowed.includes(key) && re.test(text))?.[0]
    ?? (allowed.length === 1 ? allowed[0] : undefined);
  const bleed = text.match(/(\d+(?:\.\d+)?)\s*mm\s*(?:of\s+)?bleed|bleed\s*(?:to|of|at|=)?\s*(\d+(?:\.\d+)?)\s*mm/i);
  const grid = text.match(/\b(\d+)\s*[x×]\s*(\d+)\b/i);
  const up = text.match(/\b(\d+)\s*[- ]?up\b/i);
  const columns = text.match(/\b(\d+)\s*columns?\b/i);
  const rows = text.match(/\b(\d+)\s*rows?\b/i);
  return normalisePlan({action, bleedMm: bleed ? Number(bleed[1] ?? bleed[2]) : undefined,
    columns: grid ? Number(grid[1]) : columns ? Number(columns[1]) : up ? Number(up[1]) : undefined,
    rows: grid ? Number(grid[2]) : rows ? Number(rows[1]) : up ? 1 : undefined,
    marks: /(?:no|without) crop marks/i.test(text) ? false : undefined,
    direction: text.match(/\b(horizontal|vertical|both)\b/i)?.[1].toLowerCase()
  }, allowed);
}
