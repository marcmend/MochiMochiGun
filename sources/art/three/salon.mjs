import {I,B,G,H,M,W,S,WHITE,P,PI,sin,cos,mix} from '../core.mjs'
import {at3,front,paw,zero,one} from './accents.mjs'
const lacquer='#713347',mats='#EEBC68',fur='#F3A759',plum='#4C2540',cedar='#B65C3C',cord='#D99A57'
const raspberry='#C72F48',papaya='#FF6845',butter='#FFCD80',russet='#912537',denim='#3F528C'
function flower(p,x,y,z,k,angle){
 at3(p,[x,y,z],k,p=>{
  for(let i=0;i<5;i++){
   let t=i*.4*PI
   p.disc([sin(t)*.12,cos(t)*.12,.025],.065,.103,H,7,-72*i)
   p.disc([sin(t)*.079,cos(t)*.079,.03],.031,.057,'#FFA36C',6,-72*i)
  }
  p.disc([0,0,.033],.05,.05,glint,7)
 },[0,0,angle])
}
const glint='#FFF4CE'
function kotatsu(p){
 p.orb([0,-1.936,0],[3.823,.233,1.975],'#A65D40',19,4,zero,'flat')
 const step=(u,v,q=0)=>{
  let w=2.14+.92*v+.513*v*v,x=u*w,y=-.074-1.855*v
  const phi=(u+1)*PI*5
  return [x,y+.089*cos(phi+.74)*v*v,1.284+.52*v+.14*sin(phi)*v+q]
 }
 // Pentes de tissu, plis, bandes de brocart et passementerie suivent les mêmes points.
 for(let i=0;i<40;i++){
  const a=i/20-1,b=(i+1)/20-1
  const strip=(v,w,col,z=0)=>p.face([step(a,v,z),step(b,v,z),step(b,w,z),step(a,w,z)],col)
  for(let j=0;j<6;j++){
   let cols=[raspberry,'#E44840','#D43C37','#B9233E',russet,raspberry,'#DE3139',papaya]
   strip(j/6,(j+1)/6,cols[i%8])
  }
  strip(.23,.306,'#AE333B',.011)
  strip(.306,.324,'#FFC152',.016)
  strip(.437,.66,i%4===0?'#DC4A3F':'#CF4A3E',.028)
  strip(.424,.44,'#F89954',.031)
  strip(.65,.665,'#F89954',.031)
  strip(.875,.921,'#FFB14D',.041)
  strip(.966,1.006,russet,.043)
 }
 for(let s of [-1,1]){
  p.face([step(s,0),step(s,1),[3.59*s,-1.819,-1.641],[s*2.23,-.131,-1.158]],russet)
 }
 for(let i=-2;i<=2;i++){
  const [x,y,z]=step(i*.407,.54)
  flower(p,x,y,z+.189,1,i*15)
 }
 p.box([0,-.076,.125],[4.548,.351,2.978],plum)
 p.box([0,.034,.152],[4.584,.245,2.998],cedar)
 p.box([0,.07,1.667],[4.372,.031,.047],fur)
 p.box([0,.178,.14],[4.607,.062,3.019],'#CB7842')
 // Bol de mandarines et tasse de thé, décalés vers les coins du plateau.
 at3(p,[1.543,.224,.541],.817,p=>{
  p.cyl([0,.109,0],.655,.502,.216,denim,14)
  p.cyl([0,.166,0],.652,.624,.042,H,14)
  for(let [x,y,z] of [[-.319,.341,.053],[.324,.335,-.037],[0,.336,.289],[.062,.56,-.119]]){
   p.orb([x,y,z],[.275,.219,.248],'#FF922D',9,5)
   p.gem([x+.068,y+.193,z],[.128,.044,.072],M,[0,0,18])
   p.disc([x-.132,y+.088,z+.209],.072,.022,H,8,21)
  }
 })
 at3(p,[-1.872,.218,.574],1,p=>{
  p.cyl([0,.312,0],.262,.226,.582,'#5FA789',12)
  p.cyl([0,.503,0],.271,.267,.060,G,12)
  p.cyl([0,.595,0],.268,.256,.068,glint,12)
  p.cyl([0,.635,0],.237,.218,.014,'#44652F',12)
  paw(p,0,.249,.261,.304,W)
 },[7,0,0])
}
function whiskered(p){
 p.orb([0,.106,0],[.812,.588,.591],I,12,6)
 for(let s of [-1,1]){
  p.cyl([s*.614,.485,.018],.011,.287,.65,I,4,[0,0,-s*28])
  p.disc([s*.682,.565,.189],.089,.131,'#8C5762',3,s*-27)
 }
 p.disc([0,.154,.592],.052,.035,P,3,180)
 p.ribbon([[-.106,.094,.604],[-.038,.086,.607],[0,.112,.607],[.039,.086,.607],[.105,.096,.604]],.016,W)
}
function carton(g,p,name,loc,k,turn,side){
 const w=2.63,d=1.859,h=1.248
 at3(p,loc,k,p=>{
  p.orb([0,-.054,0],[1.927,.157,1.571],'#9F5446',11,4,[7,0,0],'flat')
  p.box([0,h-.101,0],[w,.187,d],plum)
  p.box([0,h*.5,d/2],[w,h,.078],'#EA9A44')
  p.box([0,h*.45,d*.52],[w,.099,.063],'#E8983C')
  for(let s of [-1,1]){
   p.box([s*w*.49,h*.51,0],[.069,h,d],s>0?'#A15E32':'#E88640')
   p.box([s*(w*.56),h+.214,0],[.628,.061,d],'#F4A14B',[0,0,s*43])
  }
  p.box([0,h+.264,-d*.61],[w,.073,.907],'#BD7036',[36,0,0])
  p.box([0,h-.189,d*.686],[w,.081,.876],plum,[32,0,0])
  p.box([0,h-.15,d*.686],[w-.015,.079,.855],butter,[32,0,0])
  paw(p,-.47,.365,1.006,.571,lacquer)
  for(let i=0;i<3;i++)front(p,.495+.092*i,.456,.993,i===1?.021:.045,.309,plum)
  front(p,.58,.243,.995,.551,.043,plum)
  front(p,-1.094,.557,.995,.147,1.103,'#F3BA64')
  for(let s of [-1,1])front(p,s*1.229,.574,.996,.016,1.108,cedar)
 },[6,turn,0])
 const m=g.group('Pensionnaire'+name,[loc[0],loc[1]+h*k,loc[2]+.065],p=>at3(p,zero,k,whiskered,[0,turn*.38,0]))
 const eyes=g.group('Clignement'+name,[0,.309*k,.627*k],p=>{
  for(let s of [-1,1]){
   p.disc([s*.272*k,0,0],.106*k,.153*k,H,12)
   p.disc([(s*.272+.014*side)*k,0,.013],.039*k,.13*k,I,10)
   p.disc([(s*.272-.056)*k,.084*k,.017],.022*k,.022*k,WHITE,6)
  }
 },m)
 const b=side>0?.136:.485
 return [[m,'t',[zero,[0,.089,0],[0,.041,0],[0,-.449,0],[0,-.419,0],zero],[0,.23,.47,.74,.853,1]],
  [m,'r',[zero,[0,-6,5*side],zero,[0,3,-4*side],zero]],
  [eyes,'s',[one,one,[1,.068,1],one,one,[1,.066,1],one,one],[0,b,b+.035,b+.055,b+.307,b+.322,b+.347,1]]]
}
function yarn(p,r,col,light){
 at3(p,zero,r,p=>{
  p.orb(zero,[1,1,1],col,16,8)
  const line=(lat,rot,angle,start,end)=>{
   at3(p,zero,1,p=>{
    let pts=[]
    for(let i=0;i<11;i++){
     let t=start+(end-start)*i/10
     let r=Math.sqrt(1-lat*lat)+.016
     pts.push([r*sin(t),lat,r*cos(t)])
    }
    p.line(pts,.046,light,4)
   },[rot,0,angle])
  }
  for(let i=-4;i<=4;i++)line(.193*i,6,34,-1.589,1.365)
  for(let i=-2;i<=1;i++)line(.192*i-.06,-24,-39,-1.338,1.388)
  for(let i=-2;i<=0;i++)line(.203*i-.354,-2,32,-1.458,1.015)
  p.disc([-.412,.452,.855],.106,.149,S,11,-22)
  p.disc([-.604,.291,.821],.047,.048,WHITE,7)
 })
}
function cushion(p,col){
 let x=1.375,h=.336
 p.box([0,0,0],[x*2,.482,1.841],col)
 p.orb([0,h*.26,0],[x*1.042,h,1.053],col,12,5)
 p.box([0,0,.94],[x*2,.043,.063],G)
 for(let i=-4;i<=4;i++){
  let px=i*.289
  for(let r of [.119,.076,.035]){
   let pts=Array.from({length:7},(_,j)=>[px+cos(j*PI/6)*r,.042+sin(j*PI/6)*r,.974])
   p.ribbon(pts,.014,mix(col,WHITE,.474))
  }
 }
 for(let s of [-1,1]){
  let xx=s*1.332
  p.line([[xx,0,.945],[xx+.103*s,-.203,.992]],.028,G)
  p.cyl([xx+s*.127,-.296,1.051],.047,.097,.197,G,7,[0,0,s*17])
  p.gem([xx+s*.089,-.203,1.046],[.078,.078,.073],H)
 }
}
function tower(p){
 p.cyl(zero,1.418,1.401,.144,lacquer,21)
 p.cyl([0,.079,0],1.406,1.407,.077,butter,21)
 p.cyl([0,1.564,0],.478,.489,2.943,'#ECAB57',14)
 for(let n=0;n<21;n++){
  let y=.158+.129*n
  p.cyl([0,y,0],.501,.501,.068,n%2?'#B55B41':cedar,12,[0,0,7],'toon',true)
  p.cyl([0,y+.031,0],.505,.505,.017,glint,12,[0,0,7],'flat',true)
 }
 p.cyl([0,2.998,0],1.087,1.081,.124,lacquer,18)
 p.cyl([0,3.102,0],1.101,1.092,.116,'#FDB353',18)
 p.cyl([0,3.613,0],.776,.819,.94,'#E3603F',12)
 p.orb([0,4.006,0],[.77,.16,.604],'#DF7046',10,4)
 for(let s of [-1,1])p.cyl([s*.64,4.115,.102],.012,.274,.605,'#E3603F',5,[0,0,s*-27])
 p.disc([0,3.518,.812],.505,.433,butter,20)
 p.disc([0,3.518,.82],.459,.376,I,21)
 for(let s of [-1,1]){
  p.disc([.172*s,3.477,.829],.079,.113,'#9DEE96',9)
  p.disc([.181*s,3.477,.838],.025,.095,I,8)
 }
}
export function buildSalon(g){
 let tracks=[]
 g.group('Kotatsu',zero,p=>{
  at3(p,[.446,-.157,-.418],1,kotatsu,[6,0,0])
  at3(p,[5.187,-1.521,-.183],1,tower,[6,0,0])
  at3(p,[-4.519,-2.131,.218],1.088,p=>cushion(p,B),[9,8,4])
  at3(p,[-4.723,-1.664,.299],1.012,p=>cushion(p,raspberry),[7,-9,-6])
  at3(p,[3.271,-2.209,.233],1.249,p=>cushion(p,denim),[6,-7,4])
  tracks.push(...carton(g,p,'A',[-4.488,-1.192,-.786],.927,19,-1))
  tracks.push(...carton(g,p,'B',[7.226,-2.726,.225],1.28,-17,1))
  tracks.push(...carton(g,p,'C',[-7.75,-1.79,-.205],1.12,12,1))
  for(let [x,y,z,r,col,hi] of [[-5.969,-2.397,1.697,.72,'#3CA590','#98F7C0'],[4.18,-2.032,2.057,.942,'#C44166','#FFA1AD']]){
   p.orb([x+.067,y-.94*r,z],[1.156*r,.115,.712],'#A55846',15,3)
   at3(p,[x,y,z],1,p=>yarn(p,r,col,hi))
   let pts=Array.from({length:19},(_,i)=>[x+(x<0?1:-1)*i*.156,y-.766*r+.172*sin(i*.431),z+.129*cos(i*.551)])
   p.line(pts,.052,plum,5)
   p.line(pts.map(([xx,yy,zz])=>[xx,yy,zz+.046]),.027,hi,5)
  }
 })
 let bob=g.group('PelotePendule',[4.326,1.344,.67],p=>{
  p.segment(zero,[0,-1.052,0],.023,plum,7)
  at3(p,[0,-1.265,0],1,p=>yarn(p,.256,raspberry,S))
 })
 tracks.push([bob,'r',[zero,[0,0,-19],zero,[0,0,19],zero,[0,0,-19],zero,[0,0,19],zero]])
 let vapor=g.group('The',[-1.425,.556,.376],p=>{
  for(let j of [-1,1]){
   let pts=Array.from({length:12},(_,i)=>[.077*j+.064*sin(i*.491),i*.058,0])
   p.ribbon(pts,.036,glint)
  }
 })
 tracks.push([vapor,'r',[zero,[0,0,-14],zero,[0,0,14],zero]],[vapor,'s',[one,[.87,.63,1],one,[.973,1.226,1],one]])
 g.clip('kotatsu',5.49,tracks)
}
