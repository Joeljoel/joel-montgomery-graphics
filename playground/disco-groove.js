import * as T from './vendor/three.module.min.js';

// One small print repeat around the shirt, with an unprinted strip for
// solid vertex colours. Warp the bands in both axes to curl the crests.
function cotton(){
  const w=512,h=256,pixels=new Uint8Array(w*h*4);
  pixels.fill(255,201*w*4);
  for(let y=0;y<=200;y++)for(let x=0;x<w;x++){
    const a=x*2*Math.PI/w,v=(y-8)/180;
    const u=5*a+.82*Math.sin(5.4*v+2*a)+.49*Math.cos(a-3*v);
    const wave=1.58*v+.222*Math.sin(u-1.45)+.039*Math.cos(2*u+.2)+.048*Math.sin(2*a+3*v)+.035;
    const t=wave-Math.floor(wave);
    const c=t<.22?0x141b49:t<.39?0x392e85:t<.51?0xffebc8:
      t<.65?0x4ed6ce:t<.78?0x098aa9:t<.92?0x243579:0x141b49;
    const i=(y*w+x)*4;
    pixels[i]=c>>16;pixels[i+1]=c>>8;pixels[i+2]=c;pixels[i+3]=255;
  }
  const map=new T.DataTexture(pixels,w,h);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return new T.MeshPhongMaterial({map,vertexColors:true,side:T.DoubleSide,shininess:10,specular:0x191821});
}

const ivory=0xfff1dc,pleat=0xe7d6c4,welt=0xc9b7ac,ink=0x14183c,brass=0xffbf4e;
const tau=2*Math.PI;
let material;

// Rest coordinates relative to the Chassis socket, independent of the pose
// in which the wardrobe opened. The rig already solves both arms and legs.
export function discoGroove(root){
  const get=name=>root.getObjectByName(name);
  const body=get('Chassis'),flip=get('Flip');
  const joints=[],inverses=[],covered=[],folds=[];
  function bind(node,x=0,y=0){
    inverses.push(new T.Matrix4().makeTranslation(-x,-y,0));
    return joints.push(node)-1;
  }
  const chest=bind(body),seat=new T.Group(),hip=bind(seat);
  flip.add(seat);
  const points=[],colors=[],uv=[],indices=[],skin=[],weights=[],color=new T.Color();
  function vertex(x,y,z,c,j,u=0,v=.9,k=j,mix=0){
    points.push(x,y,z);color.setHex(c).toArray(colors,colors.length);uv.push(u,v);
    skin.push(j,k,0,0);weights.push(1-mix,mix,0,0);
  }
  // Indexed panels. Columns run clockwise from the placket towards +X.
  function panel(cols,rows,sample,reverse=false,omit=null){
    const start=points.length/3;
    for(let i=0;i<=rows;i++)for(let n=0;n<=cols;n++){
      sample(n/cols,i,n);
      if(!n||!i||omit?.(i,n))continue;
      const d=start+i*(cols+1)+n,b=d-cols-1;
      if(reverse)indices.push(b-1,d-1,b,b,d-1,d);
      else indices.push(b-1,b,d-1,b,d,d-1);
    }
  }
  function detail(g,c,j=chest){
    const start=points.length/3,p=g.attributes.position;
    for(let i=0;i<p.count;i++)vertex(p.getX(i),p.getY(i),p.getZ(i),c,j);
    if(g.index)for(const index of g.index.array)indices.push(start+index);
    else for(let i=0;i<p.count;i++)indices.push(start+i);
  }
  function bar(x,y,z,w,h,d,c,j,angle=0){
    detail(new T.BoxGeometry(w,h,d).rotateY(angle).translate(x,y,z),c,j);
  }
  function cord(path,r,c){
    const line=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
    detail(new T.TubeGeometry(line,Math.ceil(path.length*1.5),r,5),c);
  }
  // Leave the actual orange enamel visible through a V in the front and
  // tailor a circular cutout around the live turbine and regen indicator.
  // height, half width, depth, front opening, rear opening (radians)
  const rows=[
    [.012,.215,.181,0,0],[.024,.235,.20,0,0],[.042,.246,.21,0,0],
    [.062,.245,.213,0,.265],[.10,.244,.218,0,.46],[.14,.252,.222,0,.535],
    [.17,.26,.223,0,.55],[.202,.272,.223,.105,.52],[.237,.279,.216,.213,.44],
    [.267,.279,.208,.317,.28],[.291,.272,.199,.408,0],[.31,.253,.185,.515,0],
    [.327,.211,.169,.637,0],[.339,.168,.15,.76,0]
  ];
  for(const s of [-1,1]){
    panel(19,rows.length-1,(u,i)=>{
      const [y,w,d,front,rear]=rows[i],a=s*(front+u*(Math.PI-front-rear));
      const ripple=.004*Math.sin(9*a+9*y)*Math.sin(4*a)**2;
      const x=(w+ripple)*Math.sin(a),z=(d+ripple)*Math.cos(a);
      vertex(x,y,z-Math.max(0,-Math.cos(a))**5*.019,0xffffff,chest,.5+a/tau,.04+2*y);
    },s<0);
    const facing=rows.slice(2,11).map(([y,w,d,,a])=>[
      s*w*Math.sin(a),y,-d*Math.cos(a)-.019*Math.cos(a)**5
    ]);
    cord(facing,.008,ink);
    // Raised, pointed camp collar with a rolled outer fold and dark piping.
    const lapel=[
      [[.002,.163,.226],[.013,.169,.227]],
      [[.025,.201,.228],[.126,.223,.212]],
      [[.055,.239,.219],[.108,.247,.211]],
      [[.089,.282,.201],[.227,.236,.151]],
      [[.101,.319,.175],[.191,.305,.151]],
      [[.114,.347,.126],[.173,.337,.111]],
      [[.15,.346,.042],[.201,.324,.047]]
    ];
    panel(5,lapel.length-1,(u,i)=>{
      const [a,b]=lapel[i],at=k=>a[k]+(b[k]-a[k])*u;
      vertex(s*at(0),at(1),at(2)+.016*Math.sin(Math.PI*u),0xffffff,chest,.295+s*.065*u,.17+i*.074);
    },s<0);
    cord(lapel.map(([a])=>[s*a[0],a[1],a[2]+.001]),.005,ink);
    cord(lapel.slice(2).map(([,b])=>[s*b[0],b[1],b[2]]),.005,0x353688);
  }
  cord([[-.094,.299,.171],[-.054,.26,.191],[0,.249,.20],[.054,.26,.191],[.094,.299,.171]],.0055,brass);
  for(let i=-3;i<=3;i++){
    const x=i*.016;
    detail(new T.SphereGeometry(.006,5,3).translate(x,.249+x*x*3.9,.202-x*x*3.2),0xffdf87);
  }
  cord([[-.016,.038,.211],[-.016,.105,.22],[-.016,.162,.224]],.003,ink);
  for(const [y,z] of [[.063,.216],[.109,.222],[.153,.226]]){
    detail(new T.SphereGeometry(.011,8,5).scale(1,1,.57).translate(0,y,z),ivory);
  }

  // The belt turns with the tucked shirt. A separate rounded seat bridges
  // it to the legs without twisting the trousers during a full spin.
  function band(j,profile,c){
    panel(24,profile.length-1,(u,i)=>{
      const [y,w,d]=profile[i],a=u*tau;
      vertex(w*Math.sin(a),y,d*Math.cos(a),c,j);
    });
  }

  band(hip,[[-.081,.037,.053],[-.064,.121,.121],[-.04,.166,.166],[-.012,.18,.18]],ivory);
  band(chest,[[-.021,.212,.175],[-.016,.23,.191],[.019,.231,.193],[.023,.226,.189]],0x332335);
  for(const s of [-1,1]){
    bar(s*.039,.001,.199,.009,.052,.013,brass);
    bar(0,.001+s*.022,.199,.078,.009,.013,brass);
    for(const a of [.63,2.36])bar(s*.235*Math.sin(a),0,.196*Math.cos(a),.021,.054,.011,ivory,chest,s*a);
  }
  bar(-.017,.001,.206,.036,.005,.006,brass);

  for(const [side,s] of [['Left',1],['Right',-1]]){
    const arm=get(side+'Arm'),leg=get(side+'Leg'),knee=get(side+'Knee'),boot=get(side+'Boot');
    const sleeve=bind(arm,.293*s,.213),thigh=bind(leg,.118*s,.008);
    const mid=new T.Group();leg.add(mid);
    const bend=bind(mid,.118*s,-.145),shin=bind(knee,.118*s,-.145);
    // Knee and ankle links stretch equally. Follow the end of the shin
    // and soften boot pitch, excluding the separate heel offset.
    const hem=new T.Group();knee.add(hem);
    folds.push({mid,knee,hem,boot});
    const cuff=bind(hem,.118*s,-.298);
    for(const joint of [leg,knee]){
      const shell=joint.children.find(o=>o.userData.name===joint.name+' shell');
      if(shell)covered.push({shell,visible:shell.visible});
    }
    const cap=[[-.135,.046],[-.14,.102],[-.135,.111],[-.116,.111],[-.112,.104],
      [-.06,.101],[0,.104],[.044,.094],[.076,.072],[.094,.039],[.098,.001]];
    panel(20,cap.length-1,(u,i)=>{
      const [y,r]=cap[i],a=(u-.5)*tau;
      vertex(.293*s+r*Math.sin(a),y+.213,r*Math.cos(a),i<2?ink:0xffffff,sleeve,
        .5+.105*Math.sin(a),.075+(y+.14)*2.55);
    });
    // A small brass stud on the outside of each folded sleeve.
    detail(new T.SphereGeometry(.023,8,5).scale(.43,1,1).translate(.394*s,.23,0),ink,sleeve);
    detail(new T.SphereGeometry(.015,8,5).scale(.55,1,1).translate(.402*s,.23,0),brass,sleeve);
    // Courses share the knee bisector at the crease, keeping the front
    // round on a deep tuck. A pressed ridge runs down each leg.
    const pants=[
      [-.282,.071,.072,cuff,welt],[-.282,.108,.11,cuff,pleat],[-.276,.111,.113,cuff,ivory],
      [-.245,.11,.11,cuff,ivory],[-.239,.107,.107,cuff,ivory],[-.239,.098,.094,cuff,welt],
      [-.224,.098,.095,cuff,pleat],[-.19,.098,.098,shin,ivory],
      [-.145,.104,.103,bend,ivory],[-.104,.105,.107,thigh,ivory],
      [-.078,.109,.114,thigh,ivory,hip,.37],[-.047,.111,.128,thigh,ivory,hip,.86],
      [-.023,.111,.14,hip,ivory],[.004,.11,.134,hip,ivory],[.023,.09,.12,hip,ivory]
    ];
    panel(20,pants.length-1,(u,i,n)=>{
      const [y,w,d,j,c,k,mix]=pants[i],a=u*tau;
      // Blend each round leg into half the waistband. The inner four
      // segments meet on the same centre seam, from fly to back rise.
      const t=(23+n*s)%20,theta=Math.min(16,t)*Math.PI/16;
      const spread=T.MathUtils.smoothstep(i,8.5,11.65);
      const halfWidth=i===14?.19:.223,depth=i===14?.15:.18;
      const x=T.MathUtils.lerp(.118*s+w*Math.sin(a),s*halfWidth*Math.sin(theta),spread);
      const z=T.MathUtils.lerp(d*Math.cos(a),depth*(t>16?(t-18)/2:Math.cos(theta)),spread);
      const press=i>5&&i<13&&(n===0||n===20);
      vertex(x,y,z+(press?.009:0),press?0xfff9ee:c,j,0,.9,k,mix);
    },false,(i,n)=>i>12&&(23+(n-.5)*s)%20>16);
  }
  const g=new T.BufferGeometry();
  for(const [key,data,size] of [['position',points,3],['color',colors,3],['uv',uv,2],['skinWeight',weights,4]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,size));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(skin,4));
  g.setIndex(indices);g.computeVertexNormals();
  const suit=new T.SkinnedMesh(g,material??=cotton());
  suit.name='Disco Groove';suit.boundingSphere=new T.Sphere(new T.Vector3(0,-.2,0),1.25);
  suit.bind(new T.Skeleton(joints,inverses),new T.Matrix4());
  flip.add(suit);
  const select=on=>{
    suit.visible=on;
    for(const {shell,visible} of covered)shell.visible=!on&&visible;
  };
  select.tick=()=>{
    if(!suit.visible)return;
    seat.position.copy(body.position);
    for(const {mid,knee,hem,boot} of folds){
      mid.position.copy(knee.position);
      mid.quaternion.identity().slerp(knee.quaternion,.5);
      hem.position.copy(knee.position);
      hem.quaternion.identity().slerp(boot.quaternion,.48);
    }
  };
  return select;
}
