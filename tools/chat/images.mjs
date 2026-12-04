const mimeTypes=new Set(['image/png','image/jpeg','image/webp']);
const createPattern=/^(?:(?:please|hey)[, ]+)*(?:(?:can|could|would|will)\s+(?:you|u)\s+|(?:i(?:'d| would) like|i want)\s+(?:you\s+to\s+)?)?(?:generate|create|make|draw|render|illustrate|design|produce)\s+(?:me\s+)?(?:an?\s+|some\s+|the\s+)?(?:[\w-]+\s+){0,5}(?:image|picture|photo|illustration|background|wallpaper|artwork|poster|icon|logo|graphic|texture|pattern|portrait|landscape)\b/i;
const editPattern=/^(?:(?:please|can you|could you|can u)\s+)*(?:make (?:it|this|the image)|change (?:it|this|the|its)|remove (?:the|its)|add (?:a|an|some|more|the)|replace (?:the|its)|edit (?:it|this|the image)|regenerate|try again|another version|more (?:colourful|colorful|realistic|abstract)|less (?:colourful|colorful|realistic|abstract))\b/i;
export function isRasterImage(file) { return !!file && mimeTypes.has(file.type); }
export function imageIntent(text,{hasReference=false,previousImage=false}={}) {
  if(!text.trim())return false;
  if(/^(?:how|what|why|where|which|explain|tell me)\b/i.test(text))return false;
  if(/\b(?:svg|vector|script|code|html|css|qr code|barcode|pdf)\b/i.test(text)&&!/\b(?:image|photo|picture|illustration)\b/i.test(text))return false;
  const request = text.trim().replace(/^(?:(?:please|hey)[, ]+)*(?:(?:can|could|would|will)\s+(?:you|u)\s+|(?:i(?:'d| would) like|i want)\s+(?:you\s+to\s+)?)?/i,'');
  const directDrawing = /^(?:draw|illustrate|paint|sketch|render)\s+(?:me\s+)?\S/i.test(request);
  const referenceEdit = /^(?:edit|transform|stylise|stylize|recolour|recolor|enhance|retouch|restore|crop|convert|turn|make|change|remove|replace|add|use|recreate|give|put|apply|swap|brighten|darken|sharpen|upscale)\b/i.test(request);
  return createPattern.test(text)||directDrawing||
    ((hasReference||previousImage)&&editPattern.test(text))||
    (hasReference&&referenceEdit);
}
export function imageSize(text,fallback='1024x1024') {
  if(/\b(?:16\s*:\s*9|widescreen)\b/i.test(text))return '1024x576';
  if(/\b(?:9\s*:\s*16|vertical story|phone wallpaper)\b/i.test(text))return '576x1024';
  if(/\b(?:3\s*:\s*2|landscape|wide|horizontal)\b/i.test(text))return '1536x1024';
  if(/\b(?:2\s*:\s*3|portrait|vertical|tall)\b/i.test(text))return '1024x1536';
  if(/\b(?:1\s*:\s*1|square)\b/i.test(text))return '1024x1024';
  return fallback;
}
export function isImageEdit(text) {return editPattern.test(text);}
export async function prepareReference(blob) {
  if(!mimeTypes.has(blob.type)||blob.size>20*1024*1024)throw Error('Choose a JPG, PNG or WebP image under 20 MB.');
  const bitmap=await createImageBitmap(blob);
  try {
    const ratio=Math.min(1,512/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(bitmap.width*ratio));
    canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
    return canvas.toDataURL('image/png').split(',')[1];
  }finally{bitmap.close();}
}
export function generatedBlob(image) {
  if(!mimeTypes.has(image?.mime)||typeof image.image!=='string'||image.image.length>12000000||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(image.image))throw Error('No valid image received.');
  const bytes=Uint8Array.from(atob(image.image),c=>c.charCodeAt(0));
  return new Blob([bytes],{type:image.mime});
}
export function imageError(status,body) {
  if(body?.error==='daily_ai_limit')return 'JoelGPT has reached its daily AI usage limit. Try again after 10 am AEST (Queensland time). File conversions are still available.';
  if(status===429)return 'Image generation limit reached. Try again in a minute.';
  if(body?.error==='image_rejected')return 'The image provider rejected this request.';
  if(body?.error==='invalid_image_request')return 'The image request or reference was invalid.';
  return 'Could not generate an image. Try again later.';
}
export async function requestImage(endpoint,prompt,size,reference) {
  const response=await fetch(endpoint.replace('/api/chat','/api/image'),{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({prompt,size,reference}),signal:AbortSignal.timeout(90000)
  });
  const body=await response.json().catch(()=>null);
  if(!response.ok)throw Error(imageError(response.status,body));
  return generatedBlob(body);
}
export const sampleSource='https://github.com/VincentGourbin/flux-2-swift-mlx/blob/c67e1e811187f50469aa8763d1406c51585b63c5/docs/examples/flux2-klein-4b/README.md';
export const sampleURL='https://raw.githubusercontent.com/VincentGourbin/flux-2-swift-mlx/c67e1e811187f50469aa8763d1406c51585b63c5/docs/examples/flux2-klein-4b/klein_4b/beaver_1024.png';
export async function previewImage() {
  const response=await fetch(sampleURL,{signal:AbortSignal.timeout(15000),credentials:'omit'});
  if(!response.ok)throw Error('The published FLUX sample could not be loaded.');
  const blob=await response.blob();
  if(!mimeTypes.has(blob.type)||blob.size>9000000)throw Error('The published sample was invalid.');
  return blob;
}
export function imageFilename(blob) {
  return 'joelgpt-image.'+({'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}[blob.type]||'png');
}
const glyphs = {
  expand: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>'
};
function imageIconButton(doc,kind,label,action) {
  const button=doc.createElement('button');
  button.type='button';button.className='image-icon-button';
  button.title=label;button.setAttribute('aria-label',label);
  // Static, trusted SVGs only.
  button.innerHTML='<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+glyphs[kind]+'</svg>';
  button.onclick=action;return button;
}
export function appendGeneratedImage(parent,image) {
  const doc=parent.ownerDocument;
  const url=image.url;
  const figure=doc.createElement('figure');figure.className='generated-image';
  const stage=doc.createElement('div');stage.className='image-stage';
  const expand=doc.createElement('button');expand.type='button';expand.className='image-expand';
  expand.setAttribute('aria-label','Expand generated image');
  const img=doc.createElement('img');img.src=url;img.alt=image.sample?'FLUX.2 Klein 4B sample: a beaver building a dam':'AI-generated image';
  expand.append(img);
  const download=()=>{const a=doc.createElement('a');a.href=url;a.download=imageFilename(image.blob);doc.body.append(a);a.click();a.remove();};
  const downloadButton=()=>imageIconButton(doc,'download','Download image',download);
  expand.onclick=()=>{
    const dialog=doc.createElement('dialog');dialog.className='image-lightbox';dialog.setAttribute('aria-label','Generated image');
    const full=doc.createElement('img');full.src=url;full.alt=img.alt;
    const controls=doc.createElement('div');controls.className='image-lightbox-controls';
    const close=imageIconButton(doc,'close','Close image',()=>dialog.close());
    controls.append(downloadButton(),close);dialog.append(controls,full);doc.body.append(dialog);
    dialog.addEventListener('close',()=>{dialog.remove();expand.focus();},{once:true});
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
    dialog.showModal();close.focus();
  };
  const controls=doc.createElement('div');controls.className='image-overlay-controls';
  controls.append(imageIconButton(doc,'expand','Expand image',expand.onclick),downloadButton());
  stage.append(expand,controls);
  const caption=doc.createElement('figcaption');caption.textContent=image.sample?'Published FLUX.2 Klein 4B sample · 1024 × 1024 · local MLX run':'AI-generated · FLUX.2 Klein 4B';
  if(image.sample){const source=doc.createElement('a');source.href=sampleSource;source.target='_blank';source.rel='noopener noreferrer';source.textContent='Source';caption.append(' · ',source);}
  figure.append(stage,caption);parent.append(figure);
}
