import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';
import {drainGrate} from './drain-grate.js?v=0.1101.0-dev';

// The exported parts are in local pivot space. Reuse the room's existing
// animation anchors and batch by optical finish, never by individual bolt.
export function pressureKit(room,finish){
  const modules=new Map(),fallback=new Set(),sync=[];
  function add(name,anchor,original,flip=false,omit){
    if(!modules.has(name))modules.set(name,Object.assign([],{omit}));
    modules.get(name).push({anchor,flip});
    if(original)fallback.add(original);
  }
  function install(asset='PressureKit',revision='0.292.0-dev',label){
    parkAsset(asset,kit=>{
      const display=new T.Group(),halfTurn=new T.Matrix4().makeRotationY(Math.PI);
      display.name='Pressure machinery';
      kit.updateMatrixWorld(true);
      for(const [name,places] of modules){
        const source=name==='Drain'?drainGrate():kit.getObjectByName(name);
        if(!source)throw Error('Missing '+name);
        const finishes=[[],[]];
        source.traverse(child=>{
          if(!child.isMesh||places.omit&&child.material.name===places.omit)return;
          const geo=child.geometry.clone().applyMatrix4(child.matrixWorld);
          const m=child.material,n=geo.attributes.position.count;
          const rgb=new Float32Array(3*n),mr=new Float32Array(2*n);
          for(let i=0;i<n;i++){
            m.color.toArray(rgb,i*3);
            mr[i*2]=m.metalness;mr[i*2+1]=m.roughness;
          }
          geo.setAttribute('color',new T.BufferAttribute(rgb,3));
          geo.setAttribute('parkMR',new T.BufferAttribute(mr,2));
          finishes[Number(m.metalness>.5)].push(geo);
        });
        for(const parts of finishes){
          if(!parts.length)continue;
          const geometry=mergeGeometries(parts);
          if(!geometry)throw Error('Incompatible pressure mesh '+name);
          for(const part of parts)part.dispose();
          const material=new T.MeshStandardMaterial({vertexColors:true});
          material.name=parts===finishes[1]?'Alloy':'Coating';
          const batch=new T.InstancedMesh(geometry,material,places.length);
          batch.name=name+' '+material.name;
          batch.receiveShadow=true;
          const matrix=new T.Matrix4(),values=batch.instanceMatrix.array;
          let initialized=false;
          const update=()=>{
            let changed=!initialized;
            places.forEach(({anchor,flip},i)=>{
              anchor.updateMatrix();matrix.copy(anchor.matrix);
              if(flip)matrix.multiply(halfTurn);
              // Both the shader input and the instanced bounds use stored
              // Float32 matrices. Skip uploads only when all values match.
              let differs=!initialized;
              for(let j=0;j<16&&!differs;j++)differs=!Object.is(values[i*16+j],Math.fround(matrix.elements[j]));
              if(differs){batch.setMatrixAt(i,matrix);changed=true;}
            });
            if(changed){batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();}
            initialized=true;
          };
          update();
          if(['Column','Table','Press','Ram','Drive'].includes(name))sync.push(update);
          display.add(batch);
        }
      }
      finish(display);
      if(label)display.name=label;
      room.add(display);
      for(const o of fallback){
        o.visible=false;
        // These procedural originals are hidden only after the authored
        // replacement is committed. Retain local anchor updates for sync.
        if(o.isGroup){const visit=o.updateMatrixWorld;o.updateMatrixWorld=function retiredFallbackVisit(force){if(this.visible)visit.call(this,force)}}
      }
    },revision);
  }
  return {add,install,update(){for(const f of sync)f()}};
}
