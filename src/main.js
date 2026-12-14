import {paintIcons} from './pixels.js'
import {paintLogo} from './logo.js'
import {landscape} from './wallpaper.js'

const byId = id=>document.getElementById(id)
function resize(){
  const w=innerWidth,h=innerHeight
  const style=document.documentElement.style
  style.setProperty('--scale',Math.min(w/560,(h-(w>h?65:137))/(w>h?610:660),w>h?h/816:1.08,1.45))
  const zoom=Math.min(w/450,h/800)
  const pad=Math.min(132,Math.max(0,(h/zoom-800)/2))
  style.setProperty('--zoom',zoom)
  style.setProperty('--pad',pad+'px')
  document.body.classList.toggle('tall',pad>=48)
  const wall=byId('wallpaper')
  const a=landscape(w,h)
  wall.width=a.width;wall.height=a.height
  wall.getContext('2d').drawImage(a,0,0)
}
function tickClock(){
  document.querySelector('time').textContent=new Date().toTimeString().slice(0,5)
}
paintLogo(byId('logo'))
paintIcons()
resize()
tickClock()
setInterval(tickClock,1000)
window.addEventListener('resize',resize)

import {Sound} from './audio.js'
import {Game} from './state.js'
import {Renderer} from './renderer.js'
import {UI} from './ui.js'

const sound=new Sound()
const game=new Game(name=>sound.play(name))
const renderer=new Renderer(byId('board'))
const ui=new UI(game,sound)
window.addEventListener('resize',()=>{
  renderer.resize()
  if(game.mode!=='MENU')renderer.draw(game,ui)
})

let last=performance.now(),lag=0
const step=1/60
function frame(now){
  if(game.mode!=='MENU') {
    lag+=Math.min(.15,(now-last)/1000)*(game.mode==='PLAYING'&&game.blackout<=0?game.speed:1)
    while(lag>=step) {
      game.step(step)
      lag-=step
    }
    if(game.mode==='PLAYING'||game.mode!==ui.lastMode) {
      ui.sync()
      renderer.draw(game,ui)
    }
  }else lag=0
  last=now
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
