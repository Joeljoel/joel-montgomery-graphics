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
    adjusted: Math.abs(short-w)>0.01 || Math.abs(long-h)>0.01};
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
      group={size:first, members:[], adjusted:false};
      groups.set(first.key,group);
    }
    group.members.push(report);
    group.adjusted ||= sizes.some(s=>s.adjusted);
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
