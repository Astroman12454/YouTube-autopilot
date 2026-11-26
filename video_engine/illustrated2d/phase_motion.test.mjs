import test from 'node:test';import assert from 'node:assert/strict';import {compileFilm} from './director.mjs';import {buildCatalog} from './art_library.mjs';import {buildStageCatalog} from './stage_library.mjs';import {at,validateProject} from './engine.mjs';
test('one continuous shot picks up, carries, sets down and preserves object',()=>{const p=validateProject(compileFilm({"id":"moving-object-choreography","cast":{"a":"analyst"},"beats":[{"frames":240,"stage":"hallway","actors":[{"id":"a","slot":"left","action":"idle","actionSequence":[{"frames":35,"action":"reach","facing":1},{"frames":135,"action":"carry","destination":"right"},{"frames":35,"action":"reach"},{"frames":35,"action":"listen","facing":-1,"view":"threeQuarter"}]}],"props":[{"id":"letter","asset":"prop_letter","x":180,"y":560,"w":35,"h":45,"persistent":true}],"objectActions":[{"kind":"pick_up","actor":"a","prop":"letter","frame":20},{"kind":"put_down","actor":"a","prop":"letter","frame":190,"point":[463,560]}],"shots":[{"frames":240,"focus":"a","framing":"full","movement":"follow"}]},{"frames":30,"stage":"hallway","actors":[{"id":"a","slot":"right","action":"listen","facing":-1}]}]},buildCatalog(),buildStageCatalog()).project);const a=p.sets.beat_0.layers.find(l=>l.id==='a'),o=p.sets.beat_0.layers.find(l=>l.id==='letter');assert.equal(at(a,0).x,145);assert.equal(at(a,169).x,428);assert.equal(at(o,20).holder,'a');assert.equal(at(o,190).holder,null);assert.equal(p.sets.beat_1.layers.find(l=>l.id==='letter').x,463);assert.ok(p.events.filter(e=>e.type==='step').every(e=>e.frame>=35&&e.frame<=169));});

test('a movement sequence keeps the calibrated destination scale during rest and across a cut',()=>{
 const {project}=compileFilm({id:'depth-sequence',cast:{a:'analyst'},beats:[
  {stage:'horror_closet',frames:120,actors:[{id:'a',slot:'closet',actionSequence:[
   {frames:94,action:'walk',destination:'left',waypoints:[[285,425]]},
   {frames:26,action:'listen'}
  ]}]},
  {stage:'horror_closet',frames:30,actors:[{id:'a',slot:'left',action:'listen'}]}
 ]},buildCatalog(),buildStageCatalog());
 const first=project.sets.beat_0.layers.find(l=>l.id==='a');
 const next=project.sets.beat_1.layers.find(l=>l.id==='a');
 assert.equal(at(first,0).scale,1.56);
 assert.ok(at(first,47).scale>1.56 && at(first,47).scale<next.scale);
 assert.equal(at(first,93).scale,next.scale);
 assert.equal(at(first,119).scale,next.scale);
 assert.equal(at(first,119).y,next.y);
});
