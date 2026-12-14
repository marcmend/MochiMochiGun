"""Bruitages synthétiques. Mélange d'onomatopées, de jouets et de très courts motifs."""
import json
from pathlib import Path
import numpy as np
from synthesis import Mixer, tone, drum, TAU, SR, env, time, rng, osc, hz, noise, gate, shape, from_freq
from encode import encode, catalog, ROOT

class Cue:
    def __init__(self,length,key):
        self.m=Mixer(length)
        self.r=rng(key)
        self.key=key
    def put(self,x,at=0,v=1.):
        self.m.add(x,at,v)
    def bend(self,at,dur,start,end,v=.4,rate=1,texture=.19,attack=.002,decay=1.,vibrato=0.):
        t=time(dur)
        f=start+(end-start)*(t/dur)**rate+start*.044*np.sin(2*np.pi*vibrato*t)
        p=from_freq(np.maximum(17,f))
        wav=np.sin(p)+texture*(.671*np.sin(2*p)+.351*np.sin(3*p))
        self.put(wav*env(t,attack,dur*decay,min(.051,dur*.316)),at,v)
    def puff(self,at,dur,lo,hi,v=.22,attack=.001,decay=.258):
        t=time(dur)
        self.put(noise(t,lo,hi,(self.key,at,dur,lo))*env(t,attack,dur*decay,min(.043,.33*dur)),at,v)
    def hit(self,at,id,v=.4,k=0):
        self.put(drum(id,k),at,v)
    def note(self,at,m,v=.36,dur=.4,kind='bell'):
        self.put(tone(kind,m,dur),at,v)
    def tinkle(self,at,notes,delay=.057,v=.33,kind='glass',dur=.43):
        for i,k in enumerate(notes):
            self.note(at+i*delay,k,v*(1-.37*i/len(notes)),dur,kind)
    def plop(self,at,f,v=.43,d=.11):
        self.bend(at,d,f,f*2.85,v,.743,.26,.004,.52)
        self.puff(at,.052,280,2042,v*.21)
    def bonk(self,at,ratio=1,v=.6):
        self.bend(at,.226/ratio,428*ratio,67*ratio,v,.245,.523,.001,.293)
        self.hit(at,'tom',v*.677,5)
        self.puff(at,.109/ratio,554*ratio,2890*ratio,v*.54)
    def poof(self,at,v):
        self.puff(at,.276,320,6757,v*.802)
        self.puff(at,.406,92,763,v*.933)
        self.hit(at,'kick',v)
    def glitter(self,at,v=.5):
        for i in range(9):
            self.note(at+self.r.random()*.415,int(self.r.choice([81,86,88,90,93,98,100])),self.r.uniform(.15,.43)*v,.225,'glass')
    def gust(self,at,dur,v=1):
        for i in range(6):
            sc=(i-3)**2
            self.puff(at+i*dur*.092,dur*.472,164+sc*39,3363-sc*232,v*(.218-.016*sc),dur*.116,.581)
        self.bend(at,dur,775,251,.169*v,.792,.128,dur*.172,.476,6.)
    def short(self,at,v=.53,f=588):
        self.bend(at,.138,f,f*.183,v,.417,.312,.001,.36)
        self.puff(at,.082,624,8112,.43*v)
        self.hit(at,'rim',.42*v,2)
    def fire(self,at,full=False):
        self.bonk(at,1.05,.647)
        self.poof(at+.021,.44 if not full else .512)
    def end(self,category,name,level=-17.4,**extra):
        return encode(category,self.key,name,self.m.finish(level,.055),False,**extra)

toy_names={
'bazooka-pelote':('Bazooka Pelote',.612),'gatling-avalanche':('Gatling Avalanche',1.371),
'sniper-laser':('Sniper Laser',.541),'railgun-miaou':('Railgun Miaou',1.002),
'canon-sonique':('Canon Sonique',.714),'mega-nyaa-boom':('Méga-Nyaa Boom',1.26),
'smg-griffes':('SMG Griffes',.422),'akimbo-sauvage':('Akimbo Sauvage',.974),
'lance-grenades-croquettes':('Lance-grenades Croquettes',.697),'canon-sumo':('Canon Sumo',1.113),
'pistolets-paillettes':('Pistolets jumeaux à paillettes',.708),'revolver-imperial':('Revolver Impérial',1.207),
'fusil-plumeau':('Fusil à pompe Plumeau',.646),'harpon-calin':('Harpon-Câlin',.974),
'blaster-ankh':('Blaster Ankh',.854),'canon-des-momies':('Canon des Momies',1.379),
'kunai-gun':('Kunai Gun',.478),'lance-daruma':('Lance-Daruma',.765),
'canon-tengu':('Canon Tengu',.684),'mochi-blaster':('Mochi Blaster',.605),
'shotgun-shuriken':('Shotgun Shuriken',.632),'tanuki-launcher':('Tanuki Launcher',.866),
'grappin-gun':('Grappin Gun',.798)}
def toys():
    listed=json.loads((ROOT/'assets/guns/catalog.json').read_text())
    assert set(r['id'] for r in listed.values())==set(toy_names)
    for frame,entry in listed.items():
        key=entry['id']
        n,d=toy_names[key]
        a=Cue(d,key)
        u=frame.endswith('_ultimate')
        if key in ['bazooka-pelote','gatling-avalanche']:
            if not u:a.fire(.008)
            else:
                for i in range(8):
                    at=.007+i*.132-.003*i*i
                    a.bonk(at,1+i*.054,.49)
                    a.hit(at,'wood',.223,i+1)
                a.fire(.906,True)
            a.bend(.046,d-.097,489,116,.311,.581,.228,.003,.411,14)
            a.bend(.008,.292,263,58,.211,.366,.442)
            a.tinkle(d-.372,[76,69],.075,.193,'wood',.21)
        elif key in ['sniper-laser','railgun-miaou']:
            if u:
                a.bend(.008,.223,219,1926,.317,2.4,.844,.062,1.83)
                a.tinkle(.051,[74,81,86],.034,.163)
            at=.224 if u else .008
            a.bend(at,d-at-.05,2226,88,.556,.316,.171,.002,.446)
            a.bend(at,d-at-.02,1621,124,.225,.481,.241,.001,.521,12)
            a.short(at,.465,734)
            if u:
                a.poof(at,.481)
                a.bend(.347,.517,657,282,.213,1.611,.41,.094,.81,8)
        elif key in ['canon-sonique','mega-nyaa-boom']:
            for i in range(5 if u else 3):
                at=.008+i*(.167 if u else .12)
                a.bend(at,.37,174+28*i,63,.521,.627,.861,.007,.393,16+i)
                a.bend(at,.246,565+34*i,330,.245,.91,.412,.018,.481,14)
                a.puff(at,.147,112,2150,.212,.012,.274)
            a.hit(.007,'kick',.375)
            if u:
                a.hit(.693,'gong',.395,12)
                a.bend(.715,.467,114,37,.619,.354,.539)
        elif key in ['smg-griffes','akimbo-sauvage']:
            for i in range(10 if u else 3):
                at=.008+i*.073
                a.short(at,.575,558+(i%3)*85)
                a.bend(at,.104,1397,381,.269,.407,.434,.001,.345)
                a.hit(at,'wood',.259,4*i%11)
            if u:a.bonk(.706,.833,.671)
        elif key in ['lance-grenades-croquettes','canon-sumo']:
            a.hit(.005,'taiko',.538,-5 if u else 1)
            a.bonk(.047,.734 if u else .931,.68)
            a.tinkle(.065,[82,78,74,71],.056,.272,'wood',.173)
            a.bend(.046,.512,277,641,.167,1.135,.51,.015,.422)
            if u:
                a.hit(.191,'taiko',.699,1)
                a.hit(.372,'taiko',.773,-6)
                a.poof(.394,.51)
                a.hit(.39,'gong',.27,5)
        elif key in ['pistolets-paillettes','revolver-imperial']:
            for i in range(6 if u else 2):
                at=.006+i*.112
                a.short(at,.356,1003+i*68)
                a.note(at+.037,[81,88,90,93,95,98][i],.343,.45,'glass')
            a.glitter(.008,.642)
            if u:a.glitter(.549,.841)
        elif key in ['fusil-plumeau','harpon-calin']:
            a.gust(.013,.524,.793)
            a.bonk(.008,1.389,.466)
            for i in range(6):a.puff(.038+i*.061,.144,3006,13174,.114,.021)
            if u:
                a.bend(.096,.291,285,1126,.321,1.265,.278,.043)
                a.tinkle(.334,[76,81,85,88],.055,.231,'bell',.406)
                a.plop(.516,673,.259)
        elif key in ['blaster-ankh','canon-des-momies']:
            a.bend(.004,.261,256,69,.481,.44,.835,.002,.328)
            a.tinkle(.034,[73,77,80,85,89],.053,.228,'bell',.496)
            for i in range(2 if not u else 4):
                at=.049+i*.197
                a.bend(at,.515,520+i*43,90,.244,.552,.918,.04,.56,22)
                a.puff(at,.442,102,1055,.138,.047)
            if u:a.hit(.207,'gong',.465,-4)
        elif key=='kunai-gun':
            a.short(.008,.341,806)
            a.tinkle(.016,[90,93],.039,.247,'bell',.367)
            a.bend(.013,.354,2606,733,.116,.764,.273,.003,.515,23)
        elif key=='lance-daruma':
            a.bonk(.008,.944,.63)
            a.tinkle(.026,[61,54,49],.093,.326,'wood',.342)
            a.hit(.071,'su',.156,-3)
        elif key=='canon-tengu':
            a.gust(.004,.626,1.375)
            a.bend(.033,.472,287,145,.23,.699,.873,.039,.693,9)
            a.hit(.019,'tom',.312,7)
        elif key=='mochi-blaster':
            a.bonk(.005,1.317,.442)
            for j,f in enumerate([256,393,525,752]):a.plop(.06+j*.069,f,.499-.051*j,.19)
            a.puff(.006,.37,761,2942,.123)
        elif key=='shotgun-shuriken':
            a.poof(.012,.563)
            for j in range(5):
                at=.012+j*.036
                a.bend(at,.21,1596+j*177,704+j*55,.194,.729,.293,.002,.481,31)
                a.note(at,79+j*2,.24,.315,'bell')
        elif key=='tanuki-launcher':
            a.bonk(.004,.98)
            a.bend(.022,.463,472,178,.284,.57,.386,.004,.873,7)
            a.tinkle(.032,[76,71,64,69],.104,.361,'wood',.31)
            a.gust(.271,.52,.52)
        elif key=='grappin-gun':
            a.short(.006,.585)
            for i in range(8):
                a.hit(.075+i*.054,'rim',.151,9-i)
                a.puff(.058+i*.054,.123,2267,5891,.091,.009)
            a.bend(.054,.521,1184,196,.159,.561,.39,.01,.77,24)
            a.tinkle(.508,[83,90],.033,.22,'glass',.242)
        a.end('toys',n,-17.369,frame=frame)

def effects():
    for key,name,level in [('s','Petite explosion',.673),('m','Explosion moyenne',.976),('l','Grande explosion',1.386)]:
        a=Cue(level*1.042,'explosion-'+key)
        a.poof(.003,.693)
        a.bend(.01,.455*level,203,35,.873,.244,.48)
        a.puff(.019,.865*level,63,562,.82)
        a.puff(.017,.655*level,826,4598,.42)
        for i in range(int(level*11)):
            a.short(.073+a.r.random()*level*.57,.117+a.r.random()*.12,a.r.uniform(210,603))
        if key=='l':
            a.hit(.026,'taiko',.593,-3)
            a.hit(.196,'taiko',.521,-6)
            a.puff(.114,1.21,21,166,.561,.192,.317)
        a.end('foley',name,-17.8 if key=='s' else -16.9 if key=='m' else -16.1)
    a=Cue(.31,'impact')
    a.short(.003,.744,465)
    a.bend(.017,.223,693,262,.36,.481,.731)
    a.hit(.049,'wood',.354,9)
    a.end('foley','Impact')
    a=Cue(.361,'jump')
    a.bend(.004,.269,267,871,.59,.757,.834,.009,.61)
    a.hit(.004,'wood',.274,-8)
    a.puff(.02,.224,220,2179,.138)
    a.end('foley','Saut',-19)
    a=Cue(.342,'land')
    a.puff(.011,.275,116,2082,.39,.016)
    a.hit(.004,'tom',.522,-1)
    a.hit(.023,'wood',.189,-7)
    a.end('foley','Atterrissage',-19.)
    for j in [1,2]:
        a=Cue(.146,'step-0'+str(j))
        a.hit(.002,'wood',.396,-13+j*2)
        a.puff(.012,.105,153,2201,.248+.032*j)
        a.end('foley','Pas '+str(j),-23)
    a=Cue(1.335,'splash')
    a.puff(.004,.618,96,2564,.581,.056,.337)
    a.puff(.132,.94,622,10794,.271,.128,.411)
    a.hit(.012,'tom',.491,-6)
    for j in range(26):
        a.plop(.067+a.r.random()*.983,a.r.uniform(184,1159),a.r.uniform(.05,.198),.042+a.r.random()*.117)
    a.end('foley','Plouf !')
    a=Cue(1.023,'kiran')
    a.tinkle(.006,[79,83,86,91,95,98],.049,.493,'glass',.64)
    a.bend(.009,.384,906,2807,.206,.837,.263,.036,.447)
    a.glitter(.225,.32)
    a.end('foley','Étoile d’éjection',-19.)
    a=Cue(3.553,'gong')
    a.hit(.002,'gong',.743)
    a.hit(.006,'taiko',.381,-2)
    a.puff(.005,1.454,1644,6652,.101,.144,.364)
    a.end('foley','Gong du Jugement',-19.4)
    a=Cue(.814,'taiko')
    a.hit(.003,'taiko',.712)
    a.hit(.011,'taiko',.376,3)
    a.puff(.004,.132,324,7396,.273)
    a.end('foley','Taiko d’ouverture',-18.)
    a=Cue(.497,'hanko')
    a.hit(.003,'wood',.916,-7)
    a.hit(.009,'taiko',.596,5)
    a.puff(.004,.221,161,6205,.541)
    a.bend(.016,.229,422,56,.51,.415,.345,.001,.243)
    a.end('foley','Sceau de Moshi')
    a=Cue(.592,'scroll')
    a.puff(.024,.417,816,7328,.161,.064,.572)
    for i in range(15):a.hit(.015+i*.021,'rim',.053+.008*i,-6+i)
    a.hit(.354,'wood',.344,-2)
    a.end('foley','Ouverture du rouleau',-21)
    a=Cue(.188,'ui-click')
    a.hit(.002,'click',.48)
    a.plop(.006,562,.314,.087)
    a.end('foley','Bouton',-21)
    a=Cue(1.036,'crate-fall')
    a.bend(.006,.921,1458,261,.274,1.586,.141,.032,2,11)
    a.gust(.016,.917,.532)
    a.end('foley','Descente de bento',-20.)
    a=Cue(.488,'crate-land')
    a.bonk(.004,.913,.461)
    a.hit(.041,'wood',.377,-4)
    a.hit(.156,'wood',.277,1)
    a.end('foley','Bento au sol')
    a=Cue(.818,'crate-open')
    a.hit(.008,'wood',.461,-2)
    a.plop(.038,393,.416)
    a.tinkle(.093,[74,78,81,86],.066,.411,'glass',.456)
    a.end('foley','Ouverture du bento',-18.7)
    a=Cue(.892,'omamori-break')
    a.hit(.003,'clap',.214)
    a.puff(.012,.293,1808,8011,.292)
    a.tinkle(.017,[83,79,76,71,64],.082,.364,'glass',.42)
    a.end('foley','Omamori brisé',-18.7)

if __name__=='__main__':
    toys()
    effects()
    catalog()
