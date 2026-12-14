import {STAGES,MUTANT_STAGES,CATALOG,PLUGINS,ALL_ENTRIES,EXTRAS,PARTS,PRICES,AWARDS,TRIALS} from './config.js'

const profileKey='defend-v2-campaign'
export class Progress {
  constructor(storage) {
    let saved={}
    try {
      this.storage=storage??globalThis.localStorage
      saved=JSON.parse(this.storage?.getItem(profileKey)||'{}')||{}
    } catch {}
    this.seen=new Set(ALL_ENTRIES.filter(k=>saved.seen?.[k]))
    this.kills=Object.fromEntries(ALL_ENTRIES.map(k=>[k,Math.max(0,Number(saved.kills?.[k])||0)]))
    this.parts=Object.fromEntries(PARTS.map(([k])=>[k,Math.max(0,Math.min(PRICES.length,saved.parts?.[k]|0))]))
    this.coins=Math.max(0,saved.coins|0)
    this.badges=new Set(Object.keys(AWARDS).filter(k=>saved.badges?.includes?.(k)))
    this.trials=new Set(Object.keys(TRIALS).filter(k=>saved.trials?.includes?.(k)))
    this.refused=Math.max(0,Math.min(2,saved.refused|0))
    this.theme=['day','twilight','night'].includes(saved.theme)?saved.theme:'day'
    this.stars=Array.from({length:STAGES.length+1},(_,i)=>Math.min(3,Math.max(0,Number(saved.stars?.[i])|0)))
    this.mutantStars=MUTANT_STAGES.map((_,i)=>Math.min(3,Math.max(0,saved.mutantStars?.[i]|0)))
    this.plugin=PLUGINS[saved.plugin]?Number(saved.plugin):0
  }
  get count(){return CATALOG.filter(id=>this.kills[id]).length}
  get extraCount(){return EXTRAS.filter(k=>this.kills[k]).length}
  get rig(){return Object.values(this.parts).reduce((a,b)=>a+b,0)}
  buy(key){
    const price=PRICES[this.parts[key]]
    if(!price||this.coins<price)return false
    this.coins-=price;this.parts[key]++
    if(Object.values(this.parts).every(Boolean))this.award('build')
    this.save()
    return true
  }
  award(id){
    if(!AWARDS[id]||this.badges.has(id))return false
    this.badges.add(id);this.coins+=15;this.save()
    return true
  }
  get full(){return this.count===CATALOG.length}
  get cleared(){return this.stars.slice(0,-1).filter(Boolean).length}
  get totalStars(){return this.stars.slice(0,-1).reduce((a,b)=>a+b,0)}
  get mutantCleared(){return this.mutantStars.filter(Boolean).length}
  unlocked(index,mutant=false){
    if(mutant)return !!MUTANT_STAGES[index]&&(index===0||this.mutantStars[index-1]>0)
    if(index===STAGES.length)return this.full
    return !!STAGES[index]&&(index===0||this.stars[index-1]>0)
  }
  save(){
    try{
      this.storage?.setItem(profileKey,JSON.stringify({
        seen:Object.fromEntries([...this.seen].map(k=>[k,true])),
        kills:this.kills,stars:this.stars,mutantStars:this.mutantStars,plugin:this.plugin,parts:this.parts,coins:this.coins,
        theme:this.theme,badges:[...this.badges],trials:[...this.trials],refused:this.refused
      }))
    }catch{} // Keep the current session playable if browser storage is unavailable.
  }
  discover(type){
    if(!this.seen.has(type)){this.seen.add(type);this.save()}
  }
  collect(type){
    this.seen.add(type)
    this.kills[type]++
    this.save()
    return this.kills[type]===1
  }
  complete(index,stars,mutant=false){
    const record=mutant?this.mutantStars:this.stars
    record[index]=Math.max(record[index],stars)
    this.save()
  }
}
