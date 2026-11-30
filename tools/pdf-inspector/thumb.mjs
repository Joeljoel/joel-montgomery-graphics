const base='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38';
let renderer;
let queue=Promise.resolve();
const cache=new WeakMap();
async function preview(file) {
  renderer ??= import(base+'/build/pdf.min.mjs').then(pdfjs=>{
    pdfjs.GlobalWorkerOptions.workerSrc=base+'/build/pdf.worker.min.mjs';
    return pdfjs;
  });
  const pdfjs=await renderer;
  const task=pdfjs.getDocument({data:await file.arrayBuffer(), isEvalSupported:false,
    cMapUrl:base+'/cmaps/', cMapPacked:true, standardFontDataUrl:base+'/standard_fonts/'});
  try {
    const pdf=await task.promise, page=await pdf.getPage(1);
    const original=page.getViewport({scale:1});
    const viewport=page.getViewport({scale:180/Math.max(original.width,original.height)});
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(viewport.width); canvas.height=Math.ceil(viewport.height);
    await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
    return canvas.toDataURL('image/png');
  } finally { await task.destroy(); }
}

export function thumbnail(file) {
  const box=document.createElement('span');
  box.className='pdf-thumb';
  box.textContent='PDF';
  box.setAttribute('aria-hidden','true');
  if (!cache.has(file)) {
    const job=queue.then(()=>preview(file)).catch(()=>null);
    cache.set(file,job); queue=job;
  }
  cache.get(file).then(src=>{
    if (!src) return;
    const image=document.createElement('img');
    image.alt=''; image.src=src; box.replaceChildren(image);
  });
  return box;
}
