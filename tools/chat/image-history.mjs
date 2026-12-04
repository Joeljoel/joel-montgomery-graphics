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
