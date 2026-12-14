import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/state.js'
import {cellAt} from '../src/entities.js'
import {Progress} from '../src/progress.js'
import {STAGES,CATALOG,BOSSES,VIRUSES,RUSH,makeWaves} from '../src/config.js'

function memory(){
  const store=new Map()
  return {getItem:key=>store.get(key),setItem:(k,v)=>store.set(k,v)}
}
function fresh(){
  const g=new Game(undefined,new Progress(memory()))
  assert.ok(g.start(0))
  return g
}

test('campaign guarantees all 24 entries across 45 waves, rush has six distinct bosses',()=>{
  const waves=STAGES.flatMap(makeWaves)
  assert.equal(waves.length,45)
  assert.equal(CATALOG.length,24)
  assert.deepEqual(new Set(waves.flatMap(w=>[...w.queue,...(w.boss?[w.boss]:[])])),new Set(CATALOG))
  assert.deepEqual(makeWaves(RUSH,6).map(w=>w.boss),BOSSES)
  assert.equal(BOSSES.length,6)
})
test('sighting, first kill, repeat kills and failed runs persist independently',()=>{
  const storage=memory(),g=new Game(undefined,new Progress(storage))
  g.start(0);g.spawn('spy')
  assert.equal(g.progress.count,0)
  assert.ok(g.progress.seen.has('spy'))
  g.hurt(g.spawn('worm'),500,'shield');g.hurt(g.spawn('worm'),500,'bin')
  g.finish(false)
  assert.deepEqual(g.newEntries,['worm'])
  const p=new Progress(storage)
  assert.ok(p.seen.has('spy'))
  assert.equal(p.kills.spy,0);assert.equal(p.kills.worm,2)
  assert.equal(p.count,1);assert.equal(p.unlocked(1),false)
})
test('locked missions stay locked, best stars survive replay, rush requires full collection',()=>{
  const g=fresh()
  assert.equal(g.start(1),false);assert.equal(g.start(6),false)
  g.finish(true)
  assert.equal(g.progress.stars[0],3)
  assert.ok(g.start(0));g.hit(g.spawn('ad'));g.hp=100;g.finish(true)
  assert.equal(g.stars,2);assert.equal(g.progress.stars[0],3)
  assert.ok(g.start(1));assert.equal(g.start(2),false)
  for(const key of CATALOG.slice(1))g.progress.collect(key)
  assert.equal(g.start(6),false)
  g.progress.collect(CATALOG[0])
  assert.ok(g.start(6,0));assert.equal(g.ram,580)
  assert.equal(g.boss.type,'queen')
  g.terminate(g.boss)
  assert.ok(g.boss.hp>0)
  g.hurt(g.boss,5000,'shield')
  g.xp=0;g.step(1/60)
  assert.ok(g.rest>0);assert.equal(g.mode,'PLAYING')
  for(let i=0;i<242;i++)g.step(1/60)
  assert.equal(g.boss.type,'knight')
})
test('campaign has no 120s cutoff, waits for stragglers and does not award a win on a summon',()=>{
  const g=fresh()
  g.time=121;g.step(1/60);assert.equal(g.mode,'PLAYING')
  g.wave=4;g.spawnIndex=g.waveData.queue.length
  const boss=g.spawn('queen');g.bossSkill(boss)
  const worms=g.enemies.filter(e=>e.type==='worm')
  assert.equal(worms.length,3);assert.ok(worms.every(e=>!e.replica))
  g.hurt(boss,boss.max,'task');g.xp=0;g.step(1/60)
  assert.equal(g.mode,'PLAYING')
  for(const e of g.enemies)g.hurt(e,500,'power')
  g.step(1/60)
  assert.equal(g.mode,'WIN')
})
test('boss skills, shield bypass, stun and passive protection work for all six types',()=>{
  for(const type of BOSSES){
    const g=fresh()
    g.place('shield',cellAt(125,399))
    const e=g.spawn(type,{x:55,y:399})
    const ram=g.ram
    g.bossSkill(e)
    if(type==='queen')assert.equal(g.enemies.length,4)
    if(type==='knight'){assert.equal(e.x,110);assert.equal(g.enemies.length,3)}
    if(type==='ghost')assert.equal(e.cloak,2)
    if(type==='furnace'){assert.equal(g.ram,ram-60);assert.equal(g.towers[0].disabled,3)}
    if(type==='boss')assert.equal(g.towers[0].disabled,3)
    if(type==='cipher'){assert.ok(e.armor>0);g.hurt(e,100,'shield');assert.equal(e.hp,e.max)}
    assert.ok(g.terminate(e));assert.equal(e.hp,e.max-e.max*.35)
    g.restartPower()
    for(let i=0;i<24;i++)g.step(1/60)
    assert.equal(e.stun,4)
    assert.equal(e.hp,e.max-e.max*.35)
    assert.equal(g.progress.kills[type],0)
    assert.ok(VIRUSES[type].skill)
  }
})
test('plug-ins give distinct benefits, normal campaign never auto-unlocks rush',()=>{
  const g=fresh();assert.equal(g.ram,230)
  g.start(0,1);assert.equal(g.mod.task,13)
  g.start(0,2);g.hp=80;g.spawnIndex=5;g.step(1/60)
  assert.equal(g.hp,86);assert.equal(g.ram>=178,true)
  for(let i=0;i<6;i++){assert.ok(g.start(i));g.finish(true)}
  assert.equal(g.progress.totalStars,18)
  assert.equal(g.progress.unlocked(6),false)
})
test('storage failures preserve session progress',()=>{
  const p=new Progress({getItem(){throw Error()},setItem(){throw Error()}})
  assert.ok(p.collect('ghost'));assert.ok(!p.collect('ghost'))
  p.complete(0,2);assert.equal(p.kills.ghost,2);assert.ok(p.unlocked(1))
})

test('first mission keeps its original curve, later waves gain health and speed, rush stays separate',()=>{
  const g=fresh()
  g.wave=4
  const intro=g.spawn('tank')
  assert.equal(intro.max,296);assert.equal(intro.speed,20)
  g.progress.stars[4]=1;g.start(5)
  const early=g.spawn('tank')
  assert.equal(early.max,384);assert.equal(early.speed,20)
  g.wave=9
  const late=g.spawn('tank')
  assert.equal(late.max,477);assert.ok(Math.abs(late.speed-20.36)<1e-8)
  assert.equal(g.spawn('boss').max,4080)
  for(const id of CATALOG)g.progress.collect(id)
  g.start(6);g.wave=5
  const escort=g.spawn('tank')
  assert.equal(escort.max,260);assert.equal(escort.speed,20)
})
