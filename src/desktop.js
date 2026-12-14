import {BRANCHES,DESKTOP,INCIDENTS,TRIALS,AWARDS,TOWERS,RULES,VIRUSES,BOSSES,MUTANTS,CATALOG,STAGES,MUTANT_STAGES} from './config.js'
import {isCovered,drainRate} from './tactics.js'
import {Tower,core,distance,cellAt,pick} from './entities.js'

// Per-run desktop interactions. No real files, windows or system settings are touched.
export class DesktopRules {
  setupDesktop(trial){
    this.trial=trial
    const p=this.progress
    const h=trial==='daily'?{ram:0,ssd:0,cpu:0,gpu:0,fan:0,psu:0}:p.parts
    const date=new Date()
    this.seed=date.getFullYear()*10000+(date.getMonth()+1)*100+date.getDate()
    this.maxHP=trial==='fragile'?1:RULES.hp+10*h.psu
    this.hp=this.secondHP=this.maxHP
    this.docs=trial==='twin'?[cellAt(225,299),cellAt(225,499)]:[{...core,col:4,row:6}]
    this.ram+=20*h.ram
    this.mod.speed+=.06*h.cpu
    this.mod.area=1+.08*h.gpu
    this.mod.task-=h.ssd
    this.mod.power=RULES.power.cooldown-h.ssd
    this.mod.jam=1-.15*h.fan
    this.mod.boost=1
    this.allowed=Object.keys(TOWERS)
    this.duration=TRIALS[trial]?.[2]||RULES.duration
    this.moves=DESKTOP.moves;this.recycles=DESKTOP.bins;this.copies=DESKTOP.copies;this.boxLimit=DESKTOP.box
    this.taps=0;this.builds=0;this.saved=false;this.heat=0;this.event=null
    this.nextEvent=35;this.eventHistory=[];this.eventPending=false
    this.nextLeader=42;this.leader=0;this.huntIndex=0
    this.newAwards=[];this.walletStart=p.coins;this.earned=0;this.paidKills=0
    if(trial==='low'){this.ram=60;this.mod.income/=2}
    if(trial==='hands'){this.allowed=[];this.recycles=Infinity;this.mod.task=3;this.copies=0}
    if(trial==='flood')this.ram=350
    if(trial==='hunt')this.ram=300
    if(trial==='draft'||trial==='daily')this.allowed.splice(Math.floor(this.random()*4),1)
    if(trial)this.bannerFor(TRIALS[trial][0]+' · '+this.duration+' 秒')
  }
  random(){
    if(this.trial!=='daily')return Math.random()
    this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0
    return this.seed/4294967296
  }
  target(e){
    return this.docs.length===1||distance(e,this.docs[0])<=distance(e,this.docs[1])?this.docs[0]:this.docs[1]
  }
  get stock(){return this.trial==='hands'?'手动回收不限次':'回收 ×'+this.recycles}
  get income(){return this.mod.income+this.towers.filter(t=>t.path==='memory'&&!t.disabled&&!isCovered(t)).length*DESKTOP.bonus-
    this.enemies.reduce((drain,e)=>drain+(e.hp>0&&e.stun<=0?drainRate(e):0),0)}
  get integrity(){
    return Math.ceil(100*Math.min(this.hp,this.secondHP)/this.maxHP)
  }
  heal(n){
    this.hp=Math.min(this.maxHP,this.hp+n)
    this.secondHP=Math.min(this.maxHP,this.secondHP+n)
  }
  take(dmg,doc,cause){
    const key=doc===this.docs[1]?'secondHP':'hp'
    this.undamaged=false
    this[key]=Math.max(0,this[key]-dmg)
    this.label(doc,'−'+dmg,'#ff9c85')
    if(this[key])return
    if(this.saved){
      this.saved=false;this[key]=Math.min(35,this.maxHP)
      this.bannerFor('备份已恢复 · +35 生命');this.sound('boot');return
    }
    this.cause=cause;this.finish(false)
  }
  award(id){
    if(this.progress.award(id)){
      this.newAwards.push(id)
      this.bannerFor('成就 · '+AWARDS[id][1]+' +15 币')
    }
  }
  settle(win){
    const p=this.progress
    if(win){
      if(this.trial)p.trials.add(this.trial)
      this.award('grad')
      if(this.undamaged)this.award('clean')
      if(!this.builds)this.award('manual')
      if(Math.min(this.hp,this.secondHP)===1)this.award('miracle')
      if(p.totalStars===STAGES.length*3)this.award('all')
      if(this.stage?.mutant&&p.mutantCleared===MUTANT_STAGES.length)this.award('outbreak')
      if(p.trials.size===Object.keys(TRIALS).length)this.award('trial')
    }
    const bounty=win?(this.stage?40+this.stars*10:this.trial?70:50):0
    p.coins+=bounty+this.firstBonus+Math.min(45,Math.floor((this.kills-this.paidKills)/4))
    this.paidKills=this.kills
    this.earned=p.coins-this.walletStart
    p.save()
  }
  canMove(doc,cell){
    return this.moves>0&&this.docs.includes(doc)&&!!cell&&cell.col>0&&cell.col<8&&cell.row>0&&cell.row<12&&
      distance(doc,cell)>1&&!this.at(cell)&&!this.docs.some(other=>doc!==other&&distance(other,cell)<140)
  }
  moveDoc(doc,cell){
    if(this.mode!=='PLAYING'||!this.canMove(doc,cell))return false
    this.moves--;Object.assign(doc,cell);this.effect(doc,'build',58);this.sound('place');this.award('move')
    return true
  }
  tapDoc(doc){
    if(!doc)return
    this.taps++
    if(this.taps===10){this.award('click');this.quip='别点了，Word 要崩了！';this.quipLife=2.65}
  }
  discard(e){
    if(this.mode!=='PLAYING'||!this.recycles||!e||e.big||!this.enemies.includes(e)||e.hp<=0)return false
    this.recycles--;this.hurt(e,e.hp,'recycle')
    this.sound('terminate');this.label(e,'已回收','#fff689')
    return true
  }
  intercept(pos){
    if(this.mode!=='PLAYING')return false
    const letter=this.incoming.find(s=>!s.dead&&distance(pos,s)<22)
    if(!letter)return false
    letter.dead=true;this.effect(letter,'support',20);this.sound('place')
    return true
  }
  closeAd(e){
    if(e?.kind!=='ad'||e.hp<=0||this.mode!=='PLAYING')return
    this.ram+=20;this.hurt(e,e.hp,'recycle');this.sound('place')
    this.label({x:e.x,y:e.y-20},'关闭广告 +20 MB')
  }
  boxKill(a,b){
    if(this.mode!=='PLAYING'||this.taskCd)return false
    const inside=this.enemies.filter(e=>e.hp>0&&!e.big&&
      (e.x-a.x)*(e.x-b.x)<=0&&(e.y-a.y)*(e.y-b.y)<=0)
    if(!inside.length)return false
    inside.sort((x,y)=>distance(x,this.target(x))-distance(y,this.target(y)))
    for(const e of inside.slice(0,this.boxLimit)){
      this.effect(e,'task',43);this.hurt(e,e.hp,'task')
    }
    this.taskCd=this.mod.task;this.sound('terminate')
    this.bannerFor('已结束 '+Math.min(inside.length,this.boxLimit)+' 个进程',1.2)
    return true
  }
  paste(t,cell){
    if(!this.copies||!this.towers.includes(t)||!this.free(cell)||this.mode!=='PLAYING')return false
    const clone=new Tower(t.type,cell)
    Object.assign(clone,{level:t.level,path:t.path,folder:t.folder,cost:0})
    this.towers.push(clone);this.copies--;this.builds++
    this.effect(cell,'build',36);this.sound('place');this.checkBins();return true
  }
  checkBins(){
    if(this.towers.filter(t=>t.type==='bin').length>=8)this.award('trash')
  }
  partner(t){
    if(!t||t.path||!['shield','ball'].includes(t.type))return null
    return this.towers.find(u=>u.type===(t.type==='shield'?'ball':'shield')&&!u.path&&distance(t,u)<72)
  }
  enhance(t,kind,partner=null){
    if(this.mode!=='PLAYING'||!this.towers.includes(t))return false
    const price=kind==='folder'?DESKTOP.folderCost:kind==='fusion'?DESKTOP.fuseCost:DESKTOP.evolveCost
    if(this.ram<price)return false
    if(kind==='folder'){
      if(t.folder)return false
      t.folder=true;t.disabled=0
      if(t.cover){t.cover.active=0;t.cover=null}
    }else if(kind==='fusion'){
      if(!partner||this.partner(t)!==partner)return false
      t.cost+=partner.cost;t.folder=!!(t.folder||partner.folder)
      t.path='fusion';t.level=3;t.type='shield'
      this.towers.splice(this.towers.indexOf(partner),1);this.award('fusion')
    }else{
      if(t.path||t.level!==3||!BRANCHES[t.type].some(row=>row[0]===kind))return false
      t.path=kind;this.award('evolve')
    }
    this.ram-=price;t.cost+=price;this.effect(t,'build',56);this.sound('level');return true
  }
  stopTower(t,duration){
    if(!t||t.folder)return
    t.disabled=Math.max(t.disabled,duration*this.mod.jam)
    this.label(t,'停机！','#ffc0ba')
  }
  interrupt(id){
    if(this.mode!=='PLAYING'||!INCIDENTS[id])return
    this.event=id;this.eventHistory.push(id);this.mode='EVENT';this.sound('boot')
  }
  resolveEvent(choice){
    if(this.mode!=='EVENT'||!this.event||![0,1,2].includes(choice))return false
    if(choice===2&&this.event!=='advert')return false
    const first=choice===0,id=this.event,p=this.progress
    this.mode='PLAYING';this.event=null
    const disable=(n,duration)=>{
      const pool=this.towers.filter(t=>!t.folder)
      while(n--&&pool.length)this.stopTower(pool.splice(Math.floor(Math.random()*pool.length),1)[0],duration)
    }
    let note='操作成功'
    switch(id){
      case 'tutor':if(first)this.heal(20);else this.ram+=70;break
      case 'patch':
        if(first){disable(3,4);this.ram+=150;p.refused=0}
        else if(++p.refused>=3){p.refused=0;this.announceBoss('adminBoss');note='隐藏首领 · 更新管理员'}
        else note='连续拒绝更新 '+p.refused+'/3'
        p.save();break
      case 'loan':if(first)this.ram+=200;else {p.coins+=12;p.save()}break
      case 'heat':if(first){this.heat=DESKTOP.overclock;this.mod.boost=2;note='攻速翻倍 · 12 秒'}else this.ram+=45;break
      case 'falseAlarm':if(first){disable(1,6);this.mod.damage*=1.12}break
      case 'zip':
        if(!first)this.ram+=55
        else if(Math.random()<.5){this.ram+=300;note='解压成功 · +300 MB'}
        else{for(let i=0;i<3;i++)this.spawn('worm');note='糟糕！蠕虫出逃'}
        break
      case 'backup':if(first){this.saved=true;note='已留存一份备份'}else this.ram+=160;break
      case 'advert':if(choice===2){this.ram+=120;note='关闭成功 · +120 MB'}else{this.spawn('ad');this.spawn('ad');note='点错了！又弹出两个广告'}break
    }
    this.bannerFor(note);this.sound('place');return true
  }
  desktopTick(dt){
    if(this.heat>0){
      const before=Math.ceil(this.heat-1e-8)
      this.heat=Math.max(0,this.heat-dt)
      if(before>Math.ceil(this.heat-1e-8))this.take(1,this.docs[0],'CPU 过热')
      if(!this.heat)this.mod.boost=1
      if(this.mode!=='PLAYING')return
    }
    if(this.stage?.rush||this.stage?.mutant||this.trial==='hands'||this.trial==='daily')return
    const due=this.stage?this.eventPending:this.time>=this.nextEvent
    if(!due||this.boss||(!this.stage&&!this.endless&&this.time>=this.duration-20))return
    this.eventPending=false
    if(!this.stage)this.nextEvent=this.time+37
    const pool=Object.keys(INCIDENTS).filter(k=>k!==this.eventHistory.at(-1)&&
      !(this.trial==='fragile'&&['heat','backup','tutor'].includes(k))&&!(this.saved&&k==='backup'))
    this.interrupt(!this.eventHistory.length&&this.stage&&this.index===1?'patch':pick(pool))
  }
  trialSpawn(){
    if(this.trial==='defense'&&this.time>=this.nextLeader&&this.leader<BOSSES.length){
      if(!this.boss){this.announceBoss(BOSSES[this.leader++]);this.nextLeader+=50}
    }
    if(this.time<this.nextSpawn)return
    if(this.trial==='hunt'){
      if(this.huntIndex<MUTANTS.length)this.spawn(MUTANTS[this.huntIndex++])
      else this.spawn(pick(MUTANTS))
      this.nextSpawn+=this.huntIndex<MUTANTS.length?2:1.5
    }else if(this.trial==='hands'){
      this.spawn(pick(['ad','spam','update','worm','bot']));this.nextSpawn+=1.65
    }else{
      const pool=this.time<30?['ad','worm','spam','update']:CATALOG.filter(k=>!VIRUSES[k].boss)
      this.spawn(pick(pool))
      this.nextSpawn+=Math.max(.52,1.8-this.time*.005)
    }
  }
}
