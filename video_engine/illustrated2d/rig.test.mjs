import test from 'node:test';import assert from 'node:assert/strict';import {poseActor,elbowFor,actorAssetIds} from './rig.mjs';
test('actions preserve identity and authored poses',()=>{const a={id:'person',x:10,y:20,rightHand:[7,8],action:'walk'};for(let f=0;f<120;f++){const p=poseActor(a,f);assert.equal(p.id,'person');assert.equal(p.x,10);assert.deepEqual(p.rightHand,[7,8])}assert.deepEqual(poseActor({action:'phone'},0).rightHand,[43,5]);assert.equal(poseActor({action:'recoil'},0).expression,'fear')});
test('inverse kinematics maintains finite elbow and segment length',()=>{const s=[0,0],h=[30,40],e=elbowFor(s,h,1);assert.ok(Math.abs(Math.hypot(...e)-38)<1e-6);assert.ok(Math.abs(Math.hypot(e[0]-30,e[1]-40)-40)<1e-6);assert.ok(elbowFor(s,[200,0],1).every(Number.isFinite))});
test('art library discovers all view and expression assets',()=>assert.deepEqual(actorAssetIds({art:{heads:{front:'f',back:'b'},faces:{front:{neutral:'n',fear:'e'}},hand:'h'}}),['f','b','n','e','h']));

test('adult listening rests the hands near the hips while preserving authored gestures', () => {
 const actor={action:'listen',adultAnatomy:true,masterBody:true};
 const pose=poseActor(actor,0);
 assert.ok(Math.abs(pose.leftHand[0])<40 && pose.leftHand[1]>120);
 assert.deepEqual(poseActor({...actor,leftHand:[-55,90]},0).leftHand,[-55,90]);
});

test('the startle pose builds and recovers without releasing an occupied hand',()=>{
 const base={x:130,y:400,scale:1.7,adultAnatomy:true,masterBody:true,action:'listen',
  rightHand:[42,103],occupiedHands:['right'],startle:{frame:20,intensity:.9}};
 const control={...base,startle:undefined};
 const peak=poseActor(base,27);
 assert.ok(peak.bodyLean<(poseActor(control,27).bodyLean??0)-5);
 assert.equal(peak.emotionExpression,'shock');
 assert.deepEqual(peak.rightHand,[42,103]);
 assert.ok(peak.leftHand[1]<poseActor(control,27).leftHand[1]);
 assert.equal(poseActor(base,61).emotionExpression,undefined);
});

test('flinching protects a held object and independently moves the free arm',()=>{
 const a={masterBody:true,adultAnatomy:true,action:'listen',occupiedHands:['right'],
  facialCues:[{kind:'flinch',start:10,duration:20,intensity:1}]};
 const base=poseActor(a,9),hit=poseActor(a,14);
 assert.deepEqual(hit.rightHand,base.rightHand);
 assert.ok(hit.leftHand[1]<base.leftHand[1]);
 assert.ok(hit.faceSignals.squeeze>.85);
 assert.ok(hit.bodyLean<0);
});
