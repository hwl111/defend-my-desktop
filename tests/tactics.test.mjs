import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/state.js'
import {TACTICS,VIRUSES,ALL_ENTRIES} from '../src/config.js'
import {cellAt} from '../src/entities.js'
import {isCovered} from '../src/tactics.js'

const start=()=>{
  const g=new Game()
  g.start();g.ram=1200;g.nextSpawn=500
  return g
}
const tick=(g,e,n)=>{for(let i=0;i<n;i++)e.act(g,1/60)}
const spawn=(g,k,x=70,y=399)=>g.spawn(k,{x,y})
const deploy=(g,k='shield')=>{assert.ok(g.place(k,cellAt(125,399)));return g.towers[0]}

test('18 tactics have distinct names, all 36 variants inherit their own base action',()=>{
  assert.equal(new Set(Object.values(TACTICS).map(s=>s.name)).size,18)
  for(const id of ALL_ENTRIES){
    const g=start(),v=VIRUSES[id]
    if(v.boss){assert.ok(v.skill);continue}
    deploy(g)
    const e=spawn(g,id,v.replica?18:54)
    if(e.kind==='macro')e.hp-=40
    for(let i=0;i<175&&!e.cast;i++)e.act(g,1/60)
    assert.equal(e.cast?.spec,TACTICS[v.base||id],id)
    assert.ok(e.cast?.left>0,id)
  }
})
test('mail locks its aim, can be tapped, blocked by Ctrl+Z, rebooted or dodged by moving',()=>{
  for(const mode of ['tap','move','sweep','power']){
    const g=start(),e=spawn(g,'spam')
    tick(g,e,72)
    assert.equal(g.incoming.length,3)
    if(mode==='tap')assert.ok(g.intercept(g.incoming[0]))
    if(mode==='move')assert.ok(g.moveDoc(g.docs[0],cellAt(325,449)))
    if(mode==='sweep')deploy(g,'undo').act(g,.1)
    if(mode==='power'){g.restartPower();for(let i=0;i<24;i++)g.step(1/60);assert.equal(g.incoming.length,0)}
    for(const s of g.incoming)s.act(g,2)
    assert.equal(g.hp,mode==='tap'?98:100,mode)
  }
})
test('wave and victory wait for the last hostile mail even after its sender dies',()=>{
  const g=start();g.start(0)
  g.wave=g.waves.length-1;g.spawnIndex=g.waveData.queue.length
  const e=spawn(g,'spam')
  tick(g,e,70);g.discard(e);g.step(1/60)
  assert.equal(g.mode,'PLAYING')
  for(let i=0;i<100;i++)g.step(1/60)
  assert.equal(g.mode,'WIN');assert.equal(g.hp,97)
})
test('a popup stops its tower only while attached, closing it restores fire immediately',()=>{
  const g=start(),tower=deploy(g),ad=spawn(g,'ad')
  tick(g,ad,50);assert.ok(isCovered(tower))
  tower.act(g,.1);assert.equal(g.shots.length,0)
  g.closeAd(ad);assert.ok(!isCovered(tower))
  spawn(g,'tank');tower.act(g,.1);assert.equal(g.shots.length,1)
})
test('ransom lock has a warning and can be interrupted by folders, removal and knockback',()=>{
  for(const mode of ['lock','folder','kill','knock']){
    const g=start(),tower=deploy(g,mode==='knock'?'undo':'shield'),lock=spawn(g,'ransom')
    tick(g,lock,12)
    assert.equal(lock.cast.tower,tower);assert.equal(tower.disabled,0)
    if(mode==='folder')assert.ok(g.enhance(tower,'folder'))
    if(mode==='kill')g.discard(lock)
    if(mode==='knock')tower.act(g,.01)
    tick(g,lock,85);assert.equal(tower.disabled,mode==='lock'?2.4:0,mode)
  }
})
test('marked erase targets the original area and only damages the intended paper',()=>{
  for(const move of [false,true]){
    const g=start();g.start(-1,0,'twin')
    const e=spawn(g,'wiper',125,499)
    tick(g,e,20)
    if(move)assert.ok(g.moveDoc(g.docs[1],cellAt(325,549)))
    tick(g,e,95)
    assert.equal(e.hp,0);assert.equal(g.hp,100);assert.equal(g.secondHP,move?100:72)
  }
})
test('sprinting and teleporting enemies react differently to a moving target',()=>{
  const g=start(),e=spawn(g,'update',95)
  tick(g,e,40);assert.equal(e.x,95);assert.ok(e.cast)
  assert.ok(g.moveDoc(g.docs[0],cellAt(325,499)))
  tick(g,e,48);assert.equal(e.y,399);assert.ok(e.x>190);assert.equal(g.hp,100)
  const h=start(),b=spawn(h,'hijack')
  tick(h,b,1);const aim=b.cast.points[0]
  tick(h,b,44);assert.equal(b.y,aim.y);assert.notEqual(b.y,399)
})
test('support pulses shield, conceal, repair and accelerate nearby allies only',()=>{
  for(const k of ['tank','spy','macro','bot']){
    const g=start(),e=spawn(g,k,36),ally=spawn(g,'update',95),far=spawn(g,'update',420)
    e.cloak=0;ally.hp=far.hp=9
    tick(g,e,95)
    if(k==='tank')assert.ok(ally.armor>0&&!far.armor)
    if(k==='spy')assert.ok(ally.cloak>0&&!far.cloak)
    if(k==='macro')assert.ok(ally.hp>9&&far.hp===9)
    if(k==='bot')assert.ok(ally.haste>0&&!far.haste)
  }
})
test('decoy taunts only while shielded, root field halves fire rate unless folder-protected',()=>{
  const g=start(),tower=deploy(g),decoy=spawn(g,'rogue',45),other=spawn(g,'update',180)
  tick(g,decoy,45);tower.act(g,.1)
  assert.equal(g.shots[0].target,decoy)
  g.hurt(decoy,45,'shield');tower.act(g,1)
  assert.equal(g.shots[1].target,other)
  const root=spawn(g,'rootkit',60)
  tick(g,root,63);tower.cool=1;tower.act(g,.5)
  assert.equal(tower.cool,.75)
  g.enhance(tower,'folder');tower.act(g,.5)
  assert.equal(tower.cool,.25)
})
test('phishing loot is recoverable, miner stops to increase its drain',()=>{
  const g=start(),hook=spawn(g,'phish')
  tick(g,hook,74);assert.equal(g.ram,1164)
  g.discard(hook);assert.equal(g.ram,1200+VIRUSES.phish.ram)
  const m=spawn(g,'miner')
  tick(g,m,65);assert.equal(g.income,-4)
  const x=m.x,ram=g.ram
  tick(g,m,60);assert.equal(m.x,x);assert.ok(Math.abs(g.ram-ram+12)<1e-6)
})
test('flank and drop actions release one group only, copies do not replicate recursively',()=>{
  for(const k of ['bundle','trojan','archive','worm']){
    const g=start(),e=spawn(g,k,29)
    tick(g,e,185)
    if(k==='trojan')assert.notEqual(e.y,399)
    const n=k==='worm'?1:k==='archive'?3:2
    const group=g.enemies.slice(1)
    assert.equal(group.length,n,k)
    assert.ok(group.every(c=>!c.replica))
    g.hurt(e,999,'shield');assert.equal(g.enemies.length,n+1)
  }
})
test('cipher shield resists permanent pushback but can be broken',()=>{
  const g=start(),tower=deploy(g,'undo'),boss=spawn(g,'cipher',60)
  g.bossSkill(boss);tower.act(g,.1);assert.equal(boss.x,60)
  g.hurt(boss,boss.armor,'shield');tower.act(g,3);assert.ok(boss.x<60)
})

test('swift variants cast faster and breaking heavy armor interrupts the cast',()=>{
  const g=start()
  const regular=spawn(g,'spam'),fast=spawn(g,'swift_spam'),heavy=spawn(g,'heavy_spam')
  for(const e of [regular,fast,heavy])tick(g,e,1)
  assert.ok(fast.cast.left<regular.cast.left)
  g.hurt(heavy,heavy.armor,'shield')
  assert.equal(heavy.cast,null);assert.ok(heavy.hp>0)
  tick(g,heavy,75);assert.equal(g.incoming.length,0)
})
