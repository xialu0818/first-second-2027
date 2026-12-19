'use strict';
const sharedGL=`
precision highp float;
precision highp int;
uniform vec4 sim;
uniform vec4 cam;
uniform vec2 pixels;
uniform vec2 mouse;
#define t sim.x
#define m sim.y
#define lowFX sim.z
#define A cam.x
#define R cam.y
#define Y cam.z
#define PI 3.14159265
#define TAU 6.2831853
#define S(a,b,x) smoothstep(a,b,x)
#define sat(x) clamp(x,0.,1.)
float bell(float x){return exp(-x*x);}
float hash(float x){return fract(sin(x*47.302)*3491.875);}
mat2 rot(float a){float u=cos(a),v=sin(a);return mat2(u,v,-v,u);}
vec3 gold=vec3(1.,.59,.218),ivory=vec3(1.,.874,.58),ice=vec3(.405,.697,1.);
float fall(){return max(S(14.36,16.3,t),S(12.9,13.,t)*(1.-S(13.,14.,t))*sat(sim.w*.14))*(1.-S(16.78,17.55,t));}
float dive(){return step(0.,t)*(1.-S(.08,6.9,t))*(1.-lowFX);}
float wind(){return m+.16*max(0.,t-7.)*max(0.,t-7.)+sim.w;}
vec3 orbit(vec3 p,float k){
 p.xy=rot((.028+.012*k)*m*(k==0.||k==2.||k==4.?1.:-1.)+S(9.,17.,t)*k+sim.w*.24)*p.xy;
 if(k>=2.){
  p.yz=rot((k==2.?1.25:k==3.?1.29:k==4.?1.47:1.48)+.054*cos(.34*m+k))*p.yz;
  p.xy=rot((k==2.?.68:k==3.?-.54:k==4.?.238:-.128)+.048*sin(m*.22+k))*p.xy;
  p.z-=.92;
 }
 return p;
}
vec3 watch(vec3 p){
 float d=dive(),l=1.-lowFX;
 p.xy+=vec2(.30,-.325)*d;
 p.xy=rot(d*(-.34+.068*t)+.027*sin(m*.3)*l)*p.xy;
 p.xz=rot(l*(.105*sin(m*.34)+mouse.x*.15+.64*d+.41*sin(t*.87)*S(7.8,12.,t)))*p.xz;
 p.yz=rot(l*(.065*cos(m*.42)+mouse.y*.09-.51*d))*p.yz;
 return p;
}
vec4 project(vec3 p){
 float w=6.-p.z;
 return vec4(p.x*12.*R/A,p.y*12.*R+2.*Y*w,w*1.006-.24,w);
}
vec4 screenAt(vec2 p){return vec4(p*2./vec2(A,1.),.999,1.);}
float after(){return max(0.,t-18.);}
float flip(){return (1.-lowFX)*(.19*sin(m*.49)+.87*bell((t-25.9)*.83));}
float shapeSize(){return min(1.,A/.99);}
vec3 burst(float r,float a,float b){
 float age=after(),power=1.-exp(-age*3.7)+.096*age;
 vec3 q=vec3(cos(a)*r,sin(a)*r*.72,(b-.37)*11.);
 q.xy=rot(age*.09)*q.xy;
 return q*power;
}
`;
const quadGL=`out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}`;
const skyGL=`
in vec2 uv;
out vec4 color;
uniform sampler2D tex0,tex1;
float n(vec2 p){return texture(tex0,p/256.).r;}
float fb(vec2 p){float w=.53,u=0.;for(int i=0;i<8;i++){u+=n(p)*w;p=rot(.76)*p*2.07+13.47;w*=.498;}return u;}
void main(){
 vec2 p=(uv-.5)*vec2(A,1.)-vec2(0.,Y);
 float d=length(p),bh=fall(),g=bh*.205*min(1.,A*1.52);
 vec2 q=p*(1.-g*g/max(.00001,d*d));
 q=rot(.037*sin(m*.14)+.46*bh+.14*bell((t-21.)*.47))*q;
 q+=mouse*.018;
 vec3 c=texture(tex1,.5+q/vec2(3.7,2.25)+.012*vec2(sin(m*.11),cos(m*.08))).rgb;
 c*=.66-.39*S(13.,17.,t)+.073*S(26.,30.,t); c+=vec3(.05,.08,.18)*bell(d*3.6);
 c*=1.-.58*S(.4,1.25,d);
 c+=mix(vec3(.32,.11,.028),vec3(.055,.185,.4),S(-.4,.42,p.x))*.4*bell(16.*(d-R*1.03))*(1.-S(12.,17.,t));
 if(bh>.003){
  vec2 v=rot(-.32+.031*sin(m))*p/max(.0001,g);
  float r=length(v),an=atan(v.y,v.x);
  float arc=length(vec2(v.x,v.y*6.));
  float a=atan(v.y*6.,v.x),x=abs(v.x);
  float stripe=abs(v.y+.145*sqrt(max(.0,5.-x*x)));
  float disc=length(vec2(v.x,(v.y+.23)*5.7));
  float tex=.4+.84*fb(vec2(disc*6.,a*1.1+m*2.));
  vec3 sun=mix(vec3(1.,.255,.041),ivory,.78*bell(stripe*12.));
  vec3 ring=vec3(1.,.37,.085)*(.6+fb(vec2(an*6.+m*3.,r*30.)))*exp(-abs(r-1.1)*6.);
  ring+=vec3(1.,.94,.76)*bell((r-1.012)*87.);
  ring+=.55*gold*bell((r-1.18)*41.)*(.53+.47*sin(r*97.+an*3.+m*6.));
  c=mix(c,vec3(.002),bh*(1.-S(.94,1.1,r)));
  c+=ring*bh*S(.95,1.045,r);
  c+=bh*sun*tex*(.47*exp(-stripe*5.)+1.92*bell(stripe*38.)+.55*bell((stripe-.074)*57.))*exp(-.15*x*x);
 }
 c+=ivory*bell(87.*d)*S(16.98,17.59,t)*(1.-step(18.,t));
 color=vec4(c,1.);
}`;
const nebulaGL=`
in vec2 uv;uniform sampler2D tex0;out vec4 color;
float n(vec2 p){return texture(tex0,p/256.).g;}
float fb(vec2 p){float a=.0,w=.5;for(int i=0;i<9;i++){a+=w*n(p);p=rot(.77)*p*2.1+7.;w*=.52;}return a;}
void main(){
 vec2 p=(uv-.5)*vec2(3.7,2.25);
 vec2 q=rot(-.275)*p;
 float a=fb(q*vec2(3.,4.7)+4.8),b=fb(q*vec2(5.,13.)+3.45*a),e=fb(q*vec2(9.,18.)+4.*b);
 float y=q.y+.098*sin(5.*q.x)+.45*(a-.5)+.096*(e-.5);
 float fog=pow(max(.0,b+.7*e+.3*a-.68),2.);
 vec3 c=vec3(.008,.012,.049)+vec3(.026,.04,.129)*a;
 c+=vec3(.078,.125,.33)*fog*3.4*bell(y*3.);
 c+=mix(vec3(.46,.177,.236),vec3(.071,.312,.73),S(.4,.59,a))*fog*2.18*bell(y*7.);
 c+=mix(vec3(.77,.375,.133),vec3(.32,.48,.89),S(-.55,.39,q.x))*fog*2.8*bell(y*23.);
 c+=vec3(.22,.08,.24)*bell((y+.085)*19.)*fog;
 color=vec4(c,1.);
}`;
const solidVS=`
layout(location=0) in vec3 pos;
layout(location=1) in vec3 nor;
layout(location=2) in vec3 center;
layout(location=3) in vec4 attr;
out vec3 P,N,B;
out vec2 U;flat out float K;flat out float ID;
void main(){
 float k=attr.x,id=attr.z;
 K=k;ID=id;vec3 p=pos,n=nor;
 float spin=attr.y*wind();
 if(k==5.){
  float hand=attr.w;
  spin=(hand<.3?.96:hand<.6?-.97:-3.57-.105*floor(m))-(hand<.3?1.:hand<.6?2.:3.)*(S(6.,15.,t)*TAU+sim.w);
 }
 p.xy=rot(spin)*p.xy;n.xy=rot(spin)*n.xy;
 p+=center;U=vec2(.5+p.x/1.948,.5-p.y/1.948);
 float v=hash(id+.074);
 if(k>=10.)p=orbit(p,k-10.);
 if(k==6.||k==7.){
  U=vec2(.5+pos.x,.5-pos.y);
  p=vec3(pos.xy*vec2(2.02,.505),.18);
  if(k==6.){
   p.xy*=mix(1.,1.28,S(7.76,8.,t));
   p.y-=.013;
  }else{
   float f=S(22.9+id*1.18+pos.x,26.3+id*1.9+pos.x,t);
   p=vec3(pos.xy*vec2(5.22,1.305)*shapeSize(),0.);
   p.xz=rot(flip())*p.xz;
   vec3 from=vec3(cos(id*TAU)*5.,sin(id*TAU)*4.,(v-.5)*6.);
   p+=from*(1.-f)*S(20.6,21.8,t);
  }
 }
 if(k==8.){
  float age=after(),j=S(21.4,27.4,t);
  p.xy=rot(age*(v+.8)*1.5)*p.xy;n.xy=rot(age*(v+.8)*1.5)*n.xy;
  p.yz=rot(age*(1.+id))*p.yz;n.yz=rot(age*(1.+id))*n.yz;
  vec3 from=burst(.6+center.x*5.4,center.y*TAU,center.z);
  from.xz=rot(j*TAU)*from.xz;
  p=from*(1.-j)+p*(1.-j)*S(0.,.16,age)*S(.13,1.68,6.-from.z);
 }
 if(k!=7.&&k!=8.){
  p=watch(p);
  float f=S(13.27+.91*v,16.8+id*.4,t);
  p.xy+=vec2(sin(id*719.),cos(id*401.))*sin(f*PI)*.35;
  p.z+=sin(id*42.)*sin(f*PI);
  p.xy=rot(f*(2.75+v*2.2))*p.xy;
  p*=1.-f;
  if(k==6.&&t>=12.)p=mix(p,vec3(pos.xy*vec2(2.35,.5875),.7),S(12.,13.,t));
 }
 B=pos;P=p;N=n;
 gl_Position=project(p);
 if((k==6.&&t>=18.)||(k==7.&&t<18.)||(k==8.&&(t<18.||t>27.4))||(k!=6.&&k!=7.&&k!=8.&&t>=17.2))gl_Position=vec4(2.);
}`;

const solidFS=`
in vec3 P,N,B;
in vec2 U;flat in float K;flat in float ID;
uniform sampler2D tex0,tex1;
out vec4 color;
float h2(vec2 p){return fract(sin(dot(p,vec2(47.62,19.357)))*4178.318);}
float cell(vec2 p){
 vec2 k=floor(p);return h2(k+step(1.,fract(p.x)+fract(p.y))*96.);
}
vec3 number(vec2 coord, float idx){
 vec2 st=(vec2(mod(idx,2.),floor(idx/2.))+coord)/vec2(2.,7.);
 vec4 f=texture(tex1,st);
 float dist=(f.g*255.-127.)/2.5;
 vec2 dn=(f.ba*255.-128.)/120.;
 float rim=1.-S(4.,9.,dist);
 vec2 q=coord*vec2(4.,1.);
 float y=1.-coord.y;
 float k=cell(q*28.),l=cell(q*55.+k);
 float gleam=bell(14.*(q.x-2.-.55*q.y-1.74*sin(m*1.12)));
 float stripe=sin(y*14.+.88*sin(m*.75+q.x)+q.x*.75);
 float g=.42+.31*stripe+.34*bell((y-.67)*10.);
 vec3 metal=mix(vec3(.48,.206,.039),vec3(1.,.92,.65),sat(g));
 metal+=.24*bell((stripe-.65)*6.)*ivory+.09*k+gleam;
 metal=mix(metal,mix(vec3(.37,.125,.01),vec3(1.4,1.12,.73),sat(.55+dot(dn,vec2(.42,.87))+.18*sin(m+q.x*11.))),rim);
 vec3 cut=mix(vec3(.084,.134,.36),vec3(1.03,.91,.78),.42*k+.56*l+.28*sin(k*33.+m*1.6));
 cut+=pow(.5+.5*sin(m*2.7+k*333.+l*5.),9.)*vec3(.53,.78,1.1);
 if(K==7.){
   float fill=S(21.9,28.4,t);
   float inside=S(9.,12.,dist);
   if(t<21.){if(dist>4.)discard;return ivory*(1.-S(19.24,21.,t));}
   metal=mix(metal,cut*.74+.052*gold+.71*gleam,inside*.97);
   metal*=(.69+.10*fill)*S(21.,23.2,t);
   metal+=.7*S(21.,23.,t)*ivory*bell((dist-9.)*1.02);
 }else{
   if(t<8.)metal=mix(metal,cut,.56*S(8.,16.,dist));
   else metal+=.37*ivory*exp(-4.*fract(t));
 }
 return metal+.58*ivory*bell((dist-1.4)*.66);
}
void main(){
 float k=K;
 vec3 n=normalize(N+vec3(.000001)),v=normalize(vec3(0.,0.,6.)-P);
 vec3 d=reflect(-v,n);
 float ang=atan(P.y,P.x);
 float sun=.52+.32*sin(ang*4.+m*.43)+.27*sin(ang*7.-m*.35);
 float env=sin(d.x*8.+d.y*3.+d.z*4.+m*.63);
 float spec=bell(5.*(env-.79))+.66*bell((env+.6)*11.);
 vec3 c=mix(vec3(.32,.106,.019),vec3(.99,.721,.31),sat(.19+.67*sun+.19*d.y))+.54*ivory*spec;
 c*=.79;if(k==1.)c*=vec3(.68,.56,.52);
 if(k==2.){
   float r=length(B.xy);
   c=vec3(.018,.04,.102)+.046*vec3(.13,.31,1.)*(1.+sin(r*380.+sin(ang*63.)*3.));
   c+=gold*.26*bell((r-.567)*250.);
   c+=ice*pow(h2(floor(B.xy*275.)),103.)*.46;
 }
 if(k==3.){
   if(length(B.xy)<.648)discard;
   c=texture(tex0,U).rgb*(.85+.37*sun+.16*sin(m+P.x*6.));
 }
 if(k==4.)c=ivory*(.7+spec);
 if(k>=10.)c=mix(c,ivory,.24)*(.63+.31*sun+.14*spec);
 if(k==5.)c=.87*ivory+.21*spec;
 if(k<6.){
  c*=1.-.79*(1.-S(.18,.32,abs(P.y)))*(1.-S(.44,.73,abs(P.x)))*S(2.,6.,t+.001+10.*(1.-step(0.,t)));
  c*=1.-.49*S(7.8,8.,t);
  if(t>12.4){
   float f=length(B.xy),an=ang*3.18;
   float cracks=bell(19.*sin(an+sin(f*38.+an)*.11+sin(f*17.)*.35));
   c+=ivory*cracks*S(12.4,14.,t)*1.43;
  }
 }
 if(k==6.||k==7.){
   float idx=k==7.?1.:t>=8.?2.+ceil(18.-t):0.;
   vec2 st=(vec2(mod(idx,2.),floor(idx/2.))+U)/vec2(2.,7.);
   if(texture(tex1,st).r<.46)discard;
   c=number(U,idx);
 }
 if(k==8.){
  c=mix(vec3(.046,.087,.27),ice,.36+.42*env)+spec*ivory;
  c+=.14*(1.+cos(vec3(0.,2.,4.)+d.x*24.+d.y*18.));
  if(ID>.58)c=mix(c,gold,.54);
 }
 color=vec4(c,1.);
}`;
const starsVS=`
layout(location=0) in vec4 pos;
layout(location=1) in vec4 seed;
out vec3 tint;
out vec3 style;
vec3 palette(float x){
 return x<.24?ice:x<.43?vec3(.86,.52,1.):x<.75?gold:ivory;
}
void main(){
 float k=pos.w,a=seed.x,b=seed.y,c=seed.z,u=seed.w;
 vec3 p=pos.xyz;vec4 clip;
 float tw=.56+.42*sin(m*(.95+2.5*c)+b*136.);
 float size=3.,alpha=tw,ray=0.,tail=0.,an=0.;
 vec3 col=ivory;
 if(k<1.5){
   if(k<.5){p.xy=rot(.056*m)*p.xy;size=1.54+tw*3.;alpha=.46+.58*tw;}
   else {p=orbit(pos.xyz,a);size=b<.5?106.:40.;alpha=.66+.4*tw;ray=1.;}
   p=watch(p);clip=project(p);clip.z-=.006;
   alpha*=1.-S(13.3,15.,t);
 }else if(k<2.5){
   p=watch(vec3(cos(a*1.047+.45),sin(a*1.047+.45),.064));
   clip=project(p);size=75.+112.*tw;ray=1.;alpha=(.26+.69*tw)*(1.-S(12.9,14.,t));clip.z=0.;
 }else if(k<3.5){
   vec2 q=p.xy;float strength=fall();
   q*=1.-strength*(.37+.6*u)+.28*bell((t-19.)*.54);
   q=rot(.02*sin(.21*m)+strength*(1.+c))*q;
   q+=vec2(.0,Y*.53)+mouse*.013;
   clip=screenAt(q);col=palette(b);
   alpha=(.19+.77*tw)*(.25+u*.78);
   size=.87+3.46*pow(c,6.);
   if(c>.987&&a>.47){ray=1.;size=12.+29.*tw;alpha*=1.28;}
 }else if(k<4.5){
   float r=.65+2.3*pow(c,2.);
   float phi=b*TAU+m*.073+r;
   p=vec3(r*cos(phi),.18*r*sin(phi)+p.y*.26,r*sin(phi)*.78);
   p.xy=rot(.196+.17*sin(c*6.+.056*m))*p.xy;
   p.z-=.94;
   float f=S(13.,17.38,t);
   p.xy=rot(f*(b+2.)*2.)*p.xy;
   p*=1.-f;
   p.z-=1.41;
   if(t>=18.){
    p=vec3(pos.x*5.2,.53*pos.y-.52+.15*sin(pos.x*4.+m*.28),pos.z-.35);
    p.xy*=shapeSize();
   }
   clip=project(p);size=1.48+4.*pow(u,7.);
   alpha*=.64*(1.-S(16.7,17.46,t)+S(23.3,28.,t));col=palette(a);
   if(c>.989&&b>.78){ray=1.;size=55.*tw;}
 }else if(k<5.5){
   float age=after(),f=S(22.+u,27.5,t);
   p=burst(.25+5.5*a,TAU*b,c);
   p.xy=rot(f*TAU*1.23)*p.xy;
   p=mix(p,vec3(pos.x*3.61,1.08*pos.y,.13)*shapeSize(),f);
   clip=project(p);size=(2.2+5.*pow(u,5.))*clamp(6./clip.w,.45,2.);
   alpha=(.36+.67*tw)*step(18.,t)*(1.-S(.65,1.,f));
   tail=exp(-age*2.87)*(.52+.47*u);an=atan(p.y,p.x);
   col=palette(u);
   if(u>.973&&age>.8){size*=7.;ray=1.;}
   if(t>=27.5){
    float da=t-27.5;
    vec2 q=vec2(cos(b*TAU),sin(b*TAU))*(.05+.96*a)*(1.-exp(-da*2.4))*(1.-.41*u);
    q.y*=.68;
    clip=screenAt(q+vec2(.0,Y));
    size=1.5+3.*c;tail=.75*exp(-da*3.31);an=b*TAU;
    alpha=(1.-S(.25,1.95,da))*(.25+tw);
    col=mix(gold,ivory,c);
   }
 }else{
   // Alternating willow, falling diamonds, ring, double crown, cloud and heart.
   float j=a,kind=mod(j,6.);
   float launch=27.35+j*.606-S(4.,9.,j)*.56;
   float age=t-launch;
   float spread=1.-exp(-max(0.,age)*3.43);
   float theta=TAU*(floor(b*90.)/90.+.0015*u);
   float radius=(.139+.132*hash(j+2.74))*min(A*1.35,1.);
   vec2 center=vec2((hash(j+18.)-.5)*.89*A,.04+.34*hash(j+5.14));
   center=vec2((mod(j,2.)-.5)*(.46+.32*hash(j+4.73))*A, .052+.279*hash(j+1.59));
   if(A<1.)center.y=.225+.153*hash(j+1.59);
   if(j<2.)center=vec2((j-.5)*.614*A,A<1.?.277:.188);
   vec2 offset=vec2(cos(theta),sin(theta));
   float r=sqrt(c);col=palette(hash(j*3.+2.4));
   if(kind<.5){r=.54+.46*c;col=mix(gold,ivory,c);}
   else if(kind<1.5){col=mix(ice,vec3(1.),c);}
   else if(kind<2.5){offset.y*=.36;offset=rot(.64)*offset;r=.97+.05*c;}
   else if(kind<3.5){r=.48*step(.47,u)+.47;col=u<.47?ivory:vec3(1.,.38,.28);}
   else if(kind<4.5){col=mix(ice,vec3(.84,.22,1.),u);}
   else {offset=vec2(pow(abs(sin(theta)),3.)*sign(sin(theta)),(13.*cos(theta)-5.*cos(theta*2.)-2.*cos(3.*theta)-cos(4.*theta))/16.);r=.96+.06*c;col=vec3(1.,.34,.53);}
   float tr=pos.z*pos.z*(.87-.46*S(.25,1.6,age));
   vec2 dr=offset*radius*r*(spread+.066*age)*(1.-tr);
   dr.y-=(kind<.5?.056:.026)*age*age*(1.-tr);
   if(age<0.){dr=vec2(.0,age*1.23-tr*.32);col=ivory;}
   clip=screenAt(center+dr);clip.z=.971;
   alpha=(age<0.?.017:1.58)*step(-.53,age)*(1.-S(.48,2.87,age))*(.21+.93*tw)*max(.05,1.-tr*1.39);
   size=2.9+7.8*pow(u,6.);
   if(age>=0.){tail=.33*exp(-age*2.4);an=theta;}
   if(c>.976&&age>.16){size=23.*tw;ray=1.;}
 }
 gl_Position=clip;
 gl_PointSize=clamp((size+tail*86.)*pixels.y/960.,1.,482.);
 if(alpha<.005||clip.w<.1){gl_Position=vec4(3.,3.,0.,1.);gl_PointSize=1.;}
 tint=col*alpha;style=vec3(ray,tail,an);
}`;
const starsFS=`
in vec3 tint;in vec3 style;out vec4 color;
void main(){
 vec2 p=gl_PointCoord*2.-1.;
 float r=length(p);if(r>1.)discard;
 float a=exp(-6.*r*r);
 if(style.x>.5){
  vec2 q=abs(rot(.115*sin(m*.52))*p);
  a=exp(-12.*r)+.18*exp(-4.5*r)+(1.-r)*(exp(-min(q.x,q.y)*97.)+.51*exp(-abs(q.x-q.y)*115.-3.*r));
 }else if(style.y>.038){
  vec2 q=rot(style.z)*p;a=exp(-abs(q.y)*(3.+54.*style.y))*(1.-abs(q.x));
 }
 color=vec4(tint*a,1.);
}`;

const blurGL=`
in vec2 uv;uniform sampler2D tex0;out vec4 color;
uniform float stridePx;
void main(){
 vec2 s=vec2(stridePx)/vec2(textureSize(tex0,0));
 vec3 b=texture(tex0,uv).rgb*4.;
 b+=texture(tex0,uv+s).rgb+texture(tex0,uv-s).rgb+texture(tex0,uv+vec2(s.x,-s.y)).rgb+texture(tex0,uv+vec2(-s.x,s.y)).rgb;
 b*=.125;
 if(stridePx<1.)b*=S(.15,.76,max(max(b.r,b.b),b.g));
 color=vec4(b,1.);
}`;
const postGL=`
in vec2 uv;
out vec4 color;
uniform sampler2D tex0,tex1,tex2,tex3,tex4,tex5;
vec3 scene(vec2 p){
 vec3 c=texture(tex0,p).rgb;
 vec3 b=texture(tex1,p).rgb*.24+texture(tex2,p).rgb*.29+texture(tex3,p).rgb*.41+texture(tex4,p).rgb*.67;
 return c+b*vec3(.51,.42,.46);
}
void main(){
 vec2 p=(uv-.5)*vec2(A,1.)-vec2(0.,Y);
 float r=length(p),age=after();
 float k=exp(-age*4.8)*step(18.,t),amp=1.-lowFX*.9;
 vec2 w=uv+k*vec2(sin(age*118.),cos(age*138.))*.015*amp;
 vec3 c=scene(w);
 if(t>8.&&t<17.5)c+=gold*bell((r-fract(t)*.61)*100.)*.39*(1.-fract(t))*amp;
 if(t>18.&&t<20.5){
  float x=r-(sqrt(age+.002)-.04)*.97;
  c+=amp*exp(-age*1.84)*(ice*bell(x*75.)+vec3(.99,.35,.8)*.46*bell((x+.023)*92.)+gold*.84*bell((x-.024)*57.)+.46*ice*bell(x*12.));
 }
 if(t>27.){
  float dist=.16-uv.y;
  if(dist>.0){
   vec2 n=texture(tex5,vec2(p.x*.046+m*.002,dist*1.8-m*.01)).rg-.5;
   vec3 ref=scene(vec2(w.x,.16+dist*3.2)+n*(.018+dist*.4));
   c=mix(c,c*.4+ref*vec3(.34,.28,.24)*exp(-dist*9.),S(.0,.014,dist)*S(27.,31.,t));
  }
 }
 c+=ivory*.43*exp(-abs(p.y)*227.)*bell(p.x*2.)*S(23.,28.,t);
 c*=1.-.999*S(17.32,17.67,t)*(1.-step(18.,t));
 c+=vec3(1.,.923,.84)*amp*(k*2.18+.47*bell((t-27.5)*6.));
 if(t<0.)c*=1.-.8*(1.-S(.0,.39,uv.y));
 c*=1.-.41*S(.29,.77,length(uv-.5));
 c=1.-exp(-1.52*c);
 c+=.12*S(.59,1.,c);
 c+=(texture(tex5,gl_FragCoord.xy/256.).rrr-.5)*.005;
 color=vec4(c,1.);
}`;
const programs={nebula:[quadGL,nebulaGL],sky:[quadGL,skyGL],blur:[quadGL,blurGL],post:[quadGL,postGL],solid:[solidVS,solidFS],spark:[starsVS,starsFS]};
function ease(a,b,t){const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)}
function camera(t,m,aspect,soft=0){
 const home=t<0,dive=(1-ease(.08,6.9,t))*(1-soft),at=ease(17.95,18,t);
 const push=Math.exp(-(((t-26.05)*1.47)**2))*(1-soft);
 let scale=home?Math.min(.235,aspect*.347):Math.min(.327,aspect*.373)*(1+3.75*dive+.075*ease(7,13,t));
 let y=home?.171:0;
 if(at>0){
  scale=.275+push*.49-.039*ease(28.,37.,t);
  y=.078*ease(28.,35.,t);
 }
 return [aspect,scale,y,0]
}

