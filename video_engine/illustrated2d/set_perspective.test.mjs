import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {buildStageCatalog} from './stage_library.mjs';
import {buildCatalog} from './art_library.mjs';
import {directNarrative} from './auto_director.mjs';
import {compileFilm} from './director.mjs';
import {portalRoute} from './scene_physics.mjs';
import {at} from './engine.mjs';

const stages=buildStageCatalog(),art=buildCatalog();
const hall=stages.sets.horror_hall;

test('the corridor opening, apparition, clock and floor route use the same depth',()=>{
 const door=hall.houseDoor,[x,y,w,h]=hall.watchPoint.bounds;
 assert.ok(x>door.x&&x+w<door.x+door.w&&y>door.y&&y+h<door.y+door.h);
 assert.ok(Math.abs(hall.focus.doorway[0]-(door.x+door.w/2))<.01);
 assert.equal(hall.slots.center.x,hall.slots.rear.x);
 assert.ok(hall.slots.rear.groundY<hall.slots.center.groundY);
 assert.ok(hall.slots.rear.scale<hall.slots.center.scale);
 const [a,b,c,d]=hall.apparitionPoints.shadow.polygon;
 assert.ok(a[0]>d[0]&&b[0]>c[0]&&a[1]>d[1]&&b[1]<c[1]);
 const start=portalRoute(hall,'left',{kind:'enter',edge:'left'},[],hall.slots.left.scale)[0];
 assert.ok(start[0]<0);
 assert.equal(start[1]+208*hall.slots.left.scale,hall.edgeGround);
 assert.ok(hall.surfaceProfile.clock[1]<y);
});

test('production starts with a corridor establishing view and keeps scale through a walk to the rear',()=>{
 const lines=[
  {text:'You stand in the hallway.',frames:84,subject:'a',stage:'horror_hall',intent:'establish'},
  {text:'You walk toward the end of the hall.',frames:104,subject:'a',destination:'rear',intent:'walk'}
 ];
 const {plan}=directNarrative({id:'corridor-scale',cast:{a:'analyst'},visualStyle:'noir',lines},art,stages);
 assert.equal(plan.beats[0].shots[0].focus,'corridor_axis');
 const {project}=compileFilm(plan,art,stages),layer=project.sets.beat_1.layers.find(l=>l.type==='actor');
 const first=at(layer,84),last=at(layer,187);
 assert.ok(first.scale>last.scale);
 assert.equal(last.y+208*last.scale,hall.slots.rear.groundY);
 assert.deepEqual(project.shots[0].lighting.shadowSource,hall.practicalFixture);
});

test('native SVG preserves translucent paint on the hospital corridor walls',async()=>{
 const key=stages.sets.hospital_corridor.background+'.svg',source=stages.files[key];
 assert.doesNotMatch(source,/(?:fill|stroke)="#[0-9a-f]{8}"/i);
 const image=await loadImage(Buffer.from(source));
 const canvas=createCanvas(576,1024),ctx=canvas.getContext('2d');
 ctx.drawImage(image,0,0,576,1024);
 const [r,g,b,a]=ctx.getImageData(35,275,1,1).data;
 assert.equal(a,255);
 assert.ok(r+g+b>220);
});
