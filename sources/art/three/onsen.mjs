import {zero,one,at3,front,mark,sway} from './accents.mjs'
import {G,H,WHITE,JP,PI,sin,cos,seed} from '../core.mjs'
const frost='#D8FBFF',cold='#ACEAF6',ink='#2B335B',plum='#4B4273',ice='#89BFE6',glint='#FFF6E0',fir='#354E70'
const rock='#696397',cedar='#843943',beam='#472B42',onyx='#262447'
function pine(p,rnd){
 let trunk=[[0,0,0],[-.12,.58,0],[.15,1.19,.06],[.01,1.59,0],[.12,2.1,0]]
 for(let j=0;j<4;j++)p.segment(trunk[j],trunk[j+1],.086-.014*j,ink,6,.067-.012*j)
 for(let [i,[x,y,w,z]] of [[-.5,.78,.62,.18],[.52,1.12,.55,.067],[-.36,1.46,.484,-.2],[.402,1.806,.414,.04],[.08,2.055,.46,0]].entries()){
  p.segment(trunk[Math.max(1,i-1)], [x,y,z],.05,ink,5,.029)
  p.gem([x,y,z],[w,.26,w*.76],fir,[0,rnd()*72,-5])
  p.gem([x,y+.131,z+.045],[w*.93,.19,w*.7],i%2?frost:WHITE,[0,rnd()*45,-4])
  p.gem([x-.29*w,y+.189,z+.074],[w*.61,.151,w*.46],i%2?WHITE:glint,[0,rnd()*51,-5])
 }
}
function inn(p){
 p.box([0,.94,0],[2.99,1.866,1.24],cedar)
 for(let i=0;i<2;i++)for(let j of [-1,1]){
  let x=j*.922,y=.483+.877*i
  p.box([x,y,.618],[1.046,.57,.07],beam)
  front(p,x,y,.665,.945,.474,'#FFB852')
  p.box([x,y,.685],[.943,.031,.05],cedar)
  p.box([x,y,.689],[.04,.485,.053],cedar)
  for(let m of [-1,1])front(p,x+m*.305,y,.682,.013,.48,H)
 }
 for(let i=0;i<3;i++)p.box([0,.051+i*.863,.017],[3.059,.129,1.449],beam)
 p.box([0,.725,.732],[1.15,1.45,.113],beam)
 p.box([0,1.495,.82],[1.27,.05,.058],G)
 for(let s of [-1,1]){
  p.box([s*.289,.808,.804],[.542,1.35,.067],'#B81E30',[0,0,.7*s])
  p.box([s*.637,.892,.671],[.088,1.726,.205],beam)
 }
 p.disc([0,.971,.853],.395,.398,glint,22)
 mark(p,'湯',[0,.971,.866],'#B61F3E',.521,.532,JP,2)
 for(let j=0;j<4;j++)front(p,(j-1.5)*.177,1.422,.88,.066,.136,'#F82E46')
 for(let j=0;j<3;j++){
  const y=1.852+j*.08,w=1.935-.049*j,d=1.038-.054*j
  for(let s of [-1,1]){
   const x0=s*w,x1=x0*.78, col=j===0?ink:j===1?cold:WHITE
   p.face([[x0,y+.045,d],[0,y-.03,d],[0,y+.48,0],[x1,y+.476,0]],col)
   p.face([[x0,y+.045,d],[x0,y+.071,-d],[x1,y+.476,0]],col)
   p.face([[x0,y+.071,-d],[0,y-.008,-d],[0,y+.48,0],[x1,y+.476,0]],col)
   p.box([x0*.5,y+.008,d],[w,.127,.135],col,[0,0,s*2.7])
  }
 }
 for(let i=0;i<=10;i++)p.gem([-.647*2.5+.324*i,2.029,.884],[.318,.148+.088*(i%3),.269],frost,[0,8*i,0])
 p.box([0,2.49,.018],[2.932,.169,.33],frost)
}
function monkey(p,k=1,awake=false,towel=true){
 at3(p,zero,k,p=>{
  const fur='#95655B',snout='#F67B72',blush='#FFA380'
  p.orb([0,-.076,0],[.425,.39,.39],fur,9,5)
  for(let s of [-1,1]){
   p.orb([s*.324,.267,.034],[.139,.145,.12],fur,7,4)
   p.disc([s*.371,.279,.162],.067,.083,snout,10)
   p.orb([s*.339,-.155,.319],[.125,.103,.08],blush,8,4)
   p.ribbon([[s*.343,-.147,.403],[s*.343,-.219,.4]],.013,cedar)
  }
  p.orb([0,.255,.08],[.38,.387,.292],fur,11,6)
  p.disc([0,.258,.388],.28,.302,snout,17)
  for(let s of [-1,1])p.disc([s*.128,.366,.392],.168,.172,snout,11)
  p.disc([0,.132,.404],.16,.114,blush,14)
  for(let s of [-1,1]){
   let x=s*.133
   if(awake)p.disc([x,.308,.408],.035,.04,onyx,9)
   else p.ribbon([[x-.07,.316,.409],[x-.027,.291,.41],[x+.029,.29,.41],[x+.068,.316,.411]],.028,onyx)
   p.disc([s*.039,.172,.41],.016,.022,cedar,8)
   p.disc([s*.205,.223,.412],.049,.024,'#E44B5F',7)
  }
  p.ribbon([[-.074,.12,.416],[0,.1,.417],[.072,.125,.417]],.018,onyx)
  if(towel)at3(p,[.027,.641,.084],1,p=>{
   p.box(zero,[.449,.134,.285],WHITE)
   for(let s of [-1,1])p.box([.149*s,0,0],[.042,.14,.29],'#47A1DF')
   p.box([0,.073,-.015],[.362,.045,.243],frost)
  },[6,0,awake?8:-6])
  else for(let j of [-1,0,1])p.gem([.088*j,.587,.079],[.102,.125,.146],fur,[0,0,j*-24])
 })
}
function bath(p,k,rng){
 at3(p,zero,k,p=>{
  const a=2.751,b=1.842
  at3(p,zero,1,p=>{
   p.orb([0,-.38,0],[a+.08,.363,b+.023],plum,22,4)
   p.orb([0,-.052,0],[a+.018,.136,b+.09],'#308AAC',24,4)
   p.orb([-.043,.026,0],[a*.91,.096,b*.86],'#42BDC0',20,4,zero,'flat')
   for(let j=0;j<28;j++){
    const t=j/28*2*PI,x=cos(t)*a,y=rng()*.106,z=sin(t)*b,r=.251+rng()*.114
    p.gem([x,y-.032,z],[r*1.41,.295,.418],j%3?rock:plum,[0,-t*180/PI,0])
    p.gem([x,y+.093,z],[r*1.35,.2,.39],'#9393BB',[0,-t*180/PI,0])
    p.gem([x-.032,y+.186,z],[r*1.23,.154,.318],j%4?glint:frost,[0,-t*180/PI,0])
   }
   for(let j=0;j<15;j++){
    const x=(rng()-.5)*4.33,z=(rng()-.5)*1.78
    p.orb([x,.125,z],[.051+rng()*.187,.011,.036],j%2?WHITE:cold,6,2,zero,'flat')
   }
  },[15,0,0])
 })
}
function vapor(p,k){
 at3(p,zero,k,p=>{
  for(let s of [-1,0,1]){
   let a=(t)=>[s*.251+.096*sin(PI*2*t+.45*s),t*(s?.964:1.291),s*.088]
   for(let j=0;j<10;j++){
    let f=j/10
    p.ribbon([a(f),a(f+.1)],.014+.067*sin(PI*f),s?frost:WHITE)
   }
  }
 })
}
export function buildOnsen(g){
 const rng=seed(285),tracks=[]
 g.group('Yukiguni',zero,p=>{
  for(let s of [-1,1]){
   p.box([s*6.082,-2.16,-2.6],[6.88,2.913,3.019],'#465C89')
   p.box([s*6.074,-.679,-2.6],[6.969,.167,3.066],frost)
   for(let j=0;j<11;j++){
    let x=s*(2.61+j*.615),y=-.79-.19*rng(),z=-1.24+rng()*.381
    p.gem([x,y,z],[.67,.411,.576],fir)
    p.gem([x-.025,y+.182,z],[.706,.233,.596],j%2?frost:WHITE)
   }
  }
  for(let s of [-1,1])for(let i=0;i<6;i++)p.gem([s*(3.28-i*.07),-2.32-i*.21,-1],[.77,.67,.91],i%2?'#49658F':'#384F77',[0,0,i*17])
  for(let [x,z,k] of [[-7.894,-1.295,1.5],[-6.162,-2.134,1.337],[-3.059,-1.29,.784],[2.771,-1.553,.732],[6.627,-2.018,1.557],[8.02,-1.018,1.716]])at3(p,[x,-.71,z],k,p=>pine(p,rng))
  at3(p,[4.409,-.595,-1.87],1,inn,[0,-7,0])
  for(let [x,y,k] of [[-4.458,-1.312,1],[4.864,-1.639,.857]])at3(p,[x,y,0],1,p=>bath(p,k,rng))
  for(let j of [0,1,2,3]){
   let x=4.864+[-1.181,-.974,.919,1.351][j],z=j*.213+.126
   p.orb([x,-1.512-z*.235,z],[.122,.113,.123],'#FFAE21',8,4)
   p.gem([x-.02,-1.4-z*.235,z],[.064,.029,.045],'#56862F',[0,0,12])
  }
  for(let s of [-1,1]){
   for(let i=0;i<6;i++){
    let x=(3.664+.916*i)*s,y=-3.518+.202*i,z=1.923+.039*i
    p.gem([x,y-.28,z],[1.469,.973,.925],fir,[0,12,17*s])
    p.gem([x,y+.165,z+.041],[1.28,.613,.916],i%2?cold:frost,[0,0,13*s])
   }
   at3(p,[s*7.541,-2.402,2.267],1.53,p=>pine(p,rng))
  }
 })
 for(let s of [-1,1])tracks.push(sway(g,'Chochin'+(s+1),[4.293+s*1.433,1.285,-.84+s*.147],1,s))
 for(let [j,[x,y,z,k]] of [[-5.597,-.871,-.484,.945],[-4.416,-.901,-.576,1.251],[-3.383,-1.057,-.408,.727],[4.807,-1.369,.064,1.074]].entries()){
  let m=g.group('Macaque'+j,[x,y,z],p=>at3(p,zero,k,p=>monkey(p,1,!j,j!==2),[0,j%2?-8:5,0]))
  let du=j%2?-.08:.087
  tracks.push([m,'t',[zero,[.035,du,0],zero,[-.04,-du,.022],zero]],[m,'r',[zero,[1,7,3-j*3],zero,[-2,-7,j*3-3],zero]])
 }
 for(let [j,[x,y,z,k]] of [[-6.306,-.882,-.629,.72],[-4.941,-1.639,1.399,.781],[-2.685,-1.231,.112,.611],[3.216,-1.443,-.36,1],[5.993,-1.812,.973,.8]].entries()){
  let steam=g.group('Vapeur'+j,[x,y,z],p=>vapor(p,k)),turn=j%2?1:-1
  tracks.push([steam,'s',[one,[.74,1+turn*.217,1],[.97,.91,1],[1.085,1-turn*.171,1],one]],[steam,'r',[zero,[0,0,turn*6],[0,0,-turn*4],zero]])
 }
 for(let j=0;j<3;j++){
  let num=g.group('Neige'+j,[0,0,1.723],p=>{
   // Répéter le même ruban de flocons sur cinq étages garantit un raccord exact.
   for(let i=0;i<6;i++){
    let x=rng()*17.1-8.55,y=rng()*2.451-3.68,z=rng()*.714
    for(let n=0;n<5;n++)p.disc([x,y+n*2.451,z],i%2?.014:.028,i%2?.015:.029,i%3?WHITE:cold,6)
   }
  })
  tracks.push([num,'t',Array.from({length:9},(_,i)=>[.337*sin(i*PI/4+j),-2.451*i/8,0])])
 }
 g.clip('onsen',5.6,tracks)
}
