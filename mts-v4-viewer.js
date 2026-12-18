/* Original geometry viewer. No third-party scripts or network endpoints beyond the site's own mesh assets. */
(() => {
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const vs=`#version 300 es
 precision highp float;
 in vec3 aPos;in vec3 aNormal;in vec3 aColor;
 uniform vec3 uRight,uUp,uCam;
 uniform vec2 uScale,uAngles;
 out vec3 vNormal,vColor,vPosition;
 vec3 rot(vec3 a){
  float c=cos(uAngles.x),s=sin(uAngles.x);a=vec3(c*a.x-s*a.y,s*a.x+c*a.y,a.z);
  c=cos(uAngles.y);s=sin(uAngles.y);return vec3(a.x,c*a.y-s*a.z,s*a.y+c*a.z);
 }
 void main(){
  vec3 p=rot(aPos*.001);vPosition=p;vNormal=normalize(rot(aNormal));vColor=aColor;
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
 const models=new Map();
 async function load(key,signal){
  if(models.has(key))return models.get(key);
  if(!('DecompressionStream' in window))throw Error('This browser cannot open the model');
  const res=await fetch('/sculptures/'+key+'.mesh.gz',{signal});if(!res.ok)throw Error('Model unavailable');
  let raw=await res.arrayBuffer();const prefix=new Uint8Array(raw,0,Math.min(2,raw.byteLength));
  const buf=prefix[0]===0x1f&&prefix[1]===0x8b?await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():raw;
  const dv=new DataView(buf);const n=dv.getUint32(0,true),num=dv.getUint32(4,true),cam=[dv.getFloat32(8,true),dv.getFloat32(12,true),dv.getFloat32(16,true)],scale=dv.getFloat32(20,true);
  if(!Number.isFinite(scale)||n<3||num<3||num%3||24+n*16+num*4!==buf.byteLength)throw Error('Invalid model data');
  const data={verts:new Uint8Array(buf,24,n*16),indices:new Uint32Array(buf,24+n*16,num),cam,scale};models.set(key,data);return data;
 }
 let active=null;
 function dispose(){if(!active)return;active.close()}
 async function mount(f,button){
  if(active&&active.figure===f){dispose();return}
  dispose();
  const stage=f.querySelector('.sculpture-stage'), status=f.querySelector('.viewer-status');
  const controller=new AbortController();let visibility=()=>{},alive=true,gl=null,program=null,canvas=null,raf=0,visible=true,playing=!reduced.matches,rotation=0,tilt=0,previous=0,drag=null,resizeObserver=null,intersection=null;
  const ui=document.createElement('div');ui.className='viewer-controls';ui.hidden=true;
  const play=document.createElement('button'), reset=document.createElement('button');play.type=reset.type='button';play.className='rotate-play';reset.className='rotate-reset';play.textContent=playing?'Pause rotation':'Rotate';reset.textContent='Reset view';ui.append(play,reset);stage.append(ui);
  function close(){
   alive=false;controller.abort();cancelAnimationFrame(raf);resizeObserver?.disconnect();intersection?.disconnect();document.removeEventListener('visibilitychange',visibility);
   if(gl){if(program)gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext()}
   canvas?.remove();ui.remove();f.classList.remove('viewer-active');button.disabled=false;button.textContent='Explore in 3D';button.setAttribute('aria-expanded','false');status.textContent='';if(active?.figure===f)active=null;
  }
  active={figure:f,close};
  button.disabled=true;button.textContent='Loading 3D…';status.textContent='Loading original 3D geometry.';
  try{
   const data=await load(f.dataset.sculpture,controller.signal);if(!alive)return;
   canvas=document.createElement('canvas');canvas.className='model-canvas';canvas.tabIndex=0;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Interactive 3D sculpture. Drag or use arrow keys to rotate.');stage.append(canvas);
   gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:false});
   if(!gl)throw Error('WebGL 2 is unavailable on this device');
   let v=makeShader(gl,gl.VERTEX_SHADER,vs),p=makeShader(gl,gl.FRAGMENT_SHADER,fs);program=gl.createProgram();gl.attachShader(program,v);gl.attachShader(program,p);gl.linkProgram(program);gl.deleteShader(v);gl.deleteShader(p);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('The 3D view could not start');
   gl.useProgram(program);
   const vao=gl.createVertexArray();gl.bindVertexArray(vao);
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,data.verts,gl.STATIC_DRAW);
   for(const [name,size,type,normalized,offset] of [['aPos',3,gl.SHORT,false,0],['aNormal',3,gl.BYTE,true,6],['aColor',3,gl.UNSIGNED_BYTE,true,9]]){
    const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,type,normalized,16,offset);
   }
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data.indices,gl.STATIC_DRAW);
   const cam=norm(data.cam),right=norm(cross([0,0,1],cam)),up=norm(cross(cam,right));
   for(const [name,val] of [['uRight',right],['uUp',up],['uCam',cam]])gl.uniform3fv(gl.getUniformLocation(program,name),val);
   const ang=gl.getUniformLocation(program,'uAngles'),scale=gl.getUniformLocation(program,'uScale');
   gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
   function draw(){
    if(!alive||!gl||gl.isContextLost())return;
    const dpr=Math.min(devicePixelRatio||1,1.7),w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const sx=data.scale*.5,sy=sx*h/w;
    gl.uniform2f(scale,sx,sy);gl.uniform2f(ang,rotation,tilt);gl.drawElements(gl.TRIANGLES,data.indices.length,gl.UNSIGNED_INT,0);
   }
   const loop=t=>{raf=0;if(!alive)return;if(playing&&visible&&!document.hidden&&!reduced.matches){if(previous)rotation+=(Math.min(t-previous,40))*0.00012;previous=t;draw();raf=requestAnimationFrame(loop)}else previous=0};
   const start=()=>{if(!raf&&playing&&visible&&!document.hidden&&!reduced.matches)raf=requestAnimationFrame(loop)};
   function stop(){cancelAnimationFrame(raf);raf=0;previous=0}
   function paint(){play.textContent=playing?'Pause rotation':'Rotate';play.setAttribute('aria-pressed',String(playing))}
   play.onclick=()=>{playing=!playing;paint();if(playing)start();else stop()};
   reset.onclick=()=>{rotation=tilt=0;draw()};
   canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);playing=false;stop();paint();canvas.classList.add('dragging')});
   canvas.addEventListener('pointermove',e=>{if(!drag)return;rotation+=(e.clientX-drag.x)*.008;tilt=Math.min(.78,Math.max(-.78,tilt+(e.clientY-drag.y)*.005));drag={x:e.clientX,y:e.clientY};draw()});
   const end=()=>{drag=null;canvas.classList.remove('dragging')};canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
   canvas.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();playing=false;stop();paint();if(e.key==='ArrowLeft')rotation-=.17;if(e.key==='ArrowRight')rotation+=.17;if(e.key==='ArrowUp')tilt=Math.max(-.78,tilt-.12);if(e.key==='ArrowDown')tilt=Math.min(.78,tilt+.12);draw()});
   canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!alive)return;close();status.textContent='The device paused the 3D view. The rendered artwork remains available.'});
   if('ResizeObserver' in window){resizeObserver=new ResizeObserver(draw);resizeObserver.observe(stage)}
   if('IntersectionObserver' in window){intersection=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible){draw();start()}else stop()});intersection.observe(stage)}
   if(!alive)return;f.classList.add('viewer-active');ui.hidden=false;button.textContent='Close 3D view';button.disabled=false;button.setAttribute('aria-expanded','true');status.textContent='Interactive 3D view. Drag or use arrow keys to rotate.';
   paint();draw();start();visibility=()=>{if(document.hidden)stop();else{draw();start()}};document.addEventListener('visibilitychange',visibility);
  }catch(err){if(alive){close();status.textContent='The interactive view is unavailable on this device; the rendered artwork is still visible.'}}
 }
 window.addEventListener('mts-slide-change',()=>dispose());reduced.addEventListener('change',()=>{if(reduced.matches)dispose()});
 document.querySelectorAll('.view-3d').forEach(b=>b.addEventListener('click',()=>mount(b.closest('.sculpture'),b)));
})();
