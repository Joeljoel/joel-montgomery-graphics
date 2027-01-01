// Canyon Passage | souvenir counter. Y up, faces +Z. One library per sequence.
// Instances own transforms only. Remove them before calling library.dispose().
import {dressStock,surfaceID} from './canyon-finishes.js';
export function createCanyonCowboyProps(THREE,shop=false) {
  const T=THREE, cache=new Map(), materials=new Map(), pi=Math.PI;
  const gold=0xffb321, cream=0xffedbc, tan=0xe9a65a, leather=0x793723;
  const cyan=0x00cde6, navy=0x123765, orange=0xff6412, cherry=0xf52649;
  const colors={sunset:0xd92336,lagoon:0x009e99,berry:0x9148d5};
  let disposed=false;

  // Indexed surfaces. Rows run from the underside around the lip to the top.
  function surface(cols,rows,point,wrap=true){
    const p=[],idx=[];
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      p.push(...point(i/(wrap?cols:cols-1),j));
      if(j && (wrap||i<cols-1)){
        const a=(j-1)*cols+i,b=(j-1)*cols+(i+1)%cols;
        idx.push(a,b,a+cols,b,b+cols,a+cols);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setIndex(idx);g.computeVertexNormals();
    return g;
  }
  function turned(profile,warp,n=40){
    const g=surface(n,profile.length,(u,i)=>{
      const [r,y]=profile[i],s=Math.sin(2*pi*u),c=Math.cos(2*pi*u);
      return warp?warp(r,y,s,c,i):[r*s,y,r*c];
    });
    // All vertices at a pole share one normal, including the seam.
    for(const row of [0,profile.length-1]){
      if(profile[row][0]!==0)continue;
      for(let i=0;i<n;i++)g.attributes.normal.setXYZ(row*n+i,0,row?1:-1,0);
    }
    return g;
  }
  // Batch by finish, keeping the palette in linear vertex colours.
  function make(name,style,build){
    if(disposed)throw Error('Cowboy props already disposed');
    if(!Object.hasOwn(colors,style))throw RangeError('Unknown souvenir colour '+style);
    const key=name+' / '+style;
    if(!cache.has(key)){
      const root=new T.Group(),batches=new Map();
      root.name=key;
      function add(g,color,x=0,y=0,z=0,rx=0,ry=0,rz=0,finish='vinyl',surface=finish){
        if(!batches.has(finish))batches.set(finish,{p:[],n:[],c:[],idx:[],ids:[]});
        const {p,n,c,idx,ids}=batches.get(finish),offset=p.length/3;
        g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
        const col=new T.Color(color);
        if(shop){
          const id=surfaceID(surface);
          for(let i=0;i<g.attributes.position.count;i++)ids.push(id);
        }
        p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);
        for(let i=0;i<g.attributes.position.count;i++)c.push(col.r,col.g,col.b);
        for(let i=0;i<(g.index?.count??g.attributes.position.count);i++)idx.push(offset+(g.index?g.index.getX(i):i));
        g.dispose();
      }
      function bead(color,x,y,z,w,h=w,d=w,rz=0){
        add(new T.SphereGeometry(1,12,8).scale(w,h,d),color,x,y,z,0,0,rz,'vinyl',
          name==='Trail scarf'?'cloth':name==='Mesa hat'?(color===gold?'brass':color===leather?'leather':'enamel'):'vinyl');
      }
      function star(x,y,z,r,ry=0){
        const path=new T.Shape();
        for(let i=0;i<10;i++){
          const a=i*pi/5,l=r*(i%2?.51:1);
          path[i?'lineTo':'moveTo'](l*Math.sin(a),l*Math.cos(a));
        }
        path.closePath();
        add(new T.ExtrudeGeometry(path,{depth:r*.08,bevelThickness:r*.06,bevelSize:r*.065,bevelSegments:3}),gold,x,y,z,0,ry,0,'brass');
      }
      build(add,bead,star,colors[style]);
      for(const [finish,{p,n,c,idx,ids}] of batches){
        const g=new T.BufferGeometry();
        for(const [k,a] of [['position',p],['normal',n],['color',c]])g.setAttribute(k,new T.Float32BufferAttribute(a,3));
        g.setIndex(idx);
        if(!materials.has(finish))materials.set(finish,new T.MeshStandardMaterial({
          vertexColors:true,roughness:({vinyl:.32,brass:.28,felt:.73,cloth:.84,rubber:.58,enamel:.25})[finish],
          metalness:finish==='brass'?.52:0,side:finish==='cloth'?T.DoubleSide:T.FrontSide
        }));
        const m=new T.Mesh(g,materials.get(finish));
        if(shop){
          // Cache per finish, so all styles share one shader hook.
          if(!m.material.userData.stock){
            dressStock(T,g,m.material,ids);m.material.userData.stock=true;
          }else g.setAttribute('canyonID',new T.BufferAttribute(new Uint8Array(ids),1));
        }
        m.name=name+' '+finish;m.castShadow=m.receiveShadow=true;root.add(m);
      }
      cache.set(key,root);
    }
    return cache.get(key).clone();
  }

  function hat(style='sunset'){
    return make('Mesa hat',style,(add,bead,star,accent)=>{
      // Curled wings and a dipped front, with a rolled contrasting welt.
      function brim(r,y,s,c){
        const t=Math.max(0,(r-.36)/.39);
        return [r*s,y+t*t*(.196*s**6-.046*c**4),r*c*.807];
      }
      const shell=(profile,col,warp)=>add(turned(profile,warp,64),col,0,0,0,0,0,0,'felt',col===accent?'cloth':col===tan?'felt':'leather');
      shell([[0,0],[.37,0],[.48,0],[.58,0],[.67,0],[.73,0],[.75,.012],[.75,.032],[.73,.046],[.67,.046],[.58,.046],[.48,.046],[0,.046]],tan,brim);
      shell([[.741,.002],[.754,.008],[.758,.021],[.754,.035],[.741,.044]],0xb46332,brim);
      // Twin ridges pinch toward the nose of the crown.
      const crown=(r,y,s,c)=>{
        const k=Math.max(0,(y-.15)/.27)*Math.min(1,r/.28);
        return [r*s*(1-.32*k*Math.max(c,0)**2),y+k*(.066*s*s-.018*c-.065*Math.exp(-10*s*s)),r*c*.9];
      };
      shell([[.483,.026],[.482,.088],[.46,.195],[.416,.337],[.394,.389],[.369,.413],[.325,.419],[.28,.412],[.237,.383],[.19,.368],[.1,.351],[0,.343]],tan,crown);
      shell([[.477,.057],[.49,.063],[.49,.08],[.474,.157],[.464,.164],[.452,.16]],leather,crown);
      shell([[.49,.084],[.491,.09],[.482,.133],[.477,.138]],accent,crown);
      for(const side of [-1,1])for(const angle of [.36,.64,.92,1.2,1.48,1.76,2.04,2.32,2.60,2.88]){
        bead(gold,side*.484*Math.sin(angle),.11,.437*Math.cos(angle),.014);
      }
      bead(leather,0,.124,.436,.112,.11,.024);
      bead(cream,0,.124,.451,.097,.096,.019);
      bead(0x134152,0,.124,.46,.085,.084,.017);
      star(0,.125,.477,.075);
    });
  }

  function bandana(style='sunset'){
    return make('Trail scarf',style,(add,bead,star,accent)=>{
      // Bias-cut bib, gathered near the knot. Trim follows the same folds.
      function cloth(u,v,d=0){
        const a=2*u-1,t=Math.abs(a),x=.426*a;
        const low=.197+.255*t**1.13,high=.473+.024*t*t;
        return [x,low+(high-low)*v+.012*a,
          .468-.171*t**5+.018*Math.sin(v*11+2*a)*v+.012*Math.cos(10*a+v*3)*(1-v)+d];
      }
      const strip=(a,b,d,col,n)=>add(surface(49,n,(u,j)=>cloth(u,a+(b-a)*j/(n-1),d),false),col,0,0,0,0,0,0,'cloth');
      strip(0,1,0,accent,26);
      for(const v of [0,1]){
        const edge=new T.CatmullRomCurve3(Array.from({length:33},(_,i)=>new T.Vector3(...cloth(i/32,v))));
        add(new T.TubeGeometry(edge,48,v?.012:.006,8),accent,0,0,0,0,0,0,'cloth');
      }
      strip(.115,.16,.005,cream,6);strip(.21,.228,.005,cream,4);
      for(let i=-4;i<=4;i++){
        const [x,y,z]=cloth(.5+i*.085,.385,.005);
        const r=.021-.003*Math.abs(i);
        bead(cream,x,y,z,r,r,.006,pi/4);
      }
      for(const side of [-1,1]){
        bead(accent,.50,.47+side*.044,.284,.114,.039,.039,side*.49);
      }
      bead(accent,.419,.475,.307,.076,.064,.055,-.34);
      bead(cream,.42,.475,.352,.016);
    });
  }

  function toy(style='sunset',small=false){
    return make(small?'Pocket Pop star':'Pop star',style,(add,bead,star,accent)=>{
      const body=style==='berry'?0xad76fa:cyan,blue=style==='lagoon'?0x075791:navy;
      // Sweep a profile around local +Z. The pocket version skips fillet
      // samples but keeps the same landmarks. Weld each pole to one vertex.
      function skin(rows,n,point){
        const p=[],ix=[];
        let prev;
        for(const row of rows){
          if(!row)continue;
          const ring=[],count=row[0]?n:1;
          for(let i=0;i<count;i++){
            const a=2*pi*i/n;
            ring.push(p.length/3);
            p.push(...point(row,Math.sin(a),-Math.cos(a),i));
          }
          if(prev)for(let i=0;i<n;i++){
            const a=prev[i%prev.length],b=prev[(i+1)%prev.length];
            const c=ring[i%count],d=ring[(i+1)%count];
            if(a!==b)ix.push(a,b,c);
            if(c!==d)ix.push(b,d,c);
          }
          prev=ring;
        }
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(p,3));
        g.setIndex(ix);g.computeVertexNormals();return g;
      }
      const round=([r,z],s,c)=>[r*s,r*c,z];
      const shell=(rows,col,finish='vinyl')=>add(skin(rows,small?12:32,
        ([w,z,h=w,y=.151,rake=0],s,c)=>[w*s,y+h*c,z+rake*c]),col,0,0,0,0,0,0,finish);

      // Raised back, full cheeks, tucked chin. The diagonal break carries
      // through to the orange lip, with a narrow gold return at the waist.
      shell([[.056,-.131,.052,.17],!small&&[.069,-.127,.065,.168],[.085,-.116,.083,.164],
        [.104,-.083,.106,.156,-.006],[.111,-.044,.118,.15,-.009],
        [.11,.005,.118,.147,-.009],[.102,.061,.105,.15,-.012],
        [.091,.114,.087,.154,-.019],[.087,.138,.081,.155,-.02]],body);
      // Let the star read over the shoulder as well as in profile.
      shell([[0,-.136,0,.17],!small&&[.046,-.134,.043,.17],[.056,-.131,.052,.17]],blue);
      if(!small)shell([[.054,-.131,.05,.17],[.057,-.132,.053,.17],
        [.062,-.131,.058,.169],[.065,-.127,.061,.169]],gold,'enamel');
      shell([[.087,.138,.081,.155,-.02],!small&&[.089,.142,.083,.155,-.02],
        [.09,.155,.084,.154,-.018],[.085,.178,.08,.152,-.011],
        [.075,.191,.073,.151,-.006],[.06,.195]],blue);
      shell([[.088,.14,.082,.155,-.02],[.091,.144,.085,.155,-.02],
        [.091,.153,.085,.154,-.018],[.089,.156,.083,.154,-.017]],gold,'enamel');
      shell([[.059,.184],[.071,.195],[.072,.207],!small&&[.065,.222],
        [.049,.231],[.033,.232],[.031,.228]],orange);
      shell([[.032,.224],[.031,.29]],cream);

      // The soft grip flares into the shell. Keep the sand contact at the heel.
      function upright(rows,col,y,z,finish,stretch=1){
        add(skin(rows,small?8:24,([r,h],s,c)=>[r*s,r*c*stretch,h]),col,0,y,z,-pi/2,0,0,finish);
      }
      upright([[0,-.136],[.052,-.136],!small&&[.062,-.132],[.067,-.125],[.066,-.114],
        [.061,-.107],[.052,-.105]],orange,0,0,'vinyl');
      upright([[.058,-.11],!small&&[.049,-.088],[.045,-.052],[.045,-.009],
        [.052,.014],[.071,.037],[.077,.078]],navy,0,0,'rubber',1.07);
      upright([[.04,-.008],[.043,.012],!small&&[.038,.023],[.025,.03],[0,.032]],
        style==='lagoon'?gold:accent,.255,-.041,'enamel',1.34);

      // A single rolled cherry lip with an open, dished face.
      const bell=[[.028,.279],[.044,.282],[.049,.291],[.05,.308],[.056,.32],
        [.081,.338],[.122,.352],[.143,.354],[.153,.361],[.156,.372],
        [.151,.384],[.14,.389],[.128,.383],[.12,.374],[.089,.366],
        [.053,.35],[.036,.342],[.021,.339],[0,.339]];
      add(skin(small?bell.filter((_,i)=>![2,5,7,10,13,16,17].includes(i)):bell,
        small?16:40,round),cherry,0,.151,0,0,0,0,'rubber');

      // Softened five-point enamel, crowned across the face.
      function badge(x,z,ry,r,y=.151){
        const outline=[];
        function point(j){
          const r=j%2?.56:1;return [r*Math.sin(j*pi/5),r*Math.cos(j*pi/5)];
        }
        for(let i=0;i<10;i++){
          const v=point(i);
          for(const d of small?[0]:[-1,0,1]){
            const k=d?.16:.045,next=point(i+d);
            outline.push(v.map((a,j)=>a*(1-k)+next[j]*k));
          }
        }
        const rows=[[1,-.065],!small&&[1,.108],[.94,.195],[0,.238]];
        add(skin(rows,outline.length,([w,h],s,c,i)=>{
          const [a,b]=outline[i];return [-r*w*a,r*w*b,r*h];
        }),gold,x,y,z,0,ry,0,'enamel');
      }
      badge(0,-.135004,pi,.042,.17);
      badge(0,small?.34:.337,0,.029);
      for(const side of [-1,1]){
        // Sweep the cream bezel forward into one rising comet tail.
        const wing=skin([[.078,.055,1],[.085,.083,1],!small&&[.081,.103,.88],
          [.073,.116,.42],[.065,.12,0],[.06,.115,0]],small?12:40,([r,x,k],s,c)=>{
          const sweep=k*Math.max(0,-side*s)**6;
          return [r*s-side*.063*sweep,r*c+.024*sweep,x-.024*sweep];
        });
        add(wing,cream,0,.151,-.014,0,side*pi/2,0,'enamel');
        add(skin([[.067,.113],[.065,.12],!small&&[.057,.125],[0,.126]],small?12:32,round),
          navy,0,.151,-.014,0,side*pi/2,0,'enamel');
        badge(side*.1238,-.014,side*pi/2,.058);
      }
    });
  }

  function grip(){
    return make('Clip-on claw','sunset',(add,bead)=>{
      bead(0x493550,.092,0,-.081,.10,.068,.09);
      bead(0x967199,.058,0,-.043,.076,.083,.079);
      for(const side of [-1,1]){
        bead(0x473452,side*.058,0,0,.039,.067,.062);
        for(const y of [-.031,.031])bead(0xb898bf,side*.043,y,.038,.041,.03,.044);
      }
    });
  }
  function attachEnemy(root,style='sunset'){
    const torso=root.children[0];
    if(root.name!=='Patrol'||!torso)throw Error('Expected Basic Patrol root');
    const h=hat(style),b=bandana(style),t=toy(style);
    h.position.set(0,.823,0);
    t.position.set(-.579,.406,.316);t.rotation.y=-.21;t.scale.setScalar(1.21);
    t.add(grip());torso.add(h,b,t);
    return {hat:h,bandana:b,toy:t};
  }
  function attachJoelbot(asset,style='lagoon'){
    const wrist=asset.getObjectByName('RightWrist');
    if(!wrist)throw Error('Expected authored Joelbot asset');
    const t=toy(style);
    t.position.set(0,-.119,0);t.rotation.x=pi/2;
    wrist.add(t);return t;
  }
  function display(style='lagoon'){
    const g=new T.Group(),t=toy(style);
    const stand=make('Counter plinth','sunset',add=>{
      const oval=(rows,col)=>add(turned(rows).scale(.62,1,1),col,0,0,.095,0,0,0,'vinyl',col===gold?'brass':'enamel');
      oval([[0,0],[.234,0],[.245,.008],[.245,.023],[.23,.033],[0,.033]],navy);
      oval([[.245,.011],[.247,.013],[.247,.019],[.245,.021]],gold);
      add(turned([[.045,.032],[.045,.043],[.031,.055],[.027,.183],[.044,.194],[.044,.21],[0,.21]],null,24),gold,0,0,.15,0,0,0,'vinyl','brass');
    });
    g.name='Counter sample';t.position.y=.169;g.add(t,stand);return g;
  }
  function dispose(){
    for(const root of cache.values())for(const m of root.children)m.geometry.dispose();
    for(const m of materials.values())m.dispose();
    cache.clear();materials.clear();disposed=true;
  }
  return {hat,bandana,toy,attachEnemy,attachJoelbot,display,dispose};
}
