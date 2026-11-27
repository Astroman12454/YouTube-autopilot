import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {horrorCast} from './horror_cast.mjs';
import {buildCatalog} from './art_library.mjs';
import {buildStageCatalog} from './stage_library.mjs';
import {directNarrative} from './auto_director.mjs';
import {compileFilm} from './director.mjs';
import {at,stateAt} from './engine.mjs';
import {drawWatcher,posePresenceTurn,watcherPosition} from './suspense_direction.mjs';

const art=buildCatalog(),stages=buildStageCatalog();
const direct=(lines,visualStyle="noir")=>directNarrative({id:"presence-test",visualStyle,cast:{a:"analyst"},lines},art,stages).plan;
const locations={window:"horror_bedroom",doorway:"horror_hall",shadow:"horror_entry",pursuit:"horror_porch"};
const layer=(p,beat=0)=>p.sets["beat_"+beat].layers.find(q=>q.type==="watcher");
const ink=(g,x,y)=>g.getImageData(x,y,1,1).data[3];

test("all ten horror characters compile through production and draw distinct silhouettes",()=>{
 const seen=new Set();
 for(const [character,design] of Object.entries(horrorCast)){
  const placement=design.placements[0];
  const {project}=compileFilm(direct([{text:"The room is silent.",stage:locations[placement],subject:"a",frames:80,
   watcher:{character,placement,frame:10}}],"horror"),art,stages);
  const w=layer(project);
  assert.equal(w.character,character);
  const room=project.sets.beat_0,target=room.layers.find(l=>l.type==="actor");
  const c=createCanvas(576,1024),g=c.getContext("2d");
  drawWatcher(g,w,37,{target,room,sample:at});
  const rgba=g.getImageData(0,0,576,1024).data;
  assert.ok(rgba.some((v,i)=>i%4===3&&v>130),character);
  const silhouette=Uint8Array.from(rgba.filter((_,i)=>i%4===3),a=>a>90?1:0);
  seen.add(Buffer.from(silhouette).toString("base64"));
 }
 assert.equal(seen.size,10);
});

test("a watcher is inferred at the window with untouched frame wood and a spatialized glass tap",()=>{
 const plan=direct([{text:"The Glass Widow stands behind the window, then taps on the glass.",stage:"horror_bedroom",subject:"a",frames:84,
  watcher:{frame:34}}]);
 assert.equal(plan.beats[0].watcher.character,"glass_widow");
 const {project}=compileFilm(plan,art,stages),w=layer(project);
 assert.equal(w.placement,"window");
 assert.equal(project.events.find(e=>e.type==="tap"&&e.source===w.id).surface,"glass");
 assert.ok(project.events.find(e=>e.type==="tap"&&e.source===w.id).pan<0);
 assert.equal(project.events.find(e=>e.type==="tap"&&e.source===w.id).frame,w.contact);
 const g=createCanvas(576,1024).getContext("2d");
 drawWatcher(g,w,64);
 assert.equal(ink(g,118,214),0);
 assert.equal(ink(g,90,240),0);
 assert.ok(g.getImageData(64,143,47,89).data.some((v,i)=>i%4===3&&v>80));
});

test("a projected shadow is clipped to the door and disappears if the leaf opens",()=>{
 const plan=direct([{text:"An antlered shadow crosses the closed door.",stage:"horror_entry",frames:82}]);
 const {project}=compileFilm(plan,art,stages),w=layer(project);
 assert.equal(w.character,"antler_shadow");
 const g=createCanvas(576,1024).getContext("2d");
 drawWatcher(g,w,70);
 assert.equal(ink(g,175,302),0);
 assert.ok(g.getImageData(...w.bounds).data.some((v,i)=>i%4===3&&v>100));
 g.clearRect(0,0,576,1024);
 drawWatcher(g,w,70,{doorOpen:.5});
 assert.ok(g.getImageData(...w.bounds).data.every(v=>v===0));
});

test("a sudden shadow can cross a wall without a door",()=>{
 const plan=direct([{text:"A shadow suddenly slides across the wall.",stage:"horror_living_room",frames:82}],"horror");
 assert.equal(plan.beats[0].watcher.surface,"wall");
 assert.equal(plan.beats[0].watcher.focus,"wall_shadow");
 assert.equal(plan.beats[0].scare.kind,"apparition");
 const {project}=compileFilm(plan,art,stages);
 assert.equal(layer(project).from,plan.beats[0].scare.frame);
});

test("a pursuing figure tracks within the stage, survives the cut and goes at the protagonist's turn",()=>{
 const plan=direct([
  {text:"A hooded figure follows you.",stage:"horror_hall",subject:"a",frames:68,actors:[{id:"a",slot:"left",tracks:{x:[{f:0,v:157},{f:67,v:230}]}}]},
  {text:"You turn around. It is gone.",stage:"horror_hall",subject:"a",frames:78}
 ]);
 const [a,b]=plan.beats;
 assert.equal(a.watcher.character,"sack_walker");
 assert.equal(b.watcher.presenceId,a.watcher.presenceId);
 assert.equal(b.watcher.exit,b.watcher.turnFrame);
 const {project}=compileFilm(plan,art,stages);
 const w0=layer(project),w=layer(project,1),room=project.sets.beat_0;
 const target=room.layers.find(l=>l.type==="actor");
 assert.ok(watcherPosition(w0,54,at(target,54),room,at).x>watcherPosition(w0,32,at(target,32),room,at).x);
 assert.equal(w.side,w0.side);
 assert.equal(w.side,-1);
 assert.ok(stateAt(project,68).layers.some(l=>l.type==="watcher"));
 assert.ok(stateAt(project,w.exit-1).layers.some(l=>l.type==="watcher"));
 assert.ok(!stateAt(project,w.exit).layers.some(l=>l.type==="watcher"));
 const turning=project.sets.beat_1.layers.find(l=>l.type==="actor");
 assert.equal(posePresenceTurn(turning,turning,w.exit-9).frontFacing,true);
 assert.ok(Math.abs(posePresenceTurn(turning,turning,w.exit+7).headYaw)>.8);
});

test("hypothetical and ordinary passersby do not acquire a horror identity and authored placements stay compatible",()=>{
 for(const text of ["You imagine a figure behind the window.","A woman stands at the window."]){
  assert.equal(direct([{text,intent:"establish",stage:"horror_bedroom",frames:80}]).beats[0].watcher,undefined);
 }
 assert.throws(()=>direct([{text:"A figure waits.",stage:"horror_entry",frames:80,watcher:{placement:"shadow",character:"pane_child"}}]),/Incompatible horror character/);
 assert.throws(()=>direct([{text:"A figure waits.",stage:"horror_bathroom",frames:80,watcher:{placement:"window"}}]),/no window apparition anchor/);
});
