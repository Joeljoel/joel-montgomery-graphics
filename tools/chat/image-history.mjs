// Immutable history snapshots allow conversation branches to inherit versions
// without changes on one branch overwriting another.
export function imageHistory(original,stored) {
  return stored || {versions:[original],index:0};
}
export function appendVersion(history,image) {
  const versions=[...history.versions,image];
  return {versions,index:versions.length-1};
}
export function stepVersion(history,step) {
  const index=history.index+step;
  if(!Number.isInteger(index)||index<0||index>=history.versions.length)return history;
  return {...history,index};
}
export function displayedVersion(history) {return history.versions[history.index];}
export function defaultRegenerationModel(image) {
  if(image.overseas)return 'schnell';
  return image.model==='schnell'?'schnell':'klein-4b';
}


// Each thread image is a group of versions in chronological order.
// Moving across a group boundary lands on the nearest version in that direction.
export function stepThreadImage(groups, groupIndex, versionIndex, direction) {
  if (direction !== -1 && direction !== 1) return null;
  const count = groups[groupIndex];
  if (!Number.isInteger(versionIndex) || !count || versionIndex < 0 || versionIndex >= count) return null;
  const next = versionIndex + direction;
  if (next >= 0 && next < count) return { groupIndex, versionIndex: next };
  const adjacent = groupIndex + direction;
  if (!groups[adjacent]) return null;
  return { groupIndex: adjacent, versionIndex: direction === 1 ? 0 : groups[adjacent] - 1 };
}
