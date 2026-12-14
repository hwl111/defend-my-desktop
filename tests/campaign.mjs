import assert from 'node:assert/strict'
export default async function(env){
  return playCampaign(env,false)
}
export async function playCampaign({rpc,evalJS,snap,resize,sleep},mutant){
  await resize(390,844)
  // Use synthetic frames and pointer taps, without modifying the game or its save.
  await evalJS(`(()=>{
    let now=performance.now(),seed=863
    Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
    window.requestAnimationFrame=f=>window.nextFrame=f
    window.run=id=>{
      const root=document.querySelector('#veil').hidden?document.querySelector('#desktop').hidden?'#game':'#desktop':'#dialog'
      const b=document.querySelector(root+' [data-action="'+id+'"]')
      if(!b||b.disabled)throw Error('Unavailable '+id+' in '+root)
      b.click()
    }
    window.tick=()=>nextFrame(now+=150)
    window.tap=(x,y)=>{
      const el=document.getElementById('board')
      const r=el.getBoundingClientRect()
      for(const type of ['pointerdown','pointerup'])el.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:5,clientX:r.x+x*r.width/450,clientY:r.y+y*r.height/800}))
    }
    const spots=[[125,399],[325,399],[225,299],[225,499],[125,299],[325,499],[125,499],[325,299],[175,299],[275,499],[175,499],[275,299]]
    const ids=['shield','shield','shield','shield','ball','undo','bin','shield','shield','ball','shield','shield']
    const prices={shield:60,bin:130,ball:80,undo:110}
    const data=id=>document.getElementById(id).innerText
    let j=0
    window.launch=()=>{run('launch');run('speed');j=0}
    window.auto=n=>{
      for(let i=0;i<n;i++){
        tick()
        if(!document.querySelector('#veil').hidden){
          if(document.querySelector('#dialog.incident')) {
            if(document.querySelector('[data-action=incident-2]'))run('incident-2')
            else run(document.querySelector('#dialog').innerText.includes('系统更新')?'incident-0':'incident-1')
          }else if(document.querySelector('.choices')) {
            const choices=Array.from(document.querySelectorAll('.choices button'))
            const b=choices.find(b=>/物理超频|机械键盘|双屏/.test(b.innerText))||choices[0]
            b.click()
          }else return data('dialog')
        }
        if(i%3!==0)continue
        const ram=parseInt(data('num-ram'))
        if(j<12&&ram>=prices[ids[j]]){
          document.querySelector('[data-tool="'+ids[j]+'"]').click()
          tap(...spots[j++])
        }else if(j>=12&&j<36&&ram>=200){
          tap(...spots[Math.floor((j-12)/2)])
          if(!document.querySelector('#context').hidden){run('upgrade');j++}
        }
      }
      return ''
    }
  })()`)
  await sleep(80)
  if(mutant){
    await snap('mutantHome')
    await evalJS("run('trials')")
    await snap('mutantTrials')
    await evalJS("run('mutants')")
    await snap('mutantMap')
    await evalJS("run('stage-5')")
    assert.ok(await evalJS("document.querySelector('[data-action=launch]').disabled"))
    await evalJS("run('inspect-heavy_wiper')")
    await snap('mutantDossier')
    await evalJS("run('route-5');run('stage-0');run('plugin-0')")
  }else await evalJS("run('campaign')")
  for(let i=0;i<(mutant?6:7);i++){
    await evalJS("launch()")
    let result=''
    for(let j=0;j<60&&!result;j++){
      result=await evalJS('auto(22)')
      if(i===0&&j===8)await snap(mutant?'mutantFight':'cw')
      if(i===6&&j===3)await snap('cboss')
      if(j===59&&!result)await snap('stalled')
    }
    console.log(i+1,result.replaceAll('\n',' '))
    assert.ok(result.includes('通关'))
    if(i===0)await snap(mutant?'mutantWin':'cwin')
    if(mutant){
      assert.ok(result.includes('首通奖励'))
      if(i<5)await evalJS("run('next')")
      else {
        await evalJS("run('retry');tick();run('pause')")
        assert.match(await evalJS("document.querySelector('#dialog').innerText"),/崩溃边界/)
      }
      continue
    }
    if(i<5)await evalJS("run('next')")
    else if(i===5){
      await evalJS("run('campaign');run('codex');run('entry-cipher')")
      await snap('full')
      assert.equal(await evalJS("document.querySelectorAll('.species .found').length"),24)
      await evalJS("run('campaign');run('stage-6')")
      await snap('unlocked')
    }
  }
  await rpc('Page.reload')
  await sleep(500)
  if(mutant){
    await evalJS("document.querySelector('#welcome [data-action=mutants]').click()")
    assert.ok(await evalJS("document.querySelector('#dialog').innerText.includes('已通关 6/6')"))
    assert.deepEqual(await evalJS("JSON.parse(localStorage.getItem('defend-v2-campaign')).stars"),Array(7).fill(0))
    await resize(320,568);await snap('mutantTiny')
    await evalJS("document.querySelector('[data-action=inspect-swift_archive]').click()")
    await snap('mutantSmallBook')
    return
  }
  assert.equal(await evalJS("document.querySelector('#collected').innerText"),'24/67')
  await evalJS("document.querySelector('#welcome [data-action=campaign]').click()")
  assert.ok(await evalJS("document.querySelector('#dialog').innerText.includes('已通关 6/6')"))
}
