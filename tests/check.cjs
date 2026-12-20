const fs=require('node:fs'), assert=require('node:assert/strict')
process.chdir(require('node:path').resolve(__dirname,'..'))
const read=path=>fs.readFileSync(path,'utf8')
const source=read('src/app.js')
function part(a,b){return source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)))}
const {giftHash,decodeGift,formatTime,describeHands,gestureMeter,cameraProblem,camera,makeCosmos,midnight}=new Function([
 read('src/gestures.js'),read('src/cosmos.js'),read('shaders/scene.js'),part('const midnight','let scene,'),part('function clean','function readWish'),part('function decodeGift','function readHash'),
 'return {giftHash,decodeGift,formatTime,describeHands,gestureMeter,cameraProblem,camera,makeCosmos,midnight}'
].join('\n'))()
assert.equal(midnight,Date.UTC(2026,11,31,16))
assert.deepEqual(formatTime(.0001),['00','00','00','01'])
assert.deepEqual(formatTime(-1),['00','00','00','00'])
assert.deepEqual(formatTime(90061),['01','01','01','01'])
const g={name:'小夏✨',wish:'愿你好梦 # ? &',past:'private'}
assert.deepEqual(decodeGift(giftHash(g)),{...g,past:''})
assert.equal(decodeGift('#g=invalid'),null)
assert.equal(describeHands([]),null)
function pose(x,fold){
 let p=Array.from({length:21},()=>({x,y:.55}));p[0].y=.7;p[4].x+=.12
 for(let i of [8,12,16,20])p[i].y=fold?.63:.25
 return p
}
assert(describeHands([pose(.4,true)]).fist)
assert(describeHands([pose(.4,false)]).palm)
assert(describeHands([pose(.22,false),pose(.77,false)]).apart)
assert(describeHands([pose(.4,false),pose(.42,false)]).heart)
// Test all six stages without a physical camera or network connection.
const palm=pose(.42,false),fist=pose(.42,true),partial=pose(.42,false)
partial[20].y=.59
const pinched=pose(.44,false)
pinched[4]={...pinched[8]}
for(const [index,hands] of [[0,[fist,partial]],[2,[pinched]],[3,[fist]],[4,[pose(.2,false),pose(.76,false)]],[5,[palm,pose(.52,false)]]]){
 const meter=gestureMeter()
 const signal=describeHands(hands)
 assert.equal(meter.update(index,signal,0).progress,0)
 assert(meter.update(index,signal,120).progress>0)
 assert(meter.update(index,null,165).progress>0)
 assert(meter.update(index,signal,200).progress<1)
 assert(meter.update(index,signal,310).progress<1)
 assert.equal(meter.update(index,signal,430).progress,1)
 assert.equal(meter.update(index,signal,2000).progress,0)
 meter.clear()
 assert.equal(meter.update(index,signal,2100).progress,0)
}
const slow=gestureMeter()
for(const t of [0,400,800])assert.equal(slow.update(0,describeHands([palm]),t).progress===1,t===800)
assert(!describeHands([fist,fist]).heart)
assert(!describeHands([pinched,pinched]).heart)
for(let direction of [-1,1]){
 const meter=gestureMeter()
 let best=0
 for(let i=0;i<=30;i++){
   const p=pose(.5,true),theta=direction*i*Math.PI/15
   p[8]={x:.5+.1*Math.cos(theta),y:.26+.1*Math.sin(theta)}
   const signal=describeHands([p])
   assert(signal.pointer)
   best=Math.max(best,meter.update(1,signal,i*80).progress)
 }
 assert.equal(best,1)
}
const line=gestureMeter()
for(let i=0;i<24;i++){
 const p=pose(.5,true);p[8]={x:.3+i*.015,y:.21}
 assert.equal(line.update(1,describeHands([p]),i*70).progress,0)
}
for(const aspect of [9/16,1,16/9]){
 const p=pinched.map(({x,y})=>({x:.5+(x-.5)*.42/aspect,y:y*.42}))
 assert(describeHands([p],aspect).palm)
 assert(describeHands([p],aspect).pinch<.42)
}
assert.match(cameraProblem('permission','NotAllowedError'),/权限/)
assert.match(cameraProblem('model','NotAllowedError'),/模型/)
assert.match(cameraProblem('video'),/画面/)
console.log('PASS · six gestures, either hand, transient tracking gaps, camera errors')
for(let aspect of [.46,.5625,1,1.778,2.4]){
 for(let i=-60;i<2700;i++)assert(camera(i/60,i/60,aspect).every(Number.isFinite))
}
let data=makeCosmos()
assert(data.stars.length/8>=100000)
for(let a of Object.values(data))assert(a.every(Number.isFinite))
for(let [,name] of read('index.html').matchAll(/(?:href|src)="([^"]+)"/g))assert(fs.existsSync(name),name)
assert(fs.statSync('models/hand.task').size>7e6)
const movieTime=new Function(part('const clamp=', 'const pad=')+part('let nextLiveSync','function musicAt')+';return movieTime')()
let jumps=0,position=0,visual=0
const track={readyState:4,get currentTime(){return position},set currentTime(v){jumps++;position=v}}
for(let frame=1;frame<=2400;frame++){
 position=Math.max(0,Math.floor(frame/6)/10-.5)
 const next=movieTime(frame*1000/60,visual+1/60,visual,false,track)
 assert(next>=visual)
 visual=next
}
assert.equal(jumps,0)
assert(Math.abs(visual-position)<.15)
assert.equal(movieTime(42000,41,40,false,track),41)
assert.equal(movieTime(0,4,3,false,{paused:true}),4)
assert.equal(movieTime(0,44.9,44.8,false,{ended:true}),45)
for(let ms=0;ms<10000;ms+=100){
 position=ms/1000
 assert.equal(movieTime(ms,position+2,0,true,track),ms/1000+2)
}
assert.equal(jumps,2)
console.log('PASS · continuous soundtrack, monotonic animation, live seek cooldown')
console.log('PASS · Beijing clock, wishes, privacy, hand poses, geometry, camera, local assets')
