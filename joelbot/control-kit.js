import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {parkAsset} from './park-assets.js?v=0.263.0-dev';

// Room-local origins. The real rocker and its moving face remain authoritative.
export function cabinetArt(room,fallback,base,finish){
  const crownLight=[],pointers=[],lamps=new Map();
  let power=-1,ready=false;
  parkAsset('ControlKit',kit=>{
    const staticParts=new T.Group(),housing=base.children[0];
    const shell=housing.children.find(o=>o.isMesh);
    const lampsByPart=new Set(['Diffuser','Lantern','Telemetry']);
    staticParts.name='Operator hardware';
    function module(name,poses,parent=staticParts){
      const source=kit.getObjectByName(name),buckets=new Map();
      source.updateWorldMatrix(true,true);
      source.traverse(o=>{
        if(!o.isMesh)return;
        const m=o.material,key=lampsByPart.has(m.name)?m.name:m.metalness>.5?'Alloy':'Coating';
        const g=o.geometry.clone().applyMatrix4(o.matrixWorld);
        if(!lampsByPart.has(key)){
          const n=g.attributes.position.count,rgb=new Float32Array(n*3),mr=new Float32Array(n*2);
          for(let i=0;i<n;i++){
            m.color.toArray(rgb,i*3);mr[2*i]=m.metalness;mr[2*i+1]=m.roughness;
          }
          g.setAttribute('color',new T.BufferAttribute(rgb,3));
          g.setAttribute('parkMR',new T.BufferAttribute(mr,2));
        }else lamps.set(key,m);
        if(!buckets.has(key))buckets.set(key,[]);
        buckets.get(key).push(g);
      });
      for(const [key,geos] of buckets){
        const geo=mergeGeometries(geos);
        if(!geo)throw Error('ControlKit '+name);
        geos.forEach(g=>g.dispose());
        const material=lamps.get(key)||new T.MeshStandardMaterial({vertexColors:true});
        material.name=key;
        const mesh=new T.InstancedMesh(geo,material,poses.length);
        mesh.name=name+' '+key;mesh.receiveShadow=true;
        poses.forEach(([x,y,z,yaw=0],i)=>mesh.setMatrixAt(i,new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z)));
        if(name==='Pointer')pointers.push(mesh);
        if(name==='Batten')crownLight.push(mesh);
        parent.add(mesh);
      }
    }
    const centers=[66.72,69.29,71.86],trays=[57,61,65,69,73].map(x=>[x,30.51,-.48]);
    for(let x=68;x<=152;x+=12)for(const z of [-9,8,22])if(x!==140||z!==-9)trays.push([x,29.7,z]);
    // This one existing light intersects the glass bend. Keep it last so
    // the onboard cutaway can omit just this instance from each finish.
    trays.push([140,29.7,-9]);
    module('Station',centers.map(x=>[x,20,-5.05]));
    module('Pointer',centers.map(x=>[x,23.54,-4.609]));
    module('Batten',trays);
    module('Breaker',[[55,23.47,-10.22,Math.PI/2],[71.34,23.47,-6.5,Math.PI]]);
    module('Sconce',[[65.47,26.19,-5.2],[73.16,26.19,-5.2],[55,25.35,-16.9625,Math.PI/2],[67.425,25.35,-6.5,Math.PI]]);
    const surround=new T.Group();surround.name=staticParts.name;
    module('Isolation',[[0,0,0]],surround);
    finish(staticParts);finish(surround);
    housing.add(surround);room.add(staticParts);
    shell.visible=false;fallback.visible=false;
    ready=true;
  },'0.293.0-dev');
  const local=new T.Matrix4();
  return (value,insideBend=false)=>{
    for(const m of crownLight)m.count=m.instanceMatrix.count-Number(insideBend);
    if(!ready||power===value)return;
    power=value;
    for(const mesh of pointers){
      for(let i=0;i<3;i++)mesh.setMatrixAt(i,local.makeRotationZ(2.18-power*(2.16+.34*i)).setPosition(66.72+2.57*i,23.54,-4.609));
      mesh.instanceMatrix.needsUpdate=true;
    }
    const screen=lamps.get('Telemetry'),tube=lamps.get('Diffuser');
    screen.color.set(0x53f4fc).multiplyScalar(.05+.95*power);
    screen.emissiveIntensity=power*.93;
    tube.emissiveIntensity=.23+.83*power;
    lamps.get('Lantern').emissiveIntensity=1.45;
  };
}

// Shared by the two working breakers and the breakaway guard-room decoy.
// Shorten the post between the weld and the upper gland, before cloning or
// splitting the export. Leave feet at zero and all upper hardware rigid.
export const breakerDrop=.60;
export function fitBreaker(root){
  for(const name of ['Case','Hardware','Beacon','Mushroom']){
    const g=root.getObjectByName(name).geometry,p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const y=p.getY(i),u=T.MathUtils.clamp((y-.15)/.73,0,1);
      p.setY(i,y-breakerDrop*u);
      if(name==='Mushroom')p.setZ(i,p.getZ(i)+.02);
    }
    p.needsUpdate=true;
    g.computeBoundingBox();g.computeBoundingSphere();
  }
}

// Fitted breaker parts are rigid: only their object transforms/materials animate.
// Partition the index, not the already-fitted position/normal/colour/UV arrays.
// Unknown exporter metadata or dynamic/morphed geometry keeps the old clone path.
export function breakerSlice(g,indices){
  if(g.type!=="BufferGeometry"||g.groups.length||Object.keys(g.morphAttributes).length||Object.keys(g.userData).length||
    g.drawRange.start!==0||g.drawRange.count!==Infinity||Object.values(g.attributes).some(a=>a.isInterleavedBufferAttribute||a.usage===T.DynamicDrawUsage))
    return g.clone().setIndex(indices);
  const out=new T.BufferGeometry();out.name=g.name;
  for(const [key,attribute] of Object.entries(g.attributes))out.setAttribute(key,attribute);
  out.boundingBox=g.boundingBox?.clone()??null;out.boundingSphere=g.boundingSphere?.clone()??null;
  return out.setIndex(indices);
}

// One draw, including the black divider ribs and raised edges of the lenses.
export function breakerGauge(parent,origin=[0,0,0]){
  const pieces=[],labels=[],red=new T.Color(0xff251e),green=new T.Color(0x29ff70);
  let count=0;
  function cell(x,y,z,w,h,d,tint,slot=-1){
    const g=new T.BoxGeometry(w,h,d).translate(x,y,z),n=g.attributes.position.count;
    const rgb=new T.BufferAttribute(new Float32Array(3*n),3),c=new T.Color(tint);
    for(let i=0;i<n;i++)rgb.setXYZ(i,c.r,c.g,c.b);
    if(slot>=0)labels.push({slot,first:count,last:count+n});
    count+=n;g.setAttribute('color',rgb);pieces.push(g);
  }
  cell(0,0,0,.86,.194,.081,0x111e31);
  cell(0,.092,.041,.824,.013,.012,0x97adaf);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.201;
    cell(x,0,.053,.163,.125,.035,red,i);
    cell(x,.046,.072,.135,.012,.005,0xfff3b9);
  }
  const g=mergeGeometries(pieces),rgb=g.attributes.color;
  const panel=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}));
  panel.name='Breaker charge';panel.position.set(0,2.111-breakerDrop,.303);
  panel.position.sub(new T.Vector3(...origin));parent.add(panel);
  let level=0;
  return n=>{
    if(n===level)return;
    level=n;
    for(const {slot,first,last} of labels){
      const c=slot<n?green:red;
      for(let i=first;i<last;i++)rgb.setXYZ(i,c.r,c.g,c.b);
    }
    rgb.needsUpdate=true;
  };
}
