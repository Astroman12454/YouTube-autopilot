import test from 'node:test';import assert from 'node:assert/strict';import {solveJoint,bodyGeometry,blendBodyPose} from './master_body.mjs';import {poseActor} from './rig.mjs';import {hand} from './engine.mjs';
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
test('unreachable hands are clamped without changing limb lengths',()=>{const r=solveJoint([0,0],[200,0],39,40);assert.ok(Math.abs(dist([0,0],r.joint)-39)<1e-6);assert.ok(Math.abs(dist(r.joint,r.end)-40)<1e-6);assert.ok(dist([0,0],r.end)<79)});
test('prop attachment uses the same solved grip as the illustrated body',()=>{const p=poseActor({masterBody:true,action:'phone',x:160,y:400,scale:1.4,facing:-1},15);const b=bodyGeometry(p,15);assert.deepEqual(hand(p,'right',15),b.arms.right.world);assert.ok(Math.abs(dist(b.arms.right.start,b.arms.right.joint)-39)<1e-6)});
test('sitting lowers the head and standing keeps feet near the floor',()=>{const a={x:100,y:400,scale:1};const stand=bodyGeometry(a,0),sit=bodyGeometry({...a,seated:true},0);assert.ok(sit.head[1]-stand.head[1]>30);assert.ok(Math.abs(stand.legs.left.end[1]-201)<.01);assert.ok(Math.abs(sit.legs.left.end[1]-201)<.01)});
test('linear walking stance locks a world foot through frames inside the same step',()=>{const a={action:'walk',actionStart:0,scale:1,y:400,tracks:{x:[{f:0,v:100,ease:'linear'},{f:90,v:190}]}};const one=bodyGeometry({...a,x:103},3),two=bodyGeometry({...a,x:109},9);assert.ok(Math.abs(one.legs.left.world[0]-two.legs.left.world[0])<1e-6);const three=bodyGeometry({...a,x:118},18),four=bodyGeometry({...a,x:124},24);assert.ok(Math.abs(three.legs.right.world[0]-four.legs.right.world[0])<1e-6);assert.ok(Math.abs(one.legs.right.world[0]-two.legs.right.world[0])>1e-3)});
test('pose transitions interpolate sitting and hand positions',()=>{const p=blendBodyPose({leftHand:[0,0],seated:true},{leftHand:[10,20],seated:false},.5);assert.deepEqual(p.leftHand,[5,10]);assert.equal(p.sitAmount,.5)});

test('the creature rig lengthens free arms while the shoes maintain the same support',()=>{
 const base={x:100,y:300,scale:1.5,adultAnatomy:true,action:'listen'};
 const human=bodyGeometry(base,30),creature=bodyGeometry({...base,creatureKind:'hollow',creatureAmount:1},30);
 assert.ok(creature.arms.right.world[1]-human.arms.right.world[1]>55);
 assert.deepEqual(creature.legs.right.world,human.legs.right.world);
 assert.deepEqual(creature.legs.left.world,human.legs.left.world);
});

test('both arms lift with the elbow below the wrist, while the wrist tracks stay smooth',()=>{
 for(const side of ['left','right']){
  const sign=side==='left'?-1:1;
  const base={x:120,y:300,scale:1.6,adultAnatomy:true,action:'wave',waveHand:side};
  let previous;
  for(let i=0;i<=40;i++){
   const a={...base,[side+'Hand']:[sign*(37+i*.49),122-i*2.65]};
   const arm=bodyGeometry(a,i).arms[side];
   if(previous)assert.ok(dist(arm.joint,previous.joint)<8);
   previous=arm;
  }
  assert.ok(previous.joint[1]>previous.end[1]+18);
  assert.ok(sign*(previous.joint[0]-previous.start[0])>0);
  assert.ok(Math.abs(previous.wristTurn)<=.48);
  assert.equal(previous.grip,'open');
 }
});

test('shoulder compensation preserves a reachable locked contact',()=>{
 const base={x:120,y:300,scale:1.6,adultAnatomy:true,facing:-1,action:'phone'};
 const target=[60,342];
 const b=bodyGeometry({...base,rightWorldTarget:target,rightContactWeight:1},23);
 assert.ok(dist(b.arms.right.world,target)<1e-6);
 assert.equal(b.arms.right.armRaise,0);
});
