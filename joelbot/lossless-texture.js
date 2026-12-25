import * as T from './vendor/three.module.min.js';

// Same Texture object and image upload as TextureLoader, including when
// the lossless WebP is unavailable or cannot be decoded. Keep the PNG.
export function losslessTexture(webp,png,onLoad,onError){
  const texture=new T.Texture(),loader=new T.ImageLoader();
  const loaded=image=>{texture.image=image;texture.needsUpdate=true;onLoad?.(texture)};
  loader.load(webp,loaded,undefined,()=>loader.load(png,loaded,undefined,onError));
  return texture;
}
