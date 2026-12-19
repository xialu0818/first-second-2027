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
console.log('PASS · Beijing clock, wishes, privacy, hand poses, geometry, camera, local assets')
