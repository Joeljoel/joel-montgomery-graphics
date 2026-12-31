// Palm River dry return and west discharge. Static trim only.
// Colours in sRGB, then metalness and perceptual roughness for parkMR.
import * as T from './vendor/three.module.min.js';
import {finishShader} from './park-finishes.js?v=0.1616.0-dev';

const ink=[0x102639,0,.76],rubber=[0x15232a,0,.86],blue=[0x1e4056,0,.43],
  marine=[0x117576,0,.35],aqua=[0x239997,0,.36],ivory=[0xffedc4,0,.36],
  yellow=[0xffb61a,0,.39],alloy=[0xbcd0d6,.82,.30],brass=[0xe7ac58,.84,.32],
  zinc=[0x7094a0,.65,.46],wood=[[0xab5831,0,.59],[0xcf8146,0,.55],[0xc0743c,0,.55]];

// Opt only these undeformed batches into the park's rigid occlusion tests.
function caseShader(shader){finishShader(shader)}
caseShader[Symbol.for('joelbot.occlusionRigid')]=true;

// Local UV plane faces out along W. A profile travels up the outside
// wall, turns over the rolled lip, then down the inside of an open ring.
function fabrication(parent,name,finish){
  const p=[],n=[],c=[],mr=[],ix=[],color=new T.Color();
  const probe=finish?.existingProbe?.()??null;
  let top=false,X=0,Y=0,Z=0;
  function vertex(u,v,w,a,b,d,gain=1){
    if(top){p.push(X+u,Y+w,Z-v);n.push(a,d,-b)}
    else{p.push(X+w,Y+v,Z-u);n.push(d,b,-a)}
    c.push(color.r*gain,color.g*gain,color.b*gain);
    mr.push(metal,rough);
  }
  let metal,rough;
  function surface([hex,m,r]){
    color.setHex(hex);
    // Keep bare metal readable before park reflection cards are available.
    metal=Math.round(255*(probe?m:Math.min(m,.48)));rough=Math.round(255*r);
  }
  function frame(x,y,z,deck=false){X=x;Y=y;Z=z;top=deck}
  function sweep(mat,u,v,w,h,r,steps,profile,cap=true,back=false){
    surface(mat);
    const du=w*.5-r,dv=h*.5-r,round=du===0&&dv===0;
    const count=round?steps:4*(steps+1),start=p.length/3;
    for(let i=0;i<count;i++){
      const corner=Math.floor(i/(steps+1));
      const t=round?2*Math.PI*i/count:Math.PI*.5*(corner+i%(steps+1)/steps);
      const a=Math.cos(t),b=Math.sin(t);
      const x=u+(corner===0||corner===3?du:-du),y=v+(corner<2?dv:-dv);
      for(const [inset,z,side,out,gain] of profile)
        vertex(x+(r-inset)*a,y+(r-inset)*b,z,a*side,b*side,out,gain);
    }
    const k=profile.length,rear=p.length/3;
    if(back)for(let i=0;i<count;i++){
      const j=(start+i*k)*3;
      if(top)vertex(p[j]-X,Z-p[j+2],p[j+1]-Y,0,0,-1,.68);
      else vertex(Z-p[j+2],p[j+1]-Y,p[j]-X,0,0,-1,.68);
    }
    for(let i=0;i<count;i++){
      const l=start+i*k,j=start+((i+1)%count)*k;
      for(let m=l,q=j;m<l+k-1;m++,q++)ix.push(m,q,q+1,m,q+1,m+1);
      if(i>0&&i<count-1){
        if(cap)ix.push(start+k-1,l+k-1,j+k-1);
        if(back)ix.push(rear,rear+i+1,rear+i);
      }
    }
  }
  // Two tangent segments across a quarter-round. Backs bed into their
  // substrates except on the freestanding return enclosure.
  function plate(mat,u,v,w,h,r,lo,hi,b,steps=2,back=false){
    sweep(mat,u,v,w,h,r,steps,[[0,lo,1,0,.64],[0,hi-b,1,0],
      [.293*b,hi-.293*b,.7071,.7071],[b,hi,0,1]],true,back);
  }
  function rim(mat,u,v,w,h,r,lo,hi,t,steps=3){
    const b=t*.26;
    sweep(mat,u,v,w,h,r,steps,[[0,lo,1,0,.55],[0,hi-b,1,0],
      [b,hi,0,1],[t-b,hi,0,1],[t,hi-b,-1,0],[t,lo,-1,0,.53]],false);
  }
  function stud(u,v,z,r,mat=alloy){
    const profile=r<.05?[[0,z,.97,.243,.48],[.12*r,z+r*.55,0,1]]:
      [[0,z,1,0,.48],[0,z+r*.38,1,0],[.19*r,z+r*.55,0,1]];
    sweep(mat,u,v,2*r,2*r,r,6,profile);
  }
  // Sloping blades. The folded leading edge catches light even from
  // below. The end grain is recessed in the surrounding channel.
  function blade(mat,u,v,z,width,h,depth){
    surface(mat);
    const l=depth/h,ny=l/Math.hypot(l,1),nz=1/Math.hypot(l,1);
    const i=p.length/3;
    for(const s of [-1,1]){
      const x=u+s*width*.5;
      vertex(x,v-h*.57,z-depth*.4,0,-1,0,.45);
      vertex(x,v-h*.5,z,0,-.72,.694,.8);
      vertex(x,v-h*.36,z,0,ny,nz);
      vertex(x,v+h*.5,z-depth,0,ny,nz,.78);
    }
    for(let j=i;j<i+3;j++)ix.push(j,j+4,j+5,j,j+5,j+1);
  }
  function mount(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('normal',new T.Int16BufferAttribute(n.map(x=>Math.round(x*32767)),3,true));
    geo.setAttribute('color',new T.Uint16BufferAttribute(c.map(x=>Math.round(x*65535)),3,true));
    geo.setAttribute('parkMR',new T.Uint8BufferAttribute(mr,2,true));
    geo.setIndex(ix);
    const m=new T.MeshStandardMaterial({vertexColors:true,envMap:probe,envMapIntensity:.83});
    m.name=name;m.onBeforeCompile=caseShader;m.customProgramCacheKey=()=>'park-mr-1';
    const mesh=new T.Mesh(geo,m);mesh.name=name;mesh.receiveShadow=true;
    parent.add(mesh);
  }
  return {frame,plate,rim,blade,stud,mount};
}

// Three side-by-side inspection hatches. Neither the lip nor the side
// rails take a fitting. Keep the production shell and its shadow intact.
export function dischargeCases(parent,H,finish){
  const ch=H.chute,x=ch.outlet.x1,base=H.housing.h-H.housing.thickness;
  const {frame,plate,rim,blade,stud,mount}=fabrication(parent,'Palm River · discharge ventilators',finish);
  for(const lane of ch.lanes){
    // The existing yellow jambs occupy the outer .35 at each end.
    const offset=Math.sign(lane.z-(ch.z0+ch.z1)*.5)*.23;
    frame(x,base+1.73,lane.z-offset);
    plate(rubber,0,0,2.99,2.12,.37,-.024,.051,.023,4);
    plate(marine,0,0,2.92,2.055,.35,.036,.131,.066,4);
    rim(ivory,0,0,2.82,1.96,.31,.116,.159,.077);
    // Timber cheek vents at either side of the spun intake bell.
    for(const s of [-1,1]){
      const u=1.054*s;
      plate(ink,u,0,.442,1.275,.125,.121,.147,.012);
      for(let j=0;j<6;j++)
        blade(wood[(j+1)%3],u,(j-2.5)*.176,.191,.378,.144,.041);
      rim(zinc,u,0,.458,1.30,.13,.129,.199,.046,2);
      for(const t of [-1,1])stud(s*1.145,t*.776,.125,.049);
    }
    plate(ink,0,0,1.55,1.55,.775,.124,.151,.012,24);
    rim(alloy,0,0,1.63,1.63,.815,.13,.214,.14,32);
    rim(brass,0,0,1.37,1.37,.685,.15,.239,.066,32);
    for(let j=-3;j<=3;j++){
      const v=j*.165;
      blade(j<0?marine:aqua,0,v,.211,2*Math.sqrt(.645**2-v*v),.134,.053);
    }
    plate(blue,0,0,.094,1.29,.042,.206,.242,.018);
    plate(blue,0,0,.313,.313,.1565,.199,.253,.028,16);
    rim(brass,0,0,.269,.269,.1345,.248,.272,.035,16);
    stud(0,0,.251,.074,alloy);
    for(let j=0;j<10;j++){
      const a=j*Math.PI/5;
      stud(Math.cos(a)*.743,Math.sin(a)*.743,.209,.038,blue);
    }
    // Curved rain hood around the existing four-pane task lamp.
    frame(x,base+1.73,lane.z);
    plate(blue,0,2.27,1.98,.72,.31,.042,.152,.045,4);
    rim(marine,0,2.27,1.98,.72,.31,.14,.259,.095,4);
    plate(ivory,0,2.62,1.86,.085,.04,.084,.292,.021);
  }
  mount();
}

// Same floor, roller gap and shutter seat as runoutReturn. The flared
// guides stop inside the fixed returnHood footprint. The shutter, rafts
// and drum instances are separate children owned entirely by palm-feed.
export function returnCase(parent,b,finish){
  const {frame,plate,rim,blade,stud,mount}=fabrication(parent,'Palm River · apron return',finish);
  const span=b.start-b.end,depth=b.hood-b.end;
  frame((b.start+b.end)*.5,0,0,true);
  plate(ink,0,0,span,2.27,.074,-.16,-.08,.016);
  // Run the capped channels the full 13.8 m, with removable shoes
  // outboard of the drums. Keep the old five ivory witness marks.
  for(const s of [-1,1]){
    const u=s*1.085;
    plate(blue,0,u,span,.114,.05,-.13,.048,.019);
    plate(yellow,0,u,span,.116,.052,.036,.079,.014);
    for(let j=0;j<5;j++){
      const x=span*.5-.5-j*2;
      plate(ivory,x,u,.34,.126,.038,.072,.085,.008,1);
      for(const t of [-1,1])stud(x+t*.11,u,.0815,.016,zinc);
    }
    for(let j=1;j<=5;j++){
      const x=span*.5-j*2;
      plate(marine,x,u,.29,.125,.036,-.125,.085,.009,2);
      stud(x,u,.077,.024,alloy);
    }
  }
  frame(b.hood,0,0);
  plate(ink,0,.51,2.5,1.32,.085,-depth-.06,-depth+.06,.025,2,true);
  for(const s of [-1,1]){
    const u=s*1.208;
    plate(blue,u+s*.018,.55,.298,1.35,.10,-depth,.128,.064,3,true);
    plate(ivory,u,.532,.299,1.30,.124,.08,.22,.054,3);
    plate(marine,u,.524,.251,1.228,.111,.19,.29,.038,3);
    plate(rubber,u,.448,.152,.675,.075,.27,.322,.023,3);
    plate(yellow,u,.448,.106,.591,.051,.31,.338,.015);
    for(const y of [.042,.847])stud(u,y,.286,.038);
    // Paired brass bearing covers on the shutter rewind axis.
    plate(blue,u,1.105,.372,.372,.186,.21,.34,.046,20);
    rim(alloy,u,1.105,.319,.319,.1595,.332,.374,.041,20);
    plate(brass,u,1.105,.218,.218,.109,.33,.389,.026,16);
    stud(u,1.105,.386,.06,blue);
  }
  plate(blue,0,1.124,2.62,.322,.12,-depth,.193,.04,3,true);
  plate(marine,0,1.14,2.655,.36,.16,.075,.271,.067,4);
  rim(ivory,0,1.149,2.17,.327,.152,.26,.302,.053);
  plate(ink,0,1.149,2.088,.245,.118,.255,.281,.009);
  for(let j=-1;j<=1;j++)blade(wood[1-j],0,1.149+j*.066,.307,j?1.924:1.984,.061,.019);
  plate(yellow,0,.984,2.14,.052,.025,.056,.279,.012);
  mount();
}
