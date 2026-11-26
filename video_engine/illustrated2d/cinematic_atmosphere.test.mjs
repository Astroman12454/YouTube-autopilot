import test from 'node:test';import assert from 'node:assert/strict';import {compileAtmosphere,sampleLight,localLight} from './cinematic_atmosphere.mjs';import {mixColor,lightingFor} from './art_direction.mjs';import {compileFilm} from './director.mjs';import {buildCatalog} from './art_library.mjs';import {buildStageCatalog} from './stage_library.mjs';import {validateProject} from './engine.mjs';
test('cinematic atmosphere compiles and dynamic light attenuates with distance',()=>{const p=validateProject(compileFilm({"id":"cinematic-atmosphere-example","cast":{"a":"analyst"},"beats":[{"frames":90,"stage":"hallway","actors":[{"id":"a","slot":"center","action":"listen"}],"atmosphere":{"effects":[{"kind":"fog","origin":[288,680],"radius":125},{"kind":"smoke","origin":[180,720],"radius":80},{"kind":"dust","origin":[288,730]},{"kind":"embers","origin":[260,710],"front":true},{"kind":"beam","origin":[130,190],"target":[450,750],"radius":80}],"lights":[{"frame":0,"color":"#f4d39d","source":[80,200],"strength":0.3},{"frame":89,"color":"#7fa8d3","source":[500,220],"strength":0.22}],"reflection":{"rect":[0,650,576,374]}},"shots":[{"frames":90,"focus":"a","framing":"full","follow":true}]}]},buildCatalog(),buildStageCatalog()).project);assert.equal(p.sets.beat_0.layers.filter(l=>l.type==='cinematic_fx').length,5);const a=p.shots[0].atmosphere,l=sampleLight(lightingFor('hallway'),a.lights,0,mixColor);assert.equal(l.key,'#f4d39d');assert.ok(localLight(l,{x:80,y:200}).strength>localLight(l,{x:500,y:800}).strength);assert.equal(sampleLight(lightingFor('hallway'),a.lights,89,mixColor).key,'#7fa8d3')});

test('bound flashlight follows the source position and applies cast light inside the beam',async()=>{
 const {compilePractical,samplePractical,practicalLightingState}=await import('./practical_motion.mjs');
 const {localLight}=await import('./cinematic_atmosphere.mjs');
 const motion=compilePractical({kind:'flashlight_search',sourceProp:'torch'},0,89).motion;
 const base={key:'#776655',strength:.15};
 const a=samplePractical(motion,30,base,id=>id==='torch'?{x:100,y:300,angle:0,h:40}:null);
 const b=samplePractical(motion,30,base,()=>({x:130,y:310,angle:Math.PI/2,h:40}));
 assert.equal(a.target[0],100);
 assert.ok(a.target[1]<a.source[1] && b.target[0]>b.source[0]);
 const light=practicalLightingState(base,a);
 assert.equal(light.strength,base.strength);
 assert.ok(localLight(light,{x:100,y:240}).strength>base.strength);
 assert.equal(localLight(light,{x:100,y:360}).strength,base.strength);
 assert.equal(samplePractical(motion,30,base,()=>null),null);
});

test('practical Foley is scheduled at the visible exposure transition',async()=>{
 const {compilePractical,practicalSwitchFrame}=await import('./practical_motion.mjs');
 const blackout=compilePractical({kind:'light_blackout'},100,200).motion;
 assert.equal(practicalSwitchFrame(blackout),135);
 const unchanged=compilePractical({kind:'light_flicker'},201,300,.09).motion;
 assert.equal(practicalSwitchFrame(unchanged),null);
});
