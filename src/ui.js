import {RULES,TOWERS,STAGES,MUTANT_STAGES,CATALOG,ALL_ENTRIES,BRANCHES,DESKTOP,AWARDS,INCIDENTS,TRIALS,TACTICS,VIRUSES} from './config.js'
import {missionBody,journalBody,challengeBody,workshopBody,trophyBody} from './panels.js'
import {cellAt,clamp,distance} from './entities.js'
import {formatTime} from './state.js'
import {paintIcons} from './pixels.js'
import {resultImage} from './renderer.js'

const $=id=>document.getElementById(id)
const icon=name=>'<canvas data-icon="'+name+'"></canvas>'
const button=(id,text,primary=false,disabled=false)=>'<button data-action="'+id+'" class="classic'+(primary?' primary':'')+'" '+(disabled?'disabled':'')+'>'+text+'</button>'
const titleBar=(iconName,text,exit='close')=>'<header>'+icon(iconName)+text+'<span class="spacer"></span>'+(exit?'<button class="caption close" aria-label="关闭" data-action="'+exit+'">×</button>':'')+'</header>'
const rows=items=>'<dl>'+items.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'
const kv=(key,value)=>{
  try{
    if(value!==undefined)localStorage.setItem('defend-v1-'+key,value)
    return Number(localStorage.getItem('defend-v1-'+key))||0
  }catch{return 0}
}

// Local top five. A failed storage write must never interrupt the results screen.
function rankings(score) {
  const list=Array.from({length:5},(_,i)=>({time:kv('time'+i),kills:kv('kills'+i)})).filter(r=>r.kills>0)
  if(score) {
    list.push(score)
    list.sort((a,b)=>b.time-a.time||b.kills-a.kills)
    list.splice(5)
    list.forEach((r,i)=>{kv('time'+i,r.time);kv('kills'+i,r.kills)})
  }
  return list
}

// Standalone simulation. A host may provide isTriple() and requestTriple(callback).
const localSDK={
  isTriple:()=>!!kv('unlocked'),
  requestTriple(done){kv('unlocked',1);done(true)}
}
window.BILI_TOY_SDK??=localSDK

export class UI {
  constructor(game,audio){
    this.g=game;this.audio=audio;this.selection=null;this.preview=null
    this.focused=null;this.drag=null;this.screen='';this.lastMode='MENU'
    this.audio.muted=!!kv('muted')
    this.plugin=game.progress.plugin
    this.selectedTrial='hunt';this.clip=null;this.partner=null
    this.mission=Math.min(STAGES.length-1,game.progress.cleared)
    this.mutantMission=Math.min(MUTANT_STAGES.length-1,game.progress.mutantCleared)
    this.refreshCount()
    this.unlocked=false
    this.refreshUnlock()
    this.setup()
    Promise.resolve().then(()=>window.BILI_TOY_SDK.isTriple?.()).then(status=>{
      if(status===true){this.unlocked=true;this.refreshUnlock()}
    }).catch(()=>{})
  }
  refreshUnlock(){
    $('triple').querySelector('span').textContent=this.unlocked?'三连已达成':window.BILI_TOY_SDK===localSDK?'模拟一键三连':'一键三连'
  }
  unlock(){
    if(this.unlocked){this.toast('已解锁「拔电源强制重启」');return}
    const done=ok=>{
      if(!ok){this.toast('尚未完成三连');return}
      this.unlocked=true;this.refreshUnlock();this.audio.play('level')
      if(this.screen==='unlock')this.resume()
      if(this.screen==='pause')this.pausePanel()
      this.toast('已解锁强制重启，按 R 或点击电源使用！')
    }
    try{
      const result=window.BILI_TOY_SDK.requestTriple(done)
      if(result?.then)result.then(done).catch(()=>done(false))
    }catch{done(false)}
  }
  setup() {
    $('startMenu').innerHTML=titleBar('pc','我的电脑','hide-start')+
      [['campaign','safe','战役闯关'],['play','clock','经典生存'],['help','book','玩法说明'],['codex','bug','病毒图鉴'],['system','pc','系统设置']].map(([key,id,text])=>'<button data-action="'+key+'">'+icon(id)+text+'</button>').join('')
    $('hud').innerHTML='<div class="stats">'+
      [['clock','剩余时间','time'],['heart','论文完整度','hp'],['ram','可用内存','ram']].map(([id,n,key])=>'<div>'+icon(id)+'<div><small id="name-'+key+'">'+n+'</small><b id="num-'+key+'"></b></div></div>').join('')+
      '</div><div class="xp"><b id="level"></b><div class="track"><div id="fill"></div><span id="xpText"></span></div><span id="stage"></span><button id="speed" data-action="speed" aria-label="切换战役速度" hidden>1×</button></div>'
    $('tools').innerHTML='<button data-action="pause" class="start" aria-label="开始菜单，暂停游戏">'+icon('flag')+'开始</button>'+
      Object.entries(TOWERS).map(([key,t])=>'<button data-tool="'+key+'" aria-label="'+t.name+'，'+t.price+' MB">'+icon(key)+'<span>'+t.short+'</span><b>'+t.price+' MB</b></button>').join('')+
      '<i></i><button data-tool="task" aria-label="任务管理器，空格键">'+icon('task')+'<span>结束进程</span><b></b></button><button data-tool="power" aria-label="强制重启，R 键">'+icon('power')+'<span>重启</span><b></b></button>'
    this.toolButtons=[...$('tools').querySelectorAll('[data-tool]')]
    this.updateSound()
    paintIcons()
    document.addEventListener('click',event=>{
      const el=event.target.closest('button')
      if(!el)return
      this.audio.unlock()
      if(el.dataset.action)this.action(el.dataset.action)
      if(el.dataset.tool&&event.detail===0)this.tool(el.dataset.tool)
    })
    document.addEventListener('pointerdown',e=>{
      this.audio.unlock()
      if(!e.target.closest('#startMenu,#start'))$('startMenu').hidden=true
      if(this.g.mode==='PLAYING'&&e.button===0)this.down(e)
    })
    document.addEventListener('pointermove',e=>this.move(e))
    document.addEventListener('pointerup',e=>this.up(e))
    document.addEventListener('pointercancel',()=>this.resetInput())
    $('game').addEventListener('contextmenu',e=>{
      e.preventDefault()
      if(this.g.mode!=='PLAYING')return
      const t=this.g.at(this.toCell(e))
      this.resetInput()
      if(t)this.towerPanel(t)
    })
    document.addEventListener('keydown',e=>this.key(e))
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.pause()})
    window.addEventListener('blur',()=>this.pause())
  }
  toast(text){
    $('toast').textContent=text;$('toast').hidden=false
    clearTimeout(this.toastTimer)
    this.toastTimer=setTimeout(()=>$('toast').hidden=true,1900)
  }
  updateSound(){
    document.querySelector('#tray [data-action="sound"] canvas').dataset.icon=this.audio.muted?'mute':'volume'
    document.querySelector('#gameTitle canvas[data-icon]:last-child').dataset.icon=this.audio.muted?'mute':'volume'
    paintIcons($('tray'));paintIcons($('gameTitle'))
  }
  modal(screen,header,body,kind=''){
    this.screen=screen
    const d=$('dialog')
    d.className='window '+kind
    d.innerHTML=header+'<div class="body">'+body+'</div>'
    $('veil').hidden=false
    $('desktop').inert=$('game').inert=true
    d.scrollTop=0;paintIcons(d)
    if(['campaign','mutants','codex','trials','workshop','trophies','event'].includes(screen)){
      d.tabIndex=-1;d.focus({preventScroll:true})
    }else d.querySelector('.body button:not(:disabled)')?.focus({preventScroll:true})
  }
  close(){
    this.screen='';$('veil').hidden=true
    $('desktop').inert=$('game').inert=false
  }
  begin(index=-1,trial='',mutant=false){
    if(!this.g.start(index,this.plugin,trial,mutant))return
    this.clip=null;this.homeVisible(false);this.close();this.resetInput()
    this.lastMode='PLAYING';this.hud()
  }
  refreshCount(){
    const p=this.g.progress
    $('collected').textContent=(p.count+p.extraCount)+'/'+ALL_ENTRIES.length
    document.body.dataset.theme=p.theme
  }
  campaign(keep=false,mutant=false){
    if(this.g.mode!=='MENU')this.action('menu')
    const scroll=keep?$('dialog').scrollTop:0
    this.modal(mutant?'mutants':'campaign',mutant?titleBar('apex_queen','挑战模式 · 变异关卡'):titleBar('safe','战役闯关'),
      missionBody(this.g.progress,mutant?this.mutantMission:this.mission,this.plugin,mutant),mutant?'wide campaign mutants':'wide campaign')
    $('dialog').scrollTop=scroll
  }
  action(id){
    const g=this.g
    if(id!=='start')$('startMenu').hidden=true
    switch(id) {
      case 'start':$('startMenu').hidden=!$('startMenu').hidden;this.audio.play('click');break
      case 'hide-start':$('startMenu').hidden=true;break
      case 'minimize':case 'restore':{
        const hidden=id==='minimize'||!$('hero').hidden
        $('hero').hidden=hidden
        document.querySelector('.running').classList.toggle('idle',hidden)
        this.audio.play('click');break
      }
      case 'play':this.begin();break
      case 'trials':
        if(g.mode!=='MENU')this.action('menu')
        this.modal('trials',titleBar('flag','挑战模式'),challengeBody(g.progress,this.selectedTrial),'wide trials');break
      case 'trialGo':this.begin(-1,this.selectedTrial);break
      case 'trialRetry':this.begin(-1,g.trial);break
      case 'workshop':this.modal('workshop',titleBar('pc','装机坊'),workshopBody(g.progress),'wide workshop');break
      case 'trophies':this.modal('trophies',titleBar('trophy','成就大厅'),trophyBody(g.progress),'wide trophies');break
      case 'copy':this.copyTower();break
      case 'paste':this.pasteMode();break
      case 'enhance':this.evolution();break
      case 'return-panel':this.exitEvolution();break
      case 'campaign':this.campaign();break
      case 'mutants':this.campaign(false,true);break
      case 'launch':
        if(this.screen==='mutants')this.begin(this.mutantMission,'',true)
        else this.begin(this.mission)
        break
      case 'next':
        if(g.stage?.mutant){this.mutantMission=g.index+1;this.campaign(false,true)}
        else {this.mission=g.index+1;this.campaign()}
        break
      case 'rush':this.mission=STAGES.length;this.campaign();break
      case 'retry':this.begin(g.index,'',!!g.stage?.mutant);break
      case 'speed':if(g.stage)g.speed=g.speed===1?2:1;break
      case 'menu':
        g.mode='MENU';this.close();this.resetInput();this.homeVisible(true);this.lastMode='MENU';break
      case 'back-menu':
        this.modal('confirm',titleBar('power','返回桌面','pause-panel'),'<p>本局进度将结束，确定返回桌面吗？</p><div class="buttons">'+button('pause-panel','取消')+button('menu','返回桌面')+'</div>');break
      case 'close':if(g.mode==='PAUSED')this.pausePanel();else this.close();break
      case 'sound':
        this.audio.muted=!this.audio.muted;kv('muted',Number(this.audio.muted))
        this.audio.unlock();this.audio.play('click');this.updateSound()
        if(this.screen==='system')this.system()
        if(this.screen==='pause')this.pausePanel()
        this.toast(this.audio.muted?'音效已关闭':'音效已开启');break
      case 'full':
        try{
          const p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
          p?.catch(()=>this.toast('当前环境不支持全屏'))
        }catch{this.toast('当前环境不支持全屏')}
        break
      case 'triple':this.unlock();break
      case 'system':this.system();break
      case 'codex':this.codex();break
      case 'help':this.help();break
      case 'bin':this.bin();break
      case 'pause':this.pause();break
      case 'pause-panel':this.pausePanel();break
      case 'resume':this.resume();break
      case 'cancel':this.resetInput();break
      case 'upgrade':
        if(g.upgrade(this.focused))this.resetInput()
        else this.toast('可用内存不足')
        break
      case 'sell':g.sell(this.focused);this.resetInput();break
      case 'save':this.save();break
      case 'endless':this.close();g.continueEndless();this.lastMode='PLAYING';this.sync();break
      default:
        if(id.startsWith('trial-')){
          this.selectedTrial=id.slice(6);this.action('trials')
        }else if(id.startsWith('buy-')||id.startsWith('theme-')){
          const scroll=$('dialog').scrollTop,key=id.split('-')[1],p=g.progress
          if(id.startsWith('buy-')){
            if(p.buy(key))this.audio.play('level')
          }else if(p.rig>=({day:0,twilight:6,night:12})[key]){
            p.theme=key;p.save();this.refreshCount()
          }
          this.action('workshop');$('dialog').scrollTop=scroll
        }else if(id.startsWith('evolve-')){
          const tower=this.focused,partner=this.partner
          this.exitEvolution()
          if(!g.enhance(tower,id.slice(7),partner))this.toast('内存不足或条件不满足')
        }else if(id.startsWith('incident-')){
          if(g.resolveEvent(Number(id.slice(-1)))){this.close();this.lastMode='PLAYING';this.sync()}
        }else if(id.startsWith('stage-')){
          const mutant=this.screen==='mutants'
          this[mutant?'mutantMission':'mission']=Number(id.slice(6))
          this.campaign(true,mutant)
        }else if(id.startsWith('route-')&&g.mode==='MENU'){
          this.mutantMission=Number(id.slice(6));this.campaign(false,true)
        }else if(id.startsWith('inspect-')){
          this.albumBack='mutants';this.codex(id.slice(8))
        }else if(id.startsWith('plugin-')){
          this.plugin=Number(id.split('-')[1]);this.campaign(true,this.screen==='mutants')
        }else if(id.startsWith('entry-')){
          this.codex(id.slice(6))
        }else if(id.startsWith('choose-')&&g.mode==='LEVEL_UP') {
          this.close();g.choose(Number(id.slice(-1)));this.lastMode='PLAYING';this.sync()
        }
    }
  }
  homeVisible(show){
    if(show){
      this.refreshCount()
      if(!this.g.progress.unlocked(this.mission))this.mission=Math.min(this.g.progress.cleared,STAGES.length-1)
      if(!this.g.progress.unlocked(this.mutantMission,true))this.mutantMission=Math.min(this.g.progress.mutantCleared,MUTANT_STAGES.length-1)
    }
    $('desktop').hidden=!show;$('game').hidden=show
    $('hero').hidden=false;$('toast').hidden=true
    document.querySelector('.running').classList.remove('idle')
    document.body.classList.toggle('playing',!show)
  }
  system(){
    const scores=rankings()
    this.modal('system',titleBar('pc','我的电脑 · 系统属性'),
      '<div class="summary">'+icon('pc')+'<div><h2>守卫我的电脑桌面</h2><p>桌面防御系统 v3.2</p></div></div>'+
      rows([['安全保存',kv('wins')+' 次'],['最高拦截',kv('best')+' 个'],['最长加班',formatTime(kv('longest'))],['强制重启',this.unlocked?'已解锁':'一键三连解锁']])+
      (scores.length?'<h3 class="rankTitle">无尽加班 · 本机排行</h3>'+rows(scores.map((r,i)=>['第 '+(i+1)+' 名',formatTime(r.time)+'　拦截 '+r.kills+' 个'])):'')+
      '<div class="buttons">'+button('sound',this.audio.muted?'开启音效':'关闭音效')+button('full','切换全屏')+'</div>')
  }
  bin(){
    this.modal('bin',titleBar('bin','回收站'),
      '<div class="summary">'+icon('bin')+'<div><h2>已拦截 '+kv('total')+' 个病毒</h2><p>每局结束后自动清空垃圾文件。</p></div></div>'+
      '<div class="buttons">'+button('close','确定',true)+'</div>')
  }
  help(){
    this.modal('help',titleBar('book','玩法说明'),
      '<p><b>战役闯关</b>　清空每波敌人，击败守关首领。波间整备 4 秒，点击顶部 1× 可加速。首次击败自动收录，集齐基础 24 种后解锁首领连战。</p>'+
      '<p><b>变异关卡</b>　独立挑战 6 关，每关固定出现 6 种变异体和一位变异首领。图鉴可定位关卡。想一次遇齐 36 种变异体，仍可选择 90 秒变异狩猎。</p>'+
      '<p><b>经典生存</b>　保护论文 120 秒或击败蓝屏死神，胜利后可继续无尽加班。击杀获得内存与经验，升级时选择强化。</p>'+
      '<p><b>病毒招式</b>　红线瞄准论文，橙色标记锁定塔，紫圈预告落点。蓄力时用结束进程、回收或撤销波打断。飞来的小信封可以直接点掉。</p>'+
      '<p><b>塔的进化</b>　点击或拖放下方图标建塔。点击塔升级，3 级可二选一进化。相邻的火绒和加速球可以合成。收入文件夹可抵抗停机。</p>'+
      '<p><b>桌面操作</b>　拖动论文可搬家 2 次。把普通病毒拖进回收站塔或下方回收站图标，每局 5 次。点弹窗右上角 × 可赚额外内存。</p>'+
      '<p><b>复制与框选</b>　点塔后点复制，再点空地可免费复制一次。电脑也可用 Ctrl+C、Ctrl+V。选中结束进程后拖框，初始可清掉 4 个普通病毒。</p>'+
      '<p><b>装机坊</b>　通关和成就奖励电脑币，硬件加成永久有效。系统事件会暂停战斗，选择前可以慢慢考虑。</p>'+
      '<div class="list">'+Object.entries(TOWERS).map(([key,t])=>this.entry(key,t.name+' · '+t.price+' MB',t.info)).join('')+
      this.entry('task','任务管理器 · 空格键','选中病毒结束进程，对首领造成 35% 最大生命伤害。冷却 18 秒。')+
      this.entry('power','强制重启 · R 键','三连解锁。清除全部普通病毒，眩晕首领 4 秒。冷却 45 秒。')+'</div>'+
      '<p>点击左下角「开始」或按 Esc 暂停。右键或 Esc 取消操作，数字键 1～4 选择防御塔。</p>'+
      '<div class="buttons">'+button('codex','病毒图鉴')+button('close','知道了',true)+'</div>','wide')
  }
  entry(key,name,desc){
    return '<div>'+icon(key)+'<div><b>'+name+'</b><p>'+desc+'</p></div></div>'
  }
  codex(selected){
    const p=this.g.progress
    const scroll=selected&&this.screen==='codex'?$('dialog').scrollTop:0
    if(!selected)this.albumBack=this.g.mode==='PAUSED'?'pause-panel':this.screen==='campaign'?'campaign':'close'
    const current=this.g.mode==='PAUSED'&&this.g.stage?.mutant
      ?this.g.boss?.type||this.g.waveData.queue[0]:null
    this.modal('codex',titleBar('bug','病毒图鉴',this.albumBack),
      journalBody(p,selected||current||CATALOG.find(k=>p.kills[k])||'ad',this.albumBack),'wide journal')
    const dialog=$('dialog')
    dialog.scrollTop=scroll
    if(selected||current){
      const card=dialog.querySelector('.dossier')
      if(card){
        const bottom=card.getBoundingClientRect().bottom+(dialog.querySelector('.jumpMutation')?66:12)
        dialog.scrollTop+=Math.max(0,bottom-dialog.getBoundingClientRect().bottom)
      }
    }
  }
  pause(){
    if(this.g.mode!=='PLAYING')return
    this.g.mode='PAUSED';this.resetInput();this.pausePanel()
  }
  pausePanel(){
    const g=this.g
    const extras=g.upgrades.length?'<p class="buffs">已安装　'+g.upgrades.map(u=>u.name).join('、')+'</p>':''
    this.modal('pause',titleBar('pc','开始菜单 · 已暂停','resume'),
      rows([['当前阶段',g.trial?TRIALS[g.trial][0]:g.stage?g.stage.name+' · '+g.waveData.name:g.waveData.name],['拦截病毒',g.kills+' 个'],['内存恢复',g.income.toFixed(1)+' MB / 秒']])+extras+
      '<p class="stock">搬家 ×'+g.moves+'　'+g.stock+'　复制 ×'+g.copies+(g.saved?'　已备份':'')+'</p>'+
      button('codex',icon('bug')+'病毒图鉴 '+(g.progress.count+g.progress.extraCount)+'/'+ALL_ENTRIES.length)+
      '<div class="buttons">'+button('sound',this.audio.muted?'开启音效':'关闭音效')+button('help','玩法说明')+button('full','全屏')+'</div>'+
      (!this.unlocked?button('triple',icon('tv')+$('triple').innerText+' · 解锁强制重启'):'')+
      '<div class="buttons">'+button('back-menu','返回桌面')+button('resume','继续游戏',true)+'</div>')
  }
  resume(){
    if(this.g.mode!=='PAUSED')return
    this.close();this.g.mode='PLAYING'
  }
  eventPanel(){
    const g=this.g,[name,desc,img,a,b]=INCIDENTS[g.event]
    const hint=g.event==='patch'?'<p>连续拒绝次数　'+g.progress.refused+' / 3</p>':''
    const ad=g.event==='advert'
    this.modal('event',titleBar(img,ad?'幸运抽奖 · 广告':'桌面事件 · 游戏已暂停',ad?'incident-2':''),
      '<div class="summary">'+icon(img)+'<div><h2>'+name+'</h2><p>'+desc+'</p></div></div>'+hint+
      button('incident-0',a,true)+button('incident-1',b),'incident')
  }
  level(){
    const g=this.g
    this.modal('level',titleBar('safe','系统更新提示',''),
      '<h2>升级至 Lv.'+g.level+'</h2><p>已暂停防守，请选择一项强化。</p>'+
      '<div class="choices">'+g.choices.map((u,i)=>'<button data-action="choose-'+i+'" class="classic">'+icon(u.icon)+'<span><b>'+u.name+'</b><small>'+u.info+'</small></span><em>›</em></button>').join('')+'</div>')
  }
  result(){
    const g=this.g,win=g.mode==='WIN',elapsed=Math.floor(g.time+1e-8)
    kv('best',Math.max(kv('best'),g.kills))
    kv('total',kv('total')+g.kills-(g.endless?this.savedKills:0))
    if(win){kv('wins',kv('wins')+1);this.savedKills=g.kills}
    if(g.endless){
      const score={time:Math.floor(g.overtime),kills:g.kills}
      kv('longest',Math.max(kv('longest'),score.time))
      rankings(score)
    }
    const rank=g.endless?'加班钉子户':elapsed<32?'大一新生':elapsed<65?'临时抱佛脚':elapsed<105?'延期毕业预备役':'差一点就毕业了'
    const title=win?'毕业论文_绝对最终版.docx 已安全保存！':g.endless?':( 加班结束':':( 你的论文寄了'
    const lines=win?[['通关时间',formatTime(elapsed)],['论文完整度',g.integrity+'%'],['拦截病毒',g.kills+' 个'],['系统评级',g.integrity===100?'完美答辩':'顺利毕业']]:
      [['致命死因',g.cause],[g.endless?'加班时间':'存活时间',formatTime(g.endless?g.overtime:elapsed)],['拦截病毒',g.kills+' 个'],['系统评级',rank]]
    if(g.trial){
      const [name,img]=TRIALS[g.trial],heading=name+(win?' · 挑战成功':' · 挑战失败')
      this.resultData={win,title:heading,lines}
      this.modal('result',titleBar(img,'挑战模式','menu'),'<div class="result-title">'+icon(img)+'<h2>'+heading+'</h2></div>'+rows(lines)+this.loot()+
        '<div class="buttons">'+button('trials','换挑战')+button('save','保存战绩')+button('trialRetry','再来一局',true)+'</div><div id="saved"></div>',win?'win':'loss')
      return
    }
    if(g.stage){
      const mutant=!!g.stage.mutant,list=mutant?MUTANT_STAGES:STAGES,slot=mutant?'mutantMission':'mission'
      const next=win&&g.index<list.length-1
      if(next)this[slot]=g.index+1
      const heading=g.stage.name+(win?' · 通关':' · 防守失败')
      const marks='★'.repeat(g.stars)+'☆'.repeat(3-g.stars)
      const stats=[[win?'通关评价':'致命死因',win?marks:g.cause],['战斗波次',(g.wave+1)+' / '+g.waves.length],
        ['剩余完整度',g.integrity+'%'],['拦截病毒',g.kills+' 个 · '+formatTime(elapsed)]]
      this.resultData={win,title:heading,lines:stats}
      this.modal('result',titleBar(win?'safe':'boss',g.stage.rush?'首领连战':(mutant?'变异挑战':'战役')+' · 第 '+(g.index+1)+' 关','menu'),
        '<div class="result-title">'+icon(g.stage.boss)+'<h2>'+heading+'</h2></div>'+rows(stats)+this.loot()+
        (next?button('next','下一关 · '+list[g.index+1].name,true):win&&!mutant&&g.progress.full&&!g.stage.rush?button('rush','挑战首领连战',true):'')+
        '<div class="buttons">'+button(mutant?'mutants':'campaign','选关')+button('save','保存战绩')+button('retry','再战本关',!next)+'</div><div id="saved"></div>',win?'win':'loss')
      return
    }
    this.resultData={win,title,lines}
    this.modal('result',titleBar(win?'paper':'boss',win?'Microsoft Word · 保存成功':'系统错误','menu'),
      '<div class="result-title">'+(win?icon('mascot'):'')+'<h2>'+title.replace(' 已安全','<br>已安全')+'</h2></div>'+rows(lines)+this.loot()+
      (win?button('endless','继续挑战无尽加班模式',true):'')+
      '<div class="buttons">'+button('menu','返回桌面')+button('save','保存战绩')+button('play','再来一局',!win)+'</div><div id="saved"></div>',win?'win':'loss')
  }
  loot(){
    const p=this.g.progress,items=this.g.newEntries
    const badges=this.g.newAwards.map(k=>AWARDS[k][1]).join('、')
    const reward='<div class="loot">'+icon('miner')+'<b>电脑币 +'+this.g.earned+'　余额 '+p.coins+'</b></div>'+(this.g.firstBonus?'<p class="stock">含变异关卡首通奖励 +'+this.g.firstBonus+' 币</p>':'')+(badges?'<p class="stock">新成就 · '+badges+'</p>':'')
    if(!items.length)return reward
    return reward+'<div class="loot">'+items.slice(0,6).map(k=>icon(k)).join('')+'<b>'+(p.full&&items.some(k=>CATALOG.includes(k))?'基础图鉴集齐！已解锁首领连战':'新收录 '+items.length+' 种 · 图鉴 '+(p.count+p.extraCount)+'/'+ALL_ENTRIES.length)+'</b></div>'
  }
  save(){
    const src=resultImage(this.resultData)
    const link=document.createElement('a')
    link.download='守卫我的电脑桌面-'+Date.now()+'.png';link.href=src
    document.body.append(link);link.click();link.remove()
    $('saved').innerHTML='<p>如未自动下载，可长按或右键保存下图。</p><img alt="本局战绩" src="'+src+'">'
    $('saved').scrollIntoView({block:'nearest'})
  }
  key(e) {
    if(e.repeat)return
    const g=this.g
    if(e.key==='Escape'){
      if(g.mode==='EVOLVE'){this.exitEvolution();return}
      if(g.mode==='PLAYING'){
        if(this.selection||this.focused)this.resetInput()
        else this.pause()
      }else if(g.mode==='PAUSED')this.resume()
      else if(g.mode==='MENU'){this.close();$('startMenu').hidden=true}
      return
    }
    if(g.mode!=='PLAYING'||g.blackout>0)return
    if((e.ctrlKey||e.metaKey)&&['KeyC','KeyV'].includes(e.code)){
      if(e.code==='KeyC'&&this.focused){e.preventDefault();this.copyTower()}
      else if(e.code==='KeyV'&&this.clip){
        e.preventDefault()
        if(this.selection==='paste'&&g.paste(this.clip,this.preview)){this.clip=null;this.resetInput()}
        else this.pasteMode()
      }
      return
    }
    if(e.altKey||e.ctrlKey||e.metaKey)return
    const which={Space:'task',KeyR:'power',Digit1:'shield',Digit2:'ball',Digit3:'undo',Digit4:'bin'}[e.code]
    if(which){e.preventDefault();this.audio.unlock();this.tool(which)}
  }
  point(e){
    const rect=$('board').getBoundingClientRect()
    return {x:(e.clientX-rect.left)*450/rect.width,y:(e.clientY-rect.top)*800/rect.height}
  }
  toCell(e){const p=this.point(e);return cellAt(p.x,p.y)}
  copyTower(){
    if(!this.focused||!this.g.copies){this.toast('本局复制次数已用完');return}
    this.clip=this.focused;this.pasteMode()
  }
  pasteMode(){
    if(!this.clip||!this.g.towers.includes(this.clip)||!this.g.copies)return
    this.resetInput();this.selection='paste';this.preview=null
  }
  evolution(){
    const g=this.g,t=this.focused
    if(!t||!g.towers.includes(t)||g.mode!=='PLAYING')return
    g.mode='EVOLVE';this.partner=g.partner(t)
    const option=(k,name,desc,cost,img)=>'<button data-action="evolve-'+k+'" class="classic" '+(g.ram<cost?'disabled':'')+'>'+icon(img)+'<span><b>'+name+'</b><small>'+desc+'</small></span><strong>'+cost+' MB</strong></button>'
    const partner=this.partner
    const direction=partner?'第 '+(partner.row+1)+' 行第 '+(partner.col+1)+' 列':''
    const choices=!t.path&&t.level>=3?BRANCHES[t.type].map(([k,n,d])=>option(k,n,d,DESKTOP.evolveCost,t.type)).join(''):''
    const fusion=partner?option('fusion','超级安全卫士','消耗'+direction+'的邻塔，合成 3 级追踪减速塔。',DESKTOP.fuseCost,'safe'):''
    const folder=!t.folder?option('folder','收入文件夹','免疫停机，伤害提升 15%。',DESKTOP.folderCost,'folder'):''
    const info=t.path?'已完成进化。':(t.level<3?'升至 3 级可选择进化方向。':'进化后无法再次分支。')+(['shield','ball'].includes(t.type)?'相邻的火绒和加速球可合成。':'')
    this.modal('evolution',titleBar(t.type,'塔管理 · 战斗已暂停','return-panel'),
      '<h2>'+this.towerName(t)+'　Lv.'+t.level+'</h2><p>'+info+'</p><p class="stock">可用内存 '+Math.floor(g.ram)+' MB</p>'+
      '<div class="choices">'+choices+fusion+folder+'</div>'+button('return-panel','返回战斗'),'evolution')
  }
  exitEvolution(){
    if(this.g.mode!=='EVOLVE')return
    this.g.mode='PLAYING';this.close();this.resetInput()
  }
  towerName(t){
    if(t.path==='fusion')return '超级安全卫士'
    return BRANCHES[t.type].find(v=>v[0]===t.path)?.[1]||TOWERS[t.type].name
  }
  down(e) {
    const g=this.g
    if(g.blackout>0||this.drag)return
    const tool=e.target.closest('[data-tool]')?.dataset.tool
    if(tool){
      const same=this.selection===tool
      this.tool(tool,true)
      if(this.selection===tool)this.drag={id:e.pointerId,tool,same}
    }else if(e.target===$('board')){
      if(this.focused){this.resetInput();return}
      const start=this.point(e)
      const closeAd=!this.selection&&g.enemies.findLast(t=>t.kind==='ad'&&t.hp>0&&distance(start,t.closePoint)<14)
      const doc=!closeAd&&!this.selection&&g.docs.find(p=>distance(p,start)<37)
      const enemy=closeAd||!this.selection&&!doc&&g.enemies.filter(t=>!t.big&&t.hp>0&&distance(start,t)<(t.kind==='ad'?55:25)).sort((a,b)=>distance(a,start)-distance(b,start))[0]
      this.drag={id:e.pointerId,board:true,start,point:start,doc,enemy,closeAd}
      this.preview=this.toCell(e)
    }
  }
  move(e){
    if(this.g.mode!=='PLAYING')return
    if(this.drag&&e.pointerId!==this.drag.id)return
    if(this.drag?.board){
      this.drag.point=this.point(e)
      if(distance(this.drag.start,this.drag.point)>10)this.drag.moved=true
    }
    if(this.drag?.doc||TOWERS[this.selection]||this.selection==='paste')this.preview=this.toCell(e)
  }
  up(e){
    if(!this.drag||e.pointerId!==this.drag.id)return
    const drag=this.drag;this.drag=null
    const g=this.g,cell=this.toCell(e),pos=this.point(e)
    if(g.mode!=='PLAYING')return
    if(drag.board&&distance(drag.start,pos)>10)drag.moved=true
    if(!drag.doc||drag.moved)g.taps=0
    if(drag.board&&!drag.moved&&!this.selection){
      if(drag.closeAd){g.closeAd(drag.closeAd);return}
      if(g.intercept(drag.start))return
    }
    if(drag.enemy&&drag.moved){
      const dock=document.querySelector('[data-tool=bin]').getBoundingClientRect()
      const drop=e.clientX>=dock.left-4&&e.clientX<=dock.right+4&&e.clientY>=dock.top-6&&e.clientY<=dock.bottom+4
      if(drop||g.at(cell)?.type==='bin'){
        if(!g.discard(drag.enemy))this.toast(g.recycles?'目标已消失':'本局手动回收次数已用完')
      }else this.toast('拖到回收站塔或任务栏的回收站')
      return
    }
    if(drag.doc){
      if(drag.moved){
        if(!g.moveDoc(drag.doc,cell))this.toast(g.moves?'请移到非边缘的空白格':'本局搬家次数已用完')
        else this.toast('论文已移动，剩余 '+g.moves+' 次')
      }else{
        g.tapDoc(drag.doc)
        this.toast(g.taps===10?'别点了，Word 要崩了！':'拖动论文可搬家 · 剩余 '+g.moves+' 次')
      }
      return
    }
    if(this.selection==='task'&&drag.board&&drag.moved){
      if(g.boxKill(drag.start,pos))this.resetInput()
      else this.toast('请框选普通病毒，首领需要单击')
      return
    }
    if(!cell){
      if((drag.same||drag.board)&&!e.target.closest('#context'))this.resetInput()
      return
    }
    if(this.selection==='task'){
      const target=g.enemies.filter(t=>t.hp>0&&distance(pos,t)<(t.big?60:43)).sort((a,b)=>distance(a,pos)-distance(b,pos))[0]
      if(g.terminate(target))this.resetInput()
      else this.toast('点击病毒，或拖框批量结束进程')
    }else if(this.selection==='paste'){
      if(g.paste(this.clip,cell)){this.clip=null;this.resetInput()}
      else this.toast('请选择空白格')
    }else if(TOWERS[this.selection]){
      if(g.place(this.selection,cell))this.resetInput()
      else this.toast('这里无法放置，请选择空白格')
    }else if(drag.board){
      const t=drag.enemy
      const tower=g.at(cell)
      if(tower)this.towerPanel(tower)
      else if(t)this.toast('拖到回收站即可清除 · '+g.stock)
    }
  }
  tool(type,fromPointer=false){
    const g=this.g,same=this.selection===type
    this.resetInput()
    if(same&&!fromPointer)return
    if(type==='power'){
      if(!this.unlocked){
        this.pause()
        this.modal('unlock',titleBar('lock','解锁强制重启','resume'),
          '<p>一键三连后可使用强制重启，清除所有普通病毒并眩晕首领 4 秒。冷却 45 秒。</p><div class="buttons">'+button('resume','返回')+button('triple',$('triple').innerText,true)+'</div>')
      }else if(!g.restartPower())this.toast('重启冷却中，还需 '+Math.ceil(g.powerCd)+' 秒')
      return
    }
    if(type==='task'&&g.taskCd>0){this.toast('任务管理器冷却中');return}
    if(TOWERS[type]&&!g.allowed.includes(type)){this.toast('本次挑战禁用这座塔');return}
    if(TOWERS[type]&&TOWERS[type].price>g.ram){this.toast('还差 '+(TOWERS[type].price-Math.floor(g.ram))+' MB 内存');return}
    this.audio.play('click')
    this.selection=type
    this.preview=cellAt(125,399)
  }
  resetInput(){
    this.focused=this.drag=this.selection=this.preview=null
    $('context').hidden=true
  }
  towerPanel(t){
    this.focused=t
    const ctx=$('context'),stats=t.stats(this.g.mod),max=t.level>=RULES.maxLevel
    ctx.innerHTML=titleBar(t.type,this.towerName(t)+'　Lv.'+t.level+(t.folder?' · 已保护':''),'cancel')+
      '<div class="tower-data">伤害 '+Number(stats.damage.toFixed(1))+'　射程 '+Math.round(stats.range)+'　间隔 '+stats.period.toFixed(2)+' 秒</div>'+
      '<div class="buttons">'+button('upgrade',max?'已满级':'升级 '+t.upgradeCost+' MB',true,max)+button('sell','卸载 +'+t.refund+' MB')+'</div>'+
      '<div class="buttons">'+button('enhance','进化 / 合成',max||!!this.g.partner(t),!!t.path&&!!t.folder)+button('copy','复制 ×'+this.g.copies,false,!this.g.copies)+'</div>'
    ctx.style.left=clamp(t.x-147,5,151)+'px'
    ctx.style.top='calc(var(--pad) + '+(t.y>300?t.y-210:t.y+33)+'px)'
    ctx.hidden=false;paintIcons(ctx)
  }
  sync(){
    const mode=this.g.mode
    if(this.lastMode!==mode){
      this.lastMode=mode
      if(['LEVEL_UP','WIN','LOSE','EVENT'].includes(mode)){
        this.resetInput();$('toast').hidden=true
        if(mode==='LEVEL_UP')this.level()
        else if(mode==='EVENT')this.eventPanel()
        else this.result()
      }
    }
    if(mode!=='MENU')this.hud()
  }
  threatHint(){
    const g=this.g
    if(g.incoming.length)return '邮件来袭 · 点击小信封拦截'
    const t=g.enemies.find(e=>e.cast&&e.hp>0&&e.stun<=0&&e.cast.spec.target==='paper')||
      g.enemies.find(e=>e.cast&&e.hp>0&&e.stun<=0)
    if(!t)return ''
    const skill=TACTICS[t.kind]
    let action=skill.counter
    if(VIRUSES[t.type].line==='heavy'&&t.armor)action='破盾打断'
    else if(t.kind==='wiper'&&!g.moves)action='结束进程'
    else if(t.kind==='phish')action='击败可追回内存'
    else if(t.kind==='spam')action='点掉飞来的小信封'
    else if(g.trial==='hands'&&t.kind!=='ad')action='拖入回收站'
    return skill.name+' · '+action
  }
  hud(){
    const g=this.g
    function set(id,text){const el=$(id);if(el.textContent!==text)el.textContent=text}
    const resting=g.rest&&!g.enemies.length&&!g.incoming.length
    set('name-time',g.stage?(resting?'整备时间':'战斗波次'):g.endless?'加班时间':'剩余时间')
    set('num-time',g.stage?(resting?Math.ceil(g.rest)+'s':(g.wave+1)+' / '+g.waves.length):formatTime(g.endless?g.overtime:Math.ceil(g.duration-g.time-1e-8)))
    $('speed').hidden=!g.stage;set('speed',g.speed+'×')
    set('num-ram',Math.floor(g.ram)+' MB');set('num-hp',g.docs.length===2?g.hp+' | '+g.secondHP:g.maxHP===100?g.hp+'%':g.hp+'/'+g.maxHP)
    $('num-hp').classList.toggle('danger',g.integrity<35)
    $('num-hp').classList.toggle('tinyHP',g.docs.length===2||g.maxHP>100)
    set('level','Lv.'+g.level)
    set('xpText',g.xp+' / '+g.need+' XP');$('fill').style.width=Math.min(100,g.xp/g.need*100)+'%'
    set('stage',g.trial?TRIALS[g.trial][0]:g.stage?g.stage.name:g.waveData.name)
    $('blackout').hidden=g.blackout<=0
    for(const el of this.toolButtons){
      const k=el.dataset.tool,t=TOWERS[k],cd=k==='task'?g.taskCd:g.powerCd
      el.classList.toggle('selected',this.selection===k)
      el.classList.toggle('unavailable',t?g.ram<t.price||!g.allowed.includes(k):cd>0)
      el.classList.toggle('dropTarget',k==='bin'&&!!this.drag?.enemy&&!!this.drag.moved)
      if(t){
        const txt=g.allowed.includes(k)?t.price+' MB':k==='bin'?'拖入':'禁用'
        if(el.lastElementChild.textContent!==txt)el.lastElementChild.textContent=txt
      }
      if(!t){
        const text=k==='power'&&!this.unlocked?'未解锁':cd>0?Math.ceil(cd)+'s':k==='task'?'空格':'R'
        const b=el.querySelector('b')
        if(text!==b.textContent)b.textContent=text
        if(k==='power'){
          const elIcon=el.querySelector('canvas'),name=this.unlocked?'power':'lock'
          if(elIcon.dataset.icon!==name){elIcon.dataset.icon=name;paintIcons(el)}
        }
      }
    }
    const warning=this.threatHint()
    let hint=''
    if(this.selection==='task')hint='结束进程 · 点选目标或框选最多 '+g.boxLimit+' 个普通病毒'
    else if(this.selection==='paste')hint='点击空地粘贴 · 本局仅一次，副本售价为零'
    else if(this.drag?.doc)hint='拖至空白格移动论文 · 剩余 '+g.moves+' 次'
    else if(this.drag?.enemy)hint='拖至回收站 · '+g.stock
    else if(warning&&!this.selection)hint=warning
    else if(g.trial==='hands')hint='拖动病毒到下方回收站，或使用结束进程'
    else if(TOWERS[this.selection])hint=TOWERS[this.selection].name+' · 点空地部署，再点图标取消'
    else if(!g.towers.length&&g.time<15)hint='点击或拖动下方图标，部署第一座防御塔'
    else if(g.towers.length&&g.time<6)hint='拖动论文可搬家，拖病毒至回收站可清除'
    else if(g.heat>0)hint='超频中 · 剩余 '+Math.ceil(g.heat)+' 秒'
    set('intercepts','已拦截 '+g.kills+' 个')
    set('infoLine',hint||('搬家 ×'+g.moves+'　'+g.stock+'　复制 ×'+g.copies+'　 |　点击塔进化'))
    $('hint').hidden=!hint
    set('hint',hint)
  }
}
