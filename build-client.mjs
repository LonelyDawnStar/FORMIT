import {build} from 'esbuild'
import {writeFileSync} from 'node:fs'
import {basename} from 'node:path'
const result=await build({entryPoints:['app.js'],bundle:true,minify:true,format:'esm',splitting:true,write:false,outdir:'client',chunkNames:'[name]-[hash]'})
const assets=Object.fromEntries(result.outputFiles.map(f=>['/'+(basename(f.path)==='app.js'?'studio.js':basename(f.path)),f.text]))
writeFileSync('client-assets.js','export default '+JSON.stringify(assets)+'\n')
for(const [name,source] of Object.entries(assets))console.log(name,Buffer.byteLength(source))
