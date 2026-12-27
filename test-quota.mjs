import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import {readFileSync} from 'node:fs'
import worker from './dist/server/index.js'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_generation_quota.sql','utf8'))
const DB={prepare(sql){return {bind(...args){return {first:async()=>db.prepare(sql).get(...args)}}}}}
let paid=0
globalThis.fetch=async(url)=>{assert.ok(url.startsWith('https://api.openai.com/'));paid++;return Response.json({data:[{b64_json:'abc'}],output:[{content:[{type:'output_text',text:'{"changes":[]}'}]}]})}
const request=(endpoint,env={OPENAI_API_KEY:'mock-test-key',DB},body={prompt:'테스트',previous:{product:'컵',parts:[{index:0,name:'컵 본체',color:'#ffffff'}]}})=>worker.fetch(new Request('https://test.invalid/api/'+endpoint,{method:'POST',headers:{'X-Formit':'1','Content-Type':'application/json'},body:JSON.stringify(body)}),env)
const result=await Promise.all(Array.from({length:10},()=>request('art')))
assert.equal(result.filter(r=>r.status===200).length,3)
assert.equal(result.filter(r=>r.status===429).length,7)
assert.equal(paid,3)
db.exec("UPDATE generation_quota SET day='1900-01-01'")
for(let i=0;i<3;i++)assert.equal((await request('art')).status,200)
db.exec("UPDATE generation_quota SET day='1900-01-01'")
for(let i=0;i<2;i++)assert.equal((await request('art')).status,200)
assert.equal((await request('art')).status,429)
for(let i=0;i<15;i++)assert.equal((await request('model')).status,200)
assert.equal((await request('model')).status,429)
assert.equal((await request('art',{OPENAI_API_KEY:'mock-test-key'})).status,503)
assert.equal((await request('model',undefined,{prompt:123})).status,400)
assert.equal((await request('art',undefined,{prompt:'x'.repeat(30000)})).status,400)
assert.equal(paid,23)
const page=await worker.fetch(new Request('https://test.invalid/'),{})
const js=await worker.fetch(new Request('https://test.invalid/studio.js?v=2.5'),{})
assert.equal(page.status,200);assert.equal(js.status,200)
assert.match(js.headers.get('cache-control'),/immutable/)
assert.ok(!(await js.text()).includes('mock-test-key'))
console.log('PASS 3/day & 8/lifetime image, 15/day model, concurrency, fail-closed, invalid payload, public asset; upstream mocked')
