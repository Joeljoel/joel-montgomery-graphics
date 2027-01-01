import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {staticInstanceBatch} from './spatial-batch.js?v=0.1731.0-dev';
import {sceneryShadows} from './scenery-shadows.js?v=0.1731.0-dev';
import {finishShader} from './park-finishes.js?v=0.1731.0-dev';

// One vertex-coloured draw per serving. The two partial servings share
// the same grip point, so a bite never makes the remaining food jump.
function make(kind,bites){
  const parts=[],cream=0xfff1cf,teal=0x078d96,sun=0xffb733,navy=0x13354a;
  // Per-part finish in the existing vertex-colour batch. Paint, paper, food
  // and exposed fittings respond differently to the same park light.
  function finish(color){
    const f=(m,r)=>[m,r];
    if(kind==='burger'){
      if(color===0xe78b31||color===0xffa538)return f(0,.74); // baked bread
      if(color===0x692b19)return f(0,.81);
      if(color===0xffbf19)return f(0,.46);
      if(color===0xe83c26)return f(0,.38);
      if(color===cream)return f(0,.78);
      return f(0,.55); // lettuce
    }
    if(kind==='ice cream'){
      if(color===0xd98a37||color===0xffbe62||color===0xffb756)return f(0,.81);
      if(color===0xd31645)return f(0,.29);
      return f(0,.46);
    }
    if(kind==='drink'){
      if(color===sun)return f(0,.38); // straw and printed badge
      if(color===cream)return f(0,.33); // moulded lid and printed trim
      return f(0,.53); // coated paper shell and print
    }
    if(color===navy)return f(.04,.68);
    if(color===teal||color===0x18acac)return f(.07,.43); // painted steel
    if(color===sun)return f(.12,.36); // rolled enamel lid
    if(color===0x071625)return f(0,.88); // inset dark liner
    return f(0,.52); // ivory pictogram
  }
  function add(g,color,x=0,y=0,z=0){
    if(g.index)g=g.toNonIndexed();
    g.deleteAttribute('uv');g.translate(x,y,z);
    const p=g.attributes.position,c=new T.Color(color),a=new Float32Array(3*p.count);
    for(let i=0;i<p.count;i++)c.toArray(a,3*i);
    g.setAttribute('color',new T.BufferAttribute(a,3));
    const [metal,rough]=finish(color),mr=new Uint8Array(2*p.count);
    for(let i=0;i<mr.length;i+=2){mr[i]=Math.round(metal*255);mr[i+1]=Math.round(rough*255)}
    g.setAttribute('parkMR',new T.BufferAttribute(mr,2,true));parts.push(g);
  }
  const turned=(color,...profile)=>add(new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),32),color);
  const box=(color,w,h,d,x,y,z)=>add(new T.BoxGeometry(w,h,d),color,x,y,z);
  const band=(color,r,t,y)=>add(new T.TorusGeometry(r,t,6,32).rotateX(Math.PI/2),color,0,y);
  const tube=(points,r,n=12)=>new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),n,r,6);
  if(kind==='burger'){
    turned(0xe78b31,[0,-.104],[.11,-.104],[.135,-.097],[.146,-.078],[.145,-.055],[0,-.055]);
    turned(0x692b19,[0,-.056],[.14,-.056],[.155,-.046],[.155,-.013],[.141,-.004],[0,-.004]);
    const cheese=new T.BoxGeometry(.248,.013,.246,6,1,6).rotateY(.26);
    const p=cheese.attributes.position;
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)-Math.max(0,Math.hypot(p.getX(i),p.getZ(i))-.138)*.74);
    add(cheese,0xffbf19);
    add(new T.CylinderGeometry(.144,.144,.024,32),0xe83c26,0,.016);
    for(let i=0;i<14;i++){
      const a=i*2*Math.PI/14;
      add(new T.SphereGeometry(1,10,6).scale(.052,.016,.038).rotateZ(.25*Math.sin(i*3)).rotateY(a),
        i%2?0x82c525:0x52a22d,.128*Math.sin(a),.033,.128*Math.cos(a));
    }
    turned(0xffa538,[0,.039],[.142,.039],[.151,.049],[.15,.073],[.135,.096],[.10,.118],[.054,.13],[0,.134]);
    for(let i=0;i<24;i++){
      const r=.12*Math.sqrt((i+.5)/24),a=i*2.4;
      add(new T.SphereGeometry(1,8,5).scale(.007,.003,.014).rotateY(i),cream,r*Math.sin(a),.135-1.86*r*r,r*Math.cos(a));
    }
  }else if(kind==='ice cream'){
    turned(0xd98a37,[0,-.154],[.014,-.154],[.102,.105],[.105,.124],[0,.124]);
    for(let i=0;i<10;i++)for(const sign of [-1,1]){
      const route=[];
      for(let j=0;j<=8;j++){
        const r=.032+j*.009,a=i*Math.PI/5+sign*j*.20;
        route.push([r*Math.sin(a),-.105+j*.027,r*Math.cos(a)]);
      }
      add(tube(route,.0034,9),0xffbe62);
    }
    band(0xffb756,.10,.009,.116);
    const swirl=[];
    for(let i=0;i<=42;i++){
      const t=i/42,a=t*17,r=.078*(1-t);
      swirl.push([r*Math.sin(a),.146+t*.195,r*Math.cos(a)]);
    }
    add(new T.CylinderGeometry(.086,.102,.025,24),cream,0,.133);
    add(tube(swirl,.051,66).translate(0,-.125,0).scale(1-bites*.14,1-bites*.37,1-bites*.14).translate(0,.125,0),0xff93aa);
    if(!bites)add(new T.SphereGeometry(.032,16,10),0xd31645,.023,.387,0);
  }else if(kind==='drink'){
    turned(0xef4931,[0,-.107],[.068,-.107],[.099,.145],[0,.145]);
    turned(teal,[.078,-.045],[.095,.091]);
    band(cream,.094,.005,.09);band(cream,.078,.005,-.045);
    turned(cream,[0,.137],[.106,.137],[.107,.155],[.096,.16],[.091,.175],[0,.175]);
    add(tube([[0,.17,0],[0,.24,0],[-.006,.27,-.02],[-.03,.286,-.091]],.012),sun);
    for(const z of [-1,1])add(new T.CylinderGeometry(.045,.045,.008,20).rotateX(Math.PI/2),sun,0,.024,z*.087);
    for(let i=0;i<3;i++)box(i<3-bites?cream:navy,.008,.024,.022,.089,.066-i*.034,0);
  }else{
    // Ribbed teal barrel with rolled lip, recessed liner and a cream waste pictogram.
    turned(navy,[0,0],[.256,0],[.286,.032],[.284,.12],[0,.12]);
    turned(teal,[.266,.085],[.294,.827],[.306,.87]);
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12;
      add(new T.CylinderGeometry(.014,.012,.74,6).rotateX(.035).rotateY(a),0x18acac,.28*Math.sin(a),.46,.28*Math.cos(a));
    }
    band(navy,.295,.023,.83);
    turned(sun,[.287,.846],[.325,.862],[.331,.9],[.315,1.02],[.29,1.06],[.196,1.06],[.18,1.035],[.175,.98]);
    turned(0x071625,[.177,.986],[.166,.86],[0,.86]);
    for(const sign of [-1,1]){
      add(new T.CylinderGeometry(.187,.187,.035,32).rotateX(Math.PI/2),navy,0,.51,.287*sign);
      const z=.31*sign;
      box(cream,.142,.157,.014,0,.48,z);box(cream,.181,.024,.014,0,.588,z);
      box(cream,.067,.03,.014,0,.612,z);
      for(const x of [-.036,0,.036])box(teal,.015,.11,.016,x,.48,z+sign*.006);
    }
  }
  const result=mergeGeometries(parts);
  if(kind==='burger'&&bites){
    const p=result.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),cut=(bites===1?-.082:.014)+.014*Math.cos(73*x);
      if(p.getZ(i)<cut)p.setZ(i,cut);
    }
    result.computeVertexNormals();
  }
  return result;
}

export function snackArt(root){
  const scene=root.parent,cache=new Map(),mat=new T.MeshStandardMaterial({name:'Park refreshments and litter bins | distinct surface finishes',vertexColors:true,roughness:.66});
  mat.onBeforeCompile=finishShader;mat.customProgramCacheKey=()=>'park-mr-1';
  const loose=[],pos=new T.Vector3();
  let held,bins;
  function geometry(kind,bites){
    const key=kind+bites;
    if(!cache.has(key))cache.set(key,make(kind,bites));
    return cache.get(key);
  }
  function mesh(parent,f){
    const m=new T.Mesh(geometry(f.kind,f.bites),mat);parent.add(m);m.name='Serving';return m;
  }
  return (s,wrist,imported)=>{
    if(s.bins&&!bins){
      bins=new T.Group();bins.name='Park litter bin visibility';scene.add(bins);
      const source=new T.InstancedMesh(geometry('bin',0),mat,s.bins.length);
      s.bins.forEach((b,i)=>source.setMatrixAt(i,new T.Matrix4().makeTranslation(b.x,b.y,b.z)));
      source.name='Park litter bins';source.receiveShadow=true;bins.add(source);
      // Depth cells follow the same wrapper as either visible instance
      // representation. Reuse one low-sided profile inside the ribbed
      // body, with the opening and recessed liner left in the silhouette.
      const shade=sceneryShadows(bins),matrix=new T.Matrix4();
      const barrel=new T.LatheGeometry([
        [.248,0],[.275,.86],[.309,.90],[.283,1.052],
        [.196,1.052],[.172,.98],[.161,.87],[0,.87]
      ].map(([r,y])=>new T.Vector2(r,y)),8);
      for(const {x,y,z} of s.bins)
        shade.mesh(barrel,matrix.makeTranslation(x,y,z),'Park litter bins');
      shade.build();
      // The wrapper preserves the original gameplay visibility; the exact
      // static chooser may then select intact or spatial instance batches.
      staticInstanceBatch(source,24);
    }
    if(bins)bins.visible=!!s.bins;
    const f=s.snacks?.held;
    if(held)held.visible=!!f;
    if(f){
      held??=mesh(root,f);held.geometry=geometry(f.kind,f.bites);
      const u=f.lift,cup=f.kind==='drink',burger=f.kind==='burger';
      const p=held.position.set(0,imported?-.134:-.24,0);
      wrist.localToWorld(p);root.worldToLocal(p);
      p.y+=burger?.148:cup?.055:.031;
      p.z+=burger?.055+.048*u:cup?.048+.028*u:.025+.035*u;
      held.rotation.set(cup?-.45*u:burger?.14*u:-.28*u,0,-.05+.12*u);
      root.localToWorld(pos.copy(p));f.hand={x:pos.x,y:pos.y,z:pos.z};
    }
    const drops=s.snacks?.drops||[];
    for(let i=0;i<Math.max(loose.length,drops.length);i++){
      const d=drops[i];
      if(!d){loose[i].visible=false;continue}
      const m=loose[i]??=mesh(scene,d),u=Math.min(1,d.age/d.t),v=1-u;
      m.visible=true;m.geometry=geometry(d.kind,d.bites);
      m.position.lerpVectors(d.start,d.end,u);m.position.y+=9*d.t*d.t*u*v;
      m.rotation.set(u*(d.bin?6.28:d.kind==='burger'?6.12:4.72),u*2,0);
      m.scale.setScalar(Math.min(1,(d.life-d.age)/((d.bin||d.end.water) ? .12 : .46)));
    }
  };
}
