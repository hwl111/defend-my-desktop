import assert from 'node:assert/strict'
export default async function({evalJS,rpc,resize,sleep,snap}){
  await resize(390,844)
  await evalJS(`(()=>{
    let now=performance.now()
    Math.random=()=>.25
    window.requestAnimationFrame=f=>window.nextFrame=f
    window.ticks=n=>{for(let i=0;i<n;i++)nextFrame(now+=100)}
    window.run=k=>document.querySelector('[data-action="'+k+'"]').click()
    window.at=(x,y)=>{
      const r=document.querySelector('#board').getBoundingClientRect()
      return {x:r.left+x*r.width/450,y:r.top+y*r.height/800}
    }
  })()`)
  await sleep(100)
  await evalJS("run('campaign');run('launch');ticks(40)")
  await snap('incoming')
  await evalJS("ticks(12)")
  await snap('volley')
  const touch=async(x,y)=>{
    const pt=await evalJS('at('+x+','+y+')')
    await rpc('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...pt,id:1}]})
    await rpc('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }
  await touch(144,344)
  await evalJS('ticks(1)')
  await snap('intercepted')
  await evalJS('ticks(9)')
  assert.equal(await evalJS('document.querySelector("#num-hp").innerText'),'90%')
  await evalJS("run('pause');run('codex');run('entry-spam')")
  assert.match(await evalJS('document.querySelector("#dialog").innerText'),/邮件齐射/)
  await snap('mailCard')
}
