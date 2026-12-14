"""Voix originales par synthèse de formants et bruit de souffle. Pas de voix copiée."""
import numpy as np
from synthesis import Mixer,TAU,SR,time,rng,from_freq,gate,shape,noise,osc,env,rms
from encode import encode,catalog,command,CACHE

# (fréquences, bandes passantes, intensités relatives)
vocal={
 'm':((279,1220,2310,3510),(146,261,223,341),(.93,.083,.086,.029)),
 'a':((818,1289,2560,3480),(198,246,324,468),(.91,.762,.328,.092)),
 'i':((332,2270,3010,4052),(146,329,353,417),(1,.768,.423,.157)),
 'e':((525,1902,2561,3483),(161,287,278,401),(1,.791,.331,.164)),
 'o':((477,893,2420,3301),(182,211,278,341),(1,.688,.223,.044)),
 'u':((339,816,2044,3311),(201,245,299,375),(.941,.447,.175,.064)),
 'n':((348,1591,2360,3444),(167,344,231,348),(.875,.211,.157,.045)),
 'eh':((662,1587,2663,3591),(257,278,374,418),(1,.669,.349,.144)),
 'ae':((898,1743,2874,3928),(297,344,414,457),(.872,.714,.376,.159))}
def voice(length,f0,phonemes,amp,timbre=1,rough=.016,flutter=6.7,airy=.02,key='vox',breath=.003,cat=False):
    t=time(length)
    source=rng(key)
    jitter=np.interp(t,np.arange(0,length+.002,.002),source.standard_normal(len(np.arange(0,length+.002,.002))))
    f=shape(t,f0)*(1+rough*(.732*np.sin(TAU*flutter*t)+.165*np.sin(TAU*17.53*t)+.398*jitter))
    phase=from_freq(f)
    vowel=np.zeros_like(t)
    amplitude=shape(t,amp)
    # Les noyaux des voyelles cheminent d'un timbre au suivant sans rupture de phase.
    resonances=[]
    for j in range(4):
        f_i,b_i,h_i=[shape(t,[(at,vocal[ch][idx][j]) for at,ch in phonemes]) for idx in range(3)]
        resonances.append((f_i*timbre,b_i*timbre*(1.284 if cat else .98),h_i))
    norm=np.zeros_like(t)
    for k in range(1, min(49,1+int(8400/f.min()))):
        q=f*k
        weights=np.zeros_like(t)
        for center,width,h in resonances:
            weights+=h/(1+((q-center)/(width*.608))**2)
        gain=(weights+.034)/(k**(.432 if cat else .417))
        if k==1:gain+=.234 if cat else .127
        if k==2 and cat:gain+=.123
        vowel+=np.sin(phase*k+.0935*k*k)*gain
        norm+=gain**2
    vowel/=np.sqrt(.015+norm)
    breathy=noise(t,1163,5774,key+'air')
    hush=noise(t,302,2147,key+'air2')
    growl=.13*np.sin(phase/2)*np.minimum(1,rough*32)
    flutter1=1+.025*np.sin(TAU*12.761*t)+.043*jitter
    y=vowel+growl+airy*(breathy+.6*hush)
    return y*amplitude*flutter1*gate(t,breath,.015)

cats=[
 ('maine-coon','Taiga',338,1.14,1.06,.031,6.12),
 ('siamese','Kuro-mimi',426,1.28,.86,.019,7.56),
 ('oriental','Kōmori',513,1.47,.84,.034,9.79),
 ('bengal','Tora',399,1.24,.821,.056,8.94),
 ('british-shorthair','Kuma',316,1.04,1.171,.024,5.51),
 ('persian','Hime',549,1.57,.988,.017,7.91),
 ('ragdoll','Fuwa',462,1.39,1.155,.018,5.89),
 ('sphynx','Pharaon',382,1.13,1.146,.035,6.91)]
def feline(idx,mode,register=1,stretch=1):
    id,name,p,timbre,tempo,noiselevel,vib=cats[idx]
    p*=register
    if mode=='attack':
        length=.492
        pitch=[(0,.82),(.075,.922),(.151,1.27),(.29,1.677),(.47,1.496),(.588,1.446),(.847,.883),(1,.65)]
        phones=[(0,'m'),(.093,'m'),(.166,'i'),(.259,'ae'),(.406,'a'),(.596,'ae'),(.723,'o'),(.923,'u')]
        amp=[(0,0),(.076,.29),(.196,.99),(.326,1),(.549,.967),(.804,.763),(1,0)]
    elif mode=='hurt':
        length=.426
        pitch=[(0,.926),(.072,1.606),(.167,1.91),(.348,1.75),(.616,1.171),(.674,1.242),(.874,.611),(1,.32)]
        phones=[(0,'i'),(.117,'ae'),(.375,'a'),(.586,'eh'),(.795,'o'),(1,'m')]
        amp=[(0,0),(.08,1.1),(.201,.94),(.518,.803),(.677,.628),(.861,.304),(1,0)]
        noiselevel*=1.33
    elif mode=='defeat':
        length=1.074
        pitch=[(0,.81),(.067,.761),(.154,1.348),(.249,1.301),(.356,1.263),(.61,.872),(.819,.688),(.952,.52),(1,.42)]
        phones=[(0,'m'),(.122,'m'),(.178,'e'),(.316,'ae'),(.465,'a'),(.662,'o'),(.835,'u'),(1,'m')]
        amp=[(0,0),(.094,.173),(.179,.709),(.327,.851),(.512,.685),(.747,.563),(.884,.171),(1,0)]
        noiselevel*=1.34
    elif mode=='victory':
        length=.907
        pitch=[(0,.75),(.072,1.13),(.153,1.529),(.247,1.34),(.335,1),(.408,1.132),(.554,1.418),(.622,1.75),(.755,1.57),(.87,1.35),(1,1.2)]
        phones=[(0,'m'),(.067,'i'),(.192,'ae'),(.304,'u'),(.395,'m'),(.471,'e'),(.558,'a'),(.72,'ae'),(.877,'o'),(1,'u')]
        amp=[(0,0),(.076,.421),(.137,.952),(.234,.822),(.348,.044),(.426,.303),(.572,1.082),(.768,.933),(.904,.702),(1,0)]
    length*=tempo*stretch
    pths=[[(at*length,v*p if j==0 else v) for at,v in table] for j,table in enumerate([pitch,phones,amp])]
    return voice(length,*pths,timbre,noiselevel,vib,.013+noiselevel*.33,id+mode,cat=True)
def cat_sounds():
    for idx,(id,name,*_) in enumerate(cats):
        for mode,txt in [('attack','Attaque'),('hurt','Touché'),('victory','Victoire'),('defeat','Défaite')]:
            speech=feline(idx,mode)
            a=Mixer(len(speech)/SR+.125)
            a.add(speech,.006,.875)
            if idx==2:
                a.add(speech,.044,.138)
                a.add(speech,.084,.085)
            if idx==7:
                a.add(speech,.106,.167)
            if idx==6:
                a.add(speech,.033,.08)
            encode('cats',id+'_'+mode,name+' · '+txt,a.finish(-17.7,.079),cat=id,action=mode)
def hajime():
    # Hajime [ha.dʑi.me]. Friction entre la première voyelle et le i, fermeture nasale du m.
    length=1.061
    p=[(0,150),(.063,192),(.112,225),(.217,204),(.28,167),(.366,198),(.426,222),(.531,189),(.576,195),(.62,247),(.69,276),(.756,271),(.91,210),(.99,143)]
    ph=[(0,'a'),(.194,'a'),(.269,'eh'),(.318,'eh'),(.418,'i'),(.488,'i'),(.526,'m'),(.609,'m'),(.655,'e'),(.795,'e'),(.909,'e'),(.967,'eh')]
    amp=[(0,0),(.069,.067),(.105,.812),(.135,.86),(.204,.681),(.241,.023),(.277,0),(.298,.161),(.34,.32),(.382,.406),(.41,.736),(.435,.705),(.502,.522),(.544,.243),(.605,.419),(.643,1.038),(.737,1.),(.886,.916),(.94,.493),(.981,.004),(1.061,0)]
    x=voice(length,[(k,v*.784) for k,v in p],ph,amp,.879,.019,8.4,.031,'moshi-judge')
    t=time(length)
    h=noise(t,519,1442,'h')+.351*noise(t,1786,4263,'h-proj')
    x+=h*shape(t,[(0,0),(.028,.202),(.068,.246),(.127,0)])
    j=noise(t,1750,4182,'j')+.26*noise(t,502,2871,'j-proj')
    x+=j*shape(t,[(0,0),(.273,0),(.284,.69),(.303,.431),(.316,.333),(.345,.409),(.392,.357),(.42,0)])
    buzz=from_freq(shape(t,[(0,186),(.294,205),(.373,224),(.404,244)]))
    voiced=np.sin(1*buzz)+.526*np.sin(2*buzz)+.211*np.sin(5*buzz)
    x+=voiced*shape(t,[(0,0),(.279,0),(.295,.19),(.334,.176),(.398,0)])
    e=noise(t,837,2182,'e-proj')
    x+=e*shape(t,[(0,0),(.874,0),(.944,.056),(.998,0)])
    # Allonger l'aspiration de 'ha', rapprocher 'ji' et la dernière syllabe.
    return np.interp(np.linspace(0,len(x)-1,round(.893*SR)),np.arange(len(x)),x)
def moshi_samples():
    x=hajime()
    a=Mixer(1.212)
    a.add(x,.012,.88)
    a.add(x,.125,.095)
    a.add(x,.238,.052)
    yield 'hajime','始め ! · Hajime !',a.finish(-16.5,.117),False
    a=Mixer(1.203)
    a.add(feline(4,'attack',.703,1.52),.019,.887)
    a.add(feline(4,'attack',.706,1.517),.061,.123)
    yield 'meow','Le verdict de Moshi',a.finish(-16.9,.129),False
    a=Mixer(1.829)
    p=[(0,171),(.27,253),(.54,305),(.789,266),(.987,220),(1.23,139),(1.5,91)]
    ph=[(0,'m'),(.183,'i'),(.401,'ae'),(.533,'a'),(.977,'a'),(1.266,'o'),(1.345,'u'),(1.45,'m')]
    amp=[(0,0),(.087,.211),(.205,.456),(.356,.713),(.562,.921),(.774,.828),(1.04,.618),(1.204,.427),(1.354,.276),(1.487,0)]
    x=voice(1.584,p,ph,amp,.97,.033,5.91,.121,'moshi-sleep',cat=True)
    t=time(1.754)
    y=noise(t,420,2113,'soupir')*shape(t,[(0,0),(.116,.099),(.341,.165),(.63,.071),(1.031,.127),(1.323,.206),(1.62,0)])
    a.add(x,.08)
    a.add(y,.011)
    yield 'yawn','Bâillement',a.finish(-19.42,.09),False
    a=Mixer(1.06)
    t=time(.916)
    f=shape(t,[(0,151),(.082,113),(.273,145),(.562,116),(.604,237),(.678,266),(.877,114),(.915,85)])
    p=from_freq(f*(1+.032*osc(18.9,t)))
    w=voice(.916,[(0,133),(.486,146),(.637,277),(.783,236),(.937,77)],[(0,'o'),(.42,'eh'),(.58,'e'),(.7,'ae'),(.81,'o'),(.92,'m')],[(0,0),(.103,.513),(.506,.572),(.643,1.1),(.763,.929),(.916,0)],1.009,.061,17.2,.152,'moshi-angry')
    x=gate(t,.028,.083)*(np.tanh(2.26* (np.sin(p)+.365*np.sin(p*1.531)))+.363*noise(t,90,790,'furieux'))*(.701+.328*osc(27.29,t))
    a.add(x,.002,.479)
    a.add(w,.009)
    yield 'angry','Moshi se fâche',a.finish(-17.6,.083),False
    a=Mixer(3.2,True)
    t=time(3.2)
    f=25+1.328*osc(1/3.2,t)+.46*osc(2/3.2,t)
    p=from_freq(f)
    air=noise(t,92,369,'ronron')+.217*noise(t,318,971,'ronron2')
    breath=.71+.218*osc(.625,t)+.06*osc(1.25,t)
    x=(.54*np.sin(p*4)+.213*np.sin(p*5)+.196*np.sin(p*7)+.277*np.sin(p*3)+.148*np.sin(p*9))
    x=(x+.572*air)*(.286+.714*((np.sin(p)+1)/2)**3)*breath
    a.add(x,0)
    yield 'purr','Ronronnement',a.finish(-21,.034),True

def moshi_sounds():
    for id,name,x,loop in moshi_samples():
        encode('moshi',id,name,x,loop)
if __name__=='__main__':
    cat_sounds()
    moshi_sounds()
    catalog()
