import assert from 'node:assert/strict'
export default async function({rpc,evalJS,snap,resize,sleep}){
  await resize(390,844)
  await evalJS(`(()=>{
    let now=performance.now()
    Math.random=()=>.25
    window.requestAnimationFrame=f=>window.nextFrame=f
    window.ticks=(n=1)=>{for(let i=0;i<n;i++)nextFrame(now+=100)}
    window.run=id=>{
      const root=document.querySelector('#veil').hidden?document.querySelector('#desktop').hidden?'#game':'#desktop':'#dialog'
      const b=document.querySelector(root+' [data-action="'+id+'"]')
      if(!b||b.disabled)throw Error('Unavailable '+id+' in '+root)
      b.click()
    }
    window.at=(x,y)=>{
      const r=document.querySelector('#board').getBoundingClientRect()
      return {x:r.left+x*r.width/450,y:r.top+y*r.height/800}
    }
    window.tap=(x,y)=>{
      const a=at(x,y)
      for(const type of ['pointerdown','pointerup'])document.getElementById('board').dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:5,clientX:a.x,clientY:a.y}))
    }
    window.place=(key,x,y)=>{document.querySelector('[data-tool='+key+']').click();tap(x,y)}
    window.home=()=>{run('pause');run('back-menu');run('menu')}
    window.startTrial=k=>{run('trials');run('trial-'+k);run('trialGo');ticks()}
  })()`)
  await sleep(90)
  const run=async code=>evalJS(code+';true')
  const touch=async(type,point)=>rpc('Input.dispatchTouchEvent',{type,touchPoints:point?[{...point,id:0}]:[]})
  const drag=async(x,y,end,name)=>{
    await touch('touchStart',await evalJS('at('+x+','+y+')'))
    await touch('touchMove',end)
    await sleep(90);await run('ticks()')
    if(name)await snap(name)
    await touch('touchEnd');await sleep(100)
    await run('ticks()')
  }
  await run("run('workshop')")
  await snap('rig')
  await run("run('close');run('trophies')")
  await snap('medals')
  await run("run('close');run('codex');run('entry-swift_ad')")
  await snap('rare')
  await run("run('close');run('trials')")
  await snap('trials')
  await run("run('trial-twin');run('trialGo');ticks()")
  await snap('twin')
  await drag(225,299,await evalJS("at(125,249)"),'moving')
  await run("run('pause')")
  assert.match(await evalJS('document.querySelector("#dialog").innerText'),/搬家 ×1/)
  await run("run('resume');home();startTrial('flood');place('shield',125,399);place('ball',125,449);tap(125,399);run('enhance')")
  await snap('fusion')
  await run("run('evolve-fusion');ticks();tap(125,399)")
  assert.match(await evalJS("document.querySelector('#context').innerText"),/超级安全卫士/)
  await run("run('copy');tap(325,399);ticks();tap(325,399)")
  assert.match(await evalJS("document.querySelector('#context').innerText"),/卸载 \+0 MB/)
  await snap('copied')
  await run("run('cancel');home();startTrial('flood');place('shield',125,399);tap(125,399);run('upgrade');tap(125,399);run('upgrade');tap(125,399);run('enhance')")
  await snap('evolution')
  await run("run('evolve-fire');ticks();tap(125,399)")
  assert.match(await evalJS("document.querySelector('#context').innerText"),/超级防火墙/)
  const ctrlKey=async code=>{
    for(const type of ['keyDown','keyUp'])await rpc('Input.dispatchKeyEvent',{type,code,key:code.at(-1).toLowerCase(),modifiers:2})
  }
  await ctrlKey('KeyC')
  await rpc('Input.dispatchMouseEvent',{type:'mouseMoved',...await evalJS('at(325,399)')})
  await ctrlKey('KeyV')
  await run("ticks();tap(325,399)")
  assert.match(await evalJS("document.querySelector('#context').innerText"),/超级防火墙[\s\S]+卸载 \+0 MB/)
  await run("run('cancel');home();startTrial('hands');ticks(9);run('pause')")
  assert.match(await evalJS('document.querySelector("#dialog").innerText'),/手动回收不限次/)
  await run("run('resume')")
  const dock=await evalJS("(()=>{const b=document.querySelector('[data-tool=bin]').getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2}})()")
  await drag(23,260,dock,'dragToBin')
  assert.match(await evalJS("document.querySelector('#intercepts').textContent"),/1 个/)
  await run("home();startTrial('flood');ticks(9);document.querySelector('[data-tool=task]').click()")
  await drag(6,182,await evalJS('at(180,380)'),'box')
  assert.match(await evalJS("document.querySelector('#intercepts').textContent"),/4 个/)
  await run("home();startTrial('hunt');place('shield',125,399);place('shield',325,399);place('shield',225,299);place('shield',225,499);place('shield',125,249);ticks(23)")
  await snap('mutant')
  await run("for(let i=0;i<44;i++){ticks(10);if(!document.querySelector('#veil').hidden){if(document.querySelector('#dialog.incident'))break;run('choose-0')}}")
  await snap('incident')
  assert.ok(await evalJS("!!document.querySelector('#dialog.incident')"))
  await run("run('incident-1');ticks();home();run('workshop')")
  assert.ok(await evalJS("!document.querySelector('[data-action=buy-cpu]').disabled"))
  await run("run('buy-cpu')")
  await snap('upgradePC')
  await rpc('Page.reload');await sleep(600)
  assert.equal(await evalJS("JSON.parse(localStorage.getItem('defend-v2-campaign')).parts.cpu"),1)
  console.log('Mobile gestures, evolution, fusion, copying, events, shop and save persistence passed')
}
