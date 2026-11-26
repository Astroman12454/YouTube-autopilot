import test from 'node:test';import assert from 'node:assert/strict';import {sceneDepth,shadowGeometry,focusBlur,perspectiveTracks} from './depth_language.mjs';
const a={id:'a',type:'actor',x:100,y:400,scale:1,depth:0},b={...a,id:'b',y:500};const posed=new Map([['a',a],['b',b]]);
test('held prop stays with owner depth',()=>assert.deepEqual(sceneDepth([{id:'held',type:'prop',holder:'a',depth:3},b,a],posed,{sortActors:true,attachProps:true}).map(l=>l.id),['a','held','b']));
test('shadow points away from light',()=>{const geo=()=>({legs:{left:{world:[90,601]},right:{world:[110,601]}},head:[0,0],world:()=>[100,400]});assert.ok(shadowGeometry(a,{direction:-1},geo,0).end[0]>100);assert.ok(shadowGeometry(a,{direction:1},geo,0).end[0]<100)});
test('focus retains subject and softens other depths',()=>{assert.equal(focusBlur(a,posed,{subject:'a',range:10}),0);assert.ok(focusBlur(b,posed,{subject:'a',range:10})>0)});
test('perspective preserves screen foot projection',()=>{const p=perspectiveTracks({...a,tracks:{x:[{}],y:[{}]}},{},0,60,(a,f)=>({...a,x:100+f,y:400+f*3}));assert.ok(p.tracks.scale.at(-1).v>1);assert.ok(Math.abs(p.tracks.y.at(-1).v+201*p.tracks.scale.at(-1).v-781)<1e-6)});
