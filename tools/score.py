"""Beyond 2026 — stereo orchestral chimes, glass and space textures. 48 kHz."""
import numpy as np, wave, os
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[2]/'Beyond-Work')
sr=48000;N=45*sr;pi=np.pi;T=2*pi
r=np.random.default_rng(241219)
dry=np.zeros((2,N));send=np.zeros_like(dry)
def seq(l):return np.arange(int(l*sr))/sr
def clamp(x):return np.clip(x,0,1)
def s(x):x=clamp(x);return x*x*(3-2*x)
def tone(n):return 440*2**((n-69)/12)
def add(start,x,amp,pan=0,wet=.35):
    i=round(start*sr);l=min(N-i,len(x))
    if l<=0:return
    y=amp*np.sqrt(np.array([[1.-pan],[1.+pan]])*.5)*x[:l]
    dry[:,i:i+l]+=y
    send[:,i:i+l]+=y*wet
def cloud(l,lo,hi):
    t=seq(l);n=len(t);freq=np.fft.rfftfreq(n,1/sr)
    a=np.fft.rfft(r.normal(size=n))
    a*=np.exp(-(freq/hi)**2)*clamp((freq-lo*.55)/lo)**2
    b=np.fft.irfft(a,n)
    return b/b.std()
def hand(t0,n,v=.12,pan=0,kind=0):
    f=tone(n)
    d=4.8 if kind==0 else 3.75
    t=seq(d)
    ratios=[(1,1,1.26),(2.002,.36,.65),(3.007,.113,.45),(4.012,.081,.19),(6.013,.043,.075)] if kind==0 else [(1,1,.83),(2.003,.33,.48),(2.713,.135,.23),(4.185,.056,.28),(5.231,.051,.14)]
    y=0.
    for m,g,b in ratios:
        if f*m>15100:continue
        phase=T*f*m*t
        y+=g*np.exp(-t/b)*(.72*np.sin(phase)+.28*np.sin(phase*1.0014))
    y*=s(t/.004)*s((d-t)/.32)
    add(t0,y,v,pan,.68)
def chord(t0,d,nn,amp,attack,release,opening=False):
    # Several independently bowed partials, each with a little phase drift.
    for j,n in enumerate(nn):
        f=tone(n);t=seq(d)
        fade=s(t/attack)*s((d-t)/release)
        for det,pan in [(-.0031,-.74),(.00025,.11),(.0034,.76)]:
            phase=T*t*f*(1+det)+.074*np.sin(t*30+r.uniform(0,T))+.16*np.sin(t*2+r.uniform(0,T))+r.uniform(0,T)
            y=np.sin(phase)+.34*np.sin(phase*2)+.156*np.sin(phase*3)+.082*np.sin(phase*4)
            if not opening:
                y+=.06*np.sin(5*phase)+.037*np.sin(6*phase)+.022*np.sin(7*phase)
            y*=fade*(.91+.09*np.cos(t*3.6+r.uniform(0,T)))
            add(t0,y,amp*(1 if j==0 else .72 if j<4 else .48)*.44,pan,.34)
def bass(t0,n,d,v):
    t=seq(d);x=t*tone(n)*T
    add(t0,(np.sin(x)+.35*np.sin(2*x)+.11*np.sin(3*x))*s(t/.16)*s((d-t)/1.1),v,0,.08)
def passby(t0,d,v,pan,bright=1):
    t=seq(d);u=t/d;env=np.sin(pi*u)**3
    z=cloud(d,185,1100*bright)+cloud(d,900,3900*bright)*.26
    phase=T*bright*(550*t+106*np.sin(u*pi)*d/pi)
    z=z+.31*np.sin(phase)+.12*np.cos(phase*1.997)
    add(t0,z*env*(1-u),v,pan,.38)
    add(t0,z*env*u,v,-pan,.38)
def explosion(start,v,brilliant):
    t=seq(4)
    for a,f,df,l,delay in [(.8,36,123,.67,.012),(.43,52,218,.32,0),(.36,32,36,1.23,.07)]:
        phi=T*(f*t+df*.132*(1-np.exp(-t/.132)))
        add(start+delay,np.sin(phi)*np.exp(-t/l)*s(t/.009)*s(4-t),v*a,0,.106)
    for pan in (-.82,.82):
        low=cloud(4,49,196)
        mid=cloud(4,165,1390)
        hi=cloud(4,1700,11000)
        y=low*.34*np.exp(-t/.94)+mid*.21*np.exp(-t/.35)+hi*.118*np.exp(-t/.163)
        add(start,y*s(t/.003)*s(4-t),v,pan,.53)
        add(start+.1,cloud(4,2200,7800)*np.exp(-t/1.1)*s(t/.27)*s(4-t),.016*v,pan,.72)
    # Small fragments of glass break up along separate stereo trajectories.
    for j in range(116):
        a=r.random()**2;f=r.choice([1174.66,1479.98,1760,2217.46,2637.02,3520])*r.uniform(.974,1.024)
        t=seq(.635);p=T*f*(t-.041*t*t)
        z=(np.sin(p)+.43*np.sin(1.499*p)+.16*np.sin(2.79*p))*np.exp(-t/r.uniform(.029,.12))*s(t/.0012)*s((.635-t)/.09)
        add(start+.026+2.7*a,z,v*(1-.76*a)*r.uniform(.005,.028),r.uniform(-1,1),.69)
    if brilliant:
        for j,n in enumerate([74,81,86,90,93,98]):hand(start+.067*j,n,.103-.009*j,(-1)**j*.26,1)


def tick(at,i):
    t=seq(.2)
    click=(cloud(.2,2000,9800)*.37+np.sin(t*T*(1900+450*(i%2))))
    add(at,click*np.exp(-t*116)*s(t/.00081),.089,.46*(-1)**i,.31)
    add(at+.034,np.sin(t*T*1170)*np.exp(-t*55)*s(t/.001),.024,-.3,.19)
def toll(at,v,f):
    for a,k in zip([1.,.54,.29,.37,.22,.13,.08],[1.,2.002,2.396,3.004,4.02,5.1,7.07]):
        t=seq(3.8)
        y=np.sin(t*T*f*k+.064*np.sin(t*15))*np.exp(-t*(.92+k*.64))*s(t/.008)*s((3.8-t)/.5)
        add(at,y,v*a,np.sin(at+k)*.25,.69)
    t=seq(.72)
    add(at+.006,np.sin(T*(44*t+5.3*(1-np.exp(-22*t))))*s(t/.007)*np.exp(-6*t)*s((.72-t)/.04),v*1.37)
for i in range(35):tick(.03+i/2,i)
for i in range(10):toll(8+i,.149+.007*i,146.832)
for t0,d,notes,amp,a,rel in [
 (0,6,[38,45,50,53,57,64],.11,3,1.96),(4.15,5.45,[34,41,50,53,57,62],.111,2.2,1.85),
 (8,6,[38,45,50,57,64],.094,1.48,2.64),(12,5.55,[33,45,52,58,61,69],.116,3.3,.68),
 (18.08,6.19,[35,47,54,57,62,66,73],.125,1.6,1.82),(22.03,4.49,[43,50,55,59,62,69],.112,1.4,1.05),
 (25.02,3.28,[45,52,57,62,64,71],.129,1.9,.81),(27.5,5.86,[38,50,57,62,66,69,76],.156,.73,2.08),
 (31.24,4.39,[42,49,54,57,61,69],.114,1.17,1.65),(34.24,4.73,[43,50,55,59,62,69],.114,1.8,1.71),
 (37.62,7.3,[38,50,57,62,66,73,76],.122,1.7,4.76)]:
    chord(t0,d,notes,amp,a,rel,t0<8 or t0>34)
    bass(t0,notes[0]-12*(notes[0]>=41),d,.101)
for j,n in enumerate([74,81,76,77,69,74,77,81,84,81]):
    hand(.7+.722*j,n,.066 if j%3 else .094,np.cos(j)*.46,j%2)
for j,n in enumerate([74,76,77,81,86,88,89,93]):
    hand(12.21+.439*j,n,.049,.47*np.sin(j*2),1)
for pan in (-.73,.73):
    t=seq(4.5);u=t/4.5
    add(13.,cloud(4.5,80,310)*u**1.5*s((1-u)/.082),.168,pan,.13)
    add(13.,cloud(4.5,850,3300)*u**2*s((1-u)/.1),.075,pan,.26)
    add(13.,np.sin(T*(37*t+17*t**1.9))*u**2*s((1-u)/.065),.12,pan,.14)
    t=seq(3.8);u=t/3.8
    add(23.76,cloud(3.8,144,1745)*u**2*s((1-u)/.11),.091,pan,.31)
for i in range(47):
    t=seq(.43);f=r.uniform(2400,5670);x=r.random()
    add(12.96+3.4*x,np.sin(T*f*t)*s(t/.0009)*np.exp(-t*23),.021,r.uniform(-.82,.82),.6)
explosion(18,.91,False)
explosion(27.5,.67,True)
for onset in [18.03,27.53]:toll(onset,.17,293.664)
for onset,d,v,p,b in [(1.12,2.31,.027,.82,.47),(5,2.3,.037,-.77,.64),(14.57,2.12,.055,-.73,.6),(18.44,1.33,.075,.91,.64),(19.2,1.7,.058,-.87,1.13),(20.76,1.33,.04,.78,.72),(24.8,2.25,.067,-.94,.8),(29.6,3.08,.029,.66,.85)]:passby(onset,d,v,p,b)
for j,n in enumerate([66,69,74,78,76,73,69,74,71,74,78,81,83,81,78,76,74,69,74,76,78,81,85,86]):
    hand(19.1+.35*j,n,.084*(1 if j%4==0 else .69),.42*np.cos(j),0)
for j in range(24):
    onset=27.35+j*.606-.56*s((j-4)/5)
    t=seq(1.17)
    pan=(-1)**(j+1)*.64
    add(onset,cloud(1.17,90,1160)*np.exp(-t*8)*s(t/.003),.086 if j<11 else .04,pan,.46)
    add(onset+.04,cloud(1.17,2000,8000)*s(t/.041)*np.exp(-t*4)*(.64+.32*np.cos(240*t)),.027 if j<11 else .013,pan,.51)
for j,n in enumerate([86,85,81,78,74,78,81,86,85,81,78,73,74,76,78,81,83,81,79,76,78,81,86,90]):
    hand(27.52+.486*j,n,.096 if j%4==0 else .069,.39*np.sin(j),0)
for j,n in enumerate([62,69,74,78,81,86]):hand(37.73+j*.149,n,.07,.48*np.cos(j),0)
hand(40.18,93,.043,-.36,1);hand(41.39,98,.03,.25,1)
# Airy stereo reflections using a decorrelated, frequency-dependent impulse.
mix=dry.copy()
def conv(signal,ir):
    k=1<<(len(signal)+len(ir)-2).bit_length()
    return np.fft.irfft(np.fft.rfft(signal,k)*np.fft.rfft(ir,k),k)[:N]
for j in range(2):
    t=seq(3.64)
    ir=(cloud(3.64,160,4200)*np.exp(-t*2.48)+cloud(3.64,190,1600)*np.exp(-t*1.82))*s((t-.024)/.051)
    ir/=np.linalg.norm(ir)
    wet=send[j]*.77+send[1-j]*.23
    mix[j]+=.285*conv(wet,ir)
    for delay,g in [(.179,.212),(.331,.132),(.621,.081),(.913,.057)]:
        off=int(sr*(delay+.019*j));mix[j,off:]+=g*send[1-j,:-off]
t=seq(45)
mix*=s(t/.24)*s((45-t)/1.49)*(1.-s((t-17.14)/.44)+s((t-17.989)/.010))
mix=np.tanh(mix*1.23)*.89
print('peak',abs(mix).max(),'rms',np.sqrt(np.mean(mix**2)))
with wave.open('soundtrack.wav','wb') as out:
    out.setparams((2,2,sr,N,'NONE','NONE'));out.writeframes((mix.T*32767).astype('<i2').tobytes())

