// Private diagnostic clipboard helper. Insecure LAN HTTP may not expose
// navigator.clipboard on iOS. Try the synchronous copy command inside the
// actual user tap before falling back to a manual selection.
export async function copyDiagnostic(text,button,parent,successLabel='Copied'){
  const active=document.activeElement, area=document.createElement('textarea');
  area.value=text;area.readOnly=true;area.setAttribute('aria-label','Diagnostic JSON');
  area.setAttribute('inputmode','none');area.style.cssText='position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;z-index:100002;pointer-events:none';
  // A trace copy can live inside a modal dialog. Focus must stay in it.
  const host=parent?.closest?.('dialog[open]')||parent||document.body;
  host.appendChild(area);
  const selected=()=>{try{area.focus({preventScroll:true});area.select();area.setSelectionRange(0,area.value.length)}catch{}};
  const complete=()=>{area.remove();button.textContent=successLabel;try{active?.focus({preventScroll:true})}catch{};return true};
  selected();
  try{if(document.activeElement===area&&area.selectionStart===0&&area.selectionEnd===text.length&&typeof document.execCommand==='function'&&document.execCommand('copy'))return complete()}catch{}
  try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);return complete()}}catch{}
  // Do not claim success when the browser rejected both APIs. Keep a visible,
  // selected textarea only as the last-resort alternative.
  area.style.cssText='position:relative;width:96%;height:35vh;opacity:1;z-index:100002;display:block;margin:8px 0;pointer-events:auto';
  if(parent&&parent!==host)parent.appendChild(area);
  selected();button.textContent='Select + copy below';return false;
}
