import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/state.js'
import {cellAt,core} from '../src/entities.js'
import {RULES,UPGRADES,VIRUSES,WAVES} from '../src/config.js'

function game(){
  const g=new Game()
  g.start()
  return g
}
function advance(g,seconds) {
  for(let i=0;i<Math.round(seconds*60);i++)g.step(1/60)
}
test('grid, costs, level cap and refund based on total spent',()=>{
  const g=game()
  assert.equal(g.place('shield',cellAt(core.x,core.y)),false)
  const cell=cellAt(125,399)
  assert.ok(g.place('shield',cell))
  assert.equal(g.place('shield',cell),false)
  const t=g.at(cell)
  assert.ok(g.upgrade(t))
  assert.equal(g.ram,30)
  assert.equal(g.upgrade(t),false)
  g.ram+=60
  assert.ok(g.upgrade(t))
  assert.equal(t.stats(g.mod).damage,33.75)
  assert.equal(g.upgrade(t),false)
  g.sell(t)
  assert.equal(g.ram,147)
  assert.equal(g.towers.length,0)
})
test('upgrade pauses the world and offers three different choices',()=>{
  const g=game();g.xp=g.need;g.step(1/60)
  assert.equal(g.mode,'LEVEL_UP')
  assert.equal(new Set(g.choices).size,3)
  const before=g.time
  advance(g,5);assert.equal(g.time,before)
  g.choose(0);assert.equal(g.mode,'PLAYING')
  assert.equal(g.need,70)
})
test('install all nine updates twice',()=>{
  const g=game()
  g.hp=34
  assert.ok(g.filename.endsWith('.tmp'))
  for(const upgrade of [...UPGRADES,...UPGRADES]){
    g.mode='LEVEL_UP';g.choices=[upgrade];g.choose(0)
  }
  assert.equal(g.mod.dot,20);assert.equal(g.hp,84)
  assert.equal(g.mod.extra,20);assert.equal(g.mod.task,8)
  assert.equal(g.ram,390);assert.equal(g.mod.damage,1.5625)
  assert.equal(g.filename,'毕业论文_最终版.docx')
})
test('split, final hit, memory bonus, cooldown, reboot, boss stun and error',()=>{
  const g=game()
  const bundle=g.spawn('bundle')
  assert.ok(g.terminate(bundle))
  assert.equal(g.enemies.filter(e=>e.type==='ad').length,2)
  assert.equal(g.terminate(g.enemies.at(-1)),false)
  g.hurt(g.enemies.at(-1),35,'bin')
  assert.equal(g.ram,150+25+12+5)
  g.spawn('bundle')
  const boss=g.spawn('boss')
  assert.ok(g.restartPower())
  advance(g,.45)
  assert.equal(g.enemies.length,1)
  assert.ok(boss.stun>3.9)
  assert.equal(g.restartPower(),false)
  assert.equal(g.mode,'LEVEL_UP')
  g.choose(0)
  g.ram=1000
  for(const x of [25,75,125])g.place('shield',cellAt(x,101))
  g.driverError()
  assert.equal(g.towers.filter(t=>t.disabled===3).length,2)
  g.taskCd=0;g.terminate(boss)
  assert.equal(boss.hp,VIRUSES.boss.hp*.65)
  g.hurt(boss,boss.hp,'shield')
  assert.equal(g.mode,'WIN')
  g.continueEndless()
  assert.equal(g.mode,'LEVEL_UP')
  g.choose(0)
  assert.equal(g.mode,'PLAYING')
  assert.ok(g.endless)
})
test('boss arrival, timed win, then increasingly strong enemies',()=>{
  const g=game()
  g.time=99.99;g.wave=3;g.nextSpawn=101
  g.step(1/60)
  assert.equal(g.boss.max,2040)
  assert.ok(g.boss.error<2)
  g.time=RULES.duration-.001;g.step(1/60)
  assert.equal(g.mode,'WIN')
  g.continueEndless();g.time+=10
  assert.ok(g.spawn('tank').max>260)
})
test('survival ramps up at wave boundaries without changing enemies already in play',()=>{
  const g=game()
  const first=g.spawn('tank')
  assert.deepEqual([first.max,first.speed],[260,20])
  for(const [wave,hp,speed] of [[1,268,20.2],[2,276,20.4],[3,281,20.6],[4,281,20.6]]){
    g.time=WAVES[wave].at;g.spawnWave()
    const e=g.spawn('tank')
    assert.equal(e.max,hp);assert.ok(Math.abs(e.speed-speed)<1e-8)
  }
  assert.deepEqual([first.max,first.speed],[260,20])
  assert.ok(WAVES[2].groups.flat().includes('hijack'))
  assert.ok(WAVES[3].groups.flat().includes('ransom'))
  assert.equal(g.boss.speed,VIRUSES.boss.speed)
  const boss=g.boss
  let casts=0
  g.bossSkill=()=>casts++
  for(let i=0;i<119;i++)boss.act(g,1/60)
  assert.equal(casts,0)
  boss.act(g,1/60);assert.equal(casts,1)
  for(let i=0;i<480;i++)boss.act(g,1/60)
  assert.equal(casts,2)
})
test('undefended document loses and freezes on final hit',()=>{
  const g=game()
  for(let frame=0;frame<7200&&g.mode!=='LOSE';frame++){
    if(g.mode==='EVENT')g.resolveEvent(g.event==='advert'?2:1)
    g.step(1/60)
  }
  assert.equal(g.mode,'LOSE')
  assert.equal(g.hp,0)
  assert.ok(g.cause)
  const time=g.time
  advance(g,1);assert.equal(g.time,time)
})
test('ordinary towers and upgrades can clear a full round',()=>{
  const original=Math.random
  let seed=123
  try {
    Math.random=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
    const g=game()
    const slots=[[125,399],[325,399],[225,299],[225,499],[125,299],[325,299],[125,499],[325,499]]
    for(let frame=0;frame<7300;frame++) {
      if(g.mode==='EVENT')g.resolveEvent(g.event==='advert'?2:1)
      if(g.mode==='LEVEL_UP')g.choose(0)
      if(g.mode!=='PLAYING')break
      if(g.towers.length<slots.length)g.place('shield',cellAt(...slots[g.towers.length]))
      else if(g.ram>=90) {
        const t=g.towers.find(t=>t.level<3)
        if(t)g.upgrade(t)
      }
      g.step(1/60)
    }
    assert.equal(g.mode,'WIN')
    assert.ok(g.time>=100&&g.time<=120)
    assert.ok(g.level>=5)
  } finally {Math.random=original}
})
