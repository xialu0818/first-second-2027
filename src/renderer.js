'use strict';
async function createScene(canvas,progress){
 const image=async name=>{
   const im=new Image();im.src=name;await im.decode();return im;
 };
 const [face,digits]=await Promise.all([image(window.localDial?.[0]||"assets/enamel.webp"),image(window.localDial?.[1]||"assets/numbers.png")]);
 progress(32);
 const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
 if(!gl) return simpleScene(canvas,face);
 const data=makeCosmos();
 const gpu={},buffers={};
 for(const [key,pair] of Object.entries(programs)){
   const p=gl.createProgram();
   pair.forEach((src,i)=>{
     const sh=gl.createShader(i?gl.FRAGMENT_SHADER:gl.VERTEX_SHADER);
     gl.shaderSource(sh,'#version 300 es\n'+sharedGL+src);gl.compileShader(sh);
     if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(key+' '+gl.getShaderInfoLog(sh));
     gl.attachShader(p,sh);gl.deleteShader(sh);
   });
   gl.linkProgram(p);
   if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
   const loc={};
   for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
    const name=gl.getActiveUniform(p,i).name;loc[name]=gl.getUniformLocation(p,name)
   }
   gpu[key]={p,loc};
 }
 for(let key of ['body','pieces','figures','stars']){
  const vao=gl.createVertexArray(),buf=gl.createBuffer();
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,data[key],gl.STATIC_DRAW);
  const star=key==='stars',stride=star?8:13;
  let offset=0;
  (star?[4,4]:[3,3,3,4]).forEach((n,i)=>{
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride*4,offset*4);offset+=n
  });
  buffers[key]={vao,count:data[key].length/stride};data[key]=null;
 }
 function texture(w,h,im=null,repeat=false){
   const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
   if(im instanceof Image){
     gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D)
   }else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,im);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,im instanceof Image?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   for(let ax of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,ax,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
   return tex;
 }
 function target(w,h,depth=false){
   w=Math.max(1,w);h=Math.max(1,h);
   let tex=texture(w,h),fb=gl.createFramebuffer(),db=null;
   gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
   if(depth){
    db=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,db);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,db)
   }
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer');
   return {tex,bind(){gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,w,h)},free(){gl.deleteTexture(tex);gl.deleteFramebuffer(fb);if(db)gl.deleteRenderbuffer(db)}}
 }
 // Render thin gold engravings with hardware multisampling when supported.
 function aaBuffer(w,h){
   const modes=type=>Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,type,gl.SAMPLES)||[]);
   const n=modes(gl.RGBA8).find(x=>x<=4&&x>1&&modes(gl.DEPTH_COMPONENT24).includes(x));
   if(!n)return null;
   const fb=gl.createFramebuffer();
   gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
   const parts=[gl.RGBA8,gl.DEPTH_COMPONENT24].map((fmt,i)=>{
     const buf=gl.createRenderbuffer();
     gl.bindRenderbuffer(gl.RENDERBUFFER,buf);
     gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,fmt,w,h);
     gl.framebufferRenderbuffer(gl.FRAMEBUFFER,i?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,buf);
     return buf;
   });
   const free=()=>{parts.forEach(buf=>gl.deleteRenderbuffer(buf));gl.deleteFramebuffer(fb)};
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){free();return null}
   return {free,bind(){gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,w,h)},resolve(base){
    base.bind();gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb);
    gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST)
   }}
 }
 let aa=null;
 let values={},W=0,H=0,frames=[],quality=2,particles=62000;
 function draw(key,...tex){
   const object=buffers[key],point=key==='stars';
   const {p,loc}=gpu[point?'spark':object?'solid':key];gl.useProgram(p);
   for(let n of ['sim','cam'])if(loc[n])gl.uniform4fv(loc[n],values[n]);
   if(loc.mouse)gl.uniform2fv(loc.mouse,values.mouse);
   if(loc.pixels)gl.uniform2f(loc.pixels,W,H);
   if(loc.stridePx)gl.uniform1f(loc.stridePx,values.stridePx);
   tex.forEach((x,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,x);gl.uniform1i(loc['tex'+i],i)});
   gl.bindVertexArray(object?.vao||null);
   gl.drawArrays(point?gl.POINTS:gl.TRIANGLES,0,point?Math.min(particles,object.count):object?.count||3)
 }
 const small=matchMedia('(pointer:coarse)').matches;
 const noise=texture(256,256,data.noise,true),dial=texture(0,0,face),type=texture(0,0,digits);
 const space=target(small?1536:3072,small?936:1872);
 progress(74);space.bind();draw('nebula',noise);
 function resize(q){
   const old=quality;quality=q;
   const k=Math.min(Math.max(1,window.devicePixelRatio),2,Math.sqrt([.39,.86,1.84,3.52][quality]*1e6/(innerWidth*innerHeight)));
   const w=Math.max(2,Math.round(innerWidth*k)),h=Math.max(2,Math.round(innerHeight*k));
   particles=[9200,28000,64000,110500][quality];
   if(W===w&&H===h&&old===quality)return;
   W=canvas.width=w;H=canvas.height=h;
   aa?.free();aa=quality>=2?aaBuffer(w,h):null;
   frames.forEach(f=>f.free());frames=[0,1,2,3,4,5].map(s=>target(W>>s,H>>s,s===0))
 }
 function render(t,m,soft,mouse,winding){
   values.sim=[t,m,soft,winding];values.cam=camera(t,m,W/H,soft);values.mouse=mouse;
   const [base,b1,b2,b3,,b5]=frames;
   (aa||base).bind();gl.clear(gl.DEPTH_BUFFER_BIT);draw('sky',noise,space.tex);
   gl.enable(gl.DEPTH_TEST);
   if(t<17.2)draw('body',dial,type);
   if(t>=18&&t<27.4)draw('pieces',dial,type);
   draw('figures',dial,type);
   gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);draw('stars');
   gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
   aa?.resolve(base);
   for(let i=1;i<6;i++){frames[i].bind();values.stridePx=i===1?.78:1.46;draw('blur',frames[i-1].tex)}
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);draw('post',base.tex,b1.tex,b2.tex,b3.tex,b5.tex,noise)
 }
 resize(small?1:2);
 return {render,resize};
}
// A lightweight canvas path for browsers without WebGL 2.
function simpleScene(canvas,face){
 const g=canvas.getContext('2d'),tau=2*Math.PI;
 function resize(){canvas.width=innerWidth;canvas.height=innerHeight}
 function render(t,m,soft,mouse,turn){
  let w=canvas.width,h=canvas.height;let [,r,y]=camera(t,m,w/h,1);r*=h;
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#05091c';g.fillRect(0,0,w,h);
  g.translate(w/2,h*(.5-y));
  let haze=g.createRadialGradient(0,0,0,0,0,h*.64);haze.addColorStop(0,'#354580');haze.addColorStop(1,'#080c2500');
  g.fillStyle=haze;g.fillRect(-w,-h,2*w,2*h);
  for(let i=0;i<1000;i++){g.fillStyle=i%5?'#aac4ffaa':'#ffe2a7';g.fillRect(w*.64*Math.sin(i*32+m*.0008),h*.76*Math.sin(i*41.9),1.5,1.5)}
  if(t<17.6){
   g.save();g.rotate(turn);g.scale(1-ease(14,17.64,t),1-ease(14,17.64,t));
   g.drawImage(face,-r,-r,r*2,r*2);g.strokeStyle='#efc578';g.lineWidth=2;
   for(let i=0;i<5;i++){g.beginPath();g.ellipse(0,0,r*(1.06+.09*i),r*1.05,m*.11+i,0,tau);g.stroke()}g.restore()
  }
  if(t>18)for(let i=0;i<2200;i++){
   let age=t<26?t-18:(t+i%6)%3,rad=h*(1-Math.exp(-age*2))*(.03+.39*(i%137)/137);
   g.fillStyle=['#ffc786','#fff0c4','#a3cfff','#ff86ab'][i%4];
   g.fillRect(rad*Math.sin(i*6.45)+(t<26?0:Math.sin(i%6)*w*.37),rad*Math.cos(i*6.45),2,2)
  }
  g.fillStyle='#ffdf9d';g.textAlign='center';g.textBaseline='middle';g.shadowBlur=20;g.shadowColor='#a85f26';
  g.font='bold '+Math.min(w*.33,r*(t>=18?1.25:.52))+'px Cinzel,serif';
  if(t<17.6||t>=18)g.fillText(t<8?'2026':t<18?Math.ceil(18-t):'2027',0,0);g.shadowBlur=0
 }
 resize();return {resize,render,simple:true};
}
