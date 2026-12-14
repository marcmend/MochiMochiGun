import {I,S,G,R,H,WHITE,at,box,c,e,spark,round,TITLE} from '../core.mjs'
import {cats,masks} from '../design.mjs'
import {sprite} from '../actors.mjs'
import {applyHeadwear,headwear,wear} from '../headwear.mjs'
import {icon} from '../icons.mjs'
import {panel,crimson,muted} from '../common.mjs'
import {backdropCat} from './selection.mjs'
import {ctx,show,cut,headJP,paperBG,leftBack,stripe,line,tabTitle} from './ui.mjs'

const patterns=['Uni','Tigré','Tuxedo','Calico','Colorpoint']
const colorList=d=>[d.fur,'#FFAFC2','#E7BF8E','#7DCBEB','#BCB4FA','#FFAA69','#88D7B5']
// Même multiplication que dans le shader du jeu, appliquée ici aux aplats vectoriels.
function shade(art,color){
 return art.replace(/#01([0-9a-f]{2})03/g,(_,hex)=>{
  const lum=parseInt(hex,16)
  return '#'+[1,3,5].map(i=>round(parseInt(color.slice(i,i+2),16)*lum/255).toString(16).padStart(2,'0')).join('')
 })
}
function plate(w,h,on){
 return box(2,7,w-4,h-9,11,I,3)+box(2,2,w-4,h-9,11,on?H:S,3.8,on?crimson:I)+box(7,7,w-14,h-19,7,'none',1.8,on?R:'#DEC19C')
}
function dot(color,on=false){
 return c(30,32,27,I,3)+c(30,29,26,color,3)+c(30,29,21,'none',2.2,on?I:WHITE)+(on?icon('check',30,29,33,I):'')
}
export async function makeDress(){
 if(!show(4,4))return
 const ui=ctx(4,'dress','Pelage et accessoires')
 const d=cats[6],pick=1,item=wear[3],colors=colorList(d),tone=1
 const f=sprite(d,'idle',0,masks[pick])
 const figure=shade(f.art,colors[tone])+applyHeadwear(d,item,f)
 let s=paperBG('night')+at(backdropCat('#AD376E'),-200,0)
 s+=leftBack(ui)+stripe('Neko Senshi',310,64,259,53,I,S,24)
 s+=e(300,521,158,17,'#59194094')+at(figure,19,31,2.18)
 s+=spark(140,167,31,S,3)+spark(505,389,28,H,3)+spark(92,299,14,G,2)
 s+=stripe(d.name,301,619,265,76,I,H,39)
 s+=ui.roundel('previous','move-left',102,619,85)+ui.roundel('next','move-right',494,619,85)
 s+=ui.slot('sprite',19,31,558,558,{cat:d.id,frame:'idle_01'})
 s+=tabTitle('着せ替え','Personnalise ton chat',891,57,554,55)
 s+=panel(570,137,641,433)
 const header=(txt,y,right='')=>line(txt,600,y,23,crimson,287,'left',TITLE)+(right?line(right,1178,y,21,muted,235,'right'):'')
 s+=header('Motif',173)
 for(let [i,m] of masks.entries()){
  const x=596+i*119,y=199
  s+=at(plate(110,62,i===pick),x,y)+line(patterns[i],x+55,y+28,20,I,93)
  ui.rect('coat-'+m,x,y,110,62)
 }
 s+=header('Couleur',298)
 for(let [i,color] of colors.entries()){
  let x=603+i*85
  s+=at(dot(color,i===tone),x,324)
  ui.rect('color-'+(i+1),x-5,320,70,68)
 }
 s+=header('Accessoire',427,item.name)
 for(let [i,v] of wear.entries()){
  let x=594+i*74,y=453
  s+=at(plate(69,83,v===item)+at(headwear(v.id),5,8,.456),x,y)
  ui.rect('wear-'+v.id,x,y,69,83)
  if(v===item)s+=c(x+59,y+4,13,R,2,I)+icon('check',x+59,y+4,23,S)
 }
 s+=ui.button('reset','D’origine',581,595,225,78,'secondary',null,24)
 s+=ui.button('accept','Valider',822,595,379,78,'primary','check',30)
 await ui.finish(s,{phase:4,selected:d.id,pattern:masks[pick],swatches:colors,tint:colors[tone],accessory:item.id,tapAgainToRemove:true})
 await headJP(4,'着せ替え','dress-title-jp')
 for(let on of [false,true]){
  const state=on?'active':'normal'
  await cut(4,'dress-tile-'+state,69,83,plate(69,83,on))
  await cut(4,'dress-motif-'+state,110,62,plate(110,62,on))
  await cut(4,'dress-dot-'+state,64,64,at(dot(WHITE,on),2,1))
 }
}
