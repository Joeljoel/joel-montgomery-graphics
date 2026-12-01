import {commonStandard, groupReports, memberTrim, suggestTrim} from './bulk.mjs';
import {thumbnail} from './thumb.mjs';
import { presets, orientation } from './layup-presets.mjs';
import { analysePage, summarisePages, formatMm, sizeLabel, BOX_NAMES } from './core.mjs';

const input = document.querySelector('#files');
const dropZone = document.querySelector('#drop-zone');
const choose = document.querySelector('#choose');
const status = document.querySelector('#status');
const resultSection = document.querySelector('#results');
const resultList = document.querySelector('#file-results');
const SVG_NS = 'http://www.w3.org/2000/svg';
const MAX_BYTES = 150 * 1024 * 1024;
const reports = [];
let mode = 'individual';
let groupEditors = [];

function element(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = String(text);
  return el;
}

function append(parent, ...children) {
  parent.append(...children);
  return parent;
}

function makePill(text, tone) {
  return element('span', 'pill' + (tone ? ' ' + tone : ''), text);
}

function byteLabel(bytes) {
  if (bytes < 1024 * 1024) return formatMm(bytes / 1024) + ' KB';
  return formatMm(bytes / (1024 * 1024)) + ' MB';
}

const EDGES = ['top', 'right', 'bottom', 'left'];

function uniformBleed(bleed) {
  return bleed && EDGES.every(key => Math.abs(bleed[key] - bleed.top) < 0.05);
}

function measurement(value, unit = 'mm') {
  const node = element('p', 'metric-value');
  append(node, element('span', '', value), element('span', 'metric-unit', unit));
  return node;
}

function number(label, initial, container, min, max, step = 'any') {
  const input = element('input');
  input.type = 'number';
  Object.assign(input, { value: initial, required: true, step });
  if (min !== undefined) input.min = min;
  if (max !== undefined) input.max = max;
  container.append(append(element('div', 'bleed-amount'), append(element('label', '', label), input)));
  return input;
}



function trimMetric(report, pages = report.pages) {
  const section = element('section', 'metric trim-metric');
  const standard = report.size?.standard ? report.size : commonStandard(pages);
  const detected = report.size ?? standard ?? pages[0].sizes.trim;
  const bulk = Boolean(report.members);
  const saved = bulk ? (report.members.some(member => member.bulkTrim) ? detected : undefined) : report.trimCorrection;
  let draft = saved;
  const initial = saved ?? detected;
  const undefinedTrim = pages.every(page => !page.explicit.trim);
  const edit = element('button', 'trim-edit metric-value');
  edit.type = 'button';
  edit.setAttribute('aria-label', 'Edit trim size');
  const value = element('span');
  const pencil = svgNode('svg', {viewBox:'0 0 24 24', width:18, height:18, 'aria-hidden':'true'});
  pencil.append(svgNode('path', {d:'M4 20l4-1 12-12-3-3L5 16z M15 6l3 3', fill:'none', stroke:'currentColor', 'stroke-width':2}));
  edit.append(value,pencil);
  const form = element('form','trim-fields layup-fields');
  const width = number('Width (mm)', Number(initial.width.toFixed(3)), form, 0.001);
  const height = number('Height (mm)', Number(initial.height.toFixed(3)), form, 0.001);
  const done = element('button','trim-done','Done');
  form.append(done);
  form.hidden = true;
  const note = element('p','metric-sub');
  section.append(element('h4','metric-label','Trim size'),edit,form,note);
  const suggested = suggestTrim(pages);
  let accept;
  if (suggested) {
    accept = element('button','text-button','Set as '+suggested.key);
    accept.type = 'button';
    accept.title = sizeLabel(suggested);
    accept.onclick = () => {
      width.value = suggested.width;
      height.value = suggested.height;
      form.requestSubmit();
    };
    section.append(accept);
  }
  function show(correction) {
    if (accept) accept.hidden = Boolean(correction) || !form.hidden;
    const missing = undefinedTrim && !correction && !standard;
    value.textContent = missing ? 'Not defined' : sizeLabel(correction ?? detected);
    edit.classList.toggle('metric-undefined', missing);
    note.textContent = missing ? 'CropBox fallback: '+sizeLabel(detected) : '';
    note.hidden = !note.textContent;
  }
  show(saved);
  report.readTrim = () => {
    const corrected = bulk ? draft : report.trimCorrection;
    const size = corrected ?? report.size ?? standard;
    return size && {...size, referenceLandscape:detected.width>detected.height};
  };
  report.validateTrim = () => form.reportValidity();
  edit.onclick = () => {
    edit.hidden = true; form.hidden = false;
    if (accept) accept.hidden = true;
    width.focus(); width.select();
  };
  form.oninput = () => {
    report.dispose?.();
    if (!form.checkValidity()) return;
    const size = {width:width.valueAsNumber, height:height.valueAsNumber};
    if (bulk) draft = size;
    else report.trimCorrection = size;
    show(size);
    report.onTrimChange?.(size);
  };
  form.onsubmit = event => {
    event.preventDefault();
    form.oninput();
    if (bulk) {
      for (const member of report.members) member.bulkTrim = memberTrim(member, detected, draft);
      redraw();
    } else {
      form.hidden = true; edit.hidden = false; edit.focus();
    }
  };
  return section;
}

function edgeSummary(bleed) {
  if (!bleed) return 'Not confirmed';
  if (uniformBleed(bleed)) return formatMm(bleed.top) + ' mm on all sides';
  return EDGES.map(key => key[0].toUpperCase() + ': ' + formatMm(bleed[key])).join(' · ') + ' mm';
}

function bleedMetric(page) {
  const section = element('section', 'metric bleed-metric');
  section.append(element('h4', 'metric-label', 'Bleed'));
  if (!page.bleed) {
    section.append(element('p', 'metric-value metric-undefined', 'Not confirmed'));
    section.append(element('p', 'metric-sub', 'Explicit TrimBox and BleedBox required'));
  } else if (uniformBleed(page.bleed)) {
    section.append(measurement(formatMm(page.bleed.top)));
    section.append(element('p', 'metric-sub', 'On all sides'));
  } else {
    const grid = element('dl', 'edge-grid');
    for (const edge of EDGES) {
      const item = element('div', 'edge-item');
      append(item, element('dt', '', edge[0].toUpperCase() + edge.slice(1)),
        append(element('dd'), element('span', '', formatMm(page.bleed[edge])), element('span', 'metric-unit', 'mm')));
      grid.append(item);
    }
    section.append(grid, element('p', 'metric-sub', 'Uneven bleed · beyond trim'));
  }
  return section;
}

function svgNode(tag, attributes = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, String(value));
  return el;
}

function diagram(page) {
  // A geometry diagram, not a rendered preview of the artwork.
  const area = element('div', 'diagram-panel');
  const svg = svgNode('svg', { viewBox: '0 0 290 250', class: 'box-diagram', role: 'img',
    'aria-label': 'Diagram of MediaBox, CropBox, BleedBox and TrimBox' });
  const boxes = page.boxes;
  const boxList = BOX_NAMES.map(name => boxes[name]);
  const minX = Math.min(...boxList.map(box => box.x));
  const minY = Math.min(...boxList.map(box => box.y));
  const maxX = Math.max(...boxList.map(box => box.x + box.width));
  const maxY = Math.max(...boxList.map(box => box.y + box.height));
  const scale = Math.min(248 / (maxX - minX), 205 / (maxY - minY));
  const left = 21 + (248 - (maxX - minX) * scale) / 2;
  const top = 12 + (205 - (maxY - minY) * scale) / 2;
  const styles = {
    media: { fill: '#e8edf3', stroke: '#9faebe', 'stroke-width': 1.6 },
    crop: { fill: 'none', stroke: '#777f89', 'stroke-dasharray': '5 4', 'stroke-width': 1.4 },
    bleed: { fill: '#6dafff', 'fill-opacity': '.22', stroke: '#2a78d4', 'stroke-width': 2 },
    trim: { fill: '#ffffff', 'fill-opacity': '.58', stroke: '#1c2e43', 'stroke-width': 1.8 },
    art: { fill: 'none', stroke: '#ad79b6', 'stroke-dasharray': '2 4', 'stroke-width': 1 }
  };
  for (const name of ['media', 'crop', 'bleed', 'trim']) {
    const box = boxes[name];
    const rect = svgNode('rect', { x: left + (box.x - minX) * scale,
      y: top + (maxY - box.y - box.height) * scale,
      width: box.width * scale, height: box.height * scale, ...styles[name] });
    rect.append(svgNode('title'));
    rect.firstChild.textContent = name[0].toUpperCase() + name.slice(1) + 'Box';
    svg.append(rect);
  }
  // A separate legend avoids ambiguities when two boxes share a boundary.
  const legend = element('div', 'diagram-caption', 'Grey: Media · Dashed: Crop · Blue: Bleed · Dark: Trim');
  append(area, svg, legend, element('p', 'diagram-caption',
    page.rotation ? 'Box coordinates before ' + page.rotation + '° page rotation' : 'Schematic of PDF page boxes'));
  return area;
}

function pageTable(page) {
  const wrap = element('div');
  const table = element('table', 'box-table');
  const thead = element('thead');
  append(thead, append(element('tr'), element('th', '', 'Page box'),
    element('th', '', 'Dimensions'), element('th', '', 'Source')));
  table.append(thead);
  const tbody = element('tbody');
  const fallback = { trim: 'CropBox fallback', bleed: 'CropBox fallback',
    crop: 'MediaBox fallback', art: 'CropBox fallback', media: 'Defined / inherited' };
  for (const name of BOX_NAMES) {
    const row = element('tr');
    const label = name[0].toUpperCase() + name.slice(1) + 'Box';
    append(row, element('th', '', label), element('td', '', sizeLabel(page.sizes[name])),
      element('td', '', page.explicit[name] ? 'Defined' : fallback[name]));
    tbody.append(row);
  }
  table.append(tbody);
  wrap.append(table);
  if (page.userUnit !== 1 || page.rotation !== 0) {
    wrap.append(element('p', 'diagram-caption',
      'Page rotation: ' + page.rotation + '° · UserUnit: ' + formatMm(page.userUnit)));
  }
  if (page.warnings.length) {
    const list = element('ul', 'page-notes');
    page.warnings.forEach(message => list.append(element('li', '', message)));
    wrap.append(list);
  }
  return wrap;
}

function renderPageRow(page, index, single) {
  const details = element('details', 'page-row');
  const summary = element('summary', single ? 'single-page' : '');
  append(summary, element('span', 'page-number', 'Page ' + (index + 1)),
    append(element('span', 'page-size'), element('span', 'row-label', 'Trim size'),
      element('span', '', page.explicit.trim ? sizeLabel(page.sizes.trim) : 'Not defined')),
    append(element('span', 'page-bleed'), element('span', 'row-label', 'Bleed'),
      element('span', '', edgeSummary(page.bleed))));
  if (single) summary.replaceChildren(element('span', 'page-number', 'Page details'));
  if (page.warnings.length) summary.append(makePill(page.warnings.length + ' note' +
    (page.warnings.length > 1 ? 's' : ''), 'warn'));
  details.append(summary);
  // Only construct the diagrams and tables when requested, even for long PDFs.
  details.addEventListener('toggle', () => {
    if (!details.open || details.querySelector('.page-content')) return;
    const content = element('div', 'page-content');
    append(content, diagram(page), pageTable(page));
    details.append(content);
  });
  return details;
}

function downloadPdf(bytes, name) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }));
  const download = element('a');
  download.href = url;
  download.download = name;
  download.target = '_self';
  download.hidden = true;
  document.body.append(download);
  download.click();
  download.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function groupExport(report, suffix) {
  if (!report.members) return {groupTrim:report.readTrim()};
  return {
    members: report.members.map(member => ({file:member.file, hasRasterOutline:member.hasRasterOutline,
      trim:memberTrim(member, report.size, report.readTrim())})),
    groupTrim: report.readTrim(), suffix
  };
}

function bleedEditor(report) {
  const editor = element('section', 'bleed-editor');
  const form = element('form', 'bleed-controls');
  editor.append(element('h3', 'bleed-title', 'Download with custom bleed'), form);
  const amount = element('input');
  amount.type = 'number';
  amount.min = '0';
  amount.step = 'any';
  amount.required = true;
  amount.value = report.job?.action === 'bleed' ? report.job.bleedMm ?? 3 : 3;
  const marks = element('input');
  marks.type = 'checkbox';
  marks.checked = report.job?.marks ?? true;
  const prepare = element('button', 'bleed-download', 'Download');
  const message = element('p', 'status');
  message.setAttribute('role', 'status');
  let worker;
  function reset() {
    worker?.terminate();
    worker = null;
    prepare.disabled = false;
    message.textContent = '';
  }
  report.dispose = reset;
  form.addEventListener('input', reset);
  form.onsubmit = event => {
    event.preventDefault();
    const mm = amount.valueAsNumber;
    if (report.validateTrim && !report.validateTrim()) return;
    reset();
    prepare.disabled = true;
    message.textContent = 'Preparing PDF…';
    worker = new Worker(new URL('inspect-worker.mjs', import.meta.url), { type: 'module' });
    worker.onerror = () => { reset(); message.textContent = 'Could not prepare PDF.'; };
    worker.onmessage = ({ data }) => {
      if (data.progress) { message.textContent=data.progress; return; }
      reset();
      if (data.error) { message.textContent = data.error; return; }
      downloadPdf(data.bytes, report.name.replace(/\.pdf$/i, '') + '-' + mm + (report.members ? 'mm.zip' : 'mm.pdf'));
    };
    worker.postMessage({ action: 'bleed', source: report.file, mm, marks: marks.checked,
      recreateOutline: report.hasRasterOutline, ...groupExport(report, mm+'mm') });
  };
  const field = element('div', 'bleed-amount');
  const steppers = element('div', 'bleed-steppers');
  for (const delta of [1, -1]) {
    const stepper = element('button');
    stepper.type = 'button';
    stepper.setAttribute('aria-label', delta > 0 ? 'Increase bleed' : 'Decrease bleed');
    stepper.onclick = () => {
      amount.value = String(Math.max(0, Number(((amount.valueAsNumber || 0) + delta).toFixed(10))));
      amount.dispatchEvent(new Event('input', { bubbles: true }));
    };
    steppers.append(stepper);
  }
  field.append(append(element('label', '', 'Bleed (mm)'), amount), steppers);
  form.append(field,
    append(element('label', 'bleed-check'), marks, 'Include crop marks'), prepare);
  if (report.hasRasterOutline) {
    const warning = element('p', 'outline-warning',
      'Clipped outlines detected in PDF. These will be recreated experimentally, please check these after downloading.');
    const icon = element('span', 'outline-info', 'i');
    icon.setAttribute('aria-hidden', 'true');
    warning.prepend(icon);
    editor.append(warning);
    amount.addEventListener('input', () => { warning.hidden = !(amount.valueAsNumber > 0); });
  }
  editor.append(message);
  return editor;
}

function layupEditor(report) {
  const panel = element('section', 'bleed-editor layup-editor');
  const form = element('form', 'layup-form');
  panel.append(element('h3', 'bleed-title', 'Lay up PDF'), form);
  const toolbar = element('div', 'layup-toolbar');
  const select = element('select');
  select.setAttribute('aria-label', 'Layup preset');
  toolbar.append(select);
  const grid = element('div', 'layup-fields');
  const columns = number('Columns', 2, grid, 1, 32, 1);
  const rows = number('Rows', 1, grid, 1, 32, 1);
  const bleed = number('Bleed (mm)', 3, toolbar, 0);
  const button = element('button', 'bleed-download', 'Download Layup');
  const status = element('p', 'status');
  status.setAttribute('role', 'status');
  toolbar.append(grid, button);
  form.append(toolbar);
  const combine = element('input');
  combine.type = 'checkbox';
  if (report.members?.length > 1) form.append(append(element('label', 'bleed-check'), combine, 'Layup all files in one document'));
  form.append(status);
  let worker;
  const disposeBleed = report.dispose;
  function reset() {
    worker?.terminate();
    worker = null;
    button.disabled = false;
    status.textContent = '';
  }
  report.dispose = () => { reset(); disposeBleed?.(); };
  function applyPreset() {
    const preset = presets[Number(select.value)];
    if (preset) {
      columns.value = preset.columns;
      rows.value = preset.rows;
    }
  }
  let layoutEdited = false;
  select.addEventListener('change', () => { layoutEdited = true; applyPreset(); });
  grid.addEventListener('input', () => { layoutEdited = true; select.value = '-1'; });
  function updatePresets(sizes) {
    const previous = select.value;
    const options = presets.flatMap((preset, index) =>
      sizes.every(size => orientation(size, preset) !== null) ? [new Option(preset.name, index)] : []);
    options.push(new Option('Custom', -1));
    select.replaceChildren(...options);
    select.value = layoutEdited && options.some(option => option.value === previous)
      ? previous : options[0].value;
    applyPreset();
  }
  report.onTrimChange = size => { updatePresets([size]); reset(); };
  form.addEventListener('input', reset);
  const trim = report.readTrim();
  updatePresets(trim ? [trim] : report.pages.map(page => page.sizes.trim));
  if (report.job?.action === 'layup') {
    const job = report.job;
    if (job.columns || job.rows) {
      select.value = '-1';
      layoutEdited = true;
      columns.value = job.columns ?? columns.value;
      rows.value = job.rows ?? rows.value;
    }
    bleed.value = job.bleedMm ?? bleed.value;
  }
  form.onsubmit = event => {
    event.preventDefault();
    reset();
    if (!report.validateTrim()) return;
    const options = { combine:combine.checked, groupTrim:report.readTrim(),
      bleedMm:bleed.valueAsNumber, rows:rows.valueAsNumber,
      columns:columns.valueAsNumber};
    button.disabled = true;
    status.textContent = 'Preparing layup…';
    worker = new Worker(new URL('inspect-worker.mjs', import.meta.url), {type:'module'});
    worker.onerror = () => { reset(); status.textContent = 'Could not prepare layup.'; };
    worker.onmessage = ({data}) => {
      if (data.progress) { status.textContent=data.progress; return; }
      reset();
      if (data.error) { status.textContent = data.error; return; }
      downloadPdf(data.bytes, report.name.replace(/\.pdf$/i, '') + '-' + options.rows * options.columns + (report.members && !options.combine ? 'up.zip' : 'up.pdf'));
    };
    worker.postMessage({action:'layup', source:report.file, options, ...groupExport(report,options.columns*options.rows+'up')});
  };
  return panel;
}

function renderReport(report) {
  const card = element('article', 'file-card');
  const head = element('header', 'file-heading');
  const identity = element('div', 'file-identity');
  append(identity, element('h3', '', report.name),
    element('p', 'file-meta', byteLabel(report.bytes) +
      (report.pages ? ' · ' + report.pages.length + ' page' + (report.pages.length === 1 ? '' : 's') : '')));
  const pills = element('div', 'pills');
  if (mode === 'bulk') pills.append(removeButton([report], 'Remove ' + report.name));
  if (report.error) {
    pills.append(makePill('Could not inspect', 'warn'));
    append(head, identity, pills);
    append(card, head, element('p', 'error-text', report.error));
    return card;
  }
  identity.prepend(thumbnail(report.file));
  const first = report.pages[0];
  if (report.summary.mixedSizes) pills.append(makePill('Mixed page sizes', 'warn'));
  if (report.summary.mixedBleed) pills.append(makePill('Mixed bleed', 'warn'));
  append(head, identity, pills);
  card.append(head);
  const scope = element('div', 'overview-scope');
  const mixed = report.summary.mixedSizes || report.summary.mixedBleed;
  // Only claim a document-wide measurement when definitions also agree.
  const sameTrimSource = report.pages.every(page => page.explicit.trim === first.explicit.trim);
  if (mixed || !sameTrimSource) {
    scope.textContent = 'Page 1 of ' + report.pages.length;
    card.append(scope);
  }
  const overview = element('div', 'overview');
  append(overview, trimMetric(report), bleedMetric(first));
  const compact = element('div', 'report-overview');
  compact.append(head, overview);
  card.prepend(compact);
  const bleed = bleedEditor(report);
  const layup = layupEditor(report);
  if (report.job?.action === 'layup') card.append(layup, bleed);
  else card.append(bleed, layup);
  if (report.pages.length === 1) {
    card.append(renderPageRow(first, 0, true));
  } else {
    const section = element('details');
    const rows = element('div', 'page-rows');
    section.append(element('summary', 'pages-heading', 'Page details'), rows);
    section.addEventListener('toggle', () => {
      if (section.open && !rows.childElementCount) {
        report.pages.forEach((page, index) => rows.append(renderPageRow(page, index, false)));
      }
    });
    card.append(section);
  }
  return card;
}

function removeButton(members, label) {
  const button = element('button', 'remove-group', '×');
  button.type = 'button';
  button.title = label;
  button.setAttribute('aria-label', label);
  button.onclick = () => {
    const removed = new Set(members);
    for (let i = reports.length - 1; i >= 0; i--) {
      if (removed.has(reports[i])) {
        reports[i].dispose?.();
        reports.splice(i, 1);
      }
    }
    render();
    if (!reports.some(report => report.error) && status.textContent.endsWith(' failed to load.')) status.textContent = '';
  };
  return button;
}

function renderGroup(group) {
  const card = element('article', 'file-card');
  const {members,size} = group;
  const report = {...group, pages:members[0].pages, name:size.key,
    hasRasterOutline:members.some(file=>file.hasRasterOutline)};
  const head = element('header','file-heading');
  head.append(element('h3','',size.key+' · '+members.length+(members.length===1?' file':' files')));
  head.append(removeButton(members, 'Remove ' + size.key + ' group'));
  const files = element('div','group-files');
  for (const member of members) {
    const item=element('div','group-file');
    const title=element('span','group-filename',member.name);
    title.title=member.name;
    const count=member.pages.length;
    const meta=element('span','file-meta',byteLabel(member.bytes)+' · '+count+(count===1?' page':' pages'));
    item.append(thumbnail(member.file),append(element('div','group-file-info'),title,meta));
    files.append(item);
  }
  const overview=element('div','overview');
  const pages=members.flatMap(file=>file.pages);
  const trim=trimMetric(report,pages);
  const first=pages[0];
  const same=pages.every(page=>edgeSummary(page.bleed)===edgeSummary(first.bleed));
  const bleed=same ? bleedMetric(first) : element('section','metric bleed-metric');
  if (!same) bleed.append(element('h4','metric-label','Bleed'),element('p','metric-value','Varies'));
  overview.append(trim,bleed);
  card.append(head, files, overview, bleedEditor(report), layupEditor(report));
  groupEditors.push(report);
  return card;
}

function redraw() {
  for (const report of [...reports,...groupEditors]) report.dispose?.();
  groupEditors=[];
  resultList.replaceChildren();
  if (mode === 'individual') {
    for (const report of reports) resultList.append(renderReport(report));
  } else {
    const {groups,separate}=groupReports(reports);
    for (const group of groups) resultList.append(renderGroup(group));
    for (const report of separate) resultList.append(renderReport(report));
  }
}

for (const button of document.querySelectorAll('[data-mode]')) {
  button.onclick=()=>{
    mode=button.dataset.mode;
    for (const choice of document.querySelectorAll('[data-mode]')) choice.setAttribute('aria-pressed',String(choice===button));
    redraw();
  };
}

function render(report) {
  resultSection.hidden = reports.length === 0;
  dropZone.classList.toggle('has-results', reports.length > 0);
  if (!report) redraw();
  else if (mode === 'individual') resultList.append(renderReport(report));
}

let generation = 0;
let queue = Promise.resolve();
let cancelActive;
function inspectFiles(files, job) {
  if (!files.length) return;
  if (mode === 'individual') clearReports();
  const current = generation;
  queue = queue.then(() => processFiles(files, current, job));
}
async function processFiles(files, current, job) {
  if (!files.length) return;

  let failures = 0;
  for (const file of files) {
    if (current !== generation) return;
    status.textContent = 'Inspecting ' + file.name + '…';
    // Let the status paint before parsing large documents.
    await new Promise(resolve => setTimeout(resolve, 0));
    if (current !== generation) return;
    const report = { file, job, name: file.name, bytes: file.size, pages: null, summary: null, error: null };
    try {
      if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf')
        throw new Error('Please select PDF files only.');
      if (file.size > MAX_BYTES)
        throw new Error('This file exceeds the 150 MB browser processing limit.');
      const worker = new Worker(new URL('inspect-worker.mjs', import.meta.url), {type: 'module'});
      try {
        const result = await new Promise((resolve, reject) => {
          cancelActive = () => reject(new Error('Cancelled'));
          worker.onmessage = ({data}) => data.error ? reject(new Error(data.error)) : resolve(data);
          worker.onerror = () => reject(new Error('The PDF parser could not load.'));
          worker.postMessage(file);
        });
        Object.assign(report, result);
      } finally {
        worker.terminate();
        cancelActive = null;
      }
    } catch (error) {
      failures++;
      const message = String(error?.message || error);
      report.error = /encrypted|password/i.test(message)
        ? 'This PDF is encrypted or password-protected. Please supply an unlocked copy.'
        : message;
      report.pages = null;
    }
    if (current !== generation) return;
    reports.push(report);
    render(report);
  }
  if (mode === 'bulk') redraw();
  status.textContent = failures ? failures + ' failed to load.' : '';
}

choose.addEventListener('click', () => input.click());
input.addEventListener('change', event => {
  inspectFiles(Array.from(input.files || []), event.detail);
  input.value = '';
});
dropZone.addEventListener('click', event => {
  if (event.target.closest('button')) return;
  input.click();
});
for (const name of ['dragenter', 'dragover']) {
  dropZone.addEventListener(name, event => {
    event.preventDefault();
    dropZone.classList.add('is-over');
  });
}
dropZone.addEventListener('dragleave', event => {
  if (!dropZone.contains(event.relatedTarget)) dropZone.classList.remove('is-over');
});
dropZone.addEventListener('drop', event => {
  event.preventDefault();
  dropZone.classList.remove('is-over');
  inspectFiles(Array.from(event.dataTransfer?.files || []));
});
function clearReports() {
  generation++;
  cancelActive?.();
  reports.forEach(report => report.dispose?.());
  reports.length = 0;
  render();
  status.textContent = '';
}

