import test from 'node:test';import assert from 'node:assert/strict';import {sample,at,validateProject,stateAt,hand} from './engine.mjs';
const actor={id:'a',type:'actor',cast:'a',x:100,y:200,tracks:{rightHand:[{f:0,v:[40,120]},{f:30,v:[25,30]}]}};
const p={fps:30,frames:90,cast:{a:{}},sets:{room:{layers:[actor,{id:'m',type:'mirror',source:'a',delayFrames:30}]}},shots:[{id:'wide',a:0,b:29,set:'room',camera:{zoom:1}},{id:'close',a:30,b:89,set:'room',camera:{zoom:2}}]};
test('full shot coverage and persistent actors through cuts',()=>{validateProject(p);for(let f=0;f<90;f++){assert.equal(stateAt(p,f).layers[0].x,100)}assert.throws(()=>validateProject({...p,frames:91}))});
test('keyframes and attachment',()=>{assert.deepEqual(at(actor,15).rightHand,[32.5,75]);assert.deepEqual(hand({...actor,facing:-1,rightHand:[20,30]},'right'),[80,230]);assert.equal(sample([{f:0,v:0},{f:10,v:10}],5),5)});
test('refuses undefined actor and unordered tracks',()=>{assert.throws(()=>validateProject({...p,cast:{}}));assert.throws(()=>validateProject({...p,sets:{room:{layers:[{...actor,tracks:{x:[{f:5,v:0},{f:2,v:1}]}}]}}}))});
