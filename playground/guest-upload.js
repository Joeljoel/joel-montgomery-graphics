// Every accepted instance is rewritten in packed slot order. Mark only
// the active prefix for GPU upload; later count increases rewrite all new slots.
export function uploadGuestPrefix(attribute,count){
  attribute.clearUpdateRanges();
  attribute.addUpdateRange(0,count*attribute.itemSize);
  attribute.needsUpdate=true;
}
