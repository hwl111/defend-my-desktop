import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/state.js'
import {Progress} from '../src/progress.js'
import {cellAt,core,distance} from '../src/entities.js'
import {ALL_ENTRIES,AWARDS,BRANCHES,CATALOG,DESKTOP,INCIDENTS,MUTANTS,PARTS,TRIALS,VIRUSES} from '../src/config.js'

const fresh=(trial='')=>{
  const g=new Game()
  g.start(-1,0,trial)
  return g
}
function steps(g,frames){
  for(let i=0;i<frames;i++)g.step(1/60)
}
test('V2 saves keep stars, boss rush and collection while adding V3 persistent fields',()=>{
  let json=JSON.stringify({stars:[3,2,1,3,2,2,1],plugin:2,seen:Object.fromEntries(CATALOG.map(k=>[k,true])),kills:Object.fromEntries(CATALOG.map(k=>[k,4]))})
  const storage={getItem:()=>json,setItem:(key,value)=>{assert.equal(key,'defend-v2-campaign');json=value}}
  const p=new Progress(storage)
  assert.equal(p.coins,0);assert.equal(p.rig,0);assert.ok(p.unlocked(6));assert.equal(p.extraCount,0)
  p.award('move');p.award('move');assert.equal(p.coins,15)
  assert.equal(p.buy('ram'),false)
  p.coins+=30;assert.ok(p.buy('ram'));assert.equal(p.coins,0)
  const restored=new Progress(storage)
  assert.equal(restored.parts.ram,1);assert.equal(restored.plugin,2);assert.equal(restored.stars[6],1)
  assert.ok(restored.badges.has('move'));assert.equal(restored.count,24)
  const g=new Game(undefined,restored);g.start();assert.equal(g.ram,170)
})
test('permanent upgrades affect stats, cap at three, and are excluded from daily',()=>{
  const g=fresh(),p=g.progress
  p.coins=10000
  for(const [k] of PARTS){
    for(let i=0;i<3;i++)assert.ok(p.buy(k))
    assert.equal(p.buy(k),false)
  }
  g.start()
  assert.equal(g.maxHP,130);assert.equal(g.ram,210);assert.equal(g.mod.area,1.24)
  assert.equal(g.mod.task,15);assert.equal(g.mod.power,42)
  assert.ok(p.badges.has('build'));assert.equal(p.rig,18)
  g.start(-1,0,'daily')
  const other=fresh('daily')
  assert.deepEqual(g.allowed,other.allowed)
  assert.equal(g.maxHP,100);assert.equal(g.ram,150)
  for(let i=0;i<25;i++)assert.equal(g.random(),other.random())
})
test('moving a paper retargets viruses, protects its new square and consumes only successful moves',()=>{
  const g=fresh(),doc=g.docs[0],e=g.spawn('spam',{x:130,y:115})
  assert.ok(!g.moveDoc(doc,cellAt(25,399)))
  assert.ok(g.moveDoc(doc,cellAt(75,449)))
  const x=e.x;e.act(g,.1);assert.ok(e.x<x)
  assert.equal(g.free(cellAt(125,449)),false)
  assert.ok(g.free(cellAt(225,399)))
  assert.ok(g.moveDoc(doc,cellAt(225,399)));assert.ok(!g.moveDoc(doc,cellAt(175,399)))
  assert.equal(g.moves,0);assert.deepEqual(core,{x:225,y:399})
  for(let i=0;i<10;i++)g.tapDoc(doc)
  assert.ok(g.progress.badges.has('click'))
})
test('twin targets lose health independently, backup revives exactly once',()=>{
  const g=fresh('twin')
  const e=g.spawn('ad',g.docs[1])
  g.hit(e);assert.equal(g.hp,100);assert.equal(g.secondHP,92)
  g.interrupt('backup');g.resolveEvent(0)
  g.take(100,g.docs[1],'test');assert.equal(g.secondHP,35);assert.equal(g.mode,'PLAYING')
  g.take(50,g.docs[1],'test');assert.equal(g.mode,'LOSE')
})
test('drag recycling, ad bonus and box selection ignore bosses and respect limits',()=>{
  const g=fresh()
  const boss=g.spawn('boss')
  assert.equal(g.discard(boss),false)
  const ad=g.spawn('ad')
  g.closeAd(ad);assert.equal(g.ram,182)
  for(let i=0;i<5;i++)assert.ok(g.discard(g.spawn('bundle')))
  assert.ok(!g.discard(g.spawn('ad')))
  for(let i=0;i<7;i++)g.spawn('rogue')
  assert.ok(g.boxKill({x:450,y:800},{x:0,y:0}))
  assert.equal(g.kills,10);assert.equal(boss.hp,boss.max)
  assert.ok(!g.boxKill({x:450,y:800},{x:0,y:0}))
})
test('fusion consumes one adjacent tower, folder protects it and the free copy has no resale value',()=>{
  const g=fresh();g.ram=2000
  g.place('shield',cellAt(125,399));g.place('ball',cellAt(125,349))
  const [a,b]=g.towers
  assert.ok(g.enhance(a,'fusion',b));assert.equal(g.towers.length,1)
  assert.ok(g.enhance(a,'folder'));g.driverError();assert.equal(a.disabled,0)
  assert.ok(g.paste(a,cellAt(325,399)));assert.equal(g.towers[1].refund,0)
  assert.equal(g.towers[1].path,'fusion');assert.ok(!g.paste(a,cellAt(325,449)))
  const e=g.spawn('tank',{x:75,y:399});a.act(g,1/60)
  assert.ok(e.hp<e.max&&e.slow>0)
  assert.ok(g.shots.length===1)
})
test('all eight branches execute distinct effects in play',()=>{
  for(const [type,paths] of Object.entries(BRANCHES))for(const [id] of paths){
    const g=fresh();g.ram=2000;g.place(type,cellAt(125,399))
    const t=g.towers[0]
    assert.ok(!g.enhance(t,id));g.upgrade(t);g.upgrade(t)
    const before=t.stats(g.mod);assert.ok(g.enhance(t,id));assert.ok(!g.enhance(t,id))
    const e=g.spawn('archive',{x:42,y:399});e.x=94
    if(id==='erase')e.hp=50
    const ram=g.ram
    t.act(g,1/60)
    if(id==='rapid'||id==='echo')assert.equal(t.cool,before.period/2)
    if(id==='frost')assert.ok(e.stun>0)
    if(id==='memory')assert.ok(g.ram>ram)
    if(id==='rewind')assert.equal(e.x,42)
    if(id==='vortex'){assert.ok(t.stats(g.mod).range>before.range);assert.equal(e.x,124)}
    if(id==='erase')assert.ok(e.hp<=0)
    if(id==='fire'){
      const other=g.spawn('archive',{x:95,y:399})
      g.shots[0].act(g,.2)
      assert.ok(other.hp<other.max&&other.burn>0)
    }
  }
})
test('all events freeze time and resolve once, third refusal reveals hidden boss without ending the run',()=>{
  for(const id of Object.keys(INCIDENTS)){
    for(const choice of [0,1]){
      const g=fresh();g.interrupt(id);steps(g,90)
      assert.equal(g.mode,'EVENT');assert.equal(g.time,0)
      assert.ok(g.resolveEvent(choice));assert.ok(!g.resolveEvent(choice))
      steps(g,1);assert.ok(g.time>0);assert.equal(g.mode,'PLAYING')
    }
  }
  const g=fresh()
  for(let i=0;i<3;i++){g.interrupt('patch');g.resolveEvent(1)}
  assert.equal(g.boss.type,'adminBoss')
  assert.equal(g.progress.refused,0)
  g.hurt(g.boss,3000,'task')
  assert.ok(g.progress.badges.has('admin'));assert.equal(g.mode,'PLAYING')
  g.interrupt('advert');const before=g.ram;g.resolveEvent(2);assert.equal(g.ram,before+120)
})
test('all 67 entries have unique IDs and 36 mutations appear in hunt',()=>{
  assert.equal(ALL_ENTRIES.length,67)
  assert.equal(new Set(ALL_ENTRIES).size,67)
  const g=fresh('hunt')
  for(let i=0;i<36;i++){
    g.time=g.nextSpawn;g.trialSpawn()
    const e=g.enemies.at(-1)
    assert.equal(e.type,MUTANTS[i])
    g.discard(e)||g.hurt(e,1000,'power')
  }
  assert.equal(g.progress.extraCount,36);assert.ok(g.progress.badges.has('hunter'))
})
test('manual play offers only useful upgrades and can clear six threats at a time',()=>{
  const g=fresh('hands')
  assert.equal(g.stock,'手动回收不限次')
  assert.equal(g.copies,0)
  const upgrade=id=>{
    g.xp=g.need;g.levelCheck()
    assert.deepEqual(g.choices.map(u=>u.id).sort(),['box','freeze','save'])
    g.choose(g.choices.findIndex(u=>u.id===id))
  }
  upgrade('box')
  for(let n=0;n<7;n++)g.spawn('spam')
  assert.ok(g.boxKill({x:0,y:0},{x:450,y:800}))
  assert.equal(g.kills,6);assert.equal(g.taskCd,3)
  upgrade('freeze');assert.equal(g.taskCd,0);assert.equal(g.enemies.at(-1).stun,4)
  g.hp=40;upgrade('save');assert.equal(g.hp,65)
  const one=fresh('fragile')
  for(let i=0;i<12;i++){
    one.xp=one.need;one.levelCheck()
    assert.ok(!one.choices.some(u=>u.id==='save'));one.choose(0)
  }
})
test('campaign waits for event enemies, awards stars relative to hardware health',()=>{
  const g=new Game()
  g.progress.parts.psu=3;g.start(0)
  g.rest=4;g.interrupt('advert');g.resolveEvent(0)
  steps(g,30);assert.equal(g.rest,4)
  for(const e of g.enemies)g.discard(e)
  steps(g,30);assert.ok(g.rest<4)
  g.take(40,g.docs[0],'test')
  assert.equal(g.hp,90);g.finish(true);assert.equal(g.stars,1)
  g.start(0);g.take(39,g.docs[0],'test');g.finish(true);assert.equal(g.stars,2)
})
test('challenge restrictions and rewards are enforced by the simulation',()=>{
  assert.equal(Object.keys(TRIALS).length,9)
  const g=fresh('hands')
  assert.ok(!g.place('shield',cellAt(125,399)))
  for(let i=0;i<10;i++)assert.ok(g.discard(g.spawn('spam')))
  assert.equal(g.mod.task,3)
  g.finish(true);assert.ok(g.progress.badges.has('manual'))
  const coins=g.progress.coins;g.finish(true);assert.equal(g.progress.coins,coins)
  assert.equal(fresh('low').ram,60);assert.equal(fresh('fragile').hp,1)
  const flood=fresh('flood');flood.time=1;flood.spawnWave();assert.equal(flood.enemies.length%5,0)
  const draft=fresh('draft');assert.equal(draft.allowed.length,3)
  const defense=fresh('defense')
  for(let i=0;i<6;i++){
    defense.time=defense.nextLeader;defense.trialSpawn()
    assert.ok(defense.boss)
    defense.hurt(defense.boss,10000,'shield')
    assert.equal(defense.mode,i===5?'WIN':'PLAYING')
  }
  assert.equal(defense.duration,300)
})

