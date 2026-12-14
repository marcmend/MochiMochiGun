"""Synthétiseurs de l'atelier. Aucune boucle, voix ou banque d'échantillons externe."""
import math
from functools import lru_cache
import zlib
import numpy as np

SR=48_000
TAU=math.tau
def hz(m):
    return 440.*2**((m-69)/12)

def rng(name):
    return np.random.default_rng(zlib.crc32(str(name).encode('utf-8')))

def time(sec):
    return np.arange(max(1,round(sec*SR)))/SR

def osc(f,t,phase=0):
    return np.sin(TAU*(f*t+phase))

def from_freq(f):
    return np.cumsum(f,dtype=np.float64)*TAU/SR

def shape(t,pairs):
    return np.interp(t,*zip(*pairs))

def gate(t,a=.002,r=.016):
    return np.minimum(1,t/a)*np.clip((t[-1]-t)/r,0,1)

def env(t,atk,dec,rel=.04):
    return gate(t,atk,rel)*np.exp(-t/dec)

def rms(x):
    return float(np.mean(x*x)**.5)

def noise(t,f0=0,f1=10000,key='a'):
    x=rng(key).standard_normal(len(t))
    freq=np.fft.rfftfreq(len(x),1/SR)
    m=1/(1+(freq/max(f1,1))**6)
    if f0>0:
        q=(freq/f0)**6
        m*=q/(1+q)
    y=np.fft.irfft(np.fft.rfft(x)*m,n=len(x))
    return y/(rms(y)+.0001)

def additive(f,t,parts,decay=1.,stiff=0.):
    y=np.zeros_like(t)
    for i,weight in enumerate(parts,1):
        if i*f>16400:
            break
        if not weight:
            continue
        p=f*i*(1+stiff*i*i)
        y+=weight*osc(p,t,.017*i)*np.exp(-t*(i-1)*decay)
    return y

def peak(x,gain=1):
    return gain*x/max(.0001,float(np.max(np.abs(x))))

def instrument(kind,f,t,duration):
    # Le glissé court et le bruit du plectre sont propres au shamisen.
    if kind in ('shamisen','koto','shamisen-soft'):
        koto=kind=='koto'
        soft=kind=='shamisen-soft'
        tau=.65 if koto else .318 if soft else .252
        g=t+(.00026 if koto else .00088)*(1-np.exp(-t/.021))
        parts=([1,.32,.49,.21,.057,.146,.11,.08,.046] if koto else
               [.76,.63,.24,.46,.32,.13,.17,.092,.17,.118,.043,.063])
        partial=additive(f,g,parts,1.35 if koto else 1.96,.000046 if koto else .000019)
        bridge=(np.tanh(3.35*osc(f*1.998,g))-.97*osc(f*1.998,g))*np.exp(-t*8)
        wood=(osc(322,t)+.41*osc(594,t))*.23*np.exp(-56*t)
        click=noise(t,1300,6200,'bachi')*.19*np.exp(-t*91)
        y=(.53*partial+.09*osc(f*1.005,g)+(.029 if koto else .35)*bridge)*np.exp(-t/tau)
        y+=wood+(.16 if koto or soft else 1)*click
        return y*gate(t,.001 if not koto else .003,.072)*(.83 if soft else 1)
    if kind=='flute':
        u=t/duration
        f0=f*(1-.036*np.exp(-t*26)+.0053*np.sin(TAU*5.61*t)*np.minimum(1,6*t))
        q=from_freq(f0)
        air=noise(t,720,5324,'air')
        tone=np.sin(q)+.249*np.sin(2*q)+.175*np.sin(3*q)+.041*np.sin(5*q)
        return (.48*tone+.027*air)*(.92+.079*np.cos(34*t))*gate(t,.054,.084)
    if kind=='chip':
        q=from_freq(f*(1+.0041*osc(5.72,t)))
        return (.37*np.tanh(2.84*np.sin(q))+.073*np.sin(2*q)+.097*np.sin(q*1.003))*gate(t,.005,.041)*(.762+.238*np.exp(-t*9))
    if kind=='reed':
        q=from_freq(f*(1-.062*np.exp(-t*39)+.004*osc(5.19,t)))
        return (.33*np.sin(q)+.24*np.sin(2*q)+.115*np.sin(3.009*q)+.077*np.sin(4*q)+.033*np.sin(7*q))*gate(t,.025,.048)
    if kind=='brass':
        q=from_freq(f*(1-.065*np.exp(-t*61)+.005*osc(5.86,t)))
        y=sum((1/n**1.1)*np.sin(q*n)*np.exp(-n*t*1.01) for n in range(1,9))
        return .43*(y+.49*np.sin(q*1.004))*gate(t,.036,.055)
    if kind=='bass':
        g=t+.00037*(1-np.exp(-t*168))
        return (.747*osc(f,g)+.13*osc(2*f,g)+.17*osc(3*f,g)*np.exp(-t*7)+.09*osc(4*f,g)*np.exp(-t*11))*env(t,.006,.56,.05)
    if kind=='slap':
        g=t+.00075*(1-np.exp(-t*116))
        string=additive(f,g,[.785,.416,.186,.095,.189,.042,.062,.047,.061],1.2,.000019)
        return (.86*string+.135*osc(f*6,g)*np.exp(-t*27)+.093*noise(t,2400,6000,'string')*np.exp(-t*119))*env(t,.003,.441,.047)
    if kind in ('keys','lofi'):
        u=f*t*TAU*(1+(.00075*np.sin(21*t) if kind=='lofi' else 0))
        key=np.sin(u+.98*np.sin(2*u)*np.exp(-t*5))
        tines=.11*np.sin(u*3.994+.441*np.sin(5*u))+.18*np.sin(u*2.013)
        return .59*(.68*key+tines*np.exp(-t*1.4)+.32*np.sin(u*.998))*env(t,.011,1.023,.18)
    if kind=='pad':
        y=0
        for fac in (1,1.004,.995):
            y+=additive(f*fac,t,[1,.45,.26,.16,.12,.068,.058],.56)
        return (.115*y+.11*osc(f*2,t))*gate(t,.139,.24)*(.72+.13*osc(.73,t))
    if kind=='guitar':
        return .53*(additive(f,t,[1,.511,.237,.367,.115,.1,.036],1.5,.00004)+.24*osc(f*1.007,t))*env(t,.002,.149,.061)
    if kind in ('glass','bell','wood'):
        metal=kind!='wood'
        base=[1,2.008,3.015,4.099,6.259] if kind=='glass' else [1,2.756,4.06,5.396,6.825] if metal else [1,3.872,7.79]
        y=0
        for j,r in enumerate(base):
            dur=(.731 if metal else .224)/(1+j*.82)
            y+=osc(f*r,t)*np.exp(-t/dur)/(1+j*1.08)
        return y*.56*gate(t,.002,.074)
    raise ValueError(kind)

@lru_cache(maxsize=600)
def tone(kind,midi,duration):
    t=time(duration)
    return instrument(kind,hz(midi),t,duration).astype(np.float32)

@lru_cache(maxsize=180)
def drum(name,variant=0):
    dur={'kick':.492,'taiko':.751,'rim':.215,'snare':.337,'clap':.256,'tom':.429,'hat':.118,'shaker':.171,'open':.425,'crash':1.26,'gong':3.51,'click':.162,'wood':.241,'su':.721}[name]
    t=time(dur)
    def n(a,b):return noise(t,a,b,name+str(variant))
    if name=='kick':
        q=TAU*(47*t+1.113*(1-np.exp(-104*t))+.98*(1-np.exp(-31*t)))
        y=(.88*np.sin(q)+.18*np.sin(q*2)*np.exp(-19*t))*np.exp(-9*t)+.18*n(1345,7552)*np.exp(-t*158)
    if name in ('taiko','tom'):
        f=(71 if name=='taiko' else 115)*2**(variant/12)
        q=TAU*(f*t+.776*(1-np.exp(-t*85))+.51*(1-np.exp(-t*18)))
        y=sum(a*np.sin(q*r)*np.exp(-d*t) for r,a,d in [(1,.817,5.94),(1.54,.382,10.392),(2.107,.22,14.18),(3.1,.115,26)])
        y+=.19*n(205,2710)*np.exp(-t*24)+.22*osc(610,t)*np.exp(-93*t)
    if name in ('snare','rim','wood'):
        f={'snare':193,'rim':441,'wood':578}[name]*2**(variant/12)
        q=TAU*(f*t+.343*(1-np.exp(-110*t)))
        tone=(np.sin(q)+.47*np.sin(q*1.516)+.326*np.sin(q*2.055))*np.exp(-26*t)
        dur,amp={'snare':(13,.52),'rim':(41,.284),'wood':(77,.104)}[name]
        y=.53*tone+amp*n(925 if name=='snare' else 1237,10471)*np.exp(-dur*t)
    if name=='clap':
        pr=sum(np.exp(-np.maximum(0,(t-time0))*(29 if i==3 else 169))*(t>=time0) for i,time0 in enumerate([0,.007,.015,.022]))
        y=.587*n(803,6118)*pr
    if name in ('hat','open','crash','shaker'):
        hi=name!='shaker'
        decay={'hat':56,'open':10,'crash':4.267,'shaker':33}[name]
        y=.48*n(6378 if hi else 3129,14800 if hi else 8950)
        if hi:y+=sum(osc(f,t)*.053 for f in (7431,9021,6047,5729,11813,6409))
        if name=='crash':y+=.177*n(2269,5307)
        y*=env(t,.001 if hi else .015,1/decay,.018)
    if name=='su':
        y=(osc(1071,t)+.637*osc(1486,t)+.518*osc(2013,t)+.251*osc(2308,t))*env(t,.002,.174)
    if name=='gong':
        f=98*2**(variant/12)
        q=TAU*f*(t+.014*(1-np.exp(-t*4)))
        y=sum(np.sin(q*r+.285*np.sin(q*.41))*np.exp(-t*(1+.14*i))*.584/(1+i*.36) for i,r in enumerate((1,1.499,1.99,2.068,2.751,3.92,4.011,5.413,6.308,7.028,9.127)))
        y+=.128*n(318,4028)*np.exp(-t*10.4)
    if name=='click':
        y=(.77*osc(743,t)+.491*osc(1476,t)+.38*osc(1740,t)+.253*n(801,3557))*np.exp(-t*43)
    return (y*gate(t,.0009,.03)).astype(np.float32)

class Mixer:
    def __init__(self,length,loop=False):
        self.mix=np.zeros((round(length*SR),2),np.float32)
        self.loop=loop
    def add(self,wave,sec,gain=1.,pan=0):
        pos=round(sec*SR)
        count=len(self.mix)
        if self.loop:pos%=count
        if pos<0:
            wave=wave[-pos:]
            pos=0
        if not len(wave) or pos>=count:return
        g=np.float32(gain)*np.array([(1-pan)**.5,(1+pan)**.5],dtype=np.float32)
        block=wave[:,None]*g if wave.ndim==1 else wave*g
        n=min(len(wave),count-pos)
        self.mix[pos:pos+n]+=block[:n]
        if self.loop and n<len(block):
            left=block[n:]
            while len(left):
                self.mix[:min(len(left),count)]+=left[:count]
                left=left[count:]
    def finish(self,loudness=-18,space=.06):
        x=self.mix
        if space:
            orig=x.copy()
            for i,(lag,coef) in enumerate(((.0481,.86),(.0952,.711),(.1391,.48),(.2037,.377),(.2638,.247),(.3119,.153),(.4631,.105))):
                off=round(lag*SR)
                a=orig[:,::-1] if i%2==0 else orig
                x[off:]+=a[:-off]*(coef*space)
                if self.loop:x[:off]+=a[-off:]*(coef*space)
        x-=x.mean(axis=0)
        # 2 dB de réserve pour les crêtes reconstruites par l'encodage.
        target=10**(loudness/20)
        normal=min(target/(rms(x)+1e-8),2.02/max(.00001,np.abs(x).max()))
        x*=normal/.779
        np.tanh(x,out=x)
        x*=.779
        if self.loop:
            # Démarrage sur le passage par zéro le plus proche dans les 8 ms de la levée.
            c=len(x)-391+int(np.argmin(np.max(np.abs(x[-391:]),axis=1)))
            x=np.roll(x,-c,axis=0)
        n=137 if self.loop else min(210,len(x)//2)
        fade=.5-.5*np.cos(np.linspace(0,np.pi,n))
        x[:n]*=fade[:,None]
        x[-n:]*=fade[::-1,None]
        return x
