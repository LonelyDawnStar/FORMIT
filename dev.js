import http from 'node:http'
import app from './dist/server/index.js'
http.createServer(async(req,res)=>{
 const data=[];for await(const chunk of req)data.push(chunk)
 const r=await app.fetch(new Request('http://'+req.headers.host+req.url,{method:req.method,headers:req.headers,body:data.length?Buffer.concat(data):undefined}),process.env)
 res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))
}).listen(Number(process.env.PORT)||3000,'127.0.0.1')
