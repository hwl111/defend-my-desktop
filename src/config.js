export const RULES={
  duration:120, hp:100, ram:150, income:8, xp:[30,70,120,190,280,400], xpGrowth:1.43,
  width:450,height:800, fieldTop:74, cell:50, cols:9, rows:13, centerX:225,centerY:399, hitRadius:31,
  maxLevel:3, upgradeRate:1.5, refund:.7, rangePerLevel:1.08, projectileSpeed:445,
  task:{cooldown:18, bossHit:.35, splashRadius:90,minCooldown:3},
  power:{cooldown:45, outage:.4, stun:4},
  endless:{baseInterval:.93, minInterval:.36, intervalDecay:.0035, hpGrowth:.028,speedGrowth:.004,maxSpeed:2.5,bossPeriod:35}
}
export const TOWERS={
  shield:{name:'火绒弹窗拦截',short:'火绒',price:60,range:140,period:.6,damage:15,adBoost:1.5,
    info:'发射追踪盾牌，对弹窗造成 1.5 倍伤害。'},
  ball:{name:'360 加速球',short:'加速球',price:80,range:120,period:1.5,damage:8,slow:.45,duration:2,
    info:'脉冲使范围内的病毒减速 45%，持续 2 秒。'},
  undo:{name:'Ctrl + Z',short:'撤销',price:110,range:130,period:2.2,damage:20,push:45,arc:2.2,
    info:'释放扇形撤销波，击退 45 像素。对首领效果减半。'},
  bin:{name:'回收站',short:'回收站',price:130,range:95,period:.5,damage:12,bonus:5,pull:10,
    info:'持续吸附并伤害周围病毒，击杀额外获得 5 MB。'}
}
export const VIRUSES={
  ad:{name:'弹窗广告',hp:35,speed:48,hit:8,ram:12,xp:6,info:'扑到附近塔上挡住它 1.6 秒。点右上角 × 立即解除并多赚 20 MB。'},
  bundle:{name:'流氓软件全家桶',hp:120,speed:32,hit:15,ram:25,xp:15,split:2,info:'向两侧弹出广告夹击。提前击破会在原地分裂，拖入回收站可安全清除。'},
  tank:{name:'99% 卡死进度条',hp:260,speed:20,hit:20,ram:35,xp:20,immune:true,info:'为自己和附近同伴加盾，免疫击退并拦截路过的火绒攻击。'},
  update:{name:'自动更新重启',hp:70,speed:75,hit:12,ram:20,xp:12,info:'锁定论文位置后沿红线冲刺。蓄力时可击退打断，也可搬走论文。'},
  spam:{name:'垃圾邮件',hp:29,speed:61,hit:5,ram:9,xp:4,info:'停下连发 3 封邮件，每封造成 1 点伤害。点掉飞信或用撤销波拦截。'},
  worm:{name:'网络蠕虫',hp:64,speed:41,hit:9,ram:14,xp:7,replica:3,info:'第 3 秒从侧面复制一只小蠕虫，标记会预告落点。复制体不会再繁殖。'},
  trojan:{name:'伪装木马',hp:151,speed:31,hit:16,ram:22,xp:12,split:2,child:'spam',info:'沿侧翼绕行后投放两封垃圾邮件。提前击破会原地释放，回收可阻止。'},
  rogue:{name:'假杀毒大师',hp:95,speed:43,hit:12,ram:19,xp:10,armor:45,info:'护盾存在时会短暂诱导火绒优先攻击自己。范围攻击和结束进程能解围。'},
  spy:{name:'间谍软件',hp:88,speed:52,hit:13,ram:16,xp:9,cloak:1.6,info:'入场隐身 1.6 秒，靠近后掩护周围同伴隐身。范围攻击仍然有效。'},
  hijack:{name:'浏览器劫持者',hp:110,speed:44,hit:15,ram:18,xp:10,info:'闪到斜前方绕开火力。看准紫色落点提前布防，击退能打断瞬移。'},
  phish:{name:'钓鱼链接',hp:72,speed:62,hit:10,ram:16,xp:8,info:'远程钩走最多 36 MB。搬走论文可躲开，击败它可追回全部内存。'},
  macro:{name:'宏病毒',hp:130,speed:37,hit:13,ram:19,xp:10,heal:9,info:'每秒自愈 9 点，还会给附近受损同伴群体回血。优先清除它。'},
  miner:{name:'挖矿程序',hp:210,speed:26,hit:16,ram:40,xp:15,drain:4,info:'平时每秒占 4 MB，停下挖矿时连续 3 秒每秒占 12 MB。清理掉落 40 MB。'},
  bot:{name:'僵尸网络节点',hp:105,speed:45,hit:12,ram:20,xp:9,rush:1.8,info:'号令周围同伴集体加速，自己残血时冲刺。用加速球拆散队伍。'},
  rootkit:{name:'深层寄生怪',hp:224,speed:29,hit:18,ram:30,xp:16,immune:true,resist:true,info:'扎根 3 秒，范围内未受保护的塔攻击速度减半。免疫减速和击退。'},
  ransom:{name:'勒索锁',hp:165,speed:38,hit:18,ram:26,xp:14,info:'预先标出一座塔，然后将它锁定 2.4 秒。蓄力时清除它或给塔加文件夹。'},
  wiper:{name:'数据擦除者',hp:245,speed:36,hit:28,ram:34,xp:18,rush:1.55,info:'残血加速，靠近后读条擦除红圈内的论文，伤害 28 点。可搬家避开。'},
  archive:{name:'压缩包怪',hp:195,speed:30,hit:14,ram:28,xp:15,split:3,child:'worm',info:'向前方三个落点投放不会繁殖的小蠕虫。提前击破会原地解压，回收可阻止。'},
  queen:{name:'蠕虫母皇',boss:true,hp:920,speed:12,hit:7,ram:110,xp:60,interval:6,skill:'孵化虫群',
    info:'每 6 秒孵化 3 只小蠕虫。用回收站清理虫群。'},
  knight:{name:'木马骑士',boss:true,hp:1540,speed:11,hit:8,ram:130,xp:70,interval:6,skill:'木马冲锋',
    info:'每 6 秒向前冲锋并放出两封垃圾邮件。用撤销波推回去。'},
  ghost:{name:'幽灵代理',boss:true,hp:1980,speed:14,hit:9,ram:150,xp:80,interval:6,skill:'幽灵潜行',
    info:'每 6 秒隐身 2 秒，火绒无法锁定。范围攻击和任务管理器依然有效。'},
  furnace:{name:'矿场暴君',boss:true,hp:2780,speed:13,hit:10,ram:165,xp:90,interval:5,skill:'算力过载',
    info:'每 5 秒抽走 60 MB 并让最近的塔停机 3 秒。提前铺好防线。'},
  cipher:{name:'加密魔王',boss:true,hp:3380,speed:15,hit:11,ram:185,xp:95,interval:5,skill:'加密护盾',
    info:'每 5 秒重建相当于最大生命 12% 的护盾。有盾时免疫击退，结束进程可穿盾。'},
  boss:{name:'蓝屏死神',boss:true,hp:2040,speed:14,hit:10,ram:200,xp:100,firstCast:2,interval:8,disable:3,targets:2,skill:'驱动报错',
    info:'经典模式第 100 秒登场，2 秒后首次瘫痪两座塔 3 秒，之后每 8 秒一次。战役终局生命翻倍。'}
}
// A regular enemy can perform its signature action once. Mutants use the same
// behavior as their base type. Ranges and speeds are in board coordinates.
export const TACTICS={
  ad:     {name:'弹窗遮挡',target:'tower',range:136,wind:.8,duration:1.6,counter:'点红色 ×'},
  bundle: {name:'捆绑安装',target:'drop',range:172,wind:1,spread:70,counter:'手动回收'},
  tank:   {name:'护盾护航',target:'allies',range:206,wind:.9,radius:155,amount:40,counter:'结束进程'},
  update: {name:'强制冲刺',target:'paper',range:152,wind:1,speed:230,counter:'撤销波'},
  spam:   {name:'邮件齐射',target:'paper',range:184,wind:1.15,damage:1,speed:142,counter:'点击飞信'},
  worm:   {name:'侧向复制',target:'drop',wind:.85,spread:65,counter:'提前拦截'},
  trojan: {name:'侧翼偷渡',target:'flank',range:220,wind:1.5,spread:90,counter:'手动回收'},
  rogue:  {name:'虚假警报',target:'self',range:218,wind:.65,duration:2.6,counter:'范围破盾'},
  spy:    {name:'隐身掩护',target:'allies',range:175,wind:.75,radius:145,duration:1.5,counter:'加速球'},
  hijack: {name:'劫持跳转',target:'blink',range:170,wind:.75,spread:64,counter:'撤销波'},
  phish:  {name:'内存钓钩',target:'paper',range:190,wind:1.2,amount:36,counter:'击败追回'},
  macro:  {name:'批量修复',target:'allies',range:190,wind:1,radius:170,amount:48,counter:'优先集火'},
  miner:  {name:'满载挖矿',target:'self',range:183,wind:1,duration:3,extraDrain:8,counter:'结束进程'},
  bot:    {name:'集群加速',target:'allies',range:207,wind:.75,radius:175,duration:2.6,rate:1.32,counter:'加速球'},
  rootkit:{name:'寄生区域',target:'field',range:90,wind:1,duration:3,radius:105,rate:.5,counter:'收入文件夹'},
  ransom: {name:'勒索封锁',target:'tower',range:152,wind:1.4,duration:2.4,counter:'收入文件夹'},
  wiper:  {name:'定点擦除',target:'paper',range:118,wind:1.8,radius:45,counter:'拖动论文'},
  archive:{name:'解压投放',target:'drop',range:215,wind:1.45,spread:68,counter:'手动回收'}
}

export const UPGRADES=[
  {id:'memory',icon:'ram',name:'加装 32G 内存条',info:'立即获得 120 MB，自然恢复速度提升 30%。',gain:120,rate:1.3},
  {id:'keyboard',icon:'pc',name:'机械键盘手感',info:'所有防御塔的攻击速度提升 20%。',rate:1.2},
  {id:'heat',icon:'power',name:'物理超频',info:'所有防御塔伤害提升 25%，屏幕边缘发热。',rate:1.25},
  {id:'combo',icon:'undo',name:'快捷键连按',info:'撤销波击退距离提升 40%，冷却缩短 20%。',rate:1.4,period:.8},
  {id:'clean',icon:'ball',name:'深度清理',info:'加速球减速提升至 65%，减速期间每秒额外造成 10 点伤害。',slow:.65,dot:10},
  {id:'save',icon:'paper',name:'Ctrl + S 自动保存',info:'立即恢复 25% 论文完整度，最高恢复至 100%。',amount:25},
  {id:'admin',icon:'task',name:'权限提升 · 以管理员运行',info:'任务管理器冷却减少 5 秒，结束进程时溅射周围病毒。',reduce:5,splash:80},
  {id:'screen',icon:'full',name:'双屏拓展',info:'所有防御塔射程提升 20%。',rate:1.2},
  {id:'shred',icon:'bin',name:'彻底粉碎文件',info:'回收站额外内存奖励翻倍，伤害提升 30%。',bonus:2,rate:1.3}
]
// One group per spawn. Scales apply to newly spawned regular enemies only.
export const WAVES=[
  {at:0,name:'刚开机',interval:2.2,groups:[['ad'],['ad','ad']]},
  {at:25,name:'浏览网页',hpScale:1.03,speedScale:1.01,interval:1.8,groups:[['ad'],['bundle'],['spam'],['bundle'],['phish']]},
  {at:55,name:'赶稿高峰',alert:'小心瞬移 · 留好结束进程',hpScale:1.06,speedScale:1.02,interval:1.4,
    groups:[['tank'],['update'],['update','ad'],['bundle','update'],['hijack','ad']]},
  {at:85,name:'内存告急',alert:'勒索锁来袭 · 文件夹防停机',hpScale:1.08,speedScale:1.03,interval:1,
    groups:[['tank','ad'],['ransom','update'],['hijack','update'],['tank','update'],['bundle','hijack']]},
  {at:100,name:'蓝屏降临',hpScale:1.08,speedScale:1.03,interval:2.4,groups:[['ad'],['update'],['hijack']],boss:true},
  {at:120,name:'无尽加班',hpScale:1.08,speedScale:1.03,groups:[['tank','update'],['bundle','ad'],['update','update'],['tank','ad','bundle'],
    ['worm','trojan','spam'],['spy','phish','hijack'],['macro','rogue'],['rootkit','bot'],['archive','miner'],['wiper','ransom']]}
]
export const AD_TITLES=['恭喜中奖！','是兄弟就来砍我','发现999个漏洞','免费领会员','一刀满级','点击修复','内存不足！']
export const QUIPS=['导师发来微信：这里再改改','Word 未响应！','等等，我还没保存！','救命！明天就要答辩了','撤回！快撤回！','参考文献全乱了……']

// Each row lists the guaranteed spawn types for one wave, cycled in order.
export const STAGES=[
  {name:'收件箱危机',boss:'queen',tint:'#fff9a018',tip:'群体减速能拖住虫群，母皇会不断孵化小蠕虫。',waves:[
    'ad spam','spam worm ad','worm spam spam','ad worm spam worm','spam worm'
  ]},
  {name:'下载陷阱',boss:'knight',tint:'#4cbeff26',tip:'木马破碎后会释放邮件。试试把回收站放在火绒旁边。',waves:[
    'ad bundle','update spam','trojan bundle ad','rogue update','trojan rogue worm update','trojan spam'
  ]},
  {name:'浏览器劫持',boss:'ghost',tint:'#d583ff2e',tip:'隐身目标能躲开火绒，请准备加速球、撤销波或回收站。',waves:[
    'phish ad','spy spam','hijack update','macro phish spy','hijack spy rogue','phish macro hijack spy','spy macro'
  ]},
  {name:'矿场过载',boss:'furnace',tint:'#ffa13b38',tip:'挖矿程序会占用内存，优先清理它们。深层寄生怪免疫控制。',waves:[
    'bot ad','miner spam','bot tank','rootkit bot','tank miner update','worm miner bot','tank rootkit bot update','miner bot'
  ]},
  {name:'加密风暴',boss:'cipher',tint:'#ff519431',tip:'勒索锁会干扰附近的塔，分散布防，留技能对付数据擦除者。',waves:[
    'spam rogue ad','worm trojan update','archive worm','ransom tank','wiper update','rootkit ransom','wiper phish spy','archive wiper ransom update','ransom wiper'
  ]},
  {name:'蓝屏终局',boss:'boss',tint:'#294ea340',tip:'第 4、7 波有老对手回归。终局的蓝屏死神有双倍生命。',guests:{4:'queen',7:'knight'},waves:[
    'worm spam ad','bundle ad trojan update','macro hijack spy','ad worm','bot rootkit tank','miner phish archive','trojan update','ransom archive wiper','wiper rootkit spy tank','update ransom'
  ]}
]
export const RUSH={name:'首领连战',rush:true,boss:'boss',tint:'#6733b73b',tip:'连续击败六位首领。开局 500 MB，每波之间有 4 秒整备时间。',waves:STAGES.map(()=> '')}
export const PLUGINS=[
  {name:'内存扩展',icon:'ram',info:'开局 +80 MB',bonus:80},
  {name:'快速结束',icon:'task',info:'进程冷却 −5 秒',bonus:5},
  {name:'自动修复',icon:'heart',info:'每波后恢复 6%',bonus:6}
]
export const CAMPAIGN={rest:4,stars:70,bonus:28,rushRam:500,firstCast:1.8,
  hpPerStage:.095,hpPerWave:.04,introHpPerWave:.035,speedPerWave:.002}
export const CATALOG=Object.keys(VIRUSES)
export const BOSSES=CATALOG.filter(id=>VIRUSES[id].boss)
export function makeWaves(stage,index) {
  return stage.waves.map((row,i)=>{
    const last=i===stage.waves.length-1
    const boss=stage.rush?STAGES[i].boss:last?stage.boss:stage.guests?.[i+1]
    if(stage.mutant)return {name:'变异 · 第 '+(i+1)+' 波',queue:[...row],boss,interval:Math.max(.65,1.48-index*.045-i*.09)}
    const types=row.split(' ')
    const count=stage.rush?0:boss?4:5+i+Math.floor(index/2)
    const queue=Array.from({length:count},(_,n)=>types[n%types.length])
    return {name:'第 '+(i+1)+' 波',queue,boss,interval:Math.max(.48,1.37-index*.09-i*.075)}
  })
}

// Desktop expansion. Keep the original catalogue stable for existing boss-rush saves.
export const BRANCHES={
  shield:[['rapid','极速拦截','攻击间隔减半'],['fire','超级防火墙','溅射并点燃周围目标']],
  ball:[['frost','绝对零度','脉冲冻结敌人 0.85 秒'],['memory','内存压缩','每秒额外产出 5 MB']],
  undo:[['rewind','时间回溯','普通敌人退回出生点'],['echo','无限撤销','冷却减半，击退加强']],
  bin:[['erase','永久删除','直接清除残血小怪'],['vortex','黑洞回收站','半径扩大，增强吸力']]
}
export const DESKTOP={moves:2,bins:5,copies:1,box:4,folderCost:55,evolveCost:120,fuseCost:180,folderDamage:1.15,
  blast:58,burn:14,frost:.85,erase:.32,bonus:5,boxDelay:18,overclock:12,armor:45,swiftWind:.85}
export const PARTS=[
  ['cpu','处理器','rootkit','全塔攻速 +6%'],
  ['ram','内存条','ram','开局内存 +20 MB'],
  ['gpu','显卡','pc','范围伤害 +8%'],
  ['ssd','固态硬盘','task','主动技能冷却 −1 秒'],
  ['fan','散热器','update','停机时间 −15%'],
  ['psu','电源','power','论文生命上限 +10']
]
export const PRICES=[45,95,160]
export const AWARDS={
  grad:['paper','答辩通过','完成任意一局'],clean:['shield','无懈可击','全程无伤通关'],
  move:['folder','紧急搬家','移动一次论文'],trash:['bin','垃圾分类大师','同时部署 8 座回收站'],
  manual:['task','纯手工杀毒','不建塔通关'],miracle:['heart','答辩奇迹','仅剩 1 点生命通关'],
  click:['mascot','别点了！','同一局连续点击论文 10 次'],evolve:['ball','版本迭代','完成一次分支进化'],
  fusion:['safe','超级安全卫士','合成火绒和加速球'],hunter:['bug','异种猎手','收齐 36 种变异体'],
  admin:['adminBoss','今天不更新','击败隐藏首领'],build:['pc','装机达人','升级全部六种硬件至少一次'],
  outbreak:['apex_boss','变异克星','通关全部 6 个变异关卡'],
  all:['flag','满星毕业','主线战役获得 18 颗星'],trial:['clock','挑战大师','通关全部 9 项挑战']
}
export const INCIDENTS={
  tutor:['导师发来微信','“这里再改改就可以交了。”','heart','按意见修改，恢复 20 点','先存一份，获得 70 MB'],
  patch:['系统更新','安装后随机三座塔将停机 4 秒。连续拒绝三次会惊动更新管理员。','update','安装并补偿 150 MB','稍后提醒我'],
  loan:['朋友借来内存条','同学的旧电脑里拆出了一条内存。','ram','装上，获得 200 MB','拆成零件，获得 12 电脑币'],
  heat:['CPU 温度过高','超频 12 秒，攻速翻倍，每秒消耗 1 点生命。','power','开启极限超频','降低负载，获得 45 MB'],
  falseAlarm:['杀毒软件误报','恢复白名单需要随机隔离一座塔 6 秒。','safe','隔离并永久提升本局伤害 12%','信任程序，保持原状'],
  zip:['神秘压缩包','打开有一半概率得到 300 MB，另一半会放出三只蠕虫。','archive','解压试试','直接回收，获得 55 MB'],
  backup:['自动保存','找到一份未命名的备份。','paper','下次致命伤时恢复 35 点','清理备份，获得 160 MB'],
  advert:['恭喜中奖！','只有右上角的红色 × 能真正关闭广告，获得 120 MB。','ad','领取大奖','立即下载']
}
export const TRIALS={
  low:['极限低配','ram',120,'仅有 60 MB 开局内存，自然恢复减半。'],
  hands:['手动杀毒','task',60,'禁止建塔。拖拽回收不限次，结束进程冷却 3 秒。'],
  fragile:['一血挑战','heart',120,'整局只有 1 点生命，没有备份和回血。'],
  flood:['病毒爆发','worm',120,'普通敌人每批数量翻五倍，生命降至 42%。开局 350 MB。'],
  twin:['双屏守卫','paper',120,'同时守住两篇论文。任意一篇损坏即失败。'],
  daily:['每日挑战','clock',120,'每天统一塔池、波次和出怪方向，硬件加成关闭。'],
  draft:['随机塔防','undo',120,'每局随机封锁一种塔，仅可部署其余三种。'],
  defense:['倒计时答辩','boss',300,'每隔 50 秒出现一位首领。坚持五分钟，或击败最后一位首领。'],
  hunt:['变异狩猎','bug',90,'按顺序遭遇全部 36 种变异体，开局 300 MB。']
}
export const MUTATIONS=['swift','heavy']
export const MUTANTS=CATALOG.filter(k=>!VIRUSES[k].boss).flatMap(k=>MUTATIONS.map(m=>m+'_'+k))
for(const id of MUTANTS){
  const [line,base]=id.split('_'),v=VIRUSES[base],fast=line==='swift'
  VIRUSES[id]={...v,base,line,name:(fast?'疾速':'装甲')+v.name,hp:Math.round(v.hp*(fast?1.08:1.45)),
    speed:v.speed*(fast?1.32:.9),armor:(v.armor||0)+(fast?0:DESKTOP.armor),ram:v.ram+8,
    info:(fast?'移速提高 32%，蓄力缩短 15%。':'额外护盾 45 点，蓄力时破盾可打断。')+v.info}
}
VIRUSES.adminBoss={name:'更新管理员',hp:1650,speed:13,boss:true,hit:9,ram:225,xp:80,skill:'强制更新',interval:6,info:'每 6 秒让所有未受文件夹保护的塔停机 1 秒，同时召唤两个更新进程。'}
// Mutant missions have a separate save track. Each family appears in both forms
// before the final wave. Keep the old 61 card numbers stable when adding bosses.
export const MUTANT_STAGES=[
  {name:'收件箱裂变',families:['ad','spam','worm'],boss:'apex_queen',ram:230,tint:'#13aaaa1a',
    tip:'用撤销波扫掉飞信。母后会从两侧孵出疾速和装甲蠕虫。'},
  {name:'木马突围',families:['bundle','update','trojan'],boss:'apex_knight',ram:260,tint:'#ff8c3218',
    tip:'用回收站拦截侧翼。骑士冲锋前会派出疾速更新进程。'},
  {name:'幻影劫持',families:['phish','spy','hijack'],boss:'apex_ghost',ram:275,tint:'#743be024',
    tip:'幽灵会隐身并召唤装甲间谍。加速球能命中隐身目标。'},
  {name:'矿机围城',families:['bot','miner','tank'],boss:'apex_furnace',ram:315,tint:'#ed841f20',
    tip:'矿主会吸收内存、修复自身。用文件夹保护前排火绒。'},
  {name:'加密回廊',families:['rogue','macro','ransom'],boss:'apex_cipher',ram:335,tint:'#bb36fc20',
    tip:'棱镜魔王会为同伴加盾。优先清掉会回血的宏病毒。'},
  {name:'崩溃边界',families:['archive','rootkit','wiper'],boss:'apex_boss',ram:400,tint:'#7124c626',
    tip:'紫屏死神会停塔并召唤擦除者。用文件夹保护主力，留一次搬家。'}
]
export const MUTANT_BOSSES=MUTANT_STAGES.map(s=>s.boss)
const apexStats=[
  ['孢子母后',1450,6,'双生孵化','同时孵出一只疾速蠕虫和一只装甲蠕虫。'],
  ['突袭骑士',1880,6,'并行冲锋','召唤一个疾速更新进程，随后向论文突进 50 像素。'],
  ['镜像幽灵',2350,6,'隐形镜像','隐身 2 秒，同时召唤一只装甲间谍。'],
  ['熔核矿主',3050,6,'熔核汲取','抽走最多 60 MB，恢复等量生命，并让最近的塔停机 2 秒。'],
  ['棱镜魔王',3700,5,'棱镜折射','重建最大生命 10% 的护盾，并为附近同伴补充护盾。有盾时免疫击退。'],
  ['紫屏死神',4750,7,'崩溃指令','让最多两座未保护的塔停机 3 秒，并召唤一只疾速擦除者。']
]
for(const [i,stage] of MUTANT_STAGES.entries()){
  const [name,hp,interval,skill,info]=apexStats[i]
  const base=stage.boss.split('_')[1]
  VIRUSES[stage.boss]={...VIRUSES[base],base,apex:true,name,hp,interval,skill,ram:180+i*16,
    info:'每 '+interval+' 秒'+info}
  stage.mutant=true
  stage.roster=stage.families.flatMap(k=>MUTATIONS.map(m=>m+'_'+k))
  const [a,A,b,B,c,C]=stage.roster
  // Lowercase denotes swift, uppercase denotes armored. Later missions add
  // mixed formations. The last row always escorts the stage boss.
  const formations=[
    [a,b,a,b,a],
    [A,b,B,a,A,b],
    [c,a,C,b,c,B,A],
    [a,c,b,a,c,b,A,C],
    [A,B,a,C,B,c,A,b,C],
    [b,c,B,a,c,A,B,c,b,A],
    [C,a,B,c,A,b,C,b,A,c,b],
    [a,C,c,B,b,A,C,b,a,c,A,B]
  ]
  stage.waves=[...formations.slice(0,3+i),[a,B,c,A]]
}
export const MUTANT_BONUS=40
export const EXTRAS=[...MUTANTS,'adminBoss',...MUTANT_BOSSES]
export const ALL_ENTRIES=[...CATALOG,...EXTRAS]
export function goldGoal(k){return VIRUSES[k].boss?3:VIRUSES[k].line?5:15}
export function rarity(k){
  if(k==='adminBoss')return '隐藏'
  if(VIRUSES[k].apex)return '变异首领'
  if(VIRUSES[k].boss)return '传说'
  if(VIRUSES[k].line==='heavy')return '史诗'
  if(VIRUSES[k].line)return '变异'
  return VIRUSES[k].hp>=150?'精英':'普通'
}

export const HANDS_UPGRADES=[
  {id:'box',name:'批量处理',info:'每次框选能额外结束 2 个普通进程。',icon:'task'},
  {id:'freeze',name:'暂停下载',info:'冻结当前所有病毒 4 秒，并刷新任务管理器。',icon:'ball'},
  {id:'save',name:'Ctrl + S 自动保存',info:'立即恢复 25 点论文生命。',icon:'paper',amount:25}
]
