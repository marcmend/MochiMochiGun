"""Partitions originales. Une cellule vaut une croche, une barre vaut quatre temps."""
import sys
import numpy as np
from synthesis import Mixer, tone, drum, SR, env, time, rng, osc, hz, noise, gate
from encode import encode, catalog

class Score:
    def __init__(self,id,title,bpm,bars,style,loop=True,swing=0.,space=.095):
        self.bpm=bpm
        self.beat=60/bpm
        self.bars=bars
        self.id,self.title,self.style=id,title,style
        self.padding=swing
        self.room=space
        self.engine=Mixer(bars*4*self.beat,loop)
        self.rng=rng(id)
        self.loop=loop
    def pos(self,b,q):
        return (b*4+q+(self.padding if q%1==.5 else 0))*self.beat
    def hit(self,b,q,kind,vol,pan=0,pitch=0,shift=0):
        self.engine.add(drum(kind,pitch),self.pos(b,q)+shift,vol,pan)
    def note(self,b,q,kind,n,d,v,pan=0,delay=0,shift=0):
        dur=self.beat*d
        release={'shamisen':.188,'shamisen-soft':.234,'koto':.457,'bell':.841,'glass':.416,'wood':.139,'keys':.104,'pad':.139,'lofi':.113}.get(kind,0.)
        x=tone(kind,n,round(dur+release,5))
        pos=self.pos(b,q)+shift
        self.engine.add(x,pos,v,pan)
        if delay:
            for j in [1,2,3]:
                self.engine.add(x,pos+.75*j*self.beat,v*delay**j,(-1)**j*.6)
    def chord(self,b,q,kind,notes,d,v,spread=.011,pan=0):
        for i,k in enumerate(notes):
            self.note(b,q,kind,k,d,v,pan+((i%3)-1)*.142,shift=spread*i)
    def line(self,b,row,kind='shamisen',v=.38,pan=0,transpose=0,delay=.19,shift=0,legato=.951):
        # Les tirets prolongent la note, les points sont des silences.
        cells=row.split()
        assert len(cells)==8,(row,len(cells))
        notes=[]
        for i,cell in enumerate(cells):
            bits=cell.split('/')
            d=.5/len(bits)
            for k,bit in enumerate(bits):
                if bit=='-':
                    if notes:notes[-1][2]+=d
                elif bit!='.':
                    notes.append([i/2+k*d,int(bit)+transpose,d])
        for i,(pos,n,d) in enumerate(notes):
            dyn=(1 if pos%1==0 else .844)*self.rng.uniform(.91,1.049)
            self.note(b,pos,kind,n,d*legato,v*dyn,pan,delay,shift)
    def rhythm(self,b,kind,pattern,v,pan=0,pitch=0):
        txt=pattern.replace(' ','')
        assert len(txt)==16,(kind,pattern)
        for i,s in enumerate(txt):
            if s=='.':continue
            val={'x':.835,'X':1,'o':.593,'a':.355,'-':.214}[s]
            self.hit(b,i/4,kind,v*val*self.rng.uniform(.954,1.028),pan,pitch,self.rng.uniform(0,.0036))
    def shimmer(self,b,v=.121):
        self.hit(b,0,'crash',v,-.25)
        self.hit(b,.006,'su',v*.508,.64)
    def end(self,db=-17.5):
        return encode('score',self.id,self.title,self.engine.finish(db,self.room),self.loop,
                      bpm=self.bpm,bars=self.bars,style=self.style)

def title():
    a=Score('title','L’appel de Moshi',128,24,'Shamisen, clochettes et beat électro')
    # Ré pentatonique. Les quatre dernières mesures de chaque réponse ramènent le motif de départ.
    harmony=[(38,[54,57,62,64]),(33,[52,57,61,64]),(35,[54,57,59,62]),(31,[50,55,59,62]),
             (38,[54,57,62,64]),(42,[52,57,61,66]),(31,[50,55,59,64]),(33,[52,57,62,64])]
    tune=[
    '74 76 78 . 81 - 78 76','73 76 81 - . 78 76 73','71 74 78 81 83 . 81/83 78','79 78 76 74 - . 71 69',
    '74/76 78 . 81 86 - 81 78','76 73 69 . 73 76 78 -','79 83 81 79 78 - 76 74','76 . 73 . 69/71 73 76 78',
    '86 - 81 78 . 76 78 81','85 81 76 . 73 - 69 73','78 . 81/83 - . 81 78 74','71 74 76 79 . 83 81 79',
    '78 81 86 - 88 86 81 78','76 - 73 69 - 73 76 78','79 78/79 83 - 81 79 76 74','73 76 78/81 - 81 . . 69/73',
    '74 76 78 . 81 - 78 76','73 76 81 - . 78 76 73','71 74 78 81 83 . 81/83 78','79 78 76 74 - . 71 69',
    '74/76 78 . 81 86 - 81 78','76 73 69 . 73 76 78 -','79 83 86 . 83/81 79 78 74','73 76 81 . 69 . 73 76/81']
    for b in range(24):
        r,ch=harmony[b%8]
        bridge=8<=b<16
        end=b%8==7
        a.line(b,tune[b],'flute' if bridge else 'shamisen',.393 if bridge else .427,-.085)
        if b in [0,4,16,20,22]:
            a.line(b,tune[b],'wood',.231,.46,12,.026,.008)
        if b>=16:
            a.line(b,tune[b],'chip',.119,.228,0,.125,.012)
        if b%2==1 and not end:
            a.line(b,'. . . . '+str(ch[1]+24)+' . '+str(ch[2]+24)+' -','bell',.174,.31,0,.215)
        if b in [0,4,12,16,20]:a.shimmer(b)
        for q in ([0,1.5,2.5,3.5] if not bridge else [0,1.5,2.5]):
            a.note(b,q,'bass',r+(12 if q==2.5 else 7 if q==1.5 else 0),.445 if q else .866,.351,-.025)
        for q in ([.5,1.5,2.5,3.5] if not bridge else [.5,2.5]):
            a.chord(b,q,'keys',ch,.36,.164,.007,-.311)
        if bridge:a.chord(b,0,'pad',ch,3.99,.117,.037,.246)
        if not bridge or b>11:
            a.rhythm(b,'kick','X... x... X... x...' if not end else 'X... x... X... ..x.',.528)
            a.rhythm(b,'clap','.... X... .... X...',.213,.147)
            a.rhythm(b,'hat','..X. ..x. ..X. ..xo',.125,-.33)
        else:
            a.rhythm(b,'kick','X... .... ..X. ....',.428)
            a.rhythm(b,'shaker','..Xo a.x. .aX. a.x.',.098,.37)
        a.rhythm(b,'wood','.... x... ..a. X...',.21,.27,2)
        if end:
            a.rhythm(b,'taiko','.... .... X..x .oXx',.342,-.1,3)
            a.hit(b,3.5,'su',.106,.444)
        elif b%4==2:
            a.rhythm(b,'taiko','X... .... ..x. ...o',.261,0,-1)
    return a.end()

def menu():
    a=Score('menu','Le dojo des moustaches',100,16,'Koto, marimba et contretemps discrets',swing=.045,space=.122)
    harm=[(36,[52,55,59,62]),(33,[48,52,55,60]),(38,[53,57,60,64]),(31,[47,50,53,57]),
          (36,[52,55,59,64]),(40,[55,59,62,67]),(41,[53,57,60,64]),(31,[50,55,57,62])]
    tune=[
    '76 . 79 - 81 79 76 72','69 - . 72 . 76 74 .','77 . 76 74 - 69 72 -','71 74 79 - . 74 . 71',
    '72 74 76 . 79 83 - .','86 - 83 79 . 76 74 .','72 . 69/72 77 76 - 72 .','71 - . 69 67 71 74 76',
    '79 - . 76 74 72 - 67','69 72 . 76 79 . 81 -','81 77 74 - 72 - 77 76','74 . 71 . 67 69 71 .',
    '72 . 76/79 83 81 - 79 76','74 - . 76 79 83 - 79','81 79 77 76 72 69 - .','67 . 69 71 74 - 79 .']
    for b in range(16):
        r,ch=harm[b%8]
        bridge=8<=b<12
        a.line(b,tune[b],'wood' if bridge else 'koto',.27 if bridge else .29,-.118,0,.24)
        if b%4==0 or bridge:a.line(b,tune[b],'bell' if not bridge else 'keys',.06 if not bridge else .163,.262,12 if not bridge else -12,.15,.014)
        for q,j in enumerate((0,2,1,3,2,1)):
            a.note(b,[0,.5,1.5,2,2.5,3.5][q],'koto',ch[j],.437,.121,.4,.131)
        a.chord(b,0,'keys',ch,.841,.107,.022,-.36)
        a.chord(b,2.5,'keys',ch,.66,.099,.009,-.36)
        for q,n in [(0,r),(1.5,r+12),(2,r+7),(3.5,harm[(b+1)%8][0]-1)]:
            if q==3.5 and b%2==0:continue
            a.note(b,q,'bass',n,1.06 if q%1==0 else .293,.2275)
        a.rhythm(b,'shaker','X.xo o.x. X.xo o.x.',.064,-.311)
        a.rhythm(b,'wood','.... X... .... x..a',.121,.411,-2)
        a.rhythm(b,'kick','X... .... X... ....' if b%2==0 else 'X... ...a .x.. ....',.248)
        if b%4==3:a.hit(b,3.5,'su',.073,-.348)
        if b%4==2:a.rhythm(b,'rim','.... a..x .... ...a',.085,.11,3)
    return a.end(-19.1)

def shrine():
    a=Score('battle-shrine','Au pied du torii',144,32,'Taiko, shamisen et flûte de festival',space=.108)
    harmony=[(38,[50,53,57,62]),(34,[50,53,58,65]),(36,[52,55,60,64]),(38,[50,53,57,62]),
             (41,[53,57,60,65]),(36,[52,55,60,64]),(34,[50,53,57,62]),(33,[52,57,61,64])]
    lead=[
    '74 74/77 81 . 79 77 74 72','70 . 74 77 82 - 81 77','79 76/79 84 79 76 . 72 67','69 72 74 . 77/79 77 74 -',
    '81 81 84 - 81 77 72 69','72 74/76 79 . 76 79 84 88','86 - 82 81 77 74 - 70','69 . 73 76 81 . 73/76 81',
    '86 - 84 81 . 79 81 77','74 . 77 81 82 86 - .','84 - 88 86 84 79 76 -','81/79 77 74 - . 69 72 74',
    '77 81 84 - 86 84 81 -','79 - 76 . 72/74 76 79 -','77 . 74 . 70 74 77 82','81 - 76 73 . 69 . 73',
    '62 . . 65 69 . 65 .','58 62 . 65 . 69/70 74 -','60 . . 64 67 . 72 .','74 . 69 65 62 - 60 .',
    '65/69 72 . 77 . 72 . 69','67 . 72 76 79 76 72 67','70 74 77 81 82 - 86 82','81 . 76 73 69 . 69/73 76',
    '74 74/77 81 . 79 77 74 72','70 . 74 77 82 - 81 77','79 76/79 84 79 76 . 72 67','69 72 74 . 77/79 77 74 -',
    '81 84 86 89 86 84 81 .','79 84 88 - 84 . 79 76','77 74 70 . 74 77 81 82','81 76/73 69 . 73 - 76/81 85']
    for b in range(32):
        r,ch=harmony[b%8]
        breaktime=16<=b<=19
        section=b//8
        fill=b%8==7
        a.line(b,lead[b],['shamisen','flute','shamisen-soft','shamisen'][section],[.4,.452,.395,.387][section],-.099,0,.193)
        if section==3:
            a.line(b,lead[b],'reed',.162,.289,-12,.14,.012)
        if section==1:
            a.line(b,lead[b],'koto',.242,.39,-12,.115,.013)
        if not breaktime:
            for i in [0,1.5,2.5,3.5]:
                a.note(b,i,'bass',r+(12 if i==1.5 else 7 if i==2.5 else 0),.74 if i==0 else .471,.39)
            for i in [.5,1.75,2.5,3.75]:
                a.chord(b,i,'guitar',ch,.242,.163,.006,.26)
            a.rhythm(b,'kick','X... ..x. X... ..x.' if not fill else 'X... ..x. X... ...x',.49)
            a.rhythm(b,'snare','.... x... .... X..a',.227,-.101,0)
            a.rhythm(b,'hat','..x. .aX. a.x. .aX.',.102,.282)
        else:
            a.chord(b,0,'pad',ch,3.95,.265,.022,-.25)
            a.note(b,0,'bass',r,1.51,.324)
            a.hit(b,2.5,'tom',.37,.173,-3)
        if b%2==1 or b>=24:
            a.hit(b,2.5,'su',.115,.537)
        if b%4==0:a.shimmer(b,.151)
        a.rhythm(b,'taiko','X... x..o .x.. o...' if not fill else 'X... ...o xoxo Xx.x',.383,-.235,-3)
        a.rhythm(b,'taiko','...o .X.. x..a .x..' if b%4!=3 else '..xo x..a .X.X .x.X',.297,.246,4)
        if b%8==7:a.hit(b,2,'gong',.19,-.373,1)
        if section in (1,3):a.rhythm(b,'wood','..x. X..x .o.. X..a',.107,.419,7)
    return a.end(-17.4)

def city():
    a=Score('battle-shibuya','Le dernier train de Shibuya',116,24,'City pop, basse slap et synthés',swing=.019,space=.092)
    # IVmaj9 / III7 / vi9 / V9. Anticipations à la basse, réponse de cuivres en fin de phrase.
    harm=[(41,[52,57,60,67]),(40,[50,56,59,64]),(33,[48,55,59,64]),(31,[47,50,53,57]),
          (41,[52,57,60,64]),(40,[50,56,59,64]),(38,[53,57,60,64]),(31,[53,57,59,62])]
    melody=[
    '. 76 79 81 - 79 . 76','80 . 76 71 68 71 . 76','79 81 . 84 - 83 79 76','74 . 71/74 79 . 81 - 79',
    '76 - 72 . 69 72 76 79','80 . 83 86 - 83 80 .','81/79 77 . 74 72 - 74 76','79 . 81 . 83 . 79 76',
    '. . 69 72 76 - 72 .','68 71 76 - . 71/74 . 68','69 - . 71 72 . 76 79','74 . . 79 81 . 83 81',
    '84 - 81 79 . 76 72 -','71 . 74 76 80 83 - .','86 84 81 . 77 76 74 .','79 . 77 74 . 71 72 74',
    '. 76 79 81 - 79 . 76','80 . 76 71 68 71 . 76','79 81 . 84 - 83 79 76','74 . 71/74 79 . 81 - 79',
    '84/83 81 - . 79 76 72 69','68 71 74 76 80 - 83 .','81 - 84 81 . 77/76 74 72','71 74 79 . 77 74 71/74 79']
    for b in range(a.bars):
        r,ch=harm[b%8]
        bridge=8<=b<16
        end=b%8==7
        a.line(b,melody[b],'keys' if bridge else 'reed',.462 if bridge else .304,-.06,0,.225)
        if not bridge:a.line(b,melody[b],'chip',.104,.198,0,.144,.012,.82)
        if b%4==3:a.line(b,melody[b],'brass',.26,.352,-12,.073)
        if b%2==0:
            a.line(b,'. . . . . '+str(ch[1]+24)+' '+str(ch[2]+24)+' -','glass',.138,.442)
        a.chord(b,0,'pad',ch,3.96,.259,.026,-.197)
        for i in range(8):
            arp=ch[[0,2,1,3,2,1,0,2][i]]
            a.note(b,i*.5,'chip',arp,.339,.069,.42 if i%2 else -.44,.228)
        if b not in (7,15,23):
            for q in [1,3]:a.hit(b,q,'kick',.297)
        a.note(b,0,'bass',r,1.219,.157)
        for q in ([.5,1.75,2.5,3.25] if b%2 else [.25,1.5,2.75,3.5]):
            a.chord(b,q,'guitar',ch,.192,.191,.005,.341)
        for q in [0,1.5,3]:
            a.chord(b,q,'keys',[n-12 if n>59 else n for n in ch],.63,.179,.006,-.34)
        for i,(q,n,l) in enumerate([(0,r,.726),(.75,r+12,.196),(1.5,r+7,.303),(1.875,r,.406),(2.5,r+12,.418),(3.25,r+7,.21),(3.75,harm[(b+1)%8][0]-1,.21)]):
            if i==1 and b%2 or i==6 and b%2==0:continue
            a.note(b,q,'slap',n,l,.406 if l>.36 else .323,.03)
        if b%8==0:a.shimmer(b)
        a.rhythm(b,'kick','X... ..o. X... ..x.' if b%2 else 'X..a ..x. ..X. ..x.',.493)
        a.rhythm(b,'snare','.... X... .... X...' if not end else '.... X..a ..a. X..x',.243,-.08,-1)
        a.rhythm(b,'clap','.... x... .... x...',.203,.167)
        for q in [1,3]:
            a.hit(b,q,'clap',.073,-.33,1,.053)
            a.hit(b,q,'clap',.042,.413,2,.084)
        a.rhythm(b,'hat','o.Xa oaX. o.Xa .oX.',.094,-.325)
        a.rhythm(b,'open','.... ..o. .... ..x.',.09,.312)
        if end:
            for i,p in enumerate([4,1,-1,-5]):a.hit(b,3+i*.25,'tom',.271,.62-.37*i,p)
    return a.end(-17.9)
def onsen():
    a=Score('battle-onsen','Sous la neige, le feu',120,24,'Flûte, gouttes cristallines et grondement de taiko',swing=.078,space=.166)
    harm=[(40,[52,55,59,64]),(38,[50,54,57,62]),(36,[48,52,55,59]),(35,[47,54,59,62]),
          (33,[52,57,60,64]),(36,[52,55,59,64]),(38,[54,57,62,66]),(35,[51,54,59,63])]
    tune=[
    '76 - 79 83 - . 79 76','74 . 78 81 83 . 81 78','79 - 76 . 72/74 76 - 71','71 . 74 78 - 74 71 .',
    '69 72 76 . 81 - 79 76','79 83 - 84 83 - 79 76','78 . 74/78 81 - 86 83 81','78 - 75 71 - . 71 75',
    '64 . 67 71 76 - 71 67','66 . 69/71 74 78 . 74 69','72 71 67 64 . 67/71 72 76','74 . 71 . 66 71 74 78',
    '81 79/81 84 - 79 76 . 72','76 79 83 - 86 84 83 79','78 81 86 - . 81/83 81 78','75 - 71 . 66 63 59 .',
    '76 - 79 83 - . 79 76','74 . 78 81 83 . 81 78','79 - 76 . 72/74 76 - 71','71 . 74 78 - 74 71 .',
    '69 72 76 . 81 - 79 76','79 83 - 84 83 - 79 76','78 81 86 90 - 86 83 81','78 - 75 71 - . 71 75']
    for b in range(24):
        r,ch=harm[b%8]
        fire=8<=b<16
        a.line(b,tune[b],'shamisen' if fire else 'flute',.355,-.132,0,.248)
        if b<8 or b>15:
            for i,n in enumerate([0,2,1,3,2,1,2,3]):
                a.note(b,i*.5,'koto',ch[n],.421,.176,.28,.18)
            for i,n in enumerate([0,2,3]):
                a.note(b,[.5,2.5,3.5][i],'glass',ch[n]+24,.38,.081+.034*(i==0),-.542,.313)
        if b>=16:a.line(b,tune[b],'glass',.149,.237,0,.13,.021)
        a.chord(b,0,'pad',ch,3.984,.189,.031,.173)
        for q in [0,1.5,2.5,3.5]:
            a.note(b,q,'bass',r+(12 if q==1.5 else 0),.611,.384)
        a.rhythm(b,'taiko','X..o ..o. .x.. ..x.' if b%4!=3 else 'X..o ..x. ..Xx aoxx',.412,-.08,-5)
        a.rhythm(b,'wood','..X. .... ..x. ...a',.164,.42,5)
        a.rhythm(b,'shaker','X..a o.x. X..a o.x.',.106,.215)
        if fire or b>15:
            a.rhythm(b,'taiko','..x. X..o .o.X ...x',.308,.31,7)
            a.rhythm(b,'kick','X... .aX. X... ..x.',.346)
            a.rhythm(b,'rim','.... X..a .... X..a',.146,-.15,-7)
            if fire:a.chord(b,2.5,'brass',ch,.39,.163,.019,.462)
        if b%8==0:
            a.hit(b,0,'gong',.217,-.346,-3)
            a.shimmer(b,.123)
        # Petites bulles d'eau en contrechant stéréo.
        if b%4==1:
            for i in range(5):
                t=time(.166)
                fq=hz(ch[i%4]+12)
                a.engine.add(osc(fq,t*(1+.87*t*3))*env(t,.009,.031),a.pos(b,1.75+i*.345),.184,.33*np.sin(i*1.5))
    return a.end(-18.1)

def salon():
    a=Score('battle-salon','La cour du grand Moshi',134,24,'Cuivres, bois et défilé de taikos',swing=.067,space=.094)
    harm=[(31,[47,50,55,59]),(35,[47,50,54,59]),(36,[48,52,55,60]),(38,[48,54,57,62]),
          (40,[55,59,64,67]),(33,[52,57,60,64]),(38,[50,54,57,60]),(31,[47,50,55,62])]
    lead=[
    '79 . 79 83 86 - 83 79','78/79 78 74 . 71 74 78 -','76 . 72 76 79 81/83 84 -','81 78 . 74 . 69/72 74 78',
    '79 . 76 79/83 86 . 83 79','76 72 69 . 72 76 81 -','78 . 81/83 81 . 78 74 72','71 74 79 - 67 . 74 .',
    '. 71/74 79 . 83 . 86 83','81 78 74 . 78 . 71 -','72 76 . 79 . 83/84 88 84','86 . 81 78 74 . 72 69',
    '67 . 71 76 . 79/81 83 86','84 81 - 76 . 72 69 .','66 69 72 74 . 78 81 84','83 - 79 . 74 71 . 67',
    '79 . 79 83 86 - 83 79','78/79 78 74 . 71 74 78 -','76 . 72 76 79 81/83 84 -','81 78 . 74 . 69/72 74 78',
    '86 83/86 88 - 86 . 83 79','84 81 . 76 72 69 72 76','78 . 81/83 81 . 78 74 72','71 . 74 . 79 . . 74']
    for b in range(a.bars):
        r,ch=harm[b%8]
        alt=8<=b<16
        a.line(b,lead[b],'wood' if alt else 'brass',.394,-.106,0,.11,legato=.847)
        a.line(b,lead[b],'koto' if alt else 'shamisen-soft',.267,.2,-12,.225,.011)
        if b>=16:
            a.line(b,lead[b],'glass',.13,.37,0,.067,.027)
            a.chord(b,0,'pad',ch,3.982,.147,.025,-.386)
        for i in range(4):
            q=i*1.
            a.note(b,q,'bass',r+(i%2)*7,.534,.417)
            a.chord(b,q+.5,'keys' if alt else 'guitar',ch,.351,.246,.007,-.317)
        a.rhythm(b,'kick','X... .... X... ....',.497)
        a.rhythm(b,'taiko','x..o ..a. X..o ..o.' if b%4!=3 else 'x... .oX. Xoxo X..x',.348,.093)
        a.rhythm(b,'snare','.... x... .... x..a',.199,-.243,2)
        a.rhythm(b,'rim','..ao .X.. ..ao .x.a',.153,.392,6)
        a.rhythm(b,'open','..a. ..o. ..a. ..o.',.099,.304)
        if b%4==0:a.shimmer(b,.134)
        if b%8==0:a.hit(b,0,'gong',.235,-.3,0)
        if b%8==7:
            a.hit(b,2.5,'su',.161,.32)
            a.hit(b,3.5,'su',.107,-.28)
    return a.end(-17.7)

def sieste():
    a=Score('sieste-lofi','Sieste sous le kotatsu',74,16,'Piano électrique, beat feutré et souffle de vinyle',swing=.071,space=.153)
    harmony=[(34,[50,53,57,60]),(33,[48,52,55,60]),(31,[46,50,53,57]),(36,[46,52,55,62]),
             (41,[52,57,60,67]),(38,[48,53,57,64]),(31,[50,53,57,62]),(36,[48,52,55,58])]
    tune=[
    '. . 77 - . 72 69 -','. 72 76 . . . 72 69','67 - 69 70 . . 74 -','. . . 72 70 67 . .',
    '69 . 72 . 76 - . .','74 . . 72 . 69 65 .','62 65 67 - . . 69 70','72 - . . 67 . 64 .',
    '65 . 69 - . 70 72 77','76 . 72 . . . 69 .','. . 74 - . 70 . 67','64 - 67 . 70 - . .',
    '. 72 . 76 . 79 76 72','69 72 74 - . . 69 .','70 . 69 67 . 65 . 62','64 - . . 67 70 . .']
    for b in range(a.bars):
        r,ch=harmony[b%8]
        a.line(b,tune[b],'lofi',.262,-.14,0,.313,.021)
        if b in (3,7,10,14):a.line(b,tune[b],'koto',.094,.413,12,.213,.066)
        a.chord(b,0,'lofi',ch,2.615,.215,.026,-.261)
        a.chord(b,2.65,'lofi',ch,.761,.131,.037,.134)
        a.chord(b,.095,'pad',ch,3.78,.094,.051,.192)
        for i,q in enumerate([0,1.75,2.5,3.5]):
            if b%2==0 and i==3:continue
            a.note(b,q,'bass',[r,r+7,r+12,harmony[(b+1)%8][0]-1][i],[1.281,.415,.742,.33][i],.217)
        a.rhythm(b,'kick','X... ...a ..x. ....' if b%2==0 else 'X... ..o. ..x. ...a',.319)
        a.rhythm(b,'rim','.... x... .... X..a',.123,-.241,-8)
        a.rhythm(b,'shaker','o.Xa ..x. o.Xa .oX.',.052,.247)
        for q in [1,3]:a.hit(b,q,'clap',.075,.111,0,.023)
    x=a.engine.finish(-19.7,.139)
    # Coloration passe-bas périodique et léger craquement, inclus sur le même cycle.
    x=.34*x+.19*(np.roll(x,2,0)+np.roll(x,-2,0))+.14*(np.roll(x,4,0)+np.roll(x,-4,0))
    hiss=a.rng.standard_normal(len(x),dtype=np.float32)*.00184
    hiss[:]=.6*hiss+.2*np.roll(hiss,2)+.2*np.roll(hiss,1)
    for k in a.rng.integers(50,len(x)-500,144):
        hiss[k:k+13]+=a.rng.uniform(-.041,.041)*np.hanning(13)
    x+=hiss[:,None]
    return encode('score',a.id,a.title,x,True,bpm=a.bpm,bars=a.bars,style=a.style)

def judgment():
    a=Score('judgment-sting','Le gong de l’arbitre',120,2,'Appel de Moshi',False)
    a.hit(0,0,'gong',.691)
    a.hit(0,0,'taiko',.692,0,-4)
    for q,pitch in [(.75,3),(1,5),(1.5,6),(1.75,8),(2,-2)]:
        a.hit(0,q,'taiko',.453,.271 if pitch%2 else -.272,pitch)
    a.line(0,'50 . 57 62/65 69 . 72 77','shamisen',.468,-.27)
    a.chord(0,2,'brass',[57,62,65,69],.61,.417,.007,.277)
    a.chord(1,0,'brass',[50,57,62,65,69,74],.746,.481)
    a.chord(1,0,'koto',[62,69,74,81],1.143,.445)
    a.hit(1,0,'taiko',.857,-.139,-5)
    a.hit(1,0,'su',.336,.171)
    a.hit(1,0,'crash',.276,.472)
    return a.end(-17.)

def victory():
    a=Score('victory','La victoire au bout de la patte',132,4,'Fanfare de victoire',False)
    for b,(r,ch,melody) in enumerate([(38,[54,57,62,66],'74 74/74 78 81 86 - . 81'),(31,[55,59,62,67],'83 81/83 86 88 91 . 86 83'),(33,[52,57,61,64],'81 85 88 . 85 81 76 73'),(38,[54,57,62,66],'74 - - . . . . .')]):
        a.line(b,melody,'brass',.545,-.128,0,.136)
        a.line(b,melody,'koto',.397,.279,0,.097)
        a.line(b,melody,'glass',.252,.481,0,.109,.016)
        a.chord(b,0,'brass',ch,1.7,.27)
        if b!=3:
            a.rhythm(b,'taiko','X... ..x. x..o .x..',.443,.042)
            a.rhythm(b,'snare','.... xoa. .... Xoax',.183,-.214,3)
            a.note(b,0,'bass',r,1.263,.418)
            a.note(b,2.5,'bass',r+7,1.18,.356)
        else:
            a.hit(b,0,'taiko',.57)
            a.shimmer(b,.321)
            a.note(b,0,'bass',38,2,.516)
            a.chord(b,0,'bell',[81,86,90,93],1,.265,.093)
    return a.end(-17.56)

tracks={'title':title,'menu':menu,'battle-shrine':shrine,'battle-shibuya':city,'battle-onsen':onsen,'battle-salon':salon,'judgment-sting':judgment,'victory':victory,'sieste-lofi':sieste}
if __name__=='__main__':
    for key in sys.argv[1:] or tracks:
        tracks[key]()
    catalog()
