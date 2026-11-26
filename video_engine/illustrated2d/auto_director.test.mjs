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
