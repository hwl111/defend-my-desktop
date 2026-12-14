import {RULES,TOWERS,VIRUSES,WAVES,UPGRADES,QUIPS,STAGES,RUSH,CAMPAIGN,PLUGINS,makeWaves,BOSSES} from './config.js'
import {Progress} from './progress.js'
import {DesktopRules} from './desktop.js'
import {interruptAttack} from './tactics.js'
import {TRIALS,MUTANTS,MUTANT_STAGES,MUTANT_BONUS,HANDS_UPGRADES} from './config.js'
import {Enemy,Tower,Particle,FloatingText,core,distance,pick} from './entities.js'

export function formatTime(seconds) {
  return [Math.floor(seconds/60),Math.floor(seconds%60)].map(n=>String(n).padStart(2,'0')).join(':')
}

export class Game extends DesktopRules {
  constructor(sound=()=>{},progress=new Progress()) {
    super()
    this.sound=sound;this.mode='MENU';this.progress=progress
  }
  start(index=-1,plugin=this.progress.plugin,trial='',mutant=false){
    if(mutant&&(!Number.isInteger(index)||index<0))return false
    if(trial&&(!TRIALS[trial]||index!==-1))return false
    if(index!==-1&&(!this.progress.unlocked(index,mutant)||!PLUGINS[plugin]))return false
    const stage=mutant?MUTANT_STAGES[index]:index===STAGES.length?RUSH:STAGES[index]
    Object.assign(this,{
      mode:'PLAYING',time:0,hp:RULES.hp,ram:RULES.ram,level:1,xp:0,kills:0,wave:0,
      stage,index,plugin,firstBonus:0,waves:stage?makeWaves(stage,index):WAVES,rest:0,spawnIndex:0,
      speed:1,stars:0,undamaged:true,newEntries:[],warning:0,acquired:'',acquiredLife:0,
      towers:[],enemies:[],shots:[],incoming:[],effects:[],choices:[],upgrades:[],nextSpawn:.85,
      endless:false,continuedAt:0,nextBoss:0,taskCd:0,powerCd:0,blackout:0,shake:0,
      banner:'',bannerLife:0,quip:'',quipLife:0,cause:'',victoryTime:null,
      mod:{income:RULES.income,damage:1,speed:1,range:1,push:1,combo:1,slow:TOWERS.ball.slow,
        dot:0,bin:1,extra:TOWERS.bin.bonus,task:RULES.task.cooldown,splash:0}
    })
    if(stage){
      this.progress.plugin=plugin;this.progress.save()
      if(stage.rush)this.ram=CAMPAIGN.rushRam
      if(stage.mutant)this.ram=stage.ram
      const bonus=PLUGINS[plugin].bonus
      if(plugin===0)this.ram+=bonus
      if(plugin===1)this.mod.task-=bonus
    }
    this.setupDesktop(trial)
    if(stage)this.beginWave()
    this.sound('boot')
    return true
  }
  healthScale(type){
    if(this.trial==='flood'&&!VIRUSES[type].boss)return .42
    if(!this.stage)return VIRUSES[type].boss?1:this.waveData.hpScale??1
    if(this.stage.mutant)return VIRUSES[type].boss?1:1+this.wave*.02
    if(this.stage.rush)return type==='boss'?2:1
    if(type==='boss')return 2
    if(VIRUSES[type].boss)return this.waveData.boss!==this.stage.boss?1.5:1
    const growth=this.index===0?CAMPAIGN.introHpPerWave:CAMPAIGN.hpPerWave
    return 1+this.index*CAMPAIGN.hpPerStage+this.wave*growth
  }
  speedScale(type){
    if(VIRUSES[type].boss)return 1
    if(!this.stage)return this.waveData.speedScale??1
    return this.index===0||this.stage.rush||this.stage.mutant?1:1+this.wave*CAMPAIGN.speedPerWave
  }
  get overtime(){return this.endless?this.time-this.continuedAt:0}
  get need(){
    const list=RULES.xp
    return list[this.level-1]??Math.round(list.at(-1)*RULES.xpGrowth**(this.level-list.length))
  }
  get filename(){
    if(this.integrity>=70)return '毕业论文_最终版.docx'
    if(this.integrity>=35)return '毕业论文_打死不改版.docx'
    return '毕业论文_已损坏(恢复中).tmp'
  }
  get waveData(){return this.waves[this.wave]}
  get boss(){return this.enemies.find(e=>e.big&&e.hp>0)}
  at(cell){return cell&&this.towers.find(t=>t.col===cell.col&&t.row===cell.row)}
  free(cell){
    return !!cell&&this.docs.every(doc=>Math.abs(cell.col-doc.col)>1||Math.abs(cell.row-doc.row)>1)&&!this.at(cell)
  }
  place(type,cell) {
    if(this.mode!=='PLAYING'||!this.allowed.includes(type)||!this.free(cell)||this.ram<TOWERS[type].price)return false
    this.ram-=TOWERS[type].price;this.towers.push(new Tower(type,cell))
    this.builds++;this.checkBins()
    this.effect(cell,'build',33);this.sound('place');return true
  }
  upgrade(t) {
    if(!this.towers.includes(t)||this.mode!=='PLAYING'||t.level>=RULES.maxLevel||this.ram<t.upgradeCost)return false
    this.ram-=t.upgradeCost;t.cost+=t.upgradeCost;t.level++
    this.sound('place');this.effect(t,'build',45);this.label(t,'Lv.'+t.level,'#fff87b')
    return true
  }
  sell(t){
    if(!this.towers.includes(t)||this.mode!=='PLAYING')return
    this.ram+=t.refund;this.towers.splice(this.towers.indexOf(t),1)
    this.label(t,'+'+t.refund+' MB');this.sound('place')
  }
  label(pos,text,color='#acff82'){this.effects.push(new FloatingText(pos,text,color))}
  effect(...args){this.effects.push(new Particle(...args))}
  bannerFor(text,seconds=2){this.banner=text;this.bannerLife=seconds}
  spawn(type,pos){
    if(!pos) {
      const big=VIRUSES[type].boss
      const side=big?(this.random()<.5?1:3):Math.floor(this.random()*4)
      const r=this.random(),pad=big?46:14
      const x=side%2?(side===1?pad:450-pad):24+402*r
      const y=side%2?core.y+(r-.5)*(big?205:580):core.y+(side===0?-1:1)*(325-pad)
      pos={x,y}
    }
    const e=new Enemy(type,pos.x,pos.y,this)
    this.progress.discover(type)
    e.constrain();this.enemies.push(e);return e
  }
  brood(e,type,n){
    for(let i=0;i<n;i++){
      const angle=2*Math.PI*i/n+.45
      const child=this.spawn(type,{x:e.x+Math.cos(angle)*28,y:e.y+Math.sin(angle)*28})
      child.replica=0
    }
  }
  jamNearest(e,seconds){
    const t=this.towers.reduce((best,t)=>!best||distance(e,t)<distance(e,best)?t:best,null)
    if(!t)return
    this.stopTower(t,seconds)
  }
  bossSkill(e){
    this.label({x:e.x,y:e.y-33},VIRUSES[e.type].skill,'#ffcf55')
    this.effect(e,'bin',83)
    switch(e.type){
      case 'apex_queen':this.brood(e,'swift_worm',1);this.spawn('heavy_worm',{x:e.x-28,y:e.y-12}).replica=0;break
      case 'apex_knight':this.brood(e,'swift_update',1);e.dash(50,this.target(e));break
      case 'apex_ghost':e.cloak=2;this.brood(e,'heavy_spy',1);break
      case 'apex_furnace':{
        const drain=Math.min(this.ram,60)
        this.ram-=drain;e.hp=Math.min(e.max,e.hp+drain);this.jamNearest(e,2);break
      }
      case 'apex_cipher':
        e.armor=Math.round(e.max*.1)
        for(const ally of this.enemies)if(ally.hp>0&&!ally.big&&distance(e,ally)<=170)ally.armor=Math.max(ally.armor,60)
        this.effect(e,'support',170);break
      case 'apex_boss':this.driverError();this.brood(e,'swift_wiper',1);break
      case 'queen':this.brood(e,'worm',3);break
      case 'knight':this.brood(e,'spam',2);e.dash(55,this.target(e));break
      case 'ghost':e.cloak=2;break
      case 'furnace':this.ram=Math.max(0,this.ram-60);this.jamNearest(e,3);break
      case 'cipher':e.armor=Math.round(e.max*.12);break
      case 'adminBoss':
        for(const t of this.towers)this.stopTower(t,1)
        this.brood(e,'update',2);break
      case 'boss':this.driverError();break
    }
  }
  hurt(e,amount,by) {
    if(e.hp<=0)return
    if(e.armor>0&&!['task','power','recycle'].includes(by)){
      const block=Math.min(e.armor,amount)
      e.armor-=block;amount-=block
      if(!e.armor){
        if(e.cast&&VIRUSES[e.type].line==='heavy')interruptAttack(e,this)
        else this.label(e,'破盾！','#97faff')
      }
      if(!amount)return
    }
    e.hp-=amount
    if(amount>=1)e.flash=.085
    if(e.hp>0)return
    const cfg=VIRUSES[e.type]
    if(e.covered?.cover===e)e.covered.cover=null
    const loot=cfg.ram+e.stolen+(by==='bin'?this.mod.extra:0)
    this.kills++;this.ram+=loot;this.xp+=cfg.xp
    if(this.progress.collect(e.type)){
      this.newEntries.push(e.type)
      this.acquired=cfg.name;this.acquiredLife=2.1
    }
    this.sound('kill')
    this.label(e,'+'+loot+' MB')
    for(let i=0;i<7;i++)this.effect(e,'chip')
    if(e.stolen)this.label({x:e.x,y:e.y-22},'内存已追回')
    if(cfg.split&&!e.released&&!['power','recycle'].includes(by))this.brood(e,cfg.child||'ad',cfg.split)
    if(e.type==='adminBoss')this.award('admin')
    if(cfg.line&&MUTANTS.every(k=>this.progress.kills[k]))this.award('hunter')
    if(e.big&&e.type!=='adminBoss'&&!this.endless&&!this.stage&&(this.trial!=='defense'||e.type==='boss'))this.finish(true)
  }
  hit(e) {
    const damage=VIRUSES[e.type].hit
    this.undamaged=false
    if(e.covered?.cover===e)e.covered.cover=null
    this.quip=pick(QUIPS);this.quipLife=2.65;this.shake=.15;this.sound('hit')
    this.take(damage,this.target(e),VIRUSES[e.type].name)
  }
  driverError() {
    const pool=this.towers.filter(t=>!t.folder)
    for(let i=0;i<VIRUSES.boss.targets&&pool.length;i++) {
      const t=pick(pool);pool.splice(pool.indexOf(t),1)
      t.disabled=VIRUSES.boss.disable*this.mod.jam
      this.label(t,'驱动报错！','#ffc0ba')
    }
    this.sound('hit')
  }
  terminate(e) {
    if(this.mode!=='PLAYING'||this.taskCd>0||!e||e.hp<=0||!this.enemies.includes(e))return false
    this.taskCd=this.mod.task;this.sound('terminate');this.effect(e,'task',43)
    const boss=e.big
    this.hurt(e,boss?e.max*RULES.task.bossHit:e.hp,'task')
    this.label({x:e.x,y:e.y-23},e.hp>0?'首领生命 −35%':'进程已终止！','#fff19d')
    if(this.mod.splash&&e.hp<=0){
      this.effect(e,'build',RULES.task.splashRadius)
      for(const other of [...this.enemies])if(distance(e,other)<=RULES.task.splashRadius)this.hurt(other,this.mod.splash,'splash')
    }
    return true
  }
  restartPower() {
    if(this.mode!=='PLAYING'||this.blackout>0||this.powerCd>0)return false
    this.powerCd=this.mod.power;this.blackout=RULES.power.outage;this.sound('off')
    return true
  }
  levelCheck() {
    if(this.xp<this.need||this.mode!=='PLAYING')return
    this.xp-=this.need;this.level++;this.mode='LEVEL_UP'
    const pool=this.trial==='hands'?[...HANDS_UPGRADES]:UPGRADES.filter(u=>this.trial!=='fragile'||u.id!=='save')
    this.choices=Array.from({length:3},()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0])
    this.sound('level')
  }
  choose(i) {
    const u=this.choices[i]
    if(this.mode!=='LEVEL_UP'||!u)return
    const m=this.mod
    switch(u.id){
      case 'memory':this.ram+=u.gain;m.income*=u.rate;break
      case 'keyboard':m.speed*=u.rate;break
      case 'heat':m.damage*=u.rate;break
      case 'combo':m.push*=u.rate;m.combo*=u.period;break
      case 'clean':m.slow=u.slow;m.dot+=u.dot;break
      case 'save':this.heal(u.amount);break
      case 'box':this.boxLimit+=2;break
      case 'freeze':this.taskCd=0;for(const e of this.enemies)e.stun=4;break
      case 'admin':m.task=Math.max(RULES.task.minCooldown,m.task-u.reduce);m.splash+=u.splash;this.taskCd=Math.min(this.taskCd,m.task);break
      case 'screen':m.range*=u.rate;break
      case 'shred':m.extra*=u.bonus;m.bin*=u.rate;break
    }
    this.upgrades.push(u);this.choices=[];this.mode='PLAYING';this.sound('place');this.levelCheck()
  }
  finish(win){
    if(this.mode!=='PLAYING')return
    this.mode=win?'WIN':'LOSE'
    if(win)this.victoryTime=this.time
    if(win&&this.stage){
      this.stars=this.undamaged?3:this.hp*100>=CAMPAIGN.stars*this.maxHP?2:1
      if(this.stage.mutant&&!this.progress.mutantStars[this.index])this.firstBonus=MUTANT_BONUS
      this.progress.complete(this.index,this.stars,this.stage.mutant)
    }
    this.settle(win)
    this.sound(win?'win':'lose')
  }
  continueEndless() {
    if(this.mode!=='WIN'||this.stage||this.trial)return
    this.walletStart=this.progress.coins;this.newAwards=[];this.newEntries=[]
    this.mode='PLAYING';this.endless=true;this.continuedAt=this.time
    this.wave=WAVES.length-1;this.nextBoss=this.time+RULES.endless.bossPeriod
    this.nextSpawn=this.time+.9;this.bannerFor('无尽加班 · 病毒持续增强')
    this.enemies=this.enemies.filter(e=>e.hp>0)
    this.levelCheck()
  }
  announceBoss(type){
    this.spawn(type);this.warning=2;this.sound('warning')
    const {name,firstCast,skill}=VIRUSES[type]
    this.bannerFor(firstCast&&!this.stage?name+' · '+firstCast+' 秒后'+skill:'警告！'+name+'入侵')
  }
  beginWave(){
    this.spawnIndex=0;this.rest=0;this.nextSpawn=this.time+.85
    if(this.waveData.boss)this.announceBoss(this.waveData.boss)
    else this.bannerFor(this.stage.name+' · '+this.waveData.name,1.6)
  }
  campaignTick(dt){
    if(this.rest>0){
      if(this.incoming.length||this.enemies.some(e=>e.hp>0))return
      this.rest=Math.max(0,this.rest-dt)
      if(!this.rest){this.wave++;this.beginWave()}
      return
    }
    const {queue,interval}=this.waveData
    if(this.spawnIndex<queue.length){
      if(this.time>=this.nextSpawn){
        this.spawn(queue[this.spawnIndex++])
        this.nextSpawn+=interval
      }
      return
    }
    if(this.enemies.some(e=>e.hp>0))return
    if(this.incoming.length)return
    if(this.wave===this.waves.length-1){this.finish(true);return}
    this.rest=CAMPAIGN.rest
    this.ram+=CAMPAIGN.bonus
    if(this.plugin===2)this.heal(PLUGINS[2].bonus)
    if(!this.stage.mutant&&(this.wave+1)%2===0)this.eventPending=true
    this.bannerFor('本波清除 · +'+CAMPAIGN.bonus+' MB',1.25)
    this.sound('place')
  }
  spawnWave(){
    if(!this.endless&&WAVES[this.wave+1]&&this.time+1e-8>=WAVES[this.wave+1].at) {
      this.wave++
      this.nextSpawn=this.time
      if(this.waveData.boss) {
        this.announceBoss('boss')
      } else this.bannerFor(this.waveData.alert||'阶段 '+(this.wave+1)+' · '+this.waveData.name)
    }
    if(this.endless&&this.time>=this.nextBoss){
      this.nextBoss+=RULES.endless.bossPeriod
      if(!this.boss)this.announceBoss(pick(BOSSES))
    }
    if(this.time<this.nextSpawn)return
    const groups=this.waveData.groups
    for(const type of groups[Math.floor(this.random()*groups.length)]){
      for(let i=0;i<(this.trial==='flood'?5:1);i++)this.spawn(type)
    }
    const endless=RULES.endless
    this.nextSpawn+=this.endless?Math.max(endless.minInterval,endless.baseInterval-this.overtime*endless.intervalDecay):this.waveData.interval
  }
  step(dt) {
    if(this.mode!=='PLAYING')return
    if(this.blackout>0) {
      this.blackout=this.blackout<=dt+1e-8?0:this.blackout-dt
      if(this.blackout===0){
        this.incoming=[]
        for(const e of this.enemies) {
          if(e.big)e.stun=RULES.power.stun
          else this.hurt(e,e.hp,'power')
        }
        this.sound('boot');this.bannerFor('重启成功 · 已清理普通进程')
      }
      return
    }
    this.time+=dt
    if(!this.stage&&!this.endless&&this.time+1e-8>=this.duration){this.time=this.duration;this.finish(true);return}
    this.ram+=dt*this.mod.income
    for(const k of ['taskCd','powerCd','shake','bannerLife','quipLife','warning','acquiredLife'])this[k]=this[k]<=dt+1e-8?0:this[k]-dt
    this.desktopTick(dt)
    if(this.mode!=='PLAYING')return
    if(this.stage)this.campaignTick(dt)
    else if(['hands','hunt','defense'].includes(this.trial))this.trialSpawn()
    else this.spawnWave()
    if(this.mode!=='PLAYING')return
    for(const sub of [this.towers,this.shots,this.enemies,this.incoming]) {
      for(const item of sub){
        item.act(this,dt)
        if(this.mode!=='PLAYING')return
      }
    }
    this.enemies=this.enemies.filter(e=>e.hp>0)
    this.shots=this.shots.filter(s=>!s.dead&&s.target.hp>0)
    this.incoming=this.incoming.filter(s=>!s.dead)
    this.effects=this.effects.filter(f=>{f.act(dt);return f.life>0})
    if(this.stage&&this.wave===this.waves.length-1&&this.spawnIndex>=this.waveData.queue.length&&!this.enemies.length&&!this.incoming.length){
      this.finish(true);return
    }
    this.levelCheck()
  }
}
