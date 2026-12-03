import { formats, labels, localPlan, normalisePlan } from './file-actions.mjs';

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
let pdfInfo;
let choice;

async function readWorkbook(file, options) {
  workbookReader ??= import('./vendor/read-excel-file-5.8.8.min.js');
  await workbookReader;
  return globalThis.readXlsxFile(file, options);
}

export function clearAttachment() {
  byId('file-choices').replaceChildren();
  choice = undefined;
  file = null;
  extension = undefined;
  pdfInfo = undefined;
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
  const choices = byId('file-choices');
  choices.replaceChildren();
  if (loading) throw Error('The workbook is still opening. Try again in a moment.');
  if (extension === 'pdf') pdfInfo ??= await inspectPdf(file);
  const allowed = formats[extension];
  let plan = localPlan(instruction, allowed);
  const selected = choice ?? action.value;
  choice = undefined;
  if (selected) {
    plan = normalisePlan({...localPlan(instruction, [selected]), action:selected}, allowed);
  } else if (live && instruction && instruction.toLowerCase().replace(/\b(?:can|could|would|you|please|i|want|to|me|for|convert|converted|process|prepare|prep|this|the|my|an?|attached|file|svg|pdf|it)\b|[^a-z0-9]/g, '')) {

    try {
      const response = await fetch(endpoint.replace('/api/chat', '/api/plan'), {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({format:extension, instruction, pdf:pdfInfo?.metadata}), signal:AbortSignal.timeout(15000)
      });
      if (response.ok) {
        const suggested = normalisePlan(await response.json(), allowed);
        plan = plan.action ? {...(suggested.action === plan.action ? suggested : {}), ...plan} : suggested;
      }
    } catch { /* The local planner and manual selection also work offline. */ }
  }
  if (!plan.action) {
    for (const key of allowed) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = labels[key];
      button.onclick = () => {
        choice = key;
        byId('prompt').value = instruction;
        composer.requestSubmit();
      };
      choices.append(button);
    }
    return 'Which utility would you like to use?';
  }
  const source = extension === 'xlsx' ? await sheetAsCsv() : file;
  const reply = await exportAttachment(source, plan, instruction, pdfInfo);
  // The submitted turn already holds its own snapshot for editing/branching.
  // Only consume the composer attachment after the file workflow finishes.
  // An exception or an unresolved utility choice leaves it available for retry.
  clearAttachment();
  return reply;
}
