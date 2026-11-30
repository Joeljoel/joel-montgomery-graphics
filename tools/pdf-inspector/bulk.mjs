const standards = [
  ['DL', 99, 210], ['A0', 841, 1189], ['A1', 594, 841], ['A2', 420, 594],
  ['A3', 297, 420], ['A4', 210, 297], ['A5', 148, 210], ['A6', 105, 148],
  ['A7', 74, 105], ['A8', 52, 74]
];

export function classify({width, height}) {
  const short = Math.min(width,height), long = Math.max(width,height);
  const match = standards.find(([,w,h]) => Math.abs(w-short)<=0.5 && Math.abs(h-long)<=0.5);
  if (!match) return {key: short.toFixed(2)+'×'+long.toFixed(2), width, height};
  const [,w,h] = match;
  return {key: match[0], width: width>height?h:w, height:width>height?w:h,
    standard: true};
}

// The existing Illustrator-style exporter reserves 33 pt (11.64 mm) per edge.
// Round up to 12 mm for PDF page rounding. InDesign's default marks fit inside this.
export function suggestTrim(pages) {
  let candidate;
  for (const page of pages) {
    if (page.explicit.trim || page.bleed) return;
    const {width,height} = page.sizes.trim;
    if (classify(page.sizes.trim).standard) return;
    const landscape = width > height;
    const matches = standards.filter(([,w,h]) => {
      const x = (Math.min(width,height)-w)/2;
      const y = (Math.max(width,height)-h)/2;
      return Math.min(x,y) > 0 && Math.max(x,y) <= 12 && Math.abs(x-y) <= 0.5;
    });
    if (matches.length !== 1) return;
    const [key,w,h] = matches[0];
    if (candidate && candidate.key !== key) return;
    candidate ??= {key, width:landscape?h:w, height:landscape?w:h};
  }
  return candidate;
}

export function commonStandard(pages) {
  const first = classify(pages[0].sizes.trim);
  return first.standard && pages.every(page => classify(page.sizes.trim).key === first.key)
    ? first : undefined;
}

export function groupReports(reports) {
  const groups = new Map(), separate = [];
  for (const report of reports) {
    if (report.error) { separate.push(report); continue; }
    const sizes = report.bulkTrim ? [classify(report.bulkTrim)] : report.pages.map(p => classify(p.sizes.trim));
    const first = sizes[0];
    const similar = (a,b) => a.key===b.key || (!standards.some(([name])=>name===a.key || name===b.key) &&
      Math.abs(Math.min(a.width,a.height)-Math.min(b.width,b.height))<=0.5 &&
      Math.abs(Math.max(a.width,a.height)-Math.max(b.width,b.height))<=0.5);
    if (sizes.some(s=>!similar(s,first))) { separate.push(report); continue; }
    let group = [...groups.values()].find(group=>similar(group.size,first));
    if (!group) {
      group={size:first, members:[]};
      groups.set(first.key,group);
    }
    group.members.push(report);
  }
  return {groups:[...groups.values()], separate};
}

// Centre on the existing trim, including PDFs with asymmetric printer margins.
export function setGroupTrim(page, info, size, mmPerPoint) {
  let {width,height} = size;
  if ((size.referenceLandscape ?? (width>height)) !== (info.sizes.trim.width>info.sizes.trim.height)) [width,height]=[height,width];
  if (info.rotation%180) [width,height]=[height,width];
  const factor = mmPerPoint*info.userUnit;
  const box = page.getTrimBox();
  const w = width/factor, h = height/factor;
  page.setTrimBox(box.x+(box.width-w)/2, box.y+(box.height-h)/2, w, h);
}

export function memberTrim(member, groupSize, target) {
  const source = member.pages[0].sizes.trim;
  const current = member.bulkTrim ?? source;
  const swap = (current.width > current.height) !== (groupSize.width > groupSize.height);
  return {width:swap ? target.height : target.width, height:swap ? target.width : target.height,
    referenceLandscape:source.width > source.height};
}
