export const cast = {
  pip:['Pip','Signmaker’s apprentice'], keeper:['Bram Holt','Bridge keeper'], kit:['Kit','Charcoal artist'],
  sella:['Sella Venn','Flood officer'], corporal:['Corporal Orin','Patrol captain'], smith:['Nim','Locksmith'],
  nurse:['Daro','Clinic steward'], miller:['Gilly Pike','Miller'], maker:['Tava','Papermaker'], beek:['Ys','Keeper of bees'],
  hero:['Inspector','Circuit watch'], rill:['Mother Rill','Patron of the free clinic']
}
export const objects = {
  twist:'Split paper twist',paper:'Stationer’s board',basin:'Wisp basin',socket:'Sluice socket',log:'Watch register',
  ledger:'Clinic accounts',seal:'Mill intake',outflow:'River steps',cart:'Linen cart',tracks:'Kiln tracks',rack:'Loading rack'
}
export const label = id => cast[id]?.[0] || objects[id]
export const initial = () => ({
  stage:'title', notes:[], transcript:[], visited:['market'], met:[], route:[], proved:{}, muted:false,
  focusNote:'', view:'street', id:'', act:'', time:0, hint:0, query:'', scroll:0
})
export const notes = {}
function item(id, source, title, icon, body) { notes[id]={source,title,icon,body} }
function quote(id, source,title,body) { item(id,source,title,source,'“'+body+'”') }
item('twist','twist','Blue paper twist','paper','A salt-blue smear in cheap rag paper. The last spark jumped from Pip’s fingers into the fold. Against the sun, the thin part makes a reed split down the middle. One edge is cut crooked.')
quote('pip','pip','Nine seconds','I’ve never learnt a spell. I found that twist under the linen cart. Just licked my finger to turn the paper. Then the sign came down and I thought, please, stay up. It did.')
item('paper','paper','Split reed mark','paper','The stationer hangs three sheets in the window. A split reed marks Reedbank stock. “Deckle and mould by Tava. Offcuts returned upriver.” There’s a nick in the right edge of the mould.')
quote('rule','keeper','The gate watch','We stop Arcain at the only bridge. Even a pinch in a keg will show. If you’ve a sample, show me your notebook. I’ll fetch the customs box.')
item('clean','basin','A farmer’s wagon','clean','A pumpkin wagon crosses the customs arch. The wisp stays bright. Ordinary ripples below. No sign of a load on the surface.')
item('test','basin','The brass box','test','Bram sealed the residue inside brass. On still water under the arch a blue shape formed, right down to the paper’s crooked edge. The wisp above never changed.')
quote('kit','kit','Kit’s sketchbook','Every dawn bell my water turns to milk. Today I was drawing the long cart. First stroke at five, second at five past. See the sheets? Flip them fast and the horse trots.')
item('dawn','kit','Five o’clock crossing','dawn','Kit’s sequence, 12 Sedge. At the first stroke a cart of long rolls enters the arch from the kilns. The basin goes white just for the crossing. It clears by the time the cart turns toward the dye yard.')
item('basin','basin','Cut in the stone','waves','Beneath the arch a low, barred mouth opens into the basin. An iron link runs up to the square drive on the bank. Little curls of fresh weed cling high on the grating.')
quote('denial','keeper','Bram’s post','At five? Right beside the crank, as required. Didn’t leave the inner bank till the second stroke. Nothing passed worth writing up.')
quote('honey','beek','An untaxed pot','I put a pot of early comb in Bram Holt’s hands. Through the outer toll grille at five, by the bell. He counted every jar twice to make the price go up. My cart and I were there till five past.')
quote('bribe','keeper','A sweet toll','Fine. I took the comb to wave her through. At the outer grille the whole five minutes, across the span from the drive. Had to walk back in sticky gloves. Put it in the book.')
item('log','log','Signed flood log','book','12 Sedge · 05.00–05.05 · Basin unreadable. Scheduled flush of town millrace. Duty instrument 47. Entered and signed Sella Venn, flood officer. A split reed is woven into each page. The flyleaf names Tava of Reedbank.')
item('roster','log','Patrol roster','book','First bell, 12 Sedge. Bram Holt, inspection arch. Sella Venn, inner bank. Orin’s patrol line has been scratched into a hole. Under the blotter, a fragment of a red clinic pass.')
quote('cover','corporal','The missing line','I crossed it out myself. Ought to have been on the bridge steps. If I tell you where I went, they’ll shut the night door for good.')
quote('clinic','nurse','Night book','Orin held a lamp for me through a birth. Came in at ten to five, left at half past. My thumbprint and his in the night book. We’d have lost two lives if he’d kept his rounds.')
quote('admit','corporal','Orin’s absence','The babe’s called Lark. First person I told was the flood officer. When I left for the clinic at ten to five she was alone on the inner bank with a canvas tool roll.')
quote('manual','sella','A sealed drive','The bridge scour is for floods. The manual drive has been sealed since thaw. No one turned it this morning. If you doubt the water order, read my entry in the watch register.')
item('stub','smith','Counterfoil 47','key','Nim’s duplicate tool stub. Replacement scour crank 47, issued 11 Sedge to S. Venn, returned 05.15 on the 12th. The third tooth has snapped. Nim has lent me the damaged crank.')
item('socket','socket','Scour drive','key','The square drive on the inner bank is within reach of the basin. Fresh bright scratches cross its dark rim. There’s a wedge of brass caught in the third notch. No sealing wire.')
item('fit','socket','A broken tooth','key','The loose brass wedge in the scour drive mates with the break on crank 47. Even the file marks run across the join. A smear of this morning’s wet silt fills the hollow behind it.')
item('ledger','ledger','Relief ledger','book','12 Sedge · 05.20 · Linen receipt L8. Under the same seal, “S. Venn, flood watch — house note, 80 crowns, discharged in full on delivery.” Mother Rill’s purple signature crosses both lines.')
quote('terms','nurse','Rill’s charity','Rill pays for every cot in here. Owns the notes on half the houses too. On delivery days her clerk comes with a list of people to forgive. The linen accounts are open, by law.')
quote('dry','miller','Millwright’s orders','I shut the race yesterday at six in the evening. Split bearing. A guild witness came over from Bellroot and waxed the lever. Run a drop through now and my lads go under with the wheel.')
item('seal','seal','Wax rubbing','wax','The intake lever is down, the race bone dry. Red wax bridges lever and post without a crack. My rubbing shows a bee with a nick in its left wing, six dots and yesterday’s date, 11 Sedge.')
quote('wax','beek','Guild witness','That’s my swarm stamp. The left wing broke the day I took office. Six dots for six in the evening, yesterday. You can’t lift that lever without splitting my wax.')
item('outflow','outflow','Two mouths','waves','The dry millrace empties well downstream of the bridge. Upstream, a much smaller channel ends directly beneath the wisp. Only the little outlet has a fresh white tide line.')
item('scour','basin','Under scour','scour','Same box, same position. Opening the bridge scour churned the surface white. The blue shape broke apart, then came back as the water settled. The wisp held steady throughout.')
quote('sale','maker','The offcut buyer','I sold crooked offcuts to the clinic carter. He brings empty linen rollers back here at dusk. Takes them out before light. Here, try my brass gauge on the rack. I know what will fit a paper spindle.')
item('cap','rack','Loose end cap','roll','Behind the paper shed, a stack of cloth rollers ready for the kiln road. A loose cap beside them bears a spiral of little punch marks. Its inner lip is dusted blue.')
item('gauge','rack','Measured at Reedbank','roll','Tava’s gauge fits the loose cap and slides a hand deep into a linen roller. A false end. Fresh blue powder on the gauge, inside the wood. The cart rut here has a double nick on alternate turns.')
item('tracks','tracks','A lame wheel','wheel','Between the paper sheds and the bridge, the broad ruts pass the charcoal kilns. White cuts on the trunks mark each turn. The left groove doubles every other turn and continues right onto the bridge.')
item('cart','cart','Clinic linen L8','roll','Dye yard. A split left rim with two iron patches. Inside the linen a hollow wooden roller opens under a spiral-punched cap. Blue dust in its bore. The seal reads “Rill Free Clinic · L8 · 12 Sedge”.')
quote('challenge','sella','On the inner bank','Yes, that’s my crank. And yes, I stood on this bank when the bell sounded. But you’ve got a broken tool and a line in a book. What do you think I did in those five minutes? Tell them. In front of everybody.')

export const has = (s,...ids)=>ids.every(id=>s.notes.includes(id))
const any = (s,...ids)=>ids.some(id=>has(s,id))
const line = (text,add=[],emotion='neutral',next=[])=>({text,add,emotion,next})
const read = (id,emotion,next)=>line(notes[id].body,[id],emotion,next)
const offer = (act,title)=>[act,title]
const movie = id=>({...read(id),movie:id})
const topics = {
  job:'What about your apprenticeship?', post:'Where were you at five?', art:'How much for a drawing?',
  river:'Where does the race empty?', bread:'How will you make flour?', bees:'Why keep the hives so high?',
  rill:'Who pays for the clinic?', night:'Who came through before light?', linen:'Where are the sheets washed?'
}
const ask = act=>offer(act,topics[act])
export const prompt = act=>act?.startsWith('@')?'Shown · '+notes[act.slice(1)].title:topics[act]||''
export function talk(s,id,act='') {
  const given = act.startsWith('@') ? act.slice(1) : ''
  const is = (...a)=>a.includes(given)
  const got = (...a)=>has(s,...a)
  const knows = (...a)=>any(s,...a)
  if (s.stage==='after' && cast[id]) return line(after[id](s),[],'happy')
  if (id==='twist') return read('twist')
  if (id==='log') return line(notes.log.body+'\n\n'+notes.roster.body,['log','roster'])
  if (id==='rack' && got('sale')) return line(notes.gauge.body,['cap','gauge'])
  if (id==='socket' && got('stub')) return line(notes.fit.body,['socket','fit'])
  if (objects[id]) return read(id==='rack'?'cap':id)
  if (id==='pip') {
    if(is('cart','gauge','cap','tracks'))return line('That’s the wheel! I heard it go ta-tunk, ta-tunk. The carter said to keep my hands off the clean sheets. Didn’t mind me picking up the litter.',[],'surprised')
    if(is('twist')||!got('pip'))return line(notes.pip.body+'\n\nThe watch calls that blue stuff Arcain. Bram’s meant to catch it all at the bridge. Will they take me away?', ['pip','twist'],'worried')
    if(act==='job')return line('Master says a good sign should outlast its maker. I’ll cut a new one with the date on it. Do you think nine little stars would look silly?',[],'happy')
    if(!given)return line('Bram tests things up at the bridge. He showed us a trapped spell once, on a school outing. Could you show him the paper?',[],'neutral',[ask('job')])
  }
  if(id==='keeper'){
    if(act==='clean')return movie('clean')
    if(act==='box')return movie('test')
    if(act==='open')return movie('scour')
    if(act==='post'||is('roster','denial'))return got('bribe')?read('bribe','worried'):read('denial','angry')
    if(is('honey','bribe'))return read('bribe','worried')
    if(is('twist','cart','gauge','cap')) {
      const sample=is('twist')?'the twist':is('gauge')?'your gauge':is('cap')?'the end cap':'that roller'
      return line(`Arcain. Lets you borrow a spell for a few minutes. Roofers live by it. Some fall when it runs out. I’ll seal a grain from ${sample} in a little paper twist, inside solid brass.\n\nEyes down, Inspector. He writes on water.`,[],'surprised',[...(!got('clean')?[offer('clean','Watch a pumpkin wagon first')]:[]),offer('box','Test the sealed box')])
    }
    if(is('kit','dawn','basin','socket','fit','log','seal','dry','outflow','test','wax','manual','scour')) {
      if(!got('test'))return line('I can run the works for you. First you need to see a reading in still water. Show me a sample of Arcain and we’ll start there.')
      return line('I’ve a service handle in the guard room. You watch from the steps. Same box, same pinch. I’ll open the bridge scour halfway through.',[],'worried',[offer('open','Run the water test')])
    }
    if(!given){
      let next=[ask('post')]
      if(got('test')) next.push(offer('box','Repeat the box test'))
      if(got('test')&&knows('kit','dawn','log','outflow','basin','socket')) next.push(offer('open','Try the bridge scour'))
      if(!got('clean'))next.push(offer('clean','Watch an ordinary crossing'))
      return got('test')?line('No toll on questions. Just don’t stand where the wheels come through.',[],'neutral',next):read('rule','neutral',next)
    }
  }
  if(id==='kit'){
    if(act==='film')return movie('dawn')
    if(act==='art')return line('A copper for a horse. Two for a face. People always want me to rub out their chins.',[],'happy',[offer('film','Flip through the dawn sketches')])
    if(!given||is('cart','kit','dawn','test','log','basin','scour'))return read('kit','happy',[offer('film','Flip through the dawn sketches'),ask('art')])
  }
  if(id==='maker'){
    if(is('twist','cap','cart','tracks','paper','log','pip','sale'))return read('sale','worried')
    if(is('gauge'))return line('Blue? We mix soot and walnut for the marbling, never blue. There are watchmen who’d swear the sun was green if it kept them in a house.',[],'angry')
    if(!given)return got('sale')?line('That gauge is yours till I shut up shop. Try the cap on the loading rack, just east of here.'):line('Mind the wet sheets! Three days to dry, half a breath to spoil. If it’s a question of stock, put something under my nose. I know every piece I’ve cut.')
  }
  if(id==='miller'){
    if(act==='river')return line('Go east down the steps, past the wheel. You can see the underside of the bridge from there too. You’ll know fresh water by the scum it leaves.')
    if(act==='bread')return line('Hand querns. At six I’ve got a dozen grandmothers coming to turn them. They’ve asked to be paid in gin.',[],'happy')
    if(is('log'))return line('A scheduled flush? I’d be hauling my men out of the river in sacks.\n\n'+notes.dry.body,['dry'],'angry',[ask('river')])
    if(!given||is('seal','manual','dry','wax','dawn','outflow'))return read('dry','angry',[ask('river'),ask('bread')])
  }
  if(id==='beek'){
    if(is('seal','wax'))return read('wax','happy',[offer('comb','Did you go to town today?')])
    if(is('honey','bribe','denial','roster','kit','dawn')||act==='comb')return read('honey','worried')
    if(act==='bees')return line('The broom flowers a fortnight later up here. When all the comb in the valley tastes of smoke, ours still tastes of sunshine.',[],'happy')
    if(!given||is('dry','log'))return line('I keep the guild seal up here in a hive with a queen who hates strangers. Bring a rubbing if there’s a mark you need read.',[],'neutral',[offer('comb','How do you get honey to market?'),ask('bees')])
  }
  if(id==='corporal'){
    if(is('clinic','admit'))return read('admit','worried')
    if(is('roster','log','cover'))return got('admit')?read('admit','happy'):read('cover','angry')
    if(act==='rill'||is('terms','ledger'))return line('Mother Rill. Made her first fortune lending seeds in the famine, her second lending money to buy the seeds back. You’ll find her face on every pillowcase in the ward.')
    if(!given)return got('admit')?line('I’ll take my stripes off myself. But I won’t give them the mother’s name.'):line('I keep the bridge patrol moving. Bram’s on the arch. Venn sees to the river. You can check the register behind me. Mind the wet ink.',[],'worried',[ask('rill')])
  }
  if(id==='nurse'){
    if(is('roster','cover','clinic','admit')||act==='night')return read('clinic','angry')
    if(act==='linen'||is('cart','sale','dawn','cap','gauge'))return line('Down in the dye yard. Cart waits there till dusk, then it goes back over the bridge. They charge us by the roll. Rill says it saves on counting.')
    if(!given||is('ledger','terms','twist'))return read('terms','worried',[ask('night'),ask('linen')])
  }
  if(id==='smith'){
    if(is('fit')||is('socket')&&got('stub'))return got('fit')
      ?line('The same file stroke on both halves? Then I won’t need my eyeglass. Keep that tooth safe. I’ve only ever made one handle with that fault.',[],'surprised')
      :line('Leave the wedge where it is. Take the broken crank back to the bank and see if the file marks meet. I’ll need to swear to the join.')
    if(is('log','stub'))return line('Instrument number, right there in the margin. I keep the other half. Look at that bite out of the brass. If you find the piece, try the join while it’s still in place.\n\n'+notes.stub.body,['stub'],'surprised')
    if(!given||is('manual','socket','roster','admit'))return line('The bridge drive takes a special crank. Every tool I issue to the watch has a number, cross-signed in the day’s water orders. Show me a signed entry and I can pull its stub.')
  }
  if(id==='sella'){
    if(got('challenge'))return read('challenge','angry')
    if(is('fit','stub','wax','log','seal','scour','socket','outflow','admit','ledger','dry','manual')&&got('fit')&&knows('wax','outflow','dry','seal')){
      if(got('ledger'))return read('challenge','angry')
      return line('I signed out a tool. I sign out tools every week. Why would I risk my post for a cart of clean linen? Check who paid for the linen if you want to follow the money.',[],'worried')
    }
    if(is('socket','fit','stub'))return line('A service handle fits there too. Ask Bram. Unless you can put a particular tool in that drive and tell me what became of the mill water, we’re done.',[],'angry')
    if(is('log','wax','scour','outflow','dry','seal','dawn'))return line('You dispute the mill order? Then show me what turned the drive. The watch locksmith can account for every handle in town.',[],'angry')
    if(is('ledger'))return line('It’s my father’s house. Eighty crowns against the deed. She’s free to wipe it off the books if she likes. Ask her why.',[],'worried')
    if(is('cart','terms'))return line('Rill sends clean sheets to a ward full of sick people. Her stamp’s on every roll. Have you tried the clinic accounts? They’re public.',[],'neutral')
    if(!given)return read('manual')
  }
  if(given) {
    const replies={keeper:'I can swear to what happens in my arch. That belongs to someone else’s beat.',kit:'I only draw what I can see from the steps. Do you want to see the cart again?',maker:'If there’s a watermark in that, you’ll have to hold it up higher.',pip:'I didn’t see that from my ladder, Inspector.',miller:'You’ll have to ask about that on your own time. My wheel is in bits.',beek:'I can speak for my own wax and my own pots. I won’t gossip.',corporal:'It’s the names on the roster I answer for.',smith:'That won’t do as an order. I need a tool number and a signature.',nurse:'I can only open the ward books for somebody who came in here.',sella:'Stick to the river, Inspector. That’s my department.'}
    return line(replies[id],[],'neutral')
  }
  return talk(s,id)
}

// Knowledge only changes on actually seeing a page or the end of a scene.
export function record(s,id,response){
  if(cast[id]&&!s.met.includes(id))s.met.push(id)
  const added=[]
  for(const key of response.add)if(!has(s,key)){
    s.notes.push(key); added.push(key)
    s.focusNote=key;s.scroll=0;s.hint=0;s.objection=''
  }
  if(cast[id]&&!response.movie&&!s.transcript.some(r=>r.id===id&&r.text===response.text)){
    s.transcript.push({id,text:response.text,prompt:prompt(s.act)})
  }
  return added
}

export const stations=['reed','kilns','gate','dye']
export const routeLabels=['Where did the load start?','Which way did it leave?','Where did it enter town?','Where was it unloaded?']
const routeProof=[['gauge','sale'],['tracks'],['dawn'],['cart']]
export function connect(s,id){
  const n=s.route.length
  if(stations[n]!==id)return ({
    market:n===3?'Pip found one scrap there. Where did the whole consignment go?':'One scrap in a market doesn’t place the load on this part of the road.',
    clinic:has(s,'cart')?'A destination on a seal is a claim. Where can you put the cart itself?':'Who owns the linen is one question. Where did the wheels go?',
    mill:'The mill takes grain. Can you place a linen wagon on its floor?',
    watch:'The watch records deliveries. No wheel ruts lead into the office.',
    bell:'The hillside path narrows to a footway. A laden wagon needs a broader track.',
    gate:'What road brought the cart to the bridge?',
    reed:'The paper sheds are on the far side of the water.',
    kilns:'There is no loading rack at the kilns. Follow the tracks back to their source.',
    dye:'A cart found in town doesn’t explain how it got across.'
  })[id]
  if(!has(s,...routeProof[n]))return [
    'How do you know the rollers were loaded here? Ask the papermaker about the load and try her gauge at the rack.',
    'Which wheel used that road? Look for a mark in the ground.',
    'We need a witness to the crossing. Who was watching at five? See the event through their eyes.',
    'What did the load look like on arrival? Examine the cart itself.'
  ][n]
  s.route.push(id)
  return ''
}

export const questions=[
  {id:'method',title:'Why did the cart pass?',choices:{
    lead:'The metal inside the rollers hid the powder.',sleep:'The dawn bell put the wisp to sleep.',surface:'The reading was lost in broken water.',empty:'The cart crossed with empty rollers.'},
    errors:{lead:'Try solid brass at the gate. Would another layer be enough?',sleep:'Look at the creature above the cart from first bell to last.',empty:'The inside of the cap tells a different story. Compare both ends of the road.'},accept:['surface']},
  {id:'experiment',title:'Show us a test that reproduces the failure.',accept:['scour'],error:'Keep the powder constant. Change just the condition you think hid it. The keeper can arrange a trial.'},
  {id:'race',title:'What rules out the scheduled mill flush?',accept:['wax','outflow','seal'],error:'The miller’s word is contested. Show where the water runs or what kept it back.'},
  {id:'guard',title:'Who operated the drive?',choices:{keeper:'Bram Holt',sella:'Sella Venn',corporal:'Corporal Orin'},accept:['sella'],
    errors:{keeper:'Taking a toll and turning a crank are different charges. Check the honey trade at the outer grille with Bellroot.',corporal:'The missing patrol is suspicious. Check the clinic night book against the watch roster.'}},
  {id:'use',title:'Place that guard’s tool in the drive.',accept:['fit'],error:'A tool on loan can lie unused. Does a piece of it remain on the inner bank?'},
  {id:'post',title:'Who places the officer at the water?',accept:['challenge','admit','roster'],error:'Show a duty assignment or an account from somebody who stood there.'},
  {id:'pay',title:'What did the officer gain on delivery?',accept:['ledger'],error:'Look for a transaction tied to the load. A delivery number is worth more than a rumour.'}
]
export function answer(s,q,key){
  if(q.id==='guard'&&!has(s,'fit'))return 'A name alone won’t carry a charge. What did the tool leave behind in the socket? Compare it with the watch records.'
  if(!q.accept.includes(key)){
    if(key==='keeper'&&q.id==='guard'&&!any(s,'bribe','honey'))return 'Can you account for those five minutes? Ask a trader who paid at the outer grille that morning.'
    if(key==='corporal'&&q.id==='guard'&&!any(s,'cover','roster','admit','clinic'))return 'Where did the patrol go at first bell? Check the day’s roster.'
    if(key==='test'&&q.id==='experiment')return 'That shows the wisp working. Can you make the reading fail with the very same box?'
    if(key==='log'&&q.id==='race')return 'That is the entry being challenged. Who can verify what happened at the intake?'
    if(key==='stub'&&q.id==='use')return 'Number 47 was issued. Can you match the damage to the drive itself?'
    if(key==='seal'&&q.id!=='race')return 'That wax was on the mill lever, downstream of the bridge.'
    return q.errors?.[key]||q.error
  }
  if(q.id==='race'&&key==='seal'&&!any(s,'wax','outflow','dry'))return 'When was that wax put on? Find its maker or establish where the race runs.'
  s.proved[q.id]=key
  return ''
}

export function tip(s) {
  const got=(...a)=>has(s,...a), anyOf=(...a)=>any(s,...a)
  if(!got('twist'))return ['What fell when the spell broke?','Examine the split paper at Pip’s feet in the market.']
  if(!got('test'))return ['Who handles dangerous goods on the way into town?','Open the notebook with Bram at the bridge gate and show him the blue paper twist. Test the box.']
  if(!got('dawn'))return ['Has anybody kept a picture of the crossing?','At the bridge, ask Kit to flip through the dawn sketches.']
  if(!got('cart'))return ['Where does the cart turn in the last sketch?','Check the linen cart in the dye yard.']
  if(!got('sale'))return ['Who made the paper? Hold it to the light and check the stationer’s mark or the register.','At Reedbank, present the twist or the linen evidence to Tava.']
  if(!got('gauge'))return ['What could pass for a spindle?','Try Tava’s gauge at the loading rack in Reedbank.']
  if(!got('tracks'))return ['Compare the left wheel with the ruts outside town.','Examine the ground at the charcoal kilns.']
  if(!got('log'))return ['What does the watch say happened at five?','Read the register outside the watchhouse.']
  if(!anyOf('wax','outflow')&&!got('seal','dry'))return got('seal')?['Who cut the stamp on the lever?','Bring the wax rubbing to Ys in Bellroot.']:['Did anyone at the mill see the flush?','Check the lever and talk to the miller or compare both outlets at the river steps.']
  if(!got('scour'))return ['Could you reproduce the dawn crossing with a known sample?','Show Bram the flood log or the dawn sketches and run a water test.']
  if(!got('stub'))return ['A number in the register must be recorded twice.','Show the signed flood log to Nim outside the watchhouse.']
  if(!got('fit'))return ['Where could that tooth have gone?','Take the damaged crank back to the socket on the bank by the gate.']
  if(!got('ledger'))return ['Who stands to gain from a delivery?','Compare the delivery seal to the accounts at the clinic.']
  if(!got('challenge'))return ['Whose statement can you now dispute?','Present the broken tooth to the flood officer by the basin.']
  return ['Lay out the journey on the town map. Take it from the very beginning.','Use “Reconstruct” at the bridge. Start where the rollers were packed. Your notes are available at the hearing.']
}

export const after={
  pip:s=>'Nine stars! The new sign’s got two chains and a safety loop too. Want to see the back? I carved my name.',
  keeper:s=>'Six weeks sweeping the span. All for a pot of comb. I’m going to learn to like porridge plain.',
  kit:s=>'The watch bought my dawn pictures! Now I’m drawing people who come to stare at the water.',
  sella:s=>'I’m waiting for the circuit judge. The house goes to auction on Monday. Will you see that my father’s chair stays with us?',
  corporal:s=>'One stripe down. Lark and her mum came to wave at me today. Worth it.',
  smith:s=>'Two handles, two officers and both have to sign. I’ll sleep better.',
  nurse:s=>s.relief==='fund'?'The market purse bought us a month. Every bed filled, every window open.':'We’re on short hours. The guilds have promised linen. I keep the receipt on the night desk.',
  miller:s=>'Bearing’s fixed, finally. That’s me in the register today. You can watch me sign.',
  maker:s=>'I make the new numbered seals. Thin enough to see the fibres right through.',
  beek:s=>'Paid the duty this morning. It’s cheaper than giving Bram a jar.'
}
