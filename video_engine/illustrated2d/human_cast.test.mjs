import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {buildCatalog} from './art_library.mjs';
import {buildStageCatalog} from './stage_library.mjs';
import {directNarrative} from './auto_director.mjs';
import {compileFilm} from './director.mjs';
import {drawIllustratedActor,poseActor} from './rig.mjs';
import {faceState} from './master_face.mjs';

const art=buildCatalog(),stages=buildStageCatalog();

test('all four human presets survive narrative direction and keep their identity in portraits',()=>{
 const cast={a:'miriam',b:'silas',c:'ruth',d:'caleb'};
 const {plan}=directNarrative({id:'humans',visualStyle:'noir',cast,resources:{picture:{type:'photo',subject:'a'}},lines:[
  {text:'Miriam stares at you.',stage:'horror_entry',frames:72,intent:'look',subject:'a',other:'b',actors:[
   {id:'a'},{id:'b',presence:'natural'}
  ]},
  {text:'The two stand in the study.',stage:'horror_study',frames:72,intent:'establish',subject:'c',other:'d'}
 ]},art,stages);
 const {project}=compileFilm(plan,art,stages);
 const [a,b]=project.sets.beat_0.layers.filter(l=>l.type==='actor');
 assert.equal(a.uncanny,true);
 assert.equal(a.lookAt,'b');
 assert.equal(b.uneasyAround,'a');
 assert.equal(b.humanManner,undefined);
 assert.equal(b.uncanny,false);
 assert.equal(project.evidence.picture.subject,'a');
 const image=createCanvas(184,168),g=image.getContext('2d'),results=new Set();
 for(const id of Object.keys(cast)){
  const design=project.cast[id],views=[];
  for(const yaw of [0,.92,1.8]){
   g.clearRect(0,0,184,168);
   drawIllustratedActor(g,{x:92,y:64,scale:2.7,cast:id,bodyWidth:design.bodyWidth,
    masterBody:true,adultAnatomy:true,action:'idle',yaw},design,30,{});
   const png=image.toBuffer('image/png').toString('base64');
   views.push(png);
  }
  assert.equal(new Set(views).size,3);
  results.add(views[0]);
 }
 assert.equal(results.size,4);
});

test('older cast keeps natural blinks and authored reaching or dialogue',()=>{
 const {plan}=directNarrative({id:'humans',visualStyle:'noir',cast:{a:'miriam'},lines:[
  {text:'Miriam waits.',stage:'horror_entry',frames:90,intent:'wait',subject:'a'}
 ]},art,stages);
 const {project}=compileFilm(plan,art,stages);
 const a=project.sets.beat_0.layers.find(l=>l.type==='actor'),c=project.cast.a;
 assert.ok(poseActor(a,15).bodyLean>2);
 assert.ok(Array.from({length:260},(_,f)=>faceState(a,c,f).open).some(open=>open<.1));
 assert.equal(faceState({...a,speechActive:true,talk:.78},c,32).mouth,.78*.86);
 const reaching={...a,rightHand:[42,50],tracks:{rightHand:[{f:0,v:[42,50]}]},bodyLean:-6};
 assert.deepEqual(poseActor(reaching,23).rightHand,[42,50]);
 assert.equal(poseActor(reaching,23).bodyLean,-6);
});
