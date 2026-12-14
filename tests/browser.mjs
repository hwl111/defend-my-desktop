// Run against a temporary, isolated headless Chrome using Node 22+.
import {spawn} from 'node:child_process'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import {setTimeout as sleep} from 'node:timers/promises'
const dir=mkdtempSync(join(tmpdir(),'desktop-test-'))
const proc=spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{windowsHide:true})
let server
try {
  let url=process.env.GAME_URL||new URL('../守卫我的电脑桌面.html',import.meta.url).href
  if(process.argv.includes('--index'))url=new URL('../index.html',import.meta.url).href
  if(process.argv.includes('--source')){
    server=createServer(async(req,res)=>{
      if(!/^\/(index\.html|style\.css|src\/[a-z]+\.js)$/.test(req.url)){res.writeHead(404);res.end();return}
      try{
        const data=await readFile(new URL('..'+req.url,import.meta.url))
        res.setHeader('Content-Type',req.url.endsWith('.js')?'text/javascript':req.url.endsWith('.css')?'text/css':'text/html;charset=utf-8')
        res.end(data)
      }catch{res.writeHead(404);res.end()}
    })
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    url='http://127.0.0.1:'+server.address().port+'/index.html'
  }
  const endpoint=await new Promise((resolve,reject)=>{
    proc.stderr.on('data',s=>{const match=String(s).match(/DevTools listening on (ws:\S+)/);if(match)resolve(match[1])})
    proc.on('error',reject);proc.on('exit',()=>reject(Error('Chrome exited')))
    setTimeout(()=>reject(Error('headless startup timeout')),9000).unref()
  })
  const tab=(await(await fetch('http://'+new URL(endpoint).host+'/json/list')).json()).find(t=>t.type==='page')
  const ws=new WebSocket(tab.webSocketDebuggerUrl)
  await once(ws,'open')
  let id=0, failures=0
  const pending=new Map()
  ws.onmessage=({data})=>{
    const m=JSON.parse(data)
    if(m.method==='Runtime.exceptionThrown'){console.error(m.params.exceptionDetails.exception?.description);failures++}
    if(m.id)pending.get(m.id)?.(m)
  }
  const rpc=(method,params={})=>new Promise((resolve,reject)=>{
    pending.set(++id,m=>{pending.delete(m.id);if(m.error)reject(m.error);else resolve(m.result)})
    ws.send(JSON.stringify({id,method,params}))
  })
  const evalJS=async expression=>{
    const r=await rpc('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
    if(r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description||'evaluation failed')
    return r.result.value
  }
  const resize=async(width,height,deviceScaleFactor=1)=>{
    await rpc('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor,mobile:false})
    await sleep(220)
  }
  const snap=async name=>{
    await sleep(100)
    const {data}=await rpc('Page.captureScreenshot',{format:'png'})
    writeFileSync(join(dir,'../desktop-'+name+'.png'),Buffer.from(data,'base64'))
    console.log(join(tmpdir(),'desktop-'+name+'.png'))
  }
  await rpc('Runtime.enable')
  await rpc('Page.enable')
  await resize(1366,768)
  await rpc('Page.navigate',{url})
  await sleep(470)
  if(process.argv[2])await (await import('./'+process.argv[2]+'.mjs')).default({rpc,evalJS,snap,resize,sleep})
  else {
    await snap('home')
    await resize(390,844)
    await snap('phone')
  }
  if(failures)process.exitCode=1
  ws.close()
} finally {
  server?.close()
  proc.kill()
  await sleep(400)
  if(dir.startsWith(join(tmpdir(),'desktop-test-')))rmSync(dir,{recursive:true,force:true,maxRetries:3})
}
