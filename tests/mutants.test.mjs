import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/state.js'
import {Progress} from '../src/progress.js'
import {cellAt} from '../src/entities.js'
import {ALL_ENTRIES,CATALOG,TRIALS,MUTANTS,MUTANT_STAGES,MUTANT_BOSSES,MUTANT_BONUS,VIRUSES,makeWaves} from '../src/config.js'
import {missionBody,journalBody,challengeBody} from '../src/panels.js'

function store(initial={}){
  let saved=JSON.stringify(initial)
  return {getItem:()=>saved,setItem:(key,v)=>{assert.equal(key,'defend-v2-campaign');saved=v}}
}

test('39 mutant waves cover the entire mutation roster and 6 exclusive bosses, preserving card IDs',()=>{
  assert.equal(MUTANT_STAGES.length,6)
  assert.equal(MUTANT_STAGES.flatMap(makeWaves).length,39)
  assert.deepEqual(ALL_ENTRIES.slice(0,61),[...CATALOG,...MUTANTS,'adminBoss'])
  assert.deepEqual(ALL_ENTRIES.slice(61),MUTANT_BOSSES)
  assert.equal(new Set(MUTANT_BOSSES.map(k=>VIRUSES[k].skill)).size,6)
  assert.deepEqual(new Set(MUTANT_STAGES.flatMap(s=>s.roster)),new Set(MUTANTS))
  for(const [i,s] of MUTANT_STAGES.entries()){
    const waves=makeWaves(s,i)
    assert.equal(waves.length,i+4)
    assert.deepEqual(waves.filter(w=>w.boss).map(w=>w.boss),[s.boss])
    assert.equal(waves.at(-1).boss,s.boss)
    assert.deepEqual(new Set(waves.slice(0,-1).flatMap(w=>w.queue)),new Set(s.roster))
    assert.ok(waves.flatMap(w=>w.queue).every(k=>s.roster.includes(k)))
  }
})
test('old saves and timed hunt remain independent of new locks, rewards and records',()=>{
  const disk=store({stars:[3,3,3,3,3,3,0],trials:['hunt'],coins:125,kills:{adminBoss:2,heavy_ad:5},parts:{ram:1}})
  const p=new Progress(disk),g=new Game(undefined,p)
  assert.equal(p.totalStars,18);assert.equal(p.mutantCleared,0)
  assert.ok(!g.start(1,0,'',true));assert.ok(!g.start(-1,0,'hunt',true));assert.ok(!g.start(6,0,'',true))
  assert.ok(g.start(0,0,'',true));assert.equal(g.ram,MUTANT_STAGES[0].ram+100)
  g.finish(false)
  assert.ok(!p.unlocked(1,true));assert.equal(g.firstBonus,0)
  g.start(0,1,'',true);g.finish(true)
  assert.equal(g.firstBonus,MUTANT_BONUS);assert.ok(p.unlocked(1,true))
  const before=p.coins
  g.start(0,0,'',true);g.take(49,g.docs[0],'test');g.finish(true)
  assert.equal(g.firstBonus,0);assert.equal(p.coins-before,50)
  const next=new Progress(disk)
  assert.equal(next.mutantStars[0],3);assert.equal(next.kills.heavy_ad,5)
  assert.equal(next.kills.adminBoss,2);assert.ok(next.unlocked(1,true));assert.equal(next.totalStars,18)
  assert.ok(!next.full);assert.ok(next.trials.has('hunt'))
  assert.equal(Object.keys(TRIALS).length,9)
  assert.ok(g.start(-1,0,'hunt'));assert.equal(g.duration,90);assert.ok(!g.stage)
})
test('defeating the final boss alone cannot skip the queued escort or trigger endless mode',()=>{
  const g=new Game();g.start(0,0,'',true)
  g.wave=g.waves.length-1;g.beginWave()
  assert.equal(g.boss.type,'apex_queen')
  g.hurt(g.boss,9000,'shield');g.xp=0;g.step(1/60)
  assert.equal(g.mode,'PLAYING')
  g.spawnIndex=g.waveData.queue.length;g.step(1/60)
  assert.equal(g.mode,'WIN');g.continueEndless();assert.equal(g.mode,'WIN')
  assert.equal(g.progress.mutantStars[0],3);assert.equal(g.progress.totalStars,0)
})
test('every apex skill has a distinct effect and uses its own collection record',()=>{
  for(const [i,k] of MUTANT_BOSSES.entries()){
    const g=new Game();if(i)g.progress.mutantStars[i-1]=1
    g.start(i,0,'',true)
    g.place('shield',cellAt(125,399));g.place('shield',cellAt(325,399))
    const e=g.spawn(k,{x:55,y:399}),ally=g.spawn('swift_ad',{x:100,y:425})
    e.hp-=100;const ram=g.ram
    g.bossSkill(e)
    if(i===0)assert.deepEqual(g.enemies.slice(2).map(v=>v.type),['swift_worm','heavy_worm'])
    if(i===1){assert.equal(e.x,105);assert.equal(g.enemies.at(-1).type,'swift_update')}
    if(i===2){assert.equal(e.cloak,2);assert.equal(g.enemies.at(-1).type,'heavy_spy')}
    if(i===3){assert.equal(g.ram,ram-60);assert.equal(e.hp,e.max-40);assert.equal(g.towers[0].disabled,2)}
    if(i===4){assert.ok(e.armor>0);assert.equal(ally.armor,60)}
    if(i===5){assert.equal(g.enemies.at(-1).type,'swift_wiper');assert.ok(g.towers.every(t=>t.disabled===3))}
    g.hurt(e,10000,'task');assert.equal(g.progress.kills[k],1);assert.equal(g.progress.count,0)
  }
})
test('challenge menu, map and journal point to each other, preserving pause and locked gates',()=>{
  const p=new Progress(store())
  assert.match(challengeBody(p,'hunt'),/data-action="mutants"/)
  assert.match(challengeBody(p,'hunt'),/data-action="trial-hunt"/)
  for(const [n,s] of MUTANT_STAGES.entries()){
    const markup=missionBody(p,n,0,true)
    assert.equal(markup.includes('data-action="launch" disabled'),n>0)
    assert.equal((markup.match(/data-action="inspect-/g)||[]).length,6)
    for(const id of [...s.roster,s.boss]){
      p.collect(id)
      const card=journalBody(p,id,'mutants')
      assert.ok(card.includes('data-action="route-'+n+'"'))
      assert.ok(!card.includes('undefined'));assert.ok(card.includes(VIRUSES[id].name))
      assert.ok(!journalBody(p,id,'pause-panel').includes('data-action="route-'))
    }
  }
})

// Run the actual menu controller and combat loop without any browser processes.
// The small element doubles deliberately don't simulate layout or CSS.
test('menu routing, complete six-stage playthrough, retry and saved stars',async t=>{
  const nodes=new Map()
  function node(id){
    if(!nodes.has(id))nodes.set(id,{id,hidden:false,style:{},dataset:{},innerHTML:'',
      classList:{toggle(){},remove(){}},focus(){},querySelector:()=>null,querySelectorAll:()=>[]})
    return nodes.get(id)
  }
  const canvas={fillRect(){},scale(){},drawImage(){},save(){},restore(){}}
  globalThis.window={}
  globalThis.document={getElementById:node,body:node('body'),querySelector:node,
    createElement:()=>({getContext:()=>canvas})}
  t.after(()=>{delete globalThis.window;delete globalThis.document})
  const {UI}=await import('../src/ui.js')
  const {sprite}=await import('../src/pixels.js')
  for(const id of MUTANT_BOSSES)assert.equal(sprite(id).width,32)
  const disk=store(),g=new Game(undefined,new Progress(disk))
  const ui=Object.assign(Object.create(UI.prototype),{
    g,mission:0,mutantMission:0,plugin:0,selectedTrial:'hunt',toolButtons:[],audio:{play(){}}
  })
  const panel=()=>node('dialog').innerHTML
  const click=action=>{
    assert.ok(panel().includes('data-action="'+action+'"'),action)
    ui.action(action)
  }
  ui.action('trials');click('mutants');click('stage-5');click('inspect-heavy_wiper')
  click('route-5');click('launch');assert.equal(g.mode,'MENU')
  click('stage-0');click('plugin-0')
  const slots=[[125,399],[325,399],[225,299],[225,499],[125,299],[325,499],[125,499],[325,299],[175,299],[275,499],[175,499],[275,299]]
  let seed=284
  t.mock.method(Math,'random',()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  for(const [i,s] of MUTANT_STAGES.entries()){
    click('launch');assert.equal(g.stage,s)
    ui.action('speed');assert.equal(g.speed,2)
    for(let frame=0;frame<20000;frame++){
      if(g.mode==='LEVEL_UP'){
        const best=g.choices.findIndex(u=>['heat','screen','keyboard'].includes(u.id))
        g.choose(Math.max(0,best))
      }
      if(g.mode!=='PLAYING')break
      if(frame%30===0){
        const j=g.towers.length
        if(j===1)g.paste(g.towers[0],cellAt(...slots[j]))
        else if(j<slots.length)g.place(({4:'ball',5:'undo',6:'bin',9:'ball'})[j]||'shield',cellAt(...slots[j]))
        else{
          const basic=g.towers.find(tower=>tower.level<3)
          if(basic)g.upgrade(basic)
          else {
            const tower=g.towers.find(v=>v.type==='shield'&&!v.path)
            if(tower)g.enhance(tower,'fire')
          }
        }
        if(g.boss)g.terminate(g.boss)
      }
      g.step(1/60)
    }
    assert.equal(g.mode,'WIN',s.name+' '+g.cause)
    ui.sync();assert.match(panel(),/首通奖励/)
    assert.equal(g.progress.kills[s.boss],1)
    assert.ok(s.roster.every(id=>g.progress.seen.has(id)))
    if(i<5)click('next')
  }
  assert.match(panel(),/变异克星/)
  assert.ok(!panel().includes('data-action="rush"'))
  click('retry');assert.equal(g.stage,MUTANT_STAGES.at(-1))
  ui.pause();click('codex');click('entry-apex_boss')
  assert.ok(!panel().includes('route-5'));click('pause-panel');click('resume')
  g.finish(false);ui.sync();click('mutants')
  assert.match(panel(),/已通关 6\/6/)
  const p=new Progress(disk)
  assert.equal(p.mutantCleared,6);assert.equal(p.totalStars,0)
  assert.equal(p.trials.size,0);assert.equal(p.unlocked(1),false)
  assert.ok(p.badges.has('outbreak'))
  ui.action('campaign');click('launch');assert.equal(g.stage.name,'收件箱危机')
})
