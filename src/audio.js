export class Sound {
  constructor(){
    this.muted=false
    this.ctx=null
    this.lastKill=0
  }
  unlock(){
    if(this.muted)return
    try {
      const AC=window.AudioContext||window.webkitAudioContext
      if(!AC)return
      this.ctx??=new AC()
      if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
    } catch { this.ctx=null }
  }
  tone(start,end,duration,type='sine',volume=.08,delay=0){
    const c=this.ctx,osc=c.createOscillator(),gain=c.createGain(),t=c.currentTime+delay
    osc.type=type;osc.frequency.setValueAtTime(start,t)
    osc.frequency.exponentialRampToValueAtTime(end,t+duration)
    gain.gain.setValueAtTime(.0001,t)
    gain.gain.exponentialRampToValueAtTime(volume,t+.006)
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
    osc.connect(gain);gain.connect(c.destination)
    osc.start(t);osc.stop(t+duration+.01)
  }
  play(name) {
    if(this.muted||!this.ctx||this.ctx.state!=='running')return
    const tone=(...args)=>this.tone(...args)
    switch(name) {
      case 'place':case 'click':
        tone(1350,285,.058,'square',.037)
        if(name==='place')tone(1650,420,.065,'square',.04,.084)
        break
      case 'hit':case 'lose':
        tone(210,115,.47,'sine',.34);tone(145,84,.35,'square',.054)
        if(name==='lose')tone(185,47,.9,'triangle',.24,.24)
        break
      case 'kill':
        if(this.ctx.currentTime-this.lastKill<.065)return
        this.lastKill=this.ctx.currentTime
        tone(640,1400,.13,'triangle',.1);tone(1280,1530,.08,'square',.013,.045)
        break
      case 'terminate':
        tone(265,42,.19,'sawtooth',.14);tone(1400,118,.085,'square',.11,.02);break
      case 'off':
        tone(740,23,.39,'sawtooth',.1);tone(231,32,.4,'sine',.2);break
      case 'warning':
        for(let i=0;i<3;i++)tone(440,600,.33,'square',.056,i*.4)
        break
      default:{
        const notes=name==='win'?[523,659,784,1047,784,1047]:name==='level'?[587,740,880,1175]:[523,784,659]
        notes.forEach((f,i)=>tone(f,f,.36,'triangle',.2,i*.105))
      }
    }
  }
}
