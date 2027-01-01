import * as T from './vendor/three.module.min.js';

// A pair of cap-toe Oxfords. Model in the pose solver's ankle space,
// then undo the stock shell's rest transform at the socket.
let geometry,leather;
export function dressShoe(boot,tailored,side){
  geometry??=makeLast();
  leather??=new T.MeshStandardMaterial({vertexColors:true,roughness:.34,envMapIntensity:.23});
  // Reuse Joelbot's filtered studio cards for a faint sheen in deep shade.
  // A saved pair can appear on the procedural rig before the GLB arrives.
  if(tailored&&!leather.envMap){
    const reflection=boot.getObjectByProperty('isMesh',true)?.material.envMap;
    if(reflection){leather.envMap=reflection;leather.needsUpdate=true}
  }
  const shoe=new T.Mesh(geometry,leather);
  shoe.name=boot.name+' dress shoe';
  shoe.scale.set(side,1,1).divide(tailored?new T.Vector3(1,.1734/.137,.95):boot.scale);
  if(tailored)shoe.position.z=.022/.95;
  shoe.castShadow=shoe.receiveShadow=true;
  boot.add(shoe);
  return shoe;
}

function makeLast(){
  const xyz=[],rgb=[],faces=[],colour=new T.Color();
  function point(x,y,z,c){
    colour.setHex(c).toArray(rgb,rgb.length);
    return xyz.push(x,y,z)/3-1;
  }
  function join(a,b,loop=false){
    for(let i=0;i<a.length-(loop?0:1);i++){
      const j=(i+1)%a.length;
      faces.push(a[i],b[i],a[j],a[j],b[i],b[j]);
    }
  }
  // Back to front: depth, half breadth, crown height, welt height.
  // Pinch the waist, leave room for the ball, turn the toe slightly in.
  const sections=[
    [-.135,.012,-.047,-.121],[-.13,.046,-.018,-.121],[-.111,.078,.001,-.121],
    [-.081,.092,.006,-.121],[-.041,.095,.006,-.121],[0,.092,.012,-.121],
    [.041,.091,.012,-.126],[.073,.096,.004,-.137],[.093,.101,-.009,-.143],
    [.114,.105,-.025,-.145],[.135,.106,-.041,-.144],[.151,.104,-.05,-.141],
    [.159,.102,-.054,-.139],[.164,.101,-.052,-.137],[.18,.095,-.054,-.131],
    [.201,.081,-.059,-.123],[.219,.06,-.067,-.115],[.231,.034,-.079,-.108],
    [.236,.009,-.093,-.105]
  ];
  const shift=z=>-.011*Math.max(0,(z-.1)/.142)**2;
  const profile=[[-.95,0],[-1,.26],[-.97,.54],[-.86,.76],[-.65,.90],[-.35,.976],
    [0,1],[.35,.976],[.65,.90],[.86,.76],[.97,.54],[1,.26],[.95,0]];
  const rows=sections.map(([z,w,h,y],i)=>profile.map(([x,t])=>{
    const c=i===12?0x090910:t<.3?0x10101a:t<.8?0x1a1b25:i>12?0x202230:0x252633;
    return point(shift(z)+w*x,y+(h-y)*t,z,c);
  }));
  rows.forEach((r,i)=>{if(i)join(rows[i-1],r)});
  for(const row of [rows[0],rows.at(-1).slice().reverse()]){
    for(let i=1;i<row.length-1;i++)faces.push(row[0],row[i],row[i+1]);
  }
  // Follow the spring of the toe with a bevelled leather sole. The
  // forefoot and stacked heel both meet the solver's -.1734 plant plane.
  const outline=parts=>[1,-1].flatMap(s=>(s>0?parts:parts.slice().reverse()).map(
    ([z,w,,y])=>[shift(z)+s*w,y,z]));
  function stack(path,layers){
    let prev;
    for(const [scale,dy,c] of layers){
      const ring=path.map(([x,y,z])=>point(x*scale,y+dy,z*scale,c));
      if(prev)join(prev,ring,true);
      prev=ring;
    }
    // Independent flat strips across the bottom and the exposed welt.
    for(const [scale,dy,c] of [layers[0],layers.at(-1)]){
      const bottom=dy===layers[0][1];
      const strips=path.slice(0,path.length/2).map(([x,y,z],i)=>
        [path[path.length-1-i][0],x].map(u=>point(u*scale,y+dy,z*scale,c)));
      strips.forEach((r,i)=>{if(i)bottom?join(r,strips[i-1]):join(strips[i-1],r)});
    }
  }
  stack(outline(sections),[[1,-.0284,0x10101a],[1.04,-.023,0x191921],
    [1.046,-.009,0x17141a],[1.05,-.006,0x754634],[1.05,-.002,0x55312a],[1.02,.003,0x281f23]]);
  stack(outline([...sections.slice(0,5),[-.021,.094,0,-.121],[-.014,.086,0,-.121]]),
    [[.96,-.0524,0x0d0e16],[1,-.048,0x22212a],[1,-.038,0x17151a],[1.01,-.025,0x402c28]]);

  // Rolled topline and dark throat seated around the ankle bearing.
  let prev;
  for(const [w,d,y,c] of [[.087,.106,-.039,0x13131c],[.091,.108,.011,0x1b1b25],
    [.086,.104,.022,0x393743],[.076,.092,.023,0x171620],[.068,.083,.016,0x090914],
    [.067,.075,.047,0x191926],[.049,.053,.072,0x191926]]){
    const ring=Array.from({length:20},(_,i)=>{
      const a=Math.PI*i/10;
      return point(w*Math.sin(a),y-.01*Math.sin(a)**2,d*Math.cos(a)-.021,c);
    });
    if(prev)join(ring,prev,true);
    prev=ring;
  }
  const top=point(0,.079,-.021,0x191926);
  for(let i=0;i<prev.length;i++)faces.push(prev[i],prev[(i+1)%prev.length],top);

  // Three curved bar laces between small warm metal eyelets.
  function trim(g,c){
    const start=xyz.length/3,p=g.attributes.position;
    for(let i=0;i<p.count;i++)point(p.getX(i),p.getY(i),p.getZ(i),c);
    if(g.index)for(const i of g.index.array)faces.push(start+i);
    else for(let i=0;i<p.count;i++)faces.push(start+i);
  }
  for(const [z,,h] of sections.slice(8,11)){
    const line=new T.QuadraticBezierCurve3(new T.Vector3(-.042,h-.004,z),
      new T.Vector3(0,h+.013,z+.004),new T.Vector3(.042,h-.004,z));
    trim(new T.TubeGeometry(line,6,.0048,6),0x605f72);
    for(const side of [-1,1])trim(new T.IcosahedronGeometry(.0085,0)
      .scale(1,.65,1).rotateX(-.61).translate(side*.042,h-.005,z),0xdba054);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setIndex(faces);g.computeVertexNormals();
  return g;
}
