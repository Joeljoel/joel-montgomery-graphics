import { displayedVersion, defaultRegenerationModel, stepThreadImage } from './image-history.mjs?v=thread-gallery-1';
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
  if(body?.error==='klein_9b_limit')return 'Klein 9B is an expensive model and generations are limited. Switch to a cheaper model, or try again later';
  if(body?.error==='overseas_image_model')return overseasImageNote;
  if(body?.error==='overseas_image_limit')return 'Image generation limit reached. Try again later.';
  if(body?.error==='daily_ai_limit')return 'JoelGPT has reached its daily AI usage limit. Try again after 10 am AEST (Queensland time). File conversions are still available.';
  if(status===429)return 'Image generation limit reached. Try again in a minute.';
  if(body?.error==='image_rejected')return 'The image provider rejected this request.';
  if(body?.error==='invalid_image_request')return 'The image request or reference was invalid.';
  return 'Could not generate an image. Try again later.';
}
export async function requestImage(endpoint,prompt,size,reference,model='klein-4b',confirmed=false) {
  const response=await fetch(endpoint.replace('/api/chat','/api/image'),{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({prompt,size,reference,model,confirmed}),signal:AbortSignal.timeout(90000)
  });
  const body=await response.json().catch(()=>null);
  if(!response.ok)throw Error(imageError(response.status,body));
  return generatedBlob(body);
}
export const sampleSource='https://github.com/VincentGourbin/flux-2-swift-mlx/blob/c67e1e811187f50469aa8763d1406c51585b63c5/docs/examples/flux2-klein-4b/README.md';
export const sampleURL='https://raw.githubusercontent.com/VincentGourbin/flux-2-swift-mlx/c67e1e811187f50469aa8763d1406c51585b63c5/docs/examples/flux2-klein-4b/klein_4b/beaver_1024.png';
export const imageModels = Object.freeze([
  {key:'schnell',name:'FLUX.1 Schnell',short:'Schnell'},
  {key:'klein-4b',name:'FLUX.2 Klein 4B',short:'Klein 4B'},
  {key:'klein-9b',name:'FLUX.2 Klein 9B',short:'Klein 9B',warning:'FLUX.2 Klein 9B uses ~13× more credits than FLUX.2 Klein 4B. Use sparingly.'}
]);
const samples = Object.freeze({
  'klein-4b':{url:sampleURL,source:sampleSource,description:'a beaver building a dam · local MLX run'},
  'klein-9b':{url:'https://raw.githubusercontent.com/VincentGourbin/flux-2-swift-mlx/c67e1e811187f50469aa8763d1406c51585b63c5/docs/examples/flux2-klein-9b/klein_9b/beaver_1024.png',source:'https://github.com/VincentGourbin/flux-2-swift-mlx/blob/c67e1e811187f50469aa8763d1406c51585b63c5/docs/examples/flux2-klein-9b/README.md',description:'a beaver building a dam · local MLX run'},
  schnell:{url:'https://raw.githubusercontent.com/comfyanonymous/ComfyUI_examples/f9431bb000ce792094ff345446e22cac1ea6cef3/flux/flux_schnell_example.png',source:'https://comfyanonymous.github.io/ComfyUI_examples/flux/#flux-schnell',description:'surreal still life · ComfyUI example (different prompt)'}
});
export const overseasImageNote='Your region can only use FLUX.1 Schnell, the cheapest image generation model. Image generations are limited.';
export function availableImageModels(reference,overseas=false) { return imageModels.map(model=>({...model,disabled:(overseas&&model.key!=='schnell')||(model.key==='schnell'&&!!reference),regional:overseas&&model.key!=='schnell'})); }
export async function fetchAccessPolicy(endpoint) {
  const response=await fetch(endpoint.replace('/api/chat','/api/policy'),{signal:AbortSignal.timeout(8000),cache:'no-store'});
  if(!response.ok)throw Error('Could not check image generation availability. Try again.');
  const data=await response.json();
  if(typeof data?.overseas!=='boolean'||data.defaultModel!==(data.overseas?'schnell':'klein-4b'))throw Error('Could not check image generation availability. Try again.');
  return data;
}
export async function previewImage(model='klein-4b') {
  const sample=samples[model]; if(!sample)throw Error('Unknown image model.');
  const response=await fetch(sample.url,{signal:AbortSignal.timeout(15000),credentials:'omit'});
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
function versionNavigator(doc,history,selectVersion,canSelect) {
  const nav=doc.createElement('span');nav.className='branch-nav image-version-nav';
  nav.setAttribute('role','group');nav.setAttribute('aria-label','Image generations');
  for(const step of [-1,1]){
    const arrow=doc.createElement('button');arrow.type='button';
    arrow.setAttribute('aria-label',step<0?'Previous generation':'Next generation');
    arrow.innerHTML='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+(step<0?'M10 3 5 8l5 5':'m6 3 5 5-5 5')+'"/></svg>';
    arrow.disabled=!history.versions[history.index+step];
    arrow.onclick=()=>{if(canSelect()&&!arrow.disabled)selectVersion(step);};
    nav.append(arrow);
    if(step<0)nav.append((history.index+1)+'/'+history.versions.length);
  }
  return nav;
}
// The visible thread DOM defines the gallery order; discarded branches
// are never included, and a regenerated figure retains its message key.
const lightboxEntries = new WeakMap();
function registerLightboxEntry(node,entry) { lightboxEntries.set(node,entry); }

export function registerAttachmentLightbox(card,file,url,canNavigate=()=>true) {
  registerLightboxEntry(card,{
    key:card,
    history:()=>({versions:[{url,blob:file,filename:file.name,alt:file.name}],index:0}),
    canNavigate,
    focus:()=>card.focus({preventScroll:true})
  });
  card.onclick=()=>openThreadLightbox(card);
}

function openThreadLightbox(source) {
  const doc=source.ownerDocument;
  if(doc.querySelector('.image-lightbox[open]'))return;
  const log=source.closest('#messages');
  const entries=()=>log
    ? [...log.querySelectorAll('.message-attachment,.generated-image')].map(node=>lightboxEntries.get(node)).filter(Boolean)
    : [lightboxEntries.get(source)].filter(Boolean);
  const initial=lightboxEntries.get(source);
  if(!initial)return;
  let key=initial.key;
  const dialog=doc.createElement('dialog');dialog.className='image-lightbox';dialog.setAttribute('aria-label','Conversation image viewer');
  const full=doc.createElement('img');
  const controls=doc.createElement('div');controls.className='image-lightbox-controls';
  const close=imageIconButton(doc,'close','Close image',()=>dialog.close());
  const versionRow=doc.createElement('div');versionRow.className='lightbox-versions';
  const current=()=>entries().find(entry=>entry.key===key);
  function destination(direction) {
    const groups=entries();
    const groupIndex=groups.findIndex(entry=>entry.key===key);
    if(groupIndex<0)return null;
    const target=stepThreadImage(groups.map(entry=>entry.history().versions.length),groupIndex,groups[groupIndex].history().index,direction);
    return target ? {...target,entry:groups[target.groupIndex]} : null;
  }
  function navigate(direction,focus=false) {
    if(!current()?.canNavigate())return;
    const next=destination(direction);
    if(!next||!next.entry.canNavigate())return;
    const delta=next.versionIndex-next.entry.history().index;
    if(delta)next.entry.selectVersion?.(delta);
    key=next.entry.key;
    refresh();
    if(focus)(versionRow.querySelector(direction<0?'[data-gallery-step="-1"]:not(:disabled)':'[data-gallery-step="1"]:not(:disabled)') || close).focus({preventScroll:true});
  }
  function refresh() {
    const entry=current();
    if(!entry)return;
    const groups=entries(),h=entry.history(),displayed=displayedVersion(h);
    const model=imageModels.find(item=>item.key===(displayed.model||'klein-4b')) || imageModels[1];
    full.src=displayed.url;
    full.alt=displayed.alt || (displayed.sample?model.name+' sample: '+samples[model.key].description:'AI-generated image');
    controls.replaceChildren();versionRow.replaceChildren();
    if(entry.regenerate)controls.append(regenerateControl(doc,displayed,async(key,confirmed)=>{
      await entry.regenerate(key,confirmed);
      if(dialog.isConnected&&dialog.open){
        refresh();controls.querySelector('.regenerate-main')?.focus({preventScroll:true});
      }
    },entry.canNavigate));
    controls.append(imageIconButton(doc,'download','Download image',()=>{
      const a=doc.createElement('a');a.href=displayed.url;a.download=displayed.filename||imageFilename(displayed.blob);doc.body.append(a);a.click();a.remove();
    }),close);
    if(groups.length>1||h.versions.length>1){
      const nav=doc.createElement('span');nav.className='branch-nav image-version-nav gallery-nav';
      nav.setAttribute('role','group');nav.setAttribute('aria-label','Conversation images and generations');
      for(const direction of [-1,1]){
        const arrow=doc.createElement('button');arrow.type='button';arrow.dataset.galleryStep=String(direction);
        const next=destination(direction);
        arrow.disabled=!next;
        arrow.setAttribute('aria-label',direction<0?'Previous image or generation':'Next image or generation');
        arrow.innerHTML='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+(direction<0?'M10 3 5 8l5 5':'m6 3 5 5-5 5')+'"/></svg>';
        arrow.onclick=()=>navigate(direction,true);
        nav.append(arrow);
        if(direction<0){
          const count=doc.createElement('span');count.className='gallery-position';count.setAttribute('aria-live','polite');
          count.textContent='Image '+(groups.indexOf(entry)+1)+'/'+groups.length+(h.versions.length>1?' · '+(h.index+1)+'/'+h.versions.length:'');
          nav.append(count);
        }
      }
      versionRow.append(nav);
    }
  }
  refresh();
  dialog.append(controls,full,versionRow);doc.body.append(dialog);
  dialog.addEventListener('keydown',event=>{
    if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
    if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
    if(event.target.closest?.('input,textarea,select,[contenteditable="true"],.regenerate-menu'))return;
    event.preventDefault();navigate(event.key==='ArrowLeft'?-1:1,true);
  });
  dialog.addEventListener('close',()=>{dialog.remove();current()?.focus();},{once:true});
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
  dialog.showModal();close.focus();
}

export function appendGeneratedImage(parent,image,{regenerate,canRegenerate=()=>true,history,selectVersion}={}) {
  const doc=parent.ownerDocument;
  const url=image.url;
  const model=imageModels.find(item=>item.key===(image.model||'klein-4b')) || imageModels[1];
  const sample=image.sample ? samples[model.key] : null;
  const figure=doc.createElement('figure');figure.className='generated-image';
  const stage=doc.createElement('div');stage.className='image-stage';
  const expand=doc.createElement('button');expand.type='button';expand.className='image-expand';
  expand.setAttribute('aria-label','Expand generated image');
  const img=doc.createElement('img');img.src=url;img.alt=image.sample?model.name+' sample: '+sample.description:'AI-generated image';
  expand.append(img);
  const download=()=>{const a=doc.createElement('a');a.href=url;a.download=imageFilename(image.blob);doc.body.append(a);a.click();a.remove();};
  const downloadButton=()=>imageIconButton(doc,'download','Download image',download);
  registerLightboxEntry(figure,{
    key:parent,
    history:history || (()=>({versions:[image],index:0})),
    selectVersion,
    regenerate,
    canNavigate:canRegenerate,
    focus:()=>parent.querySelector('.image-expand')?.focus({preventScroll:true})
  });
  expand.onclick=()=>openThreadLightbox(figure);
  const controls=doc.createElement('div');controls.className='image-overlay-controls';
  if(regenerate) controls.append(regenerateControl(doc,image,regenerate,canRegenerate));
  controls.append(imageIconButton(doc,'expand','Expand image',expand.onclick),downloadButton());
  stage.append(expand,controls);
  const caption=doc.createElement('figcaption');caption.textContent=image.sample?'Published sample · '+model.name+' · '+sample.description:'AI-generated · '+model.name;
  if(image.sample){const source=doc.createElement('a');source.href=sample.source;source.target='_blank';source.rel='noopener noreferrer';source.textContent='Source';caption.append(' · ',source);}
  const meta=doc.createElement('div');meta.className='image-meta';
  meta.append(caption);
  if(history&&selectVersion&&history().versions.length>1){
    meta.append(versionNavigator(doc,history(),step=>{
      selectVersion(step);
      parent.querySelector('.image-version-nav button:not(:disabled)')?.focus({preventScroll:true});
    },canRegenerate));
  }
  figure.append(stage,meta);parent.append(figure);
}

function regenerateControl(doc,image,regenerate,canRegenerate) {
  const wrapper=doc.createElement('div');wrapper.className='image-regenerate';
  let selected=defaultRegenerationModel(image), open=false, confirm=false, busy=false;
  const group=doc.createElement('div');group.className='regenerate-group';group.setAttribute('role','group');group.setAttribute('aria-label','Regenerate image');
  const menu=doc.createElement('div');menu.className='regenerate-menu';menu.hidden=true;menu.setAttribute('role','group');menu.setAttribute('aria-label','Image generation model');
  const feedback=doc.createElement('div');feedback.className='regenerate-feedback';feedback.hidden=true;feedback.setAttribute('role','status');
  wrapper.append(group,menu,feedback);
  const button=(label,action,cls='')=>{
    const el=doc.createElement('button');el.type='button';el.className=cls;el.textContent=label;el.onclick=action;return el;
  };
  function render(focus=false) {
    wrapper.classList.toggle('regenerate-active',open||confirm||busy||!feedback.hidden);
    group.replaceChildren();menu.replaceChildren();menu.hidden=!open;
    const model=imageModels.find(m=>m.key===selected)||imageModels[1];
    if(busy){const label=doc.createElement('span');label.textContent='Regenerating…';group.append(label);return;}
    if(confirm){
      const label=doc.createElement('span');label.className='regenerate-confirm-label';label.textContent='Use Klein 9B?';
      const yes=button('Yes',()=>run(true),'regenerate-yes');
      const cancel=button('Cancel',()=>{confirm=false;render(true);},'regenerate-cancel');
      group.append(label,yes,cancel);if(focus)yes.focus();return;
    }
    const main=button('Regenerate with '+model.short,()=>{
      if(!canRegenerate())return;
      feedback.hidden=true;open=false;
      if(selected==='klein-9b'){confirm=true;render(true);}else run(false);
    },'regenerate-main');
    main.replaceChildren('Regenerate with ');
    const name=doc.createElement('span');name.className='regenerate-model-name';name.textContent=model.short;
    main.append(name);
    const toggle=button('',()=>{if(!canRegenerate())return;open=!open;feedback.hidden=true;render(true);},'regenerate-toggle');
    toggle.setAttribute('aria-label','Choose regeneration model');toggle.setAttribute('aria-expanded',String(open));toggle.innerHTML='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 6 5 5 5-5"/></svg>';
    group.append(main,toggle);
    if(open){
      for(const choice of availableImageModels(image.reference,image.overseas)){
        const row=button('',()=>{selected=choice.key;open=false;render(true);},'regenerate-option');
        row.disabled=choice.disabled;row.setAttribute('aria-pressed',String(selected===choice.key));
        const title=doc.createElement('span');title.className='regenerate-option-title';title.textContent=choice.name;
        if(selected===choice.key){const tick=doc.createElement('span');tick.className='regenerate-tick';tick.innerHTML='<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none"><polyline stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="16 6 8.34519253 13.9252336 5 10.9626168"/></svg>';tick.setAttribute('aria-hidden','true');title.append(tick);}
        row.append(title);
        const note=choice.regional?'Not available in your region.':choice.disabled?'Text-to-image only; references are not supported.':choice.warning || (choice.key==='schnell'&&image.size!=='1024x1024'?'Uses the model’s default aspect ratio.':'');
        if(note){const sub=doc.createElement('small');sub.textContent=note;row.append(sub);}
        menu.append(row);
      }
      if(focus)menu.querySelector('[aria-pressed="true"]:not(:disabled)')?.focus();
    }else if(focus)main.focus();
  }
  async function run(confirmed) {
    if(busy||!canRegenerate()||(selected==='klein-9b'&&!confirmed))return;
    confirm=false;open=false;feedback.hidden=true;busy=true;render();
    try{await regenerate(selected,confirmed);}
    catch(error){feedback.textContent=error.message||'Could not regenerate image.';feedback.hidden=false;busy=false;render(true);}
  }
  wrapper.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&(open||confirm)){event.preventDefault();event.stopPropagation();open=false;confirm=false;render(true);}
  });
  wrapper.addEventListener('focusout',event=>{
    if(open&&event.relatedTarget&&!wrapper.contains(event.relatedTarget)){open=false;render();}
  });
  render();return wrapper;
}
