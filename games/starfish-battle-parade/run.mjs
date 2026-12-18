import {createFight, advance, stats} from './combat.mjs'
import {encounter, recovery, offers, payout, markets, levels} from './content.mjs'

export const zones = ['Sunbeam Shoals','Jellylight Gardens','Crown Trench']
export const walkTime=n=>n===1?950:n===30?2050:1280
export const styles = {basic:'All-rounder',jab:'Quick jab',crack:'Shell cracker'}
export const costs = {power:[6,16,30],life:[5,13,26],stall:4,reroll:3,teacher:4,jab:1,crack:2}
export const saveKey = 'starfish-battle-parade.v1'
export function fresh(){
  return {
    wallet:{shells:0,pearls:0},
    school:{power:0,life:0,stall:false,reroll:false,teacher:false,jab:false,crack:false},
    style:'basic',record:{runs:0,best:0,titles:0}, sound:true,speed:1,run:null
  }
}
export function cost(s,id){
  return Array.isArray(costs[id]) ? costs[id][s.school[id]] : (!s.school[id] && costs[id])
}
export const currency = id => Array.isArray(costs[id])?'shells':'pearls'
export function train(s,id){
  if (s.run && s.run.state!=='result') return false
  if (id==='basic' || (styles[id] && s.school[id])) {
    s.style=id
    return true
  }
  const c=cost(s,id), key=currency(id)
  if (!c || s.wallet[key]<c) return false
  s.wallet[key]-=c
  if (key==='shells') s.school[id]++
  else s.school[id]=true
  if(styles[id]) s.style=id
  return true
}
export function kit(s,style=s.style){
  return {style,power:12+s.school.power,life:100+s.school.life*10,perks:{}}
}
export function start(s,seed) {
  const build=kit(s)
  s.run={state:'walk',seed,build,f:null,wins:0,hp:stats(build).maxHp, rerolled:false, 
    t:0, elapsed:0, events:[],dealt:{},taken:{}, reward:null, scroll:0}
  prepare(s.run)
}
function prepare(r) {
  r.n=r.wins+1
  r.foe=encounter(r.seed,r.n)
  r.f=createFight(r.build,r.hp,r.foe.enemies,(r.seed^(r.n*389))>>>0)
  r.events=[]
  r.taken={}
  r.lastHit=null
}
function change(r,state) {
  r.elapsed=0
  r.state=state
}
function deal(s){
  const r=s.run
  r.options=offers(r.seed,r.wins,r.build,s.school,r.again)
}
export function reroll(s){
  const r=s.run
  if(r.state!=='choice'||r.wins===1||!s.school.reroll||r.rerolled)return false
  r.rerolled=r.again=true
  deal(s)
  return true
}
export function choose(s,id){
  const r=s.run
  if(r.state!=='choice'||!r.options.includes(id))return false
  const p=r.build.perks,prev=stats(r.build)
  p[id]=(p[id]||0)+1
  r.hp+=stats(r.build).maxHp-prev.maxHp
  r.picked=id
  r.options=null
  prepare(r)
  change(r,'walk')
  return true
}
export function experience(wins){
  const last=levels.filter(x=>x<=wins)
  const from=last.at(-1)||0, to=levels[last.length]
  return {level:last.length+1, current:wins-from, needed:to?to-from:0}
}
function finish(s){
  const r=s.run
  if(r.reward)return
  r.reward=payout(r.wins,r.build)
  s.wallet.shells+=r.reward.shells
  s.wallet.pearls+=r.reward.pearls
  s.record.runs++
  s.record.best=Math.max(s.record.best,r.wins)
  if(r.wins===30) s.record.titles++
  change(r,'result')
}
function progress(s){
  const r=s.run
  if(!r.f.outcome) return
  if(r.f.outcome==='win') r.wins++
  for(const [key,val] of Object.entries(r.f.dealt)){
    r.dealt[key]=(r.dealt[key]||0)+val
  }
  r.hp=r.f.hero.hp
  r.recovered=0
  if(r.f.outcome==='win' && r.wins<30){
    r.recovered=Math.min(recovery(r.wins,r.build),r.f.hero.maxHp-r.hp)
    r.hp+=r.recovered
  }
  change(r,'ko')
}
// All inputs and all fight transitions run on this clock. No wall time in a save.
export function step(s,dt){
  const r=s.run, cues=[]
  if(!r||r.state==='result')return cues
  const old=r.elapsed
  r.elapsed+=dt
  r.t+=dt
  r.events=r.events.filter(e=>r.t-e.at<1300)
  switch(r.state){
    case 'walk': {
      const duration=walkTime(r.n)
      r.scroll+=dt/duration
      if(old<duration-280&&r.elapsed>=duration-280)cues.push('bell')
      if(Math.floor(old/255)!==Math.floor(r.elapsed/255))cues.push('step')
      if(r.elapsed>=duration) change(r,'fight')
      break
    }
    case 'fight':{
      const events=advance(r.f,dt)
      for (const e of events) {
        const at=r.t+e.time-r.f.time
        r.events.push({...e,at})
        if(e.type==='damage'&&e.target==='hero'&&e.amount>0) {
          const key=e.source==='thorns'?'thorns':e.actor
          r.taken[key]=(r.taken[key]||0)+e.amount
          r.lastHit={key,amount:e.amount}
        }
        if(e.type==='land'||e.type==='cast'||e.type==='dart'||e.type==='break'||e.type==='heal'||e.type==='crit'||e.type==='phase') cues.push(e.type==='cast'?e.source:e.type==='land'?(e.actor==='hero'?'hit':'ow'):e.type)
        if(e.type==='damage'&&e.source==='thorns')cues.push('thorns')
      }
      if(r.f.outcome){
        progress(s)
        cues.push(r.f.outcome==='loss'?'loss':r.wins===30?'title':'win')
      }
      break
    }
    case 'ko':
      if(old<430&&r.elapsed>=430&&r.recovered>0)cues.push('heal')
      if (r.elapsed>=(r.wins===30?3200:r.f.outcome==='loss'?1600:1020)){
        if(r.wins===30||r.f.outcome==='loss')finish(s)
        else {
          prepare(r)
          r.picked=null
          if(markets.includes(r.wins)||levels.includes(r.wins)){
            r.again=false
            deal(s)
            change(r,'choice')
            cues.push('offers')
          } else change(r,'walk')
        }
      }
      break
  }
  return cues
}
