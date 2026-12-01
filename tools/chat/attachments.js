import { formats, labels, localPlan, normalisePlan } from './file-actions.mjs';

const byId = id => document.getElementById(id);
const input = byId('attachment');
const action = byId('file-action');
const sheet = byId('sheet');
const result = byId('file-result');
const status = byId('status');
let file;
let extension;
let workbookReader;
let loading = false;
let pdfInfo;

async function describePdf(source) {
  if (source.size > 150 * 1024 * 1024) throw Error('This PDF exceeds the 150 MB browser processing limit.');
  const worker = new Worker(new URL('../pdf-inspector/inspect-worker.mjs', import.meta.url), {type:'module'});
  try {
    const report = await new Promise((resolve, reject) => {
      worker.onerror = () => reject(Error('The PDF inspector could not load.'));
      worker.onmessage = ({data}) => data.error ? reject(Error(data.error)) : resolve(data);
      worker.postMessage(source);
    });
    const {width, height} = report.pages[0].sizes.trim;
    return {pages:report.pages.length, trimMm:[width, height], mixedSizes:report.summary.mixedSizes};
  } finally {
    worker.terminate();
  }
}

async function readWorkbook(file, options) {
  workbookReader ??= import('./vendor/read-excel-file-5.8.8.min.js');
  await workbookReader;
  return globalThis.readXlsxFile(file, options);
}

export function clearAttachment() {
  file = null;
  pdfInfo = undefined;
  loading = false;
  input.value = '';
  sheet.replaceChildren();
  byId('attachment-name').textContent = '';
  byId('detach').hidden = byId('file-options').hidden = byId('sheet-label').hidden = true;
  byId('prompt').required = true;
  result.replaceChildren();
}

async function attach(selected) {
  if (!selected || byId('send').disabled) return;
  clearAttachment();
  status.textContent = '';
  extension = selected.name.split('.').pop().toLowerCase();
  const allowed = formats[extension];
  if (!Array.isArray(allowed)) {
    status.textContent = 'Choose a PDF, SVG, CSV, TSV, TXT, XLSX or HTML file.';
    return;
  }
  file = selected;
  byId('prompt').required = false;
  byId('attachment-name').textContent = file.name;
  byId('detach').hidden = byId('file-options').hidden = false;
  action.replaceChildren(new Option('Choose from message', ''), ...allowed.map(key => new Option(labels[key], key)));
  if (allowed.length === 1) action.value = allowed[0];
  if (extension === 'xlsx') {
    loading = true;
    try {
      const sheets = await readWorkbook(selected, {getSheets:true});
      if (file !== selected) return;
      if (!sheets.length) throw Error('Workbook has no worksheets.');
      sheet.replaceChildren(...sheets.map(item => new Option(item.name, item.name)));
      byId('sheet-label').hidden = false;
    } catch {
      if (file !== selected) return;
      clearAttachment();
      status.textContent = 'Could not read this workbook. Try an unlocked XLSX or export the sheet as CSV.';
    } finally {
      if (file === selected) loading = false;
    }
  }
}
byId('attach').onclick = () => input.click();
input.onchange = () => attach(input.files[0]);
byId('detach').onclick = () => { clearAttachment(); status.textContent = ''; };
const composer = byId('composer');
composer.ondragover = event => { event.preventDefault(); composer.classList.add('dragging'); };
composer.ondragleave = () => composer.classList.remove('dragging');
composer.ondrop = event => {
  event.preventDefault();
  composer.classList.remove('dragging');
  if (event.dataTransfer.files.length === 1) attach(event.dataTransfer.files[0]);
  else status.textContent = 'Choose one file at a time.';
};

export const attachedFile = () => file;
export function lockAttachment(busy) {
  for (const element of [byId('attach'), byId('detach'), action, sheet]) element.disabled = busy;
}

async function sheetAsCsv() {
  const rows = await readWorkbook(file, {sheet:sheet.value});
  if (!rows.length) throw Error('The selected worksheet is empty.');
  const csv = rows.map(row => Array.from(row, value => {
    const text = value instanceof Date ? value.toISOString() : String(value ?? '');
    return '"' + text.replaceAll('"', '""') + '"';
  }).join(',')).join('\r\n');
  return new File([csv], file.name.replace(/\.xlsx$/i, '.csv'), {type:'text/csv'});
}

export async function runAttachment(instruction, endpoint, live) {
  if (loading) throw Error('The workbook is still opening. Try again in a moment.');
  const allowed = formats[extension];
  let plan = localPlan(instruction, allowed);
  if (action.value) {
    plan = normalisePlan({...localPlan(instruction, [action.value]), action:action.value}, allowed);
  } else if (live && instruction) {
    if (extension === 'pdf') pdfInfo ??= await describePdf(file);
    try {
      const response = await fetch(endpoint.replace('/api/chat', '/api/plan'), {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({format:extension, instruction, pdf:pdfInfo}), signal:AbortSignal.timeout(15000)
      });
      if (response.ok) plan = normalisePlan(await response.json(), allowed);
    } catch { /* The local planner and manual selection also work offline. */ }
  }
  if (!plan.action) throw Error('Choose a utility for this file, then press Send.');
  const source = extension === 'xlsx' ? await sheetAsCsv() : file;
  const pdf = extension === 'pdf';
  const route = pdf ? 'pdf-inspector' : plan.action;
  const url = new URL('../' + route + '/', import.meta.url);
  url.searchParams.set('utilitiesFrame', '1');
  const frame = document.createElement('iframe');
  frame.title = labels[plan.action];
  const ready = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(Error('The utility took too long to open. Try again.')), 30000);
    frame.onload = () => {
      clearTimeout(timeout);
      try {
        const doc = frame.contentDocument;
        const picker = doc?.querySelector('input[type=file]');
        if (!picker) throw Error('Could not open the utility. Try again.');
        if (plan.direction) doc.querySelector('input[name=direction][value="' + plan.direction + '"]')?.click();
        const transfer = new DataTransfer();
        transfer.items.add(source);
        picker.files = transfer.files;
        picker.dispatchEvent(new CustomEvent('change', { bubbles:true, detail:pdf ? plan : null }));
        resolve();
      } catch (error) { reject(error); }
    };
  });
  frame.src = url.href;
  result.replaceChildren(frame);
  try { await ready; } catch (error) { frame.remove(); throw error; }
  return labels[plan.action] + ' opened with your file.';
}
