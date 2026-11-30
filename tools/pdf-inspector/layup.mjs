import { setGroupTrim } from './bulk.mjs';
import { analysePage, MM_PER_POINT } from './core.mjs';
import { drawCutMarks, recoverPageBleed } from './bleed.mjs';



export async function writeLayup(file, options, lib) {
  const output = await lib.PDFDocument.create();
  await appendLayup(output, file, options, lib);
  return output.save();
}

export async function appendLayup(output, file, options, lib) {
  const source = await lib.PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
  const { manual, width, height, bleedMm = 3, columns, rows } = options;
  if (![rows, columns].every(n => Number.isInteger(n) && n >= 1 && n <= 32))
    throw Error('Enter 1–32 rows and columns.');
  if (manual && (![width, height].every(n => Number.isFinite(n) && n > 0)))
    throw Error('Enter valid trim dimensions.');
  if (!Number.isFinite(bleedMm) || bleedMm < 0) throw Error('Enter a bleed of 0 mm or more.');
  const bleed = bleedMm / MM_PER_POINT;
  const margin = Math.max(33, bleed);
  const intents = source.catalog.get(lib.PDFName.of('OutputIntents'));
  if (intents && !output.catalog.has(lib.PDFName.of('OutputIntents'))) output.catalog.set(lib.PDFName.of('OutputIntents'), lib.PDFObjectCopier.for(source.context, output.context).copy(intents));
  for (const [index, page] of source.getPages().entries()) {
    let info = analysePage(page, lib);
    if (options.groupTrim) {
      setGroupTrim(page, info, options.groupTrim, MM_PER_POINT);
      info = analysePage(page, lib);
    }
    const unit = info.userUnit;
    const trim = page.getTrimBox();
    const sideways = info.rotation % 180 !== 0;
    if (manual) {
      const media = page.getMediaBox();
      const w = (sideways ? height : width) / (MM_PER_POINT * unit);
      const h = (sideways ? width : height) / (MM_PER_POINT * unit);
      Object.assign(trim, {width:w, height:h, x:media.x + (media.width-w)/2,
        y:media.y + (media.height-h)/2});
      page.setTrimBox(trim.x, trim.y, w, h);
    }
    const angle = info.rotation;
    const w = trim.width * unit, h = trim.height * unit;
    const cellW = angle % 180 ? h : w;
    const cellH = angle % 180 ? w : h;
    const gutter = 2 * bleed;
    const sheetW = columns * cellW + (columns - 1) * gutter;
    const sheetH = rows * cellH + (rows - 1) * gutter;
    const target = output.addPage([sheetW + 2*margin, sheetH + 2*margin]);
    target.setTrimBox(margin, margin, sheetW, sheetH);
    target.setBleedBox(margin-bleed, margin-bleed, sheetW+2*bleed, sheetH+2*bleed);
    const starts = (count, length) => Array.from({length:count}, (_,i) => margin + i*(length+gutter));
    const xs = starts(columns,cellW), ys = starts(rows,cellH);
    if (page.node.Contents()) {
      if (!info.bleed || manual || Object.values(info.bleed).some(n => n < bleedMm - 0.001))
        recoverPageBleed(page, trim, bleed/unit, lib, true, true);
      const pad = bleed/unit;
      const embedded = await output.embedPage(page, {left:trim.x-pad, bottom:trim.y-pad,
        right:trim.x+trim.width+pad, top:trim.y+trim.height+pad});
      const fullW = w + 2*bleed, fullH = h + 2*bleed;
      const rotated = angle % 180 !== 0;
      for (let row=0; row<rows; row++) {
        for (let col=0; col<columns; col++) {
          const cx = xs[col]+cellW/2, cy = ys[row]+cellH/2;
          const halfW = (rotated ? fullH : fullW)/2, halfH = (rotated ? fullW : fullH)/2;
          target.drawPage(embedded, {x:cx + ([180,270].includes(angle) ? halfW : -halfW),
            y:cy + ([90,180].includes(angle) ? halfH : -halfH), width:fullW, height:fullH, rotate:lib.degrees(-angle)});
        }
      }
    }
    const cuts = (positions,length) => gutter === 0
      ? [...positions, positions.at(-1)+length]
      : positions.flatMap(start => [start,start+length]);
    drawCutMarks(target, lib, target.getTrimBox(), margin, 1, cuts(xs,cellW), cuts(ys,cellH),
      {vertical:xs.slice(1), horizontal:ys.slice(1), gutter});
  }
}
