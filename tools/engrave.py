"""Rebuild the watch enamel and distance-field number textures."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np, math, os
os.chdir(Path(__file__).resolve().parents[1])

from scipy.ndimage import distance_transform_edt as edt,gaussian_filter
N=2048
def font(scale,w=480):
    f=ImageFont.truetype("assets/Cinzel.ttf",scale)
    f.set_variation_by_axes([w]);return f
def point(deg,r):
    a=math.radians(deg);return N/2+r*math.sin(a),N/2-r*math.cos(a)
def textCenter(d,x,y,t,f,fill):
    l,u,r,b=d.textbbox((0,0),t,font=f)
    d.text((x-(l+r)/2,y-(u+b)/2),t,font=f,fill=fill)
def dial():
    y,x=np.mgrid[-1024:1024,-1024:1024].astype(float)
    r=np.hypot(x,y);a=np.arctan2(y,x)
    pat=(np.sin(r*.65+np.sin(a*78)*6)*.5+np.sin(a*300)*.25)
    v=np.clip(.48+.18*np.sin(a*3)+.08*pat+.27*np.cos(a*2-r*.02),0,1)
    sky=np.stack([9+v*22,13+v*32,31+v*45,255.*(r<=1024)],axis=-1)
    im=Image.fromarray(sky.astype('uint8'));d=ImageDraw.Draw(im)
    for k in range(244):
        t=k*360/244
        d.line([point(t,691),point(t+5,737),point(t+12,692)],(139,99,52),1)
    for rr,weight in [(690,5),(697,2),(731,2),(752,5),(763,2),(896,2),(905,4),(959,4),(971,3),(1008,2)]:
        d.ellipse((1024-rr,1024-rr,1024+rr,1024+rr),outline=(236,178,91),width=weight)
    for i in range(360):
        ang=i
        big=i%30==0;mid=i%6==0
        d.line([point(ang,954),point(ang,912 if mid else 932)],(254,212,131),9 if big else 5 if mid else 2)
        x,y=point(ang,989);q=5 if mid else 3
        d.ellipse((x-q,y-q,x+q,y+q),fill=(251,194,116))
    f=font(130,510)
    for i,roman in enumerate('XII I II III IV V VI VII VIII IX X XI'.split()):
        t=30*i
        small=Image.new('RGBA',(330,160))
        textCenter(ImageDraw.Draw(small),165,80,roman,f,(255,227,166,255))
        small=small.rotate(-t+(180 if i in (4,5,6,7,8) else 0),resample=Image.Resampling.BICUBIC,expand=True)
        x,y=point(t,830);im.alpha_composite(small,(round(x-small.width/2),round(y-small.height/2)))
        x,y=point(t+15,830)
        d.polygon([(x,y-14),(x+6,y),(x,y+14),(x-6,y)],(250,199,114))
    im.save('assets/enamel.webp',quality=96,method=4)
def figures():
    # 13 tiles, each 1536 x 384. One tile per row in two columns.
    atlas=Image.new('RGBA',(3072,2688))
    for i,text in enumerate(['2026','2027']+[str(j) for j in range(11)]):
        tmp=Image.new('L',(1536,384));d=ImageDraw.Draw(tmp)
        textCenter(d,768,192,text,font(416,570),255)
        z=tmp.getbbox()
        tmp=tmp.crop(z)
        tw=min(1440,round(314*tmp.width/tmp.height))
        tmp=tmp.resize((tw,314),Image.Resampling.LANCZOS)
        dest=Image.new('L',(1536,384));dest.paste(tmp,((1536-tw)//2,35))
        m=np.array(dest);inside=m>127
        dist=edt(inside)-edt(~inside)
        dy,dx=np.gradient(gaussian_filter(dist,1.45))
        rgba=np.stack((m,np.clip(127+dist*2.5,0,255),128+dx*120,128+dy*120),axis=-1).astype('uint8')
        rgba[dist < -6]=[0,80,128,128];rgba[dist>13,2:]=128;rgba[dist>18,1]=178
        atlas.paste(Image.fromarray(rgba),(i%2*1536,i//2*384))
    atlas.save('assets/numbers.png',optimize=True)
if __name__=='__main__':dial();figures()

