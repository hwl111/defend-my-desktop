import assert from 'node:assert/strict'
export default async function({rpc,evalJS,snap,resize,sleep}){
  await resize(412,915)
  // Simulate animation frames in batches to cover a whole round.
  await evalJS(`(()=>{
    let now=performance.now(),seed=34567
    Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
    window.requestAnimationFrame=callback=>window.nextFrame=callback
    window.advance=(n=1)=>{for(let i=0;i<n;i++){
      nextFrame(now+=150)
      if(!document.getElementById('veil').hidden&&document.querySelector('#dialog.incident')){
        run(document.querySelector('[data-action=incident-2]')?'incident-2':'incident-1')
      }
    }}
    window.run=id=>document.querySelector('[data-action="'+id+'"]').click()
    window.use=k=>document.querySelector('[data-tool="'+k+'"]').click()
    window.point=(x,y)=>{
      const r=document.getElementById('board').getBoundingClientRect()
      return {clientX:r.left+x*r.width/450,clientY:r.top+y*r.height/800,pointerId:1}
    }
    window.tap=(x,y)=>{for(const type of ['pointerdown','pointerup'])document.getElementById('board').dispatchEvent(new PointerEvent(type,{bubbles:true,...point(x,y)}))}
    window.read=()=>[document.getElementById('num-time').textContent,document.getElementById('num-hp').textContent,document.getElementById('num-ram').textContent,document.getElementById('level').innerText,document.getElementById('veil').hidden?'':document.querySelector('#dialog h2')?.innerText]
  })()`)
  await sleep(100)
  assert.match(await evalJS("run('play');use('power');document.getElementById('dialog').innerText"),/解锁强制重启/)
  await evalJS("run('resume');advance(260)")
  console.log(await evalJS('read()'))
  assert.match(await evalJS("read()[4]"),/寄了/)
  await snap('loss')
  await evalJS("run('menu');run('triple');run('play');advance(1)")
  const touch=(type,xy)=>rpc('Input.dispatchTouchEvent',{type,touchPoints:xy?[{...xy,id:0}]:[]})
  const coords=await evalJS(`(()=>{
    const r=document.querySelector('[data-tool=shield]').getBoundingClientRect()
    const p=point(125,399)
    return [{x:r.x+r.width/2,y:r.y+r.height/2},{x:p.clientX,y:p.clientY}]
  })()`)
  await touch('touchStart',coords[0]);await touch('touchMove',coords[1]);await touch('touchEnd')
  await sleep(100)
  assert.ok(parseInt(await evalJS('advance();read()[2]'))<100,'drag to place')
  await evalJS("use('shield');tap(325,399);advance(5)")
  let builds=[[225,299],[225,499],[125,299],[325,499],[125,499],[325,299],[175,299],[275,299],[175,499],[275,499]]
  const upgrades=[[125,399],[325,399],[225,299],[225,499]]
  let levels=0,boss=false,won=false
  for(let i=0;i<110;i++) {
    const [time,hp,ram,lv,modal]=await evalJS('advance(10);read()')
    if(modal?.includes('升级')) {
      levels++
      if(levels===1)await snap('level')
      await evalJS("run('choose-0');advance()")
    }else if(modal) {
      console.log({time,hp,lv,modal})
      if(modal.includes('寄了'))break
      won=modal.includes('安全保存')
      await snap('win');break
    }
    if(parseInt(ram)>130&&builds.length) {
      const [x,y]=builds.shift()
      const type=builds.length===5?'ball':builds.length===4?'undo':builds.length===3?'bin':'shield'
      await evalJS(`use('${type}');tap(${x},${y})`)
    }else if(!builds.length&&upgrades.length&&parseInt(ram)>=60){
      const [x,y]=upgrades.shift()
      await evalJS(`tap(${x},${y});run('upgrade')`)
    }
    if(time<'00:21'&&!boss){boss=true;await snap('boss')}
    if(i===52)await snap('battle')
  }
  assert.ok(boss&&won&&levels>3,'boss and win')
  console.log({levels})
  await evalJS("HTMLAnchorElement.prototype.click=()=>{};run('save')")
  assert.ok(await evalJS("document.querySelector('#saved img').src.startsWith('data:image/png')"))
  await snap('card')
  await evalJS("run('endless');advance(30)")
  console.log(await evalJS('read()'))
  assert.match(await evalJS("document.getElementById('stage').innerText"),/加班/)
  for(let i=0;i<22;i++){
    const end=await evalJS('advance(100);read()[4]')
    if(end?.includes('升级'))await evalJS("run('choose-0')")
    if(end?.includes('加班结束'))break
  }
  assert.match(await evalJS('read()[4]'),/加班结束/)
  await evalJS("run('menu');run('system')")
  assert.match(await evalJS("document.getElementById('dialog').innerText"),/第 1 名/)
  await snap('rank')
}
