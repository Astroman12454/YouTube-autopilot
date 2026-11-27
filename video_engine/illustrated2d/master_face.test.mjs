import test from 'node:test';import assert from 'node:assert/strict';import {faceState,drawMasterHead} from './master_face.mjs';import {buildCatalog} from './art_library.mjs';
test('expression blend and directional gaze are numeric and bounded',()=>{const s=faceState({expression:'neutral',nextExpression:'fear',expressionMix:.5,view:'threeQuarter',gazeX:3},{seed:1},30);assert.equal(s.yaw,.48);assert.equal(s.gazeX,1);assert.ok(s.mouth>.3&&s.mouth<.4);assert.equal(faceState({view:'back'},{},30).yaw,1.8)});
test('all five designs opt into one continuous master face',()=>{const c=buildCatalog();for(const a of Object.values(c.cast)){assert.equal(a.masterFace,true);assert.ok(a.skin&&a.hairStyle)}});
test('draw all master views and expressions without missing operations',()=>{const gradient={addColorStop(){}};const g=new Proxy({},{get(t,k){if(k==='createLinearGradient')return ()=>gradient;return ()=>{}},set(){return true}});for(const view of ['front','threeQuarter','profile','back'])for(const expression of ['neutral','fear','angry','sad','smile','blink','talk','doubt','shock','tired','relief','focus'])drawMasterHead(g,{view,expression},{seed:1,hairStyle:'long'},30)});

test('independent facial channels can squeeze eyes, open the jaw, and preserve measured speech',async()=>{
 const {faceState}=await import('./master_face.mjs');
 const a={expression:'neutral',blink:false,microExpression:false,faceSignals:{squeeze:.96,brow:.6,jaw:.9,asym:.8}};
 const reaction=faceState(a,{seed:1},30);
 assert.ok(reaction.open<.10);
 assert.ok(reaction.jaw>.85&&reaction.mouth>.85);
 assert.ok(reaction.raise>.5&&reaction.smileAsym>.75);
 const speaking=faceState({...a,speechActive:true,talk:.25,mouthRound:.65},{seed:1},30);
 assert.equal(speaking.jaw,0);
 assert.equal(speaking.mouth,.25*.86);
 assert.equal(speaking.round,.65);
});
