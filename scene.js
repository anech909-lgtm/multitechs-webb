/* Multi Techs Solutions — interactive technology journey. Native WebGL, no CDN. */
(() => {
  'use strict';
  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;
  const host = canvas.closest('.hero-art');
  const toggle = document.getElementById('motion-toggle');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fallback = () => {
    host.classList.remove('has-webgl');
    canvas.hidden = true;
    host.querySelector('.art-controls').hidden = true;
    host.querySelector('.scene-chips').hidden = true;
  };
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false, powerPreference: 'low-power' });
  if (!gl) { fallback(); return; }
  try {
    const vertexSource = `
      precision highp float;
      attribute vec3 aPosition;
      attribute vec3 aNormal;
      uniform mat4 uProjection;
      uniform vec3 uAngles;
      uniform vec3 uOffset;
      uniform float uScale;
      varying vec3 vNormal;
      varying vec3 vPosition;
      varying vec3 vLocal;
      void main() {
        vec3 c=cos(uAngles), s=sin(uAngles);
        mat3 rx=mat3(1.,0.,0., 0.,c.x,s.x, 0.,-s.x,c.x);
        mat3 ry=mat3(c.y,0.,-s.y, 0.,1.,0., s.y,0.,c.y);
        mat3 rz=mat3(c.z,s.z,0., -s.z,c.z,0., 0.,0.,1.);
        mat3 rotation=rz*ry*rx;
        vec3 p=rotation*(aPosition+uOffset)*uScale;
        p.z-=7.2;
        vPosition=p;
        vNormal=rotation*aNormal;
        vLocal=aPosition+uOffset;
        gl_Position=uProjection*vec4(p,1.);
      }
    `;
    const fragmentSource = `
      precision highp float;
      varying vec3 vNormal;
      varying vec3 vPosition;
      varying vec3 vLocal;
      uniform vec3 uTint;
      uniform float uEmission;
      uniform float uAlpha;
      void main() {
        vec3 n=normalize(vNormal);
        vec3 v=normalize(-vPosition);
        vec3 r=reflect(-v,n);
        float fresnel=pow(1.-abs(dot(n,v)),3.);
        vec3 color=vec3(.028,.025,.038);
        float teal=pow(max(dot(r,normalize(vec3(-1.,.22,.65))),0.),7.);
        float cyan=pow(max(dot(r,normalize(vec3(.9,-.42,.5))),0.),9.);
        float silver=pow(max(dot(r,normalize(vec3(-.25,.85,.9))),0.),14.);
        float strip=exp(-pow((r.x+.38)/.13,2.))*smoothstep(-.25,.45,r.y);
        float cyanStrip=exp(-pow((r.y+.63)/.06,2.))*smoothstep(-.25,.6,r.x);
        float violetStrip=exp(-pow((r.x+.72)/.05,2.))*smoothstep(-.6,.1,r.y);
        color+=teal*vec3(.05,1.05,1.2);
        color+=cyan*vec3(.02,.9,1.4);
        color+=silver*vec3(2.,1.9,2.1);
        color+=strip*vec3(1.7,1.3,1.7);
        color+=cyanStrip*vec3(.3,1.8,2.4);
        color+=violetStrip*vec3(.42,.52,1.2);
        color+=fresnel*vec3(.25,.16,.3);
        color+=pow(max(dot(n,normalize(vec3(-.4,.8,1.))),0.),3.)*vec3(.09,.07,.1);
        color*=uTint;
        color=mix(color,uTint*2.4,uEmission);
        vec3 mapped=pow(color/(vec3(1.)+color),vec3(.4545));
        gl_FragColor=vec4(mapped,uAlpha);
      }
    `;
    const shader = (type, source) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, source); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('3D shader unavailable');
      return s;
    };
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, vertexSource));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragmentSource));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('3D program unavailable');
    gl.useProgram(program);
    const position = gl.getAttribLocation(program, 'aPosition');
    const normal = gl.getAttribLocation(program, 'aNormal');
    const locations = {};
    ['uProjection','uAngles','uScale','uOffset','uTint','uEmission','uAlpha'].forEach(name => { locations[name]=gl.getUniformLocation(program,name); });
    const normalize = a => { const l=Math.hypot(...a)||1; return a.map(x=>x/l); };
    const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const mesh = (vertices, normals, indices) => {
      const buffer = (target, data) => {
        const b=gl.createBuffer(); gl.bindBuffer(target,b); gl.bufferData(target,data,gl.STATIC_DRAW); return b;
      };
      return {p:buffer(gl.ARRAY_BUFFER,new Float32Array(vertices)),n:buffer(gl.ARRAY_BUFFER,new Float32Array(normals)),i:buffer(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices)),count:indices.length};
    };
    // Stable Frenet-style tube, including open paths; all meshes stay within Uint16 limits.
    const tube = (curve, radius, segments=160, sides=16, reference=[0,0,1]) => {
      const vertices=[], normals=[], indices=[];
      for(let i=0;i<=segments;i++) {
        const t=i/segments;
        const p=curve(t), next=curve(Math.min(t+.0001,1)), prev=curve(Math.max(t-.0001,0));
        const tangent=normalize(next.map((x,j)=>x-prev[j]));
        const side=normalize(cross(tangent,reference));
        const up=normalize(cross(side,tangent));
        for(let j=0;j<=sides;j++) {
          const a=j/sides*Math.PI*2;
          const n=up.map((x,k)=>x*Math.cos(a)+side[k]*Math.sin(a));
          vertices.push(...p.map((x,k)=>x+n[k]*radius)); normals.push(...n);
          if(i<segments&&j<sides) {
            const b=i*(sides+1)+j;
            indices.push(b,b+sides+1,b+1,b+1,b+sides+1,b+sides+2);
          }
        }
      }
      return mesh(vertices,normals,indices);
    };
    // A rounded rectangle, sampled by perimeter length for even highlights.
    const roundedRect = (t,w,h,r,z) => {
      const horizontal=2*(w-r), vertical=2*(h-r), arc=Math.PI*r/2;
      const lengths=[horizontal,arc,vertical,arc,horizontal,arc,vertical,arc];
      let distance=t*lengths.reduce((a,b)=>a+b,0), segment=0;
      while(segment<7&&distance>lengths[segment])distance-=lengths[segment++];
      const f=distance/lengths[segment]; let x,y,a;
      if(segment===0){x=-w+r+f*horizontal;y=h;}
      else if(segment===1){a=Math.PI/2-f*Math.PI/2;x=w-r+r*Math.cos(a);y=h-r+r*Math.sin(a);}
      else if(segment===2){x=w;y=h-r-f*vertical;}
      else if(segment===3){a=-f*Math.PI/2;x=w-r+r*Math.cos(a);y=-h+r+r*Math.sin(a);}
      else if(segment===4){x=w-r-f*horizontal;y=-h;}
      else if(segment===5){a=-Math.PI/2-f*Math.PI/2;x=-w+r+r*Math.cos(a);y=-h+r+r*Math.sin(a);}
      else if(segment===6){x=-w;y=-h+r+f*vertical;}
      else {a=Math.PI-f*Math.PI/2;x=-w+r+r*Math.cos(a);y=h-r+r*Math.sin(a);}
      return [x,y,z];
    };
    const panel = z => {
      const p=[0,0,z],n=[0,0,1],indices=[];
      for(let i=0;i<=96;i++) {
        p.push(...roundedRect(i/96,.83,1.08,.22,z));n.push(0,0,1);
        if(i<96)indices.push(0,i+1,i+2);
      }
      return mesh(p,n,indices);
    };
    const frames=Array.from({length:5},(_,i)=>{
      const z=(i-2)*.76;
      return {
        body:tube(t=>roundedRect(t,.94,1.2,.26,z),.092,160,16),
        back:tube(t=>roundedRect(t,.94,1.2,.26,z-.115),.052,160,12),
        light:tube(t=>roundedRect(t,.84,1.1,.23,z+.065),.018,160,8),
        glass:panel(z),
        z
      };
    });
    const route = t => [Math.sin(t*Math.PI*2)*.27,Math.cos(t*Math.PI*2)*.16,(t-.5)*4.5];
    const rail = tube(route,.035,200,12,[0,1,0]);
    const secondRail = tube(t=>{const p=route(t);return [p[0]-.04,p[1]-.17,p[2]];},.012,200,8,[0,1,0]);
    const bead=tube(t=>{const a=t*Math.PI*2;return [.07*Math.cos(a),.07*Math.sin(a),0];},.038,32,10);
    const teal=[.21,.78,.85], violet=[.45,.53,.84], silver=[1,.94,1];
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
    const draw=(object,angles,scale,tint=silver,emission=0,alpha=1,offset=[0,0,0])=>{
      gl.bindBuffer(gl.ARRAY_BUFFER,object.p);gl.vertexAttribPointer(position,3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(position);
      gl.bindBuffer(gl.ARRAY_BUFFER,object.n);gl.vertexAttribPointer(normal,3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(normal);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,object.i);
      gl.uniform3fv(locations.uAngles,angles);gl.uniform1f(locations.uScale,scale);gl.uniform3fv(locations.uOffset,offset);
      gl.uniform3fv(locations.uTint,tint);gl.uniform1f(locations.uEmission,emission);gl.uniform1f(locations.uAlpha,alpha);
      gl.drawElements(gl.TRIANGLES,object.count,gl.UNSIGNED_SHORT,0);
    };
    let yaw=-.7,pitch=.22,roll=-.23,paused=reduced.matches,visible=true,dragging=false;
    let lastX=0,lastY=0,lastTime=0,frame=0,dirty=true,lost=false,timePassed=0,scroll=0,scale=1,active=0;
    const updateButton=()=>{
      toggle.textContent=paused?'▷':'Ⅱ';
      toggle.setAttribute('aria-label',paused?'Play 3D motion':'Pause 3D motion');
      toggle.setAttribute('aria-pressed',String(paused));
    };
    const resize=()=>{
      const bounds=canvas.getBoundingClientRect();
      if(!bounds.width||!bounds.height)return;
      const dpr=Math.min(window.devicePixelRatio||1,1.75);
      canvas.width=Math.round(bounds.width*dpr);canvas.height=Math.round(bounds.height*dpr);
      gl.viewport(0,0,canvas.width,canvas.height);
      const aspect=canvas.width/canvas.height;
      scale=Math.min(1.12,aspect*1.18);
      const f=1/Math.tan(38*Math.PI/360), near=.1, far=30;
      gl.uniformMatrix4fv(locations.uProjection,false,new Float32Array([f/aspect,0,0,0, 0,f,0,0, 0,0,(far+near)/(near-far),-1, 0,0,2*far*near/(near-far),0]));
      dirty=true;request();
    };
    function request(){if(!frame&&visible&&!document.hidden&&!lost)frame=requestAnimationFrame(render);}
    function render(time){
      frame=0;
      const delta=Math.min((time-lastTime)||16,40);lastTime=time;
      if(!paused&&!dragging){timePassed+=delta*.001;dirty=true;}
      if(dirty){
        const motion=paused?0:Math.sin(timePassed*.38)*.065;
        const angles=[pitch+motion*.4,yaw+motion+scroll*.18,roll+scroll*.06];
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        frames.forEach((f,i)=>{
          draw(f.back,angles,scale,[.6,.6,.75]);
          draw(f.body,angles,scale,i===active?[1.15,.75,.98]:silver);
          draw(f.light,angles,scale,i===active?teal:violet,i===active?1:.42);
        });
        draw(rail,angles,scale,teal,.75);
        draw(secondRail,angles,scale,violet,.8);
        for(let i=0;i<3;i++)draw(bead,angles,scale,[.6,.95,1],1,1,route((timePassed*.075+i/3)%1));
        // Transparent faces are depth-sorted after opaque geometry.
        gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
        const glassOrder=Math.cos(angles[0])*Math.cos(angles[1])>=0?frames:[...frames].reverse();
        glassOrder.forEach((f)=>draw(f.glass,angles,scale,[.32,.45,.6],.15,.065));
        gl.depthMask(true);gl.disable(gl.BLEND);
        dirty=false;
      }
      if(!paused&&!dragging)request();
    }
    toggle.addEventListener('click',()=>{paused=!paused;dirty=true;updateButton();request();});
    reduced.addEventListener?.('change',event=>{paused=event.matches;scroll=0;dirty=true;updateButton();request();});
    document.addEventListener('mts:stage',event=>{
      const stage=Number(event.detail);
      if(Number.isInteger(stage)&&stage>=0&&stage<frames.length){active=stage;dirty=true;request();}
    });
    canvas.addEventListener('pointerdown',event=>{
      if(event.pointerType==='mouse'&&event.button!==0)return;
      dragging=true;lastX=event.clientX;lastY=event.clientY;canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove',event=>{
      if(!dragging)return;
      yaw+=(event.clientX-lastX)*.006;
      pitch=Math.max(-1.2,Math.min(1.2,pitch+(event.clientY-lastY)*.004));
      lastX=event.clientX;lastY=event.clientY;dirty=true;request();
    });
    const endDrag=()=>{dragging=false;request();};
    canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag);canvas.addEventListener('lostpointercapture',endDrag);
    canvas.addEventListener('keydown',event=>{
      const directions={ArrowLeft:[-.13,0],ArrowRight:[.13,0],ArrowUp:[0,-.13],ArrowDown:[0,.13]};
      if(directions[event.key]){
        event.preventDefault();yaw+=directions[event.key][0];pitch=Math.max(-1.2,Math.min(1.2,pitch+directions[event.key][1]));dirty=true;request();
      }
      if(event.key===' '){event.preventDefault();paused=!paused;dirty=true;updateButton();request();}
      if(event.key==='Home'){event.preventDefault();yaw=-.7;pitch=.22;roll=-.23;dirty=true;request();}
    });
    window.addEventListener('scroll',()=>{
      if(reduced.matches||paused||!visible)return;
      scroll=Math.min(1,Math.max(0,-host.getBoundingClientRect().top/window.innerHeight));dirty=true;request();
    },{passive:true});
    if('ResizeObserver' in window)new ResizeObserver(resize).observe(canvas);else window.addEventListener('resize',resize);
    if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
      visible=entries[0].isIntersecting;
      if(visible){lastTime=0;request();}else{cancelAnimationFrame(frame);frame=0;}
    },{threshold:0}).observe(host);
    document.addEventListener('visibilitychange',()=>{
      if(!document.hidden){lastTime=0;request();}else{cancelAnimationFrame(frame);frame=0;}
    });
    canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();lost=true;cancelAnimationFrame(frame);fallback();});
    host.classList.add('has-webgl');updateButton();resize();request();
  } catch {
    // The supplied custom artwork remains visible when 3D cannot initialize.
    fallback();
  }
})();
