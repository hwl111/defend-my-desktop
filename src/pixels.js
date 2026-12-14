// Original pixel sprites. All coordinates are on an integer grid.
const ink = '#102451', white = '#ffffff'
function pixelTools(c) {
  const box = (x, y, w, h, color) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const line = (x, y, x1, y1, color, w = 1) => {
    const n = Math.max(Math.abs(x1-x), Math.abs(y1-y), 1)
    for (let i=0;i<=n;i++) box(Math.round(x+(x1-x)*i/n), Math.round(y+(y1-y)*i/n), w,w,color)
  }
  const stamp = (x, y, rows, colors) => rows.forEach((row,j)=>{
    for (let i=0;i<row.length;i++) if(colors[row[i]]) box(x+i,y+j,1,1,colors[row[i]])
  })
  function panel(x,y,w,h,edge,fill,cut=1) {
    box(x+cut,y,w-2*cut,h,edge); box(x,y+cut,w,h-2*cut,edge)
    box(x+cut,y+1,w-2*cut,h-2,fill); box(x+1,y+cut,w-2,h-2*cut,fill)
  }
  return {box,line,stamp,panel}
}

export function makeCanvas(w,h=w) {
  const a=document.createElement('canvas')
  a.width=w; a.height=h
  return a
}

const sprites = new Map()
export function sprite(name) {
  if(sprites.has(name)) return sprites.get(name)
  const a=makeCanvas(32), c=a.getContext('2d')
  const {box:b,line:l,stamp:s,panel:p}=pixelTools(c)
  const eye = (x,y) => { b(x+1,y,2,5,ink); b(x,y+1,4,3,ink); b(x+1,y+1,1,1,white) }
  function shield(x,y,blue=false) {
    s(x,y,[
      '......####......','....##wwww##....','..##wwggggww##..','##wwggggggggww##',
      '#wggggggggggggd#','#wghhhhgggggggd#','#wghhhgggggwwgd#','#wghhgggggwwwgd#',
      '#wgggwgggwwwggd#','#wggwwwgwwwgggd#','.#gggwwwwwgggd#.','.#ggggwwwggggd#.',
      '..#ggggwggggd#..','...#gggggggd#...','....#gggggd#....','.....##gg##.....',
      '.......##.......'
    ],{'#':ink,w:white,g:blue?'#198aff':'#17c55a',h:blue?'#58cfff':'#77ee63',d:blue?'#1043c3':'#04865a'})
  }
  function circle(x,y,r,col) {
    for(let j=-r;j<=r;j++) {
      const d=Math.round(Math.sqrt(r*r-j*j))
      b(x-d,y+j,d*2+1,1,col)
    }
  }
  function refresh(x,y,col) {
    for(let i=0;i<60;i++) {
      const a=i*.076-1.19
      b(x+Math.round(Math.cos(a)*7)-1,y+Math.round(Math.sin(a)*7)-1,3,3,col)
    }
    for(let j=0;j<7;j++) b(x-2+j,y-10+j,7-j,1,col)
  }
  function sheet(x,y) {
    b(x,y,15,26,ink); b(x,y+6,21,20,ink)
    for(let i=0;i<7;i++) b(x+14,y+i,i+1,1,ink)
    b(x+1,y+1,13,24,white); b(x+1,y+7,19,18,white)
    b(x+2,y+24,18,1,'#86b9ea'); b(x+19,y+8,1,16,'#c6e8ff')
    for(let i=0;i<5;i++) b(x+15,y+2+i,i+1,1,'#9bd5ff')
  }
  switch(name) {
    case 'pc':
      p(4,1,24,21,ink,'#e9e8de');b(5,2,20,1,white);b(26,3,1,17,'#8b92a3')
      p(7,4,18,15,'#494e77','#13255c');b(9,5,14,12,'#1984de');b(10,6,12,9,'#27c7ff')
      b(10,6,9,1,'#bafafa');l(10,10,13,7,'#9ffaff',2);l(14,11,17,8,'#76ebff')
      b(9,15,14,2,'#1463ca');b(8,20,18,1,'#a4a7b2');b(22,19,2,1,'#47e849')
      p(2,21,28,8,ink,'#e1e1d8');b(3,22,25,1,white);b(3,27,26,1,'#9598a9')
      b(5,24,2,2,'#45526c'); b(8,24,2,2,'#61c05e');b(18,24,9,2,'#575670');b(5,29,22,1,ink)
      break
    case 'folder':
      p(2,5,12,10,ink,'#ffcc44');p(2,8,27,19,ink,'#eb9234')
      b(3,6,9,3,'#ffdf70');b(4,7,9,1,'#fff6bb')
      p(7,4,18,18,'#394678',white);b(9,6,13,2,'#4a9bef');b(9,10,11,1,'#7fa2c3')
      p(5,11,26,16,ink,'#ffdc4d');b(6,12,24,2,'#fff6a5')
      b(3,14,4,12,'#ffca39');b(4,12,1,5,ink);b(5,15,23,8,'#ffda3d')
      b(4,24,26,2,'#f29c22'); b(28,14,2,10,'#ffb625');b(7,14,3,9,'#ffeb71')
      break
    case 'book':
      p(2,6,28,21,ink,'#3989ee'); b(14,26,5,2,ink)
      p(4,4,12,20,ink,'#fffceb');p(16,4,12,20,ink,white)
      b(14,6,4,18,'#cadbff');b(15,6,2,19,'#4967b6')
      for(let y=9;y<21;y+=4){b(6,y,6,1,'#809fc8');b(20,y,6,1,'#809fc8')}
      b(20,3,4,9,'#f75144');b(20,12,1,1,'#f75144');b(23,12,1,1,'#f75144')
      break
    case 'bin':
      for(let i=0;i<4;i++) {
        b(4+i,7+i*5,24-i*2,6,ink);b(5+i,7+i*5,22-i*2,5,'#b4daea')
        b(6+i,7+i*5,16-i*2,5,'#e9ffff');b(9+i,7+i*5,2,5,white)
      }
      p(7,25,18,4,ink,'#86abca');b(8,24,16,2,'#ceebfb')
      p(3,4,26,6,ink,white);b(5,6,22,2,'#557897');b(7,5,18,1,'#789ebe')
      s(10,11,['....gggg....','...gggggg.g.','..ggg..gggg.','..gg...gggg.','........ggg.',
      '.ggggg......','ggggg....gg.','.ggg.....ggg','ggg..gg..ggg','ggg.ggggggg.', '.gg..ggggg..','......g.....'],{g:'#129f53'})
      break
    case 'paper':case 'mascot':
      sheet(5,2)
      if(name==='paper'){
        for (let i=0;i<4;i++) b(12,10+i*4,11,2,'#5fa8fd')
        p(1,8,17,17,ink,'#1b61db');b(2,9,15,3,'#398bff')
        s(4,13,['ww...w...ww','ww...w...ww','ww..www..ww','.ww.www.ww.','.wwww.wwww.','.www...www.','..ww...ww..','..ww...ww..'],{w:white})
      } else {
        p(2,4,12,10,'#143a92','#1a69e7')
        s(4,6,['w......w','w..ww..w','ww.ww.ww','.wwwwww.','.ww..ww.'],{w:white})
        eye(8,16);eye(18,16);b(7,21,3,1,'#ff939a');b(20,21,3,1,'#ff939a')
        b(13,21,1,1,ink);b(16,21,1,1,ink);b(14,22,2,1,ink)
        c.drawImage(sprite('shield'),17,16,16,16)
      }
      break
    case 'shield':case 'safe':
      shield(0,0,name==='safe')
      {const tmp=makeCanvas(16,17)
        tmp.getContext('2d').drawImage(a,0,0)
        c.clearRect(0,0,32,32);c.imageSmoothingEnabled=false;c.drawImage(tmp,2,1,28,30)}
      break
    case 'ball':case 'update':
      circle(16,16,14,ink);circle(16,16,13,'#e6ffff');circle(16,16,12,name==='ball'?'#11c995':'#0871fc')
      circle(15,14,10,name==='ball'?'#38e880':'#329eff')
      refresh(16,16,white)
      if(name==='ball') {b(6,15,10,4,'#ffe642');b(7,19,7,2,'#ffa526')}
      break
    case 'undo':
      p(2,4,28,24,ink,'#9f9abc');p(2,3,28,22,ink,white);b(4,19,24,5,'#b3c3ff')
      p(5,5,22,16,'#6278c0','#e1edff')
      s(9,7,['.....bb........','....bbb........','...bbbb........','..bbbbbbbbbbb..','.bbbbbbbbbbbbb.',
      'bbbbbbbbbbbbbbb','.bbbbbb.....bbb','..bbbbb.....bbb','...bbbb.....bbb','....bbb....bbbb','.....bb..bbbbb.','........bbbb...'],{b:'#5942ce'})
      break
    case 'task':
      p(2,3,28,24,ink,'#edf0ed');b(3,4,26,4,'#1567e0');b(25,4,4,4,'#ff5947')
      b(5,10,22,14,'#103450')
      for(let x=7;x<27;x+=4)b(x,10,1,14,'#216654')
      for(let y=12;y<24;y+=4)b(5,y,22,1,'#216654')
      {const pts=[[6,18],[10,18],[13,12],[17,21],[21,15],[23,17],[25,17]]
      pts.slice(1).forEach(([x,y],i)=>l(...pts[i],x,y,'#4eff6e',2))}
      b(12,27,8,2,ink);b(9,29,14,1,ink)
      break
    case 'power':
      circle(16,16,14,ink);circle(16,16,13,'#ff9382');circle(16,17,12,'#ef3838')
      circle(16,17,8,white);circle(16,17,5,'#ed3939');b(12,6,9,9,'#ed3939');b(15,5,3,12,white)
      break
    case 'lock':
      p(8,2,16,16,ink,'#b2cbfa');p(12,6,8,10,ink,'#6077ad')
      p(5,12,22,17,ink,'#ffc343');b(6,13,20,2,'#fff47f');b(6,26,20,2,'#ea8227')
      b(14,17,4,5,ink);b(15,22,2,3,ink)
      break
    case 'bug':case 'red':
      {const red=name==='red'
      c.scale(2,2)
      s(0,0,[
        '................','..##........##..','..#w#......#w#..','...#w######w#...','..##wddddddw##..',
        '..#wccccccccw#..','.##ccchhhcccc##.','#dckkcccccakkcd#','#dccwkccckwcccd#','#dccwwkc kwwccd#'.replace(' ','c'),
        '#ddccccccccccdd#','#d#ddc####cdd#d#','##.##dddddd##.##','..#cc######cc#..','.###........###.','................'
      ],{'#':ink,k:ink,w:white,c:red?'#ff414e':'#9d54f9',h:red?'#ff8178':'#d492ff',a:red?'#ff414e':'#9d54f9',d:red?'#cf1537':'#5a2cc6'})}
      break
    case 'ad':
      p(1,4,30,24,ink,'#ffdb3e');b(2,5,28,6,'#ff9c15');b(3,6,13,2,'#fff5b3')
      b(24,5,6,5,'#ef3645');l(25,6,28,9,white);l(25,9,28,6,white)
      b(2,11,28,1,ink);b(2,12,28,2,'#ffffa3');b(2,25,28,2,'#ffa419')
      l(6,16,11,19,ink,2);l(24,16,19,19,ink,2)
      b(9,19,4,3,ink);b(19,19,4,3,ink);b(14,22,4,2,ink)
      break
    case 'bundle':
      p(4,3,24,24,ink,'#2ca558');p(1,6,25,23,ink,'#63e537');b(2,7,23,2,'#b2ff7f')
      b(2,10,23,1,ink);b(2,24,23,4,'#12af5d')
      b(11,12,5,7,white);for(let j=0;j<6;j++) b(7+j,18+j,13-2*j,1,white)
      b(6,25,15,1,white);break
    case 'ram':
      p(1,7,30,18,ink,'#38c271');b(2,8,28,2,'#82f78e');b(2,21,28,3,'#188358')
      for (let x=4;x<28;x+=6) {b(x,12,5,8,ink);b(x,12,5,2,'#4b5671')}
      for(let x=4;x<29;x+=3)b(x,22,2,3,'#ffcf43')
      break
    case 'heart':
      c.scale(2,2)
      s(0,1,['..####....####..','. #wwrr#..#wrrr#. '.replaceAll(' ',''),'#wwrrrr##rrrrrr#','#wrrrrrrrrrrrrr#',
      '#wrrrrrrrrrrrrr#','#rrrrrrrrrrrrrd#','#rrrrrrrrrrrrdd#','.#rrrrrrrrrrdd#.','..#rrrrrrrrdd#..','...#rrrrrrdd#...',
      '....#rrrrdd#....','.....#rrdd#.....','......#dd#......','.......##.......'],{'#':ink,r:'#ff4966',d:'#dc173d',w:white})
      break
    case 'clock':
      circle(16,16,14,ink);circle(16,16,12,'#37acff');circle(16,16,10,white)
      b(15,8,3,10,ink);b(17,15,6,3,ink);break
    case 'tv':
      l(8,3,14,9,ink,2);l(22,3,16,9,ink,2);p(1,7,30,22,ink,'#ff6191');b(3,8,26,2,'#ffacc1')
      p(5,11,22,14,'#a3336b',white);l(9,16,12,14,ink,2);l(21,16,18,14,ink,2)
      b(13,19,1,2,ink);b(19,19,1,2,ink);b(14,21,2,1,ink);b(17,21,2,1,ink);b(16,20,1,1,ink)
      break
    case 'flag':
      for(let i=0;i<2;i++)for(let j=0;j<2;j++) for(let x=0;x<12;x++){
        let y=5+j*12+Math.round(-Math.sin((x+14*i)/4)*2)
        b(6+i*13+x-j*3,y,1,10,['#ff4824','#74e132','#12acff','#ffda21'][j*2+i])
        b(6+i*13+x-j*3,y,1,1,['#ffac67','#e0ff98','#8fe2ff','#ffff90'][j*2+i])
      }
      break
    case 'volume':case 'mute':
      p(1,11,11,11,ink,'#d3f1fc')
      for (let x=0;x<10;x++){b(6+x,11-x,1,11+x*2,ink);if(x<8)b(6+x,13-x,1,7+x*2,white)}
      if(name==='mute'){l(19,11,28,20,'#ff482a',3);l(19,20,28,11,'#ff482a',3)}
      else for(let i=0;i<2;i++) {l(18+i*5,10-i*3,21+i*5,14-i*2,ink,3);b(21+i*5,15-i*2,3,4+4*i,ink);l(18+i*5,20+i*3,21+i*5,17+i*2,ink,3)
        l(18+i*5,10-i*3,21+i*5,14-i*2,white,2);b(21+i*5,15-i*2,2,4+4*i,white);l(18+i*5,20+i*3,21+i*5,17+i*2,white,2)}
      break
    case 'full':
      for(let y=0;y<2;y++)for(let x=0;x<2;x++){b(3+x*16,5+y*19,10,3,white);b(3+x*23,5+y*13,3,9,white)}
      break
    case 'boss':
      p(1,4,30,24,ink,'#1252ca');b(2,5,28,2,'#3599ff');b(6,12,3,3,white);b(6,19,3,3,white)
      l(16,10,12,14,white,2);b(12,14,2,5,white);l(12,18,16,22,white,2);for(let i=0;i<4;i++)b(21,14+2*i,6-i,1,'#8ecaff')
      break
    case 'adminBoss':
      c.drawImage(sprite('boss'),0,1)
      p(3,3,26,8,ink,'#ff632b');b(4,4,23,2,'#ffce46')
      b(8,14,5,5,white);b(20,14,5,5,white);b(11,21,10,2,white)
      b(15,4,2,3,white);b(15,8,2,1,white);break
    case 'trophy':
      p(1,6,30,12,ink,'#ffbf18',2);b(3,8,26,7,'#fff3b0')
      p(11,15,10,12,ink,'#ff9c0b');p(5,2,22,19,ink,'#ffcf26',3)
      b(7,4,18,2,'#fff6b1');b(8,7,2,10,'#ffe990')
      p(5,25,22,6,ink,'#95552a');b(10,26,12,3,'#ffbe2b')
      s(12,7,['...yy...','..yyyy..','yyyyyyyy','.yyyyyy.','..yyyy..','.yy..yy.'],{y:'#db7510'})
      break
    default:
      if(name.includes('_')){
        const [line,base]=name.split('_')
        c.drawImage(sprite(base),0,0);c.globalCompositeOperation='source-atop'
        b(0,0,32,32,line==='swift'?'#00eaff47':line==='apex'?'#ae17ed63':'#bd41ff4d')
        c.globalCompositeOperation='source-over'
        if(line==='apex'){
          s(6,0,['##.......##.......##','###.....####.....###','####...##yy##...####',
            '#yy#####yyyy#####yy#','#yyyyyyyyyyyyyyyyyy#','#ywwyyyymmmmyyyywwy#',
            '#ooooooommmmooooooo#','####################'],{'#':ink,y:'#ffce3c',o:'#ee792f',m:'#e92898',w:white})
          for(const x of [0,27]){
            p(x,19,5,9,ink,'#f53fba',2);b(x+2,21,1,4,white)
          }
        }else if(line==='swift'){
          for(const x of [0,5]){l(x,17,x+4,21,ink,3);l(x,25,x+4,21,ink,3);l(x,18,x+3,21,'#42ffff',2);l(x,24,x+3,21,'#42ffff',2)}
        }else {
          p(1,17,12,12,ink,'#9f58f8',2);b(3,19,8,2,white);b(6,21,2,6,'#ffdc73')
        }
      }else enemySprite(c,name)
      break
    case 'tank':
      p(0,9,32,15,ink,white);b(2,11,28,11,'#13315a');for(let x=3;x<28;x+=4)b(x,12,3,9,'#50e243')
      break
  }
  sprites.set(name,a)
  return a
}

export function putSprite(c,name,x,y,size=32) {
  c.imageSmoothingEnabled=false
  c.drawImage(sprite(name),Math.round(x-size/2),Math.round(y-size/2),size,size)
}

export function paintIcons(root=document) {
  for(const el of root.querySelectorAll('canvas[data-icon]')){
    el.width=el.height=32
    el.getContext('2d').drawImage(sprite(el.dataset.icon),0,0)
  }
}

// Additional threat icons share a sixteen-pixel grid and a dark two-pixel outline.
function enemySprite(c,id){
  c.save();c.scale(2,2)
  const {box:b,line:l,panel:p}=pixelTools(c)
  const gold='#ffbd20',lemon='#fff581',pink='#fe3d78',violet='#7737db',mint='#25edd9',orange='#ff652b'
  function eyes(y,col=white){
    b(3,y,10,3,ink)
    b(4,y,2,2,col);b(5,y+1,2,1,col);b(10,y,2,2,col);b(9,y+1,2,1,col)
  }
  function crown(){
    b(2,1,2,4,ink);b(7,0,2,4,ink);b(12,1,2,4,ink);b(3,3,10,3,ink)
    b(3,2,1,2,gold);b(12,2,1,2,gold);b(4,3,8,2,gold);b(7,1,2,3,lemon)
    b(7,3,2,2,pink)
  }
  function gem(x,y,color){
    p(x,y,6,6,ink,color,1);b(x+1,y+1,2,1,white)
  }
  function hood(color,rim) {
    p(1,4,14,10,ink,color,2)
    b(3,3,10,2,ink);b(4,4,8,2,rim);b(2,6,2,4,rim)
    b(12,7,2,5,'#00000042');b(3,12,10,1,'#00000050')
    eyes(7)
  }
  switch(id){
    case 'queen':
      for(let j=0;j<2;j++){
        const x=j?13:0
        b(x,6,3,7,ink);b(x+1,7,1,4,mint)
        b(x,13,2,2,ink)
      }
      hood('#e53795','#ff8acc')
      b(4,10,8,5,ink);b(5,11,2,2,white);b(9,11,2,2,white)
      b(6,13,4,1,pink);crown();break
    case 'knight':
      b(9,0,5,5,ink);b(10,1,3,3,pink);b(13,2,3,5,ink);b(13,3,2,2,'#e82754')
      p(2,2,12,13,ink,'#6967bb',2);b(4,3,7,2,'#c8c2ff')
      b(1,5,14,2,ink);b(2,5,12,1,'#a79eff')
      eyes(7,'#ff4a3d')
      b(7,5,2,9,gold);b(7,6,1,7,lemon)
      for(let i=4;i<=11;i+=2)b(i,11,1,3,ink)
      b(0,1,2,5,ink);b(1,3,1,3,gold);b(14,1,2,5,ink);b(14,3,1,3,gold)
      break
    case 'ghost':
      hood('#7647e8','#00f2ff')
      b(2,9,12,5,'#7449ec');b(3,12,10,1,mint)
      for(let i=0;i<3;i++)p(1+i*5,11+i%2,4,4,ink,mint)
      b(5,1,6,2,ink);b(6,2,4,2,mint);b(1,5,2,6,ink);b(13,5,2,6,ink)
      b(3,6,10,5,ink);eyes(7,mint)
      b(0,2,1,1,white);b(15,0,1,1,mint);break
    case 'furnace':
      b(2,1,4,11,ink);b(10,1,4,11,ink)
      b(3,2,2,5,orange);b(11,2,2,5,orange)
      hood('#b7272f','#ff8433')
      p(0,6,3,7,ink,orange);p(13,6,3,7,ink,orange)
      p(3,10,10,6,ink,orange);b(4,12,8,2,lemon)
      for(let x=5;x<12;x+=2)b(x,11,1,4,ink)
      b(5,4,6,1,gold);eyes(7,'#fff169');break
    case 'cipher':
      hood('#eb7a10',gold);crown()
      b(0,4,2,6,ink);b(14,4,2,6,ink);b(1,6,1,3,gold);b(14,6,1,3,gold)
      p(5,10,6,6,ink,lemon);b(7,11,2,3,ink);eyes(7,pink)
      b(2,13,3,2,violet);b(11,13,3,2,violet);break
    case 'spam':
      p(0,3,16,11,ink,'#fff0ca');b(1,11,14,2,'#ffa129')
      l(1,4,6,9,ink);l(14,4,9,9,ink)
      b(6,5,4,7,pink);b(7,5,2,4,white);b(7,10,2,1,white);break
    case 'worm':
      gem(0,9,'#1da52a');gem(4,8,'#6feb20');gem(8,9,'#9eeb1b')
      p(6,2,10,9,ink,'#88ea20',2);b(8,4,5,1,'#e2ff50')
      b(8,6,2,3,ink);b(13,6,2,3,ink);b(10,9,3,1,ink);break
    case 'trojan':
      p(2,7,12,6,ink,'#c26119');b(1,5,4,5,ink);b(2,6,2,3,gold)
      p(7,2,7,9,ink,'#e48127');b(7,0,3,3,ink);b(12,0,2,3,ink)
      p(10,5,6,4,ink,gold);b(10,4,2,2,ink)
      b(4,12,3,3,ink);b(10,12,3,3,ink);b(3,9,4,1,gold);break
    case 'rogue':
      p(1,2,14,10,ink,pink);b(3,12,10,2,ink);b(5,13,6,2,ink);b(7,14,2,2,ink)
      b(2,3,12,2,'#ff8a8d');b(6,4,4,8,white);b(4,6,8,4,white);b(7,5,2,4,pink);b(7,10,2,1,pink);break
    case 'spy':
      p(3,2,10,11,ink,'#6756ba',2);b(1,6,14,2,ink)
      p(0,8,8,6,ink,mint);p(8,8,8,6,ink,mint)
      b(2,9,2,1,white);b(10,9,2,1,white);b(4,10,2,3,ink);b(10,10,2,3,ink);break
    case 'hijack':
      p(1,1,14,14,ink,'#50abff',2);b(2,3,12,2,white);b(2,6,12,7,'#3363cf')
      b(3,8,8,3,lemon);l(8,5,12,9,gold,2);l(8,12,12,8,gold,2);break
    case 'phish':
      p(6,0,5,5,ink,gold);b(7,4,3,10,ink);b(8,5,1,8,'#85eaff')
      p(2,11,8,4,ink,mint);b(1,8,3,5,ink);b(2,9,1,3,white)
      b(0,7,5,3,ink);b(1,8,3,1,pink);gem(10,6,pink);break
    case 'macro':
      p(2,0,12,16,ink,white);b(4,2,8,1,'#c277ed');b(4,4,8,1,violet)
      p(0,6,12,9,ink,'#1bba63');l(2,8,8,12,white,2);l(8,8,2,12,white,2);break
    case 'miner':
      p(1,1,14,14,ink,'#e17b11',3);p(3,2,10,11,gold,lemon)
      b(7,3,2,9,ink);b(5,4,6,2,ink);b(5,9,6,2,ink)
      b(4,5,2,3,ink);b(6,7,5,1,ink);b(10,7,2,3,ink);break
    case 'bot':
      b(7,1,2,7,ink);b(6,0,4,3,pink);hood('#808ca8','#cde1fe')
      b(0,7,3,4,ink);b(13,7,3,4,ink);eyes(7,'#fc3753')
      b(6,11,4,1,ink);break
    case 'rootkit':
      for(let x=1;x<=13;x+=4){b(x,0,2,16,ink);b(0,x,16,2,ink)}
      p(2,2,12,12,ink,'#19735b');p(4,4,8,8,ink,'#42ce86');eyes(6,lemon);break
    case 'ransom':
      p(3,0,10,12,ink,'#9de5ff');p(6,3,4,7,ink,white)
      p(1,6,14,10,ink,pink);b(2,7,12,2,'#ff8686');b(6,9,4,3,ink);b(7,11,2,3,ink);break
    case 'wiper':
      p(1,1,14,11,ink,'#ffded1',2);p(4,10,8,5,ink,white)
      b(3,5,4,4,ink);b(9,5,4,4,ink);b(4,6,2,2,pink);b(10,6,2,2,pink)
      b(6,12,1,3,ink);b(9,12,1,3,ink);break
    case 'archive':
      for(const [i,col] of [pink,'#2396f2','#229d60'].entries()){
        p(1,1+i*5,14,5,ink,col);b(3,2+i*5,3,1,white)
      }
      b(7,1,3,15,'#8a4521');p(6,6,5,5,ink,gold);break
  }
  c.restore()
}
