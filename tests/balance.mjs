import {Game} from '../src/state.js'
import {STAGES,CATALOG,MUTANT_STAGES} from '../src/config.js'
import {cellAt,distance} from '../src/entities.js'
let seed=315
Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const slots=[[125,399],[325,399],[225,299],[225,499],[125,299],[325,499],[125,499],[325,299],[175,299],[275,499],[175,499],[275,299]]
for(const mutant of [false,true])for(let level=0;level<(mutant?MUTANT_STAGES.length:STAGES.length+1);level++){
  const stats=[]
  for(let i=0;i<20;i++){
    seed=315+level*1000+i
    const g=new Game()
    if(level)(mutant?g.progress.mutantStars:g.progress.stars)[level-1]=1
    if(!STAGES[level])for(const k of CATALOG)g.progress.kills[k]=1
    g.start(level,i%3,'',mutant)
    for(let frame=0;frame<26000;frame++) {
      if(g.mode==='EVENT')g.resolveEvent(g.event==='advert'?2:1)
      if(g.mode==='LEVEL_UP')g.choose(0)
      if(g.mode!=='PLAYING')break
      if(frame%50===0){
        const j=g.towers.length
        if(j<slots.length)g.place(({4:'ball',5:'undo',6:'bin',9:'ball'})[j]||'shield',cellAt(...slots[j]))
        else {
          const t=g.towers.find(t=>t.level===2)||g.towers.find(t=>t.level===1)
          if(t)g.upgrade(t)
        }
        if(g.boss)g.terminate(g.boss)
      }
      g.step(1/60)
    }
    stats.push({win:Number(g.mode==='WIN'),clean:Number(g.mode==='WIN'&&g.undamaged),hp:g.hp,time:g.time,kills:g.kills,lvl:g.level,stars:g.stars,reserve:g.ram})
  }
  const avg=k=>Math.round(stats.reduce((a,b)=>a+b[k],0)/stats.length)
  console.log(mutant?'变异'+(level+1):level+1,stats.filter(s=>s.win).length+'/20','clean='+stats.filter(s=>s.clean).length,...['hp','time','kills','lvl','stars','reserve'].map(k=>k+'='+avg(k)))
}

// Use the same seeds for each layout. Neither layout uses active skills or hardware.
for(const count of [6,10]){
  const stats=[]
  for(let i=0;i<40;i++){
    seed=14000+i
    const g=new Game()
    g.start()
    let breaches=0,casts=0,lateDamage=0
    const near=new Set()
    const skill=g.bossSkill.bind(g),hit=g.hit.bind(g)
    g.bossSkill=e=>{if(e.type==='boss')casts++;skill(e)}
    g.hit=e=>{const hp=g.hp;hit(e);if(g.time>=25)lateDamage+=hp-g.hp}
    for(let frame=0;frame<7400;frame++){
      if(g.mode==='EVENT')g.resolveEvent(g.event==='advert'?2:1)
      if(g.mode==='LEVEL_UP')g.choose(0)
      if(g.mode!=='PLAYING')break
      if(frame%90===0){
        const j=g.towers.length
        if(j<count)g.place(({4:'ball',5:'undo',6:'bin',9:'ball'})[j]||'shield',cellAt(...slots[j]))
        else {
          const t=g.towers.find(t=>t.level===1)||g.towers.find(t=>t.level===2)
          if(t&&frame%270===0)g.upgrade(t)
        }
      }
      g.step(1/60)
      if(g.time>=25)for(const e of g.enemies){
        if(!e.big&&e.hp>0&&!near.has(e)&&distance(e,g.target(e))<80){near.add(e);breaches++}
      }
    }
    stats.push({win:g.mode==='WIN',clean:g.undamaged,breaches,lateDamage,casts,seconds:Math.max(0,g.time-100)})
  }
  const avg=k=>(stats.reduce((a,b)=>a+b[k],0)/stats.length).toFixed(2)
  console.log('classic',count+' towers',stats.filter(s=>s.win).length+'/40','clean='+stats.filter(s=>s.clean).length,
    ...['breaches','lateDamage','casts','seconds'].map(k=>k+'='+avg(k)))
}
