import { askLayout, chooseMaskShapes } from "./file-dialog.js";
import { commonStandard, suggestTrim } from '../pdf-inspector/bulk.mjs';
import { presets, orientation } from '../pdf-inspector/layup-presets.mjs';

function pdfWorker(message) {
  const worker = new Worker(new URL('../pdf-inspector/inspect-worker.mjs', import.meta.url), {type:'module'});
  return new Promise((resolve, reject) => {
    worker.onerror = () => reject(Error('The PDF processor could not load.'));
    worker.onmessage = ({data}) => data.error ? reject(Error(data.error)) : resolve(data);
    worker.postMessage(message);
  }).finally(() => worker.terminate());
}

export async function inspectPdf(source) {
  if (source.size > 150 * 1024 * 1024) throw Error('This PDF exceeds the 150 MB browser processing limit.');
  const report = await pdfWorker(source);
  report.standard = commonStandard(report.pages) ?? suggestTrim(report.pages);
  const {width, height} = report.standard ?? report.pages[0].sizes.trim;
  report.metadata = {pages:report.pages.length, trimMm:[width,height], mixedSizes:report.summary.mixedSizes};
  return report;
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

async function exportPdf(source, plan, instruction, report) {
  const {pages, trimMm, mixedSizes} = report.metadata;
  if (plan.action === 'inspect') {
    const size = trimMm.map(n => Number(n.toFixed(2))).join(' × ');
    return pages + (pages === 1 ? ' page' : ' pages') + ' · ' + size + ' mm trim' + (mixedSizes ? ' on page 1 (mixed page sizes).' : '.');
  }
  const groupTrim = report.standard;
  if (groupTrim) groupTrim.referenceLandscape = groupTrim.width > groupTrim.height;
  let mm = plan.bleedMm ?? 3;
  let message, suffix;
  if (plan.action === 'bleed') {
    message = {action:'bleed', source, mm, groupTrim, marks:plan.marks ?? true, recreateOutline:report.hasRasterOutline};
    suffix = '-' + mm + 'mm.pdf';
  } else {
    const count = instruction.match(/\b(\d+)\s*[- ]?up\b/i);
    const matches = presets.filter(p => report.pages.every(page => orientation(groupTrim ?? page.sizes.trim, p) !== null) &&
      (!count || p.rows * p.columns === Number(count[1])));
    const preset = matches.length === 1 ? matches[0] : undefined;
    const explicitGrid = /\b\d+\s*[x×]\s*\d+\b|\b(?:rows?|columns?)\b/i.test(instruction);
    const usePreset = count && preset && !explicitGrid;
    let rows = usePreset ? preset.rows : plan.rows ?? preset?.rows;
    let columns = usePreset ? preset.columns : plan.columns ?? preset?.columns;
    const hasQuantity = /\d|\b(?:one|two|three|four|five|six|seven|eight|nine|ten|dozen|double|triple)\b/i.test(instruction.replace(/\d+(?:\.\d+)?\s*mm|\bA[0-9]\b/gi, ''));
    if (!preset && !hasQuantity) rows = columns = undefined;
    if (!rows || !columns) {
      const size = mixedSizes ? 'this mixed-size PDF' : trimMm.map(n => Number(n.toFixed(2))).join(' × ') + ' mm';
      const settings = await askLayout(size, {rows, columns, bleedMm:mm});
      if (!settings) return 'Layup cancelled.';
      ({rows, columns, bleedMm:mm} = settings);
    }
    message = {action:'layup', source, options:{rows, columns, bleedMm:mm, groupTrim}};
    suffix = '-' + rows * columns + 'up.pdf';
  }
  const {bytes} = await pdfWorker(message);
  const name = source.name.replace(/\.pdf$/i, '') + suffix;
  download(new Blob([bytes], {type:'application/pdf'}), name);
  return 'Download started: ' + name;
}

// These converters use a rendered DOM for SVG geometry or canvas output.
async function runBrowserConverter(source, plan) {
  const frame = document.createElement('iframe');
  frame.tabIndex = -1;
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;left:-12000px;width:900px;height:700px;visibility:hidden';
  const loaded = new Promise((resolve, reject) => {
    frame.onload = resolve;
    frame.onerror = () => reject(Error('Could not load the converter.'));
  });
  frame.src = new URL('../' + plan.action + '/?utilitiesFrame=1&chatExport=1', import.meta.url);
  document.body.append(frame);
  try {
    await loaded;
    const converted = await frame.contentWindow.exportAttachment(source, plan);
    if (converted.needsShapeSelection) return converted;
    return converted.map(({suffix, blob}) => ({suffix, blob:new Blob([blob], {type:blob.type})}));
  } finally { frame.remove(); }
}

export async function exportAttachment(source, plan, instruction, report) {
  if (report) return exportPdf(source, plan, instruction, report);
  const stem = source.name.replace(/\.[^.]+$/, '');
  let outputs;
  if (plan.action === 'trim') {
    if (source.size > 20 * 1024 * 1024) throw Error('Please use an SVG under 20 MB.');
    const {trimSvg} = await import('../trim/trim-svg.js');
    const {svg} = await trimSvg(await source.text());
    outputs = [{suffix:'-trimmed.svg', blob:new Blob([svg], {type:'image/svg+xml'})}];
  } else if (plan.action === 'barcode') {
    const {parse, prepare, convert} = await import('../barcode/core.mjs');
    const text = await source.text();
    const delimiter = /\.csv$/i.test(source.name) ? ',' : '\t';
    const first = parse(text, delimiter)[0];
    const header = first.some(v => /^(code|sku|barcode|barcodevalue|id|name)$/i.test(v.trim()));
    const table = prepare(text, delimiter, header);
    let column = table.selected;
    if (column < 0) column = table.headers.findIndex(v => /^(code|sku)$/i.test(v));
    if (column < 0) throw Error('Give the source column a Barcode heading so I can identify it.');
    const {bytes} = convert(table.headers, table.rows, column, 'BarcodeFormatted');
    outputs = [{suffix:'_InDesign.txt', blob:new Blob([bytes], {type:'text/plain'})}];
  } else if (plan.action === 'image-grid') {
    const {extract} = await import('../image-grid/links.mjs');
    const urls = extract(await source.text());
    if (!urls.length) throw Error('No Easil image links found.');
    const doc = document.implementation.createHTMLDocument('Image Reference Grid');
    doc.body.style.cssText = 'columns:4 200px;column-gap:12px';
    for (const url of urls) {
      const img = doc.createElement('img');
      img.src = url;
      img.style.cssText = 'width:100%;margin-bottom:12px';
      doc.body.append(img);
    }
    outputs = [{suffix:'-grid.html', blob:new Blob(['<!DOCTYPE html>',doc.documentElement.outerHTML], {type:'text/html'})}];
  } else {
    outputs = await runBrowserConverter(source, plan);
    if (outputs.needsShapeSelection) {
      await chooseMaskShapes(source);
      return 'Mask editor closed.';
    }
  }
  if (outputs.length > 1) {
    const {Archive} = await import('../qr/core.mjs');
    const zip = new Archive();
    for (const {suffix, blob} of outputs) zip.add(stem + suffix, new Uint8Array(await blob.arrayBuffer()));
    outputs = [{suffix:'-mask.zip',blob:zip.finish()}];
  }
  const {blob, suffix} = outputs[0];
  download(blob, stem + suffix);
  return 'Download started: ' + stem + suffix;
}
