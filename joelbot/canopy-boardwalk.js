import {crossingFinish} from './planter-finish.js?v=0.1616.0-dev';
import {losslessTexture} from './lossless-texture.js?v=0.1229.0-dev';
import {tightStaticFrustum} from './works-occlusion.js?v=0.1494.0-dev';
import * as T from './vendor/three.module.min.js';
import {parkAsset} from './park-assets.js?v=0.1616.0-dev';
import {finishCedar} from './canopy-cedar.js?v=0.1616.0-dev';
import {restPlanter} from './canopy-rest-planter.js?v=0.1098.0-dev';

// Atlas bands 0–7 run across the walk. Keep the cut ends, risers and iron
// collars in the same draw as the planks and bearer assembly.
function timber(){
  const c=document.createElement('canvas');c.width=512;c.height=512;
  const ctx=c.getContext('2d');
  const bands=['ad7145','bf8552','af7546','bd7f4a','c38b59','ae7549','bd8052','b67a48',
    'd79d62','965d36','89532d','714329','955831','72412a','523420','454141'];
  bands.forEach((color,i)=>{
    ctx.fillStyle='#'+color;ctx.fillRect(0,i*32,512,32);
    if(i===15)return;
    if(i<8)for(const x of [19,493])for(const y of [9,23]){
      ctx.fillStyle='#634433';ctx.beginPath();ctx.ellipse(x,32*i+y,3,1.7,0,0,7);ctx.fill();
    }
  });
  const map=new T.CanvasTexture(c);
  map.flipY=false;map.colorSpace=T.SRGBColorSpace;
  const finish=new T.MeshStandardMaterial({map,roughness:.91});
  losslessTexture(new URL('./assets/Cedar.webp?v=0.1229.0-dev',import.meta.url).href,new URL('./assets/Cedar.png?v=435b',import.meta.url).href,texture=>{
    texture.flipY=false;texture.colorSpace=T.SRGBColorSpace;
    finish.map=texture;map.dispose();finishCedar(finish,texture);
  });
  return finish;
}

export function canopyBoardwalks(parent,canopy){
  const {at,routes}=canopy.walks,material=timber();
  return {
    covers(x,z){return at(x,z)!=null},
    crossings(backups){
      parkAsset('Crossings',root=>{
        const parts=Array.from(backups,([key,old])=>[old,root.getObjectByName('Timber_'+key)]);
        if(parts.some(([,m])=>!m?.geometry?.attributes.uv))return;
        const ink=['ad5532','d68b54','176569','f1b157','453424','205933','468633','698f33','27764b',
          '77a235','36844a','91ab46','da4325','ff7434','ffc640','f4513b'];
        const pots=root.getObjectByName('Timber_planters');
        let planting=pots?.isMesh&&crossingFinish(pots.geometry,ink);
        if(!planting){
          const palette=new T.DataTexture(new Uint8Array(ink.flatMap(c=>[parseInt(c.slice(0,2),16),parseInt(c.slice(2,4),16),parseInt(c.slice(4),16),255])),16,1);
          palette.colorSpace=T.SRGBColorSpace;palette.needsUpdate=true;
          planting=new T.MeshStandardMaterial({map:palette,roughness:.94,side:T.DoubleSide});
        }
        for(const [old,m] of parts){
          if(m.name==='Timber_pavilion'){const kit=m.geometry;m.geometry=restPlanter(kit);if(m.geometry!==kit)kit.dispose()}
          m.material=m.name==='Timber_planters'?planting:material;m.receiveShadow=true;m.castShadow=false;old.parent.add(m);old.removeFromParent();
          old.traverse(o=>{if(o.isMesh)o.geometry.dispose()});
        }
      },"0.760.0-fan1");
    },
    build(){
      // Synchronous closed timber blocks match every landing and tread even offline.
      const blocks=new Map();
      for(const {id,bays} of routes){
        const xyz=[],uv=[];
        for(const {corners,height} of bays){
          const face=(a,b,c,d,band)=>{
            for(const i of [a,b,c,a,c,d]){
              const [x,z]=corners[i%4];
              xyz.push(x,i<4?height:height-.41,z);
              uv.push(i%4===0||i%4===3?0:1,(band+(i%4<2?.95:.05))/16);
            }
          };
          face(0,3,2,1,0);face(4,5,6,7,13);
          for(let i=0;i<4;i++){const j=(i+1)%4;face(j+4,i+4,i,j,11)}
        }
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
        g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
        const m=new T.Mesh(g,material);m.name='Timber fallback '+id;m.receiveShadow=true;
        blocks.set(id,m);parent.add(m);
      }
      parkAsset('Walks',root=>{
        const pairs=routes.map(({id})=>[blocks.get(id),root.children.find(m=>m.name.endsWith(id))]);
        if(pairs.some(([,m])=>!m?.geometry?.attributes.uv))return;
        for(const [old,m] of pairs){
          m.name=m.name.replaceAll('_',' ');m.material=material;m.receiveShadow=true;m.castShadow=false;old.removeFromParent();old.geometry.dispose();
          if(m.name==='Canopy boardwalk 02'&&m.geometry.index?.count===8574)tightStaticFrustum(m);
        }
        parent.add(root);
      },"0.689.0-decks1");
    }
  };
}
