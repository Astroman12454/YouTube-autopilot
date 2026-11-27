import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {directNarrative,inferIntent} from './auto_director.mjs';import {buildCatalog} from './art_library.mjs';import {buildStageCatalog} from './stage_library.mjs';import {compileFilm} from './director.mjs';import {validateProject} from './engine.mjs';
const fixture=JSON.parse(readFileSync(new URL('./auto-direction.example.json',import.meta.url),'utf8'));
test('directed timed sentences compile to full timeline',()=>{const a=buildCatalog(),s=buildStageCatalog(),d=directNarrative(fixture,a,s),p=validateProject(compileFilm(d.plan,a,s).project);assert.equal(p.frames,425);assert.equal(d.coverage.sentences.length,6);assert.ok(p.events.some(e=>e.type==='ring'))});
test('unknown intent is not replaced by meaningless scene',()=>{assert.equal(inferIntent('Something complicated happens.'),null);assert.throws(()=>directNarrative({...fixture,lines:[{text:'Something complicated happens.',frames:60,stage:'study',subject:'viewer'}]},buildCatalog(),buildStageCatalog()),/Unsupported or ambiguous/)});

test('audible conversation gives the declared speaker the speaking pose and camera', () => {
 const input={id:'speaker-blocking',cast:{a:'analyst',b:'friend'},lines:[
  {text:'Your friend tells you to wait.',frames:50,stage:'study',intent:'conversation',subject:'a',other:'b',speaker:'b'}
 ]};
 const {plan}=directNarrative(input,buildCatalog(),buildStageCatalog());
 const [beat]=plan.beats;
 assert.deepEqual(beat.actors.map(({id,action,lookAt})=>[id,action,lookAt]),[
  ['a','listen','b'],['b','talk','a']
 ]);
 assert.equal(beat.shots[0].focus,'b');
});

test('flashlight sweep creates a held resource and a practical bound to its angle track',()=>{
 const st=buildStageCatalog(),art=buildCatalog();
 const {plan}=directNarrative({id:'flashlight',visualStyle:'noir',cast:{a:'analyst'},lines:[
  {text:'Your flashlight sweeps the hall.',intent:'look',stage:'horror_hall',frames:90,subject:'a'}
 ]},art,st);
 const [beat]=plan.beats;
 const torch=beat.props.find(p=>p.id===beat.practicalMotion.sourceProp);
 assert.equal(torch.asset,'prop_flashlight');
 assert.equal(torch.holder,'a');
 assert.ok(torch.tracks.angle[0].v<0&&torch.tracks.angle.at(-1).v>0);
});

test('noir director frames the basement recess and returns to the same authored location',()=>{
 const stages=buildStageCatalog(),art=buildCatalog();
 const {plan}=directNarrative({id:'basement-coverage',visualStyle:'noir',cast:{a:'analyst'},lines:[
  {text:'You are in the basement.',intent:'establish',frames:90,subject:'a'},
  {text:'You look into the dark doorway.',intent:'look',frames:75,subject:'a'}
 ]},art,stages);
 assert.equal(plan.beats[0].stage,'horror_basement');
 assert.equal(plan.beats[1].location,plan.beats[0].location);
 assert.deepEqual(plan.beats[1].actors[0].lookAt,[292,467]);
 assert.deepEqual(plan.beats[1].shots.map(s=>s.focus),['a','doorway']);
 assert.equal(plan.beats[1].shots.reduce((sum,s)=>sum+s.frames,0),75);
});

test('literal uncanny actions are directed, while speculation stays human',()=>{
 const art=buildCatalog(),stages=buildStageCatalog();
 const input={id:'unnatural-face',visualStyle:'noir',cast:{a:'relative'},lines:[
  {text:'You look at the stranger, as if his face stretches.',intent:'look',stage:'horror_entry',subject:'a',frames:60},
  {text:'His face stretches.',subject:'a',frames:75}
 ]};
 const {plan}=directNarrative(input,art,stages);
 assert.equal(plan.beats[0].creatureReveal,undefined);
 assert.equal(plan.beats[1].creatureReveal.kind,'distorted');
 assert.equal(plan.beats[1].shots[1].role,'uncanny_reveal');
});

test('a noir episode can contrast a natural listener with an unsettling speaker and a spatial sound',()=>{
 const art=buildCatalog(),stages=buildStageCatalog();
 const {plan}=directNarrative({id:'uneasy-room',visualStyle:'noir',
  cast:{a:'analyst',b:'relative'},characterProfiles:{a:'natural',b:'unsettling'},lines:[
   {text:'The visitor tells you to wait.',intent:'conversation',subject:'a',other:'b',speaker:'b',stage:'horror_entry',frames:90},
   {text:'A scratching sound comes from the door.',intent:'look',subject:'a',frames:60}
  ]},art,stages);
 const first=plan.beats[0].actors;
 assert.equal(first.find(a=>a.id==='a').uneasyAround,'b');
 assert.equal(first.find(a=>a.id==='b').uncanny,true);
 const {project}=compileFilm(plan,art,stages);
 assert.equal(project.sets.beat_0.layers.find(l=>l.id==='a').uncanny,false);
});

test('described room noises and fixture flicker compile to distinct positioned cues',()=>{
 const art=buildCatalog(),stages=buildStageCatalog();
 const {plan}=directNarrative({id:'room-acoustics',visualStyle:'noir',cast:{a:'analyst'},lines:[
  {text:'You hear scratching behind the closed door.',stage:'horror_entry',frames:90,subject:'a'},
  {text:'The lamp flickers.',frames:90,subject:'a'}
 ]},art,stages);
 const {project}=compileFilm(plan,art,stages);
 const scratch=project.events.find(e=>e.type==='door_scrape'),buzz=project.events.find(e=>e.type==='fixture_buzz');
 assert.deepEqual(scratch.origin,[357,445]);
 assert.ok(scratch.pan>0&&scratch.frame<90);
 assert.ok(buzz.frame>90&&buzz.pan>scratch.pan);
 assert.deepEqual(project.shots.find(shot=>shot.a>=90).practicalMotion.source[0][1],[490,239]);
});

test('noir directs an opening house door, preserves it across cuts, and closes it with a latch',()=>{
 const art=buildCatalog(),stages=buildStageCatalog();
 const {plan}=directNarrative({id:'house-doors',visualStyle:'noir',cast:{a:'analyst'},lines:[
  {text:'You wait at the front door.',intent:'wait',subject:'a',stage:'horror_entry',frames:60},
  {text:'The front door inches open.',subject:'a',frames:90},
  {text:'You wait another moment.',subject:'a',intent:'wait',frames:45},
  {text:'The door swings shut.',subject:'a',frames:90}
 ]},art,stages);
 assert.equal(plan.beats[1].shots.at(-1).role,'house_door');
 const {project}=compileFilm(plan,art,stages);
 const door=i=>project.sets['beat_'+i].layers.find(l=>l.id==='house_front_door');
 assert.equal(door(1).tracks.open[0].v,0);
 assert.equal(door(2).open,.84);
 assert.equal(door(3).tracks.open[0].v,.84);
 assert.equal(door(3).tracks.open.at(-1).v,0);
 assert.ok(project.events.some(e=>e.type==='latch'&&e.source==='house_front_door'));
});

test('a kitchen drip lands on a continuous clock and stops when the tap stops',()=>{
 const art=buildCatalog(),stages=buildStageCatalog();
 const {plan}=directNarrative({id:'sink',visualStyle:'noir',cast:{a:'analyst'},lines:[
  {text:'The faucet drips.',stage:'horror_kitchen',subject:'a',frames:68},
  {text:'You listen.',intent:'wait',subject:'a',frames:52},
  {text:'The faucet stops dripping.',subject:'a',frames:50}
 ]},art,stages);
 const {project}=compileFilm(plan,art,stages);
 assert.deepEqual(project.events.filter(e=>e.source==='kitchen_faucet').map(e=>e.frame),[13,52,91]);
});

test('a literal apparition waits in a subjective frame with a pause in music',()=>{
 const art=buildCatalog(),stages=buildStageCatalog();
 const {plan}=directNarrative({id:'watcher',visualStyle:'noir',cast:{a:'analyst'},lines:[
  {stage:'horror_hall',subject:'a',frames:100,text:'A figure stands in the dark doorway, then vanishes.'}
 ]},art,stages);
 assert.equal(plan.beats[0].shots.at(-1).pointOfView,'a');
 const {project}=compileFilm(plan,art,stages);
 const watcher=project.sets.beat_0.layers.find(l=>l.type==='watcher');
 assert.equal(watcher.from,54);
 assert.equal(watcher.exit,83);
 assert.equal(project.audioSections.length,3);
 assert.ok(project.audioSections[1].musicGain<project.audioSections[0].musicGain);
 assert.equal(project.audioSections[1].ambience,project.audioSections[0].ambience);
});

test('an inferred reflected wave follows the same visible actor with a delay',()=>{
 const art=buildCatalog(),stages=buildStageCatalog();
 const {plan}=directNarrative({id:'glass-wave',visualStyle:'noir',cast:{a:'analyst'},lines:[
  {stage:'horror_bathroom',subject:'a',frames:120,text:'You wave. Your reflection waves back a second late.'}
 ]},art,stages);
 const beat=plan.beats[0];
 assert.equal(beat.environment.mirror.delayFrames,30);
 assert.equal(beat.environment.mirror.source,'a');
 assert.ok(beat.actors[0].tracks.rightHand.length>2);
});

test('a narrated greeting becomes a bounded wave facing the recipient',()=>{
 const art=buildCatalog(),stages=buildStageCatalog();
 const {plan}=directNarrative({id:'greeting',visualStyle:'noir',cast:{a:'analyst',b:'relative'},lines:[
  {text:'You wave at the stranger.',subject:'a',other:'b',stage:'horror_entry',frames:90}
 ]},art,stages);
 const actor=plan.beats[0].actors.find(a=>a.id==='a');
 assert.equal(actor.action,'wave');
 assert.equal(actor.lookAt,'b');
 assert.ok(actor.actionDuration<3);
 assert.ok(plan.beats[0].shots.some(shot=>shot.framing==='gesture'));
});

test('noir registry directs all new locations to usable original art and ambient motion',async()=>{
 const {NOIR_LOCATIONS}=await import('./noir_catalog.mjs');
 const art=buildCatalog(),stages=buildStageCatalog();
 const lines=Object.entries(NOIR_LOCATIONS).map(([,location])=>({text:'You stand in the '+location.aliases[0]+'.',frames:65,subject:'a'}));
 const {plan}=directNarrative({id:'catalog-production',visualStyle:'noir',cast:{a:'analyst'},lines},art,stages);
 assert.deepEqual(plan.beats.map(beat=>beat.stage),Object.keys(NOIR_LOCATIONS));
 const {project}=compileFilm(plan,art,stages);
 validateProject(project);
 for(const [i,id] of Object.keys(NOIR_LOCATIONS).entries()){
  const location=NOIR_LOCATIONS[id],set=project.sets['beat_'+i];
  assert.equal(set.layers.find(l=>l.id==='background').ambientMotion.kind,location.motion.kind);
  const when=65*i;
  assert.equal(project.audioSections.find(s=>s.from<=when&&when<s.to).surface,location.surface);
 }
});

test('an inferred arrival and named approach animate different depth marks in a new set',()=>{
 const art=buildCatalog(),stages=buildStageCatalog();
 const {plan}=directNarrative({id:'tunnel-approach',visualStyle:'noir',cast:{a:'analyst'},lines:[
  {text:'You enter the service tunnel.',frames:90,subject:'a'},
  {text:'You walk toward the end.',frames:110,subject:'a',destination:'rear'}
 ]},art,stages);
 assert.equal(plan.beats[0].actors[0].portal.kind,'enter');
 assert.equal(plan.beats[1].actors[0].move.route,'approach');
 assert.equal(plan.beats[1].actors[0].view,'back');
 const {project}=compileFilm(plan,art,stages);
 const stage=stages.sets.horror_service_tunnel,actor=project.sets.beat_1.layers.find(l=>l.id==='a');
 assert.equal(actor.tracks.scale[0].v,stage.slots.center.scale);
 assert.equal(actor.tracks.scale.at(-1).v,stage.slots.rear.scale);
 assert.ok(project.events.some(e=>e.type==='step'&&e.surface==='concrete'));
});

test('a sudden apparition cuts on a visible event and carries its startle into the reaction shot',()=>{
 const art=buildCatalog(),stages=buildStageCatalog();
 const {plan}=directNarrative({id:'startle-figure',visualStyle:'noir',cast:{a:'analyst'},lines:[
  {text:'A figure suddenly appears in the dark doorway.',stage:'horror_hall',frames:100,subject:'a'}
 ]},art,stages);
 const [beat]=plan.beats;
 const {project}=compileFilm(plan,art,stages);
 const source=project.sets.beat_0.layers.find(l=>l.type==='watcher');
 assert.equal(source.from,beat.scare.frame);
 assert.deepEqual(project.shots.map(s=>s.role),['scare_setup','scare_reveal','startle_recovery']);
 assert.equal(project.shots[1].pointOfView,'a');
 assert.equal(project.shots[2].cameraImpulse.frame,source.from);
 assert.ok(project.events.some(e=>e.source==='apparition'&&e.frame===source.from));
});

test('a door slam hits the latch, impact sound and character on the same beat',()=>{
 const art=buildCatalog(),stages=buildStageCatalog();
 const {plan}=directNarrative({id:'slammed-door',visualStyle:'noir',cast:{a:'analyst'},lines:[
  {text:'The front door slams shut.',stage:'horror_entry',frames:100,subject:'a'}
 ]},art,stages);
 const {project}=compileFilm(plan,art,stages);
 const layers=project.sets.beat_0.layers;
 const door=layers.find(l=>l.id==='house_front_door');
 const actor=layers.find(l=>l.id==='a'),impact=actor.startle.frame;
 assert.deepEqual(door.tracks.open.at(-1),{f:impact,v:0});
 assert.ok(door.tracks.open[0].v>0);
 assert.equal(project.events.find(e=>e.type==='soft_impact').frame,impact);
 assert.equal(project.events.find(e=>e.type==='latch').frame,impact);
});

test('an offscreen knock starts the reaction cut and keeps its spatial audio',()=>{
 const art=buildCatalog(),stages=buildStageCatalog();
 const {plan}=directNarrative({id:'offscreen-knock',visualStyle:'noir',cast:{a:'analyst'},lines:[
  {text:'You hear a sudden knock at the door.',stage:'horror_entry',frames:100,subject:'a'}
 ]},art,stages);
 const {project}=compileFilm(plan,art,stages);
 const knock=project.events.find(e=>e.type==='knock');
 assert.equal(project.shots[1].a,knock.frame);
 assert.ok(knock.pan>0);
 assert.equal(project.shots[1].role,'startle_recovery');
 assert.deepEqual(project.sets.beat_0.layers.find(l=>l.id==='a').startle.look,knock.origin);
});

test('a gasp and a swallow inferred from narration are timed, covered and rendered as face cues',()=>{
 const art=buildCatalog(),stages=buildStageCatalog();
 const {plan}=directNarrative({id:'facial-actions',visualStyle:'noir',cast:{a:'analyst'},lines:[
  {stage:'horror_hall',subject:'a',text:'You gasp. Then you swallow hard.',frames:100},
  {subject:'a',intent:'wait',text:'You look without flinching.',frames:40}
 ]},art,stages);
 const [first,next]=plan.beats;
 assert.deepEqual(first.facialActions.map(c=>c.kind),['gasp','swallow']);
 assert.ok(first.facialActions[1].frame>first.facialActions[0].frame);
 assert.equal(first.shots.at(-1).role,'expression_detail');
 assert.equal(next.facialActions,undefined);
 const {project}=compileFilm(plan,art,stages);
 assert.ok(project.events.some(e=>e.type==='breath'&&e.frame===first.facialActions[0].frame));
 assert.equal(project.sets.beat_0.layers.find(l=>l.id==='a').facialCues.length,2);
});
