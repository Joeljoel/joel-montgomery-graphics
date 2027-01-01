import {stoneSkin,ROCK} from './splash-sandstone.js?v=0.1513.0-dev';
import {staticSpatialBatchSliced} from './spatial-batch.js?v=0.1731.0-dev';
import {parkAsset} from './park-assets.js?v=0.1731.0-dev';
import * as T from './vendor/three.module.min.js';
import {part} from './models.js?v=0.1731.0-dev';
import {rockShadows} from './terrain-shadow-art.js?v=0.1731.0-dev';

const stone=new T.MeshStandardMaterial({vertexColors:true,flatShading:false,roughness:.94,metalness:0});
const mix=(a,b,t)=>a+(b-a)*t;
const {sin,cos,min,max}=Math;
// Cut the colour pass before partitioning so both whole meshes and
// settled cells use the same aperture. The Palm bed is baked into the
// plaza shell. Its edge enters the socket at local x=-103.53, z=47.7
// and stays north of z=52. The bed top is y=7.93 under the y=8 cap.
export function socket(mesh,mine,meadow){
  const bed=meadow===undefined?'':`
         drift.x < -11.9 && drift.z < 0.0 && drift.y < -1.569 &&
         distance(vColor.rgb,vec3(${new T.Color(meadow).toArray().join(',')}))<.0003 &&`;
  const source=mesh.material,mat=mesh.material=source.clone();
  const key=source.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'|west-socket'+(bed?'|meadow-'+meadow:'');
  mat.onBeforeCompile=(shader,renderer)=>{
    source.onBeforeCompile.call(mat,shader,renderer);
    shader.uniforms.westSocket=mine.socket;
    shader.vertexShader='varying vec3 westWorld;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',`#include <project_vertex>
      westWorld=(modelMatrix*vec4(transformed,1.)).xyz;`);
    shader.fragmentShader='varying vec3 westWorld; uniform vec4 westSocket;\n'+shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      vec3 drift=westWorld-westSocket.xyz;
      if(drift.x < -4.0 && drift.x > -20.0 && abs(drift.z)<4.3 &&${bed}
         drift.y > -2.8 && drift.y < 6.5){
        // Only excavate rays through the timber opening. From the side
        // and rear, the existing slope and dirt remain completely solid.
        vec3 eye=cameraPosition-westSocket.xyz;
        if(eye.x > -4.){
          vec3 p=mix(eye,drift,(eye.x+4.)/(eye.x-drift.x));
          if(abs(p.z)<=2.22 && p.y>=-.02 && p.y<=4.58) discard;
        }else if(westSocket.w>.5) discard;
      }`);
  };
}
function quarry(){
  const P=[],K=[],I=[],color=new T.Color();
  const byte=v=>Math.round(255*max(0,min(1,v)));
  function put(p,c,light=1){
    const i=P.length/3;
    P.push(...p);
    // Profiles and spurs already carry linear colours. Only numeric
    // palette entries need the sRGB conversion performed by setHex.
    (c.isColor ? color.copy(c) : color.setHex(c)).multiplyScalar(light);
    K.push(byte(color.r),byte(color.g),byte(color.b));
    return i;
  }
  // Mineral colour follows the dipping bed across overlapping meshes.
  // Retain local seam shading and a little of each original pigment.
  const clay=new T.Color(0xbf6e45),sand=new T.Color(0xd28a58);
  const shale=new T.Color(0x74674c),lichen=new T.Color(0x718348);
  const common=new T.Color();
  function rock(p,c,light,wet=false){
    const [x,y,z]=p;
    const band=.46+.29*sin(.95*y+.109*x-.063*z)+.18*sin(.37*y-.18*x+.07*z);
    common.copy(wet?shale:clay).lerp(wet?lichen:sand,band);
    (c.isColor ? color.copy(c) : color.setHex(c)).lerp(common,wet?.44:.68);
    return put(p,color,1+(light-1)*.65);
  }
  function finish(parent,name,material=stone,mine=parent.userData.driftMine){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(P,3));
    g.setAttribute('color',new T.Uint8BufferAttribute(K,3,true));
    g.setIndex(I);g.computeVertexNormals();
    const m=part(parent,g,material);m.name=name;m.castShadow=false;
    if(material===stone){
      stoneSkin(m,ROCK.natural,'Canyon bedrock',undefined,0,true);
      // Use the shared mineral tile and projection, retaining our red clay
      // and moss pigments instead of the pool's honey-coloured limestone.
      if(!m.material.userData.canyonGrain){
        const mat=m.material,finish=mat.onBeforeCompile,key=mat.customProgramCacheKey();
        mat.onBeforeCompile=function(shader,renderer){
          finish.call(this,shader,renderer);
          // r160. Two projections of the shared linear mineral tile.
          // The first follows bedding, the second cuts across it. Both
          // are continuous across intersecting pieces of the escarpment.
          const source=shader.fragmentShader;
          const grain=/float sMask=step[\s\S]*?max\(\.58,1\.\+grain\);\s*\}/;
          if(!grain.test(source))return;
          shader.fragmentShader=source.replace(grain,`
              float sMask=step(.41,vSKind);
              vec3 bedP=vSWorld;
              vec2 run=vec2(dot(bedP.xz,vec2(.163,.097)),dot(bedP.xz,vec2(-.122,.188)));
              float beddingY=bedP.y+.31*sin(run.x*.83+run.y*.24)+.053*run.y;
              vec3 silt=texture2D(ssMineral,vec2(run.x,beddingY*.205)).rgb-.5;
              vec3 grit=texture2D(ssMineral,vec2(run.y*2.1,bedP.y*.43+run.x*.19)+silt.b*.035).rgb-.5;

              // Iron-rich partings pinch out in softer stone. Filter the
              // narrow grooves by pixel footprint before the grazing views.
              float phaseBed=beddingY*24.+silt.b*4.+silt.g*1.3;
              float visibleBed=1.-smoothstep(.65,2.7,fwidth(phaseBed));
              float seamBed=visibleBed*smoothstep(.38,.98,cos(phaseBed))
                           *smoothstep(-.23,.19,silt.b+grit.b*.4);
              float pitBed=smoothstep(.105,.33,-grit.b-.62*grit.r);
              float relief=.57*silt.g+.35*silt.b+.33*grit.g-.24*pitBed-.17*seamBed;
              float wear=.65*grit.r+.36*grit.g+.22*silt.r+.56*silt.g+.32*silt.b;
              diffuseColor.rgb*=clamp(vec3(1.+wear-.20*pitBed)
                -vec3(.13,.18,.21)*seamBed+vec3(.12,.04,-.04)*silt.b,.54,1.46);
            `)
            .replace('mix(roughnessFactor,.92,sMask)','clamp(.91-.38*relief+.055*pitBed,.78,.99)')
            .replace('#include <normal_fragment_maps>',`
              #include <normal_fragment_maps>
              vec3 dxBed=dFdx(-vViewPosition),dyBed=dFdy(-vViewPosition);
              vec3 planeBed=cross(dxBed,dyBed);
              float areaBed=max(1e-7,length(planeBed));
              vec3 faceBed=planeBed/areaBed;
              // Soften tessellation within a plane but keep ledge lips
              // distinct where the vertex normal turns across a corner.
              float roundBed=.76*smoothstep(.38,.96,dot(faceBed,normal));
              normal=normalize(mix(faceBed,normal,roundBed));
              vec2 slope=vec2(dFdx(relief),dFdy(relief));
              vec3 tilt=cross(dyBed,normal)*slope.x+cross(normal,dxBed)*slope.y;
              normal=normalize(normal-clamp(tilt*(.039/areaBed),vec3(-.23),vec3(.23)));
            `);
        };
        mat.customProgramCacheKey=()=>key+'|canyon-beds-3';
        mat.userData.canyonGrain=true;
      }
    }
    if(mine)socket(m,mine);
    if(I.length>24000&&!parent.userData.provisionalCliff)void staticSpatialBatchSliced(m,40,'Watershed partition');
  }
  return {put,rock,I,finish};
}

// Folded ovate blades, as on the Canopy broadleaf. Grow in fans on
// exposed wet ledges, with long drooping outer leaves and lime new growth.
function fern({put,I},at,s,size){
  for(let k=0;k<10;k++){
    const a=s+2.4*k,l=size*(1.21-.047*k);
    const p=(t,w,h)=>put(at(t*l*cos(a)-w*l*sin(a),h*l,t*l*sin(a)+w*l*cos(a)),
      [0x287347,0x438c38,0x6da439,0x92b840][Math.floor(k/3)],.74+.37*t+.14*h);
    const rise=.27+.096*k+.16*sin(2*s+k);
    const ids=[p(0,0,-.05),p(.37,-.23,rise*.77),p(.43,0,rise),p(.37,.23,rise*.77),
      p(.74,-.16,rise*.81),p(.74,.16,rise*.81),p(1,0,rise-.66+.035*k)];
    for(const i of [0,1,2,0,2,3,1,4,2,2,4,5,2,5,3,4,6,5])I.push(ids[i]);
  }
}

// Elliptic fluted stems swept through a quarter turn, with rounded tips.
function saguaro({put,I},at,s,h){
  const lean=.057*sin(s),turn=.45*sin(7*s);
  function stem(path,r){
    let row;
    for(const [x,y,a,w] of path){
      const next=[];
      for(let j=0;j<12;j++){
        const f=j*Math.PI/6,b=r*w*(j%2?.85:1);
        const u=x+lean*y+b*cos(f)*cos(a),v=b*sin(f);
        next.push(put(at(h*(u*cos(turn)-v*sin(turn)),h*(y-b*cos(f)*sin(a)),h*(u*sin(turn)+v*cos(turn))),
          j%2?0x417450:0x80a64d,.72+.32*y+.11*sin(f)));
      }
      if(row)for(let j=0;j<12;j++){
        const k=(j+1)%12;I.push(row[j],next[j],row[k],row[k],next[j],next[k]);
      }
      row=next;
    }
    for(let j=1;j<11;j++)I.push(row[0],row[j+1],row[j]);
  }
  stem([[0,-.13,0,.83],[0,.28,0,1],[0,.87,0,.91],[0,.96,0,.7],[0,1,0,.29]],.084);
  for(const side of [-1,1]){
    const y=.38+side*.092*sin(3*s),t=y+.35+.08*side;
    stem([[0,y,side*1.57,.93],[.136*side,y,side*1.57,1],[.209*side,y+.034,side*.77,.97],
      [.24*side,y+.11,0,.91],[.24*side,t-.038,0,.85],[.24*side,t,0,.38]],.061);
  }
}

// Lenticular beds. A section is a closed undercut, inclined face, bevel
// and shelf driven back into the host. Width and dip are in world metres.
// at(s, elevation, reach) follows the actual bend, including the mine.
function outcrop(batch,at,side,[start,end,level,thickness,dip,reach,plant,pocket],seed,leaves){
  const wet=side<0,{I,rock}=batch,span=end-start;
  const cuts=Math.ceil(span/1.12)+2;
  const shade=new T.Color(wet?0x897754:[0xb95438,0xcd7850,0xd68b56,0xb85332,0xc76e43][seed%5])
    .lerp(new T.Color(wet?0x49633a:0x9f4930),.24+.16*sin(seed));
  const rim=wet?0x73a542:seed%3?0xdf9660:0xefa86a;
  const face=(a,b,c)=>side>0?I.push(a,b,c):I.push(a,c,b);
  let prev;
  for(let i=0;i<=cuts;i++){
    const t=.5-.5*cos(Math.PI*i/cuts),u=start+span*t;
    const lobe=sin(t*Math.PI)**.54;
    const scar=max(0,cos(1.26*u+seed))**8;
    const broad=.67+.24*sin(.48*u+seed)+.09*cos(1.05*u);
    const run=seed%3;
    const shoulder=run===0?1-t:run===1?t:lobe;
    const broken=max(0,cos(u*.87+.38*seed))**8;
    const lip=reach*min(1,(.16+.74*lobe**.42+.15*shoulder)*(.89+.1*broad+.11*sin(.86*u)));
    const h=level+dip*(t-.5)+.22*sin(.75*u+seed)+.106*cos(u*1.72);
    const depth=thickness*(.73+.18*shoulder+.27*broad+.06*sin(.68*u));
    const bench=.23+.68*max(0,sin(u*.32+seed));
    const jointLight=.56+.31*(1-bench);
    const joint=.28+.23*broad+.07*sin(seed);
    // Outward wear peaks below the cap. A mineral stringer comes and
    // goes along the tilted bedding, exposing a dark recessed parting.
    const profile=[
      [-.08,0,shade,.71],[.7,.025,shade,.78],[.97,joint-.12,shade,.95],
      [.99,joint-.019,shade,1.09],[.97-.23*bench,joint,shade,jointLight],
      [1,joint+.055,shade,.96],[.92,.83,shade,1.06],
      [.86,.959,shade,1.17],[.71,1,rim,.96],[-.08,1,rim,.86]
    ];
    const row=profile.map(([r,f,c,l],k)=>{
      const raked=r>0?r-.24*scar*(1-f)-.18*broken*f-.14*sin(.74*u+k*.53):r;
      const d=r<0?r:lip*(k===8?.71:min(1,raked));
      return rock(at(u,h-depth*(1-f),d),c,l*(.92+.17*broad-.19*scar+.056*cos(k+u*3)),wet);
    });
    if(prev)for(let j=0;j<row.length;j++){
      const k=(j+1)%row.length;
      face(prev[j],row[j],prev[k]);face(prev[k],row[j],row[k]);
    }
    if(!i||i===cuts){
      // Cap the two tapered ends from a point inside the section.
      const centre=rock(at(u,h-.48*depth,.24*lip),shade,.81,wet);
      for(let j=0;j<row.length;j++){
        const k=(j+1)%row.length;
        if(i)face(centre,row[k],row[j]);else face(centre,row[j],row[k]);
      }
    }
    prev=row;
    // Positive pocket selects a cactus socket, negative omits a
    // fern below an overhanging upper bed.
    if(!plant||t<.21||t>.79||i===-pocket)continue;
    const p=at(u,h,(wet?.63:.675)*lip);
    const root=(x,y,z)=>[p[0]+x,p[1]+y,p[2]+z];
    if(!wet){
      if(i===(pocket??Math.round(cuts*.5)))saguaro(batch,root,u,plant);
      continue;
    }
    // Mix arching broadleaf sprays with long leaves falling over the
    // shaded shelf edge. The root is on the actual top edge triangle.
    const size=plant*(1.03+.32*cos(1.21*u+seed));
    const out=at(u,h,.69*lip+1);
    function fan(x,y,z){
      // Compress the uphill half of the fan against the host rock.
      const nx=out[0]-p[0],nz=out[2]-p[2];
      const pull=max(0,-(nx*x+nz*z)-.29);
      return root(x+nx*pull,y+.24*pull,z+nz*pull);
    }
    fern(leaves,fan,u,size);
    if(size>1.05&&cos(u*.78)>.06)fern(leaves,fan,u+2.14,size*.61);
    if(sin(u*2.3)>.05){
      const tip=at(u,h,lip+size*.39);
      for(let j=-2;j<=2;j++){
        const w=.108*size,dx=j*w*1.42,dz=.18*sin(u+j);
        const q=(a,y,z,l)=>leaves.put([tip[0]+a,h+y,tip[2]+z],j%2?0x62a543:0x327744,l);
        const a=leaves.put(p,0x365e32,.74),b=q(dx-w,.08,dz,.96),
          c=q(dx+w,.08,dz,.84),d=q(dx+.07,-size*(1.13+.52*cos(u+j)),dz-.13,1.16);
        leaves.I.push(a,b,c,c,b,d);
      }
    }
  }
}

// Map the pick face into the unchanged frame of the trestle. Behind
// the open span the rock stays recessed. The upper courses sweep over
// the portal roofs, then taper into the old Divide above the cut.
function mineCliff(parent){
  const b=quarry(),a=-1.94,c=cos(a),s=sin(a);
  function at(x,y,d){
    const crown=T.MathUtils.smoothstep(y,8.55,11.8);
    const setback=1.53+.27*(1-d)+max(0,x-8.8)*.48;
    const z=d<0?-5.1-max(0,x-7)*.61:
      -setback+d*.27+crown*(.45+d*1.8)-max(0,y-16)*.19;
    return [-42+c*x+s*z,17.5+y,78-s*x+c*z];
  }
  const beds=[
    [-15,1,-3.4,9,2.1,1],[-5,12,-1.4,10,-1.5,.86],
    [-14,4,2.8,10,-1.5,1],[-6,11,4.7,9.1,1.1,.94],
    [-17,-1,8,9,1,1.04],[-8,9,10,10,-2,1],
    [-16,0,12.4,8,-2,1.16],[-2,12,13.6,9,2.4,.9],
    [-11,8,15.7,8.7,2,1.05],[-17,-4,18.2,9.2,-3,1.14],
    [-8,6,21.3,10,1.2,.98],[1,10,18.6,7.2,-1,.88]
  ];
  beds.forEach((bed,i)=>outcrop(b,at,1,bed,i+43));
  b.finish(parent,'Mine • cross-bedded cut');
}

// Sweep one sealed section along each collision polyline. Positive transverse
// distance faces the fan. Put the extra mass behind the walking edge.
function divide(parent,C,line,wet,rockParent=parent){
  const b=quarry(),leaves=wet?quarry():null,{I}=b;
  const tangent=line.slice(1).map(([x,z],i)=>new T.Vector2(x-line[i][0],z-line[i][1]).normalize());
  const normals=line.map((_,i)=>{
    const a=tangent[i-1]||tangent[0],c=tangent[i]||a;
    const n=a.clone().add(c).normalize();
    return [-n.y,n.x];
  });
  const stations=[0];
  let prev,s=0;
  function section(i,t,len){
    const [ax,az,h]=line[i],[bx,bz,H]=line[i+1];
    const x=mix(ax,bx,t),z=mix(az,bz,t),u=s+len*t;
    const [nx,nz]=normals[i].map((v,j)=>mix(v,normals[i+1][j],t));
    const gate=wet&&i>=11;
    const narrow=wet?T.MathUtils.smoothstep(x,-109,-91)*(1-T.MathUtils.smoothstep(x,-60,-46)):1;
    const shoulder=.5+.29*sin(.39*u)+.21*cos(.93*u);
    const width=wet?1.57+(.6+3.57*narrow)*(.67+.47*shoulder):
      mix(3.3,5.2+2.35*shoulder,T.MathUtils.smoothstep(z,46,54));
    const jag=.62*sin(u*1.42)+.33*sin(u*2.27);
    const crownCut=gate?1.13*sin(u*.64)-.9:
      1.41*sin(u*.64)-1.08-1.75*max(0,cos(.83*u))**6;
    const top=min(max(h,H),max(19.75,mix(h,H,t)+sin(t*Math.PI)*(jag+crownCut)));
    const dip=.48*sin(.19*u)+.29*cos(.53*u);
    // Pinch out the pale marker bed into a narrow stain between spurs.
    const seam=14.51+dip+.27*cos(u*.41);
    const breaks=[-2,8.65,11.3+dip+.36*sin(.41*u),seam,seam+.7+.53*sin(u*.29),
      16.9+dip*.7+.21*(top-20),18+dip*.4+.59*(top-20),top-.84,top];
    if(!gate){
      // One meandering marker, two diagonal scarps and a high cap.
      // Pinch strata into one another without crossing the next seam.
      const fall=sin(.24*u+.73*cos(.11*u));
      breaks[2]+=.43*fall;
      breaks[3]=13.38+dip+.85*fall;
      breaks[4]=breaks[3]+1.63+.92*cos(u*.223);
      breaks[5]=max(breaks[4]+.58,16.36+.24*(top-20)+1.04*sin(u*.19));
      breaks[6]=max(breaks[5]+.46,17+.59*(top-20)+.91*sin(.243*u+.08*top));
      breaks[7]=max(breaks[6]+.21,top-1.48-.83*cos(.39*u));
      for(let j=7;j>=2;j--)breaks[j]=min(breaks[j],breaks[j+1]-.19);
    }
    const ring=[],flat=[];
    function add(d,y,c,light,garden=false){
      let X=x+d*nx,Z=z+d*nz;
      // Follow the rear of the jamb, then turn along the open apron.
      // Hold the last dry lip inside the jamb until it clears the hinge.
      if(gate){
        const m=i===11?t**3:1,reach=i===11?0:t;
        const depth=(1.9-d)*.65;
        const U=49.05+3.95*reach-.09*depth;
        // The buried toe laps under the shoulder at y=8.
        const under=y<8&&d>0?1:0;
        const V=-8.36-min(1,reach*6)*(.95-.22*under)-depth*(1-under);
        const [a,b]=C.point(U,V);
        X=mix(X,a,m);Z=mix(Z,b,m);
      }
      ring.push(b.rock([X,y,Z],c,light,garden));flat.push(new T.Vector2(d,y));
    }
    const dry=[0x91442f,0xb8603e,0xc97848,0xac5236,0xd7945c,0xbf623c,0xcc7449,0xe3a167];
    const moss=[0x625947,0x766b53,0x80775a,0x727254,0x838259,0x756c50,0x607247,0x78a541];
    const profile=back=>{
      const garden=wet&&back;
      const base=1.86;
      const rows=[];
      for(let k=0;k<8;k++){
        const joint=.49+.3*sin(.51*u+.48*k)+.19*cos(1.31*u-.55*k);
        // A joint runs across neighbouring beds, then dies into the face.
        const cleft=max(0,cos(.64*u+.16*k))**12*(.5+.5*sin(.19*u+.5*k));
        const wear=(.36+.63*joint)*(1-.62*cleft);
        const wash=.5+.25*sin(u*.21+k*.81)+.25*cos(u*.39-k*.73);
        const pigment=new T.Color((garden?moss:dry)[k])
          .lerp(new T.Color(garden?0x6b8441:0xc57249),wash*.61);
        // Undercut, swelling face, sun-worn arris, sloping bench.
        for(const [f,out,light] of [[0,0,.73],[.14,.5,.91],[.72,1,1],[.9,.93,1.07]]){
          let y=mix(breaks[k],breaks[k+1],f);
          if(gate&&i===12&&!back){
            if(k===0&&f===.9)y=7.94;
            if(k===1&&f===0)y=8.01;
          }
          const rise=max(0,(y-10)/(top-10));
          const retreat=rise**1.65*.47;
          const spread=.56+.14*shoulder+.29*wear*out-.082*cleft;
          // Keep the low seafoam turn clear. Flare over it only above the shell.
          const high=3.2*narrow*T.MathUtils.smoothstep(y,17,23);
          const foot=garden?mix(1.89,width,T.MathUtils.smoothstep(y,11,21))+high:width;
          let d=back?-foot*max(.32,spread-retreat):
            base*spread-rise**1.7*(1.14+(.95-.94*shoulder)*narrow);
          if(!gate){
            // Cross-beds sweep up and back. Vary the recess along each
            // seam, so a long intact face can abut a weathered pocket.
            const apron=T.MathUtils.smoothstep(rise,.68,1);
            const sweep=.5+.5*sin(.29*u+.18*y+1.3*sin(.13*u));
            const alcove=.26*sin(.71*u-.43*y)+.12*cos(1.29*u+.23*y);
            const relief=.39+.39*sweep+.68*out*wear+.25*shoulder+alcove-.37*cleft;
            if(garden){
              const limit=mix(x<-110?1.23:1.65,x<-104?1.55:4.48,T.MathUtils.smoothstep(y,18,25));
              const bevel=.16+.32*relief+.17*apron;
              d=-max(.27,min(limit,limit*bevel));
            }else if(!back){
              d=!wet&&i===6?min(1.3,.7+.3*wear*out+.2*apron):max(.055,min(wet?1.78:1.51,relief+.38*apron));
            }else{
              d=min(d,-foot*(.36+apron*(.21+.23*shoulder)));
              if(i>=5)d*=mix(1,.14,T.MathUtils.smoothstep(i+t,5.7,7));
            }
          }
          rows.push([d,y,pigment,light*(.91-.18*cleft+.14*joint+.045*sin(3*u+y))]);
        }
      }
      return rows;
    };
    const flank=(rows,garden=false)=>{
      for(const [d,y,c,l] of rows)add(d,y,c,l,garden);
    };
    const front=profile(false),back=profile(true).reverse();
    const lip=front.at(-1)[0],rim=back[0][0];
    flank(front);
    add(mix(lip,rim,.24),top-.044,0xda9868,1.06);
    add(mix(lip,rim,.56+.15*sin(.47*u)),top,wet?0x968351:0xd7905a,1);
    flank(back,wet);
    if(prev)for(let j=0;j<ring.length;j++){
      const k=(j+1)%ring.length;
      I.push(prev[j],ring[j],prev[k],prev[k],ring[j],ring[k]);
    }
    if(!prev||i===line.length-2&&t===1){
      // In (distance,height), CCW points back along the sweep.
      for(const [a,b,c] of T.ShapeUtils.triangulateShape(flat,[]))
        I.push(ring[a],ring[prev?c:b],ring[prev?b:c]);
    }
    prev=ring;
  }
  for(let i=0;i<tangent.length;i++){
    const len=Math.hypot(line[i+1][0]-line[i][0],line[i+1][1]-line[i][1]),n=Math.ceil(len/1.38);
    for(let j=i?1:0;j<=n;j++){
      // Station just before the apron corner.
      const t=wet&&i===12&&j===1 ? .17 : j/n;
      section(i,t,len);
    }
    s+=len;stations.push(s);
  }
  // Distances along the surveyed polyline, not evenly spaced props.
  // Beds lap across plan corners. Break the long rear scarp behind
  // the water tower with two intersecting fans of tilted shelves.
  const north=[
    [73,88,12.3,4.7,1.3,1.82,2.4,6],[78,98,17.2,7.4,-2.7,1.69],
    [72,84,22.6,8.7,1.9,1.63],[84,94,13.9,5.3,-1.5,1.84],
    [81,101,25.4,6.8,3.7,1.6],[89,108,21.5,6.5,1.7,1.84,2.8],
    [96,113,13.2,5.7,1.4,1.78],[101,118,17.5,4.9,-2.1,1.87],
    [107,124,12,4.3,-1.3,1.83,2.15,11],[111,122,23.1,6.3,-1.8,1.67],
    [95,112,29.7,6.7,-2.6,1.59],[72,86,28,5,1,1.53]
  ];
  const outer=[
    [2,21,14,6.4,-2,1.54],[6,23,22,8,3.6,1.51],
    [17,37,17.5,8.8,-3.2,1.52,2.6],[26,43,12.3,4.8,1.1,1.48],
    [32,53,20.3,6.8,2.6,1.5],[41,55,14,5.1,-.92,1.45,2.4,6],
    [48,69,24.1,8,-2.7,1.49],[53,76,17.6,8.9,2.4,1.51],
    [64,80,12.4,5.2,1.5,1.46],[67,81,25.9,6.4,-2.6,1.54,2.2],
    [74,83,20.1,6.9,1.1,1.5]
  ];
  const rain=[
    [1,21,13.6,6,-2,1.55,.85],[14,37,17.3,7,2,1.65,1.16],
    [30,52,12.1,4.8,-1.5,1.68,1.38],[46,63,17.2,5.4,1.8,1.57,.93],
    [59,74,22.7,7.3,-2.3,1.83,1.26],[65,82,16.7,5.4,.75,1.77,.78],
    [56,76,10.3,3.5,-.4,1.76,1.05,-8],[69,89,12.8,5.1,1.1,1.84,1.22],
    [79,96,9.3,2.9,-.7,1.8,1.31],[84,106,17.1,7,-2.4,1.92,1.73],
    [72,93,21.2,5,2.1,2.11,1.19],[80,98,26.6,6.7,-2.5,4.44,1.61],
    [94,112,22.9,6.1,2.4,3.4,1.39,-13],[99,120,11.9,5,1.2,1.84,1.42],
    [110,124,16.6,5.4,-.7,1.88,1.4],[97,113,28.2,4.6,-2.4,4.3,1.42]
  ];
  function place(beds,side){
    const at=(u,y,r)=>{
      let i=0;
      while(i+2<stations.length&&stations[i+1]<u)i++;
      const t=(u-stations[i])/(stations[i+1]-stations[i]);
      const [x,z]=line[i],[X,Z]=line[i+1];
      const [nx,nz]=normals[i].map((v,j)=>mix(v,normals[i+1][j],t));
      return [mix(x,X,t)+nx*r*side,y,mix(z,Z,t)+nz*r*side];
    };
    beds.forEach((bed,j)=>outcrop(b,at,side,bed,j+11,leaves));
  }
  place(wet?north:outer,1);
  if(wet)place(rain,-1);
  b.finish(rockParent,wet?'Splash watershed':'Canyon return',stone);
  if(leaves)leaves.finish(parent,'Watershed fronds',
    new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.86,metalness:0}),rockParent.userData.driftMine);
}

// WestRim in Monument a51f82302e70. Recut the rounded crown after the
// survey shear, before first upload. The two sides share the same cap.
// Leave the end fans and every face touching the 31 m shadow cut intact.
function westCrown(g){
  const {position:p,normal:n,color:c,uv}=g.attributes;
  if(p.count!==1016||g.index.count!==6084||!c||!n||!uv)return;
  // Stations 6–24 on the 39 x 26 sweep, north to south. Top elevation,
  // projection towards the street and iron stain. A narrow chimney,
  // a low notch and a split table with a taller western horn.
  const cut=[
    [35.5,.4,.84],[39.7,1.1,1],[40.3,1.28,1.04],[37.9,.69,.86],
    [35.3,.26,.68],[34.6,.34,.74],[36.2,.73,.91],[36.7,.48,.79],
    [40.2,.86,.88],[43.3,1.58,1],[43.6,1.91,1.03],[43.78,.93,.76],
    [47.3,1.42,.93],[49.2,1.95,1],[48.7,1.72,.95],[43.2,.61,.69],
    [42.7,1.43,.94],[41.8,1.05,.89],[37.1,.64,.77]
  ];
  // Only split the exported strip if its crest still has the same winding.
  const first=p.count,count=cut.length+2;
  for(let i=0;i<count-1;i++){
    const j=26*(i+5)+12;
    if([j,j+1,j+26,j+26,j+1,j+27].some((k,t)=>g.index.getX(6*j+t)!==k))return;
  }
  const footAt=i=>i>=9&&i<=17 ? 8 : i>=4&&i<=7 ? 10 : 9;
  for(let i=0;i<cut.length;i++){
    const [top,reach,gain]=cut[i],start=(i+6)*26;
    // More of the arch clears the shadow cut under the high table.
    const foot=footAt(i);
    for(const side of [1,-1]){
      const id=k=>start+(side===1?k:25-k);
      const base=id(foot),edge=id(25-foot),x=p.getX(base),y=p.getY(base),z=p.getZ(base);
      const height=top-y,lip=top-.39-.12*cos(i*2);
      const rows=[[lip,.72,1.12],[top,.38,1.18]];
      // The light, resistant bed runs through the high table. Cut a
      // dark setback immediately above its lip and let it die at the ends.
      if(foot===8){
        const bed=39.8-.23*(i-12)+.22*sin(2*i);
        rows.unshift([bed,1.08,1.21],[bed+.62,.78,.8]);
      }else if(foot===9)rows.unshift([y+.55*height,.84,.87]);
      for(let j=0;j<rows.length;j++){
        const [Y,depth,tint]=rows[j],k=id(foot+1+j);
        const t=j===rows.length-1 ? .13 : j===rows.length-2 ? .09 : .04;
        const d=side*depth*reach*(side>0?1:.65);
        p.setXYZ(k,x+d+t*(p.getX(edge)-x),Y,z+.32*d+t*(p.getZ(edge)-z));
        uv.setXY(k,uv.getX(base),uv.getY(base)-side*.12*(Y-y));
        const light=gain*tint;
        c.setXYZ(k,min(1,.87*light),.29*light*light,.115*light*light);
      }
    }
  }
  // Unwrap the cap separately. Let the map run up both faces and across
  // the top at stone scale, without a stretched or reversed strip.
  for(const [name,a] of Object.entries(g.attributes)){
    const w=a.itemSize,v=new a.array.constructor((first+2*count)*w);
    v.set(a.array);
    for(let i=0;i<count;i++){
      const j=(26*(i+5)+12)*w;
      v.set(a.array.subarray(j,j+2*w),(first+2*i)*w);
    }
    g.setAttribute(name,new T.BufferAttribute(v,w,a.normalized));
  }
  const a=new T.Vector3(),b=new T.Vector3(),last=new T.Vector3();
  let run=0;
  for(let i=0;i<count;i++){
    const j=26*(i+5)+12,k=first+2*i;
    a.fromBufferAttribute(p,j);b.fromBufferAttribute(p,j+1);
    const width=.06*a.distanceTo(b);
    a.lerp(b,.5);
    if(i)run+=.11*a.distanceTo(last);
    last.copy(a);
    g.attributes.uv.setXY(k,run,width).setXY(k+1,run,-width);
    if(i<count-1)g.index.array.set([k,k+1,k+2,k+2,k+1,k+3],6*j);
  }
  g.computeVertexNormals();
  // Retain the artist's normals on the original flanks and end fans.
  const normal=g.attributes.normal;
  for(let i=0;i<first;i++){
    const station=Math.floor(i/26)-6,row=i%26;
    if(station<0||station>=cut.length||min(row,25-row)<footAt(station))
      normal.setXYZ(i,n.getX(i),n.getY(i),n.getZ(i));
  }
  g.computeBoundingBox();g.computeBoundingSphere();
}

// Same transverse shear as the survey. Transform the authored normals
// by the inverse transpose, preserving split UV seams and smooth bedding.
// The wet divide, adit and socket are all outside this operation.
function extendReturn(mesh,C,course=false,vertices=null){
  const g=mesh.geometry,{position:p,normal:n}=g.attributes;
  const {nx,nz,across,reach}=C,N=new T.Vector3();
  for(let i=0;i<p.count;i++){
    if(vertices&&!vertices.has(i))continue;
    const x=p.getX(i),z=p.getZ(i),v=across(x,z),r=reach(v);
    // Monument Return runs U along the survey (~.10 repeats/m).
    // Add three whole repeats over the two lengthened flanks, preserving
    // phase at the ore end. WestRim uses a separate island layout.
    if(course){
      const uv=g.attributes.uv,u=uv.getX(i);
      const run=(a,b)=>min(1,max(0,(u-a)/(b-a)));
      uv.setX(i,u+1.72*run(1,2.65)+1.28*run(4.48,5.88));
    }
    if(!r)continue;
    p.setXYZ(i,x+nx*r,p.getY(i),z+nz*r);
    N.fromBufferAttribute(n,i);
    const k=(N.x*nx+N.z*nz)*(reach(v+.01)-reach(v-.01))*50;
    N.set(N.x-nz*k,N.y,N.z+nx*k).normalize();
    n.setXYZ(i,N.x,N.y,N.z);
  }
  // Before first upload. Keep version zero for staticSpatialBatchSliced.
  g.computeBoundingBox();g.computeBoundingSphere();
}

export function canyonRidge(parent,d){
  const C=d.canyon;
  const provisional=new T.Group();
  provisional.userData.provisionalCliff=true;
  parent.add(provisional);
  provisional.userData.driftMine=d.mine;
  divide(parent,C,C.north,true,provisional);
  divide(parent,C,C.returnSurvey,false,provisional);
  extendReturn(provisional.getObjectByName('Canyon return'),C);
  delete provisional.userData.driftMine;
  mineCliff(provisional);
  // The fronds stay on their original ledges. Wait for the timberwork
  // before retiring either layer of fallback rock, in either load order.
  let adit;
  const monument=parkAsset('Monument',asset=>{
    const cliffs=['Watershed','Return','Adit','Junction','WestRim','Garden'].map(n=>asset.getObjectByName(n));
    if(!cliffs.every(m=>m?.isMesh&&m.geometry.index&&m.geometry.attributes.uv&&
      m.material.isMeshStandardMaterial&&m.material.normalMap&&m.material.map&&m.material.roughnessMap))return;
    // Each course has separate coincident vertices along its crest.
    // The natural Splash finish stops at that edge, including during partition.
    const fronts=[cliffs[0],cliffs[3]];
    if(!fronts.every(({geometry:g})=>g.attributes._plaza?.count===g.attributes.position.count))return;
    for(const face of fronts)
      stoneSkin(face,ROCK.natural,'Plaza gate sandstone',(g,i)=>g.attributes._plaza.getX(i)===1,0,true);
    adit=cliffs[2];
    function settle(){
      const works=parent.getObjectByName('MineWorks');
      if(!works)return;
      parent.removeEventListener('ore-ready',settle);
      const retiring=[];
      works.traverse(m=>{if(m.isMesh&&m.material.name==='Sandstone')retiring.push(m)});
      if(!retiring.length)return;
      cliffs.forEach((m,i)=>{
        m.name=['Splash watershed','Canyon return','Mine • cross-bedded cut','Canyon gate shoulders','West skyline','Plaza gate garden'][i];
        m.receiveShadow=true;m.castShadow=false;
      });
      extendReturn(cliffs[1],C,true);
      extendReturn(cliffs[4],C);
      westCrown(cliffs[4].geometry);
      for(const cliff of cliffs.slice(0,2))socket(cliff,d.mine);
      parent.add(asset);
      // HighDesert can settle on either side of the junction event.
      // Only the last detached spur backs the expanded return. The other
      // four belong to the ticket mountain, even where their spans overlap.
      parent.userData.fitWestSaddle=mesh=>{
        const ids=new Set(mesh.geometry.index.array.subarray(4760*3));
        extendReturn(mesh,C,false,ids);
      };
      parent.userData.canyonJunction=true;
      parent.dispatchEvent({type:'canyon-junction'});
      parent.getObjectByName('West rim fallback')?.removeFromParent();
      for(const m of retiring)m.visible=false;
      provisional.removeFromParent();
      provisional.traverse(m=>{if(m.isMesh)m.geometry.dispose()});
      rockShadows(asset,parent,[...cliffs.slice(0,4),cliffs[5]],'Monument lower cliffs',d.mine.socket);
      for(const m of cliffs.slice(0,2))void staticSpatialBatchSliced(m,40,'Watershed partition');
    }
    parent.addEventListener('ore-ready',settle);
    settle();
  },'a51f82302e70');
  // Both GLBs load in parallel. Keep the procedural tram and cliffs until
  // the fixed pair can enter the scene together, including on a cold cache.
  parent.userData.prepareAdit=async(works,fixed,install)=>{
    delete parent.userData.prepareAdit;
    const loads=globalThis.joelParkAssets,trace=globalThis.__assetTrace;
    loads.pending++;
    if(trace)trace.pending++;
    try{
      await monument;
      const wood=works.children.find(m=>m.isMesh&&m.material.name==='Cedar');
      if(adit?.name==='Adit'&&adit.material.name==='Navajo Sand'&&adit.geometry.index.count===29358&&
         wood?.name==='Bridge'&&wood.geometry.index.count===13560){
        // The detached Monument is park-local. Use the real tram transform
        // in that same space so the bake's alignment check remains effective.
        fixed.updateWorldMatrix(true,false);
        const frame=new T.Group();
        frame.matrixAutoUpdate=false;
        frame.matrix.copy(parent.matrixWorld).invert().multiply(fixed.matrixWorld);
        frame.add(works);
        const {applyAdit}=await import('./adit-light.js?v=9c5eaa10c931');
        await applyAdit(works,adit,'bake');
      }
    }catch(error){
      console.warn('Keeping original MineWorks lighting',error);
    }
    // parkAsset's synchronous installer has returned by now.
    try{install()}catch(error){
      if(trace)trace.failures.push({name:'OreTram',error:String(error).slice(0,120)});
      console.warn('OreTram install failed',error);
    }finally{
      loads.pending--;loads.done++;
      if(trace)trace.pending--;
    }
  };
  // v1544 Wings consists of disconnected west and east islands. Keep
  // the original eastern pieces and spatial partition, even during reload.
  parkAsset('Wings',asset=>{
    for(const name of ['Strata','Foliage']){
      const mesh=asset.getObjectByName(name),g=mesh.geometry,p=g.attributes.position;
      const east=[];
      for(let i=0;i<g.index.count;i+=3){
        const a=g.index.getX(i);
        if(p.getX(a)>0)east.push(a,g.index.getX(i+1),g.index.getX(i+2));
      }
      g.setIndex(east);mesh.castShadow=false;
    }
    parent.add(asset);
    for(const name of ['Strata','Foliage'])void staticSpatialBatchSliced(asset.getObjectByName(name),32,'Wings partition');
  },'0.388.0-dev');
}

// The dry return behind Wings. Plans run clockwise on the park map, from
// the buried edge of the existing talus out to the back of the divide.
// Each spur has its own crown and lean, but shares the dipping beds.
function dryReturn(vertex,indices,floor,west){
  const shade=new T.Color();
  function spur(plan,x,z,top,cap,lean,tilt){
    // Elevation, fraction of the footprint left, colour below this break.
    const beds=[[-8,1],[17.6,.98,0x9d4931],[19.8,.91,0xc56a41]];
    for(const [h,r,c] of [
      [21.2,.79,0xe5995e],[25.6,.74,0xbc5d3c],[26.3,.76,0x91412d],
      [27.5,.64,0xe89860],[31.8,.59,0xd47c49],[33,.49,0xeaa466],
      [34,.46,0x994232],[39,.4,0xc96b42]
    ])if(h<top-2.4)beds.push([h,r,c]);
    const lip=Math.min(beds.at(-1)[1]-.025,cap+.09);
    beds.push([top-1.85,lip,0xb65938],[top-.94,lip+.034,0xda804c],[top,cap,0xf0a466]);

    // Carry joints through several ledges. Break the scarps into broad
    // lit planes and recessed, cooler facets without a repeating course.
    const dip=(X,Z)=>.054*(X+67)-.032*(Z-88)+.42*Math.sin(.29*X+.18*Z);
    let prev;
    for(const [h,r,colour] of beds){
      const t=(h+8)/(top+8),row=plan.map(([a,b],i)=>{
        const k=r*(1+.075*Math.sin(3*i+.31*h+x)*t*t);
        const X=x+(a-x)*k+lean*t,Z=z+(b-z)*k+tilt*t;
        return [X,h-floor+dip(X,Z)+.24*Math.sin(a+.3*b)*t,Z];
      });
      if(prev)for(let i=0;i<row.length;i++){
        const j=(i+1)%row.length,a=prev[i],b=row[i],c=row[j],d=prev[j];
        shade.setHex(colour).multiplyScalar(.94+.13*Math.sin(x+4*i+.23*h));
        const A=vertex(...a,shade),B=vertex(...b,shade),C=vertex(...c,shade),D=vertex(...d,shade);
        indices.push(A,B,D,D,B,C);
      }
      prev=row;
    }
    const crown=[x+lean,top-floor+.38+dip(x+lean,z+tilt),z+tilt];
    shade.setHex(0xf3af70);
    const peak=vertex(...crown,shade),rim=prev.map(p=>vertex(...p,shade));
    for(let i=0;i<rim.length;i++)indices.push(rim[i],peak,rim[(i+1)%rim.length]);
  }

  // Step down from the ticket mountain past the tram. Split the table
  // into a broad summit, a projecting prow and a lower, detached fin.
  spur([[-52,94.6],[-47,94.5],[-41,91],[-37,87.8],[-34,86],[-32,93],[-34,100],
    [-42,105],[-51,106],[-57,102],[-58,97]],-46,98,43,.31,1,-1);
  spur([[-47,94],[-42,91.5],[-40,90],[-36,87],[-34,94],[-38,99],
    [-45,98],[-46,96]],-40,93,37.2,.32,-.5,-.85);
  spur([[-65,89.8],[-58,93.1],[-54,93],[-49,95],[-48,101],[-54,105],
    [-63,104],[-67,100],[-70,95]],-58,97,32,.37,-2,.4);
  spur([[-62,92],[-59,92.7],[-56,93.1],[-55,97],[-58,100],[-63,98],
    [-64,95]],-60,95,37.7,.31,-1.55,.2);

  // Low saddle behind the Canyon trestle. The far shoulder turns north
  // along the outside of the fan, well short of the wet ridge.
  spur([[-85,75],[-74,84.6],[-66,89],[-61,93],[-65,99],[-75,97],
    [-79,93],[-86,91],[-91,84]],-76,89,25,.43,-1,1);
  // The four western spurs are replaced only once the new ridge settles.
  vertex=(x,y,z,c)=>west.rock([x,y,z],c,1);indices=west.I;
  spur([[-101,60.4],[-97,63.3],[-93,69],[-88,72],[-84,79],[-87,85],[-94,84],
    [-99,81],[-107,78],[-111,71],[-108,64]],-98,72,39.5,.24,-2,-.3);
  // A cleft separates the narrow blade from the higher west cap.
  spur([[-101.5,58.6],[-98.6,62.9],[-95.3,66.2],[-97,68],[-102,66],
    [-103,62]],-99,63,34.7,.31,.32,-1.05);
  spur([[-96,65],[-91,70],[-89,74],[-85,75.6],[-81,78.2],[-80,83],[-85,87],[-92,83],
    [-96,77]],-89,78,29.7,.26,1.1,.6);
  spur([[-105,57],[-102,56.8],[-99.5,62],[-95.4,66],[-97,70],[-102,71],
    [-109,67],[-110,62]],-103,64,31,.21,1.3,.8);
}

// One opaque batch. The floor stays level even under the scree. Colour the
// sand itself so the red fines and wind streaks can't flicker against it.
function landingFan(parent,d,plaza){
  const {fan,preview,point,along,across}=d.canyon;
  const sx=d.canyon.switch.x-d.origin,sz=d.canyon.switch.z;
  const positions=[],colours=[],indices=[],tint=new T.Color();
  function vertex(x,y,z,c){
    colours.push(Math.round(c.r*255),Math.round(c.g*255),Math.round(c.b*255));
    positions.push(x,y,z);
    return positions.length/3-1;
  }
  // The pedestrian edges wear down to red fines at the timber. Keep the
  // middle light, with a broad swept patch in front of each usable entrance.
  const margins=[];
  function margin(x,z,yaw,w,l,strength){
    margins.push({x,z,c:cos(yaw),s:sin(yaw),w,l,strength});
  }
  const {souvenirs,gallery,sideGates,court}=d.canyon;
  margin(-66.7,45.7,0,14.3,3.6,.67);
  margin(-84.49,45.53,Math.PI/6,4,3,.68);
  margin(-84.35,64.5,136.4*Math.PI/180,7.6,3.7,.81);
  margin(-94,52,Math.PI/2,4.9,6.1,.79);
  for(const {x,z,yaw} of sideGates)margin(x,z,yaw,5.5,5,.91);
  for(const {x,z,yaw} of [souvenirs,gallery?.site].filter(Boolean))margin(x,z,yaw,5.69,6,.74);
  for(const {x,z,w} of court)margin(x,z,0,w/2,4.9,.64);
  const sand=new T.Color(0xe1ad6a),clay=new T.Color(0xb56a3d);
  const posts=[-1,1].map(side=>{
    const t=side*6.12*preview.scale;
    return [preview.x+Math.cos(preview.yaw)*t,preview.z-Math.sin(preview.yaw)*t];
  });
  function soil(x,z,u,v,edge){
    const wash=Math.sin(.51*x+.24*z+.8*Math.sin(z*.71));
    const ripple=Math.sin(1.41*z+.4*x+wash);
    const wear=(X,Z,w,l)=>Math.max(0,1-((x-X)/w)**2-((z-Z)/l)**2);
    let rust=Math.max(0,1-edge/(8.4+2.6*wash+1.7*ripple));
    for(const m of margins){
      const a=(x-m.x)*m.c-(z-m.z)*m.s;
      if(Math.abs(a)>m.w+2)continue;
      const b=(x-m.x)*m.s+(z-m.z)*m.c;
      const r=max(0,Math.abs(a)-m.w+.8)/2.4;
      const dist=r*r+((b+.25*ripple)/m.l)**2;
      rust=max(rust,m.strength*max(0,1-dist)*(.92+.15*ripple+.12*wash));
    }
    rust+=.8*wear(sx,sz,2.42,2.83);
    for(const [X,Z] of posts)rust+=.87*wear(X,Z,2.25,1.87);
    // Loose alluvium, continuous across the former box and shoulder
    // boundaries. Broad wheel wear curls out into the flats.
    const fade=Math.max(0,Math.min(1,(70-u+.65*wash)/9));
    const track=Math.abs(v-.26*wash-.15*ripple);
    const bank=Math.max(0,Math.min(1,(track-4.6+.4*wash)/8.7));
    const rut=Math.max(0,1-Math.abs(track-4.38)/1.21);
    rust=mix(rust,.09+.61*bank*bank+.18*rut*rut+.045*ripple,fade);
    for(const {x:X,z:Z,yaw,r} of d.canyon.stalls){
      const a=(x-X)*cos(yaw)-(z-Z)*sin(yaw),b=(x-X)*sin(yaw)+(z-Z)*cos(yaw);
      rust+=.46*max(0,1-(a/(r+1.25))**2-(b/2.31)**2);
    }
    return tint.copy(sand).lerp(clay,Math.min(1,rust))
      .multiplyScalar(1+.078*wash+.04*ripple+.034*Math.sin(x*3.7+z*2.9));
  }

  function face(a,b,c,colour){
    tint.setHex(colour);
    indices.push(vertex(...a,tint),vertex(...b,tint),vertex(...c,tint));
  }

  // Splice in the exact vertices of the curved plaza perimeter. The
  // eastern edge continues *behind* the junction and both tram portals.
  // This is the buried skirt, separate from the walkable footprint.
  const arc=plaza.filter(([x,z])=>along(x,z)>44&&Math.abs(across(x,z))<7.65)
    .sort(([x,z],[X,Z])=>across(x,z)-across(X,Z));
  const perimeter=[...fan.slice(0,7),point(48.3,-9.7),...arc,
    point(48.15,10),point(48.2,16.9),point(53.55,17.73),
    point(53.9,17.92),point(54.25,18.1),point(54.6,18.31),
    point(60.8,20.11),point(61.15,20.26),point(61.5,20.44),
    point(61.85,20.61),point(68,21.2),
    point(73,22.4),point(76,23.88),point(80,26.4),...fan.slice(14)];
  const floor=(x,z)=>d.canyon.floorAt(along(x,z),across(x,z))-d.orange.pad.h;
  const outline=perimeter.map(([x,z])=>new T.Vector2(x,z));
  const base=perimeter.map(([x,z])=>[x,-12,z]);
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(outline,[]))
    face(base[a],base[b],base[c],0x955434);
  const edges=perimeter.map(([x,z])=>({u:along(x,z),v:across(x,z)}));
  const range=edges.map(p=>p.v);
  const cuts=[...new Set(range.concat([-15.3,-6.5,-5.4,-4.4,-3.5,3.5,4.4,5.4,6.5]))].sort((a,b)=>a-b);
  // Align the two vertical curves across the width of the slope.
  const stations=[53.55,53.9,54.25,54.6,55.4,56.2,57,57.8,58.6,59.4,
    60.1,60.8,61.15,61.5,61.85];
  let prev=[];
  function row(v){
    let lo=Infinity,hi=-Infinity;
    edges.forEach((a,i)=>{
      const b=edges[(i+1)%edges.length];
      if(v<Math.min(a.v,b.v)||v>Math.max(a.v,b.v))return;
      if(a.v===b.v){lo=Math.min(lo,a.u,b.u);hi=Math.max(hi,a.u,b.u);return}
      const u=a.u+(b.u-a.u)*(v-a.v)/(b.v-a.v);
      lo=Math.min(lo,u);hi=Math.max(hi,u);
    });
    const strip=[];
    function sample(u){
      const [x,z]=point(u,v),h=floor(x,z);
      const edge=Math.min(u-lo,hi-u,v-cuts[0],cuts.at(-1)-v);
      strip.push({u,p:[x,h,z],id:vertex(x,h,z,soil(x,z,u,v,edge))});
    }
    function fill(a,b){
      const steps=Math.ceil((b-a)/1.04);
      for(let j=1;j<steps;j++)sample(a+(b-a)*j/steps+.23*sin(7.3*v+2.4*j));
    }
    sample(lo);
    if(hi-lo>.001){
      const grade=stations.filter(u=>u>lo+.01&&u<hi-.01);
      if(grade.length){
        fill(lo,grade[0]);
        grade.forEach(sample);
        fill(grade.at(-1),hi);
      }else fill(lo,hi);
      sample(hi);
    }
    // Close both sides to the actual sampled rim rather than spanning
    // the ramp with one chord between two distant end heights.
    if(prev.length)for(const side of [0,-1]){
      const a=prev.at(side).p,b=strip.at(side).p;
      const [l,r]=side?[b,a]:[a,b],L=[l[0],-12,l[2]],R=[r[0],-12,r[2]];
      face(l,r,R,0xb56a3d);face(l,R,L,0xb56a3d);
    }
    // Join the two rows in order, using the shorter diagonal.
    if(prev.length){
      let a=0,b=0;
      while(a+1<prev.length||b+1<strip.length){
        const left=prev[a],right=strip[b];
        const next=b+1===strip.length||a+1<prev.length&&
          Math.abs(prev[a+1].u-right.u)<Math.abs(strip[b+1].u-left.u);
        indices.push(left.id,next?prev[++a].id:strip[++b].id,right.id);
      }
    }
    prev=strip;
  }
  row(cuts[0]);
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],span=cuts[i]-a,n=Math.ceil(span/(a>=-15.31&&a< -6.5?.56:1.12));
    for(let j=1;j<n;j++)row(a+span*j/n);
    row(cuts[i]);
  }

  // Broken rusty beds with sun-bleached crowns. Sink every foot into the
  // floor and keep the substantial pieces against the existing cliff.
  function stone(x,z,w,h,r,turn,seed){
    const c=Math.cos(turn),s=Math.sin(turn),foot=[],lip=[],crown=[x,floor(x,z)+h,z];
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,scale=.96+.15*Math.sin(4*a+seed);
      const u=w*Math.cos(a)*scale,v=r*Math.sin(a)*scale;
      const X=c*u-s*v,Z=s*u+c*v;
      foot.push([x+X,floor(x+X,z+Z)-.24*h,z+Z]);
      if(h>=.2)lip.push([x+X*.76,floor(x+X*.76,z+Z*.72)+h*(.8+.15*Math.sin(a+seed)),z+Z*.72]);
    }
    const red=seed%2?0xc37744:0xb46137,top=seed%3?0xe19b59:0xd2884d;
    for(let i=0;i<6;i++){
      const j=(i+1)%6;
      if(h<.2){
        face(foot[i],crown,foot[j],seed%2?0xc5824d:0xe7ad6d);
        continue;
      }
      face(foot[i],lip[i],lip[j],red);face(foot[i],lip[j],foot[j],red);
      face(lip[i],crown,lip[j],top);
    }
  }
  function scrub(x,z,size,dry=false){
    const y=floor(x,z),base=[x,y-.08,z];
    const blades=dry?7:11;
    for(let i=0;i<blades;i++){
      const a=x+i*2.4,c=Math.cos(a)*size,s=Math.sin(a)*size;
      const reach=dry ? .58-.07*i : .85-.063*i,h=size*(.4+.077*i);
      const width=dry ? .085 : .13;
      const tip=[x+c*reach,y+h,z+s*reach],fold=[x+c*reach*.25,y+h*.62,z+s*reach*.25];
      const left=[x+c*reach*.47-s*width,y+h*.36,z+s*reach*.47+c*width];
      const right=[x+c*reach*.47+s*width,y+h*.36,z+s*reach*.47-c*width];
      if(dry){
        face(base,left,tip,0xd4a347);face(base,tip,right,0xe6bf63);
        face(base,right,left,0x9c6536);face(left,right,tip,0x986132);
        continue;
      }
      face(base,left,fold,0x658546);face(fold,left,tip,0x9aab54);
      face(base,fold,right,0x496639);face(fold,tip,right,0x71883f);
      face(base,right,left,0x4a6337);face(left,right,tip,0x687738);
    }
  }

  // Fan edge, distance fraction, half-width, rise and planting side.
  // Skip the tram and gate throat. Break the line behind the sign.
  for(const [i,t,w,h,plant] of [
    [0,.57,2.2,.81,1],[2,.28,2.6,1.2,-1],[3,.84,1.65,.51,1],[5,.39,1.7,.76,-1],
    [15,.69,2.65,1.1,1],[16,.26,2.3,.86,-1],[16,.84,1.65,.54,1],
    [17,.82,2.1,.96,-1],[18,.14,2.6,1.32,1],[18,.79,1.88,.62,-1],[20,.38,1.9,.82,1]
  ]){
    const [x,z]=fan[i],[X,Z]=fan[(i+1)%fan.length],a=Math.atan2(Z-z,X-x);
    const at=(u,v)=>[x+t*(X-x)+u*Math.cos(a)-v*Math.sin(a),z+t*(Z-z)+u*Math.sin(a)+v*Math.cos(a)];
    stone(...at(0,1.31),w,h,.81,a,i);
    stone(...at(-w*.61,1.51),w*.52,h*.43,.51,a+.08,i+1);
    stone(...at(w*.67,2.24),w*.36,.19,.44,a-.19,i+2);
    scrub(...at(w*.93*plant,2.06),.56+.58*h,i===16&&plant>0);
    if(h>.8)scrub(...at(w*plant*1.22,2.34),.62,true);
    for(let j=0;j<5;j++){
      const r=.12+.09*Math.cos(i+4*j);
      stone(...at(w*Math.sin(i+5*j),2.88+.51*Math.cos(i+j)),r*1.7,r*.64,r,a+j,i+j);
    }
  }
  // Pockets of rabbitbrush and straw between the low benches.
  for(const [u,v,size] of [[58.9,15.1,.48],[62.9,14.8,.71],[69.5,15.63,.59],
    [73,16.74,.81],[74,16.79,.56],[77.6,19.24,.69],[80.8,21.51,.74],[81,22.16,.4]]){
    scrub(...point(u,v),size);
    scrub(...point(u+.29,v-.22),size*.72,true);
  }
  // Silt and chips collect against the outside of each footing.
  for(const [x,z] of posts){
    const side=Math.sign(z-preview.z);
    stone(x+.26*side,z+.31*side,.46,.16,.32,.4,5);
    stone(x+.62*side,z+.44*side,.24,.13,.19,-.5,2);
    if(side>0)scrub(x+.36,z+.45,.55,true);
  }
  for(const side of [-1,1]){
    stone(sx-.42,sz+side*1.21,.34,.13,.21,.16*side,3);
    stone(sx-.74,sz+side*.96,.19,.085,.16,side,4);
  }
  stone(...point(63.6,-6.17),.76,.16,.41,-.64,5);
  stone(...point(64.4,-5.96),.42,.12,.28,.23,3);
  stone(...point(63.4,6.21),.52,.15,.34,-.48,3);
  scrub(...point(63,6.16),.68,true);

  // Scattered chips, almost buried in the wind-scoured flats.
  for(const [x,z,n] of [
    [-71,68,5],[-69,81,7],[-82,69,6],[-69,59,4],[-60,72,4],[-65,66,5],[-63,62,3],
    [-79,61,6],[-58,44,6],[-53,67,3],[-71,39,7],[-90,60,6]
  ])for(let i=0;i<n;i++){
    const r=.15+.096*Math.sin(z+4*i);
    stone(x+Math.sin(z+i*8.7)*1.13,z+.63*Math.cos(x+i*7),r*1.64,r*.34,r*.83,i,i);
  }


  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Uint8BufferAttribute(colours,3,true));
  geo.setIndex(indices);geo.computeVertexNormals();
  const mat=new T.MeshPhongMaterial({vertexColors:true,shininess:5,specular:0x101010});
  const floorMesh=part(parent,geo,mat,0,d.orange.pad.h,0);
  floorMesh.name='Canyon • passage soil';
  floorMesh.castShadow=false;socket(floorMesh,d.mine);
  const spurs=quarry(),west=quarry();
  dryReturn((x,y,z,c)=>spurs.rock([x,y,z],c,1),spurs.I,0,west);
  west.finish(parent,'West rim fallback');
  spurs.finish(parent,'Sunset spurs');
  for(const name of ['Sunset spurs','West rim fallback'])extendReturn(parent.getObjectByName(name),d.canyon);
}

// Short aprons of cross-bedded sandstone. Reuse the escarpment section
// and its rock shader. Keep high relief inside the existing border solids.
// Each interval runs in metres along a single edge of the dry land survey.
function courtBeds(parent,d){
  const batch=quarry(),{fan}=d.canyon,Y=d.orange.pad.h;
  function shelf(i,a,b,h,dip,reach,seed){
    const [x,z]=fan[i],[X,Z]=fan[(i+1)%fan.length];
    const len=Math.hypot(X-x,Z-z),c=(X-x)/len,s=(Z-z)/len;
    const at=(u,y,r)=>[x+c*u-s*r,y,z+s*u+c*r];
    outcrop(batch,at,1,[a,b,Y+h,h+.87,dip,reach],seed);
  }
  // Soda return, rear lane bend and end of the wheel shop.
  shelf(4,.8,7.8,1.58,-1.4,1.88,12);
  shelf(5,.5,5.4,.83,.63,1.84,15);
  shelf(14,1.1,7.7,1.78,1.24,1.92,16);
  shelf(15,.3,4,.55,-.41,1.91,20);
  // Open the courses at the stockades. Never bridge a threshold.
  shelf(16,5.6,12.1,1.81,-1.25,1.18,18);
  shelf(16,20.7,30.2,1.27,.72,1.18,19);
  shelf(17,9.3,18.6,1.62,1.26,1.91,22);
  shelf(18,.3,9.45,1.59,-1.17,1.18,23);
  shelf(18,18.2,27.9,2.19,1.31,1.18,25);
  shelf(19,.1,4.39,1.38,-.85,1.91,21);
  // A continuous battered foot, starting below the sand and curving back
  // into the deposited beds. Survey widths are measured from the collision
  // line. Use shared sections through corners rather than capped segments.
  const C=d.canyon;
  function bank(line){
    let prev,run=0;
    for(let i=1;i<line.length;i++){
      const [x,z,w,h,back]=line[i-1],[X,Z,W,H,B]=line[i];
      const len=Math.hypot(X-x,Z-z),n=Math.ceil(len/.69);
      function normal(j){
        const [x,z]=line[Math.max(0,j-1)],[X,Z]=line[Math.min(line.length-1,j+1)];
        const l=Math.hypot(X-x,Z-z);
        return [(z-Z)/l,(X-x)/l];
      }
      const [a,b]=normal(i-1),[A,D]=normal(i);
      for(let j=prev?1:0;j<=n;j++){
        const t=j/n,q=run+len*t,u=mix(x,X,t),v=mix(z,Z,t);
        const fold=.48+.26*sin(.82*q)+.17*sin(.47*q+u)+.09*cos(2.54*q);
        const lip=mix(w,W,t),depth=mix(back,B,t),rise=mix(h,H,t)*(.74+.53*fold);
        const row=[];
        // Compress the exposed slope to fines where the sandstone
        // pinches out, leaving an irregular sun-worn upper lip.
        for(const [f,k,gain,c] of [[0,-.16,.94,0xcc8854],[.14,.12,.99,0xd89962],
          [.31,.29,.93,0xc0774d],[.4,.57,.88,0xb96945],[.49,.69,1.07,0xda9159],
          [.65,.73,.92,0xc27951],[1,1,.8,0xae603b]]){
          const r=lip-f*(lip+depth)-(.11+.24*f)*fold;
          const px=u+r*mix(a,A,t),pz=v+r*mix(b,D,t);
          const y=C.floorAt(C.along(px,pz),C.across(px,pz));
          row.push(batch.rock([px,y+(k<0?k:rise*k),pz],c,gain+.07*sin(.73*q+f)));
        }
        if(prev)for(let a=1;a<row.length;a++){
          batch.I.push(prev[a-1],row[a-1],prev[a],prev[a],row[a-1],row[a]);
        }
        prev=row;
      }
      run+=len;
    }
  }
  const pier=(u,v,...profile)=>[...C.point(u,v),...profile];
  // The adit pulls away by nearly three metres below the trestle.
  // Carry the upper ledge into that recess, below the sloping braces.
  bank([pier(49.7,16.5,.55,.15,1),pier(52,16.8,1.02,.65,1.6),
    pier(56,17.25,1.21,.38,1.55),pier(60,16.28,1.19,.92,1.4),
    pier(62,15.84,1.23,.55,1.2),[-37,66,1.34,.94,1.5],
    [-40.4,70.7,1.19,.59,2.3],[-42,73,1.09,1.76,4.9],
    [-42.55,77.6,1.24,1.23,4.1],[-43,81,1.15,1.71,3.7],
    [-41.2,84.15,1.16,.63,1.9],[-39,88,1.02,.29,1.1]]);
  // Follow the changes of bearing on the rim. Open ends disappear inside
  // rock. Breaks preserve both passes and the working mine socket.
  const rim=(i,t,w,h)=>{
    const [x,z]=fan[i],[X,Z]=fan[(i+1)%fan.length];
    return [mix(x,X,t),mix(z,Z,t),w,h,.42];
  };
  bank([rim(0,.25,1.64,.23),rim(0,.8,2.27,.85),rim(1,0,2.16,.42),
    rim(1,.57,2.06,.94),rim(2,0,2.21,.32),rim(2,.65,2.08,.65),
    rim(3,0,2.19,.54),rim(4,0,2.23,.79),rim(5,0,2.18,.49),rim(5,.93,1.7,.2)]);
  bank([rim(14,.02,1.78,.17),rim(14,.73,2.21,.69),rim(15,0,2.18,.45),
    rim(15,.74,2.06,.61),rim(16,0,1.35,.52),rim(16,.31,1.39,.26)]);
  bank([rim(16,.64,1.24,.21),rim(16,.89,1.45,.7),rim(17,0,2.11,.54),
    rim(17,.55,2.18,.91),rim(18,0,1.39,.6),rim(18,.29,1.32,.35)]);
  bank([rim(18,.68,1.22,.19),rim(18,.94,1.4,.74),
    rim(19,0,2.12,.51),rim(19,.43,1.98,.22)]);
  batch.finish(parent,'Court • dry shoulders');
}

export function canyonFloor(parent,d,plaza){
  landingFan(parent,d,plaza);
  courtBeds(parent,d);
  canyonRidge(parent,d);
}
