'use strict';
// All dimensions are in dial radii. The seed is shared with the film renderer.
function makeCosmos(){
const PI=Math.PI,TAU=2*PI,{sin,cos}=Math;
let seed=1661;
const rand=()=> (seed=seed*16807%2147483647)/2147483647;
const polar=(a,r,z=0)=>[r*cos(a),r*sin(a),z];
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const unit=a=>a.map(v=>v/(Math.hypot(...a)||1));
let mesh=[],dust=[],center=[0,0,0],speed=0;
function face(a,b,c,d,mat,id=rand(),extra=0){
 let n=unit(cross(sub(b,a),sub(c,a)));
 for(const p of d?[a,b,c,a,c,d]:[a,b,c])mesh.push(...p,...n,...center,mat,speed,id,extra)
}
function rim(r,z,w,h,mat=0,n=144,tooth=0){
 let m=tooth?tooth*4:n;
 function profile(i){
  const a=i*TAU/m,b=r+(tooth&&i%4<2?w*.44:0),l=r-w;
  return [polar(a,l,z-h),polar(a,l,z-h*.32),polar(a,l+w*.16,z),polar(a,b-w*.16,z),polar(a,b,z-h*.3),polar(a,b,z-h)]
 }
 let p=profile(0);
 for(let i=1;i<=m;i++){
  let q=profile(i),id=rand();
  for(let j=0;j<5;j++)face(p[j],p[j+1],q[j+1],q[j],mat,id)
  p=q
 }
}
function gear(x,y,z,r,teeth,rate){
 center=[x,y,z];speed=rate;
 rim(r,0,.17*r,.035,1,0,teeth);
 rim(.79*r,-.003,.045*r,.028,0,48);
 rim(.31*r,.008,.185*r,.029,1,30);
 rim(.12*r,.02,.12*r,.025,0,15);
 for(let i=0;i<8;i++){
  let a=TAU*i/8;
  face(polar(a-.2,.21*r,0),polar(a-.048,.88*r,0),polar(a+.048,.88*r,0),polar(a+.2,.21*r,0),0)
 }
}
function orb(x,y,z,r,mat=0,ns=12){
 let f=(i,j)=>add([x,y,z],polar(i*TAU/ns,r*cos(j*PI/ns),r*sin(j*PI/ns)));
 for(let j=-ns/2;j<ns/2;j++)for(let i=0;i<ns;i++)face(f(i,j),f(i+1,j),f(i+1,j+1),f(i,j+1),mat)
}
function plate(r,z,mat){
 for(let i=0;i<120;i++){
  let a=TAU*i/120,b=TAU*(i+1)/120;
  for(let j=0;j<4;j++)face(polar(a,r*j/4,z),polar(a,r*(j+1)/4,z),polar(b,r*(j+1)/4,z),polar(b,r*j/4,z),mat)
 }
}
plate(1,-.12,2);
rim(1.02,.008,.044,.14,0,240);rim(.975,.035,.014,.023,1);
rim(.749,.045,.024,.06,0);rim(.703,.038,.009,.012,0);
plate(.974,.018,3);
for(let j=0;j<72;j++){
 const a=j*TAU/72;orb(...polar(a,1.003,.025),j%6?.008:.021,j%6?1:4,6)
}
for(const p of [[-.31,.32,.017,.235,30,.34],[.069,.425,-.013,.144,18,-.567],[.38,.27,.009,.207,26,.392],[-.57,.093,-.018,.129,16,-.637],[.561,-.095,-.012,.149,18,-.566],[.286,-.35,.021,.206,26,.392],[-.132,-.364,.007,.212,26,-.392],[-.463,-.235,.014,.14,18,.566],[.15,-.57,-.014,.091,12,-.85],[0,0,-.048,.158,20,.51]])gear(...p);
center=[0,0,0];speed=0;
rim(.63,.037,.008,.01,0);rim(.295,.036,.007,.009,1);
function pointer(which,L,W){
 for(let s of [-1,1]){
 let a=[0,-.148,.084],b=[s*W,.1,.083],c=[s*W*.41,L*.64,.085],d=[0,L,.086],e=[0,.33,.108];
 face(a,b,c,e,5,which,which);face(e,c,d,null,5,which,which)
 }
}
pointer(.11,.62,.051);pointer(.41,.758,.038);pointer(.81,.92,.009);
orb(0,0,.101,.063,0);
// Great circles and moving planet mounts.
for(let k=0;k<6;k++){
 let R=[1.105,1.174,1.43,1.71,2.31,1.91][k];
 let mat=10+k;
 for(let i=0;i<300;i++){
  let a=i*TAU/300,b=(i+1)*TAU/300,w=k<2?.0037:.003;
  face(polar(a,R-w),polar(a,R+w),polar(b,R+w),polar(b,R-w),mat);
  if(k===0||k===1&&i%5===0){
   let l=R+(i%25===0?.071:i%5===0?.031:.015);
   face(polar(a-.0016,R),polar(a+.0016,R),polar(a+.0016,l),polar(a-.0016,l),mat)
  }
 }
 for(let i=0;i<(k<2?4:3);i++)orb(...polar(i*TAU/(k<2?4:3)+k*1.72,R),i===0&&k>1?.061:i===1?.032:.017,mat,12)
}
const body=new Float32Array(mesh);mesh=[];
function grid(nx,ny,mat,z){
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
 const p=(u,v)=>[u/nx-.5,v/ny-.5,z];
 face(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),mat,rand())
 }
}
grid(68,21,6,0);grid(128,32,7,0);
const figures=new Float32Array(mesh);mesh=[];
function point(x,y,z,k,a=rand(),b=rand(),c=rand(),d=rand()){dust.push(x,y,z,k,a,b,c,d)}
// Winding paths around the clock, one pearl for each day.
for(let i=0;i<365;i++)point(...polar(i*TAU/365,1.059,.016),0,i/365);
for(let i=0;i<6;i++)for(let j=0;j<3;j++)point(...polar(j*TAU/(i<2?4:3)+i*1.72,[1.105,1.174,1.43,1.71,2.31,1.91][i]),1,i,j);
for(let i=0;i<6;i++)point(0,0,0,2,i);
for(let i=0;i<110000;i++){
 let x=rand()-.5,y=rand()-.5,z=rand(),k=i%10;
 if(k<3)point(x*3.2,y*1.38,z,3);
 else if(k===3||k===4)point(x,y,z,4);
 else if(k<7)point(x,y,z,5);
 else point(x,y,z,6,Math.floor(rand()*24),rand(),rand(),rand());
}
const stars=new Float32Array(dust);
mesh=[];
for(let i=0;i<1780;i++){
  center=[rand(),rand(),rand()];
  let r=.018+.106*rand()**3,b=[0,r*1.85,0],a=[0,-r,0],sides=4;
  for(let j=0;j<sides;j++){
   let p=polar(j*TAU/sides,.38*r),q=polar((j+1)*TAU/sides,.38*r);
   p=[p[0],0,p[1]];q=[q[0],0,q[1]];
   face(a,p,q,null,8,center[2]);face(b,q,p,null,8,center[2])
  }
}
const pieces=new Float32Array(mesh);
const noise=Uint8Array.from({length:256*256*4},()=>rand()*256);
return {body,figures,stars,pieces,noise};
}
