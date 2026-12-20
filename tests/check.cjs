const fs=require('node:fs'), assert=require('node:assert/strict')
process.chdir(require('node:path').resolve(__dirname,'..'))
const read=path=>fs.readFileSync(path,'utf8')
const source=read('src/app.js')
function part(a,b){return source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)))}
const {giftHash,decodeGift,formatTime,describeHands,camera,makeCosmos,midnight}=new Function([
 read('src/gestures.js'),read('src/cosmos.js'),read('shaders/scene.js'),part('const midnight','let scene,'),part('function clean','function readWish'),part('function decodeGift','function readHash'),
 'return {giftHash,decodeGift,formatTime,describeHands,camera,makeCosmos,midnight}'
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
