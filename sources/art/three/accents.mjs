import {T} from './mesh.mjs'
import {fonts,TITLE,I,W,G,R} from '../core.mjs'
export const at3=(p,xyz,k,fn,angles=[0,0,0])=>p.with(xyz,angles,k,fn)
export const zero=[0,0,0],one=[1,1,1]
export function front(p,x,y,z,w,h,col){
 p.face([[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]],col)
}
export function paw(p,x,y,z,k,col){
 p.disc([x,y-.14*k,z],.41*k,.3*k,col,12)
 for(let s of [-1,0,1])p.disc([x+.326*s*k,y+(s?.23:.38)*k,z],.141*k,.173*k,col,9,-s*16)
}
export function mark(p,str,pos,color,w,h,face=TITLE,segments=3){
 const run=fonts[face].layout(str),{minX,maxX,minY,maxY}=run.bbox
 const sx=w/(maxX-minX),sy=h/(maxY-minY)
 let advance=0
 for(let [i,g] of run.glyphs.entries()){
  const curve=new T.ShapePath(),{xOffset,yOffset,xAdvance}=run.positions[i]
  for(let cmd of g.path.commands){
   let a=cmd.args.map((x,j)=>j%2?(x+yOffset-(minY+maxY)/2)*sy:(x+advance+xOffset-(minX+maxX)/2)*sx)
   if(cmd.command==='closePath')curve.currentPath.closePath()
   else curve[cmd.command](...a)
  }
  let geo=new T.ShapeGeometry(curve.toShapes(false),segments)
  let a=geo.attributes.position.array
  if(a.length)p.geom(geo,pos,one,color,zero,'flat')
  advance+=xAdvance
 }
}
export function light(p,k=1){
 p.with(zero,zero,k,()=>{
  p.segment([0,0,0],[0,-.196,0],.014,I,6)
  p.orb([0,-.405,0],[.17,.23,.17],R,9,5)
  for(let sign of [-1,1]){
   p.cyl([0,-.4+.2*sign,0],.114,.114,.05,I,8)
   p.cyl([0,-.4+.14*sign,0],.15,.15,.022,G,8)
  }
  paw(p,0,-.396,.178,.192,W)
  p.cyl([0,-.689,0],.012,.03,.127,G,6)
 })
}
export function sway(g,name,xyz,k,phase=1){
 let n=g.group(name,xyz,p=>light(p,k))
 return [n,'r',[zero,[3,0,phase*9],zero,[-3,0,phase*-9],zero]]
}
export function orbBell(p,k=1){
 p.with(zero,zero,k,()=>{
 p.orb(zero,[.181,.175,.176],G,10,5)
 p.cyl([0,.021,0],.195,.193,.038,I,10)
 p.disc([0,-.058,.167],.038,.036,I,10)
 p.ribbon([[0,-.063,.17],[0,-.161,.105]],.02,I)
 })
}
