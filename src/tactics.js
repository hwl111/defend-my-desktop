import {TACTICS,VIRUSES,RULES,DESKTOP} from './config.js'

const distanceTo=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const point=p=>({x:p.x,y:p.y})
const bounded=(x,y)=>({x:Math.max(18,Math.min(432,x)),y:Math.max(93,Math.min(705,y))})

// All aim points are snapshots. A moved paper is safe from the old crosshair.
function prepare(e,g,doc,spec,d){
  const {kind}=e
  const wind=spec.wind*(VIRUSES[e.type].line==='swift'?DESKTOP.swiftWind:1)
  const cast={spec,wind,left:wind,points:[]}
  if(kind==='worm'){
    if(!e.replica||e.replica>wind)return
  }else if(spec.target==='tower'||spec.target==='field'){
    const t=g.towers.reduce((a,t)=>t.folder||t.disabled||isCovered(t)||
      (a&&distanceTo(e,a)<=distanceTo(e,t))?a:t,null)
    if(!t||distanceTo(t,e)>spec.range)return
    cast.tower=t
    if(spec.target==='tower')cast.points=[point(t)]
  }else if(d>spec.range)return
  if(kind==='rogue'&&!e.armor)return
  if(kind==='spy'&&e.cloak>0)return
  if(kind==='macro'&&e.hp===e.max&&!g.enemies.some(v=>v.hp>0&&!v.big&&v.hp<v.max&&distanceTo(e,v)<=spec.radius))return
  if(spec.target==='paper')cast.points=[point(doc)]
  if(spec.spread){
    const dx=(doc.x-e.x)/d,dy=(doc.y-e.y)/d
    const offset=(along,side)=>bounded(e.x+dx*along-dy*side,e.y+dy*along+dx*side)
    const side=Math.sin(e.phase)>0?1:-1
    const lateral=side*spec.spread
    if(kind==='worm')cast.points=[offset(0,lateral)]
    if(kind==='bundle')cast.points=[offset(18,-lateral),offset(18,lateral)]
    if(kind==='trojan'){cast.start=point(e);cast.points=[offset(42,lateral)]}
    if(kind==='hijack')cast.points=[offset(68,lateral)]
    if(kind==='archive')cast.points=[offset(53,-lateral),offset(83,0),offset(53,lateral)]
  }
  return cast
}

export function isCovered(t){
  return t.cover?.hp>0&&t.cover.active>0&&t.cover.stun<=0&&!t.folder
}
export function drainRate(e){
  const cfg=VIRUSES[e.type]
  return (cfg.drain||0)+(e.kind==='miner'&&e.active>0?TACTICS.miner.extraDrain:0)
}
export function interruptAttack(e,g){
  if(!e.cast&&!e.charge&&!e.active)return
  if(e.covered?.cover===e)e.covered.cover=null
  e.cast=e.charge=null;e.active=0
  g.label(e,'打断！','#acfffa')
}
function helpAllies(e,g,spec){
  const friends=g.enemies.filter(v=>v.hp>0&&!v.big&&distanceTo(e,v)<=spec.radius)
  for(const v of friends){
    if(e.kind==='tank')v.armor=Math.max(v.armor,spec.amount)
    if(e.kind==='spy')v.cloak=Math.max(v.cloak,spec.duration)
    if(e.kind==='bot')v.haste=spec.duration
    if(e.kind==='macro')v.hp=Math.min(v.max,v.hp+spec.amount)
  }
  g.effect(e,'support',spec.radius)
}

function execute(e,g){
  const {spec,tower,points}=e.cast
  const aim=points[0]
  e.cast=null
  if(tower&&(!g.towers.includes(tower)||tower.folder||isCovered(tower)))return
  if(spec.target==='allies'){helpAllies(e,g,spec);return}
  switch(e.kind){
    case 'ad':
      tower.cover=e;e.covered=tower;e.active=spec.duration
      e.x=tower.x;e.y=tower.y
      break
    case 'ransom':g.stopTower(tower,spec.duration);break
    case 'rootkit':case 'miner':case 'rogue':e.active=spec.duration;break
    case 'worm':case 'archive':case 'bundle':
      e.released=true
      for(const p of points){
        const child=g.spawn(e.kind==='bundle'?'ad':'worm',p)
        child.replica=0
      }
      g.effect(e,'bin',42)
      break
    case 'trojan':
      e.released=true;g.brood(e,'spam',2);break
    case 'hijack':
      g.effect(e,'bin',30);Object.assign(e,aim);g.effect(e,'bin',30);break
    case 'update':e.charge=aim;break
    case 'phish':
      if(g.docs.some(doc=>distanceTo(aim,doc)<RULES.hitRadius)){
        e.stolen=Math.min(spec.amount,Math.floor(g.ram))
        g.ram-=e.stolen
        g.label(aim,'−'+e.stolen+' MB','#ffd283')
      }else g.label(aim,'已躲避')
      break
    case 'spam':
      for(const side of [-1,0,1])g.incoming.push(new Letter(e,aim,side))
      break
    case 'wiper':{
      const doc=g.docs.find(p=>distanceTo(aim,p)<=spec.radius)
      g.effect(aim,'fire',spec.radius)
      if(doc){g.sound('hit');g.shake=.15;g.take(VIRUSES[e.type].hit,doc,VIRUSES[e.type].name)}
      else g.label(aim,'已躲避')
      e.hp=0
      break
    }
  }
}

// True while this action owns movement. Support units can cast on the march.
export function tacticStep(e,g,doc,dt,d){
  const spec=TACTICS[e.kind]
  if(!spec)return false
  if(e.replica>0)e.replica=Math.max(0,e.replica-dt)
  if(e.charge){
    const left=distanceTo(e,e.charge)
    const n=Math.min(left,spec.speed*dt*(e.slow>0?1-g.mod.slow:1))
    if(left>0){e.x+=(e.charge.x-e.x)*n/left;e.y+=(e.charge.y-e.y)*n/left}
    if(left<=n)e.charge=null
    return true
  }
  if(e.active>0){
    e.active=Math.max(0,e.active-dt)
    if(e.kind==='ad'){
      if(!g.towers.includes(e.covered)||e.covered.folder||!e.active){
        if(e.covered.cover===e)e.covered.cover=null
        e.active=0
      }
      return !!e.active
    }
    if(e.kind==='rootkit'||e.kind==='miner')return true
  }
  if(!e.attempted){
    e.cast=prepare(e,g,doc,spec,d)
    if(e.cast)e.attempted=true
  }
  if(!e.cast)return false
  const cast=e.cast
  cast.left-=dt
  if(spec.target==='flank'){
    const t=Math.min(1,1-cast.left/cast.wind),a=cast.start,b=cast.points[0]
    e.x=a.x+(b.x-a.x)*t;e.y=a.y+(b.y-a.y)*t
  }
  if(cast.left<=1e-8)execute(e,g)
  return ['paper','field','flank','blink'].includes(spec.target)||e.kind==='archive'||e.kind==='miner'||e.kind==='ad'&&e.active>0
}

// Enemy mail follows a visible fan of three arcs. It can be clicked or swept
// away by a Ctrl+Z tower even if the sender has already been cleared.
export class Letter {
  constructor(e,aim,side){
    const dx=aim.x-e.x,dy=aim.y-e.y,d=Math.max(1,Math.hypot(dx,dy))
    this.x=e.x;this.y=e.y;this.start=point(e);this.aim=aim
    this.curve={x:-dy/d*side*47,y:dx/d*side*47}
    this.time=0;this.duration=d/TACTICS.spam.speed+Math.abs(side)*.18
    this.dead=false;this.source=e.type
  }
  act(g,dt){
    if(this.dead)return
    this.time+=dt
    const t=Math.min(1,this.time/this.duration)
    for(const k of ['x','y'])this[k]=this.start[k]+(this.aim[k]-this.start[k])*t+this.curve[k]*4*t*(1-t)
    if(t<1)return
    this.dead=true
    const doc=g.docs.find(p=>distanceTo(p,this.aim)<RULES.hitRadius)
    if(doc)g.take(TACTICS.spam.damage,doc,VIRUSES[this.source].name)
    else g.effect(this,'bin',16)
  }
}
