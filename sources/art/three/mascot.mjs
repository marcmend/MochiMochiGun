import {Stage} from './mesh.mjs'
import {I,G,H,B,R,D,L,WHITE,PI} from '../core.mjs'
const cream='#FFDAA5',fur='#FFFAED',tan='#DE8F51',lacquer='#B9223B',sakura='#FF8293',dark='#34213B',lav='#565CC6',cyan='#47D6ED'
function paw(p,x,y,z,k=1,f=sakura){
 p.with([x,y,z],[0,0,0],k,()=>{
 p.disc([0,-.029,0],.089,.065,f,9)
 for(let sign of [-1,0,1])p.disc([sign*.086,sign?.043:.079,0],.033,.042,f,7,sign*-16)
 })
}
function smallBell(p,x,y,z,k=1){
 p.orb([x,y,z],[.09*k,.095*k,.08*k],G,8,4)
 p.disc([x,y-.025*k,z+.082*k],.016*k,.016*k,I,7)
 p.ribbon([[x-.082*k,y+.012*k,z+.06*k],[x,y+.018*k,z+.086*k],[x+.082*k,y+.012*k,z+.06*k]],.012*k,I)
}
function ear(p,side){
 // Les deux oreilles sont de petits volumes profilés rabattus sur le crâne.
 let q=[[-.139*side,-.068,.101],[-.086*side,-.239,.172],[.065*side,-.30,.155],[.178*side,-.255,.097],[.23*side,-.095,-.004],[.15*side,.02,-.02],[0,.053,.025]]
 for(let i=0;i<q.length;i++){
  p.triangle(q[i],q[(i+1)%q.length],[.025*side,-.121,.205],i===1||i===2?tan:cream)
  p.triangle(q[i],q[(i+1)%q.length],[.083*side,-.088,-.106],tan)
 }
 p.ribbon(q.slice(0,7).map(([x,y,z])=>[x,y,z+.009]),.026,I)
 p.face(q.slice(0,5).map(([x,y,z])=>[x*.66,y*.8,z-.08]),sakura)
}
function face(p){
 p.orb([0,0,0],[.80,.587,.598],cream,20,10)
 p.orb([0,-.145,.042],[.762,.43,.603],fur,19,9)
 p.face([[-.17,-.036,.642],[0,.09,.63],[.17,-.036,.642]],fur)
 for(let side of [-1,0,1]){
 let x=side*.156
 p.face([[x-.052,.485,.39],[x+.05,.485,.39],[x*.75+.026,.315,.55],[x*.69,.258,.58],[x*.75-.026,.315,.55]],tan)
 }
 for(let side of [-1,1]){
 for(let i=0;i<3;i++){
  let px=side*(.525-.017*i)
  p.disc([px,-.122-.044*i,.522],.076-.009*i,.015,sakura,8,-side*(i*10+7))
 }
 }
 p.face([[-.05,-.063,.666],[.05,-.063,.666],[0,-.124,.678]],I)
 p.face([[-.033,-.074,.678],[.033,-.074,.678],[0,-.108,.681]],sakura)
}
function eye(p,side){
 p.disc([0,0,0],.162,.166,I,18)
 p.disc([0,0,.005],.141,.146,G,16)
 p.disc([-side*.018,.027,.014],.114,.119,dark,15)
 p.disc([-.039,.084,.019],.044,.044,WHITE,10)
 p.disc([.034,.024,.021],.019,.019,WHITE,7)
}
function brow(p,side){p.ribbon([[side*.068,.025,0],[-side*.066,-.03,.005]],.034,I)}
function band(p){
 p.cyl([0,.075,0],.235,.322,.24,I,10)
 p.cyl([0,.229,0],.164,.242,.106,'#343248',10)
 p.cyl([0,.187,0],.246,.258,.032,G,10)
 p.cyl([0,-.014,0],.327,.345,.051,R,12)
 p.cyl([0,-.049,0],.34,.344,.026,G,12)
 p.with([0,.071,.302],[0,0,0],1,()=>{
  for(let side of [-1,0,1]){
   p.disc([side*.06,side?.029:.073,0],.032,.032,G,7)
   p.ribbon([[side*.06,.03,0],[0,-.047,.03]],.012,G)
  }
 })
 for(let z of [0,.072]){
  p.line([[.235,-.021,.239],[.306+z,-.095,.443],[.379+z,-.218,.507]],.017,R,5)
  p.cyl([.381+z,-.28,.512],.032,.055,.116,R,7)
  p.orb([.38+z,-.216,.513],[.038,.026,.032],G,6,3)
 }
 p.orb([.235,-.021,.244],[.067,.056,.055],G,7,3)
}
function festivalSleeve(p,side){
  p.orb([.12*side,-.137,.07],[.28,.319,.308],B,9,6)
  p.orb([.255*side,-.114,.122],[.206,.225,.212],lav,8,5)
  for(let i=0;i<2;i++){
   let q=side*(.064+i*.117)
   for(let r of [.068,.04]){
    let pts=Array.from({length:7},(_,j)=>[q+Math.cos(j*PI/6)*r,-.276+i*.044+Math.sin(j*PI/6)*r,.388])
    p.ribbon(pts,.012,G)
   }
  }
  let bone=p.joint,n=10
  // Chaque anneau de tissu est attaché à son articulation. La manche suit la patte.
  let a=[],b=[]
  for(let i=0;i<n;i++){
   let u=Math.cos(i*PI*2/n),v=Math.sin(i*PI*2/n)
   a.push([side*(.175+.137*u),-.113+.222*v,.032-.084*u])
   b.push([side*(.404+.124*u),.10+.153*v,.25-.041*u])
  }
  for(let i=0;i<n;i++){
   let j=(i+1)%n
   p.joint=[bone,bone,bone+1]
   p.triangle(a[i],a[j],b[i],i===6?G:B)
   p.joint=[bone+1,bone,bone+1]
   p.triangle(b[i],a[j],b[j],i===6?G:lav)
  }
  p.joint=bone
}
function fan(p){
 p.segment([0,-.36,0],[0,.66,0],.04,G,8,.037,true)
 for(let s of [-1,1])for(let t of [0,1]){
   p.orb([s*(t?.117:.088),.31+t*.188,0],[t?.182:.159,t?.194:.136,.062],G,8,4)
   p.disc([s*(t?.117:.094),.31+t*.188,.067],t?.156:.121,t?.169:.117,D,11)
 }
 paw(p,0,.433,.076,1.36,G)
 p.gem([0,.681,0],[.057,.072,.062],G)
 p.gem([0,-.29,0],[.054,.051,.056],G)
 for(let s of [-1,1])p.cyl([s*.048,-.392,0],.038,.058,.17,R,7,[0,0,11*s])
}
export function moshiStage(){
 const g=new Stage('Moshi')
 const root=g.joint('Cloud',[0,0,0],0,p=>{
  p.orb([0,.185,0],[1.27,.172,.729],WHITE,12,5)
  for(let i=0;i<7;i++){
   let x=(i-3)*.417,y=.176+(i%2)*.034,z=(i===0||i===6)?0:.34
   p.orb([x,y,z],[.283,.166+i%2*.04,.32],i%2?fur:WHITE,8,4)
  }
  p.orb([0,.424,0],[1.169,.245,.705],D,14,5)
  p.orb([0,.437,0],[1.186,.071,.718],G,14,4)
  for(let side of [-1,1]){
   p.gem([side*1.126,.428,.21],[.073,.065,.09],G)
   p.cyl([side*1.18,.34,.24],.042,.078,.164,G,7,[0,0,side*27])
  }
 })
 const body=g.joint('Robe',[0,.62,0],root,p=>{
  p.orb([0,.32,0],[.757,.664,.58],B,14,7)
  p.cyl([0,.21,0],.69,.693,.08,R,14)
  for(let side of [-1,1]){
   for(let i=0;i<5;i++)p.disc([side*(.294+.044*Math.sin(i*2*PI/5)),.369+.044*Math.cos(i*2*PI/5),.547],.025,.034,G,6,-side*72*i)
   p.disc([side*.294,.37,.548],.022,.022,H,6)
   p.ribbon([[side*.392,.704,.49],[side*.14,.38,.573],[0,.272,.597]],.125,G)
   p.ribbon([[side*.361,.72,.496],[side*.106,.396,.592],[0,.279,.61]],.071,R)
   p.ribbon([[side*.114,.145,.558],[side*.2,-.048,.522]],.045,G)
   p.disc([side*.086,.201,.701],.09,.054,I,9,side*14)
   p.disc([side*.086,.201,.709],.076,.042,R,8,side*14)
   p.disc([side*.092,.202,.711],.046,.018,NAVY_COLOR,7,side*14)
   p.orb([side*.456,.045,.434],[.234,.23,.213],fur,9,5)
   paw(p,side*.457,.072,.655,1.25)
  }
  p.gem([0,.2,.708],[.057,.057,.055],R)
  smallBell(p,0,.073,.672)
 })
 g.joint('Tail',[.52,.111,-.266],body,p=>{
  let pts=[[0,0,0],[.32,.08,0],[.532,.22,0],[.62,.45,0],[.58,.65,0],[.44,.78,0]]
  for(let i=0;i<pts.length-1;i++)p.segment(pts[i],pts[i+1],.083,i%2?tan:cream,7,.097,false)
  for(let i=1;i<5;i++)p.gem(pts[i],[.104,.104,.104],i%2?tan:cream)
  p.orb(pts.at(-1),[.104,.126,.112],cream,7,4)
 })
 const head=g.joint('Head',[0,1.012,.045],body,face)
 for(let s of [-1,1]){
  let id=s<0?'L':'R'
  g.joint('Ear'+id,[s*.507,.369,.371],head,p=>ear(p,s))
  g.joint('Eye'+id,[s*.292,-.013,.662],head,p=>eye(p,s))
  g.joint('Brow'+id,[s*.212,.182,.609],head,p=>brow(p,s))
 }
 g.joint('Muzzle',[0,-.12,.686],head,p=>{
  for(let side of [-1,1])p.ribbon([[0,0,0],[side*.031,-.032,0],[side*.069,-.041,0],[side*.106,-.032,0],[side*.134,-.005,0]],.021,I)
 })
 g.joint('Mouth',[0,-.156,.681],head,p=>{
  p.disc([0,-.055,0],.102,.097,I,11)
  p.disc([0,-.081,.003],.073,.047,sakura,9)
 })
 g.g.nodes.at(-1).scale=[.02,.02,.02]
 g.joint('Eboshi',[.248,.549,.105],head,p=>p.with([0,0,0],[0,0,-15],1,band))
 for(let s of [-1,1]){
  let id=s<0?'L':'R'
  let arm=g.joint('Sleeve'+id,[s*.506,.421,.045],body,p=>festivalSleeve(p,s))
  let pawNum=g.joint('Paw'+id,[s*.404,.104,.262],arm,p=>{
   p.orb([-.045*s,-.067,-.062],[.227,.205,.135],R,9,4)
   p.orb([-.041*s,-.037,-.046],[.207,.203,.15],G,9,4)
   p.orb([0,0,0],[.186,.197,.183],fur,9,5)
   if(s>0)paw(p,0,.012,.188,1.07)
   else p.ribbon([[-.056,.035,.188],[.104,.03,.146]],.015,I)
  })
  if(s<0){
   g.joint('Gunbai',[0,.007,-.021],pawNum,p=>p.with([0,0,0],[0,0,8],1,fan))
   g.joint('Hanko',[0,-.17,.094],pawNum,p=>{
    p.box([0,-.05,0],[.36,.18,.28],R)
    p.box([0,-.161,0],[.432,.067,.331],I)
    paw(p,0,-.05,.154,.55,G)
   })
   g.g.nodes.at(-1).scale=[.001,.001,.001]
  }else{
   g.joint('Nigiri',[0,.15,.109],pawNum,p=>{
    p.box([0,0,0],[.33,.142,.156],WHITE)
    p.box([0,.071,.02],[.381,.092,.147],'#FF684F')
    p.box([0,.011,.01],[.065,.226,.183],I)
   })
   g.g.nodes.at(-1).scale=[.001,.001,.001]
  }
 }
 g.skin()
 animateMoshi(g)
 return g
}
const NAVY_COLOR='#2B2865'
const zero=[0,0,0],one=[1,1,1],tiny=[.001,.001,.001]
const arc=(bone,kind,value)=>[bone,kind,[kind==='s'?one:zero,value,kind==='s'?one:zero]]
const rot=(bone,x,y,z)=>arc(bone,'r',[x,y,z])
const bob=(bone,x,y,z)=>arc(bone,'t',[x,y,z])
const open=(f=1)=>['Mouth','s',[tiny,[f,f,f],[f,f,f],tiny],[0,.2,.76,1]]
const blink=(t=.6,slow=false)=>['L','R'].map(id=>['Eye'+id,'s',[one,[1,.085,1],[1,.085,1],one],[0,slow?.18:t-.02,slow?.84:t+.02,1]])
const vanish=n=>[n,'s',[one,tiny,tiny,one],[0,.09,.91,1]]
const show=n=>[n,'s',[tiny,one,one,tiny],[0,.1,.9,1]]
function animateMoshi(g){
 let d=zero
 g.clip('idle',2.8,[bob('Cloud',0,.055,0),arc('Robe','s',[1.018,1.031,1.012]),rot('Tail',8,8,24),rot('Head',-3,1,2),rot('Gunbai',-5,0,7),...['L','R'].map(id=>['Eye'+id,'s',[one,one,[1,.076,1],one,one],[0,.69,.735,.78,1]])])
 g.clip('watch',3.3,[['Head','r',[d,[3,-26,5],[0,-18,0],[3,26,-4],d]],rot('Tail',-5,-14,18),bob('PawR',0,.05,.024)])
 g.clip('laugh',1.2,[['Robe','t',[d,[0,.095,0],d,[0,.08,0],d,[0,.06,0],d]],rot('Head',-13,1,-7),open(1.05),...blink(.7,true),rot('Gunbai',-10,15,-18)])
 g.clip('sleep',4.6,[...blink(.5,true),['Head','r',[d,[11,-5,-16],[15,-4,-15],[11,-4,-17],d],[0,.21,.53,.78,1]],bob('Head',0,-.125,.03),rot('SleeveR',5,0,-36),rot('SleeveL',0,0,25),open(.38),arc('Robe','s',[1.08,.88,1.08])])
 g.clip('punch',.82,[['SleeveR','r',[d,[-25,0,45],[8,-35,-48],[7,-30,-41],d],[0,.29,.48,.7,1]],['PawR','t',[d,[0,.32,.27],[-.06,-.57,.79],[-.11,-.39,.69],d],[0,.29,.47,.69,1]],['PawR','s',[one,one,[2,2,2],one],[0,.24,.52,1]],rot('Head',13,-4,-11),open(.87),bob('Robe',0,-.14,.05)])
 g.clip('angry',1.42,[open(.9),['Head','r',[d,[5,0,-6],[-4,3,7],[0,-4,-5],d]],rot('BrowL',0,0,-18),rot('BrowR',0,0,18),bob('BrowL',0,-.04,.02),bob('BrowR',0,-.04,.02),arc('Robe','s',[1.12,1,1.08]),rot('Tail',0,0,27)])
 g.clip('eat',2.5,[show('Nigiri'),['PawR','t',[d,[-.3,.12,.19],[-.83,.11,.44],[-.82,.112,.44],d],[0,.24,.43,.65,1]],['Head','r',[d,[8,12,-2],[18,8,-5],[7,8,-1],[17,7,3],d]],open(1.18),...blink(.7,true)])
 g.clip('ears_unfold',2.14,[...[-1,1].map(s=>['Ear'+(s<0?'L':'R'),'r',[d,[0,0,-8*s],[0,0,153*s],[0,0,133*s],[0,0,141*s],d],[0,.18,.29,.44,.82,1]]),open(1.16),arc('EyeL','s',[1.22,1.22,1]),arc('EyeR','s',[1.22,1.22,1]),bob('Eboshi',-.158,.29,0),bob('Head',0,.094,0),rot('Tail',-4,9,-20)])
 g.clip('paw_down',1.5,[['PawR','t',[d,[0,.23,.29],[-.13,-.86,.51],[-.13,-.86,.51],d],[0,.17,.42,.88,1]],['PawR','s',[one,[1.82,1.85,1.74],[1.82,1.85,1.74],one],[0,.4,.88,1]],rot('Head',12,9,-13)])
 g.clip('announce',1.55,[rot('SleeveL',-16,0,-47),bob('PawL',-.12,.136,.3),rot('Gunbai',6,0,28),rot('Head',-9,8,7),rot('SleeveR',0,-10,12),open()])
 g.clip('stamp',1.18,[vanish('Gunbai'),show('Hanko'),['PawL','t',[d,[0,.33,.2],[0,-.48,.57],[0,-.45,.54],d],[0,.32,.5,.75,1]],rot('Head',9,-14,12),open(.76),bob('Robe',0,-.166,.01)])
}
export function makeMoshi3D(){moshiStage().save('moshi/3d/moshi.glb',5000)}
