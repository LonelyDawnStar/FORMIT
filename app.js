import {patchGeometry} from './region.js'
import {software} from "./fallback.js"
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const $=s=>document.getElementById(s),stage=$('stage'),scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.01,1000)
const gpu=!!document.createElement('canvas').getContext('webgl2');const renderer=gpu?new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true}):software()
renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));stage.prepend(renderer.domElement)
const controls=new OrbitControls(camera,renderer.domElement)
let raf=0
const originalInvalidate=renderer.invalidate?.bind(renderer)
function requestRender(){
 originalInvalidate?.()
 if(!raf&&!$('editor').hidden)raf=requestAnimationFrame(renderFrame)
}
function renderFrame(){
 raf=0
 if($('editor').hidden)return
 controls.update()
 renderer.render(scene,camera)
 if(controls.autoRotate&&!raf)raf=requestAnimationFrame(renderFrame)
}
renderer.invalidate=requestRender
document.addEventListener('visibilitychange',()=>{if(!document.hidden)requestRender()})
controls.enablePan=false;controls.autoRotateSpeed=2
scene.add(new T.HemisphereLight(0xffffff,0xd9d7ed,1.8))
for(const [x,y,z,i] of [[4,10,6,2],[-5,3,-6,1.3]]){
 const l=new T.DirectionalLight(0xffffff,i);l.position.set(x,y,z);scene.add(l)
}
const root=new T.Group();scene.add(root)
const navy='#303a50',cream='#fff4dd',orange='#ff612e',gray='#77869b',mint='#80cbb9'
const part=(name,shape,color,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>({name,shape,color,x,y,z,w,h,d,rx,ry,rz})
function keyboard(){
 let a=[part('하우징','box',navy,0,.32,0,10,.64,4.1),part('키 플레이트','box','#182030',0,.64,0,9.63,.09,3.72)]
 const rows=['ESC 1 2 3 4 5 6 7 8 9 0 - = ←','TAB Q W E R T Y U I O P [ ] \\','CAPS A S D F G H J K L ; “ ENTER','SHIFT Z X C V B N M , . / ↑ SHIFT','CTRL ⊞ ALT SPACE ALT FN ← ↓ →']
 rows.forEach((s,j)=>{
 const keys=s.split(' '),widths=keys.map(k=>({TAB:1.5,CAPS:1.75,ENTER:2.25,SHIFT:2,CTRL:1.3,ALT:1.3,SPACE:6.1,FN:1.3}[k]||(j===0&&k==='←'?2:1)))
 const unit=9.48/widths.reduce((a,b)=>a+b);let x=-4.74
 keys.forEach((k,i)=>{let w=unit*widths[i];a.push({...part(k+' 키','box',['ESC','ENTER','↑'].includes(k)?orange:(k.length>1&&k!=='SPACE'||'⊞←→↓'.includes(k))?gray:cream,x+w/2,.89,(j-2)*.716,w-.047,.419,.663),key:k});x+=w})
 });return a
}
const products=['컵','키보드','의자']
const examples=[
 {kind:0,name:'세라믹 컵',parts:[
 part('컵 본체','cup','#f6e7cc',0,2.65,0,4.8,5,4.8),
 part('손잡이','ring','#e56538',2.65,2.8,0,2.8,3.42,.68),
 part('굽','cylinder','#c05b35',0,.14,0,3.74,.28,3.74),
 part('입구 테두리','rim','#e56538',0,5.1,0,4.82,.18,4.82)]},
 {kind:1,name:'커스텀 키보드',parts:keyboard()},
 {kind:2,name:'라운드 체어',parts:[
 part('좌판','box','#bc8150',0,3.74,0,4.85,.48,4.52),
 part('방석','box','#327c73',0,4.14,.08,4.71,.62,4.18),
 part('등받이','box','#327c73',0,6.56,-2.06,4.84,2.36,.64,-8),
 ...[-1,1].map(i=>part((i<0?'왼쪽':'오른쪽')+' 등받이 지지대','cylinder','#ac7244',i*1.77,5.04,-2.04,.36,3.2,.36,-8)),
 ...[-1,1].flatMap(x=>[-1,1].map(z=>part((x<0?'왼쪽 ':'오른쪽 ')+(z<0?'뒷다리':'앞다리'),'cylinder','#ad7346',x*1.88,1.82,z*1.71,.39,3.68,.39,-z*7,0,x*6)))
 ]}]
function cupGeometry(){
 const line=[[0,0],[.76,0],[.82,.02],[.87,.08],[.9,.17],[.99,1.78],[1,1.98],[.99,2],[.935,2],[.925,1.96],[.85,.24],[.82,.18],[.74,.145],[0,.145]]
 const g=new T.LatheGeometry(line.map(p=>new T.Vector2(...p)),48);g.center();return g
}
function kindOf(m){return m.kind??(m.parts.some(p=>p.key)?1:/컵|머그/.test(m.name)?0:/의자|체어/.test(m.name)?2:-1)}
const drafts=new Map()
function rememberProduct(){
 const k=kindOf(model);if(k<0)return
 drafts.set(k,clone(model))
 try{localStorage.setItem('formit-draft-'+k,JSON.stringify(model))}catch{}
}
function removeOldDefault(m){
 if(m&&kindOf(m)===1&&JSON.stringify(m.parts)===JSON.stringify(examples[1].parts)){
 const layers=m.layers||(m.art?[m.art]:[])
 const a=layers[0]
 if(layers.length===1&&a?.src==='/koi.jpg'&&a.scope==='keys'&&a.axis==='top'&&a.zoom===100&&a.ids?.length===m.parts.length-2){
 m=clone(m);delete m.art;m.layers=[]
 }
 }
 return m
}
function chooseProduct(k){
 if(kindOf(model)===k)return
 rememberProduct()
 let next=drafts.get(k)
 if(!next)try{next=JSON.parse(localStorage.getItem('formit-draft-'+k))}catch{}
 load(removeOldDefault(next)||examples[k]);$('prompt').value=''
}
let model,idx=0,dist=20,history=[],busy=false
const clone=structuredClone
function mesh(p){
 const geo=p.shape==='cup'?cupGeometry():p.shape==='rim'?new T.TorusGeometry(.96,.04,10,48).rotateX(Math.PI/2):p.shape==='box'?new RoundedBoxGeometry(p.w,p.h,p.d,gpu&&!p.key?2:1,Math.min(p.w,p.h,p.d)*.23):p.shape==='ball'?new T.SphereGeometry(1,32,20):p.shape==='ring'?new T.TorusGeometry(.8,.2,18,64):new T.CylinderGeometry(p.shape==='cone'?0:1,1,1,48)
 if(p.shape!=='box'){geo.computeBoundingBox();let v=geo.boundingBox.getSize(new T.Vector3());geo.scale(p.w/v.x,p.h/v.y,p.d/v.z)}
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:p.color,roughness:.58,metalness:.09}))
 m.position.set(p.x,p.y,p.z);m.rotation.set(...[p.rx,p.ry,p.rz].map(T.MathUtils.degToRad));m.name=p.name
 if(p.key&&p.key!=='SPACE'){
 let c=document.createElement('canvas');c.width=128;c.height=64;let ctx=c.getContext('2d');ctx.fillStyle=m.material.color.getHSL({}).l>.69?navy:'white';ctx.textAlign='center';ctx.font='bold '+(p.key.length>1?27:41)+'px Arial';ctx.strokeStyle=ctx.fillStyle==='#ffffff'?navy:'#ffffff';ctx.lineWidth=4;ctx.strokeText(p.key,64,46,126);ctx.fillText(p.key,64,46,126)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 const label=new T.Mesh(new T.PlaneGeometry(Math.min(.71,p.w*.86),Math.min(.33,p.d*.7)),new T.MeshBasicMaterial({map:tex,transparent:true}));label.position.y=p.h/2+.002;label.rotation.x=-Math.PI/2;m.add(label)
 }return m
}
function dispose(m){m.traverse(o=>{o.geometry?.dispose();if(o.material?.map&&!o.userData.patch&&o.parent!==root)o.material?.map?.dispose();o.material?.dispose()})}
function view(x=.49,y=.87,z=1){
 const box=new T.Box3().setFromObject(root),size=box.getSize(new T.Vector3());controls.target.copy(box.getCenter(new T.Vector3()))
 dist=Math.max(size.length()*.92,size.length()*1.1/camera.aspect)*2.08
 if(camera.aspect>1.4&&size.x>size.y*1.7)dist*=.94
 controls.minDistance=dist*.12;controls.maxDistance=dist*4;camera.position.set(x,y,z).normalize().multiplyScalar(dist).add(controls.target);controls.update();requestRender()
}
new ResizeObserver(()=>{if(!stage.clientWidth)return;camera.aspect=stage.clientWidth/stage.clientHeight;camera.updateProjectionMatrix();renderer.setSize(stage.clientWidth,stage.clientHeight);view()}).observe(stage)
function remember(){history.push(clone(model));if(history.length>25)history.shift();$('undo').disabled=false}
function load(m,record=true){
 if(record)remember();model=clone(m);model.layers??=model.art?[model.art]:[];delete model.art;for(const a of model.layers)a.frame??=[...a.ids];dispose(root);root.clear();$('parts').replaceChildren()
 model.parts.forEach((p,i)=>{const o=mesh(p);o.userData.id=i;root.add(o);$('parts').add(new Option((i+1)+' · '+p.name,i))})
 const k=kindOf(model);[...$('examples').children].forEach((b,i)=>b.classList.toggle('active',i===k));$('prompt').placeholder=['예) 손잡이를 코발트 블루로 바꿔 줘','예) WASD 키를 민트색으로 바꿔 줘','예) 방석과 등받이를 베이지색으로 바꿔 줘'][k]||'부품을 골라 설명해 주세요'
 $('title').textContent=model.name;$('count').textContent=model.parts.length+'개 부품　/　선택해서 편집하세요';explicit=false;select(0);setMode("single");view()
 sync();persist()
}
function select(i){$('scope').options[2].textContent='선택 부품 · '+model.parts[i].name;renderer.invalidate?.();
 idx=i;$('parts').value=i;const p=model.parts[i];$('custom').value=p.color
 for(const k of ['w','h','d','x','y','z']){$(k).value=p[k];$(k+'v').value=p[k].toFixed(2)}
}
function update(k,v){
 const p=model.parts[idx];p[k]=v;const old=root.children[idx];dispose(old);const o=mesh(p);o.userData.id=idx;root.remove(old);root.add(o);root.children.splice(idx,0,root.children.pop());select(idx);positionPins();paint();persist()
}
for(const color of [cream,orange,mint,gray,navy,'#cca7ed','#292929']){
 const b=document.createElement('button');b.style.background=color;b.title=color;b.onclick=()=>{applyColor(color)};$('colors').append(b)
}
$('colors').insertAdjacentHTML('beforeend','<input type=color id=custom title="직접 선택">')
$('custom').onchange=e=>{applyColor(e.target.value)}
for(const [k,label] of Object.entries({w:'너비',h:'높이',d:'깊이',x:'X 위치',y:'Y 위치',z:'Z 위치'})){
 $('sliders').insertAdjacentHTML('beforeend','<label>'+label+'<input type=range min="'+('whd'.includes(k)?.01:-20)+'" max="20" step=".01" id="'+k+'"><output id="'+k+'v"></output></label>')
 $(k).onpointerdown=remember;$(k).onkeydown=remember;$(k).oninput=e=>update(k,+e.target.value)
}
let explicit=false,chosen=new Set(),mode='single',region=null,down=null
const canvas=renderer.domElement
function setMode(m){
 mode=m;controls.enabled=m!=='region';region=null;down=null
 $('spin').disabled=m==='region';if(m==='region'&&controls.autoRotate){controls.autoRotate=false;$('spin').textContent='▷ 회전'}
 for(const id of ['single','multi','region'])$(id).classList.toggle('on',id===mode)
 $('dragbox').hidden=true;canvas.style.cursor=m==='region'?'crosshair':'grab'
 if(m!=='multi')chosen=new Set([idx]);else if(!explicit)chosen.clear()
 $('scope').value='one';refresh()
}
function refresh(){
 $('scope').options[2].textContent=region?'지정한 사각 영역':'선택 부품 '+chosen.size+'개'
 $('picked').textContent=mode==='region'?(region?model.parts[idx].name+' · 영역 지정됨':'꾸밀 부품 위에서 사각형을 그리세요'):mode==='multi'?'선택 '+chosen.size+'개 · 클릭으로 추가 / 해제':model.parts[idx].name+' · 클릭하여 변경'
 $('clearArt').disabled=!model.layers?.some(a=>a.ids.some(i=>targets().includes(i)))
 $('clearArt').textContent=mode==='region'?'마지막 영역 제거':'그래픽 제거'
 $('sliders').hidden=chosen.size>1||mode==='region'
 $('scope').disabled=mode==='region';$('axis').hidden=mode==='region'
 $('applyArt').disabled=!draft||(mode==='region'&&!region)||!targets().length
 if(!chosen.size)$('parts').selectedIndex=-1
 for(const swatch of $('colors').children)swatch.disabled=!chosen.size
 if(mode==='region')$('clearArt').disabled=!model.layers.some(a=>a.rect&&a.ids.includes(idx))
 $('marks').replaceChildren()
 for(const i of chosen){
 const dot=document.createElement('span');dot.className='pin';dot.dataset.i=i;$('marks').append(dot)
 }
 positionPins()
}
function positionPins(){
 camera.updateMatrixWorld()
 for(const el of $('marks').children){
 const o=root.children[+el.dataset.i];if(!o)continue
 const p=o.position.clone();if(model.parts[+el.dataset.i].key)p.y+=model.parts[+el.dataset.i].h*.46;p.project(camera)
 el.style.left=(p.x+1)*50+'%';el.style.top=(1-p.y)*50+'%'
 el.hidden=p.z>1||p.z<0||!!region
 }
}
function targets(){
 const scope=$('scope').value
 return model.parts.flatMap((p,i)=>(scope==='all'||(scope==='keys'?p.key:chosen.has(i)))?[i]:[])
}
function pick(i,add=false){
 explicit=true
 if(!add)chosen.clear()
 if(add&&chosen.has(i))chosen.delete(i);else chosen.add(i)
 if(chosen.size)select(chosen.has(i)?i:[...chosen].at(-1));$('scope').value='one';refresh()
}
for(const m of ['single','multi','region'])$(m).onclick=()=>setMode(m)
$('scope').onchange=refresh
$('parts').onchange=e=>{if(mode==='region')setMode('single');pick(+e.target.value,mode==='multi')}
function coords(e){
 const r=canvas.getBoundingClientRect()
 return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))]
}
function hitAt([x,y]){
 const ray=new T.Raycaster();ray.setFromCamera({x:x*2-1,y:1-y*2},camera)
 return ray.intersectObjects(root.children,false)[0]?.object
}
canvas.onpointerdown=e=>{
 if(e.button!==0)return
 down=coords(e)
 if(mode==='region'){
 const o=hitAt(down)
 region=null;$('dragbox').hidden=true
 if(!o){down=null;refresh();$('picked').textContent='부품 위에서 드래그를 시작하세요';return}
 pick(o.userData.id);canvas.setPointerCapture(e.pointerId)
 }
}
canvas.onpointermove=e=>{
 if(!down||mode!=='region')return
 const [x,y]=coords(e),[a,b]=down
 $('dragbox').hidden=false
 Object.assign($('dragbox').style,{left:Math.min(x,a)*100+'%',top:Math.min(y,b)*100+'%',width:Math.abs(x-a)*100+'%',height:Math.abs(y-b)*100+'%'})
}
canvas.onpointercancel=()=>{down=null;$('dragbox').hidden=true}
canvas.onpointerup=e=>{
 if(!down)return
 const [x,y]=coords(e),[a,b]=down;down=null
 if(mode!=='region'){
 if(Math.hypot((x-a)*canvas.clientWidth,(y-b)*canvas.clientHeight)>5)return
 const o=hitAt([x,y]);if(!o)return
 if(e.shiftKey&&mode!=='multi')setMode('multi')
 pick(o.userData.id,mode==='multi');return
 }
 if(Math.abs(x-a)*canvas.clientWidth<5||Math.abs(y-b)*canvas.clientHeight<5){$('dragbox').hidden=true;return}
 const o=root.children[idx]
 region={matrix:camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).multiply(o.matrixWorld).toArray(),rect:[2*Math.min(a,x)-1,1-2*Math.max(b,y),2*Math.max(a,x)-1,1-2*Math.min(b,y)]}
 refresh()
}
controls.addEventListener('change',()=>{requestRender();if(region){region=null;$('dragbox').hidden=true;refresh()}positionPins()})
$('fit').onclick=()=>view();$('topview').onclick=()=>view(0,1,.00001);$('front').onclick=()=>view(0,0,1)
for(const k of ['plus','minus'])$(k).onclick=()=>{camera.position.sub(controls.target).multiplyScalar(k==='plus'?.8:1.25).add(controls.target);controls.update();requestRender()}
$('spin').onclick=()=>{$('spin').textContent=(controls.autoRotate=!controls.autoRotate)?'Ⅱ 정지':'▷ 회전';requestRender()}
$('undo').onclick=()=>{if(history.length)load(history.pop(),false);$('undo').disabled=!history.length};$('undo').disabled=true
$('reset').onclick=()=>load(examples[kindOf(model)]||examples[1])
examples.forEach((m,i)=>{let b=document.createElement('button');b.textContent=products[i];b.onclick=()=>chooseProduct(i);$('examples').append(b)})
function download(blob,ext){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='FORMIT.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
$('png').onclick=()=>{renderer.render(scene,camera);renderer.domElement.toBlob(b=>download(b,'png'))}
$('save').onclick=async()=>{try{const {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js');download(new Blob([await new GLTFExporter().parseAsync(root,{binary:true})]),'glb')}catch{$('status').textContent='저장에 실패했어요.'}}
$('go').onclick=async()=>{
 const prompt=$('prompt').value.trim();if(!prompt){$('prompt').focus();return}
 $('go').disabled=true;$('status').textContent='GPT가 부품을 설계하고 있어요…'
 try{
 const original=model
 const previous={product:products[kindOf(model)],parts:model.parts.map((p,index)=>({index,name:p.name,color:p.color}))}
 const r=await fetch('/api/model',{method:'POST',headers:{'Content-Type':'application/json','X-Formit':'1'},body:JSON.stringify({prompt,previous}),signal:AbortSignal.timeout(90000)})
 const j=await r.json();if(j.error){$('status').textContent=j.error;return}
 if(original!==model){$('status').textContent='편집 대상이 바뀌어 적용하지 않았어요.';return}
 if(!Array.isArray(j.changes)||!j.changes.length){$('status').textContent='선택한 제품의 부품 이름과 변경할 내용을 입력해 주세요.';return}
 const next=clone(model)
 for(const change of j.changes){
 const p=next.parts[change.index];if(!p)continue
 if(/^#[0-9a-f]{6}$/i.test(change.color)){
 p.color=change.color
 for(const a of next.layers)if(!a.rect)a.ids=a.ids.filter(i=>i!==change.index)
 }
 for(const k of ['w','h','d'])if(Number.isFinite(change[k]))p[k]=Math.min(20,p[k]*T.MathUtils.clamp(change[k],.35,2.5))
 }
 next.layers=next.layers.filter(a=>a.ids.length)
 load(next);$('status').textContent='수정 완료 · 되돌리기로 이전 디자인을 복원할 수 있어요.';$('prompt').value=''
 }catch{$('status').textContent='생성에 실패했어요. 네트워크를 확인하거나 설명을 줄여 주세요.'}finally{$('go').disabled=false}
}
let draft=null,revision=0,imageRequest=0
function tab(art){
 $('shapeview').hidden=art;$('artview').hidden=!art
 $('shapeTab').classList.toggle('active',!art);$('artTab').classList.toggle('active',art)
}
$('shapeTab').onclick=()=>tab(false);$('artTab').onclick=()=>tab(true)
function prepare(src,name='선택한 이미지'){
 draft=src
 $('swatch').hidden=!src;$('emptyArt').hidden=!!src;$('imageMeta').hidden=!src
 if(src)$('swatch').src=src;else $('swatch').removeAttribute('src')
 $('imageName').textContent=src?name:''
 refresh()
}
$('emptyArt').onclick=()=>$('file').click()
$('discardArt').onclick=()=>{imageRequest++;prepare(null);$('msg').textContent='이미지를 생성하거나 사진을 첨부해 주세요.'}
const maps=new Map()
function sync(){
 imageRequest++
 const keys=model.parts.some(p=>p.key)
 $('scope').options[0].disabled=!keys
 $('axis').value=keys?'top':'front';$('zoom').value=100;$('percent').value='100%'
 const last=model.layers.at(-1)
 prepare(last?.src||null,'현재 적용된 이미지')
 $('msg').textContent=last?.src?'이미지를 교체하거나 다른 부위에 적용할 수 있어요.':'이미지를 생성하거나 사진을 첨부해 주세요.'
 refresh();paint()
}
function strip(ids){
 for(const a of model.layers)a.ids=a.ids.filter(i=>!ids.includes(i))
 model.layers=model.layers.filter(a=>a.ids.length)
}
async function paint(){
 const ticket=++revision
 $('save').disabled=true
 const sources=new Set(model.layers.map(a=>a.src).filter(Boolean))
 for(const [src,map] of maps)if(!sources.has(src)){map.dispose();maps.delete(src)}
 for(const src of sources)if(!maps.has(src)){
  const im=new Image();im.src=src
  try{await im.decode()}catch{if(ticket===revision)$('msg').textContent='그림을 읽을 수 없어요.';continue}
  if(ticket!==revision)return
  const texture=new T.Texture(im);texture.colorSpace=T.SRGBColorSpace;texture.needsUpdate=true;maps.set(src,texture)
 }
 if(ticket!==revision)return
 decorate(root,model,maps)
 $('save').disabled=false;renderer.invalidate?.()
}
function decorate(root,model,maps){
 for(const o of root.children){
  for(const child of [...o.children])if(child.userData.patch){o.remove(child);child.geometry.dispose();child.material.dispose()}
  o.material.map=null;o.material.color.set(model.parts[o.userData.id].color);o.material.needsUpdate=true
 }
 root.updateMatrixWorld(true)
 model.layers.forEach((a,n)=>{
  const texture=maps.get(a.src)
  if(a.src&&!texture)return
  const objects=a.ids.map(i=>root.children[i]).filter(Boolean)
  if(a.rect){
   for(const o of objects){
    const geo=patchGeometry(o,a,n);if(!geo)continue
    const mat=new T.MeshStandardMaterial({map:texture||null,color:a.color||'#ffffff',polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1-n})
    const m=new T.Mesh(geo,mat);m.name='표면 디자인';m.userData.patch=true;m.renderOrder=n+1;o.add(m)
   }
   return
  }
  const box=new T.Box3()
  for(const i of a.frame||a.ids){const o=root.children[i];if(o)box.expandByObject(o,true)}
  const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3())
  const [h,v]=a.axis==='top'?['x','z']:a.axis==='side'?['z','y']:['x','y']
  const ratio=texture.image.width/texture.image.height,width=Math.max(size[h],size[v]*ratio)*100/a.zoom
  const point=new T.Vector3()
  for(const o of objects){
   const {position,uv}=o.geometry.attributes
   for(let i=0;i<position.count;i++){
    point.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld).sub(center)
    uv.setXY(i,.5+point[h]/width,.5+(v==='z'?-1:1)*point[v]*ratio/width)
   }
   uv.needsUpdate=true;o.material.color.set(0xffffff);o.material.map=texture;o.material.needsUpdate=true
  }
 })
}
function done(message){
 refresh();paint();persist();$('msg').textContent=message
}
function applyColor(color){
 if(!chosen.size)return
 if(mode==='region'&&!region){$('picked').textContent='먼저 부품 위에서 드래그하세요';return}
 remember()
 if(region)model.layers.push({...region,color,ids:[idx],zoom:100})
 else{
 strip([...chosen])
 for(const i of chosen){
 model.parts[i].color=color
 const old=root.children[i],o=mesh(model.parts[i]);dispose(old);o.userData.id=i;root.remove(old);root.add(o);root.children.splice(i,0,root.children.pop())
 }
 }
 $('custom').value=color;done('선택한 곳에 색상을 적용했어요.')
}
function persist(){
 try{localStorage.formit=JSON.stringify(model)}catch{$('msg').textContent='자동 저장 공간이 부족해요. GLB로 저장해 주세요.'}
}
$('applyArt').onclick=()=>{
 const ids=targets();if(!draft||!ids.length||mode==='region'&&!region)return
 remember();if(!region)strip(ids)
 model.layers.push({...region,src:draft,axis:$('axis').value,zoom:+$('zoom').value,ids,frame:[...ids]})
 done(region?'지정한 영역에 적용했어요.':ids.length+'개 부품에 적용했어요.')
}
$('clearArt').onclick=()=>{
 const ids=targets()
 if(mode==='region'){
 const i=model.layers.findLastIndex(a=>a.rect&&a.ids.includes(idx))
 if(i<0){$('msg').textContent='이 부품에 붙인 부분 그래픽이 없어요.';return}
 remember();model.layers.splice(i,1)
 }else{remember();strip(ids)}
 done('그래픽을 제거했어요.')
}
$('zoom').oninput=()=>{$('percent').value=$('zoom').value+'%'}
$('upload').onclick=()=>$('file').click()
async function attachPhoto(f){
 if(!f)return
 const ticket=++imageRequest
 if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>20000000){
 $('msg').textContent='20MB 이하의 JPG, PNG, WebP 사진을 선택해 주세요.';return
 }
 $('msg').textContent='사진을 불러오는 중…'
 const url=URL.createObjectURL(f)
 try{
 const image=new Image();image.src=url;await image.decode()
 if(!image.naturalWidth||!image.naturalHeight)throw Error()
 const factor=Math.min(1,1536/Math.max(image.naturalWidth,image.naturalHeight))
 const c=document.createElement('canvas');c.width=Math.max(1,Math.round(image.naturalWidth*factor));c.height=Math.max(1,Math.round(image.naturalHeight*factor))
 c.getContext('2d').drawImage(image,0,0,c.width,c.height)
 const src=c.toDataURL('image/webp',.88)
 if(ticket!==imageRequest)return
 prepare(src,f.name);$('msg').textContent='사진을 불러왔어요. 적용할 부위를 선택해 주세요.'
 }catch{if(ticket===imageRequest)$('msg').textContent='이 사진을 열 수 없어요. 다른 이미지 파일을 선택해 주세요.'}
 finally{URL.revokeObjectURL(url)}
}
$('file').onchange=e=>{const f=e.target.files[0];e.target.value='';attachPhoto(f)}
const drop=$('artDrop')
drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')}
drop.ondragleave=e=>{if(!drop.contains(e.relatedTarget))drop.classList.remove('over')}
drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');attachPhoto(e.dataTransfer.files[0])}
$('makeArt').onclick=async()=>{
 const prompt=$('brief').value.trim();if(!prompt){$('brief').focus();return}
 const ticket=++imageRequest
 $('makeArt').disabled=true;$('msg').textContent='그림을 생성하고 있어요…';$('makeArt').textContent='생성 중…'
 try{
 const r=await fetch('/api/art',{method:'POST',headers:{'Content-Type':'application/json','X-Formit':'1'},body:JSON.stringify({prompt}),signal:AbortSignal.timeout(180000)})
 const data=await r.json()
 if(ticket!==imageRequest)return
 if(!data.src){$('msg').textContent=data.error||'이미지 생성 실패';return}
 prepare(data.src,'AI 생성 이미지');$('msg').textContent='그림이 준비됐어요. 아래에서 범위를 고르고 적용하세요.'
 }catch{if(ticket===imageRequest)$('msg').textContent='이미지 생성에 실패했어요. 연결 상태를 확인해 주세요.'}
 finally{$('makeArt').disabled=false;$('makeArt').textContent='✦ 이미지 생성'}
}
tab(true)


try{const old=JSON.parse(localStorage.formit);if(kindOf(old)<0){localStorage.formitLegacy=localStorage.formit;throw Error()}load(removeOldDefault(old),false)}catch{load(examples[1],false)}
requestRender()
$('roomBtn').onclick=async()=>{
 if($('save').disabled)return
 $('roomBtn').disabled=true
 try{
 const {install}=await import('./rooms.js')
 install({gpu,mesh,decorate,products,makeProduct:k=>{let m=clone(examples[k]);m.layers=m.art?[m.art]:[];delete m.art;return m},getDesign:()=>model,restore:m=>{rememberProduct();load(m)},download,onLeave:requestRender,thumbnail:()=>{
 renderer.render(scene,camera)
 const c=document.createElement('canvas');c.width=180;c.height=Math.max(70,Math.round(180*canvas.height/canvas.width));c.getContext('2d').drawImage(canvas,0,0,c.width,c.height);return c.toDataURL('image/webp',.8)
}})
 await $('roomBtn').onclick()
 }catch{$('status').textContent='방을 불러오지 못했어요. 다시 시도해 주세요.'}
 finally{$('roomBtn').disabled=false}
}
