import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {compileFilm} from './director.mjs';import {buildCatalog} from './art_library.mjs';import {buildStageCatalog} from './stage_library.mjs';import {validateProject,drawFrame,stateAt} from './engine.mjs';
const plan=JSON.parse(readFileSync(new URL('./best-friend.plan.json',import.meta.url),'utf8'));
const compile=p=>compileFilm(p,buildCatalog(),buildStageCatalog());
test('complete episode compiles and exercises all frame drawing calls',()=>{const {project}=compile(plan);validateProject(project);assert.equal(project.frames,1332);assert.equal(project.shots.length,19);const grad={addColorStop(){}};const g=new Proxy({canvas:{width:1080,height:1920}},{get(o,k){if(k in o)return o[k];if(k==='createRadialGradient'||k==='createLinearGradient')return ()=>grad;return ()=>{}},set(o,k,v){o[k]=v;return true}});const imgs=Object.fromEntries(Object.keys(project.assets).map(id=>[id,{}]));for(let f=0;f<project.frames;f++)drawFrame(g,project,f,imgs);assert.equal(project.events[0].frame,668)});
test('missing resources fail before rendering',()=>assert.throws(()=>compile({...plan,beats:[{...plan.beats[0],props:[{id:'absent',asset:'missing'}]}]}),/Missing resources/));
test('same location does not permit unexplained actor teleportation',()=>assert.throws(()=>compile({...plan,beats:[plan.beats[0],{...plan.beats[1],actors:plan.beats[1].actors.map(a=>({...a,slot:a.slot==='left'?'right':'left'}))}]}),/teleports/));

test('depth-changing walk connects calibrated anchors and frames the moving actor at the cut', () => {
 const stages=buildStageCatalog(),stage=stages.sets.horror_closet;
 const {project}=compileFilm({
  id:'depth-continuity',visualStyle:'noir',cast:{a:'analyst'},
  beats:[
   {stage:'horror_closet',frames:30,actors:[{id:'a',slot:'closet'}]},
   {stage:'horror_closet',frames:90,actors:[{id:'a',slot:'left',action:'walk',move:true}],
    shots:[{frames:45,focus:'wide'},{frames:45,focus:'a',framing:'full'}]},
   {stage:'horror_closet',frames:30,actors:[{id:'a',slot:'left'}]}
  ]
 },buildCatalog(),stages);
 const walk=project.sets.beat_1.layers.find(l=>l.id==='a');
 assert.equal(walk.tracks.scale[0].v,stage.slots.closet.scale);
 assert.equal(walk.tracks.scale.at(-1).v,stage.slots.left.scale);
 assert.equal(walk.tracks.y[0].v,stage.slots.closet.y);
 assert.equal(walk.tracks.y.at(-1).v,stage.slots.left.y);
 assert.equal(project.shots[2].camera.x,walk.tracks.x[45].v);
 assert.equal(project.sets.beat_2.layers.find(l=>l.id==='a').scale,walk.tracks.scale.at(-1).v);
 assert.ok(Math.abs(walk.gait.initial.left[1]+7*stage.slots.closet.scale-stage.slots.closet.groundY)<1e-8);
});

test('a subjective insert hides its observer and held props without changing the stage',()=>{
 const {project}=compileFilm({id:'doorway-insert',cast:{a:'analyst'},beats:[
  {stage:'horror_basement',frames:60,actors:[{id:'a',slot:'center'}],
   props:[{id:'phone',asset:'prop_phone',holder:'a',w:25,h:50}],
   shots:[{focus:'a',frames:30},{focus:'doorway',frames:30,pointOfView:'a'}]}
 ]},buildCatalog(),buildStageCatalog());
 assert.ok(stateAt(project,29).layers.some(l=>l.id==='a'));
 assert.deepEqual(stateAt(project,30).layers.map(l=>l.id),['background']);
 assert.ok(project.sets.beat_0.layers.some(l=>l.id==='phone'));
});

test('creature transformation follows its frame clock, persists and can resolve back to human',()=>{
 const {project}=compileFilm({id:'persistent-form',visualStyle:'noir',cast:{a:'analyst'},beats:[
  {stage:'horror_hall',frames:60,actors:[{id:'a'}],creatureReveal:{actor:'a',kind:'long_arms',frame:18,duration:12}},
  {stage:'horror_entry',frames:30,actors:[{id:'a'}]},
  {stage:'horror_entry',frames:30,actors:[{id:'a'}],creatureReveal:{actor:'a',kind:'human',frame:4,duration:10}}
 ]},buildCatalog(),buildStageCatalog());
 const actor=f=>stateAt(project,f).layers.find(l=>l.id==='a');
 assert.equal(actor(17).creatureAmount,0);
 assert.equal(actor(24).creatureAmount,.5);
 assert.equal(actor(61).creatureAmount,1);
 assert.equal(actor(61).creatureKind,'long_arms');
 assert.equal(actor(104).creatureAmount,0);
});

test('a delayed mirror can sample the previous shot in the same physical room',()=>{
 const frames=45,stage='horror_bathroom';
 const {project}=compileFilm({id:'delayed-cut',visualStyle:'noir',cast:{a:'analyst'},beats:[
  {stage,frames,actors:[{id:'a',tracks:{rightHand:[{f:0,v:[44,118]},{f:35,v:[49,1]}]}}]},
  {stage,frames,actors:[{id:'a'}],environment:{mirror:{source:'a',delayFrames:30}}}
 ]},buildCatalog(),buildStageCatalog());
 const mirror=project.sets.beat_1.layers.find(l=>l.type==='mirror');
 assert.deepEqual(mirror.history,[{id:'beat_0',start:0,end:44,stage}]);
 assert.equal(project.sets.beat_0.layers.find(l=>l.id==='a').tracks.rightHand[1].f,35);
});

test('a late startle continues into the next beat of the room',()=>{
 const {project}=compileFilm({id:'startle-across-cut',visualStyle:'noir',cast:{a:'analyst'},beats:[
  {stage:'horror_entry',frames:30,actors:[{id:'a'}],scare:{actor:'a',kind:'sound',frame:25,intensity:.7}},
  {stage:'horror_entry',frames:50,actors:[{id:'a'}]}
 ]},buildCatalog(),buildStageCatalog());
 const observer=project.sets.beat_1.layers.find(l=>l.id==='a');
 assert.deepEqual(observer.startle,{frame:25,intensity:.7});
});

test('a facial cue can finish naturally in the next contiguous beat',()=>{
 const {project}=compileFilm({id:'face-continuity',visualStyle:'noir',cast:{a:'analyst'},beats:[
  {stage:'horror_entry',frames:40,actors:[{id:'a'}],facialActions:[{actor:'a',kind:'swallow',frame:34}]},
  {stage:'horror_entry',frames:55,actors:[{id:'a'}]}
 ]},buildCatalog(),buildStageCatalog());
 assert.deepEqual(project.sets.beat_1.layers.find(l=>l.id==='a').facialCues,[{kind:'swallow',start:34,duration:25,intensity:.85}]);
});
