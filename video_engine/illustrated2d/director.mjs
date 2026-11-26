import {branchSimulation,interfaceLayers} from './simulation_interface.mjs';
import {narrativeVisual,narrativeLocation,narrativeTransition} from './narrative_effects.mjs';
import {compileBeatEmotions} from './emotional_direction.mjs';
import {perspectiveTracks} from './depth_language.mjs';
import {applyMechanisms} from './mechanisms.mjs';
import {namedRoute} from './expanded_stages.mjs';
import {CLIPS,clipEvents,pairActions} from './action_library.mjs';
import {bodyGeometry} from './master_body.mjs';
import {locomotionPath} from './motion_language.mjs';
import {orchestrateGroup,environmentLayers,specializedGraphic,simulationState} from './advanced_direction.mjs';
import {restoreScene,rememberScene,continueActor} from './continuity.mjs';
import {at,hand} from './engine.mjs';
import {poseActor} from './rig.mjs';
import {actorPerformance} from './actor_performance.mjs';
import {buildSoundPlan} from './sound_direction.mjs';
import {eventClock,groupCamera} from './edit_language.mjs';
import {routeAround,routeTracks,applyInteractions} from './scene_physics.mjs';
import {lightingFor} from './art_direction.mjs';
import {compileContacts} from './actor_performance.mjs';
import {simulationLayers,meterLayers} from './simulation_language.mjs';
import {frameSubject,graphicScene} from './visual_language.mjs';
import {composeStage,cameraFor} from './stage_library.mjs';
function compileFilm(plan,art,stages){
 const sim=branchSimulation(plan);plan=sim.plan;
 const supported=new Set(["idle","walk","talk","listen","phone","read","write","reach","recoil","sit","point","offer","receive","open","knock","inspect","look","embrace","shrug","celebrate","despair","drink","wave","radio","drive","wait"]);
 for(const name of Object.keys(CLIPS))supported.add(name);
 const expressions=new Set(["neutral","fear","angry","sad","smile","blink","talk","doubt","shock","tired","relief","focus"]);
 if(!plan.id||!Array.isArray(plan.beats)||!plan.beats.length||!plan.cast)throw Error("Film needs id, cast, and directed beats");
 const cast={},assets={...art.assets,...stages.assets},files={...art.files,...stages.files},sets={},shots=[],events=[],anchors={},sceneMemory=new Map(),missing=[];
 for(const [id,design] of Object.entries(plan.cast)){if(!art.cast[design])missing.push("cast:"+id+":"+design);else cast[id]=art.cast[design]}
 let cursor=0;const require=(ok,message)=>{if(!ok)missing.push(message)};
 const addAsset=(key,svg)=>{if(!/^[a-z0-9_-]+$/i.test(key))throw Error("Invalid asset id");if(assets[key])throw Error("Duplicate asset "+key);assets[key]="art/"+key+".svg";files[key+".svg"]=svg;return key};
 for(const [key,spec] of Object.entries(plan.resources||{})){if(spec.type==="document"){const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");const lines=[spec.title,...(spec.lines||[])].filter(Boolean).slice(0,10);addAsset(key,`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 300 400"><rect x="3" y="3" width="294" height="394" rx="3" fill="#c5b28f" stroke="#534638"/><rect x="14" y="14" width="272" height="372" fill="none" stroke="#998567"/>${lines.map((l,i)=>`<text x="25" y="${45+i*29}" font-size="${i===0?17:12}" font-family="Georgia" fill="#3d332b">${esc(l)}</text>`).join("")}</svg>`)}else missing.push("resource:"+key+":"+spec.type)}
 let previousVisual=null;
 for(const [i,originalBeat] of plan.beats.entries()){
   let b=originalBeat;
   const a=cursor,n=b.frames,end=a+n-1;if(!Number.isInteger(n)||n<1)throw Error("Invalid beat length "+i);cursor+=n;
   const stage=stages.sets[b.stage];if(!stage){missing.push("stage:"+b.stage);continue}const visual=narrativeVisual(b.narrativeVisual),location=narrativeLocation(b.location||b.stage,visual);const memory=sceneMemory.get(location)||new Map();sceneMemory.set(location,memory);b=restoreScene(b,memory,new Set((b.actors||[]).map(v=>v.id)));
   const actors=[],extras=[],local=new Set();for(const v of b.actors||[]){if(local.has(v.id))throw Error("Duplicate actor in beat "+v.id);local.add(v.id);require(!!cast[v.id],"actor:"+v.id);require(supported.has(v.action||"idle"),"action:"+v.action);require(expressions.has(v.expression||"neutral"),"expression:"+v.expression);
     const key=location+"/"+v.id,previous=anchors[key],slot=v.slot||previous?.slot||"center";if(!stage.slots[slot]){missing.push("slot:"+location+":"+slot);continue}const pos=stage.slots[slot];if(previous&&previous.slot!==slot&&!v.move)throw Error("Actor teleports between cuts: "+key);
     const tracks={};for(const [k,ks] of Object.entries(v.tracks||{}))tracks[k]=ks.map(x=>({...x,f:a+x.f}));
     if(v.move){const from=previous?stage.slots[previous.slot]:pos;if(typeof v.move==="object"&&v.move.route){const route=namedRoute(stage,v.move.route,previous?.slot||slot,slot);Object.assign(tracks,routeTracks(route,a,end));}else if(typeof v.move==="object"&&v.move.avoid){const route=routeAround([from.x,from.y],[pos.x,pos.y],b.obstacles||[],v.move.radius??18,v.move.bounds||[0,0,576,1024]);Object.assign(tracks,routeTracks(route,a,end));}else if(end>a){tracks.x=[{f:a,v:from.x},{f:end,v:pos.x}];tracks.y=[{f:a,v:from.y},{f:end,v:pos.y}];}}
     const actor=continueActor({...v,action:v.action||"idle",expression:v.expression||"neutral",cast:v.id,type:"actor",masterBody:!!cast[v.id]?.masterBody,bodyWidth:cast[v.id]?.bodyWidth??1,contacts:compileContacts(v.contacts,a,n),slot,tracks,actionStart:a,x:pos.x,y:pos.y,scale:v.scale||pos.scale},previous,a,n,at);let moved=locomotionPath(actor,a,end,at);if(b.perspective&&!moved.gait)moved=perspectiveTracks(moved,b.perspective,a,end,at);actors.push(moved);}
   for(const p of b.props||[]){if(p.type!=="mechanism")require(!!assets[p.asset],"asset:"+p.asset);const tracks={};for(const [k,ks] of Object.entries(p.tracks||{}))tracks[k]=ks.map(x=>({...x,f:a+x.f}));if(p.holder)require(local.has(p.holder),"holder:"+p.holder);for(const k of tracks.holder||[])if(k.v)require(local.has(k.v),"holder:"+k.v);extras.push({...p,type:p.type||"prop",tracks,depth:p.depth??3});}
   for(const effect of b.effects||[]){const tracks={};for(const [k,ks] of Object.entries(effect.tracks||{}))tracks[k]=ks.map(x=>({...x,f:a+x.f}));extras.push({...effect,tracks,from:a+(effect.from||0),to:a+(effect.to??n-1),depth:effect.depth??4});}
   for(const sound of b.sounds||[]){if(!["ring","lift","paper","pen","knock","step","door","tap","cloth","sip","latch","page"].includes(sound.type))missing.push("sound:"+sound.type);if(!Number.isInteger(sound.frame)||sound.frame<0||sound.frame>=n)throw Error("Sound outside beat");events.push({...sound,frame:a+sound.frame});}
   compileBeatEmotions(b,actors,a,n);orchestrateGroup(b,actors,a,end);events.push(...pairActions(b,actors,a,end,bodyGeometry,poseActor));events.push(...clipEvents(actors,a,end,events));extras.push(...environmentLayers(b.environment,a,end,assets));const stageCopy=applyInteractions(b,composeStage(stages,b.stage,actors,extras),actors,a,end);events.push(...applyMechanisms(b,stageCopy,actors,a,end));for(const actor of actors){const layer=stageCopy.layers.find(l=>l.id===actor.id&&l.type==="actor");if(layer)layer.contacts=actor.contacts;}for(const l of stageCopy.layers)if(b.parallax&&Object.hasOwn(b.parallax,l.id))l.parallax=b.parallax[l.id];for(const actor of actors){if(actor.lookAt&&typeof actor.lookAt==="string"&&!stageCopy.layers.some(l=>l.id===actor.lookAt))throw Error("Unknown gaze target "+actor.lookAt);for(const cue of actor.emotionCues||[])if(typeof cue.lookAt==="string"&&!stageCopy.layers.some(l=>l.id===cue.lookAt))throw Error("Unknown emotional gaze target "+cue.lookAt);for(const c of actor.contacts)if(typeof c.target==="string"&&!stageCopy.layers.some(l=>l.id===c.target))throw Error("Unknown contact target "+c.target);}for(const omit of b.omit||[]){const j=stageCopy.layers.findIndex(l=>l.id===omit);if(j>=0)stageCopy.layers.splice(j,1)}
   const finalLayers=stageCopy.layers.map(l=>at(l,end));const finalActors=actorPerformance(finalLayers.filter(l=>l.type==="actor").map(l=>poseActor(l,end)),finalLayers,end,[]);const finalMap=new Map(finalActors.map(v=>[v.id,v]));for(const actor of actors){anchors[location+"/"+actor.id]={slot:actor.slot,end,pose:{...actor,transitionFrom:undefined}};}rememberScene(b,stageCopy,memory,end,at,(id,side)=>finalMap.has(id)?hand(finalMap.get(id),side,end):null);events.push(...eventClock(b,actors,a,end,events));const setId="beat_"+i;sets[setId]=stageCopy;
   const focus=(f,framing="medium")=>{if(f==="wide")return {x:288,y:512,zoom:1};const actor=actors.find(v=>v.id===f);if(actor)return frameSubject(actor,framing);const item=stageCopy.layers.find(l=>l.id===f);if(item&&item.h&&item.w)return frameSubject(item,"detail");if(stageCopy.focus[f])return cameraFor(stageCopy,f);throw Error("Unknown camera subject "+f)};
   const clip=(c)=>{const z=Math.max(1,Math.min(7,c.zoom)),hw=288/z,hh=512/z;return {x:Math.max(hw,Math.min(576-hw,c.x)),y:Math.max(hh,Math.min(1024-hh,c.y)),zoom:z}};
   const directions=b.shots||[{frames:n,focus:b.focus||"wide",movement:b.movement||"hold"}];let start=a;
   for(const [j,d] of directions.entries()){if(!Number.isInteger(d.frames)||d.frames<1)throw Error("Invalid shot duration");const stop=start+d.frames-1;let actualSet=setId;let c=clip(d.group?groupCamera(actors.filter(a=>d.group.includes(a.id))):focus(d.focus||"wide",d.framing||"medium"));if(d.graphic){actualSet=setId+"_graphic_"+j;sets[actualSet]=['decision_tree','branch_compare','countdown','progress','consequences'].includes(d.graphic.kind)?interfaceLayers(d.graphic,start,stop):['timeline','schematic','sequence'].includes(d.graphic.kind)?specializedGraphic(d.graphic,start,stop):['inventory','diagram','decision','objectives'].includes(d.graphic.kind)?simulationLayers(d.graphic,start,stop):graphicScene(d.graphic,actors,stageCopy,start,stop);c={x:288,y:512,zoom:1};}let finish=c;if(d.movement==="push")finish=clip({...c,zoom:c.zoom*1.12});else if(d.movement==="pull")finish=clip({...c,zoom:Math.max(1,c.zoom*.87)});else if(d.movement==="reveal")finish=clip(focus(d.to||"wide"));else if(d.movement==="pan")finish=clip({...c,x:c.x+30});else if(d.movement&&d.movement!=="hold"&&d.movement!=="follow")throw Error("Unknown camera movement "+d.movement);const camera={...c,tracks:{}};if(stop>start)for(const k of ["x","y","zoom"])camera.tracks[k]=[{f:start,v:c[k]},{f:stop,v:finish[k]}];shots.push({id:"shot_"+i+"_"+j,a:start,b:stop,set:actualSet,camera,follow:!d.graphic&&(d.follow||d.movement==="follow")?(d.group?{group:d.group}:{id:d.focus,framing:d.framing||"medium"}):null,role:d.role||null,composition:d.composition||null,narrativeVisual:visual,transition:d.transition||(j===0?narrativeTransition(previousVisual,visual,d.frames):null),depthSettings:d.graphic?{shadows:false}:{...(b.depthSettings||{}),...(d.depthSettings||{})},lighting:d.graphic?null:lightingFor(b.stage,d.lighting||b.lighting),overlay:[...(b.meter?meterLayers(b.meter,a,end):[]),...(b.scenarioHUD?interfaceLayers(b.scenarioHUD,a,end,true):[])],vignette:d.graphic?.kind==="portrait"?.15:(d.vignette??b.vignette??.26)});start=stop+1;}
   if(start!==end+1)throw Error("Shots do not cover beat "+i);previousVisual=visual;
 }
 if(missing.length)throw Error("Missing resources (no render): "+[...new Set(missing)].join(", "));
 const audio=buildSoundPlan(plan,events.sort((a,b)=>a.frame-b.frame));const project={id:plan.id,fps:30,frames:cursor,width:576,height:1024,outputWidth:1080,outputHeight:1920,cast,sets,shots,assets,events:audio.events,audioSections:audio.sections,simulationLog:sim.log};return {project,files};
}
export {compileFilm};
