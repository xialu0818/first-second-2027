'use strict';
// Distances use frame height as the unit, then palm size for pose thresholds.
function describeHands(hands,aspect=1){
 const dist=(a,b)=>Math.hypot((a.x-b.x)*aspect,a.y-b.y);
 const signals=hands.map(p=>{
   const size=Math.max(.006,dist(p[0],p[9]),dist(p[5],p[17])*.88);
   const open=[8,12,16,20].map(i=>{
     const base=p[i-3],joint=p[i-2],tip=p[i];
     const reach=dist(base,tip),length=dist(base,joint)+dist(joint,tip);
     return reach>.29*size && reach>=length*.8 && dist(p[0],tip)>dist(p[0],joint)+.12*size;
   });
   const fingers=open.filter(Boolean).length;
   return {tipX:1-p[8].x,tipY:p[8].y,x:1-p[9].x,y:p[9].y,
     palm:fingers>=3,fist:fingers===0,pointer:open[0]&&!open[1]&&fingers<=2,
     pinch:dist(p[4],p[8])/size,size};
 });
 if(!signals.length)return null;
 const [a,b]=signals,two=!!b;
 const apart=two&&a.palm&&b.palm&&Math.abs(a.x-b.x)*aspect>Math.max(.15,(a.size+b.size)*.54);
 // Curled fingers can look like a fist when the two thumbs form the bottom of a heart.
 const heart=two&&signals.every((s,i)=>hands[i][4].y-hands[i][8].y>.32*s.size)
   &&dist(hands[0][4],hands[1][4])<.66*(a.size+b.size)
   &&dist(hands[0][8],hands[1][8])<.66*(a.size+b.size);
 return {...a,two,apart,heart,signals};
}

// Accumulate only observed time. A brief miss keeps the existing progress.
function gestureMeter(){
 let lastMatch=null,held=0,matches=0,missed=false,trace=[],arcProgress=0;
 function clear(){lastMatch=null;held=matches=0;missed=false;trace=[];arcProgress=0}
 function circle(p,now){
   trace=trace.filter(q=>now-q.time<3800);
   const last=trace[trace.length-1],x=p.tipX,y=p.tipY;
   if(!last||Math.hypot(x-last.x,y-last.y)>.012)trace.push({x,y,time:now});
   if(trace.length<6)return 0;
   const xs=trace.map(q=>q.x),ys=trace.map(q=>q.y);
   const w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys);
   if(Math.min(w,h)<.054||Math.max(w,h)>3.6*Math.min(w,h))return 0;
   const cx=Math.min(...xs)+w/2,cy=Math.min(...ys)+h/2;
   let arc=0,previous;
   for(const q of trace){
     const angle=Math.atan2(q.y-cy,q.x-cx);
     if(previous!==undefined)arc+=Math.atan2(Math.sin(angle-previous),Math.cos(angle-previous));
     previous=angle;
   }
   return arc;
 }
 function update(step,pose,now){
   const list=pose?.signals||[];
   const pointer=list.find(h=>h.pointer);
   const pinch=list.find(h=>h.pinch<.42&&!h.fist);
   const match=[list.some(h=>h.palm),!!pointer,!!pinch,list.some(h=>h.fist),pose?.apart,pose?.heart][step];
   // Slow integrated graphics may deliver only a few frames per second.
   if(lastMatch!==null&&now-lastMatch>(match&&!missed?700:step===1?440:330))clear();
   if(!match){
     missed=true;
     return {progress:step===1?arcProgress:Math.min(.98,held/280),matched:false};
   }
   if(lastMatch!==null&&!missed)held+=Math.min(150,now-lastMatch);
   missed=false;lastMatch=now;matches++;
   if(step===1){
     const arc=circle(pointer,now);
     arcProgress=Math.min(1,Math.abs(arc)/4.4);
     return {progress:arcProgress,arc,matched:true};
   }
   return {progress:Math.min(1,held/280,matches/3),matched:true};
 }
 return {clear,update};
}

const fingerPaths=[[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[0,17]];
function drawSkeleton(canvas,hands,aspect){
 const width=480,height=Math.round(width/aspect);
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
 const ctx=canvas.getContext('2d');
 ctx.clearRect(0,0,width,height);
 if(!hands.length)return;
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 ctx.beginPath();
 for(const hand of hands)for(const path of fingerPaths){
   path.forEach((j,i)=>{
     const {x,y}=hand[j];
     if(i===0)ctx.moveTo(x*width,y*height);else ctx.lineTo(x*width,y*height);
   });
 }
 ctx.strokeStyle='#432707bb';ctx.lineWidth=6;ctx.stroke();
 ctx.shadowColor='#ffad21';ctx.shadowBlur=9;ctx.lineWidth=3;ctx.strokeStyle='#ffdb79';ctx.stroke();
 ctx.beginPath();
 for(const hand of hands)hand.forEach(({x,y},i)=>{
   const r=i%4===0?6:4;
   ctx.moveTo(x*width+r,y*height);ctx.arc(x*width,y*height,r,0,Math.PI*2);
 });
 ctx.fillStyle='#fffcdd';ctx.fill();ctx.restore();
}
let modelReady;
async function getTracker(){
 if(!modelReady)modelReady=(async()=>{
  const local=window.inlineHands,urls=[];
  function path(file,type){
    if(!local)return new URL(file,document.baseURI).href;
    const url=URL.createObjectURL(new Blob([Uint8Array.from(atob(local[file]),ch=>ch.charCodeAt(0))],{type}));
    urls.push(url);
    return url;
  }
  try{
    const vision=await import(path('vendor/vision_bundle.mjs','text/javascript'));
    const wasm=await vision.FilesetResolver.forVisionTasks('vendor/wasm');
    wasm.wasmLoaderPath=path(wasm.wasmLoaderPath,'text/javascript');
    wasm.wasmBinaryPath=path(wasm.wasmBinaryPath,'application/wasm');
    const baseOptions={modelAssetPath:path('models/hand.task','application/octet-stream')};
    return await vision.HandLandmarker.createFromOptions(wasm,{
      baseOptions,runningMode:'VIDEO',numHands:2,
      minHandDetectionConfidence:.42,minHandPresenceConfidence:.42,minTrackingConfidence:.42
    });
  }finally{urls.forEach(url=>URL.revokeObjectURL(url))}
 })().catch(e=>{modelReady=null;throw e});
 return modelReady;
}

function cameraProblem(phase,name){
 if(phase==='model')return '手势模型加载失败，请检查网络并重试';
 if(phase==='detect')return '手势识别中断，请重试或使用触控';
 if(phase==='video')return '没有收到画面，请检查镜头遮挡开关或换个摄像头';
 if(phase==='ended')return '摄像头已断开，请检查连接后重试';
 if(phase==='support')return '请用浏览器打开 HTTPS 网站或本机预览地址';
 return ({
   NotAllowedError:'相机权限被拒绝，请在站点设置中允许访问',
   SecurityError:'浏览器限制了相机访问，请检查隐私设置',
   NotFoundError:'未找到摄像头，请检查设备连接',
   OverconstrainedError:'所选摄像头不可用，请尝试其他设备',
   NotReadableError:'相机无法读取，请关闭其他占用相机的应用',
   AbortError:'摄像头启动中断，请重试'
 })[name]||'摄像头启动失败，请检查设备后重试';
}

// One stream per session. A late permission result must not reopen a closed camera.
function handCamera({deviceId,state,devices,signal,failed,view,overlay}){
 const video=document.createElement('video');
 video.playsInline=true;video.autoplay=true;video.muted=true;video.setAttribute('aria-hidden','true');
 video.disablePictureInPicture=true;
 let stream,disposed=false,frame,watchdog,phase='support';
 function stop(){
   disposed=true;cancelAnimationFrame(frame);clearTimeout(watchdog);
   if(stream)stream.getTracks().forEach(t=>{t.onended=null;t.stop()});
   video.pause();video.srcObject=null;video.remove();
 }
 function fail(error){
   if(disposed)return;
   stop();failed(cameraProblem(phase,error?.name));
 }
 function deadline(ms){clearTimeout(watchdog);watchdog=setTimeout(fail,ms)}
 async function listDevices(track){
   try{
     const list=await navigator.mediaDevices.enumerateDevices();
     if(!disposed)devices(list.filter(d=>d.kind==='videoinput'&&d.deviceId),track.getSettings().deviceId);
   }catch{} // Some embedded browsers only allow the default camera.
 }
 async function open(){
   if(disposed)return;
   if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){fail();return}
   phase='permission';state(phase);
   const camera=deviceId?{deviceId:{exact:deviceId}}:{facingMode:{ideal:'user'}};
   stream=await navigator.mediaDevices.getUserMedia({
     video:{...camera,width:{ideal:640},height:{ideal:480},frameRate:{ideal:30}},audio:false
   });
   if(disposed){stop();return}
   const track=stream.getVideoTracks()[0];
   track.onended=()=>{phase='ended';fail()};
   listDevices(track);
   phase='video';state(phase);deadline(10000);
   view.prepend(video);video.srcObject=stream;
   await video.play();
   if(disposed)return;
   phase='model';state(phase);deadline(45000);
   const tracker=await getTracker();
   if(disposed)return;
   phase='video';state('detect');deadline(8000);
   let last=-Infinity,videoTime=-1,interval=55,lastHeartbeat=0;
   function detect(now){
     if(disposed)return;
     if(!document.hidden&&now-last>=interval&&video.readyState>=2&&video.videoWidth&&video.videoHeight&&videoTime!==video.currentTime){
       videoTime=video.currentTime;last=now;
       const start=performance.now(),aspect=video.videoWidth/video.videoHeight;
       let result;
       try{result=tracker.detectForVideo(video,start)}
       catch(e){
         modelReady=null;
         try{tracker.close()}catch{}
         phase='detect';fail(e);return;
       }
       // Budget roughly one third of a frame cycle for inference on slower CPUs.
       interval=.8*interval+.2*Math.min(145,Math.max(42,(performance.now()-start)*3));
       if(now-lastHeartbeat>1000||!lastHeartbeat){lastHeartbeat=now;deadline(6500)}
       if(!view.parentElement.classList.contains('collapsed'))drawSkeleton(overlay,result.landmarks,aspect);
       signal(describeHands(result.landmarks,aspect),now);
     }
     if(!disposed)frame=requestAnimationFrame(detect);
   }
   frame=requestAnimationFrame(detect);
 }
 Promise.resolve().then(open).catch(fail);
 return stop;
}
