import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildScp087Episode} from './scp087_episode.mjs';
import {buildStageCatalog} from './stage_library.mjs';
import {buildCatalog} from './art_library.mjs';
import {compileFilm} from './director.mjs';
import {at,validateProject} from './engine.mjs';
import {beamExposure,samplePractical} from './practical_motion.mjs';

const request=JSON.parse(readFileSync(new URL('../../preproduction/scp-087-voice-request.json',import.meta.url)));

test('Exploration I turns the authored narration into consecutive renderable shots',()=>{
 const stages=buildStageCatalog();
 const plan=buildScp087Episode(request,stages);
 const {project:p,files}=compileFilm(plan,buildCatalog(),stages);
 validateProject(p);
 assert.equal(p.frames,request.lines.reduce((sum,line)=>sum+line.frames,0));
 const shot=role=>p.shots.find(s=>s.role===role);
 const layer=(s,id)=>p.sets[s.set].layers.find(l=>l.id===id);
 const turnaround=shot('semicircular_switchback');
 const route=layer(turnaround,'overhead_explorer');
 assert.ok(at(route,turnaround.a).x<288&&at(route,turnaround.b).x>288);
 assert.ok(shot('beam_stops_short').practicalMotion.reach<shot('same_lamp_lights_hallway').practicalMotion.reach);
 const face=shot('face_lunges');
 const entity=layer(face,'pale_face');
 assert.equal(entity.lightReveal,true);
 assert.ok(at(entity,face.b).w>at(entity,face.a).w);
 assert.equal(layer(shot('no_face_at_exit'),'pale_face'),undefined);
 assert.equal(layer(shot('flee_upstairs'),'a').action,'stairs_up');
 const cries=p.events.filter(e=>e.type==='distant_cry');
 assert.ok(cries.length>=4);
 assert.ok(cries.every(e=>e.gain===cries[0].gain&&e.pan===cries[0].pan));
 assert.ok(cries.at(-1).frame+cries.at(-1).durationFrames<shot('no_face_at_exit').a);
 for(const set of Object.values(p.sets)){
  for(const l of set.layers.filter(l=>l.asset?.startsWith('scp087_'))){
   assert.ok(files[p.assets[l.asset].split('/').at(-1)]);
  }
 }
});

test('an aimed practical light reveals only subjects inside its cone and range',()=>{
 const motion={kind:'flashlight_search',sourceProp:'lamp',first:0,last:100,radius:90,reach:300,
  level:[[0,.9],[1,.9]],aim:[[0,[0,400]],[1,[400,0]]]};
 const prop=()=>({x:0,y:0,angle:Math.PI,h:0});
 const down=samplePractical(motion,0,{},prop);
 assert.ok(beamExposure([0,190],down)>.8);
 assert.equal(beamExposure([120,190],down),0);
 assert.equal(beamExposure([0,310],down),0);
 assert.equal(beamExposure([0,190],samplePractical(motion,100,{},prop)),0);
});
