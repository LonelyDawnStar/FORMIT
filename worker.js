import stars from './stars.jpg'
import koi from './koi.jpg'
import html from './index.html'
import assets from './client-assets.js'
const response=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}})
const bytes=x=>Uint8Array.from(atob(x),v=>v.charCodeAt(0))
async function secret(env){
 if(env.OPENAI_API_KEY)return env.OPENAI_API_KEY
 const k=await crypto.subtle.importKey('raw',bytes(env.FORMIT_WRAP),'AES-GCM',false,['decrypt'])
 const b=bytes(env.FORMIT_CIPHER)
 return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},k,b.slice(12)))
}
// One atomic SQLite write reserves a call BEFORE contacting OpenAI.
const limits={art:{daily:3,total:8},model:{daily:15,total:40}}
async function reserve(env,endpoint){
 if(!env.DB)return {error:'AI 사용량 제한 서버를 사용할 수 없어 생성이 일시 중지됐어요.',status:503}
 const {daily,total}=limits[endpoint]
 const day=new Date(Date.now()+9*3600000).toISOString().slice(0,10)
 try{
  const row=await env.DB.prepare(`INSERT INTO generation_quota(endpoint,day,daily_count,total_count) VALUES (?, ?, 1, 1)
   ON CONFLICT(endpoint) DO UPDATE SET day=excluded.day,
    daily_count=CASE WHEN generation_quota.day=excluded.day THEN generation_quota.daily_count+1 ELSE 1 END,
    total_count=generation_quota.total_count+1
   WHERE generation_quota.total_count<? AND (generation_quota.day<>excluded.day OR generation_quota.daily_count<?)
   RETURNING daily_count,total_count`).bind(endpoint,day,total,daily).first()
  return row?null:{error:'공개 체험 AI 이용 한도를 모두 사용했어요. 직접 편집과 사진 첨부는 계속 사용할 수 있어요.',status:429}
 }catch{return {error:'AI 사용량 제한 서버를 사용할 수 없어 생성이 일시 중지됐어요.',status:503}}
}
const obj=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false})
const str={type:'string'},num={type:'number'}
const schema=obj({changes:{type:'array',items:obj({index:{type:'integer'},color:str,w:num,h:num,d:num})}})
export default {async fetch(req,env){
 const u=new URL(req.url)
 if(Object.hasOwn(assets,u.pathname))return new Response(assets[u.pathname],{headers:{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':(u.pathname!=='/studio.js'||u.search==='?v=2.5')?'public,max-age=31536000,immutable':'no-cache','X-Content-Type-Options':'nosniff'}})
 if(['/stars.jpg','/koi.jpg'].includes(u.pathname))return new Response(bytes((u.pathname==='/stars.jpg'?stars:koi).split(',')[1]),{headers:{'Content-Type':'image/jpeg','Cache-Control':'private,max-age=86400'}})
 if(!['/api/model','/api/art'].includes(u.pathname))return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}})
 if(req.method!=='POST'||req.headers.get('X-Formit')!=='1'||(req.headers.has('origin')&&req.headers.get('origin')!==u.origin))return response({error:'요청을 확인해 주세요.'},403)
 try{
 if(Number(req.headers.get('content-length'))>18000)return response({error:'요청이 너무 길어요.'},400)
 const reader=req.body?.getReader()
 if(!reader)return response({error:'설명을 입력해 주세요.'},400)
 const chunks=[];let count=0
 while(true){const {done,value}=await reader.read();if(done)break;count+=value.length;if(count>18000){await reader.cancel();return response({error:'요청이 너무 길어요.'},400)}chunks.push(value)}
 const body=await new Blob(chunks).text()
 if(body.length>18000)return response({error:'요청이 너무 길어요.'},400)
 const data=JSON.parse(body)
 if(typeof data.prompt!=='string'||!data.prompt.trim()||data.prompt.length>500)return response({error:'설명을 입력해 주세요.'},400)
 const endpoint=u.pathname.endsWith('/art')?'art':'model'
 if(endpoint==='model'&&(!Array.isArray(data.previous?.parts)||data.previous.parts.length>90||!['컵','키보드','의자'].includes(data.previous.product)))return response({error:'제품 정보를 확인해 주세요.'},400)
 const key=await secret(env)
 const denied=await reserve(env,endpoint)
 if(denied)return response({error:denied.error},denied.status)
 if(endpoint==='art'){
 const img=await fetch('https://api.openai.com/v1/images/generations',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({model:'gpt-image-2',size:'1024x1024',quality:'medium',output_format:'jpeg',output_compression:88,n:1,prompt:'Design only a flat 2D seamless surface artwork for printing. Full bleed edge to edge. No product mockup, no object being decorated, no shadows, no borders. Keep the central band visually strong. Design brief: '+data.prompt})})
 const result=await img.json()
 if(!img.ok||!result.data?.[0]?.b64_json)return response({error:'이미지 생성 실패 ('+img.status+'). 모델 접근 권한, 사용 한도 또는 입력 내용을 확인해 주세요.'},502)
 return response({src:'data:image/jpeg;base64,'+result.data[0].b64_json})
 }
 const r=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({model:'gpt-4.1-mini',store:false,max_output_tokens:3800,
 instructions:'Modify only the supplied parts of the selected cup, keyboard or chair. Return changed indices only, never invent parts or change product type. For each changed part use color #RRGGBB or empty string to keep current finish. w h d are width height depth multipliers; use 1 for unchanged dimensions. If unrelated return empty changes.',input:JSON.stringify({prompt:data.prompt,previous:data.previous}),text:{format:{type:'json_schema',name:'product',strict:true,schema}}})})
 const j=await r.json()
 if(!r.ok)return response({error:j.error?.code==='insufficient_quota'?'API 잔액 또는 사용 한도를 확인해 주세요.':'GPT 요청 실패 ('+r.status+'). 잠시 후 다시 시도해 주세요.'},502)
 const out=j.output.flatMap(x=>x.content||[]).find(x=>x.type==='output_text')
 return response(JSON.parse(out.text))
 }catch{return response({error:'모델 생성에 실패했어요. 설명을 더 간단히 입력해 보세요.'},502)}
}}
