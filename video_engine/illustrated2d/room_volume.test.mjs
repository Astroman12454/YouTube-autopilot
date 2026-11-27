import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCatalog} from './art_library.mjs';
import {buildStageCatalog} from './stage_library.mjs';
import {directNarrative} from './auto_director.mjs';
import {compileFilm} from './director.mjs';
import {volumeCorners} from './room_volume.mjs';
import {at} from './engine.mjs';

test('furniture contact corners and top edges meet the same vanishing point',()=>{
 const vanishing=[316,366],depth=.32;
 const box=volumeCorners({x:20,width:221,ground:704,height:112,depth,vanishing});
 for(const [name,[x,y]] of Object.entries(box.front)){
  const [rx,ry]=box.back[name];
  assert.ok(Math.abs((rx-x)/(vanishing[0]-x)-depth)<1e-8);
  assert.ok(Math.abs((ry-y)/(vanishing[1]-y)-depth)<1e-8);
 }
 assert.ok(box.back.left[1]<box.front.left[1]);
});

test('the furnished living room opens wide and the actor recedes naturally toward its rear mark',()=>{
 const art=buildCatalog(),stages=buildStageCatalog();
 const {plan}=directNarrative({id:'living-room-depth',visualStyle:'noir',cast:{a:'witness'},lines:[
  {text:'You stand in the living room.',stage:'horror_living_room',subject:'a',intent:'establish',frames:90},
  {text:'You walk toward the back.',stage:'horror_living_room',subject:'a',intent:'walk',destination:'rear',frames:90}
 ]},art,stages);
 assert.equal(plan.beats[0].shots[0].focus,'interior_axis');
 assert.equal(plan.beats[1].shots[0].role,'depth_traversal');
 const {project}=compileFilm(plan,art,stages),actor=project.sets.beat_1.layers.find(l=>l.type==='actor');
 const initial=at(actor,90),last=at(actor,179);
 assert.ok(last.scale<initial.scale);
 assert.ok(last.y+208*last.scale<initial.y+208*initial.scale);
 assert.equal(project.shots[0].camera.zoom,1);
 assert.equal(project.shots.at(-1).camera.zoom,1);
});
