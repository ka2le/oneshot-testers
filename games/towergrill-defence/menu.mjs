// The menu doubles as the wave preview. Each space separates two guest orders.
// / separates the pantry order from the split-log order.
export const foods={
  onion:   ['Onion', 46,104,2,'Thin rings travel in packs. Sweep them together.'],
  pepper:  ['Pepper',72,104,3,'Score the skin with a fork to expose the inside.'],
  steak:   ['Steak', 147,74,5,'Fat flares near hot coals. Pierce or salt the thick cut.'],
  sausage: ['Sausage',84,114,3,'Curls into a fast roll. Pin it with tongs or a fork.'],
  mushroom:['Mushroom',64,98,3,'Wet caps steam nearby food cool. Salt dries them.'],
  corn:    ['Corn',87,95,4,'Flame pops an intact cob. Fork it first or catch the scatter.'],
  kernel:  ['Kernel',18,143,0,'One of six runners. They share the original tip and plate.'],
  potato:  ['Potato',127,85,4,'A cold skin resists heat. Tenderize, turn or pierce it.'],
  shrimp:  ['Shrimp',61,149,3,'Curls in the heat and sprints. Try a molasses strip.'],
  kebab:   ['Party kebab',774,49,26,'Drops a pepper, mushroom and onion in order. Catch all four.'],
  roast:   ['Icebound roast',1140,44,26,'Each icy rind sheds glaze and seasoning. Break through with long tines, a heavy plate or a jet.']
}
const code={o:'onion',p:'pepper',s:'steak',r:'sausage',m:'mushroom',c:'corn',t:'potato',h:'shrimp',k:'kebab',b:'roast'}
const summer=[
 ['Opening rings','Slide a fork beside the long board or cover both passes at the bend.','o op oo po oo p'],
 ['Stuffed peppers','A fork scores the skins for a hotter finish.','pp oop opp ppo oop pp'],
 ['The marbled cut','Pierce the steak or heat it repeatedly. Watch for dripping fat.','s pop s ooop sp pos'],
 ['A single cob','Fire bursts corn into six. Pierce it first or cover the landing.','c opp oop ppp ooop ppo'],
 ['Rolling links','Links curl up and roll faster unless pinned.','rr opor rr roop rrp ror'],
 ['Morning dew','A wet cap steams its neighbors cool. Dry them with salt.','mpm omop mmrp pomm mmp opom'],
 ['Butter & smoke','A fatty cut can flare into the cob behind it.','sc ooop sc mrro sc oprrc'],
 ['Jacket potatoes','Get through tough skins with salt, a turn or a sharp fork.','tt otp tomt tttp ttoo tts'],
 ['Shrimp cocktail','Glaze the quick tails before they curl and sprint.','hhh phho rhhh oohhh hpph hhrh'],
 ['First rush','Cover the exit. Six rings can hide a runner.','ooooo rrhr oooooo cprh oooooo srrh'],
 ['Smoke signals','Burning embers linger. A fork upstream keeps corn intact.','scc pmom scc mppom scc crcr'],
 ['Double portions','Deep heat softens a second cut on the same line.','sstt ppopo tsts mmpp stts sss'],
 ['Sticky fingers','Caramelize a glaze over iron or embers.','rhrh hhorh mmhh rrhh rhrhh hhrhh'],
 ['Cap parade','Steam and fat compete at the bend. Dry caps early.','mmms scmmo mmsm smmmc mmsm osmmc'],
 ['Afterburn','Crowds drain the pan. Heavy iron holds its heat.','oooooo ococoo ooooooo ppoooo ooooooo coocoo'],
 ['Pit crew','A long fork can drive straight through a queue.','tsts ttrrs ststs ttrtr ststs tstrs'],
 ['The dash','A sticky finish or a fast catch saves curled shrimp.','hhrrh rhhhhr hrhhr hhrhhr rhrhh hhrhhr'],
 ['Fireworks','Plan where the kernels land. All six share one tip.','sccoc ccpcp scocc ccccm scrcc ccccr'],
 ['Low & slow','Heavy cuts alternate with thin, wet caps.','ttssm mmsss stmst ssmtm ttssm sstts'],
 ['Last call','Swing wide for the rings. Keep one tool pointed at the front.','ooooohh shhhr oooooorr rhhhhr ooooohh rhrhhc'],
 ['Smokescreen','Fat, steam, then corn. Break the chain before the bowl.','smccs msmcm ssccm mmccsm ssmcc ssmccm'],
 ['Baked through','Turn big cuts on the iron. Spend before the rush.','ttsst tstsrr tttss sststt tstts sssstt'],
 ['The picnic train','Look past the steak for the last quick tails.','orhcop smmrhc osrhhh cptshr sschhr rhrhhhh'],
 ['The long skewer','The kebab sheds pepper, cap, then onion. Leave a second line.','ssrrtt ccmrss pookoo rhrhhr sscmmc rhrhh']
]
const winter=[
 ['Two doors','Upper food starts icy. The lower board is quick. Cover their meeting point.','o/o p/o o/o o/p o/o o/p'],
 ['Blue hour','Heat lasts inside the kettle. Cooking progress always stays.','po/o o/op po/o p/op po/o op/o'],
 ['Icehouse beef','Thick cuts need a deep jab or several hot contacts.','s/o po/op s/oo so/o s/oo s/po'],
 ['Snow caps','Wet caps steam the food around them. Salt stops the cloud.','mm/o mo/mp mp/mo mm/o pm/om m/mp'],
 ['Winter corn','Flame pops a cob. Vent it with a fork before the merge.','c/ mo/oo pp/op mp/mo po/oo mp/po'],
 ['The luge','Rolling sausages sprint until pinned.','p/rr or/or po/rr ro/rr rp/or pr/rr'],
 ['Cellar roots','Salt softens the skin or tongs can turn a root.','tt/o tp/po tt/oo to/or tt/op tt/pp'],
 ['Shell ice','Shrimp bolt through the hatch. Glaze holds them over heat.','pp/hh mo/hh pm/hh mp/hhh oo/hhh po/hhh'],
 ['Cracking fat','Watch the cob behind the steak at the merge.','sc/op s/ooc sc/or s/rro sc/oo sc/or'],
 ['Deep drifts','Ice and steam can overwhelm a narrow flame.','mm/mmo pm/mom mmm/mo mm/mmp mmm/mo sm/mmp'],
 ['Hatch dash','Warm shrimp curl into a sprint. Set a trap near the hatch.','o/hhhh pp/hhh or/hhh r/rhhh po/rhh rr/hhh'],
 ['Kettle lunch','The two orders meet in pulses. Catch both on the same surface.','st/rro ts/orr tt/rrs ss/roo ts/orr st/rrs'],
 ['Slush','Dry the caps before a tight turn.','sm/mmc smm/oc mc/mcm sm/mcc smm/co smm/cc'],
 ['Runaway logs','A fast catch gives the pan time to work.','tr/hrr rr/hhr tr/hhh rr/rhr tr/rhh rr/hhh'],
 ['Lights on','Crowds cool a pan. Stagger the heat.','ooo/oooo ooo/poo ooo/oooo ooo/roo ooo/oooo ooo/roo'],
 ['Frozen solid','Tenderize on the pantry side while the kettle handles the rest.','tst/rr tst/or tts/rh sst/rr sts/ro tss/hr'],
 ['The thaw','Make room for a sudden shower of kernels.','scc/oc cc/coc scc/cc cm/cco scc/cc sc/ccc'],
 ['Fire & frost','Steam above, speed below. Check the last bend.','smm/hhr msm/rhh smm/hhr msm/hhh mms/hrr ssm/hhh'],
 ['Railway cut','Heavy cuts arrive nose to tail. A deep jab can hold one still.','stt/tr tss/tt sst/tr stt/rt tss/tr sss/tt'],
 ['Hailstones','The fast lane fills first. Glaze its turn.','mo/hhhhr op/rhhh po/hhhhr or/hhhh op/hhhhr rr/hhhh'],
 ['Wind shift','Keep the cobs clear of rendered fat.','ssc/mcc smc/ccr scc/mmc ssc/ccr smc/ccc ssc/mcr'],
 ['Snowed in','Double orders collide at the kettle. Hold back the roots.','ttstst/ttrtts ssttss/rrtstt stssst/trttts',16,.53],
 ['Midnight rush','Catch the last shrimp. Upgrade to level 3 for the roast next.','smc/rrhh tts/hhr scc/rhhh stm/hrh tss/hrrh mcc/hhhh'],
 ['The icebound roast','Each new rind sheds seasoning. Use deep strokes and reapply salt.','sst/rhh scm/rrr bmm/orhh tss/hhr tmc/rhr sc/hhhr']
]
function menu(rows){
 return rows.map(([name,hint,orders,pulseGap=7.25,itemGap],i)=>{
  const list=[]
  const spacing=itemGap??(i<5?1.45:i<12?1.02:.77)
  orders.split(' ').forEach((pulse,j)=>pulse.split('/').forEach((order,lane)=>{
   ;[...order].forEach((letter,n)=>{
    const kind=code[letter], time=+(j*pulseGap+n*spacing+lane*(j%2?.25:1.05)).toFixed(2)
    list.push({kind,lane,time})
   })
  }))
  return {name,hint,list:list.sort((a,b)=>a.time-b.time)}
 })
}
export const waves={summer:menu(summer),winter:menu(winter)}

