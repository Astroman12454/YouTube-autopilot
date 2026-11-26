import test from 'node:test';import assert from 'node:assert/strict';import {actorPerformance,compileContacts} from './actor_performance.mjs';import {poseActor} from './rig.mjs';import {hand} from './engine.mjs';import {faceState} from './master_face.mjs';
test('reachable contact and prop anchor agree',()=>{const a={id:'a',cast:'a',x:100,y:300,scale:1,masterBody:true,action:'idle',contacts:[{side:'right',target:[145,375],from:0,to:30,fadeIn:0,fadeOut:0}]};const p=actorPerformance([poseActor(a,15)],[a],15,[])[0];assert.ok(Math.hypot(hand(p,'right',15)[0]-145,hand(p,'right',15)[1]-375)<1e-6)});
test('speech envelope closes mouth at pauses',()=>{const a={id:'a',cast:'a',x:0,y:0,expression:'fear'};const d=[{actor:'a',from:10,to:11,amplitude:[.8,0]}];assert.ok(faceState(actorPerformance([a],[a],10,d)[0],{},10).mouth>.6);assert.equal(faceState(actorPerformance([a],[a],11,d)[0],{},11).mouth,0)});
test('gaze follows scene subject without moving actor',()=>{const a={id:'a',x:100,y:300,lookAt:'b'},b={id:'b',x:200,y:300};const p=actorPerformance([a,b],[a,b],0,[])[0];assert.equal(p.x,100);assert.ok(p.gazeX>0);assert.ok(p.yaw>0)});
test('contact timing compiles to film frames',()=>assert.equal(compileContacts([{side:'right',target:[5,6],from:2,to:8}],100,10)[0].from,102));

test('narrated conversations retain mouth motion when the film also contains measured dialogue', () => {
 const actor={id:'a',cast:'a',action:'talk',talk:.5,visualConversation:true};
 const cues=[{actor:'a',from:10,to:10,amplitude:[.2]}];
 assert.equal(actorPerformance([actor],[],0,cues)[0].talk,.5);
 assert.equal(actorPerformance([actor],[],10,cues)[0].talk,.2);
 assert.equal(actorPerformance([{...actor,visualConversation:false}],[],0,cues)[0].talk,0);
});
