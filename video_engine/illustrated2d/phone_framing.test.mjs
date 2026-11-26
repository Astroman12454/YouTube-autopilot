import test from 'node:test';import assert from 'node:assert/strict';import {poseActor} from './rig.mjs';import {bodyGeometry} from './master_body.mjs';
test('phone held by ear clears eye line',()=>{const p=poseActor({id:'viewer',x:288,y:400,scale:1,masterBody:true,action:'phone'},30);const b=bodyGeometry(p,30);assert.ok(b.arms.right.end[0]-b.head[0]-17.5-12>=5);});
