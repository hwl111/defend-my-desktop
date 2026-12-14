import {makeCanvas} from './pixels.js'

// Hand-lettered title. One square on the glyph grid is one pixel of the bevel.
function glyph(c,index) {
  c.fillStyle='white'
  const b=(x,y,w,h)=>c.fillRect(x,y,w,h)
  const l=(x,y,X,Y,w=3,h=w)=>{
    const n=Math.max(Math.abs(X-x),Math.abs(Y-y))
    for(let i=0;i<=n;i++)b(Math.round(x+(X-x)*i/n),Math.round(y+(Y-y)*i/n),w,h)
  }
  switch(index) {
    case 0: // 守
      b(8,0,4,3);b(1,2,18,3);b(1,5,3,2);b(16,5,3,2)
      b(0,8,20,3);b(12,6,3,14);b(8,17,5,3);l(3,12,6,14)
      break
    case 1: // 卫
      b(1,1,18,3);b(5,4,4,14);b(16,4,3,9);b(11,11,7,3);b(0,17,20,3)
      break
    case 2: // 我
      l(0,2,7,0,2,2);b(4,2,3,18);b(1,17,6,3);b(0,6,20,3)
      l(0,13,8,10,2,2);b(10,0,3,10);l(10,9,15,17,3,3)
      l(15,0,17,2,2,2);l(17,10,8,18,3,2);b(18,15,2,5);break
    case 3: // 的
      l(4,0,2,4);b(0,3,9,3);b(0,4,3,16);b(6,4,3,15);b(1,10,7,2);b(1,16,7,3)
      l(12,0,9,6);b(12,3,8,3);b(17,4,3,15);b(13,17,6,3);l(10,10,13,12);break
    case 4: // 电
      b(1,3,18,3);b(1,4,3,12);b(16,4,3,11);b(2,8,16,2)
      b(1,12,18,3);b(8,0,4,19);b(10,17,10,3);b(17,16,3,3);break
    case 5: // 脑
      b(1,1,6,3);b(1,3,2,14);b(5,2,2,18);b(0,16,2,4);b(1,7,6,2);b(1,12,6,2);b(3,18,3,2)
      b(12,0,4,3);b(8,3,12,3);b(8,7,2,13);b(18,7,2,13);b(8,17,12,3)
      b(11,8,2,2);b(15,8,2,2);b(12,10,4,2);b(13,11,2,3)
      b(12,13,4,1);b(11,14,2,2);b(15,14,2,2);break
    case 6: // 桌
      b(8,0,3,5);b(10,1,9,2);b(2,4,16,2);b(2,5,3,6);b(15,5,3,6)
      b(4,7,12,1);b(2,9,16,2);b(8,10,4,10);b(0,12,20,3)
      l(5,15,0,18,4,2);l(11,15,16,18,4,2);break
    case 7: // 面
      b(0,1,20,3);l(9,3,7,6,4,2);b(1,6,18,3);b(1,8,3,12);b(16,8,3,12)
      b(6,8,2,10);b(12,8,2,10);b(7,11,6,2);b(7,14,6,1);b(1,17,18,3);break
  }
}

function textRow(ctx,which,x,y,scale) {
  const raw=makeCanvas(89,20), r=raw.getContext('2d')
  for(let i=0;i<4;i++){glyph(r,which*4+i);r.translate(23,0)}
  r.resetTransform()
  const layer=makeCanvas(98*2,30*2), t=layer.getContext('2d')
  t.imageSmoothingEnabled=false
  function stamp(color,radius,drop) {
    r.globalCompositeOperation='source-in'
    r.fillStyle=color; r.fillRect(0,0,raw.width,raw.height)
    for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++) {
      if(Math.abs(i)+Math.abs(j)>radius*1.6+.5)continue
      t.drawImage(raw,8+i,6+j+drop,178,40)
    }
  }
  stamp('#0a245e',4,6);stamp('#0a245e',4,3);stamp('#0a245e',4,0)
  stamp(which?'#a13d07':'#1553bd',0,5)
  stamp(which?'#f67a0b':'#4096ee',0,3)
  stamp('#0a245e',2,0)
  stamp(which?'#b94903':'#2b74d6',0,1)
  const g=r.createLinearGradient(0,0,0,20)
  const cols=which?['#fff997','#ffe856','#ffd031','#ffb617']:['#ffffff','#ffffff','#ecf8ff','#c9eeff']
  cols.forEach((col,i)=>g.addColorStop(i/3,col))
  stamp(g,0,0)
  ctx.drawImage(layer,x,y,98*scale,30*scale)
}

export function paintLogo(el) {
  el.width=560;el.height=258
  const c=el.getContext('2d')
  c.imageSmoothingEnabled=false
  textRow(c,0,86,2,4)
  textRow(c,1,38,105,5)
  function star(x,y,r) {
    for(let i=0;i<3;i++){
      const k=r-i
      c.fillStyle=['#122755','#ffb41b','#fff951'][i]
      for(let y1=-k;y1<=k;y1++) {
        let w=Math.floor(k*(1-Math.sqrt(Math.abs(y1)/k))**1.5)
        c.fillRect(x-w*4,y+y1*4,4+w*8,4)
      }
    }
    c.fillStyle='white';c.fillRect(x-4,y-4,8,8)
  }
  star(53,72,6);star(503,42,5);star(22,193,4)
  // Oversized desktop pointer
  c.translate(472,173);c.scale(4,4)
  const rows=['xx','xwx','xwwx','xwwwx','xwwwwx','xwwwwwx','xwwwwwwx','xwwwwwwwx','xwwwwwwwwx','xwwwwwwwwwx','xwwwwwwwwwwx','xwwwwwwxxxxx','xwwwxwwx','xwwxxbwwx','xwx..xbwx','xx...xbwwx','......xbwx','......xbx','.......x']
  rows.forEach((row,y)=>[...row].forEach((k,x)=>{
    if(k==='.')return
    c.fillStyle={x:'#0a1e48',w:'#ffffff',b:'#98c5ff'}[k]
    c.fillRect(x,y,1,1)
  }))
}
