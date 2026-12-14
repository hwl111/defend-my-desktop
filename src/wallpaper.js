import {makeCanvas} from './pixels.js'

function randomSource(seed) {
  return ()=> (seed = Math.imul(1664525,seed)+1013904223>>>0)/4294967296
}

// Draw the landscape at low resolution, then upscale with nearest-neighbour sampling.
export function landscape(width,height,field=false) {
  const H=field?400:384, W=Math.round(H*width/height)
  const a=makeCanvas(W,H), c=a.getContext('2d')
  const rand=randomSource(3190)
  const {round:R,sin:S,cos:C,pow:P}=Math
  const b=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(R(x),R(y),w,h)}
  const ramp=(y,h,colors)=>{
    const g=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g
  }
  function oval(x,y,rx,ry,color) {
    rx=R(rx);ry=R(ry)
    for(let i=-ry;i<=ry;i++) {
      let k=R(rx*Math.sqrt(1-i*i/(ry+.3)**2))
      b(x-k,y+i,2*k+1,1,color)
    }
  }
  b(0,0,W,H,ramp(0,243,['#1167d9','#218af4','#49adff','#76ceff','#beedff']))
  for(let i=0;i<W/6;i++) {
    let x=rand()*W,y=rand()*145+12
    b(x,y,R(rand()*19+2),1,'#ffffff17')
    if(rand()<.4)b(x+5,y+1,R(rand()*24+5),1,'#ffffff10')
  }
  function cloud(x,y,scale,flip=1,far=false) {
    // The upper edges catch the sunlight. Small puffs break up the silhouette.
    const puff=(u,v,r,t,color)=>oval(x+flip*u*scale,y+v*scale,r*scale,t*scale,color)
    const base=far?'#b0e5ff':'#80c3ff', blue=far?'#d0f4ff':'#acdfff',ice=far?'#e9fcff':'#dbf5ff'
    const lumps=[[-58,-12,24,15],[-38,-22,21,24],[-13,-34,25,29],[6,-44,22,24],[28,-32,17,17],[44,-21,17,18],[56,-12,13,11],[69,-6,18,7],[84,-3,12,4]]
    puff(0,0,100,4,blue)
    for(const [u,v,r,t] of lumps) {
      puff(u,v,r,t,white)
      for(let i=0;i<6;i++){
        const d=rand()*3.14
        puff(u+C(d)*r*.88,v-S(d)*t*.89,rand()*6+3,rand()*5+3,white)
      }
      puff(u,v*.43,r+.5,-v*.52+3,white)
    }
    for(const [u,v,r,t] of lumps){
      puff(u-4,v*.74+7,r+3,t*.78,ice)
      puff(u-7,v*.51+4,r+2,t*.62,blue)
      puff(u-6,v*.21+3,r+1,t*.4,base)
    }
    for(let j=0;j<26;j++){
      const u=rand()*110-65
      puff(u,rand()*9-4,rand()*12+3,rand()*6+2,j<12?blue:ice)
    }
    for(let j=0;j<10;j++) {
      const u=rand()*120-60,r=rand()*7+3
      puff(u,0,r,r,white)
    }
    puff(3,5,94,3,ice)
    for(let j=0;j<10;j++) b(x+(rand()-.5)*209*scale,y+scale*(rand()*12-3),R(rand()*32*scale)+2,1,ice)
  }
  const white='#fffefb'
  for(let x=-10;x<W+100;x+=rand()*48+31) cloud(x,223+rand()*6,rand()*.38+.32,rand()>.5?1:-1,true)
  cloud(W*.69,176,.42,-1,true);cloud(W*.295,160,.31,1,true)
  const k=W<400?.61:1
  cloud(0,138,1.27*k,1);cloud(W*.136,148,.7*k,1)
  cloud(W*.905,121,.74*k,-1);cloud(W-1,125,1.38*k,-1)
  cloud(W*.22,73,.31*k);cloud(W*.77,53,.25*k,-1)
  cloud(W*.115,34,.26*k);cloud(W*.975,177,.46*k,-1)
  if(W<400) {
    b(0,0,W,243,'#5cadff27')
  }
  // Distant blue ranges, then rolling grass and distant rows of trees.
  const far=x=>229+S(x*.033)*4+S(x*.008)*10+S(x*.13)*1.5+S(x*.51)*.6
  for(let x=0;x<W;x++) {
    b(x,far(x)-8,1,50,'#8fd4ee');b(x,far(x),1,45,'#58b2db')
  }
  function hill(fn,colors,top,trees=false){
    for(let x=0;x<W;x++) {
      const y=R(fn(x))
      const g=ramp(y,top,colors)
      b(x,y,1,H-y,g)
      if(trees && rand()<.22) {
        const r=rand()*2+1
        oval(x,y-1,r,r+1,'#339480')
        oval(x,y-2,r*.85,r*.9,'#48b371')
        b(x-1,y-r-2,2,1,'#87ca61')
      }
    }
  }
  hill(x=>235+S(6*x/W+1)*10+S(x/30)*4,['#73cc54','#258e70'],38,true)
  const back=x=>250+18*S(5.2*x/W-1.35)+6*C(x/71)
  hill(back,['#d6ef52','#96dc34','#46ac44','#178c68'],65)
  for(let i=0;i<W*.96;i++){
    let x=rand()*W
    b(x,back(x)+P(rand(),1.6)*30,R(rand()*5+1),1,rand()>.5?'#c2eb4177':'#f1ff7991')
  }
  const top=x=>R(273+32*C((x/W)*4.6-.52)+3*S(x/46))
  hill(top,['#cfef44','#9cde2c','#66c52a','#3eae2b','#178637','#0a663b'],118)
  for(let i=0;i<W*3;i++){
    const x=rand()*W,t=rand()
    b(x,top(x)+2+t*95,R(rand()*9+1),1,rand()>.45?'#e1fe542e':'#277f2e22')
  }
  // Curved rows of little light-catching blades of grass.
  for(let i=0;i<W*1.8;i++){
    const x=rand()*W,t=rand(),y=top(x)+t*120
    let col=rand()>.65?'#fff55277':t<.35?'#6cb72c88':'#25772566'
    let h=R(1+t*2)
    b(x,y,1,h,col);b(x-1,y-1,1,1,col);b(x+2,y-1,1,h,col);b(x+3,y-2,1,1,col)
  }
  const edge=x=>R(310+S(5*x/W-.3)*8-17*C(x/W*4.9))
  hill(edge,['#a5de2a','#6ac626','#44ad1e','#1c8c32','#0e623b'],82)
  for(let i=0;i<W*2;i++){
    const x=rand()*W,y=edge(x)+rand()*75
    const col=rand()>.5?'#f9fe4a55':'#17772544'
    b(x,y,R(rand()*5+1),1,col);b(x+1,y-1,2,1,col)
    if(rand()<.28){b(x,y-2,1,2,col);b(x+3,y-2,1,2,col)}
  }
  function bush(x,y,r) {
    const cols=['#0b6045','#158442','#36a933','#6ac32c','#a0d833']
    oval(x,y,r*1.1,r,cols[0])
    for(let i=0;i<42;i++){
      const d=rand()*Math.PI, k=rand()*.55+.39, u=x+r*C(d)*k,v=y-r*S(d)*k,rr=rand()*r*.23+1.5
      let j=R(S(d)*k*2.5+rand()*.8)
      oval(u,v,rr,rr*.82,cols[j]);b(u-1,v-rr*.8,3,1,cols[j+1])
    }
  }
  if(!field){
    for(let x=0;x<W;x+=10) if(x<W*.17||x>W*.87)bush(x,edge(x)+2,3+rand()*8)
    for(let j=0;j<5;j++){bush(j*10,330+6*j,29-j*2);bush(W-j*14,315+8*j,26-j)}
  }
  function flower(x,y,d,color){
    const petal=d===3?2:1
    b(x,y,1,d+2,'#19803a');b(x+1,y+d,2,1,'#78b622')
    b(x-2,y+d-1,2,1,'#168032')
    b(x-petal,y-d,petal+1,2*d, color);b(x-d,y-petal,d*2,petal+1,color)
    b(x-1,y-1,2,2,'#ffa319')
  }
  for(let i=0;i<W*.2;i++) {
    const x=rand()*W,y=edge(x)+3+rand()*60
    flower(x,y,y<331?1:rand()>.69?3:2,rand()>.25?'#fffdea':'#ffe728')
  }
  for(let x=0;x<W;x+=1+rand()*2) {
    const y=R(373+7*S(x/41)-12*C(6.28*x/W))
    const h=rand()*9
    b(x,y-h,3,41,'#126d37');b(x-1,y-h-3,1,6,'#167031')
    b(x+3,y-h-1,2,5,'#35921f')
    if(rand()<.14)flower(x,y-5,3,white)
  }
  return a
}
