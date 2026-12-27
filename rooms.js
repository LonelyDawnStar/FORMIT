import * as T from 'three'
import {software} from './fallback.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
export function install({products,makeProduct,gpu,mesh,decorate,getDesign,thumbnail,restore,download,onLeave}){
const $=id=>document.getElementById(id),stage=$('space'),scene=new T.Scene(),cam=new T.OrthographicCamera(-4,4,4,-4,.01,100)
const render=gpu?new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true}):software()
render.setPixelRatio(Math.min(1.5,devicePixelRatio));const canvas=render.domElement;stage.prepend(canvas)
scene.add(new T.HemisphereLight(0xfffbef,0xe2d9cf,1.65))
const sun=new T.DirectionalLight(0xfff6e5,2);sun.position.set(4,8,6);scene.add(sun)
const shell=new T.Group(),placed=new T.Group();scene.add(shell,placed)
const id=()=>crypto.randomUUID(),names=['작업실','거실','침실','빈 방']
const makeRoom=(type,name=names[type])=>({id:id(),name,type,wall:['#b5c9c1','#e8c7ac','#c4cce0','#e3dfd6'][type],floor:['#ddae7e','#bd8a62','#dcb896','#d6c7b5'][type],items:[]})
let state={rooms:[0,1,2,3].map(i=>makeRoom(i)),designs:[],active:0},db,room,current,ready=false,seq=0,angle=.58,pitch=.57,zoom=1,focus=new T.Vector3(0,1.25,0)
const byDesign=new Map(),nodes=new Map(),textures=new Map()
let surfaces=[]
const note=t=>$('roomNote').textContent=t
const loading=new Promise(resolve=>{
 const req=indexedDB.open('formit-interior',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('data')
 req.onerror=()=>resolve()
 req.onsuccess=()=>{
 db=req.result;const get=db.transaction('data').objectStore('data').get('studio')
 get.onsuccess=()=>{if(get.result)state=get.result;resolve()};get.onerror=()=>resolve()
 }
})
function save(){
 if(!db){note('저장 공간을 사용할 수 없어 이번 창에서만 유지돼요.');return}
 const tx=db.transaction('data','readwrite')
 tx.objectStore('data').put(state,'studio')
 tx.onabort=()=>note('저장 실패 · 브라우저 저장 공간을 확인하세요.')
}
function furniture(){
 for(const o of [...shell.children]){shell.remove(o);o.geometry.dispose();o.material.dispose()}
 surfaces=[{name:'바닥',x:0,z:0,w:6,d:5,y:0}]
 const wood='#ab714e',ink='#303d45',white='#fff5e3',leaf='#438367',accent='#e5693e'
 function box(x,y,z,w,h,d,color,order=8,r=0,kind='box'){
 const geometry=kind==='pot'?new T.CylinderGeometry(w/2,w*.39,h,20):kind==='oval'?new T.SphereGeometry(1,12,9).scale(w/2,h/2,d/2):r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d)
 const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.83}));m.position.set(x,y,z);m.userData.order=order;shell.add(m);return m
 }
 const tint=(c,k)=>'#'+new T.Color(c).multiplyScalar(k).getHexString()
 box(0,-.13,0,6.14,.23,5.14,wood,0)
 for(let j=0;j<16;j++)box(0,-.027,-2.5+(j+.5)*5/16,6,.05,5/16-.007,tint(room.floor,1-(j%3)*.038),1)
 box(-3.06,1.48,0,.12,3,5.13,tint(room.wall,.85),2)
 box(0,1.48,-2.56,6.25,3,.12,room.wall,2)
 box(-2.98,.065,0,.06,.13,5,white,3);box(0,.065,-2.48,6,.13,.06,white,3)
 box(-2.97,1.85,.35,.08,1.63,2.36,white,3)
 for(const i of [-1,1])for(const j of [-1,1])box(-2.916,1.85+i*.38,.35+j*.56,.034,.705,1.07,i>0?'#a7d7e4':'#d4eae3',4)
 box(-2.85,1.02,.35,.34,.08,2.5,white,5)
 if(room.type===3)return
 function table(name,x,z,w,d,y){
 for(const i of [-1,1])for(const j of [-1,1])box(x+i*(w/2-.12),y/2-.045,z+j*(d/2-.12),.095,y-.09,.095,ink,10)
 box(x,y-.055,z,w,.11,d,'#cb905a',11,.03)
 surfaces.push({name,x,z,w,d,y})
 }
 function plant(x,z){
 box(x,.27,z,.55,.54,.55,'#d48256',9,0,'pot')
 for(let i=0;i<7;i++){
 const a=i*2.4
 const o=box(x+.17*Math.sin(a),.78+.08*(i%3),z+.17*Math.cos(a),.26,.74,.17,i%2?leaf:'#84aa6e',10,0,'oval')
 o.rotation.set(.56*Math.cos(a),0,-.56*Math.sin(a))
 }}
 plant(-2.43,-1.9)
 box(.2,.012,.56,3.9,.025,2.65,room.type===2?'#8897af':'#f3e5cc',6,.01)
 for(const x of [-1.55,1.95])for(let j=0;j<2;j++)box(x+j*.05,.028,.56,.022,.005,2.55,room.type===2?white:wood,7)
 for(let i=0;i<2;i++){
 const x=-.75+i*1.13
 box(x,1.97,-2.445,.96,1.22,.07,wood,3)
 box(x,1.97,-2.398,.89,1.15,.03,white,4)
 box(x,2.09,-2.374,.54,.54,.02,i?ink:accent,5,0,'oval')
 box(x,1.71,-2.35,.7,.22,.025,i?accent:leaf,6,.01)
 }
 if(room.type===0){
 table('책상',.15,-1.02,3.35,1.36,.88)
 box(.04,1.34,-1.56,1.48,.76,.075,ink,12,.036)
 box(.04,1.34,-1.512,1.38,.66,.03,'#719997',13)
 box(.04,.977,-1.57,.11,.19,.09,ink,12)
 box(.04,.9,-1.57,.5,.04,.25,ink,12)
 }else if(room.type===1){
 box(-.12,.29,-1.66,3.7,.51,1.35,'#457371',9,.17)
 box(-.12,.81,-2.12,3.62,1.02,.39,'#528885',10,.16)
 for(const i of [-1,0,1])box(-.12+i,.58,-1.5,.96,.26,.96,'#78a6a0',11,.12)
 for(const i of [-1,1]){
 box(-.12+i*1.68,.58,-1.61,.35,.7,1.25,'#538985',12,.14)
 box(-.12+i*1.12,.95,-1.71,.63,.62,.27,i>0?accent:white,13,.12).rotation.z=.17*i}
 table('소파 테이블',.1,.47,2.52,1.23,.53)
 }else{
 box(-1.04,.26,-.64,2.48,.5,3.38,wood,9,.07)
 box(-1.04,.7,-2.31,2.55,1.38,.16,wood,10,.06)
 box(-1.04,.59,-.64,2.44,.34,3.26,white,11,.14)
 for(const i of [-1,1])box(-1.04+i*.55,.86,-1.72,1,.27,.64,white,12,.126)
 box(-1.04,.72,-.05,2.5,.22,2.24,'#788ba7',12,.1)
 box(-1.04,.84,.52,2.48,.06,.61,'#e5a879',13,.025)
 table('협탁',1.1,-1.54,1.3,1.22,.76)
 }
}
function draw(){
 if(!stage.clientWidth||!room)return
 $('zoomRoom').textContent=Math.round(zoom*100)+'%'
 const aspect=stage.clientWidth/stage.clientHeight,h=Math.max(4.18,4.65/aspect)/zoom
 cam.left=-h*aspect;cam.right=h*aspect;cam.top=h;cam.bottom=-h
 cam.position.set(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch)).multiplyScalar(15).add(focus)
 cam.lookAt(focus);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 render.invalidate?.();render.render(scene,cam)
 const o=current&&nodes.get(current.id)
 $('anchor').hidden=!o
 if(o){const p=o.position.clone();p.y+=current.height+.13/zoom;p.project(cam);$('anchor').style.left=(p.x+1)*50+'%';$('anchor').style.top=(1-p.y)*50+'%'}
}
scene.userData.room=c=>{
 const depth=o=>o.getWorldPosition(new T.Vector3()).project(c).z
 const out=shell.children.map(o=>[o,depth(o)]).sort(([a,z],[b,y])=>a.userData.order-b.userData.order||y-z)
 for(const group of [...placed.children].sort((a,b)=>depth(b)-depth(a))){
 const parts=group.children.map(o=>[o,depth(o)]).sort((a,b)=>b[1]-a[1])
 if(group.userData.keyboard)parts.sort(([a],[b])=>Math.min(a.userData.id,2)-Math.min(b.userData.id,2))
 out.push(...parts)
 }
 return out
}
new ResizeObserver(()=>{if(stage.clientWidth){render.setSize(stage.clientWidth,stage.clientHeight);draw()}}).observe(stage)
async function template(design){
 if(byDesign.has(design.id))return byDesign.get(design.id)
 const group=new T.Group(),model=design.model
 for(const layer of model.layers)if(layer.src&&!textures.has(layer.src)){
 const img=new Image();img.src=layer.src;await img.decode()
 const tex=new T.Texture(img);tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;textures.set(layer.src,tex)
 }
 model.parts.forEach((p,i)=>{const o=mesh(p);o.userData.id=i;group.add(o)})
 decorate(group,model,textures)
 const box=new T.Box3().setFromObject(group),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3())
 center.y=box.min.y
 for(const m of group.children)m.position.sub(center)
 group.userData.keyboard=model.parts.some(p=>p.key)
 group.userData.dim=size.toArray()
 byDesign.set(design.id,group);return group
}
const designFor=item=>state.designs.find(d=>d.id===item.design)
function position(item){
 const group=nodes.get(item.id);if(!group)return
 const s=surfaces[item.on]||surfaces[0],[w,h,d]=group.userData.dim
 const k=item.base*item.scale/100/Math.max(w,h,d)
 group.scale.setScalar(k);group.rotation.y=item.yaw*Math.PI/180
 const a=Math.abs(Math.sin(group.rotation.y)),b=Math.abs(Math.cos(group.rotation.y))
 const dx=Math.max(0,(s.w-(w*b+d*a)*k)/2),dz=Math.max(0,(s.d-(d*b+w*a)*k)/2)
 item.x=T.MathUtils.clamp(item.x,s.x-dx,s.x+dx)
 item.z=T.MathUtils.clamp(item.z,s.z-dz,s.z+dz)
 item.height=h*k;group.position.set(item.x,s.y+item.lift/100+.006,item.z)
}
function selectItem(item){
 current=item
 $('adjust').hidden=!item;$('items').replaceChildren()
 $('roomCount').textContent=room.items.length+'개 배치 · '+names[room.type]
 room.items.forEach((o,i)=>$('items').add(new Option((i+1)+' · '+designFor(o).name,o.id)))
 if(!item){$('items').add(new Option('아직 배치한 물건이 없어요'));draw();return}
 $('items').value=item.id;$('support').value=item.on
 for(const k of ['scale','yaw','lift']){$(k).value=item[k];$(k+'Out').value=item[k]+({scale:'%',yaw:'°',lift:'cm'})[k]}
 draw()
}
function home(){focus.set(0,1.25,0);angle=.58;pitch=.57;zoom=1;draw()}
async function openRoom(){
 const token=++seq
 room=state.rooms[state.active];placed.clear();nodes.clear();current=null
 $('rooms').replaceChildren();state.rooms.forEach((r,i)=>$('rooms').add(new Option(r.name,i)));$('rooms').value=state.active
 $('roomTitle').textContent=room.name;$('wall').value=room.wall;$('floor').value=room.floor
 furniture();$('support').replaceChildren();surfaces.forEach((s,i)=>$('support').add(new Option(s.name,i)))
 home();selectItem(null);$('place').disabled=true
 try{
 for(const item of room.items){
 const g=(await template(designFor(item))).clone()
 if(token!==seq)return
 nodes.set(item.id,g);placed.add(g);position(item)
 }
 selectItem(room.items.at(-1));note('이 브라우저에 방과 디자인이 자동 저장돼요.')
 }catch{note('일부 디자인을 불러오지 못했어요.')}
 finally{if(token===seq)$('place').disabled=false}
}
async function add(d,copy){
 const target=room
 const g=(await template(d)).clone()
 if(room!==target)return
 const table=d.model.kind===2||/테이블|탁자|의자|책상|소파|침대|장롱|수납장|선반/.test(d.model.name)
 const on=!table&&surfaces.length>1?1:0,s=surfaces[on]
 
 const item=copy?{...copy,id:id(),x:copy.x+.43,z:copy.z+.18}:{id:id(),design:d.id,on,x:s.x,z:s.z+(on?(room.type===0?.27:0):1.42),base:d.model.kind===0?.28:d.model.kind===2?1.13:table?1.4:g.userData.keyboard?.76:.62,yaw:0,scale:100,lift:0}
 const surface=surfaces[item.on],spacer=item.base*item.scale/100
 const occupied=room.items.filter(o=>o.on===item.on)
 const blocked=[]
 if(!item.on){
 if(room.type!==3)blocked.push([-2.43,-1.9,.8,.8])
 if(room.type===1)blocked.push([-.12,-1.66,3.7,1.35])
 if(room.type===2)blocked.push([-1.04,-.64,2.55,3.45])
 for(const t of surfaces.slice(1))blocked.push([t.x,t.z,t.w,t.d])
 }else if(room.type===0)blocked.push([.04,-1.56,1.48,.26])
 const half=spacer*.5,depth=half*(g.userData.keyboard ? .42 : table ? .68 : .86)
 const dx=Math.max(0,surface.w/2-half),dz=Math.max(0,surface.d/2-depth)
 const preferX=copy?copy.x:surface.x,preferZ=copy?copy.z:item.on?surface.z+(room.type===0?.22:0):.95
 let best=-Infinity
 function candidate(x,z){
 if(Math.abs(x-surface.x)>dx+.001||Math.abs(z-surface.z)>dz+.001)return
 let nearest=10
 for(const [bx,bz,bw,bd] of blocked)nearest=Math.min(nearest,Math.max(Math.abs(x-bx)-bw/2-half,Math.abs(z-bz)-bd/2-depth))
 for(const o of occupied){
 const other=o.base*o.scale/200
 const od=other*(nodes.get(o.id)?.userData.keyboard?.42:1)
 nearest=Math.min(nearest,Math.max(Math.abs(x-o.x)-other-half,Math.abs(z-o.z)-od-depth))
 }
 const score=Math.min(.11,nearest)*18-Math.hypot(x-preferX,(z-preferZ)*1.15)
 if(score>best){best=score;item.x=x;item.z=z}
 }
 candidate(preferX,preferZ)
 for(let a=0;a<=24;a++)for(let b=0;b<=18;b++)candidate(surface.x+(a/12-1)*dx,surface.z+(b/9-1)*dz)
 if(zoom>2)home()
 room.items.push(item);nodes.set(item.id,g);placed.add(g);position(item);selectItem(item);save()
 note(d.name+' 배치 완료 · 드래그로 위치를 바꿔 보세요.')
}
products.forEach((name,k)=>{
 const b=document.createElement('button');b.textContent='＋ '+name
 b.onclick=async()=>{
 if(!ready||$('place').disabled)return
 let design=state.designs.find(d=>d.basic===k&&!(d.model.layers||[]).some(a=>a.src))
 if(!design){
 design={name,model:makeProduct(k),id:id(),basic:k}
 state.designs.push(design)
 }
 await add(design)
 }
 $('quick').append(b)
})
function library(){
 $('library').replaceChildren()
 for(const d of state.designs){
 if(d.basic!==undefined)continue
 const row=document.createElement('div');row.className='row'
 const img=document.createElement('img');img.src=d.thumb;img.alt=''
 const name=document.createElement('span');name.textContent=d.name
 function button(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b}
 row.append(img,name,button('배치',()=>add(d)),button('편집',()=>{leave();restore(d.model)}),button('×',()=>{
 if(state.rooms.some(r=>r.items.some(i=>i.design===d.id))){note('방에 배치된 디자인이에요. 각 방에서 먼저 빼 주세요.');return}
 if(!confirm(d.name+'을 보관함에서 삭제할까요?'))return
 state.designs=state.designs.filter(x=>x!==d);byDesign.delete(d.id);library();save()
 }))
 $('library').append(row)
 }
}
let thumb
function leave(){
 $('interior').hidden=true;$('editor').hidden=false;$('roomBtn').textContent='방에 배치'
 $('undo').hidden=$('save').hidden=false;onLeave?.()
}
$('roomBtn').onclick=async()=>{
 if(!$('interior').hidden){leave();return}
 if($('save').disabled)return
 thumb=thumbnail()
 $('designName').value=getDesign().name
 $('roomBtn').textContent='편집기로 돌아가기';$('undo').hidden=$('save').hidden=true
 $('editor').hidden=true;$('interior').hidden=false
 await loading;library();await openRoom();ready=true
}
$('place').onclick=async()=>{
 if(!ready)return
 const model=structuredClone(getDesign()),name=$('designName').value.trim()||model.name
 const d={name,model,thumb,id:id()}
 state.designs.unshift(d);library();save();await add(d)
}
$('rooms').onchange=()=>{state.active=+$('rooms').value;save();openRoom()}
$('newRoom').onclick=()=>$('createRoom').hidden=!$('createRoom').hidden
$('createRoom').onsubmit=e=>{
 e.preventDefault();const name=$('roomName').value.trim();if(!name)return
 state.rooms.push(makeRoom($('type').selectedIndex,name));state.active=state.rooms.length-1;$('createRoom').hidden=true;$('roomName').value='';save();openRoom()
}
for(const k of ['wall','floor'])$(k).onchange=()=>{room[k]=$(k).value;furniture();draw();save()}
$('items').onchange=()=>selectItem(room.items.find(o=>o.id===$('items').value))
$('support').onchange=()=>{
 current.on=+$('support').value;const s=surfaces[current.on]
 current.x=s.x;current.z=s.z+(current.on&&room.type===0?.27:0);current.lift=0;position(current);selectItem(current);save()
}
for(const k of ['scale','yaw','lift']){
 $(k).oninput=()=>{current[k]=+$(k).value;position(current);selectItem(current)}
 $(k).onchange=save
}
const editPlaced=document.createElement('button')
editPlaced.textContent='디자인 편집'
editPlaced.onclick=()=>{const m=designFor(current).model;leave();restore(m)}
$('copyItem').parentElement.prepend(editPlaced)
$('copyItem').onclick=()=>add(designFor(current),current)
$('delItem').onclick=()=>{room.items=room.items.filter(i=>i!==current);placed.remove(nodes.get(current.id));nodes.delete(current.id);selectItem(room.items.at(-1));save();note('방에서만 뺐어요. 원본은 보관함에 남아 있어요.')}
$('homeRoom').onclick=home
$('overhead').onclick=()=>{angle=0;pitch=1.569;focus.set(0,0,0);zoom=1.28;draw()}
$('focusItem').onclick=()=>{
 if(!current){note('가까이 볼 물건을 먼저 배치하세요.');return}
 focus.copy(nodes.get(current.id).position);focus.y+=current.height*.5;zoom=T.MathUtils.clamp(4/(current.base*current.scale/100),1.5,12);pitch=.8;draw()
}
const pointers=new Map()
let drag=null,pinch=null
const ray=new T.Raycaster()
function aim(e){
 const r=canvas.getBoundingClientRect()
 ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},cam)
}
function planePoint(e,y){
 aim(e);return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-y),new T.Vector3())
}
function zoomTo(value,e){
 const before=e&&planePoint(e,focus.y)
 zoom=T.MathUtils.clamp(value,.5,16);draw()
 if(before){
 const after=planePoint(e,focus.y)
 if(after){focus.add(before.sub(after));draw()}
 }
}
$('more').onclick=()=>zoomTo(zoom*1.25)
$('less').onclick=()=>zoomTo(zoom/1.25)
$('zoomRoom').onclick=home
canvas.onwheel=e=>{e.preventDefault();zoomTo(zoom*Math.exp(-T.MathUtils.clamp(e.deltaY*(e.deltaMode?16:1)*.002,-.4,.4)),e)}
$('roomPNG').onclick=()=>{draw();canvas.toBlob(b=>download(b,'png'))}
function gesture(){
 const [a,b]=pointers.values()
 return {clientX:(a.clientX+b.clientX)/2,clientY:(a.clientY+b.clientY)/2,distance:Math.max(5,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))}
}
canvas.onpointerdown=e=>{
 if(e.button!==0&&e.button!==1)return
 canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)
 if(pointers.size>=2){
 if(drag?.item)save()
 drag=null;pinch=gesture();return
 }
 aim(e);const hit=ray.intersectObjects(placed.children,true)[0]
 canvas.style.cursor='grabbing'
 if(e.shiftKey||e.button===1){drag={pan:planePoint(e,focus.y)};return}
 if(hit){
 let obj=hit.object;while(obj.parent!==placed)obj=obj.parent
 const item=room.items.find(i=>nodes.get(i.id)===obj);selectItem(item)
 drag={item,dy:hit.point.y-obj.position.y,ox:obj.position.x-hit.point.x,oz:obj.position.z-hit.point.z}
 }else drag={x:e.clientX,y:e.clientY,angle,pitch}
}
canvas.onpointermove=e=>{
 if(!pointers.has(e.pointerId))return
 pointers.set(e.pointerId,e)
 if(pinch&&pointers.size>=2){
 const now=gesture(),before=planePoint(pinch,focus.y)
 zoomTo(zoom*now.distance/pinch.distance)
 const after=planePoint(now,focus.y)
 if(before&&after){focus.add(before.sub(after));draw()}
 pinch=now;return
 }
 if(!drag)return
 if(drag.item){
 const item=drag.item
 for(let i=surfaces.length-1;i>=0;i--){
 const s=surfaces[i],p=planePoint(e,s.y+drag.dy+.006+item.lift/100);if(!p)continue
 const x=p.x+drag.ox,z=p.z+drag.oz
 if(i&&(Math.abs(x-s.x)>s.w/2||Math.abs(z-s.z)>s.d/2))continue
 item.on=i;item.x=x;item.z=z;position(item);$('support').value=i
 note(designFor(item).name+' · '+s.name+'에 배치');break
 }
 }else if(drag.pan){
 const p=planePoint(e,focus.y);if(p)focus.add(drag.pan.clone().sub(p))
 }else{angle=T.MathUtils.clamp(drag.angle+(drag.x-e.clientX)*.007,.01,1.56);pitch=T.MathUtils.clamp(drag.pitch+(e.clientY-drag.y)*.006,.15,1.569)}
 draw()
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
 if(!pointers.delete(e.pointerId))return
 if(drag?.item)save()
 drag=null;pinch=null;canvas.style.cursor='grab'
}
}
