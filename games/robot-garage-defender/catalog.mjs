// Power is expressed in cells. All timers except tick are seconds.
const tower=(name,desc,range,shot,period,damage,cap,drip,branches,cost=150,r=26)=>({name,desc,range,shot,period,damage,cap,drip,branches,cost,r})
const gadget=(name,cost,desc,range,arm=0.8,charges=1)=>({name,cost,desc,range,r:16,arm,charges})
export const ITEMS={
 nail:tower('Nail-driver','Pierces 2 in a line. Targets exposed armor first.',224,12,1.9,54,48,3.2,[
 ['Flywheel','Punch through 4 · +55% hit','Titanium · +125% hit, 6 deep'],
 ['Belt feed','35% less delay · 10 cells','Speed belt · 52% less delay, +30% hit']]),
 rotor:tower('Drum rotor','Spins up for 1.2s, then sweeps the whole ring. Strong against skimmers, weak against insulation.',153,8,1.25,24,40,4,[
 ['Wide vane','+40 reach · +32% hit','Planetary · +64 reach, +80% hit'],
 ['Hot winding','35% less delay · +10% hit','Overdrive · twice as fast, +35% hit']]),
 jammer:tower('Tape jammer','Strikes one model in range and nearby copies. +65% against open armor.',192,10,1.55,32,40,3.8,[
 ['Double deck','2 models · +20% hit','Mixtape · 2 models, +75% hit'],
 ['Feedback','+70% hit on one model','Boot loop · +145% hit, stuns briefly']]),
 reel:tower('Reel bot','Link to the fuse or another reel. Feeds up to 10 cells/s to nearby tools.',227,0,0,0,0,0,[
 ['Long lead','+70 reach and feed length','Roof line · +145 reach and feed length'],
 ['Splitter','16 cells/s on branch','Copper bus · 23 cells/s on branch']],95,23),
 bank:tower('Battery cart','Saves spare current. Shares 10 cells/s with tools running low, even off grid.',177,0,0,0,90,1.7,[
 ['Jump leads','Priority tools gain up to 18/s','Booster · 26/s, +75 capacity'],
 ['Power strip','+60 radius and +4/s','Surge · +90 radius and +10/s']],90,24),
 barcode:tower('Label maker','Fakes inspections. Front group stops for 1.8s with hatches open. Limited repeats.',170,8,6,0,32,1.1,[
 ['Queue','Wider group · 2.6s stop','Recall · 3.4s, marks up to 9'],
 ['Rear seam','Heavies first · 2× exposed time','Audit · 3× exposed time and burns plating']],105,22),
 mine:gadget('Washer mine',20,'First contact sprays a cluster. One scout can waste it.',108),
 glue:gadget('Glue bomb',20,'First wheels burst it. Slows wheels by 78% for 4s in a 9s pool. No effect on hover.',99),
 seal:gadget('Warranty seal',25,'Once per plated unit. Opens a hatch for 14s and tears off 30% hull (15% on inspector).',30),
 pack:gadget('Jump pack',35,'Clip to a powered tool or battery gun. Three bursts when the cell runs dry.',0,0,3),
 tape:gadget('Trip cassette',40,'Holds each group for 2.8s. Three trips with a 4s reset.',113,1,3),
 bomb:gadget('Bolt bomb',20,'Live throw · aim 0.65s ahead. Hits a tight pack.',95,0),
 laser:gadget('Cutting laser',50,'Live cut · drag across the aisle. Burns through every chassis along the beam.',38,0)
}
export const GLOBALS={
 magazine:{name:'Printed magazine',cost:85,desc:'New cassettes and jump packs carry 4 charges instead of 3.'},
 adhesive:{name:'Resin mix',cost:60,desc:'New glue pools last 13s. Wheel trails last 6s instead of 4s.'},
 optical:{name:'Optical switch',cost:55,desc:'New mines wait for at least 3 chassis in the blast.'},
 fuse:{name:'Second fuse',cost:135,desc:'Mains output rises from 15 to 26 cells/s across all feeders.'},
 regen:{name:'Brake dynamo',cost:115,desc:'Each kill returns 4 cells to each tool within 160 px.'},
 library:{name:'Tape library',cost:120,desc:'Jammers echo to matching models 90 px farther out.'},
 bearings:{name:'Light bearings',cost:140,desc:'All powered shots cost 20% fewer cells.'}
}
const bot=(name,hp,speed,bounty,life,desc)=>({name,hp,speed,bounty,life,desc})
export const BOTS={
 screw:bot('Spindle',38,67,6,1,'Metal shells roll in step. Sweep them together.'),
 courier:bot('Foldwheel',65,132,5,1,'Sprints past gates. Glue grips the rubber wheels.'),
 hauler:bot('Porcelain',194,49,8,2,'Plated. Resists sweeps and blasts. Try nails or a false seal.'),
 medic:bot('Patch unit',116,64,7,1,'Repairs a neighbor every 2s. Aim at the green beacon.'),
 hover:bot('Skimmer',93,105,6,1,'Floats over glue. Magnets hit its coils 60% harder.'),
 scout:bot('Surveyor',27,105,4,1,'Tests the route alone. Can spend a mine.'),
 insulated:bot('Cork shell',115,70,6,1,'Insulation rejects 72% of magnetic damage until opened.'),
 supervisor:bot('Foreman',420,53,14,3,'Stops to reorder a batch, exposing its own plating.'),
 boss:bot('Quality inspector',1260,39,65,16,'Rejects the whole workshop. Two shield breaks. Stop it at all costs.')
}
const w=(title,hint,...groups)=>({title,hint,groups:groups.map(([kind,count,at,gap=1,lane=0])=>({kind,count,at,gap,lane}))})
export const WAVES=[
 w('Loose screws','Fit one tool on a mat by the U-turn. Batteries work without a cable.',['screw',4,0,3.4],['screw',5,17,2.4]),
 w('Rubber soles','Catch wheels with glue just inside your tool’s reach.',['screw',5,0,1.4],['courier',4,11,.85],['screw',5,23,1.4]),
 w('Handle with care','Ceramic treads shrug off glue. Expose one with a warranty seal.',['hauler',1,0],['screw',9,5,1.1],['hauler',2,19,6]),
 w('Overnight express','Two rubber sprints. Save glue for the second batch or cut the aisle.',['courier',7,0,.53],['courier',10,20,.48]),
 w('Test purchase','A surveyor clears the strip before the swarm. Let it pass first.',['scout',1,0],['screw',14,7,.55],['medic',2,9,5],['hauler',3,20,4]),
 w('Packing foam','Cork shuts out magnets. Inspect the shells or line up a shot.',['insulated',5,0,2.1],['screw',10,13,.75],['insulated',5,23,1.6]),
 w('Side door opens','Follow the striped gate. The side feed skips the lift and meets the main line.',['screw',9,0,1.2],['screw',6,16,2,1],['hauler',3,23,3]),
 w('Cross traffic','Haulers take the long way. Glue the side feed for rubber wheels.',['hauler',5,0,4],['courier',7,10,.6,1],['medic',2,20,5],['courier',7,34,.5,1]),
 w('Air freight','Skimmers clear the glue. Trip their radios at the merge.',['hover',6,0,1.4],['insulated',4,8,2],['hover',6,20,1.4,1],['hauler',3,25,3]),
 w('Middle management','Watch the foreman pop its lid at inspection points.',['supervisor',2,0,16],['screw',12,4,.85],['medic',3,7,6],['hauler',4,27,3,1]),
 w('Wrong address','Overdrive runs 75% faster and jams one at a time. Glue restores the group signal.',['courier',11,0,.55],['insulated',7,10,1],['insulated',7,22,1,1],['courier',10,40,.5,1]),
 w('Repair café','Patch units stitch the convoy back together. Break their formation.',['hauler',6,0,3],['medic',6,1,3],['hauler',5,26,3,1],['medic',3,27,3,1]),
 w('Static season','Two insulated loads. Listen for the quick skimmers between them.',['insulated',9,0,1.25],['hover',8,7,1],['insulated',8,22,1.1,1],['hover',7,36,1,1]),
 w('Warranty void','Keep the ceramic train in sight. A deep flywheel can punch down the aisle.',['supervisor',2,0,8],['hauler',8,3,1.7],['supervisor',1,20,1,1],['hauler',6,29,1.7,1]),
 w('Rush hour','Let the scouts pass. Trip or blast the overdrive wheels to sync their signals.',['scout',2,0,5,1],['courier',14,7,.42],['hover',10,13,1],['courier',14,24,.42,1],['courier',10,43,.48,1]),
 w('Mixed pallet','The foreman staggers repairs. Look for an open seam.',['supervisor',3,0,9],['medic',5,2,3],['insulated',8,6,1.3],['hauler',6,18,3,1],['hover',7,33,1.2,1]),
 w('Last collection','Conserve power for the final convoy from the right.',['hauler',7,0,2.2],['insulated',10,3,1.35],['medic',5,7,2],['courier',11,19,.6,1],['supervisor',3,26,6,1],['insulated',7,37,.9,1]),
 w('Final inspection','Break both shell locks. The inspector accelerates after its second audit.',['boss',1,0],['medic',5,2,2.6],['hauler',5,6,1.6],['courier',9,13,.65,1],['insulated',9,28,1,1],['hover',7,41,1,1])
]




