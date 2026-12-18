/* Original WebGL2 models with damped, local elastic deformation and image fallback. */
(() => {
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const vs=`#version 300 es
 precision highp float;
 in vec3 aPos;in vec3 aNormal;in vec3 aColor;
 uniform vec3 uRight,uUp,uCam;
 uniform vec2 uScale,uAngles,uGrab,uPull;uniform float uPulse;
 out vec3 vNormal,vColor,vPosition;
 vec3 rot(vec3 a){
  float c=cos(uAngles.x),s=sin(uAngles.x);a=vec3(c*a.x-s*a.y,s*a.x+c*a.y,a.z);
  c=cos(uAngles.y);s=sin(uAngles.y);return vec3(a.x,c*a.y-s*a.z,s*a.y+c*a.z);
 }
 void main(){
  vec3 p=rot(aPos*.001);
  vec2 screen=vec2(dot(p,uRight)/uScale.x,dot(p,uUp)/uScale.y);
  vec2 d=screen-uGrab;
  float bend=exp(-dot(d,d)*2.15);
  p+=uRight*uScale.x*uPull.x*bend+uUp*uScale.y*uPull.y*bend;
  p+=uRight*dot(p,uRight)*uPulse*.12-uUp*dot(p,uUp)*uPulse*.09;
  vPosition=p;vNormal=normalize(rot(aNormal));vColor=aColor;
  gl_Position=vec4(dot(p,uRight)/uScale.x,dot(p,uUp)/uScale.y,-dot(p,uCam)/20.0,1.);
 }`;
 const fs=`#version 300 es
 precision highp float;
 in vec3 vNormal,vColor,vPosition;uniform vec3 uCam;
 out vec4 outColor;
 void main(){
  vec3 n=normalize(vNormal);if(!gl_FrontFacing)n=-n;
  vec3 k=normalize(vec3(-4.,-5.,8.)),f=normalize(vec3(4.,2.,6.)),r=normalize(vec3(-5.,4.,1.));
  vec3 view=normalize(uCam);vec3 hk=normalize(k+view),hf=normalize(f+view);
  float lambert=max(dot(n,k),0.);float fill=max(dot(n,f),0.);float rim=max(dot(n,r),0.);
  float fres=pow(1.-max(dot(n,view),0.),2.5);
  float sp=pow(max(dot(n,hk),0.),26.)*.48+pow(max(dot(n,hf),0.),54.)*.38;
  vec3 refl=reflect(-view,n);
  float soft=pow(max(dot(refl,normalize(vec3(-.58,-.62,.7))),0.),9.)+.48*pow(max(dot(refl,normalize(vec3(.65,.35,.8))),0.),14.);
  vec3 base=max(vColor,vec3(.004));vec3 col=base*(.40+lambert*.76+fill*.50+rim*.13)+vec3(.78,.90,1.)*(sp+soft*.25+fres*.12);
  col=col/(col+.72);col=pow(col,vec3(1./2.2));outColor=vec4(col,1.);
 }`;
 function makeShader(gl,kind,src){const x=gl.createShader(kind);gl.shaderSource(x,src);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS)){const message=gl.getShaderInfoLog(x);gl.deleteShader(x);throw Error(message||'Shader unavailable')}return x}
 const figures=[...document.querySelectorAll('[data-elastic]')];
 if(!figures.length)return;
 const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
 let active=null,raf=0,play=!reduced.matches,visible=true;
 const models=new Map();
 async function load(key){
  if(models.has(key))return models.get(key);
  const res=await fetch('/mts-v11-'+key+'.mesh.gz');if(!res.ok)throw Error('Mesh unavailable');
  let buf=await res.arrayBuffer();const p=new Uint8Array(buf,0,Math.min(2,buf.byteLength));
  if(p[0]===31&&p[1]===139){if(!('DecompressionStream'in window))throw Error('Decompression unavailable');buf=await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}
  const dv=new DataView(buf),n=dv.getUint32(0,true),num=dv.getUint32(4,true),cam=[dv.getFloat32(8,true),dv.getFloat32(12,true),dv.getFloat32(16,true)],scale=dv.getFloat32(20,true);
  if(!Number.isFinite(scale)||n<3||num<3||num%3||24+n*16+num*4!==buf.byteLength)throw Error('Invalid mesh');
  const data={verts:new Uint8Array(buf,24,n*16),indices:new Uint32Array(buf,24+n*16,num),cam,scale};models.set(key,data);return data;
 }
 let grab=[0,0],pull=[0,0],target=[0,0],v=[0,0],hover=[0,0],angles=[0,0],pulse=0,pulseVelocity=0,drag=null,last=0,clock=0;
 const states=new Map();
 function status(f){const b=f.querySelector('.motion-toggle');b.textContent=play?'Pause motion':'Play motion';b.setAttribute('aria-pressed',String(!play));f.dataset.motion=play?'running':'paused'}
 function reset(){grab=[0,0];pull=[0,0];target=[0,0];v=[0,0];hover=[0,0];angles=[0,0];pulse=0;pulseVelocity=0;drag=null;last=0}
 async function prepare(f){
  if(states.has(f))return states.get(f);
  const stage=f.querySelector('.elastic-stage'),canvas=f.querySelector('canvas'),s={stage,canvas,gl:null,ready:false,loading:true};states.set(f,s);f.dataset.engine='image';
  try{
   const model=await load(f.dataset.elastic);
   const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:false,powerPreference:'low-power'});
   if(!gl)throw Error('WebGL 2 unavailable');
   const vertex=makeShader(gl,gl.VERTEX_SHADER,vs),fragment=makeShader(gl,gl.FRAGMENT_SHADER,fs);
   const prog=gl.createProgram();gl.attachShader(prog,vertex);gl.attachShader(prog,fragment);gl.linkProgram(prog);gl.deleteShader(vertex);gl.deleteShader(fragment);
   if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog)||'3D unavailable');
   gl.useProgram(prog);const vao=gl.createVertexArray();gl.bindVertexArray(vao);
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,model.verts,gl.STATIC_DRAW);
   for(const [name,size,type,normalized,offset] of [['aPos',3,gl.SHORT,false,0],['aNormal',3,gl.BYTE,true,6],['aColor',3,gl.UNSIGNED_BYTE,true,9]]){
     const loc=gl.getAttribLocation(prog,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,type,normalized,16,offset);
   }
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,model.indices,gl.STATIC_DRAW);
   const cam=norm(model.cam),right=norm(cross([0,0,1],cam)),up=norm(cross(cam,right));
   for(const [name,val] of [['uRight',right],['uUp',up],['uCam',cam]])gl.uniform3fv(gl.getUniformLocation(prog,name),val);
   const uniforms=Object.fromEntries(['uScale','uAngles','uGrab','uPull','uPulse'].map(n=>[n,gl.getUniformLocation(prog,n)]));
   gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
   Object.assign(s,{gl,prog,model,uniforms,ready:true});
   canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();s.ready=false;f.classList.remove('webgl-ready');f.dataset.engine='image';wake()});
  }catch(err){f.dataset.engine='image';f.dataset.engineDetail=String(err?.message||'3D initialisation unavailable').slice(0,120)}finally{s.loading=false;wake()}
  return s;
 }
 function draw(f,s){
  if(!s?.ready||!s.gl||s.gl.isContextLost())return false;
  const {gl,canvas,model,uniforms:u}=s;
  const dpr=Math.min(devicePixelRatio||1,1.6),w=Math.round(canvas.clientWidth*dpr),h=Math.round(canvas.clientHeight*dpr);if(w<4||h<4)return false;
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const sx=model.scale*.53*Math.max(1,w/h*.80),sy=sx*h/w;
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(s.prog);
  gl.uniform2f(u.uScale,sx,sy);gl.uniform2fv(u.uAngles,angles);gl.uniform2fv(u.uGrab,grab);gl.uniform2fv(u.uPull,pull);gl.uniform1f(u.uPulse,pulse);
  gl.drawElements(gl.TRIANGLES,model.indices.length,gl.UNSIGNED_INT,0);
  if(gl.isContextLost())return false;
  if(f.dataset.engine!=='webgl'){f.dataset.engine='webgl';f.classList.add('webgl-ready')}
  return true;
 }
 function imageMotion(f){
  const stage=f.querySelector('.elastic-stage'),r=stage.getBoundingClientRect();
  f.style.setProperty('--elastic-x',(pull[0]*r.width*.21)+'px');f.style.setProperty('--elastic-y',(-pull[1]*r.height*.21+Math.sin(clock*.9)*4)+'px');
  f.style.setProperty('--elastic-rx',(angles[1]*45)+'deg');f.style.setProperty('--elastic-ry',(angles[0]*48)+'deg');
  f.style.setProperty('--elastic-sx',String(1+Math.abs(pull[0])*.45+pulse*.12));f.style.setProperty('--elastic-sy',String(1+Math.abs(pull[1])*.40-pulse*.08));
 }
 function wake(){if(!raf&&!document.hidden&&visible&&active)raf=requestAnimationFrame(tick)}
 function tick(t){
  raf=0;if(!active||document.hidden||!visible)return;
  const dt=Math.min(.033,last?(t-last)/1000:1/60);last=t;
  if(play&&!reduced.matches)clock+=dt;
  for(let i=0;i<2;i++){v[i]+=(target[i]-pull[i])*80*dt;v[i]*=Math.exp(-9*dt);pull[i]+=v[i]*dt}
  pulseVelocity+=-pulse*68*dt;pulseVelocity*=Math.exp(-7.5*dt);pulse+=pulseVelocity*dt;
  const idle=play&&!reduced.matches;
  const desired=[hover[0]*.22+(idle?Math.sin(clock*.72)*.16:0),hover[1]*.19+(idle?Math.sin(clock*.92+.5)*.10:0)];
  for(let i=0;i<2;i++)angles[i]+=(desired[i]-angles[i])*Math.min(1,dt*7.4);
  if(!draw(active,states.get(active)))imageMotion(active);
  active.dataset.elasticAmount=Math.hypot(...pull,pulse).toFixed(3);
  const changing=drag||Math.abs(pulse)+Math.abs(pulseVelocity)+Math.hypot(...pull,...v,...target)>0.002||Math.abs(desired[0]-angles[0])+Math.abs(desired[1]-angles[1])>.003;
  if(idle||changing)wake();else last=0;
 }
 function show(){
  const f=figures.find(f=>!f.closest('[data-slide]').hidden);if(!f)return;
  if(active!==f){if(active)active.dataset.dragging='false';active=f;reset();status(f);prepare(f)}
  wake()
 }
 function point(stage,e){const r=stage.getBoundingClientRect();return [clamp((e.clientX-r.left)/r.width*2-1,-1.2,1.2),clamp(1-(e.clientY-r.top)/r.height*2,-1.2,1.2)]}
 function release(f,e){
   if(!drag||drag.id!==e.pointerId)return;
   if(!drag.moved&&!reduced.matches){pulseVelocity+=2.1;target=[0,0]}
   f.dataset.dragging='false';drag=null;target=[0,0];wake()
 }
 for(const f of figures){
  status(f);const stage=f.querySelector('.elastic-stage'),btn=f.querySelector('.motion-toggle');
  btn.addEventListener('click',()=>{play=!play;for(const el of figures)status(el);wake()});
  stage.addEventListener('pointerenter',e=>{if(active===f&&e.pointerType!=='touch'&&!reduced.matches){hover=point(stage,e);wake()}});
  stage.addEventListener('pointermove',e=>{
   if(active!==f||reduced.matches)return;const p=point(stage,e);
   if(drag&&e.pointerId===drag.id){target=[clamp((p[0]-drag.from[0])*.95,-.52,.52),clamp((p[1]-drag.from[1])*.95,-.52,.52)];if(Math.hypot(...target)>.025)drag.moved=true}
   else if(e.pointerType!=='touch')hover=p;
   wake()
  });
  stage.addEventListener('pointerleave',()=>{if(active===f){hover=[0,0];wake()}});
  stage.addEventListener('pointerdown',e=>{if(active!==f||reduced.matches||e.button!==0&&e.pointerType==='mouse')return;grab=point(stage,e);drag={id:e.pointerId,from:grab.slice(),moved:false};target=[0,0];stage.setPointerCapture(e.pointerId);f.dataset.dragging='true';wake()});
  stage.addEventListener('pointerup',e=>release(f,e));stage.addEventListener('pointercancel',e=>release(f,e));stage.addEventListener('lostpointercapture',e=>release(f,e));
  stage.addEventListener('keydown',e=>{
   if(active!==f||![' ','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;
   e.preventDefault();if(reduced.matches)return;
   grab=[0,0];if(e.key===' '){pulseVelocity+=2.1}
   else if(e.key==='Home'){reset()}else{const m={ArrowLeft:[-.34,0],ArrowRight:[.34,0],ArrowUp:[0,.34],ArrowDown:[0,-.34]}[e.key];v[0]+=m[0]*16;v[1]+=m[1]*16}
   wake()
  });
 }
 if('IntersectionObserver'in window){new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible){last=0;wake()}},{threshold:.02}).observe(document.querySelector('.home-hero'))}
 document.addEventListener('visibilitychange',()=>{last=0;wake()});window.addEventListener('resize',wake);window.addEventListener('mts-slide-change',show);
 reduced.addEventListener('change',()=>{play=!reduced.matches;reset();figures.forEach(status);wake()});
 show();
})();
