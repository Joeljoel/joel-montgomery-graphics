import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';

// One shared presentation clock drives the hinged outlet and the falling water.
// Opening begins before Joelbot reaches the vertical nozzle. Closing follows the
// actual ejection, never a camera cue. The later crawler tear-off wins as before.
export function outletMotion(works){
  const ride=works.pipe?.age,close=works.outletCloseAge??Infinity;
  if(works.breach.capOff)return {open:1,front:1,tail:0};
  if(ride!=null)return {
    open:T.MathUtils.smoothstep(ride,1.76,2.15),
    front:T.MathUtils.smoothstep(ride,1.91,2.30),tail:0
  };
  if(Number.isFinite(close)){
    const drain=Math.max(0,close-.55);
    return {open:1-T.MathUtils.smoothstep(close,.42,.98),front:1,
      tail:Math.min(1,(6.3*drain+4.9*drain*drain)/5.2)};
  }
  return {open:0,front:0,tail:1};
}
// One continuous stream, measured from the intake waterline to the nozzle.
export function transferCurrent(room,curve,works,player,nozzle,rim,shell,elbowBand,feedCore,feedLength){
  const length=curve.getLength(),head=curve.getPointAt(0),end=curve.getPointAt(1);
  const x=head.x,z=head.z,level=head.y;
  const surfaces=[];
  function field(g,kind,coords){
    const {uv}=g.attributes,values=new Float32Array(uv.count*3);
    for(let i=0;i<uv.count;i++){
      const [distance,angle]=coords(uv.getX(i),uv.getY(i));
      values.set([distance,angle,kind],3*i);
    }
    g.setAttribute('stream',new T.BufferAttribute(values,3));
    surfaces.push(g);
  }
  field(new T.TubeGeometry(curve,192,1.2,32,false),0,(u,v)=>[u*length,v]);
  // The service feed shares the moving film and its powered / cutaway state.
  field(feedCore,0,(u,v)=>[level-26.92-(1-u)*feedLength,v]);
  const surface=new T.CircleGeometry(1.2,32);
  field(surface.rotateX(-Math.PI/2).translate(x,level,z),3,(u,v)=>[u*2-1,v*2-1]);
  const height=end.y-20.015;
  const fall=new T.CylinderGeometry(1.17,1.03,height,32,24,true);
  field(fall.translate(end.x,end.y-height/2,end.z),2,(u,v)=>[length+height*(1-v),u]);
  const geometry=mergeGeometries(surfaces);
  const beforeFall=geometry.index.count-fall.index.count;
  for(const g of surfaces)g.dispose();
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{flowFront:{value:0},flowTail:{value:height},tubeClipEnd:{value:length-.85},fallHeight:{value:height},seconds:{value:0},exitAt:{value:length},occupant:{value:new T.Vector3()}},
    vertexShader:`
      attribute vec3 stream;
      varying vec3 flow,N,V,p;
      uniform float seconds,exitAt;
      void main(){
        flow=stream;
        vec3 point=position;
        if(stream.z==2.){
          float a=stream.y*6.283185, d=stream.x-exitAt;
          point+=normal*smoothstep(.7,1.8,d)*(.06*sin(7.*a+2.*d-seconds*9.)+.035*sin(11.*a-3.*d+seconds*16.)-.18*sin(.73*d));
        }
        p=(modelMatrix*vec4(point,1.)).xyz;
        N=normalMatrix*normal;
        vec4 view=modelViewMatrix*vec4(point,1.);
        V=-view.xyz;gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      uniform float flowFront,flowTail,fallHeight,tubeClipEnd;
      varying vec3 flow,N,V,p;
      uniform vec3 occupant;
      // Stagger entrained glints in axial cells. Ten integral columns wrap
      // the tube without leaving a seam at the Frenet normal.
      float bubbles(vec2 uv){
        vec2 tile=floor(uv);
        tile.y=mod(tile.y,10.);
        float h=fract(sin(dot(tile,vec2(31.53,75.19)))*4365.72);
        vec2 p=fract(uv)-vec2(.24+.5*h,.24+.5*fract(71.*h));
        float r=length(p*vec2(.78,1.0));
        return (1.-smoothstep(.018+.067*h,.044+.09*h,r))*smoothstep(.39,.82,h);
      }
      uniform float seconds,exitAt;
      void main(){
        float s=flow.x,a=flow.y*6.283185,mode=flow.z;
        // The last vertical section of the transparent bore must stop
        // above the solid lid while closed, not draw through its underside.
        if(mode<.5 && s>tubeClipEnd)discard;
        float t=seconds,edge=1.-abs(dot(normalize(N),normalize(V)));
        float jet=step(1.5,mode)*(1.-step(2.5,mode));
        if(mode>2.5){
          float r=length(flow.xy);
          a=atan(flow.y,flow.x)-.64*t;
          s=-r*3.5+3.6*t;
          edge=smoothstep(.79,1.,r);
        }
        float q=s-t*4.65;
        float arc=a+.12*sin(1.5*q+3.*a)+.08*sin(2.*q-4.*a);
        float ridge=.5+.5*sin(arc*8.+.86*q+.65*sin(q*2.2-arc*5.));
        float glint=.5+.5*sin(17.*arc-.75*q+sin(2.7*q+5.*arc));
        float ripple=.5+.5*sin(2.4*q+1.3*sin(5.*a+.76*q)+2.*arc);
        float foam=pow(ridge,5.)*(.16+.62*ripple)+pow(glint,9.)*(.08+.45*ripple);
        foam*=.38+.36*jet;
        float speck=bubbles(vec2(.93*q,10.*flow.y+.065*sin(3.*q)));
        if(mode<2.5)foam+=speck*(1.-smoothstep(17.,44.,length(V)))*.87;
        foam+=jet*smoothstep(4.68,5.2,s-exitAt)*(.32+.63*glint);
        vec3 body=mix(vec3(.006,.24,.43),vec3(.015,.72,.82),.21+.27*ridge+.22*ripple+.27*edge);
        vec3 col=mix(body,vec3(.74,1.,1.),min(1.,foam+edge*edge*.43));
        float alpha=.46+.28*edge+.26*foam;
        // Keep the real avatar legible through the front of the water column.
        alpha*=mix(.22,1.,smoothstep(1.4,2.75,distance(occupant,p)));
        // Looking down the elbow from inside, only the back of the film
        // is visible. Keep that layer faint and local to the camera.
        if(!gl_FrontFacing)alpha*=.46*(1.-smoothstep(1.,5.,length(V)));
        if(jet>.5){
          float d=s-exitAt;
          // The remaining water is carried downward. Break the retreating
          // upper boundary into small uneven wisps, not a whole-column fade.
          float breakup=.095*sin(13.*a-8.*t)+.055*sin(27.*a+6.*t);
          if(flowFront<=.001||flowTail>=fallHeight-.001)discard;
          if(flowTail>.001)alpha*=smoothstep(flowTail-.02,flowTail+.18,d+breakup);
          if(flowFront<fallHeight-.001)alpha*=1.-smoothstep(flowFront-.15,flowFront+.04,d+breakup);
          if(alpha<.008)discard;
        }
        gl_FragColor=vec4(col,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const current=new T.Mesh(geometry,material);
  current.name='Transfer current';current.renderOrder=2;
  room.add(current);
  // Transparent near the ejection sightline only, with a clear lip above
  // the steel grate. The camera and the discharge path stay untouched.
  for(const m of [nozzle,rim,elbowBand]){
    m.material=m.material.clone();m.material.transparent=true;
    m.material.depthWrite=false;m.renderOrder=3;
  }
  const focus=material.uniforms.occupant.value;
  return (cut,time,powered)=>{
    const opening=cut?.hall!=null;
    current.visible=opening?cut.power>.5:powered&&works.tripped;
    const motion=outletMotion(works);
    material.uniforms.flowFront.value=height*(opening?1:motion.front);
    material.uniforms.flowTail.value=height*(opening?0:motion.tail);
    // Only the trailing mode-2 column is fully discarded at these exact endpoints.
    const dry=!opening&&(motion.front===0||motion.tail===1);
    geometry.setDrawRange(0,dry?beforeFall:Infinity);
    material.uniforms.tubeClipEnd.value=length-(opening?0:.85*(1-motion.open));
    material.uniforms.seconds.value=opening?cut.hall:time;
    const t=works.pipe?.age||0;
    shell.opacity=.21-.14*T.MathUtils.smoothstep(t,0,.2);
    const turn=T.MathUtils.smoothstep(t,1.95,2.06)*(1-T.MathUtils.smoothstep(t,2.19,2.34));
    elbowBand.material.opacity=1-.9*turn;
    elbowBand.material.depthWrite=!turn;
    focus.set(player.x,player.y+.65,player.z);
    const d=works.drain;
    const fading=1-T.MathUtils.smoothstep(Math.hypot(player.x-d.x,player.z-d.z),1.05,2.45);
    const drop=fading*T.MathUtils.smoothstep(player.y,20.35,22.3)*(1-T.MathUtils.smoothstep(player.y,25.7,27));
    nozzle.material.depthWrite=rim.material.depthWrite=drop===0;
    nozzle.material.opacity=1-.88*drop;rim.material.opacity=1-.74*drop;
  };
}
