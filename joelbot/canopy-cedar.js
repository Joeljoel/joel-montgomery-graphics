import * as T from './vendor/three.module.min.js';

// Cedar has sixteen horizontal cuts. Derive the relief from the installed
// grain, including the dark countersinks. Never sample across a board edge.
const W=128,H=256,rows=H/16;
let shared;
function mill(image){
  const canvas=document.createElement('canvas');
  canvas.width=W;canvas.height=H;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(image,0,0,W,H);
  const pixels=ctx.getImageData(0,0,W,H).data;
  const normals=new Uint8ClampedArray(W*H*4),mr=new Uint8ClampedArray(W*H*4);
  for(let y=0;y<H;y++){
    const row=y%rows,band=(y-row)/rows;
    const iron=band===15,soil=band===14;
    for(let x=0;x<W;x++){
      const i=4*(x+y*W),g=pixels[i+1];
      const a=row?pixels[i+1-4*W]:g,b=row<rows-1?pixels[i+1+4*W]:g;
      const l=x?pixels[i-3]:g,r=x<W-1?pixels[i+5]:g;
      const scale=iron||soil ? .35 : 1.55;
      const dx=scale*(l-r),dy=scale*(a-b),k=127/Math.sqrt(dx*dx+dy*dy+127*127);
      normals[i]=128+k*dx;normals[i+1]=128+k*dy;normals[i+2]=128+k*127;normals[i+3]=255;
      const pore=Math.min(26,Math.max(-16,(l+r+a+b)*.7-g*2.8));
      const pin=band<8&&(x<9||x>=W-9)&&g<85;
      mr[i]=255;mr[i+1]=iron?138:soil?249:pin?150:(band<8?181:207)+pore;
      mr[i+2]=iron?108:pin?88:0;mr[i+3]=255;
    }
  }
  function data(bytes,label){
    const t=new T.DataTexture(new Uint8Array(bytes.buffer),W,H);
    t.name='Canopy cedar '+label;
    t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
    t.needsUpdate=true;return t;
  }
  const packed=data(mr,'roughness and metalness');
  return {normalMap:data(normals,'grain'),roughnessMap:packed,metalnessMap:packed};
}

export function finishCedar(material,texture){
  if(texture.image?.width!==1024||texture.image.height!==1024)return;
  // Leave the lossless colour atlas usable if pixel reads are unavailable.
  try{shared??=mill(texture.image)}catch{return}
  material.setValues({...shared,roughness:1,metalness:1});
  material.normalScale.set(.68,.68);
  material.needsUpdate=true;
}
