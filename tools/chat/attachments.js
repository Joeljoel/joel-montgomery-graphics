import { formats, labels, localPlan, normalisePlan } from './file-actions.mjs';
import { isRasterImage } from './images.mjs';

const byId = id => document.getElementById(id);
const input = byId('attachment');
const action = byId('file-action');
const sheet = byId('sheet');
import { exportAttachment, inspectPdf } from './exports.js';
const status = byId('status');
let file;
let extension;
let workbookReader;
let loading = false;

async function readWorkbook(file, options) {
  workbookReader ??= import('./vendor/read-excel-file-5.8.8.min.js');
  await workbookReader;
  return globalThis.readXlsxFile(file, options);
}

export function clearAttachment() {
  file = null;
  extension = undefined;
  loading = false;
  input.value = '';
  action.replaceChildren();
  sheet.replaceChildren();
  byId('attachment-name').textContent = '';
  byId('detach').hidden = byId('file-options').hidden = byId('sheet-label').hidden = true;
  byId('prompt').required = true;
}

async function attach(selected) {
  if (!selected || byId('send').disabled) return;
  clearAttachment();
  status.textContent = '';
  extension = selected.name.split('.').pop().toLowerCase();
  const allowed = formats[extension];
  if (isRasterImage(selected)) {
    if (selected.size > 20*1024*1024) { status.textContent = 'Choose an image under 20 MB.'; return; }
    file = selected;
    byId('prompt').required = false;
    byId('attachment-name').textContent = file.name;
    byId('detach').hidden = false;
    return;
  }
  if (!Array.isArray(allowed)) {
    status.textContent = 'Choose a PDF, SVG, CSV, TSV, TXT, XLSX, HTML, JPG, PNG or WebP file.';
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

export function captureAttachment() {
  if (!file) return null;
  return {file, action:action.value, sheet:sheet.value};
}

let restoreVersion = 0;
export async function restoreAttachment(snapshot) {
  const version = ++restoreVersion;
  clearAttachment();
  if (!snapshot) return;
  await attach(snapshot.file);
  if (version === restoreVersion && file === snapshot.file) {
    action.value = snapshot.action;
    sheet.value = snapshot.sheet;
  }
}

export const attachedFile = () => file;

// Capture the submitted file independently of the composer, then clear the UI.
export function takeAttachment() {
  if (loading) throw Error('The workbook is still opening. Try again in a moment.');
  const snapshot = captureAttachment();
  if (snapshot) clearAttachment();
  return snapshot;
}
export function lockAttachment(busy) {
  for (const element of [byId('attach'), byId('detach'), action, sheet]) element.disabled = busy;
}

async function sheetAsCsv(file, selectedSheet) {
  const rows = await readWorkbook(file, {sheet:selectedSheet});
  if (!rows.length) throw Error('The selected worksheet is empty.');
  const csv = rows.map(row => Array.from(row, value => {
    const text = value instanceof Date ? value.toISOString() : String(value ?? '');
    return '"' + text.replaceAll('"', '""') + '"';
  }).join(',')).join('\r\n');
  return new File([csv], file.name.replace(/\.xlsx$/i, '.csv'), {type:'text/csv'});
}

export function attachmentChoices(snapshot) {
  const type = snapshot?.file.name.split('.').pop().toLowerCase();
  return (formats[type] || []).map(key => ({key, label:labels[key]}));
}

export async function runAttachment(snapshot, instruction, endpoint, live, {followup = false, selectedAction = ''} = {}) {
  const sourceFile = snapshot.file;
  const type = sourceFile.name.split('.').pop().toLowerCase();
  const allowed = formats[type];
  let plan = localPlan(instruction, allowed);
  const selected = selectedAction || snapshot.action;
  let pdfInfo, regionBlocked = false;
  if (selected) {
    plan = normalisePlan({...localPlan(instruction, [selected]), action:selected}, allowed);
  } else if (live && instruction && instruction.toLowerCase().replace(/\b(?:can|could|would|you|please|i|want|to|me|for|convert|converted|process|prepare|prep|this|the|my|an?|attached|file|svg|pdf|it)\b|[^a-z0-9]/g, '')) {
    if (type === 'pdf') pdfInfo = await inspectPdf(sourceFile);
    try {
      const response = await fetch(endpoint.replace('/api/chat', '/api/plan'), {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({format:type, instruction:instruction.slice(0,2000), pdf:pdfInfo?.metadata}), signal:AbortSignal.timeout(15000)
      });
      if (response.status === 403 && (await response.clone().json().catch(() => null))?.error === 'region_unavailable') regionBlocked = true;
      if (response.ok) {
        const suggested = normalisePlan(await response.json(), allowed);
        plan = plan.action ? {...(suggested.action === plan.action ? suggested : {}), ...plan} : suggested;
      }
    } catch { /* The local planner and manual selection also work offline. */ }
  }
  if (!plan.action) return {
    reply:regionBlocked ? 'JoelGPT is not available in your region' : followup ? null : 'What would you like me to do with this file? Choose a utility below or tell me in your next message.',
    pending:true
  };
  if (type === 'pdf') pdfInfo ??= await inspectPdf(sourceFile);
  const source = type === 'xlsx' ? await sheetAsCsv(sourceFile, snapshot.sheet) : sourceFile;
  return {reply:await exportAttachment(source, plan, instruction, pdfInfo), pending:false};
}
