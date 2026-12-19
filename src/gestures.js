'use strict';
function describeHands(hands){
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const signals=hands.map(p=>{
   const size=Math.max(.006,dist(p[0],p[9]));
   const open=[8,12,16,20].map(i=>dist(p[0],p[i])>1.29*dist(p[0],p[i-2]));
   const fingers=open.filter(Boolean).length;
   return {tipX:1-p[8].x,tipY:p[8].y,x:1-p[9].x,y:p[9].y,palm:fingers===4,fist:fingers===0,pointer:open[0]&&fingers===1,
    pinch:dist(p[4],p[8])/size,angle:Math.atan2(p[8].y-p[5].y,p[5].x-p[8].x),size}
 });
 const [a,b]=signals;
 if(!a)return null;
 const two=!!b,apart=two&&a.palm&&b.palm&&Math.abs(a.x-b.x)>.21;
 const heart=two&&dist(hands[0][4],hands[1][4])<.72*(a.size+b.size)
   &&dist(hands[0][8],hands[1][8])<.72*(a.size+b.size)&&!a.fist&&!b.fist;
 return {...a,two,apart,heart}
}
let modelReady;
async function getTracker(){
 if(!modelReady)modelReady=(async()=>{
  const local=window.inlineHands;
  const path=(file,type)=>local?URL.createObjectURL(new Blob([Uint8Array.from(atob(local[file]),ch=>ch.charCodeAt(0))],{type})):new URL(file,document.baseURI).href;
  const vision=await import(path('vendor/vision_bundle.mjs','text/javascript'));
  const wasm=await vision.FilesetResolver.forVisionTasks('vendor/wasm');
  wasm.wasmLoaderPath=path(wasm.wasmLoaderPath,'text/javascript');
  wasm.wasmBinaryPath=path(wasm.wasmBinaryPath,'application/wasm');
  const baseOptions={modelAssetPath:path('models/hand.task','application/octet-stream')};
  return vision.HandLandmarker.createFromOptions(wasm,{baseOptions,runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.48,minTrackingConfidence:.46});
 })().catch(e=>{modelReady=null;throw e});
 return modelReady;
}
function handCamera(signal,failed){
 let stream,disposed=false,video=document.createElement('video'),frame,last=0,videoTime=-1;
 video.playsInline=true;video.muted=true;
 function stop(){
   disposed=true;cancelAnimationFrame(frame);
   if(stream)stream.getTracks().forEach(t=>t.stop());
   video.pause();video.srcObject=null;
 }
 async function open(){
   try{
    if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia)throw Error('Camera not supported');
    stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false});
    if(disposed){stop();return}
    stream.getVideoTracks()[0].onended=()=>{if(!disposed){stop();failed()}};
    video.srcObject=stream;await video.play();
    const tracker=await getTracker();
    if(disposed)return;
    function detect(now){
     if(disposed)return;
     if(!document.hidden&&now-last>70&&video.readyState>=2&&videoTime!==video.currentTime){
      try{
       videoTime=video.currentTime;last=now;
       const result=tracker.detectForVideo(video,performance.now());
       signal(describeHands(result.landmarks),now);
      }catch(e){stop();failed();return}
     }
     frame=requestAnimationFrame(detect)
    }
    frame=requestAnimationFrame(detect)
   }catch(e){if(!disposed){stop();failed()}}
 }
 Promise.resolve().then(open);return stop;
}
