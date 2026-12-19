"""Offline edition. Run node tools/export.cjs first. Requires PIL, ModernGL, FFmpeg."""
from pathlib import Path
import sys,os,time,json,math,subprocess as sp
root=Path(__file__).resolve().parents[1]
os.chdir(root.parent/'Beyond-Work')

import moderngl as gl
from PIL import Image,ImageFont,ImageDraw,ImageFilter
portrait='portrait' in sys.argv
movie='movie' in sys.argv
w,h=(1080,1920) if portrait else (3840,2160)
tag='vertical' if portrait else 'wide'
ctx=gl.create_standalone_context(require=430)
print(ctx.info['GL_RENDERER'])
D=json.loads(Path('scene.json').read_text(encoding='UTF8'))
G=D['programs']
pre='#version 430 core\n'+D['sharedGL'].split('precision highp int;')[1]
def frame(width,height,n=4,depth=False,samples=0,f='f1'):
    im=ctx.texture((width,height),n,samples=samples,dtype=f)
    if not samples:im.repeat_x=im.repeat_y=False
    return ctx.framebuffer([im],ctx.depth_renderbuffer((width,height),samples=samples) if depth else None)
def tex(buf):return buf.color_attachments[0]
def s(a,b,x):
    v=min(1,max(0,(x-a)/(b-a)));return v*v*(3-2*v)
def asset(fn):
    im=Image.open(root/'assets'/fn).convert('RGBA')
    a=ctx.texture(im.size,4,im.tobytes());a.repeat_x=a.repeat_y=False
    a.build_mipmaps()
    return a
def text():
    im=Image.new('L',(w,h));d=ImageDraw.Draw(im)
    def line(msg,y,f,size):
        ft=ImageFont.truetype(f,size)
        d.text((w//2,h*y),msg,font=ft,anchor='mm',fill=255,stroke_width=0 if portrait else 1)
    def rule(y):
        y*=h;cx=w/2;u=w*.12
        for i in (-1,1):d.line((cx+i*u,y,cx+24*i,y),fill=145,width=2)
        d.polygon([(cx,y-21),(cx+4,y-4),(cx+15,y),(cx+4,y+4),(cx,y+21),(cx-4,y+4),(cx-15,y),(cx-4,y-4)],fill=240)
    line('May all your dreams find their way to you.',.651,'C:/Windows/Fonts/GARAIT.TTF',53 if portrait else 123)
    line('愿 你 心 之 所 向 ， 终 有 所 达',.724,'C:/Windows/Fonts/STSONG.TTF',39 if portrait else 68)
    rule(.788)
    b=Image.merge('RGB',[im,im.filter(ImageFilter.GaussianBlur(6)),im.filter(ImageFilter.GaussianBlur(20))])
    return ctx.texture(im.size,3,b.tobytes())
title=text();enamel=asset('enamel.webp');numbers=asset('numbers.png')
grain=ctx.texture((256,256),4,Path('noise.bin').read_bytes())
G['post'][1]=G['post'][1].replace('in vec2 uv;','in vec2 uv;uniform sampler2D tex6;').replace('color=vec4(c,1.);','''
 if(t>34.4){
  vec3 txt=texture(tex6,vec2(uv.x,1.-uv.y)).rgb;
  float a=S(34.4,36.6,t-uv.x*.78);
  float light=bell((uv.x-(t-36.)*.236)*14.);
  c*=1.-.54*a*bell((uv.y-.32)*8.);
  c+=a*(txt.g*.25+txt.b*.69)*gold;
  c=mix(c,mix(ivory,vec3(1.,.98,.91),.29+light),a*txt.r);
 }
 if(t>=0.)c*=S(0.,.96,t)*(1.-S(42.54,44.97,t));
 color=vec4(c,1.);''')
G['pack']=[G['post'][0],'''
uniform sampler2D tex0;out float value;
void main(){
 ivec2 p=ivec2(gl_FragCoord.xy);
 ivec2 z=textureSize(tex0,0);
 if(p.y<z.y){
 vec3 c=texelFetch(tex0,ivec2(p.x,z.y-1-p.y),0).rgb;
 value=(16.+219.*dot(c,vec3(.2126,.7152,.0722)))/255.;
 }else{
 vec3 c=texture(tex0,vec2((p.x/2)*2+1,z.y-1-(p.y-z.y)*2)/vec2(z)).rgb;
 value=(128.+224.*dot(c,(p.x%2==0?vec3(-.114572,-.385428,.5):vec3(.5,-.454153,-.045847))))/255.;
 }
}''']
shaders={};arrays={}
for name,(vs,fs) in G.items():
    prog=ctx.program(vertex_shader=pre+vs,fragment_shader=pre+fs);shaders[name]=prog
    for i in range(7):
        if 'tex'+str(i) in prog:prog['tex'+str(i)].value=i
    if name in ('solid','spark'):
        for obj in (['stars'] if name=='spark' else ['body','figures','pieces']):
            vbo=ctx.buffer(Path(obj+'.bin').read_bytes())
            fmt=('4f 4f','pos','seed') if name=='spark' else ('3f 3f 3f 4f','pos','nor','center','attr')
            arrays[obj]=ctx.vertex_array(prog,[(vbo,*fmt)])
    else:arrays[name]=ctx.vertex_array(prog,[])
ctx.enable(gl.PROGRAM_POINT_SIZE)
uniforms={'pixels':(w,h),'mouse':(0.,0.)}
def draw(key,*imgs):
    k='solid' if key in ['body','figures','pieces'] else 'spark' if key=='stars' else key
    prog=shaders[k]
    for n,v in uniforms.items():
        if n in prog:prog[n].value=v
    for i,im in enumerate(imgs):im.use(i)
    arrays[key].render(mode=gl.POINTS if key=='stars' else gl.TRIANGLES,vertices=-1 if k in ('solid','spark') else 3)
space=frame(6144,3744)
space.use();draw('nebula',grain)
base=frame(w,h);multi=frame(w,h,4,True,4);output=frame(w,h)
blooms=[frame(w//i,h//i) for i in (2,4,8,16,32)]
def render(t):
    aspect=w/h
    dive=1-s(.08,6.9,t)
    r=min(.235,aspect*.347) if t<0 else min(.327,aspect*.373)*(1+3.75*dive+.075*s(7,13,t))
    y=.171 if t<0 else 0
    if t>=18:
        r=.275+.49*math.exp(-((t-26.05)*1.47)**2)-.039*s(28,37,t)
        y=.078*s(28,35,t)
    uniforms.update(cam=(aspect,r,y,0),sim=(t,max(.01,t),0,0))
    multi.use();multi.clear()
    draw('sky',grain,tex(space))
    ctx.enable(gl.DEPTH_TEST)
    if t<17.2:draw('body',enamel,numbers)
    if 18<=t<27.4:draw('pieces',enamel,numbers)
    draw('figures',enamel,numbers)
    ctx.enable(gl.BLEND);ctx.blend_func=gl.ONE,gl.ONE;multi.depth_mask=False
    draw('stars')
    multi.depth_mask=True;ctx.disable(gl.BLEND|gl.DEPTH_TEST)
    ctx.copy_framebuffer(base,multi)
    src=base
    for j,fb in enumerate(blooms):
        fb.use();shaders['blur']['stridePx'].value=1.46 if j else .78
        draw('blur',tex(src));src=fb
    output.use();draw('post',tex(base),tex(blooms[0]),tex(blooms[1]),tex(blooms[2]),tex(blooms[4]),grain,title)
if not movie:
    for t in [-1,1.7,6.74,10.2,14.24,15.87,17.17,18.67,22.8,25.2,28.8,31.74,38.5]:
        render(t)
        im=Image.frombytes('RGB',(w,h),output.read(components=3,alignment=1)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        im.resize((396,704) if portrait else (960,540),Image.Resampling.LANCZOS).save(tag+str(t)+'.jpg',quality=94)
        if not portrait and t in (6.74,31.74,38.5):im.save('big'+str(t)+'.jpg',quality=97)
    print(ctx.error)

if movie:
    accum=frame(w,h,f='f2');nv=frame(w,h*3//2,n=1)
    prog=ctx.program(vertex_shader=pre+G['post'][0],fragment_shader=pre+'''
    in vec2 uv;out vec4 c;uniform sampler2D inputTex;uniform float weight;
    void main(){c=texture(inputTex,uv)*weight;}''')
    blend=ctx.vertex_array(prog,[])
    cmd=['ffmpeg','-nostdin','-hide_banner','-loglevel','warning','-y','-f','rawvideo','-pix_fmt','nv12','-s',f'{w}x{h}','-framerate','60','-i','pipe:0','-an',
         '-c:v','h264_nvenc','-preset','p6','-tune','hq','-profile:v','high','-rc','vbr','-cq','16','-b:v','14M' if portrait else '81M','-maxrate','17M' if portrait else '130M','-bufsize','21M' if portrait else '148M','-rc-lookahead','24','-spatial-aq','1','-aq-strength','6','-bf','3','-g','120','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',tag+'.mp4']
    enc=sp.Popen(cmd,stdin=sp.PIPE,bufsize=w*h*2)
    start=time.time()
    for i in range(2700):
        sec=i/60
        samples=4 if 13<=sec<16.9 or 18<=sec<19.8 or 23<=sec<27.5 else 2
        for j in range(samples):
            render(sec+((j+.5)/samples-.5)*.56/60 if i%60!=0 else sec)
            accum.use()
            if j==0:accum.clear()
            ctx.enable(gl.BLEND)
            tex(output).use(0);prog['weight'].value=1./samples;blend.render(vertices=3)
            ctx.disable(gl.BLEND)
        nv.use();draw('pack',tex(accum))
        enc.stdin.write(nv.read(components=1,alignment=1))
        if i%300==0:print(tag,i,'of 2700',round(time.time()-start,2),'s',ctx.error,flush=True)
    enc.stdin.close()
    if enc.wait()!=0:raise RuntimeError('Encode failed')
    print('Encoded',time.time()-start,flush=True)
