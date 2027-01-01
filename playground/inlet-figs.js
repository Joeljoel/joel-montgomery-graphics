import * as T from './vendor/three.module.min.js';

// Outside of the five steps from the lagoon inlet. The seeded figs used to
// intersect the sandstone. Turn the taller fork over the landing and set the
// smaller one obliquely down the bank, both clear of the cedar.
export function inletFigs(parent,land,grid){
  const figs=[
    {seedX:192.165,seedZ:-99.571,x:189.93,z:-99.45,size:.98,angle:1.005,w:1.68,d:1.07},
    {seedX:196.633,seedZ:-95.259,x:195.19,z:-94.81,size:.84,angle:2.84,w:1.49,d:1.22}
  ];
  // Loam banks up between the five buttresses. Sample the rendered triangles,
  // including the recess under the planks, so the skirt sinks into the lawn.
  const {position,color}=land.geometry.attributes;
  const pos=[],col=[],idx=[],n=20,tint=new T.Color(),grass=new T.Color();
  function turf(x,z){
    const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j;
    const a=grid(i+1,j),b=grid(i,j+1),c=u+v<=1?grid(i,j):grid(i+1,j+1);
    const s=u+v<=1?u:1-v,t=u+v<=1?v:1-u;
    const sample=(attr,k)=>s*attr.getComponent(a,k)+t*attr.getComponent(b,k)+(1-s-t)*attr.getComponent(c,k);
    grass.setRGB(sample(color,0),sample(color,1),sample(color,2));
    return sample(position,1);
  }
  for(const tree of figs){
    const {x,z,angle,w,d}=tree;
    // Fill the centre too. The normal camera cutaway can dissolve the trunk.
    const centre=pos.length/3;
    tree.y=turf(x,z);
    pos.push(x,tree.y+.105,z);
    tint.setHex(0x39241e).toArray(col,col.length);
    for(const [r,rise,pigment,blend] of [[.36,.116,0x52321f,0],
      [.55,.083,0x795033,0],[.75,.058,0x77512c,.12],[.91,.025,0x62622a,.85],[1.06,-.052,0,1]]){
      const base=pos.length/3;
      for(let i=0;i<n;i++){
        const a=angle+2*Math.PI*i/n,run=.98+.105*Math.cos(3*a+x)+.09*Math.sin(7*a+z);
        const u=x+r*run*w*Math.cos(a),v=z+r*run*d*Math.sin(a);
        const fleck=Math.sin(i*13.71+r*33+x),ridge=Math.cos(5*(Math.atan2(v-z,u-x)-angle+.16));
        pos.push(u,turf(u,v)+rise*(1+.28*fleck-.32*ridge),v);
        tint.setHex(pigment).multiplyScalar(1+.28*fleck-.26*ridge).lerp(grass,blend).toArray(col,col.length);
        const p=base+i,q=base+(i+1)%n;
        if(base===centre+1)idx.push(centre,q,p);
        else idx.push(p-n,q-n,p,p,q-n,q);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  const tones=new T.Float32BufferAttribute(col,3);
  g.setAttribute('color',tones);g.setAttribute('wetTint',tones);
  g.setIndex(idx);g.computeVertexNormals();
  // Same world-space CourtLoam, including the worn grass at the edge.
  const m=new T.Mesh(g,land.material);
  m.name='Lagoon inlet · fig beds';m.receiveShadow=true;parent.add(m);

  // Keep the flowers below the camera when turning towards the upper walk.
  // Both groups share existing planting cells and their sliding distance tier.
  const plants=[
    ['Fanleaf',188.83,-99.95,1.1,.79],['Fern',188.96,-99.12,.38,.59],
    ['Tuft',188.31,-99.37,1.4,.66],['Fern',191.1,-99.02,-.53,.56],
    ['Aroid',191.45,-99.35,2.8,.81],['Tuft',191.64,-98.81,.6,.5],
    ['Fanleaf',193.67,-95.94,1.9,.83],['Fern',193.36,-95.38,1.32,.58],
    ['Firebird',194.43,-95.56,2.7,.53],['Fern',195.86,-94.03,.67,.87],
    ['Aroid',196.36,-94.58,2.38,.73]
  ].map(([key,x,z,yaw,s])=>[key,x,turf(x,z)-.05,z,yaw,s]);
  return {figs,plants};
}
