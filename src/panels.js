import {STAGES,MUTANT_STAGES,MUTANTS,MUTANT_BOSSES,MUTANT_BONUS,RUSH,CATALOG,TACTICS,PLUGINS,VIRUSES,EXTRAS,ALL_ENTRIES,AWARDS,TRIALS,PARTS,PRICES,rarity,goldGoal} from './config.js'

const tileIcon=key=>'<canvas data-icon="'+key+'"></canvas>'
const starLine=value=>'<span class="medals" aria-label="'+value+' 星">'+'★'.repeat(value)+'<i>'+'★'.repeat(3-value)+'</i></span>'
const positionOf=id=>{
  const hints=[]
  for(const [n,s] of STAGES.entries()){
    const wave=s.waves.findIndex(row=>row.split(' ').includes(id))
    if(s.boss===id)hints.push('第 '+(n+1)+' 关第 '+s.waves.length+' 波')
    else if(wave>=0)hints.push('第 '+(n+1)+' 关第 '+(wave+1)+' 波')
  }
  return hints[0]
}
export function missionBody(progress,index,plugin,mutant=false){
  const list=mutant?MUTANT_STAGES:STAGES, record=mutant?progress.mutantStars:progress.stars
  const stage=list[index]||RUSH, open=progress.unlocked(index,mutant)
  const total=list.length, rush=stage.rush
  const cleared=mutant?progress.mutantCleared:progress.cleared
  const stars=mutant?record.reduce((a,b)=>a+b,0):progress.totalStars
  const side=mutant?`<button class="classic" data-action="trials">挑战菜单</button>`:`<button class="classic" data-action="codex">${tileIcon('bug')}图鉴</button>`
  const label=rush?'首领连战':'挑战第 '+(index+1)+' 关'
  const preview=mutant?`
    <div class="mutationInfo">
      <div><b>本关变异体</b><span>点图标查图鉴　已收录 ${stage.roster.filter(id=>progress.kills[id]).length}/6</span></div>
      <div class="lineup">${stage.roster.map(id=>`<button data-action="inspect-${id}" title="${VIRUSES[id].name}" aria-label="${VIRUSES[id].name}">${tileIcon(id)}${progress.kills[id]?'<i>✓</i>':''}</button>`).join('')}</div>
      <small>${stage.families.map(k=>VIRUSES[k].name).join(' · ')}</small>
    </div>`:`
    <button class="rush" data-action="stage-${total}" aria-pressed="${!!rush}">${tileIcon(progress.full?'safe':'lock')}<b>首领连战</b><span>${progress.full?'已解锁 · 6 连战':'基础图鉴 '+progress.count+'/'+CATALOG.length+' 解锁'}</span>${progress.stars[total]?starLine(progress.stars[total]):''}</button>`
  return `<div class="missionHead"><h2>${mutant?'变异关卡':'选择关卡'}</h2><span>已通关 ${cleared}/${total}　<b>★ ${stars}/${total*3}</b></span></div>
    <div class="stageGrid">${list.map((s,i)=>{
      const locked=!progress.unlocked(i,mutant)
      return `<button class="missionTile ${locked?'locked':''}" data-action="stage-${i}" aria-pressed="${i===index}">
        ${tileIcon(s.boss)}<div><b>${i+1}. ${s.name}</b><small>${s.waves.length} 波 · ${VIRUSES[s.boss].name}</small>
        ${locked?'<span class="gate">'+tileIcon('lock')+'未解锁</span>':record[i]?starLine(record[i]):'<span class="ready">可挑战</span>'}</div>
      </button>`
    }).join('')}</div>
    ${preview}
    <div class="missionNote"><b>${stage.name} · ${stage.waves.length} 波</b>　${stage.tip}</div>
    <h3>选择开局插件${mutant?'<span>初始 '+(stage.ram+progress.parts.ram*20+(plugin===0?PLUGINS[0].bonus:0))+' MB</span>':''}</h3>
    <div class="plugins">${PLUGINS.map((p,i)=>`<button data-action="plugin-${i}" aria-pressed="${i===plugin}">${tileIcon(p.icon)}<b>${p.name}</b><small>${p.info}</small></button>`).join('')}</div>
    <p class="starInfo">${mutant?'清空全部波次通关 · '+(record[index]?'首通奖励已领取':'首次通关额外获得 '+MUTANT_BONUS+' 电脑币'):'通关获 1 星，剩余完整度 ≥ 70% 获 2 星，全程无伤获 3 星。'}</p>
    <div class="buttons">${side}
    <button class="classic primary" data-action="launch" ${open?'':'disabled'}>${open?'<i class="play"></i>'+label:rush?'需集齐基础图鉴':'请先通过第 '+index+' 关'}</button></div>`
}

const lore=[
  '听见鼠标声就喊你中奖了。','从一次「全部安装」中诞生。','最后的 1% 已经跑了三年。','总在交稿前一刻出现。','每封都写着「最后通知」。','它把通讯录当作家谱。',
  '藏在一份免费的论文模板里。','自己颁发了安全证书。','以为半透明就不会被看到。','把你的首页改成它的自拍。','最喜欢在邮箱旁边垂钓。','每次循环都多写一条批注。',
  '拿论文的算力给自己买风扇。','自称校园网最热心的中转站。','根须在旧主板里盘了三圈。','把钥匙藏进了付费页面。','连撤回记录也想一起抹掉。','总能塞下最后一个文件。',
  '用未读邮件筑起了巢穴。','冲锋前会弹出安装协议。','只在断网时露脸。','机房里最怕断电的家伙。','连自己的名字也加了密。','收藏了每一次忘记保存的叹息。'
]
export function journalBody(p,selected,back){
  const extra=EXTRAS.includes(selected),keys=extra?EXTRAS:CATALOG
  const count=extra?p.extraCount:p.count,total=keys.length,entry=VIRUSES[selected]
  const known=p.kills[selected]>0,seen=p.seen.has(selected)
  const image=k=>`<button class="${p.kills[k]?'found':p.seen.has(k)?'seen':'unknown'} ${p.kills[k]>=goldGoal(k)?'gilded':''}" data-action="entry-${k}" aria-label="${p.seen.has(k)?VIRUSES[k].name:'待发现'}" aria-pressed="${selected===k}">
      ${tileIcon(k)}${p.kills[k]?'<i>✓</i>':p.seen.has(k)?'<em>!</em>':'<b>?</b>'}</button>`
  const group=(ids,name)=>'<div class="groupTitle">'+name+'<span>'+ids.filter(k=>p.kills[k]).length+' / '+ids.length+'</span></div><div class="species">'+ids.map(image).join('')+'</div>'
  const mission=MUTANT_STAGES.findIndex(s=>s.boss===selected||s.roster.includes(selected))
  const where=selected==='adminBoss'?'连续拒绝更新三次':extra?'变异第 '+(mission+1)+' 关':positionOf(selected)
  const jump=mission>=0&&back!=='pause-panel'?`<button class="jumpMutation" data-action="route-${mission}">${tileIcon(MUTANT_STAGES[mission].boss)}前往变异第 ${mission+1} 关 · ${MUTANT_STAGES[mission].name} ›</button>`:''
  const story=selected==='adminBoss'?'他终于失去了耐心。':lore[CATALOG.indexOf(entry.base||selected)]
  const tactic=TACTICS[entry.base||selected]
  const counter=tactic?.counter||'任务管理器'
  return `<div class="missionHead"><h2>病毒档案</h2><b>${p.count+p.extraCount} / ${ALL_ENTRIES.length}</b></div>
    <div class="albumTabs"><button data-action="entry-ad" aria-pressed="${!extra}">基础 ${p.count}/24</button><button data-action="entry-swift_ad" aria-pressed="${extra}">变异与隐藏 ${p.extraCount}/${EXTRAS.length}</button></div>
    <div class="albumTrack"><div style="width:${count/total*100}%"></div></div>
    <p class="albumTip">${extra?'变异狩猎可遇到 36 种变异体，6 位变异首领只在变异关卡出现。':p.full?'已解锁首领连战！重复击败同种敌人可获得金色卡片。':'击败后点亮图标，集齐基础 24 种解锁首领连战。'}</p>
    ${extra?group(MUTANTS,'变异体')+group(MUTANT_BOSSES,'变异首领')+group(['adminBoss'],'隐藏首领'):group(keys.slice(0,18),'普通病毒')+group(keys.slice(18),'首领')}
    <div class="dossier ${p.kills[selected]>=goldGoal(selected)?'gilded':''}">
      <div class="speciesCard ${!seen?'mystery':''}">
        ${tileIcon(selected)}<div><b>No.${String(ALL_ENTRIES.indexOf(selected)+1).padStart(2,'0')}　${seen?entry.name:'未知'+(entry.boss?'首领':'病毒')}</b>
        <small>${known?rarity(selected)+' · 击败 '+p.kills[selected]+' 次':seen?'已遭遇 · 尚未击败':'尚未遭遇'}　${where}</small></div>
      </div>
      ${seen?'<div class="traits">基础生命 '+entry.hp+'　伤害 '+entry.hit+(entry.boss?'/秒':'')+'　掉落 '+entry.ram+' MB</div><p><b>'+(tactic?.name||entry.skill)+'</b>　'+entry.info+'</p>':'<p>在对应关卡遭遇后可查看资料。首次击败会自动收录。</p>'}
      ${known?'<small>'+story+'</small><p><b>推荐 · '+counter+'</b>　'+(p.kills[selected]>=goldGoal(selected)?'★ 金卡已解锁':'金卡进度 '+p.kills[selected]+'/'+goldGoal(selected))+'</p>':''}
    </div>
    ${jump}
    <div class="buttons"><button class="classic" data-action="help">玩法说明</button><button class="classic primary" data-action="${back}">${back==='mutants'?'返回变异关卡':back==='campaign'?'返回战役':back==='pause-panel'?'返回暂停菜单':'返回桌面'}</button></div>`
}

export function challengeBody(p,key){
  const [name,,duration,desc]=TRIALS[key]
  return `<div class="missionHead"><h2>选择挑战</h2><b>已通过 ${p.trials.size} / 9</b></div>
    <button class="mutationLink" data-action="mutants">${tileIcon('apex_queen')}<div><b>变异关卡</b><small>36 种变异体 · 6 位专属首领</small></div><strong>${p.mutantCleared}/${MUTANT_STAGES.length}　›</strong></button>
    <div class="trialGrid">${Object.entries(TRIALS).map(([id,[n,icon,time]])=>`<button data-action="trial-${id}" aria-pressed="${id===key}">${tileIcon(icon)}<strong>${n}</strong><small>${p.trials.has(id)?'✓ 已通关':time+' 秒'}</small></button>`).join('')}</div>
    <div class="missionNote"><b>${name} · ${duration} 秒</b><p>${desc}</p></div>
    <div class="buttons"><button class="classic" data-action="close">返回桌面</button><button class="classic primary" data-action="trialGo"><i class="play"></i>开始挑战</button></div>`
}

export function workshopBody(p){
  const rig=p.rig>=12?'电竞工作站':p.rig>=6?'双核主机':'经典台式机'
  return `<div class="machine">${tileIcon('pc')}<div><h2>${rig}</h2><span>硬件等级 ${p.rig} / 18</span></div><b>${tileIcon('miner')}${p.coins} 币</b></div>
    <p class="albumTip">通过关卡和解锁成就赚电脑币。每级加成从下一局生效。</p>
    <div class="parts">${PARTS.map(([id,name,icon,desc])=>{
      const n=p.parts[id],cost=PRICES[n]
      return `<div>${tileIcon(icon)}<div><b>${name} <span>${'▰'.repeat(n)}<i>${'▰'.repeat(3-n)}</i></span></b><small>每级${desc}</small></div>
      <button class="classic" data-action="buy-${id}" ${!cost||cost>p.coins?'disabled':''}>${cost?cost+' 币':'已满级'}</button></div>`
    }).join('')}</div>
    <h3>桌面主题</h3><div class="albumTabs">${[['day','经典',0],['twilight','晚霞',6],['night','星夜',12]].map(([id,n,min])=>`<button data-action="theme-${id}" ${p.rig<min?'disabled':''} aria-pressed="${p.theme===id}">${n}${p.rig<min?' Lv.'+min:''}</button>`).join('')}</div>
    <div class="buttons"><button class="classic primary" data-action="close">完成</button></div>`
}

export function trophyBody(p){
  return `<div class="missionHead"><h2>我的成就</h2><b>${p.badges.size} / ${Object.keys(AWARDS).length}</b></div><p class="albumTip">首次解锁每项成就，自动获得 15 电脑币。</p>
  <div class="badges">${Object.entries(AWARDS).map(([k,[i,name,desc]])=>`<div class="${p.badges.has(k)?'earned':''}">${tileIcon(i)}<div><b>${p.badges.has(k)?'✓ ':''}${name}</b><small>${desc}</small></div></div>`).join('')}</div>
  <div class="buttons"><button class="classic" data-action="workshop">升级硬件</button><button class="classic primary" data-action="close">返回桌面</button></div>`
}
