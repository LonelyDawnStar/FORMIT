import * as T from 'three'
export function software(){
const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
let dirty=true,prev=''
return {domElement:canvas,setPixelRatio(){},setSize(w,h){canvas.width=w;canvas.height=h;dirty=true},setAnimationLoop(fn){function tick(){fn();requestAnimationFrame(tick)}tick()},invalidate(){dirty=true},
render(scene,camera){
 camera.updateMatrixWorld()
 let key=camera.matrixWorld.elements.join()
 if(!dirty&&key===prev)return
 dirty=false;prev=key
 scene.updateMatrixWorld()
 const w=canvas.width/2,h=canvas.height/2
 ctx.clearRect(0,0,2*w,2*h)
 const m=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 const light=new T.Vector3(.35,.85,.45).normalize()
 const objects=scene.userData.room?scene.userData.room(camera):scene.children.find(x=>x.isGroup).children.map(o=>[o,o.position.clone().applyMatrix4(m).z]).sort((a,b)=>b[1]-a[1])
 if(!scene.userData.room&&objects.some(([o])=>o.children.some(c=>!c.userData.patch)))objects.sort(([a],[b])=>(camera.position.y>=.68?1:-1)*(Math.min(2,a.userData.id)-Math.min(2,b.userData.id)))
 for(const [parent] of objects){
 for(const o of [parent,...parent.children.filter(c=>c.userData.patch)]){
 const g=o.geometry,mat=new T.Matrix4().multiplyMatrices(m,o.matrixWorld),pos=g.attributes.position,arr=g.index?.array,pts=[],faces=[]
 for(let i=0;i<pos.count;i++){
 const p=new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(mat)
 pts.push([w*(1+p.x),h*(1-p.y),p.z])
 }
 const col=o.material.color.clone().convertLinearToSRGB()
 for(let i=0;i<(arr?.length||pts.length);i+=3){
 const ia=arr?arr[i]:i,ib=arr?arr[i+1]:i+1,ic=arr?arr[i+2]:i+2
 const a=pts[ia],b=pts[ib],c=pts[ic]
 if((b[0]-a[0])*(c[1]-a[1])>=(b[1]-a[1])*(c[0]-a[0])||a[2]>1)continue
 const n=new T.Vector3().fromBufferAttribute(g.attributes.normal,ia).applyQuaternion(o.quaternion)
 const v=185+76*n.dot(light)
 faces.push([a,b,c,'rgb('+Math.round(col.r*v)+','+Math.round(col.g*v)+','+Math.round(col.b*v)+')',a[2]+b[2]+c[2],ia,ib,ic])
 }
 faces.sort((a,b)=>b[4]-a[4])
 for(const [a,b,c,color,depth,ia,ib,ic] of faces){ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.closePath();ctx.fillStyle=ctx.strokeStyle=o.material.map?"#293248":color;ctx.lineWidth=.85;ctx.fill();ctx.stroke()
 const image=o.material.map?.image
 if(image){
 const uv=g.attributes.uv
 const u=uv.getX(ia)*image.width,v=(1-uv.getY(ia))*image.height
 const x=uv.getX(ib)*image.width-u,y=(1-uv.getY(ib))*image.height-v
 const z=uv.getX(ic)*image.width-u,t=(1-uv.getY(ic))*image.height-v
 const det=x*t-y*z
 if(Math.abs(det)>.01){
 const A=((b[0]-a[0])*t-(c[0]-a[0])*y)/det,B=((b[1]-a[1])*t-(c[1]-a[1])*y)/det
 const C=((c[0]-a[0])*x-(b[0]-a[0])*z)/det,D=((c[1]-a[1])*x-(b[1]-a[1])*z)/det
 ctx.save()
 const cx=(a[0]+b[0]+c[0])/3,cy=(a[1]+b[1]+c[1])/3
 ctx.beginPath()
 for(const p of [a,b,c]){
 const k=1+1.1/Math.max(1,Math.hypot(p[0]-cx,p[1]-cy))
 ctx.lineTo(cx+(p[0]-cx)*k,cy+(p[1]-cy)*k)
 }
 ctx.closePath();ctx.clip();ctx.setTransform(A,B,C,D,a[0]-A*u-C*v,a[1]-B*u-D*v)
 const left=Math.floor(Math.min(u,u+x,u+z))-5,top=Math.floor(Math.min(v,v+y,v+t))-5,sw=Math.ceil(Math.max(u,u+x,u+z))-left+5,sh=Math.ceil(Math.max(v,v+y,v+t))-top+5
 ctx.drawImage(image,left,top,sw,sh,left,top,sw,sh);ctx.restore()
 }
 }
 }
 }
 const o=parent
 if(o.children.length&&!o.children[0].userData.patch&&camera.position.y>o.position.y){
 const l=o.children[0],t=new T.Matrix4().multiplyMatrices(m,l.matrixWorld)
 const points=[0,1,2].map(i=>new T.Vector3().fromBufferAttribute(l.geometry.attributes.position,i).applyMatrix4(t))
 const [a,b,c]=points;ctx.save();ctx.setTransform((b.x-a.x)*w/128,(a.y-b.y)*h/128,(c.x-a.x)*w/64,(a.y-c.y)*h/64,(1+a.x)*w,(1-a.y)*h);ctx.drawImage(l.material.map.image,0,0);ctx.restore()
 }
 }
}}
}
