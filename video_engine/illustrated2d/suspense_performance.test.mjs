import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCatalog} from './art_library.mjs';
import {buildStageCatalog} from './stage_library.mjs';
import {directNarrative} from './auto_director.mjs';
import {compileFilm} from './director.mjs';
import {buildSoundPlan} from './sound_direction.mjs';
import {attachWordRows} from './word_clock.mjs';
import {poseSuspense} from './suspense_performance.mjs';

const art=buildCatalog(),stages=buildStageCatalog();
const story={id:'suspense',visualStyle:'noir',cast:{a:'miriam'}};
const direct=lines=>directNarrative({...story,lines},art,stages).plan;
const atDoor={stage:'horror_entry',subject:'a',frames:100,text:'You listen at the front door.'};

test('the confirmed listening verb drives the gaze, door cut and music drop on one clock',()=>{
 const timed=attachWordRows({lines:[atDoor]},[{words:[[0,'you'],[1.1,'listen'],[1.4,'at'],[1.6,'the'],[1.8,'front'],[2.1,'door']],confirmed_indices:[1]}]);
 const plan=direct(timed.lines);
 const [{suspenseActions:[cue],shots}]=plan.beats;
 assert.equal(cue.timing,'confirmed_word');
 assert.equal(cue.frame,33);
 assert.equal(shots[0].frames,42);
 assert.equal(shots[1].focus,'front_door');
 assert.equal(shots[1].pointOfView,'a');
 const {project}=compileFilm(plan,art,stages);
 assert.equal(project.shots[1].a,42);
 assert.equal(project.scoreSections[0].to,27);
 assert.equal(project.scoreSections[1].from,68);
 assert.equal(project.audioSections[1].musicRampFrames,2);
 const actor=project.sets.beat_0.layers.find(l=>l.type==='actor');
 const before=poseSuspense(actor,{gazeX:0,headYaw:0},39);
 assert.ok(Math.abs(before.gazeX)>Math.abs(before.headYaw));
});

test('a timed breath hold carries through a cut and preserves speech, contacts and tracks',()=>{
 const plan=direct([
  {stage:'horror_hall',subject:'a',frames:52,text:'You hold your breath.',suspenseActions:[{kind:'hold_breath',frame:40}]},
  {stage:'horror_hall',subject:'a',frames:44,intent:'wait',text:'You wait.'}
 ]);
 const {project}=compileFilm(plan,art,stages);
 const actor=project.sets.beat_1.layers.find(l=>l.type==='actor');
 assert.equal(actor.suspenseCues[0].start,40);
 const p={breath:-1,bodyLean:1,rightHand:[42,60]};
 assert.ok(poseSuspense(actor,p,62).breath>1.5);
 assert.equal(poseSuspense(actor,p,62,true).breath,-1);
 assert.deepEqual(poseSuspense({...actor,suspenseLocks:['breath']},p,62),p);
 const moving={...actor,occupiedHands:['right'],suspenseCues:[{kind:'look_back',start:40,duration:35}]};
 const turned=poseSuspense(moving,p,55);
 assert.ok(Math.abs(turned.headYaw)>.6);
 assert.equal(turned.bodyLean,p.bodyLean);
 assert.deepEqual(turned.rightHand,p.rightHand);
});

test('the second look reveals an empty doorway and the reaction has two separate head turns',()=>{
 const plan=direct([{stage:'horror_hall',subject:'a',frames:105,text:'You do a double take. The doorway is empty.'}]);
 const [b]=plan.beats,[cue]=b.suspenseActions;
 assert.equal(cue.kind,'double_take');
 assert.equal(b.shots[1].focus,'doorway');
 const a={suspenseCues:[{...cue,start:cue.frame}],x:138,y:458};
 const head=f=>poseSuspense(a,{},cue.frame+f).headYaw;
 assert.ok(head(8)>head(14));
 assert.ok(head(25)>head(8));
});

test('uncertain actions and authored camera coverage remain untouched',()=>{
 const denied=direct([{...atDoor,intent:'wait',text:'You imagine listening at the front door.'}]);
 assert.equal(denied.beats[0].suspenseActions,undefined);
 const locked=direct([{...atDoor,montage:false}]);
 assert.equal(locked.beats[0].suspenseActions[0].kind,'listen_at_door');
 assert.ok(locked.beats[0].shots.every(s=>s.role!=='suspense_eyeline'));
});

test('the reveal score leaves room for a physical impact and respects authored silence',()=>{
 const plan={visualStyle:'noir',beats:[
  {stage:'horror_hall',frames:92,watcher:{reveal:47}},
  {stage:'horror_hall',frames:68,audio:{mood:'silence'},watcher:{reveal:30}}
 ]};
 const musical=buildSoundPlan(plan,[]);
 assert.equal(musical.scoreSections.find(s=>s.kind==='sting').from,47);
 assert.ok(musical.scoreSections.every(s=>s.to<=92));
 const physical=buildSoundPlan(plan,[{frame:47,type:'knock'}]);
 assert.ok(physical.scoreSections.every(s=>s.kind!=='sting'));
 assert.equal(physical.events[0].frame,47);
});
