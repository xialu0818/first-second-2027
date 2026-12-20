'use strict';
const $=id=>document.getElementById(id);
const icons={
 eye:'M2 12Q12-3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 eyeOff:'M3 3L21 21M4 9l-2 3Q8 21 16 18M8 6Q16 3 22 12L19 16M10 10a3 3 0 0 0 4 4',
 play:'M6 4Q6 2 8 3L21 11Q22 12 21 13L8 21Q6 22 6 20Z',
 sound:'M2 10v4m5-8v12m5-15v18m5-15v12m5-8v4',
 mute:'M2 10v4m5-8v12m5-15v18m4-12 6 6m0-6-6 6',
 expand:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5',
 shrink:'M8 3v5H3m13-5v5h5M3 16h5v5m8 0v-5h5',
 close:'M5 5l14 14M5 19 19 5',
 settings:'M5 4v5m0 4v7M12 4v9m0 4v3m7-16v3m0 4v9M3 11a2 2 0 1 0 4 0 2 2 0 1 0-4 0M10 15a2 2 0 1 0 4 0 2 2 0 1 0-4 0M17 9a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 hand:'M8 12V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-7 7c-3 0-5-1-7-4l-3-5c-1-2 1-3 2.5-1.5L8 14Z',
 star:'M10 2Q10 12 1 13Q10 13 10 23Q11 13 20 13Q11 12 10 2M19 1v7m-3.5-3.5h7M3 3v4M1 5h4',
 live:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M12 6v6l4 2.5',
 pause:'M8 5v14M16 5v14',
 replay:'M4 10a8 8 0 1 1 1 6M4 4v6h6',
 share:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM20 14v3M14 20h3M20 20h.1',
 link:'M10 14a4 4 0 0 0 6 0l4-4a4.3 4.3 0 0 0-6-6l-2 2M14 10a4 4 0 0 0-6 0l-4 4a4.3 4.3 0 0 0 6 6l2-2',
 down:'M12 3v13M7 11l5 5 5-5M4 16v5h16v-5'
};
const svg=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path '+(name==='play'?'fill="currentColor"':name==='pause'?'stroke-width="3"':'')+' d="'+icons[name]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',svg(b.dataset.icon)));
for(const el of document.querySelectorAll('.logo'))el.innerHTML='<svg viewBox="0 0 40 48" aria-hidden="true"><path d="M6 6H34M6 42H34M10 9C10 17 12 19 20 24 28 29 30 31 30 39H10C10 31 12 29 20 24 28 19 30 17 30 9Z M10 9H30 M14 15H26L20 21Z M13 39L20 34 27 39 M20 26V32 M20 1V4 M20 44V47"/><ellipse cx="20" cy="24" rx="22" ry="7" transform="rotate(-29 20 24)"/><path d="M32 8v9m-4.5-4.5h9"/></svg>';
const body=document.body,canvas=$('universe'),audio=$('track');
const midnight=Date.parse('2027-01-01T00:00:00+08:00');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const pad=n=>String(n).padStart(2,'0');
const remaining=()=> (midnight-Date.now())/1000;
function formatTime(n){
 n=Math.max(0,Math.ceil(n));
 return [Math.floor(n/86400),Math.floor(n/3600)%24,Math.floor(n/60)%60,n%60].map(pad)
}
let scene,mode='home',t=-1,m=0,winding=0,paused=false,live=false,ending=false,muted=false;
let startAt=0,origin=0,auto=matchMedia('(pointer:coarse)').matches?1:2,dirty=true;
let pos=[0,0],target=[0,0],hold=0,drag=null,reversing=false,reverseAt=0,startedReverse=0;
let holdTimer,hudTimer,noticeTimer,cameraStop=null,step=0,stepAt=0,canStep=true,rotated=0,lastAngle=null;
let draft={name:'',wish:'',past:''},shared=null,guest=false;
const saveKey='beyond:time:v1',isWeb=/^https?:$/.test(location.protocol);
const localHost=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
const dialogOpen=()=>document.querySelector('dialog[open]');
const show=(id,yes=true)=>$(id).hidden=!yes;
const listen=(id,cb)=>$(id).onclick=()=>{$(id).blur();cb()};
const label=(id,name,text)=>{$(id).innerHTML=svg(name);$(id).setAttribute('aria-label',text)};
$('soft').checked=matchMedia('(prefers-reduced-motion: reduce)').matches;
function toast(s){
 clearTimeout(noticeTimer);$('notice').textContent=s;show('notice');
 noticeTimer=setTimeout(()=>show('notice',false),3800)
}
function refreshClock(){
 const v=remaining(),n=formatTime(v);
 if(v<=0){$('until').textContent='2027 · 新年快乐';$('until').parentElement.classList.add('newYear');return}
 $('until').textContent='距离 2027';$('until').parentElement.classList.remove('newYear');
 ['days','hours','minutes','seconds'].forEach((id,i)=>$(id).textContent=n[i]);
 $('remaining').textContent=n[0]+' 天  '+n.slice(1).join(' : ');

}
refreshClock();setInterval(refreshClock,500);
function stopCam(){
 if(cameraStop)cameraStop();
 cameraStop=null;cameraPhase=cameraNote='';
 show('cameraPanel',false);show('cameraList',false);show('disableCamera',false);
 $('cameraList').replaceChildren();
 $('skeleton').width=1;
}
function hud(){
 clearTimeout(hudTimer);body.classList.remove('away');
 if(mode==='movie'&&!paused&&!ending&&!dialogOpen())hudTimer=setTimeout(()=>{if(!dialogOpen()&&!paused&&!ending)body.classList.add('away')},2400)
}
function ui(){
 body.dataset.mode=mode;
 show('landing',mode==='home');show('waiting',mode==='waiting');show('hands',mode==='hand');
 show('story',mode==='movie'||mode==='hand');
 show('exit',mode!=='home');show('controls',mode==='movie'&&!live&&!reversing);
 show('pause',mode==='movie'&&!live&&!reversing&&!ending);
 label('pause',paused?'play':'pause',paused?'继续':'暂停');dirty=true;hud()
}
function volume(){audio.volume=Number($('volume').value);audio.muted=muted||audio.loop;label('music',muted||!audio.volume?'mute':'sound',muted?'开启音乐':'静音')}
volume();
// Keep normal playback continuous. Only a live countdown must follow wall time.
let nextLiveSync=0,lastAudioTime=-1,lastProgress=0;
function movieTime(now,elapsed,previous,isLive,track){
 if(track.ended&&!isLive)return 45;
 if(track.paused||track.seeking||track.readyState<2||track.error)return elapsed;
 const drift=track.currentTime-elapsed;
 if(isLive){
   if(now>=nextLiveSync&&Math.abs(drift)>1&&track.readyState>=3&&elapsed<44){
     nextLiveSync=now+5000;
     track.currentTime=elapsed;
   }
   return elapsed;
 }
 // Smooth coarse media timestamps without moving the soundtrack or rewinding.
 if(track.currentTime!==lastAudioTime){
   lastAudioTime=track.currentTime;
   lastProgress=now;
 }
 // Keep visuals moving if the browser reports a stale audio position.
 if(now-lastProgress>600)return elapsed;
 const adjustment=clamp(drift*.15,-.04,.04);
 return Math.max(previous,elapsed+adjustment);
}
function musicAt(sec){
 lastAudioTime=-1;
 nextLiveSync=performance.now()+2500;
 if(sec>=45||sec<0){audio.pause();return}
 if(audio.ended||Math.abs(audio.currentTime-sec)>.04){
   try{audio.currentTime=sec}catch{}
 }
 audio.play().catch(e=>{if(e.name==='NotAllowedError')toast('轻触画面开启声音')})
}
function anchor(sec){origin=t=sec;startAt=performance.now();dirty=true}
function historyText(){
 const txt=draft.name?draft.name+'，2027 新年快乐':'2027 新年快乐';
 $('blessing').classList.toggle('long',draft.wish.length>35||draft.name.length>11);
 $('blessing').querySelector('em').textContent=draft.wish||draft.name?txt:'May all your dreams find their way to you.';
 $('blessing').querySelector('span').textContent=draft.wish||'愿你心之所向，终有所达';
 $('past').textContent=draft.past;
}
function reset(){
 leaveWait();
 clearTimeout(holdTimer);hold=0;reversing=false;paused=false;ending=false;live=false;winding=0;drag=null;
 stopCam();audio.pause();audio.playbackRate=1;show('notice',false);
 for(const el of document.querySelectorAll('dialog[open]'))el.close();
 $('backwards').textContent='';$('tip').textContent='';
}
function home(){
 wakeLock?.release();
 reset();mode='home';t=-1;m=0;draft=shared||{name:'',past:'',wish:''};
 guest=!!shared;
 $('start').querySelector('span').textContent=guest?'打开专属祝福':'开启时间之旅';
 ui()
}
function play(sec=0,synced=false){
 if(!synced)wakeLock?.release();
 reset();live=synced;mode='movie';anchor(sec);historyText();musicAt(t);ui()
}
function pause(){
 if(mode!=='movie'||live||reversing)return;
 if(ending){play();return}
 paused=!paused;
 if(paused)audio.pause();else{anchor(t);musicAt(t)}
 ui()
}
function seek(v){
 if(mode!=='movie'||live||reversing)return;
 ending=v>=45;anchor(v);if(!paused)musicAt(v);ui()
}
function openPanel(id){
 $(id).showModal();hud()
}
document.querySelectorAll('dialog').forEach(d=>{
 d.querySelector('.x').onclick=()=>d.close();
 d.onclose=hud;
 d.onclick=e=>{if(e.target===d){let b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close()}}
});
function changeQuality(){
 scene?.resize($('quality').value==='-1'?auto:+$('quality').value);dirty=true
}
$('quality').onchange=changeQuality;
$('soft').onchange=()=>{dirty=true};
$('volume').oninput=()=>{muted=false;volume()};
let draggingSeek=false;
$('seek').onpointerdown=()=>draggingSeek=true;
$('seek').onpointerup=$('seek').onpointercancel=()=>draggingSeek=false;
$('seek').oninput=e=>seek(+e.target.value);
listen('start',()=>{draft=shared||{name:'',wish:'',past:''};play()});
listen('music',()=>{muted=!muted;if(!muted&&+$('volume').value===0)$('volume').value=.75;volume();if(!muted&&mode==='movie'&&audio.paused&&!paused&&!ending&&!reversing)musicAt(t)});
listen('preferences',()=>openPanel('settings'));
listen('pause',pause);listen('replay',()=>play());listen('home',home);listen('exit',home);
listen('afterPlay',()=>play());
show('screen',!!document.fullscreenEnabled);
listen('screen',()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>toast('当前浏览器不支持全屏'))});
document.addEventListener('fullscreenchange',()=>label('screen',document.fullscreenElement?'shrink':'expand',document.fullscreenElement?'退出全屏':'全屏'));
listen('live',()=>{
 if(remaining()<=0){openPanel('arrived');return}
 reset();mode='waiting';t=-1;live=true;draft=shared||{name:'',wish:'',past:''};
 // Start on the user gesture. Keep a silent, looping track while waiting.
 audio.loop=true;audio.muted=true;musicAt(0);ui()
});
function leaveWait(){audio.loop=false;volume()}
listen('tryNow',()=>{leaveWait();play()});
let wakeLock=null;
async function keepAwake(){
 if(!live||document.hidden||!navigator.wakeLock||wakeLock)return;
 try{wakeLock=await navigator.wakeLock.request('screen');wakeLock.onrelease=()=>wakeLock=null;if(!live)wakeLock.release()}catch{}
}
$('live').addEventListener('click',keepAwake);
// Share data lives only in the URL fragment. Never include the private goodbye.
function clean(x,n){return typeof x==='string'?x.trim().slice(0,n):''}
function readWish(){return {name:clean($('person').value,18),past:clean($('regret').value,64),wish:clean($('hope').value,80)}}
function persist(){
 try{
  if($('remember').checked)localStorage.setItem(saveKey,JSON.stringify(readWish()));
  else localStorage.removeItem(saveKey)
 }catch{if($('remember').checked)toast('浏览器禁止本地存储，仍可以播放')}
}
function decodeGift(hash){
 try{
  const obj=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(hash.slice(3)),c=>c.charCodeAt(0))));
  if(!Array.isArray(obj))return null;
  return {name:clean(obj[0],18),wish:clean(obj[1],80),past:''}
 }catch{return null}
}
function giftHash(d){return '#g='+btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([d.name,d.wish]))))}
function readHash(){
 shared=location.hash.startsWith('#g=')?decodeGift(location.hash):null;home()
}
window.addEventListener('hashchange',readHash);
try{
 const v=JSON.parse(localStorage.getItem(saveKey));if(v){
  $('person').value=clean(v.name,18);$('hope').value=clean(v.wish,80);$('regret').value=clean(v.past,64);$('remember').checked=true
 }
}catch{}
$('remember').onchange=persist;
for(const k of ['person','hope','regret'])$(k).addEventListener('input',persist);
listen('wish',()=>openPanel('letter'));
listen('wishPlay',()=>{persist();draft=readWish();play()});
let toShare=null;
function generate(){
 const base=isWeb&&!localHost?location.href.split('#')[0].split('?')[0]:$('domain').value.trim();
 $('qr').replaceChildren();
 let href;
 try{
  const url=new URL(base);if(!['https:','http:'].includes(url.protocol)||url.username||url.password)throw Error();
  url.hash='';href=url.href+(toShare?giftHash(toShare):'')
 }catch{
  $('qrInfo').textContent='本机文件无法直接扫码访问。请先部署，再填入这个作品的公开网址。';
  show('link',false);$('copy').disabled=$('download').disabled=true;return
 }
 const qr=qrcode(0,'M');qr.addData(href,'Byte');
 try{qr.make()}catch{$('qrInfo').textContent='内容太长，请缩短网址或祝福。';$('copy').disabled=$('download').disabled=true;return}
 let n=qr.getModuleCount(),z=Math.ceil(810/(n+8)),img=document.createElement('canvas');
 img.width=img.height=z*(n+8);const g=img.getContext('2d');
 g.fillStyle='white';g.fillRect(0,0,img.width,img.height);g.fillStyle='#070b20';
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(qr.isDark(i,j))g.fillRect((j+4)*z,(i+4)*z,z,z);
 $('qr').append(img);$('link').value=href;show('link');
 $('copy').disabled=$('download').disabled=false;
 $('qrInfo').textContent=toShare?'扫码打开专属祝福。链接中不含告别的话。':'扫码打开《越过时间》。网址不变，二维码可以一直使用。'
}
function share(d){
 toShare=d;show('siteLabel',!isWeb||localHost);generate();openPanel('sharing')
}
$('domain').oninput=generate;
listen('copySite',()=>share(null));listen('share',()=>share(draft.name||draft.wish?draft:null));
listen('gift',()=>{persist();share(readWish())});
listen('copy',async()=>{try{await navigator.clipboard.writeText($('link').value);$('qrInfo').textContent='已复制，可以发给朋友了。'}catch{$('link').select();$('qrInfo').textContent='请长按选中的网址复制。'}});
listen('download',()=>{const a=document.createElement('a');a.download='Beyond-2026-QR.png';a.href=$('qr').firstChild.toDataURL();a.click()});

// Gesture director. Each pose can also be triggered by a button or a pointer.
const stages=[
 ['张开手掌，唤醒天文钟','唤醒时钟',-1,-1],
 ['伸出食指画圈，拨动时间','拨动时间',.01,7.65],
 ['拇指与食指捏合，牵引星辰','牵引星辰',8,13],
 ['握紧拳头，让时钟坍缩','握紧时间',13,15.52],
 ['张开双手，释放新年烟花','释放烟花',15.55,17.51],
 ['双手比心，送出新年祝福','送出祝福',18,33.6]
];
const meter=gestureMeter();
let cameraPhase='',cameraNote='',seenAt=-Infinity,searchSince=null;
function setText(id,value){
 const el=$(id);
 if(el.textContent!==value)el.textContent=value;
}
function progressHand(fraction){
 const n=Math.round(clamp(fraction,0,1)*100);
 const bar=$('handProgress');
 if(bar.getAttribute('aria-valuenow')===String(n))return;
 bar.setAttribute('aria-valuenow',String(n));
 bar.firstElementChild.style.transform='scaleX('+n/100+')';
}
function cameraStatus(text,tone='waiting'){
 setText('cameraStatus',text);
 if($('cameraPanel').dataset.tone!==tone)$('cameraPanel').dataset.tone=tone;
}
function setHint(text){
 setText('handHint',text);
 $('handHint').classList.toggle('warning',!!cameraNote);
}
function handInstruction(){
 if(!cameraStop)return step===1?'沿着表盘画圈，或点击下方按钮':step===2?'双指捏合，或点击下方按钮':'轻触画面，'+stages[step][0].split('，').pop();
 return stages[step][0];
}
const cameraPhases={
 permission:['等待授权','请允许浏览器使用摄像头'],
 video:['相机已连接','正在接收画面…'],
 model:['载入模型','首次加载需要一些时间，可先用下方按钮'],
 detect:['开始识别','正在分析第一帧画面…']
};
function guide(){
 const current=canStep?step:step-1;
 setText('handNumber',pad(current+1)+' / '+pad(stages.length));
 setText('guide',canStep?handInstruction():stages[current][1]+' · 已完成');
 setText('handStep',canStep?stages[step][1]:'时间流转中…');
 $('handStep').disabled=!canStep;
 show('disableCamera',!!cameraStop);
 show('retryCamera',!cameraStop&&(isWeb||!!window.inlineHands));
 setText('retryCamera',cameraNote?'重新开启':'使用摄像头');
 progressHand(canStep?0:1);
 setHint(cameraNote||cameraPhases[cameraPhase]?.[1]||(!canStep?'请等画面转换完成':cameraStop?'请将手放入镜头':'可直接点击画面或下方按钮'));
}
function clearPose(){
 meter.clear();lastAngle=null;rotated=0;seenAt=-Infinity;searchSince=null;
}
function stepHand(){
 if(mode!=='hand'||!canStep)return;
 if(step===5){play(34.2);return}
 clearPose();step++;stepAt=performance.now();canStep=false;
 anchor(stages[step][2]);winding=0;musicAt(t);guide()
}
function spin(angle){
 if(lastAngle!==null){
  const delta=Math.atan2(Math.sin(angle-lastAngle),Math.cos(angle-lastAngle));
  winding+=delta;rotated+=Math.abs(delta)
 }
 lastAngle=angle;
 progressHand(rotated/2.6);
 if(rotated>2.6&&canStep)stepHand()
}
const hints=['手心朝向镜头，手指自然分开','只伸出食指，慢慢画一个大圆','让拇指和食指的指尖相碰','四指收拢，握紧拳头','两只手掌朝前，向两侧分开','双手拇指相接，食指在上方相碰'];
function observe(a,now){
 if(mode!=='hand'||!cameraStop)return;
 cameraPhase='active';
 if(a){
   seenAt=now;searchSince=null;
   cameraStatus(a.two?'已识别双手':'已识别单手','tracking');
 }else if(now-seenAt>300)cameraStatus('未检测到手','searching');
 if(!canStep)return;
 if(dialogOpen()){meter.clear();progressHand(0);return}
 const result=meter.update(step,a,now);
 if(step===1&&result.matched)winding=result.arc;
 if(step===2&&a)winding=clamp((.95-Math.min(...a.signals.map(h=>h.pinch)))*5,0,5);
 progressHand(result.progress);
 if(result.progress>=1){stepHand();return}
 if(!a&&now-seenAt<=300)return;
 let hint=hints[step];
 if(!a){
   searchSince??=now;
   hint=step>=4?'请后退一点，让双手都进入镜头':'请将整只手放入镜头，保持光线充足';
   if(now-searchSince>5500)hint='若预览是黑屏，请检查镜头遮挡开关';
 }else if(step>=4&&!a.two)hint='请将另一只手也放入镜头';
 else if(result.matched)hint=step===1?'继续沿同一方向画圈':'保持这个动作…';
 else if(a.signals.every(h=>h.size<.065))hint='手离镜头太远，请靠近一点';
 setHint(hint);
}
function tapOnly(note=''){
 stopCam();clearPose();cameraNote=note;guide()
}
function previewVisible(visible){
 $('cameraPanel').classList.toggle('collapsed',!visible);
 $('togglePreview').setAttribute('aria-expanded',String(visible));
 const text=visible?'隐藏预览，继续识别':'显示预览';
 label('togglePreview',visible?'eye':'eyeOff',text);
 $('togglePreview').title=text;
}
function startCamera(deviceId=''){
 if(mode!=='hand')return;
 stopCam();clearPose();
 if(!isWeb&&!window.inlineHands){tapOnly('请使用独立 HTML 版或通过本机预览地址开启摄像头');return}
 show('cameraPanel');previewVisible(true);
 cameraPhase='permission';cameraStatus(cameraPhases.permission[0]);
 cameraStop=handCamera({
   deviceId,view:$('viewfinder'),overlay:$('skeleton'),signal:observe,
   state(phase){
     cameraPhase=phase;cameraStatus(cameraPhases[phase][0]);guide()
   },
   devices(list,current){
     const select=$('cameraList');
     select.replaceChildren(...list.map((d,i)=>new Option(d.label||'摄像头 '+(i+1),d.deviceId,false,d.deviceId===current)));
     show('cameraList',list.length>1);
   },
   failed:tapOnly
 });
 guide()
}
function gestures(cam){
 reset();mode='hand';t=-1;step=0;stepAt=performance.now();clearPose();canStep=true;
 draft=shared||{name:'',wish:'',past:''};historyText();
 if(cam)startCamera();else guide();
 ui()
}
listen('gesture',()=>openPanel('consent'));
listen('withCam',()=>gestures(true));listen('withTap',()=>gestures(false));
listen('disableCamera',()=>tapOnly());
listen('retryCamera',()=>startCamera());
listen('togglePreview',()=>previewVisible($('cameraPanel').classList.contains('collapsed')));
$('cameraList').onchange=e=>startCamera(e.target.value);
listen('handStep',stepHand);
const contacts=new Map();let pinchDist=0;
function spacing(){const [a,b]=contacts.values();return Math.hypot(a.x-b.x,a.y-b.y)}
function reverse(){
 if(mode!=='movie'||live||t<28)return;
 reversing=true;paused=false;ending=false;hold=0;audio.pause();reverseAt=performance.now();startedReverse=t;ui()
}
canvas.onpointerdown=e=>{
 if(e.button!==0)return;
 e.currentTarget.setPointerCapture(e.pointerId);
 contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(contacts.size===2)pinchDist=spacing();
 drag={x:e.clientX,y:e.clientY,moved:false};hud();
 if(mode==='movie'&&!live&&!reversing&&t>=28&&Math.abs(e.clientX/innerWidth-.5)<.45&&Math.abs(e.clientY/innerHeight-.43)<.21){
   hold=performance.now();holdTimer=setTimeout(reverse,3000)
 }
 if(audio.paused&&mode==='movie'&&!paused&&!ending&&!reversing)musicAt(t)
};
function release(e){
 clearTimeout(holdTimer);hold=0;contacts.delete(e.pointerId);lastAngle=null;
 if(mode==='hand'&&drag&&!drag.moved&&e.type==='pointerup'&&!contacts.size)stepHand();
 drag=null
}
canvas.onpointerup=canvas.onpointercancel=release;
window.addEventListener('pointermove',e=>{
 if(e.pointerType==='mouse'||mode==='hand')target=[e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2];
 hud();
 if(contacts.has(e.pointerId))contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(!drag)return;
 if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>12){clearTimeout(holdTimer);hold=0;drag.moved=true}
 if(mode==='hand'&&step===1&&canStep)spin(Math.atan2(e.clientY-innerHeight/2,e.clientX-innerWidth/2));
 if(mode==='hand'&&step===2&&contacts.size===2){winding=clamp((1-spacing()/Math.max(1,pinchDist))*11,0,5);if(spacing()<.68*pinchDist)stepHand()}
});
window.addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||dialogOpen()||e.target.tagName==='SELECT')return;
 hud();
 if(e.code==='Escape'&&!document.fullscreenElement)home();
 if(e.code==='KeyM')$('music').click();
 if(e.code==='KeyF'&&document.fullscreenEnabled)$('screen').click();
 if(e.code==='KeyR'&&mode==='movie'&&!live)play();
 if(e.code==='Space'&&!['INPUT','BUTTON'].includes(e.target.tagName)){
  e.preventDefault();
  if(mode==='home')$('start').click();else if(mode==='hand')stepHand();else pause()
 }
});
function overlays(now){
 $('past').style.opacity=ease(4,6,t)*(1-ease(13,16.7,t));
 const shrink=ease(13,16.8,t);
 $('past').style.transform='translateY('+(-33*shrink)+'vh) rotate('+shrink*89+'deg) scale('+(1-shrink)+')';
 $('blessing').style.opacity=reversing?0:ease(34.4,36.6,t);
 $('blessing').style.transform='translateY('+(1-ease(34.4,36.6,t))*18+'px)';
 $('tip').textContent=hold?'按住不放 · '+Math.ceil(Math.max(0,3-(now-hold)/1000))+' 秒':!live&&!reversing&&mode==='movie'&&((t>30&&t<34.12)||ending)?'长按 2027 三秒，逆转时间':'';
 if(!draggingSeek)$('seek').value=t;
 $('elapsed').textContent='00:'+pad(Math.floor(Math.max(0,t)))+' / 00:45';
}
function timeline(now){
 if(mode==='waiting'){
   if(remaining()<=18){play(Math.max(0,18-remaining()),true)}
   else return
 }
 if(mode==='movie'){
   if(reversing){
    let sec=(now-reverseAt)/1000;
    t=startedReverse+(6.8-startedReverse)*ease(0,7.8,sec);
    $('backwards').textContent=sec<7.45?'':sec<10.43?'如果时间可以倒流，你最想改变什么？':'时间无法重来，但你可以重新开始。';
    if(sec>13.4){play(6.8);return}
   }else if(!paused&&!ending){
    const elapsed=live?Math.max(0,18-remaining()):origin+Math.max(0,now-startAt)/1000;
    t=movieTime(now,elapsed,t,live,audio);
    if(!live)origin+=t-elapsed;
    if(t>=45){ending=true;live=false;audio.pause();t=45;wakeLock?.release();ui()}
   }
 }else if(mode==='hand'&&step!==0){
   const [, ,from,to]=stages[step],delta=(now-stepAt)/1000;
   const duration=to-from;
   t=Math.min(to,from+delta);
   if(delta>=duration&&!canStep){canStep=true;audio.pause();searchSince=null;guide()}
   else if(!canStep&&!cameraNote&&!cameraPhases[cameraPhase]){
     setHint(Math.ceil(duration-delta)+' 秒后继续 · '+stages[step][0].split('，')[0])
   }
 }
 if(mode==='movie'||mode==='hand')overlays(now)
}
let last=0,n=0,sum=0,hiddenAt=0;
function frame(now){
 requestAnimationFrame(frame);if(document.hidden)return;
 let dt=(now-(last||now))/1000;
 if(dt<.03&&mode==='waiting'&&remaining()>19&&!dirty)return;
 last=now;timeline(now);
 if(paused&&!dirty&&!hold)return;
 const soft=+$('soft').checked;
 if(!paused)m+=Math.min(dt,.15)*(soft ? .29 : 1);
 if(reversing)m=t;
 if(!ending&&mode==='movie'&&!reversing)m=t*(soft?.29:1);
 if(dt>0&&dt<.4&&mode!=='waiting'&&$('quality').value==='-1'){
  n++;sum+=dt;
  if(n>=35){
   if(sum>1.51&&auto>0){auto--;changeQuality()}
   else if(sum<.645&&auto<2){auto++;changeQuality()}
   sum=0;n=0
  }
 }
 for(let i=0;i<2;i++)pos[i]+=(target[i]-pos[i])*(1-Math.exp(-dt*3));
 scene.render(t,m,soft,pos,winding);dirty=false
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
   hiddenAt=performance.now();audio.pause();clearTimeout(holdTimer);hold=0;
   if(mode==='hand'&&cameraStop)tapOnly('切到后台后相机已关闭，可重新开启')
 }else{
   last=performance.now();let delta=last-hiddenAt;startAt+=delta;stepAt+=delta;reverseAt+=delta;
   if(live)keepAwake();
   if(live&&mode==='movie')t=clamp(18-remaining(),0,45);
   if((mode==='movie'&&!paused&&!ending&&!reversing)||(mode==='hand'&&!canStep))musicAt(t);
   dirty=true
 }
});
window.addEventListener('pagehide',stopCam);
window.addEventListener('resize',changeQuality);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stopCam();audio.pause();toast('画面中断，正在恢复')});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
async function startup(){
 $('load').querySelector('progress').value=16;
 try{
   if(!document.querySelector('meta[name=offline]')&&!isWeb)await new Promise(resolve=>{
     let local=document.createElement('script');local.onload=local.onerror=resolve;local.src='assets/file-textures.js';document.head.append(local)
   });
   scene=await createScene(canvas,x=>{$('load').querySelector('progress').value=x});
 }catch(e){
   console.warn('3D unavailable',e);
   const node=canvas.cloneNode(false);
   canvas.replaceWith(node);
   const im=new Image();im.src=window.localDial?.[0]||'assets/enamel.webp';await im.decode();scene=simpleScene(node,im);
   node.onpointerdown=canvas.onpointerdown;node.onpointerup=canvas.onpointerup;node.onpointercancel=canvas.onpointercancel;
 }
 changeQuality();readHash();scene.render(-1,0,0,[0,0],0);
 $('load').querySelector('progress').value=100;
 requestAnimationFrame(()=>{show('load',false);if(scene.simple)toast('当前浏览器使用轻量画面');requestAnimationFrame(frame)})
}
startup().catch(e=>{console.error(e);$('status').textContent='加载失败，请检查资源或打开独立 HTML 版'});
