// Swim Supplies interior: stocked shelving, the display board beside the fitting
// mat, joinery and the two storefront roundels. View only.
//
// Everything is added as a direct child of the shop group *before* its bake, so
// the whole set joins the existing single storefront draw: no new mesh, material,
// texture, light or transparency reaches the renderer.
//
// Shop frame: +Z out of the doorway, floor y=0, side walls x=±4.5, back wall
// z=-5.8. The stock stays on the original rack footprint (|x| 3.965..4.515,
// z -5.2..-1.4). Other pieces are shallow wall finishes.
import * as T from './vendor/three.module.min.js';
import {part} from './models.js?v=0.1619.0-dev';

const NAVY=0x14314b,DEEP=0x104660,TEAL=0x1b7280,TEAL2=0x23818d,AQUA=0x0fb5b1,SEA=0x4fb0ac,
  HONEY=0xd79046,OAK=0xb8733c,CREAM=0xfff0cf,SAND=0xf2cf95,SAND2=0xe9bd7f,SUN=0xffbf32,
  CORAL=0xf46244,LENS_BLUE=0x17395a,GLINT=0x9fe2ee,GLASS=0xa9dfe6;

// The shop never sees the sun, so the blue sky fill greys every warm colour.
// Lift the vertex colours to stand in for shelf lamps. bake() copies them into
// its float colour buffer; these materials are never drawn themselves.
function lamp(r,g,b){
  const cache=new Map();
  return hex=>{
    if(!cache.has(hex)){
      const m=new T.MeshPhongMaterial({color:hex});
      m.color.r*=r;m.color.g*=g;m.color.b*=b;cache.set(hex,m);
    }
    return cache.get(hex);
  };
}
const daylight=hex=>hex;

const shape=points=>new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
const plate=(outline,depth,bevel)=>new T.ExtrudeGeometry(outline,
  {depth,curveSegments:3,bevelEnabled:bevel>0,bevelSegments:1,bevelSize:bevel,bevelThickness:bevel});

// Shared low-poly stock. Built once per shop and released after the bake.
function stock(){
  const mask=new T.Shape();
  mask.moveTo(-.04,-.06);
  mask.quadraticCurveTo(-.07,-.13,-.13,-.125);
  mask.quadraticCurveTo(-.22,-.12,-.22,0);
  mask.quadraticCurveTo(-.22,.125,-.11,.125);
  mask.lineTo(.11,.125);
  mask.quadraticCurveTo(.22,.125,.22,0);
  mask.quadraticCurveTo(.22,-.12,.13,-.125);
  mask.quadraticCurveTo(.07,-.13,.04,-.06);
  mask.quadraticCurveTo(0,-.02,-.04,-.06);

  const tee=new T.Shape();
  tee.moveTo(-.25,-.43);
  for(const [x,y] of [[.25,-.43],[.25,.13],[.35,.05],[.46,.21],[.27,.39],[.13,.43]])tee.lineTo(x,y);
  tee.quadraticCurveTo(0,.29,-.13,.43);
  for(const [x,y] of [[-.27,.39],[-.46,.21],[-.35,.05],[-.25,.13]])tee.lineTo(x,y);

  // One folded towel: square at the back, a soft rolled fold to the front (+Z).
  const fold=[[-.5,0]];
  for(let j=0;j<=4;j++){
    const a=(j/4-.5)*Math.PI;
    fold.push([.36+.14*Math.cos(a),.5+.5*Math.sin(a)]);
  }
  fold.push([-.5,1]);

  const arch=[[-.5,0],[.5,0]];
  for(let j=0;j<=10;j++)arch.push([.5*Math.cos(j*Math.PI/10),1.5+.5*Math.sin(j*Math.PI/10)]);

  function wave(phase){
    const line=[[-.5,0],[.5,0]];
    for(let j=0;j<=18;j++)line.push([.5-j/18,.8+.2*Math.sin(j/18*6*Math.PI+phase)]);
    return new T.ShapeGeometry(shape(line));
  }
  const board=[[-.13,-.85],[.13,-.85],[.2,-.72],[.23,-.35],[.23,.2],[.19,.55],[.11,.77],
    [.04,.85],[-.04,.85],[-.11,.77],[-.19,.55],[-.23,.2],[-.23,-.35],[-.2,-.72]];
  const pipe=[[-.06,-.1],[0,-.125],[.045,-.08],[.05,.05],[.05,.24]].map(([x,y])=>new T.Vector3(x,y,.03));

  return {
    cube:new T.BoxGeometry(),
    can:new T.CylinderGeometry(1,1,1,10),
    pail:new T.CylinderGeometry(1,.74,1,10),
    shade:new T.CylinderGeometry(.5,1,1,10),
    ball:new T.SphereGeometry(1,8,5),
    disc:new T.CircleGeometry(1,20),
    scallop:new T.CircleGeometry(1,8,Math.PI,Math.PI),
    sunrise:new T.CircleGeometry(1,10,0,Math.PI),
    hoop:new T.TorusGeometry(1,.09,4,8,Math.PI),
    rim:new T.TorusGeometry(1,.085,6,20),
    band:new T.RingGeometry(1,1.08,32).rotateX(-Math.PI/2),
    fold:new T.ExtrudeGeometry(shape(fold),{depth:1,bevelEnabled:false}).translate(0,0,-.5).rotateY(-Math.PI/2),
    fin:plate(shape([[-.075,0],[.075,0],[.095,.2],[.15,.58],[.125,.655],[.04,.63],[0,.655],
      [-.04,.63],[-.125,.655],[-.15,.58],[-.095,.2]]),.02,.006),
    mask:plate(mask,.045,.01),lens:plate(mask,.008,0),
    pipe:new T.TubeGeometry(new T.CatmullRomCurve3(pipe),12,.022,6,false),
    tee:plate(tee,.03,.008),
    board:plate(shape(board),.03,.01),
    arch:plate(shape(arch),.03,.01),pane:new T.ShapeGeometry(shape(arch)),
    wave:wave(0),swell:wave(Math.PI*.8)
  };
}

export function dressSwimShop(g){
  const S=stock(),finish=lamp(1.6,1.4,1.1),goods=lamp(1.9,1.6,1.2),glow=lamp(7,4.4,1.9);

  // A rigid local frame: +X right, +Y up, +Z towards the shopper. Parts go in
  // with a composed transform, because bake() only merges direct children of g.
  function frame(tone,x,y,z,yaw=0,tilt=0,k=1){
    const origin=new T.Vector3(x,y,z),
      turn=new T.Quaternion().setFromEuler(new T.Euler(0,yaw,tilt,'YXZ'));
    const put=(geometry,color,u,v,w,sx=1,sy=sx,sz=1,spin=0)=>{
      const m=part(g,geometry,tone(color),u*k,v*k,w*k);
      m.scale.set(sx*k,sy*k,sz*k);m.rotation.z=spin;
      m.position.applyQuaternion(turn).add(origin);
      m.quaternion.premultiply(turn);
      return m;
    };
    put.box=(color,u,v,w,sx,sy,sz,spin)=>put(S.cube,color,u,v,w,sx,sy,sz,spin);
    put.sub=(u,v,w,lean=0,size=1)=>{
      const p=new T.Vector3(u*k,v*k,w*k).applyQuaternion(turn).add(origin);
      return frame(tone,p.x,p.y,p.z,yaw,tilt+lean,k*size);
    };
    return put;
  }

  // --- Merchandise ---------------------------------------------------------
  // Swim fin standing on its heel, blade up.
  function fin(at,x,y,z,lean,size,blade,shoe=NAVY){
    const f=at.sub(x,y,z,lean,size);
    f(S.fin,blade,0,0,0);
    for(const s of [-1,1])f.box(shoe,s*.105,.39,.03,.02,.38,.022,-s*.144);
    f.box(shoe,0,.41,.028,.016,.3,.016);
    f(S.ball,shoe,0,.1,.035,.088,.125,.05);
    f(S.disc,DEEP,0,.055,.0865,.045,.035);
  }
  // Same family as Joelbot's own head item: moulded rim, dark pane, one glint.
  function diveMask(at,x,y,z,size,rim){
    const m=at.sub(x,y,z,0,size);
    m.box(NAVY,0,0,0,.5,.07,.02);
    m(S.mask,rim,0,0,0);
    m(S.lens,LENS_BLUE,0,.002,.058,.82,.8,1);
    m.box(GLINT,-.08,.035,.069,.022,.1,.004,-.5);
    m(S.ball,rim,0,-.075,.045,.04,.055,.04);
    return m;
  }
  function snorkelSet(at,x,y,z,size,rim,pipe){
    const m=diveMask(at,x,y,z,size,rim);
    m(S.pipe,pipe,.26,0,0);
    m.box(NAVY,.19,-.095,.03,.05,.045,.05);
    m.box(NAVY,.31,.19,.03,.054,.03,.054);
    m(S.can,SUN,.31,.25,.03,.032,.07,.032);
    m(S.can,CORAL,.31,.3,.03,.034,.035,.034);
  }
  const cloth=[SUN,CREAM,CORAL,AQUA];
  function towels(at,x,y,count,width,shift){
    for(let i=0;i<count;i++){
      const color=cloth[(i+shift)%4],u=x+((i*5)%3-1)*.012,h=y+i*.095;
      at(S.fold,color,u,h,.19,width,.09,.33);
      at(S.fold,color===CREAM?AQUA:CREAM,u+width*.27,h-.001,.192,.05,.093,.332);
    }
  }
  function pail(at,x,y,color,spade){
    at(S.pail,color,x,y+.13,.19,.13,.26,.13);
    at(S.can,CREAM,x,y+.265,.19,.14,.03,.14);
    at(S.hoop,CREAM,x,y+.27,.19,.125,.15,.125);
    at.box(spade,x+.05,y+.36,.21,.025,.24,.02,-.25);
    at.box(spade,x+.085,y+.48,.21,.09,.03,.025,-.25);
  }
  function sunscreen(at,x,y,color){
    at(S.can,color,x,y+.11,.2,.055,.22,.04);
    at(S.can,CREAM,x,y+.25,.2,.03,.06,.03);
    at.box(CREAM,x,y+.11,.238,.07,.09,.01);
  }
  function shirt(at,x,y,z,size,body,sun,sea){
    const t=at.sub(x,y,z,0,size);
    t(S.tee,body,0,0,0);
    t(S.sunrise,sun,0,.02,.042,.13,.13,1);
    t(S.wave,sea,0,-.12,.045,.34,.13,1);
    t.box(sea,0,-.36,.04,.5,.045,.008);
    t.box(HONEY,0,.43,.02,.2,.03,.03);
    t.box(NAVY,0,.49,.02,.02,.1,.02);
  }

  // --- Shelving: teal beadboard, oak boards, cream nosing, scalloped valance --
  for(const side of [-1,1]){
    const yaw=-side*Math.PI/2,F=frame(finish,side*4.38,0,-3.65,yaw),G=frame(goods,side*4.38,0,-3.65,yaw);
    const along=z=>side*(z+3.65);
    // Also closes the patches of hillside showing through the side wall.
    F.box(SAND,along(-3.95),2.49,-.075,3.7,4.98,.09);
    for(let i=0;i<8;i++)F.box(i%2?TEAL:TEAL2,(i-3.5)*.3875,1.55,-.015,.3875,3.1,.03);
    F.box(DEEP,0,.23,.18,3.1,.46,.36);
    F.box(CREAM,0,.06,.365,3.1,.12,.03);
    for(let i=0;i<4;i++)F.box(TEAL2,(i-1.5)*.77,.28,.363,.66,.26,.02);
    const levels=[.5,1.36,2.22];
    for(const y of levels){
      F.box(OAK,0,y-.04,.19,3.1,.08,.38);
      F.box(CREAM,0,y-.045,.375,3.1,.1,.03);
    }
    F.box(OAK,0,3.06,.19,3.1,.08,.38);
    for(const z of [-5.165,-3.65,-2.13])F.box(HONEY,along(z),1.54,.19,.07,3.08,.39);
    for(let i=0;i<9;i++){
      const u=(i-4)*.3444,c=i%2?CREAM:CORAL;
      F.box(c,u,3.2,.37,.3444,.2,.03);
      F(S.scallop,c,u,3.1,.387,.172,.15,1);
    }
    F.box(HONEY,0,3.33,.19,3.1,.07,.4);

    // b: bay beside the fitting mat. f: bay nearer the door. The top half of b
    // is what shows over the wardrobe panel, so the clearest silhouettes go there.
    const b=along(-4.41),f=along(-2.89),[low,mid,high]=levels;
    const [one,two,three]=side>0?[CORAL,SUN,AQUA]:[AQUA,CORAL,SUN];
    for(const [u,rim,pipe] of [[b-.35,two,three===AQUA?AQUA:CREAM],[b+.35,one,CREAM]]){
      F.box(CREAM,u,high+.05,.17,.3,.1,.16);
      snorkelSet(G,u,high+.235,.17,1,rim,pipe);
    }
    towels(G,b-.46,mid,7,.46,side>0?0:2);
    fin(G,b+.02,mid,.16,.04,1.05,three);fin(G,b+.4,mid,.16,-.04,1.05,three);
    towels(G,b-.4,low,5,.54,1);towels(G,b+.27,low,4,.54,3);

    fin(G,f-.48,high,.16,.04,1,one);fin(G,f-.12,high,.16,-.04,1,one);
    for(const [i,c] of [SUN,CORAL,AQUA].entries())sunscreen(G,f+.27+i*.16,high,c);
    towels(G,f-.42,mid,6,.5,side>0?1:3);
    pail(G,f+.12,mid,two,three);pail(G,f+.5,mid,three,two);
    towels(G,f-.4,low,4,.54,2);towels(G,f+.27,low,3,.54,0);
  }

  // Door end of the right wall. A full-depth feature panel boxes in the rock
  // shoulder that used to break through the shop beside the shelves.
  {
    // The baked shoulder reaches x=3.959 at z=-1.28. Keep the deep
    // boards close to that tip and step back towards the doorway.
    const F=frame(finish,3.94,0,-1.3,-Math.PI/2),G=frame(goods,3.94,0,-1.3,-Math.PI/2);
    for(const [i,depth] of [.56,.56,.56,.56,.35].entries())
      F.box(i%2?SAND2:SAND,(i-2)*.32,2.49,depth/2-.56,.32,4.98,depth);
    // Shallow relief above head height, with a narrow wave motif on the pier.
    for(const s of [-1,1])F.box(HONEY,s*.45,2.49,.012,.06,4.98,.03);
    F(S.swell,AQUA,0,0,.007,.9,1.22,1);F(S.wave,TEAL,0,0,.013,.9,.98,1);
    shirt(G,0,2.56,.012,.85,CORAL,SUN,CREAM);
  }
  // Left door end: a bodyboard on the shorter pier.
  {
    const F=frame(finish,-3.985,0,-1.75,Math.PI/2),G=frame(goods,-3.985,0,-1.75,Math.PI/2);
    for(const s of [-1,1])F.box(s<0?SAND:SAND2,s*.175,2.49,-.25,.35,4.98,.5);
    F.box(SAND,-.8,2.49,-.485,.9,4.98,.06);
    F(S.swell,AQUA,0,0,.007,.7,.8,1);F(S.wave,TEAL,0,0,.013,.7,.62,1);
    G(S.board,SUN,0,1.8,.02);
    G.box(CREAM,0,1.95,.062,.45,.1,.008,.3);G.box(CORAL,0,1.8,.062,.45,.1,.008,.3);
  }

  // --- Back wall either side of the booth ------------------------------------
  for(const side of [-1,1]){
    const F=frame(finish,side*3.22,0,-5.8),G=frame(goods,side*3.22,0,-5.8);
    for(let i=0;i<7;i++)F.box(i%2?HONEY:OAK,(i-3)*.33,.43,.03,.328,.86,.06);
    F.box(DEEP,0,.07,.04,2.31,.14,.08);
    F.box(CREAM,0,.89,.045,2.31,.07,.09);
    F.box(HONEY,0,3.3,.04,2.31,.1,.08);
    if(side>0){
      // Sits between Joelbot and the wardrobe panel for the whole preview.
      // Keep the complete top rail and snorkel inside the landscape fitting shot.
      F.box(SEA,0,1.84,.025,2,1.6,.05);
      for(const s of [-1,1]){
        F.box(HONEY,0,1.84+s*.81,.05,2.1,.08,.1);
        F.box(HONEY,s*1.01,1.84,.05,.08,1.54,.1);
      }
      F(S.swell,AQUA,0,1.07,.054,1.94,.55,1);F(S.wave,TEAL,0,1.07,.06,1.94,.42,1);
      fin(G,-.61,1.18,.075,.13,1.25,CORAL);fin(G,-.33,1.18,.075,-.13,1.25,CORAL);
      snorkelSet(G,-.55,2.26,.07,1.08,SUN,AQUA);
      shirt(G,.47,1.94,.068,1,CREAM,SUN,AQUA);
    }else{
      // A stylised standing mirror: opaque pane and two painted glints.
      F(S.arch,HONEY,0,.22,.02,1.06,1.12,2.2);
      F(S.pane,GLASS,0,.3,.122,.9,1,1);
      F.box(CREAM,-.12,1.4,.128,.07,.9,.006,-.5);F.box(CREAM,.04,1.36,.128,.025,.9,.006,-.5);
      fin(G,-.85,1.3,.03,0,.95,SUN);fin(G,.85,1.3,.03,0,.95,CORAL);
    }
  }

  // --- Fitting booth. Leave the plain blue backdrop behind Joelbot alone ------
  {
    const F=frame(finish,0,0,-5.8);
    F.box(CREAM,0,.08,.165,2.7,.16,.05);
    for(const s of [-1,1])F.box(SUN,s*1.612,1.5,.225,.62,.1,.24);
    for(let i=0;i<9;i++)F(S.scallop,i%2?CREAM:CORAL,(i-4)*.456,3.79,.346,.228,.22,1);
    const mat=frame(finish,0,0,-4);
    mat(S.band,AQUA,0,.021,0,1.4,1,1.4);mat(S.band,CREAM,0,.021,0,1.53,1,1.53);
  }

  // --- Front wall lining, beams and lamps -------------------------------------
  for(const side of [-1,1]){
    const F=frame(finish,side*3.26,0,-.5,Math.PI);
    for(let i=0;i<6;i++)F.box(i%2?SAND2:SAND,(i-2.5)*.38,2.49,.015,.38,4.98,.03);
    F.box(TEAL,0,.42,.035,2.28,.84,.05);F.box(CREAM,0,.88,.04,2.28,.07,.07);
  }
  const roof=frame(finish,0,0,0),bulbs=frame(glow,0,0,0);
  for(const z of [-1.7,-3.3,-4.9])roof.box(HONEY,0,4.9,z,9,.14,.2);
  for(const z of [-1.7,-3.3])for(const x of [-2.7,2.7]){
    roof.box(NAVY,x,4.81,z,.05,.08,.05);
    roof(S.shade,CORAL,x,4.68,z,.26,.2,.26);
    bulbs(S.can,CREAM,x,4.57,z,.2,.03,.2);
  }

  // --- Storefront: crossed fins and a mask in place of the two upper rings -----
  for(const side of [-1,1]){
    const D=frame(daylight,side*3.52,3.13,.07);
    D(S.disc,DEEP,0,0,.008,.74);
    D(S.rim,SUN,0,0,.02,.74,.74,.74);
    fin(D,-.3,-.5,.03,-.5,1.45,CORAL,CREAM);fin(D,.3,-.5,.08,.5,1.45,AQUA,CREAM);
    diveMask(D,0,.06,.16,1.35,SUN);
  }
}
