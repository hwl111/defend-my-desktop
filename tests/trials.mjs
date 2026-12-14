import {Game} from '../src/state.js'
import {cellAt,distance} from '../src/entities.js'
import {TRIALS,PARTS} from '../src/config.js'
import assert from 'node:assert/strict'

let seed=254
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const spots=[[125,399],[325,399],[225,299],[225,499],[125,299],[325,499],[125,499],[325,299],[175,299],[275,499],[175,499],[275,299],[75,399],[375,399]]
const multi=[[125,299],[325,499],[325,299],[125,499],[225,399],[225,199],[225,599],[125,399],[325,399],[175,199],[275,599],[125,199],[325,599]]
function simulate(key,gear) {
  const g=new Game()
  for(const [id] of PARTS)g.progress.parts[id]=gear
  g.start(-1,0,key)
  const slots=key==='twin'?multi:spots
  for(let frame=0;frame<20000;frame++){
    if(g.mode==='LEVEL_UP'){
      g.choose(Math.max(0,g.choices.findIndex(u=>['heat','screen','keyboard'].includes(u.id))))
    }
    if(g.mode==='EVENT')g.resolveEvent(g.event==='advert'?2:g.event==='heat'||g.event==='zip'||g.event==='falseAlarm'?1:0)
    if(g.mode!=='PLAYING')break
    if(frame%25===0){
      const j=g.towers.length
      if(key==='hands'){
        const first=g.enemies.find(e=>!e.big)
        if(first)g.discard(first)
      }else if(j<slots.length){
        const type=g.allowed.includes('shield')?'shield':j%3===0?'ball':j%3===1?'undo':'bin'
        if(j===1)g.paste(g.towers[0],cellAt(...slots[j]))
        else g.place(type,cellAt(...slots[j]))
      }else{
        const tower=g.towers.find(t=>t.level<3)
        if(tower)g.upgrade(tower)
        else {
          const t=g.towers.find(t=>!t.path)
          if(t)g.enhance(t,({shield:'fire',ball:'frost',bin:'vortex',undo:'echo'})[t.type])
        }
      }
      const threat=g.enemies.find(e=>distance(e,g.target(e))<68)
      if(g.boss)g.terminate(g.boss)
      else if(threat&&!g.terminate(threat))g.discard(threat)
    }
    g.step(1/60)
  }
  return g
}
for(const [id,[name]] of Object.entries(TRIALS)){
  const runs=Array.from({length:8},(_,n)=>simulate(id,n>=5?3:0))
  console.log(name,runs.map(g=>g.mode==='WIN'?'✓ '+Math.round(g.time)+'s':'× '+g.cause).join('  '))
  assert.ok(runs.every(g=>['WIN','LOSE'].includes(g.mode)))
  assert.ok(runs.some(g=>g.mode==='WIN'),name)
}
