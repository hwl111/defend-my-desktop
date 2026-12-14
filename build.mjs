import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=file=>readFileSync(file,'utf8')
const seen=new Set()
function bundle(file){
  if(seen.has(file))return ''
  seen.add(file)
  let dep=''
  const source=read('src/'+file).replace(/^import .*? from ['"]\.\/(.+)['"]\s*$/gm,(_,key)=>{
    dep+=bundle(key);return ''
  }).replace(/^export /gm,'')
  return dep+'\n// '+file+'\n'+source+'\n'
}
writeFileSync('守卫我的电脑桌面.html',read('index.html')
  .replace(/<link rel="stylesheet".+>/,()=>'<style>\n'+read('style.css')+'\n</style>')
  .replace(/<a id="offline"[\s\S]*?<script type="module"[^>]*><\/script>/,()=>'<script type="module">'+bundle('main.js')+'</script>'))
