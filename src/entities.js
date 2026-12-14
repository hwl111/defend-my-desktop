import {RULES,TOWERS,VIRUSES,AD_TITLES,CAMPAIGN,DESKTOP,TACTICS} from './config.js'
import {tacticStep,interruptAttack,isCovered,drainRate} from './tactics.js'

export const pick=arr=>arr[Math.floor(Math.random()*arr.length)]
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
export const core={x:RULES.centerX,y:RULES.centerY}
export function cellAt(x,y) {
  const col=Math.floor(x/RULES.cell),row=Math.floor((y-RULES.fieldTop)/RULES.cell)
  if(col<0||col>=RULES.cols||row<0||row>=RULES.rows)return null
  return {col,row,x:(col+.5)*RULES.cell,y:RULES.fieldTop+(row+.5)*RULES.cell}
}

export class Tower {
  constructor(type,cell) {
    Object.assign(this,cell,{type,level:1,cost:TOWERS[type].price,cool:0,disabled:0,pulse:0,path:'',folder:false})
  }
  stats(mod) {
    const t=TOWERS[this.type], scale=RULES.upgradeRate**(this.level-1)
    return {
      range:t.range*mod.range*RULES.rangePerLevel**(this.level-1)*(this.path==='vortex'?1.55:1),
      damage:t.damage*scale*mod.damage*(this.type==='bin'?mod.bin:1)*(this.folder?DESKTOP.folderDamage:1)*
        (this.type==='shield'?1:mod.area)*(this.path==='fusion'?1.65:1),
      period:t.period/mod.speed/mod.boost*(this.type==='undo'?mod.combo:1)*(['rapid','echo'].includes(this.path)?.5:1)
    }
  }
  get upgradeCost(){return Math.round(TOWERS[this.type].price*RULES.upgradeRate**(this.level-1))}
  get refund(){return Math.floor(this.cost*RULES.refund+1e-6)}
  act(game,dt) {
    this.disabled=this.disabled<=dt+1e-8?0:this.disabled-dt
    const rooted=!this.folder&&game.enemies.some(e=>e.kind==='rootkit'&&e.hp>0&&e.active>0&&e.stun<=0&&distance(this,e)<=TACTICS.rootkit.radius)
    const elapsed=rooted?dt*TACTICS.rootkit.rate:dt
    this.cool=this.cool<=elapsed+1e-8?0:this.cool-elapsed
    this.pulse=Math.max(0,this.pulse-dt)
    if(this.disabled||isCovered(this))return
    if(this.path==='memory')game.ram+=DESKTOP.bonus*dt
    if(this.cool)return
    const {range,damage,period}=this.stats(game.mod)
    const targets=game.enemies.filter(e=>e.hp>0&&!(e.cloak>0&&this.type==='shield')&&distance(this,e)<=range)
    const letters=this.type==='undo'?game.incoming.filter(s=>!s.dead&&distance(s,this)<=range):[]
    if(!targets.length&&!letters.length)return
    const lure=this.type==='shield'&&targets.find(e=>e.kind==='rogue'&&e.active>0&&e.armor>0&&e.stun<=0)
    const first=lure||letters[0]||targets.reduce((a,b)=>distance(a,game.target(a))<distance(b,game.target(b))?a:b)
    this.cool=period;this.pulse=.16
    const spec=TOWERS[this.type]
    let theta=0
    if(this.type==='shield') {
      if(this.path==='fusion'){
        game.effect(this,'ball',range)
        for(const e of targets){
          if(!VIRUSES[e.type].resist)e.slow=2
          game.hurt(e,damage*.34*game.mod.area,'ball')
        }
      }
      game.shots.push(new Projectile(this,first,damage))
      return
    }
    if(this.type==='undo')theta=Math.atan2(first.y-this.y,first.x-this.x)
    game.effect(this,this.type,range,theta)
    for(const s of letters)if(Math.cos(Math.atan2(s.y-this.y,s.x-this.x)-theta)>=Math.cos(spec.arc/2)){
      s.dead=true;game.effect(s,'support',16)
    }
    for(const e of targets) {
      const angle=Math.atan2(e.y-this.y,e.x-this.x)
      if(this.type==='undo') {
        if(Math.cos(angle-theta)<Math.cos(spec.arc/2))continue
        // A regenerating shield and repeated knockback can otherwise stall a wave forever.
        if(!VIRUSES[e.type].immune&&!(e.kind==='cipher'&&e.armor>0)) {
          interruptAttack(e,game)
          const target=game.target(e)
          const d=Math.atan2(e.y-target.y,e.x-target.x)
          const push=spec.push*game.mod.push*(e.big?.5:1)*(this.path==='echo'?1.35:1)
          if(this.path==='rewind'&&!e.big){e.x=e.origin.x;e.y=e.origin.y}
          else {e.x+=Math.cos(d)*push;e.y+=Math.sin(d)*push}
          e.constrain()
        }
      }
      if(this.type==='ball'&&!VIRUSES[e.type].resist){
        e.slow=spec.duration
        if(this.path==='frost'&&e.freezeCd<=0){
          e.stun=Math.max(e.stun,DESKTOP.frost*(e.big?.5:1));e.freezeCd=1.5
        }
      }
      if(this.type==='bin'&&!e.big&&!VIRUSES[e.type].immune) {
        const pull=Math.min(spec.pull*(this.path==='vortex'?3:1),distance(this,e))
        e.x-=Math.cos(angle)*pull;e.y-=Math.sin(angle)*pull
      }
      if(this.path==='erase'&&!e.big&&e.hp/e.max<=DESKTOP.erase)e.armor=0
      game.hurt(e,this.path==='erase'&&!e.big&&e.hp/e.max<=DESKTOP.erase?e.hp:damage,this.type)
    }
  }
}

export class Enemy {
  constructor(type,x,y,game) {
    const cfg=VIRUSES[type], extra=game.overtime
    this.type=type;this.x=x;this.y=y
    this.big=!!cfg.boss
    this.origin={x,y};this.burn=0;this.freezeCd=0
    this.max=this.hp=Math.round(cfg.hp*(1+extra*RULES.endless.hpGrowth)*game.healthScale(type))
    this.armor=cfg.armor||0;this.cloak=cfg.cloak||0
    this.kind=cfg.base||type
    this.replica=cfg.replica||0;this.cast=null;this.attempted=false;this.charge=null
    this.active=0;this.haste=0;this.stolen=0;this.released=false
    this.speed=cfg.speed*Math.min(RULES.endless.maxSpeed,game.speedScale(type)*(1+extra*RULES.endless.speedGrowth))
    this.slow=this.stun=this.flash=this.bite=0
    this.error=this.big&&game.stage?CAMPAIGN.firstCast:cfg.firstCast??cfg.interval
    this.title=this.kind==='ad'?pick(AD_TITLES):cfg.name
    this.phase=game.trial==='daily'?(x+y)%6:Math.random()*6
  }
  get adWidth(){return Math.max(54,this.title.length*10+7)}
  get closePoint(){return {x:this.x+this.adWidth/2-7,y:this.y-10}}
  constrain() {
    const pad=this.big?43:12
    this.x=clamp(this.x,pad,RULES.width-pad)
    this.y=clamp(this.y,RULES.fieldTop+pad,RULES.fieldTop+RULES.cell*RULES.rows-pad)
  }
  dash(amount,target=core) {
    const d=distance(this,target)
    const ratio=Math.max(0,Math.min(amount,d-RULES.hitRadius-(this.big?20:0)))/Math.max(1,d)
    this.x+=(target.x-this.x)*ratio;this.y+=(target.y-this.y)*ratio
  }
  act(game,dt) {
    if(this.hp<=0)return
    this.flash=Math.max(0,this.flash-dt)
    this.haste=Math.max(0,this.haste-dt)
    this.freezeCd=Math.max(0,this.freezeCd-dt)
    if(this.burn>0){this.burn-=dt;game.hurt(this,dt*DESKTOP.burn*game.mod.area,'fire')}
    if(this.slow>0) {
      this.slow=Math.max(0,this.slow-dt)
      if(game.mod.dot)game.hurt(this,dt*game.mod.dot,'ball')
    }
    if(this.hp<=0)return
    if(this.stun>0){this.stun-=dt;return}
    const boss=this.big,cfg=VIRUSES[this.type]
    this.cloak=Math.max(0,this.cloak-dt)
    if(boss) {
      this.error-=dt
      if(this.error<=1e-8){this.error=cfg.interval;game.bossSkill(this)}
      this.bite-=dt
    }
    if(cfg.heal)this.hp=Math.min(this.max,this.hp+cfg.heal*dt)
    if(cfg.drain)game.ram=Math.max(0,game.ram-drainRate(this)*dt)
    const target=game.target(this)
    const d=distance(this,target),min=RULES.hitRadius+(boss?20:0)
    if(d<=min+.001) {
      if(!boss||this.bite<=0) {
        game.hit(this)
        if(!boss)this.hp=0
        else this.bite=1
      }
      return
    }
    if(!boss&&tacticStep(this,game,target,dt,d))return
    const rush=cfg.rush&&this.hp<this.max/2?cfg.rush:this.haste>0?TACTICS.bot.rate:1
    const step=Math.min(d-min,this.speed*dt*rush*(this.slow>0?1-game.mod.slow:1))
    this.x+=(target.x-this.x)/d*step;this.y+=(target.y-this.y)/d*step
  }
}

export class Projectile {
  constructor(tower,target,damage){
    Object.assign(this,{x:tower.x,y:tower.y,target,damage,dead:false,fire:tower.path==='fire'})
  }
  act(game,dt) {
    if(this.target.hp<=0){this.dead=true;return}
    const t=this.target,d=distance(t,this),step=dt*RULES.projectileSpeed
    const tank=game.enemies.find(e=>(e.type==='tank'||VIRUSES[e.type].base==='tank')&&e.hp>0&&distance(this,e)<21)
    if(tank||d<step+8) {
      const e=tank||t
      if(this.fire){
        game.effect(e,'fire',DESKTOP.blast)
        for(const v of [...game.enemies])if(v.hp>0&&distance(v,e)<=DESKTOP.blast){
          v.burn=2
          if(v!==e)game.hurt(v,this.damage*.65*game.mod.area,'fire')
        }
      }
      game.hurt(e,this.damage*((VIRUSES[e.type].base||e.type)==='ad'?TOWERS.shield.adBoost:1),'shield')
      this.dead=true
    } else {
      this.x+=step*(t.x-this.x)/d; this.y+=step*(t.y-this.y)/d
    }
  }
}

export class Particle {
  constructor(pos,kind,radius=0,theta=0) {
    this.x=pos.x;this.y=pos.y;this.kind=kind;this.radius=radius;this.theta=theta
    this.max=this.life=kind==='task'?.46:.34
    this.vx=(Math.random()-.5)*165;this.vy=-Math.random()*128
  }
  act(dt) {
    this.life-=dt
    if(this.kind==='chip'){this.x+=this.vx*dt;this.vy+=310*dt;this.y+=this.vy*dt}
  }
}

export class FloatingText extends Particle {
  constructor(pos,text,color) {
    super(pos,'label');this.text=text;this.color=color;this.max=this.life=.93
  }
  act(dt){this.life-=dt;this.y-=dt*43}
}
