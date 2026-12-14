import {RULES,TOWERS,VIRUSES,TACTICS} from './config.js'
import {clamp} from './entities.js'
import {landscape} from './wallpaper.js'
import {putSprite,makeCanvas} from './pixels.js'

function rectangle(c,x,y,w,h,color,border='',r=0) {
  c.fillStyle=color
  if(!r)c.fillRect(x,y,w,h)
  else{c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
  if(border){
    c.strokeStyle=border;c.lineWidth=1.5
    if(r)c.stroke();else c.strokeRect(x,y,w,h)
  }
}
function label(c,text,x,y,size=14,color='white',stroke='#132858',align='center',weight=700) {
  c.font=weight+' '+size+'px Tahoma,"Microsoft YaHei",sans-serif'
  c.textAlign=align;c.textBaseline='middle';c.lineJoin='round'
  if(stroke){c.lineWidth=3;c.strokeStyle=stroke;c.strokeText(text,x,y)}
  c.fillStyle=color;c.fillText(text,x,y)
}
function circle(c,x,y,r,fill,stroke='',width=1.5,begin=0,end=2*Math.PI) {
  c.beginPath();c.arc(x,y,r,begin,end)
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
}
function health(c,x,y,amount,w,height=5,color='#6df343') {
  rectangle(c,x-w/2-1,y-1,w+2,height+2,'#0c2144')
  rectangle(c,x-w/2,y,w,height,'#902c3f')
  rectangle(c,x-w/2,y,w*amount,height,color)
}

export class Renderer {
  constructor(canvas) {
    this.canvas=canvas
    this.wall=landscape(450,650,true)
    this.resize()
  }
  resize() {
    const ratio=Math.max(1,Math.min(4,devicePixelRatio*Math.min(innerWidth/450,innerHeight/800)))
    this.canvas.width=Math.round(450*ratio);this.canvas.height=Math.round(800*ratio)
    this.c=this.canvas.getContext('2d')
    this.c.setTransform(this.canvas.width/450,0,0,this.canvas.height/800,0,0)
    this.c.imageSmoothingEnabled=false
  }
  draw(g,ui) {
    const c=this.c,drag=ui.drag
    const moving=drag?.doc&&drag.moved
    const building=ui.selection==='paste'?ui.clip?.type:ui.selection
    c.save()
    if(g.shake>0)c.translate(Math.random()*8-4,Math.random()*8-4)
    const theme=g.progress.theme
    if(theme==='day')c.drawImage(this.wall,-5,68,460,663)
    else {
      this.themes??={}
      if(!this.themes[theme]){
        const layer=makeCanvas(this.wall.width,this.wall.height),ctx=layer.getContext('2d')
        ctx.filter=theme==='night'?'hue-rotate(35deg) brightness(.48)':'hue-rotate(107deg) saturate(1.4)'
        ctx.drawImage(this.wall,0,0);ctx.filter='none'
        if(theme==='night')for(let i=1;i<80;i++)rectangle(ctx,i*71%layer.width,i*37%185,1,1,'#fffbd3bf')
        this.themes[theme]=layer
      }
      c.drawImage(this.themes[theme],-5,68,460,663)
    }
    rectangle(c,-5,68,460,663,g.stage?.tint||'#e4f5ff16')
    if(g.mod.damage>1||g.shake||g.warning>0) {
      const hot=g.shake?.8:g.warning>0?.55+.35*Math.sin(g.time*14):.18
      for(let i=0;i<4;i++){
        const edge=[[0,0,37,0],[450,0,413,0],[0,74,0,111],[0,724,0,687]][i]
        const grad=c.createLinearGradient(...edge)
        grad.addColorStop(0,'rgba(255,40,4,'+hot+')');grad.addColorStop(1,'#ff000000')
        rectangle(c,0,74,450,650,grad)
      }
    }
    if(TOWERS[building]||moving){
      rectangle(c,0,74,450,650,'#173d7745')
      for(let i=0;i<9;i++)for(let j=0;j<13;j++){
        const cell={col:i,row:j,x:25+i*50,y:99+j*50}
        const free=moving?g.canMove(drag.doc,cell):g.free(cell)
        rectangle(c,i*50+2,76+j*50,46,46,free?'#f7fcff20':'#ff352433',free?'#ffffff65':'#ffaf9950',4)
      }
    }
    const pos=ui.focused||(TOWERS[building]&&ui.preview)
    if(pos){
      const range=ui.focused?pos.stats(g.mod).range:ui.selection==='paste'?ui.clip.stats(g.mod).range:TOWERS[building].range*g.mod.range
      const valid=ui.focused||g.free(pos)
      c.setLineDash([6,4])
      circle(c,pos.x,pos.y,range,valid?'#0affbb36':'#ff353522',valid?'#f6fffc':'#ff583b',2)
      c.setLineDash([])
      rectangle(c,pos.x-24,pos.y-24,48,48,valid?'#76ffd39e':'#ff422ca3',valid?'#21ff93':'#ff5639',5)
    }
    this.telegraphs(g)
    for(const [n,doc] of g.docs.entries()){
      const {x,y}=doc,hp=n?g.secondHP:g.hp,pulse=(1+Math.sin(g.time*3))/2
      circle(c,x,y,51+pulse*5,'#edfcff22',g.saved?'#ffdc40':'#ffffff55',2)
      circle(c,x,y,41,'#216dda42','#f5fffeaa',1.5)
      c.save();c.shadowColor='#0e2e8966';c.shadowOffsetY=4
      putSprite(c,'paper',x+4,y,68);c.restore()
      health(c,x,y-43,hp/g.maxHP,58,6,hp/g.maxHP>.34?'#7fff58':'#ff5a42')
      label(c,g.docs.length===2?(n?'答辩讲稿.docx':'毕业论文.docx'):g.filename,clamp(x,103,347),y+46,14)
    }
    for(const t of g.towers)this.tower(t)
    for(const e of g.enemies)if(e.hp>0)this.enemy(e,g,ui.selection==='task')
    if(!ui.focused&&pos) {
      c.globalAlpha=.8;putSprite(c,building,pos.x,pos.y,44);c.globalAlpha=1
    }
    for(const s of g.shots){
      circle(c,s.x,s.y,11,'#aeff8e90')
      putSprite(c,'shield',s.x,s.y,18)
    }
    for(const s of g.incoming)if(!s.dead){
      circle(c,s.x,s.y,13,'#b41d3c','#fff099',2)
      putSprite(c,'spam',s.x,s.y,20)
    }
    for(const f of g.effects)this.fx(f)
    this.skills(g)
    if(drag?.board&&drag.moved){
      const a=drag.start,b=drag.point
      if(moving&&ui.preview){
        const {x,y}=ui.preview
        rectangle(c,x-25,y-25,50,50,g.canMove(drag.doc,ui.preview)?'#65ff80cc':'#ff665599','#fff',4)
        putSprite(c,'paper',x,y,48)
      }else if(drag.enemy?.hp>0){
        for(const t of g.towers)if(t.type==='bin')circle(c,t.x,t.y,28,'#73fc9755','#fff',2)
        c.save();c.setLineDash([4,4]);c.strokeStyle='#ffffff';c.lineWidth=2
        c.beginPath();c.moveTo(drag.enemy.x,drag.enemy.y);c.lineTo(b.x,b.y);c.stroke();c.restore()
        putSprite(c,drag.enemy.type,b.x,b.y,41)
      }else if(ui.selection==='task'){
        rectangle(c,a.x,a.y,b.x-a.x,b.y-a.y,'#1676f949','#fff')
        const count=g.enemies.filter(e=>!e.big&&e.hp>0&&(e.x-a.x)*(e.x-b.x)<=0&&(e.y-a.y)*(e.y-b.y)<=0).length
        label(c,'结束 '+Math.min(g.boxLimit,count)+' 个进程',clamp(b.x,65,385),clamp(b.y-20,100,700))
      }
    }
    if(g.quipLife>0)label(c,g.quip,540-(2.65-g.quipLife)*244,g.boss?148:119,17,'#fffcdc')
    const boss=g.boss
    if(boss){
      rectangle(c,75,80,300,34,'#092059ec','#fff',5)
      label(c,VIRUSES[boss.type].name,115,97,14,'white','')
      health(c,257,93,boss.hp/boss.max,208,9,'#ff495d')
      label(c,Math.ceil(boss.hp)+' / '+boss.max+(boss.armor?'  +'+Math.ceil(boss.armor):''),257,98,12)
      if(boss.error<2&&boss.stun<=0&&!g.bannerLife)label(c,VIRUSES[boss.type].skill+' · '+Math.ceil(boss.error)+'s',225,130,14,'#ffe46f')
    }
    if(g.acquiredLife>0&&!g.bannerLife){
      rectangle(c,106,635,238,33,'#102858ee','#ffdc53',5)
      putSprite(c,g.newEntries.at(-1),129,651,25)
      label(c,'图鉴收录 · '+g.acquired,239,652,15,'#fff48f','')
    }
    if(g.rest&&!g.bannerLife&&!g.enemies.length&&!g.incoming.length){
      label(c,'下一波 '+Math.ceil(g.rest)+'s · '+(VIRUSES[g.waves[g.wave+1]?.boss]?.name||'整备中'),225,122,17,'#ffffb4')
    }
    if(g.bannerLife>0){
      c.globalAlpha=Math.min(1,g.bannerLife*3)
      const yy=boss?154:123
      rectangle(c,94,yy-19,262,38,boss?'#b11d38ef':'#1244aee6','#fff',6)
      label(c,g.banner,225,yy,17,'white','')
    }
    c.restore()
  }
  telegraphs(g){
    const c=this.c
    c.save()
    c.beginPath();c.rect(0,74,450,650);c.clip()
    for(const e of g.enemies){
      if(e.hp<=0||e.big)continue
      const spec=TACTICS[e.kind]
      if(e.active>0&&e.kind==='rootkit'){
        circle(c,e.x,e.y,spec.radius,'#6e1baf33','#942ac2',2)
      }
      if(!e.cast&&!e.charge)continue
      const color=this.skillColor(spec)
      const pct=e.cast?1-e.cast.left/e.cast.wind:1
      const points=e.cast?.points||[e.charge]
      if(!points.length){
        const r=spec.radius||35
        circle(c,e.x,e.y,r,color+'13',color+'aa',1.5)
        circle(c,e.x,e.y,r*pct,'',color+'a0',2)
        continue
      }
      for(const p of points){
        c.setLineDash([6,5]);c.lineDashOffset=-g.time*28
        c.lineWidth=3.5;c.strokeStyle='#ffffffb3'
        c.beginPath();c.moveTo(e.x,e.y);c.lineTo(p.x,p.y);c.stroke()
        c.strokeStyle=color;c.lineWidth=2;c.stroke();c.setLineDash([])
        const r=spec.radius||(spec.target==='paper'?38:spec.target==='tower'?30:15)
        circle(c,p.x,p.y,r,color+'35','#fff5c8',3)
        circle(c,p.x,p.y,r,'',color,2)
        circle(c,p.x,p.y,r+4,'',color,3,-Math.PI/2,pct*2*Math.PI-Math.PI/2)
        if(spec.target==='paper'){
          for(const side of [-1,1]){
            rectangle(c,p.x+side*r-6,p.y-2,12,4,color)
            rectangle(c,p.x-2,p.y+side*r-6,4,12,color)
          }
        }
      }
    }
    c.restore()
  }
  skillColor(s){
    if(s.target==='paper')return '#eb2e48'
    if(s.target==='tower'||s.target==='field')return '#f68b12'
    if(s.target==='allies')return '#07826e'
    return '#8c39dd'
  }
  skills(g){
    const c=this.c,labels=[]
    for(const e of g.enemies){
      if(e.hp<=0||e.big||e.stun>0)continue
      const s=TACTICS[e.kind]
      if(!e.cast&&!e.active&&!e.charge)continue
      if(e.kind==='rogue'&&e.active&&!e.armor)continue
      const color=this.skillColor(s)
      const progress=e.cast?1-e.cast.left/e.cast.wind:e.active?e.active/s.duration:1
      circle(c,e.x,e.y,25,'','#fff8c8',3,-Math.PI/2,progress*2*Math.PI-Math.PI/2)
      circle(c,e.x,e.y,25,'',color,2,-Math.PI/2,progress*2*Math.PI-Math.PI/2)
      // Avoid hiding the playfield behind rows of labels in the flood challenge.
      const x=clamp(e.x,39,411),y=e.y<124?e.y+40:e.y-44
      if(labels.length>=5||labels.some(p=>Math.abs(p.x-x)<77&&Math.abs(p.y-y)<25))continue
      labels.push({x,y})
      rectangle(c,x-36,y-11,72,22,'#101e44ef',color,5)
      label(c,e.active&&e.kind==='ad'?'点 × 关闭':s.name,x,y-1,13,'#fff','')
      rectangle(c,x-32,y+7,64*progress,3,color)
    }
  }
  tower(t) {
    const c=this.c,{x,y}=t
    c.save()
    if(t.disabled>0)c.globalAlpha=.55
    rectangle(c,x-21,y-18,42,42,'#183e8399','',8)
    rectangle(c,x-21,y-22,42,42,'#e9f8fff2','#244086',7)
    rectangle(c,x-19,y-20,38,36,'#c0e5ff','#ffffff',5)
    if(t.path)rectangle(c,x-21,y-22,42,42,'#fff2ac','#ffad16',6)
    putSprite(c,t.path==='fusion'?'safe':t.type,x,y-2,t.pulse>0?44:39)
    if(t.folder)putSprite(c,'folder',x-15,y-15,20)
    if(t.path){
      const em={rapid:'»',fire:'🔥',frost:'❄',memory:'+',rewind:'↶',echo:'×2',erase:'×',vortex:'◎',fusion:'★'}
      circle(c,x+15,y-15,10,'#5634ba','#fff')
      label(c,em[t.path],x+15,y-15,12,'#fff374','')
    }
    for(let i=0;i<t.level;i++){
      const dx=x+8*i-4*(t.level-1)
      rectangle(c,dx-3,y+15,6,6,'#ffda31','#71471a',1)
    }
    c.restore()
    if(t.disabled>0){
      rectangle(c,x-21,y-22,42,44,'#34425dc9','',6)
      label(c,Math.ceil(t.disabled)+'s',x,y,17,'#fff','#5e1429')
    }
  }
  enemy(e,g,selecting) {
    const c=this.c,{type,kind}=e
    const big=e.big,x=Math.round(e.x),y=Math.round(e.y)
    const h=big?36:kind==='tank'?14:kind==='ad'?19:22
    if(selecting){
      circle(c,x,y,h+10,'#ff482a44','#fc3538',2)
      circle(c,x,y,h+13,'','#fff',1)
    }
    c.save();c.translate(x,y)
    c.shadowColor='#20174242';c.shadowOffsetY=3
    if(e.haste>0)circle(c,0,0,h+6,'#ffee6540','#ffd53a',2)
    if(e.slow>0)circle(c,0,0,h+4,'#03edff33','#4dffff',2)
    if(e.armor>0)circle(c,0,0,h+5,'#7df3ff55','#bfffff',3)
    if(e.burn>0)circle(c,0,0,h+3,'#ff662b45','#ff992a',3)
    if(VIRUSES[type].line==='swift')circle(c,0,0,h+2,'#47ffff2b','#4afffb',1)
    if(e.flash>0)c.globalAlpha=big?.89:.65
    if(e.cloak>0)c.globalAlpha=.42
    if(kind==='ad') {
      const width=e.adWidth
      rectangle(c,-width/2,-17,width,34,'#ffde38','#43253b',2)
      rectangle(c,-width/2+1,-16,width-2,12,'#ff9419')
      rectangle(c,width/2-13,-16,12,12,'#ee2722')
      c.shadowColor='transparent'
      label(c,'×',width/2-7,-10,14,'white','')
      label(c,'AD',-width/2+11,-10,10,'#6d2d00','')
      label(c,e.title,0,6,10,'#341a19','')
    } else if(kind==='tank'){
      rectangle(c,-34,-12,68,24,'white','#13284b',2)
      rectangle(c,-32,-10,64,20,'#163969')
      for(let j=0;j<10;j++)rectangle(c,-31+6*j,-9,5,18,'#51d946')
      label(c,'99%',0,1,14)
    } else if(type==='boss'){
      rectangle(c,-50,-35,100,70,'#0d39cb','#0c1e5e',3)
      rectangle(c,-48,-33,96,66,'#103ce0','#c1f5ff')
      label(c,':(',-22,-5,37,'white','','center',400)
      for(let j=0;j<5;j++)rectangle(c,2,-13+5*j,[37,34,20,35,25][j],2,'#a6d6ff')
      label(c,'FATAL ERROR',0,22,11,'white','')
    } else {
      if(kind==='update')c.rotate(g.time*5+e.phase)
      if(big){
        circle(c,0,0,39+Math.sin(g.time*6)*2,VIRUSES[type].apex?'#9920ff77':'#f11a4955','#ffdd70',2)
        if(VIRUSES[type].apex)circle(c,0,0,44,'','#deabff',2)
        putSprite(c,type,0,Math.sin(g.time*4)*3,80)
      }else putSprite(c,type,0,0,type==='bundle'?52:40)
    }
    c.restore()
    if(!big&&e.hp<e.max)health(c,x,y-h-6,e.hp/e.max,36,4,'#ffcb40')
    if(e.stun>0)label(c,'眩晕 '+Math.ceil(e.stun)+'s',x,y-42,15,'#ffeb67')
    else if(e.cloak>0)label(c,'隐身',x,y+h+6,12,'#b4fcff')
    else if(e.armor>0)label(c,'护盾',x,y+h+6,12,'#b4fcff')
  }
  fx(f){
    const c=this.c,p=1-f.life/f.max
    c.save()
    c.globalAlpha=Math.min(1,3-3*p)
    const {x,y,kind}=f
    if(kind==='label')label(c,f.text,clamp(x,52,398),Math.max(y,91),15,f.color)
    else if(kind==='chip')rectangle(c,x,y,5,5,f.vy>0?'#ffffff':'#fff647')
    else if(kind==='task')rectangle(c,x-39,y-26,78,52,'#fd1c204c','#ff1717',4)
    else {
      const r=Math.max(1,f.radius*(kind==='bin'?1-p:p))
      if(kind==='undo') {
        const arc=TOWERS.undo.arc/2
        circle(c,x,y,r,'#908aff55','#6031de',5,f.theta-arc,f.theta+arc)
        circle(c,x,y,r,'','#fefaff',2,f.theta-arc,f.theta+arc)
      } else if(kind==='support')circle(c,x,y,r,'#48ffe532','#f2ffc0',3)
      else if(kind==='fire')circle(c,x,y,r,'#ff551144','#ffc737',3)
      else circle(c,x,y,r,kind==='bin'?'#33166755':'#6bfff044',kind==='bin'?'#7034d9':'#e3fffe',3)
    }
    c.restore()
  }
}

// A high-resolution, self-contained results image for file downloads and long-press saving.
export function resultImage(data) {
  const a=makeCanvas(900,1100),c=a.getContext('2d')
  c.scale(2,2);c.imageSmoothingEnabled=false
  c.drawImage(landscape(450,550),0,0,450,550)
  label(c,'守卫我的电脑桌面',225,65,33)
  rectangle(c,31,118,394,348,'#192c6177','',9)
  rectangle(c,28,110,394,348,data.win?'#f6f5ec':'#1145c6','#132e71',8)
  rectangle(c,30,112,390,35,'#0762f1','',7)
  label(c,data.win?'Microsoft Word':'系统错误',49,130,16,'white','','left')
  putSprite(c,data.win?'mascot':'boss',225,205,84)
  const col=data.win?'#142955':'white'
  label(c,data.title,225,272,data.win?18:26,col,'')
  data.lines.forEach(([k,v],i)=>{
    label(c,k,60,318+i*35,16,col,'','left',400)
    label(c,v,390,318+i*35,16,col,'','right')
  })
  return a.toDataURL('image/png')
}
