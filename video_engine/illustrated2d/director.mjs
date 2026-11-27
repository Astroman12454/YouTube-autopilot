import {compileSuspense} from './suspense_performance.mjs';
import {compileFacialCues} from './facial_performance.mjs';
import {compileWatcher} from './suspense_direction.mjs';
import {stageDoor} from './house_motion.mjs';
import {characterDirection} from './dread_direction.mjs';
import {creatureTracks} from './uncanny_direction.mjs';
import {documentSVG,photoSVG,phoneScreenSVG,surveillanceSVG} from './evidence_direction.mjs';
import {compileCameraSequence} from './cinematic_camera.mjs';
import {compileAtmosphere} from './cinematic_atmosphere.mjs';
import {atStageFixture,compilePractical,practicalSound} from './practical_motion.mjs';
import {mergeSurfaceState,surfaceReflection,surfaceDripEvents} from './surface_life.mjs';
import {travelLayers} from './travel_language.mjs';
import {applyFurnitureMoves} from './furniture_motion.mjs';
import {applyObjectPhysics} from './object_physics.mjs';
import {propTransform} from './mechanisms.mjs';
import {planGroupMotion} from './group_motion.mjs';
import {compilePhaseMotion,applyObjectActions} from './phase_motion.mjs';
import {compileActionSequence,sequenceActor,sequenceSounds} from './action_sequence.mjs';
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
import {restoreScene,rememberScene,restorePortable,rememberPortable,continueActor} from './continuity.mjs';
import {at,hand} from './engine.mjs';
import {poseActor} from './rig.mjs';
import {actorPerformance} from './actor_performance.mjs';
import {buildSoundPlan,cinematicCutEvents,EFFECTS,actionSoundEvents,spatializeEvents} from './sound_direction.mjs';
import {eventClock,groupCamera} from './edit_language.mjs';
import {routeAround,routeTracks,portalRoute,applyInteractions} from './scene_physics.mjs';
import {lightingFor,mixColor} from './art_direction.mjs';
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
 for(const [id,design] of Object.entries(plan.cast)){if(!art.cast[design])missing.push("cast:"+id+":"+design);else cast[id]=['horror','noir'].includes(plan.visualStyle)?{...art.cast[design],horror:true,noir:plan.visualStyle==='noir',adultAnatomy:plan.visualStyle==='noir',anatomyHeadScale:plan.visualStyle==="noir"?.50:.57,skin:mixColor(art.cast[design].skin,'#85847b',.30),shade:mixColor(art.cast[design].shade,'#45454a',.47),hair:mixColor(art.cast[design].hair,'#141a1e',art.cast[design].faceShape ? .24 : .55),highlight:mixColor(art.cast[design].highlight,'#444b4b',.55),shirt:mixColor(art.cast[design].shirt,'#333f43',.68),dark:mixColor(art.cast[design].dark,'#19242a',.65),pants:mixColor(art.cast[design].pants,'#222a2e',.55),headWidth:(art.cast[design].headWidth??1)*.92,headHeight:(art.cast[design].headHeight??1)*1.04}:art.cast[design]}
 let cursor=0;const require=(ok,message)=>{if(!ok)missing.push(message)};
 const addAsset=(key,svg)=>{if(!/^[a-z0-9_-]+$/i.test(key))throw Error("Invalid asset id");if(assets[key])throw Error("Duplicate asset "+key);assets[key]="art/"+key+".svg";files[key+".svg"]=svg;return key};
 const evidence={};for(const [key,spec] of Object.entries(plan.resources||{})){if(spec.type==="document"){addAsset(key,documentSVG(spec,false));evidence[key]={...spec,type:"document"};}else if(spec.type==="surveillance"){const background=stages.sets[spec.stage]?.background;if(!background||!assets[background])throw Error("Unknown surveillance stage "+spec.stage);for(const q of spec.actors||[]){if(!cast[q.subject]?.masterBody||!Number.isFinite(q.x)||!Number.isFinite(q.y))throw Error("Invalid surveillance cast or position "+q.subject);}addAsset(key,surveillanceSVG());evidence[key]={...spec,background};}else if(spec.type==="phone_screen"){addAsset(key,phoneScreenSVG());evidence[key]={...spec};}else if(spec.type==="photo"){if(!cast[spec.subject]?.masterBody||!cast[spec.subject]?.masterFace)throw Error("Photo requires a master illustrated cast member: "+spec.subject);if(spec.expression&&!expressions.has(spec.expression))throw Error("Unknown photo expression");addAsset(key,photoSVG());evidence[key]={...spec};}else missing.push("resource:"+key+":"+spec.type);}
 let previousVisual=null,previousWatcher=null;const mirrorHistory=new Map();const creatureMemory=new Map();const journeys=new Map(),furnitureMemory=new Map(),screenMemory=new Map(),portableMemory=new Map(),lightMemory=new Map(),surfaceMemory=new Map();
 for(const [i,originalBeat] of plan.beats.entries()){
   let b=originalBeat;
   const a=cursor,n=b.frames,end=a+n-1;if(!Number.isInteger(n)||n<1)throw Error("Invalid beat length "+i);cursor+=n;
   const stage=stages.sets[b.stage];if(!stage){missing.push("stage:"+b.stage);continue}const visual=narrativeVisual(b.narrativeVisual),location=narrativeLocation(b.location||b.stage,visual);const practical=compilePractical(atStageFixture(b.practicalMotion,stage),a,end,lightMemory.get(location)??1);lightMemory.set(location,practical.next);const surface=mergeSurfaceState(surfaceMemory.get(location),b.surfaceState);surfaceMemory.set(location,surface);const memory=sceneMemory.get(location)||new Map();sceneMemory.set(location,memory);const visible=new Set((b.actors||[]).map(v=>v.id)),world=JSON.stringify([visual.kind,visual.branch]),portable=portableMemory.get(world)||new Map();portableMemory.set(world,portable);
   const authoredIds=new Set((b.props||[]).map(p=>p.id));
   b=stageDoor(restoreScene(b,memory,visible),stage);b={...b,props:b.props.filter(p=>!p.portable||authoredIds.has(p.id)||!p.holder&&!portable.has(p.id))};
   b=restorePortable(b,portable,visible);b=planGroupMotion(b,stage,at,locomotionPath,routeAround,routeTracks);
   if(b.creatureReveal&&plan.visualStyle!=="noir")throw Error("Creature reveals require the noir rig");
   if(b.creatureReveal&&!b.actors?.some(v=>v.id===b.creatureReveal.actor))throw Error("Creature reveal needs a visible actor");
   for(const cue of b.suspenseActions||[])if(!b.actors?.some(v=>v.id===cue.actor))throw Error("Suspense action needs a visible actor");
   for(const cue of b.facialActions||[])if(!b.actors?.some(v=>v.id===cue.actor))throw Error("Facial action needs a visible actor");
   const actors=[],extras=[],local=new Set();for(const v of b.actors||[]){if(local.has(v.id))throw Error("Duplicate actor in beat "+v.id);local.add(v.id);require(!!cast[v.id],"actor:"+v.id);require(supported.has(v.action||"idle"),"action:"+v.action);require(expressions.has(v.expression||"neutral"),"expression:"+v.expression);
     const key=location+"/"+v.id,previous=anchors[key],slot=v.slot||previous?.slot||"center";if(!stage.slots[slot]){missing.push("slot:"+location+":"+slot);continue}const pos=stage.slots[slot];if(previous&&previous.slot!==slot&&!v.move&&!v.portal)throw Error("Actor teleports between cuts: "+key);
     const tracks={};for(const [k,ks] of Object.entries(v.tracks||{}))tracks[k]=ks.map(x=>({...x,f:a+x.f}));
     if(v.portal){if(n<12||v.move||v.actionSequence||tracks.x||tracks.y)throw Error("Portal requires unoccupied movement tracks");const route=portalRoute(stage,slot,v.portal,b.obstacles||[],v.scale||pos.scale);Object.assign(tracks,routeTracks(route,a,end));}
     if(v.move&&end>a){
       const anchor=previous?stage.slots[previous.slot]:pos,actual=previous?at(previous.pose,previous.end):null;
       const from=actual&&Number.isFinite(actual.x)&&Number.isFinite(actual.y)?{...anchor,x:actual.x,y:actual.y,scale:actual.scale??anchor.scale}:anchor;
       const start=[from.x,from.y],finish=[pos.x,pos.y],authoredScale=tracks.scale;
       const scales=authoredScale?undefined:[from.scale,v.scale??pos.scale];
       let route=[start,finish];
       if(v.move.route){
         route=namedRoute(stage,v.move.route,previous?.slot||slot,slot);
         route[0]=start;
       }else if(v.move.avoid){
         route=routeAround(start,finish,b.obstacles||[],v.move.radius??18,v.move.bounds||[0,0,576,1024]);
       }
       Object.assign(tracks,routeTracks(route,a,end,scales));
     }
     const creatureKey=JSON.stringify([world,v.id]),reveal=b.creatureReveal?.actor===v.id?b.creatureReveal:null;
     const creature=creatureTracks(reveal,creatureMemory.get(creatureKey),a,end);
     if(creature?.tracks){
       tracks.creatureAmount=creature.tracks;
       if(creature.amount>0)creatureMemory.set(creatureKey,creature);else creatureMemory.delete(creatureKey);
     }
     const actionPhases=compileActionSequence(v.actionSequence,a,n,supported,expressions);if(actionPhases&&(v.move||v.seat||b.groupPerformance?.turns))throw Error('Action sequence cannot overlap separate movement, fixed seat or group turns');
     const startle=b.scare?.actor===v.id?{frame:a+b.scare.frame,intensity:b.scare.intensity,...(b.scare.look?{look:b.scare.look}:{})}:
      previous?.end===a-1&&previous.pose.startle&&a<previous.pose.startle.frame+38?previous.pose.startle:undefined;
     const suspenseCues=compileSuspense(b.suspenseActions,v.id,a,n,previous?.end===a-1?previous.pose.suspenseCues:undefined);
     const suspenseLocks=["headTilt","headYaw","yaw","gazeX","gazeY","breath","bodyLean"].filter(key=>v[key]!==undefined);
     const facialCues=compileFacialCues(b.facialActions,v.id,a,n,previous?.end===a-1?previous.pose.facialCues:undefined);
     const actor=continueActor({...characterDirection(plan.characterProfiles?.[v.id],v,cast[v.id]),...(suspenseCues.length?{suspenseCues,suspenseLocks}:{}),...(facialCues.length?{facialCues}:{}),...(startle?{startle}:{}),...(Number.isInteger(v.soundReactionFrame)?{soundReactionFrame:a+v.soundReactionFrame}:{}),...(creature?{creatureKind:creature.kind,creatureAmount:creature.amount}:{}),actionPhases,action:v.portal?"walk":v.action||"idle",expression:v.expression||"neutral",cast:v.id,type:"actor",masterBody:!!cast[v.id]?.masterBody,adultAnatomy:!!cast[v.id]?.adultAnatomy,bodyWidth:cast[v.id]?.bodyWidth??1,contacts:compileContacts(v.contacts,a,n),slot,tracks,actionStart:a,x:pos.x,y:pos.y,scale:v.scale??pos.scale,scaleOverride:v.scale},previous,a,n,at);let moved=actionPhases?compilePhaseMotion(actor,stage,b,a,end,at,locomotionPath,routeAround,routeTracks,namedRoute):locomotionPath(actor,a,end,at);if(b.perspective&&!moved.gait&&!actionPhases)moved=perspectiveTracks(moved,b.perspective,a,end,at);actors.push(moved);}
   for(const p of b.props||[]){if(p.type!=="mechanism")require(!!assets[p.asset],"asset:"+p.asset);const tracks={};for(const [k,ks] of Object.entries(p.tracks||{}))tracks[k]=ks.map(x=>({...x,f:a+x.f}));if(p.holder)require(local.has(p.holder),"holder:"+p.holder);for(const k of tracks.holder||[])if(k.v)require(local.has(k.v),"holder:"+k.v);extras.push({...p,type:p.type||"prop",tracks,depth:p.depth??3});}
   for(const effect of b.effects||[]){const tracks={};for(const [k,ks] of Object.entries(effect.tracks||{}))tracks[k]=ks.map(x=>({...x,f:a+x.f}));extras.push({...effect,tracks,from:a+(effect.from||0),to:a+(effect.to??n-1),depth:effect.depth??4});}
   for(const sound of b.sounds||[]){if(!EFFECTS.has(sound.type))missing.push("sound:"+sound.type);if(!Number.isInteger(sound.frame)||sound.frame<0||sound.frame>=n)throw Error("Sound outside beat");events.push({...sound,frame:a+sound.frame});}
   compileBeatEmotions(b,actors,a,n);orchestrateGroup(b,actors,a,end);events.push(...pairActions(b,actors,a,end,bodyGeometry,poseActor,at));events.push(...sequenceSounds(actors,a,end,events,clipEvents));extras.push(...environmentLayers(b.environment,a,end,assets));const watcher=compileWatcher(b.watcher,a,end,actors,previousWatcher);previousWatcher=watcher;if(watcher)extras.push(watcher);const travel=travelLayers(b.travel,b.stage,a,end,assets,journeys,visual.kind+':'+visual.branch);extras.push(...travel.layers);events.push(...travel.events);const atmosphere=compileAtmosphere(b.atmosphere,a,end);extras.push(...(atmosphere?.effects||[]));const composed=composeStage(stages,b.stage,actors,extras);if(['noir','horror'].includes(plan.visualStyle)){const bg=composed.layers.find(l=>l.id==='background');if(bg)bg.surfaceState=surface;}
   const family=b.stage.replace(/_(night|warm|old)$/,""),furnitureScope=JSON.stringify([location,family]);const baseFurniture=new Set(stage.props.map(p=>p[0])),furn=furnitureMemory.get(furnitureScope)||new Map(),screens=screenMemory.get(furnitureScope)||new Map();furnitureMemory.set(furnitureScope,furn);screenMemory.set(furnitureScope,screens);
   for(const id of b.forget||[]){furn.delete(id);screens.delete(id);}
   for(const l of composed.layers){if(baseFurniture.has(l.id)&&furn.has(l.id))Object.assign(l,furn.get(l.id));if(l.screenRect&&screens.has(l.id))l.screenState={...l.screenState,...screens.get(l.id)};}
   for(const [id,spec] of Object.entries(b.screenStates||{})){const l=composed.layers.find(q=>q.id===id&&q.screenRect);if(!l||!spec||typeof spec!=="object")throw Error("Unknown screen "+id);const mode=spec.mode??l.screenState?.mode??"idle";if(!["idle","text","news","document"].includes(mode))throw Error("Unknown screen mode "+mode);l.screenState={...l.screenState,...spec,mode,...(spec.lines!==undefined?{lines:Array.isArray(spec.lines)?spec.lines.map(String):[String(spec.lines)]}:{})};screens.set(id,l.screenState);}
   if(b.stageMotion===false){const bg=composed.layers.find(l=>l.id==="background");if(bg)bg.stageMotion=false;}
   const stageCopy=applyInteractions(b,composed,actors,a,end);events.push(...applyMechanisms(b,stageCopy,actors,a,end));events.push(...applyFurnitureMoves(b,stageCopy,actors,a,end,at,poseActor,actorPerformance,hand));events.push(...applyObjectActions(b,stageCopy,actors,a,end,at,poseActor,actorPerformance,hand));events.push(...applyObjectPhysics(b,stageCopy,a,end,at,poseActor,actorPerformance,hand,propTransform));for(const actor of actors){const layer=stageCopy.layers.find(l=>l.id===actor.id&&l.type==="actor");if(layer)layer.contacts=actor.contacts;}for(const l of stageCopy.layers)if(b.parallax&&Object.hasOwn(b.parallax,l.id))l.parallax=b.parallax[l.id];for(const actor of actors){if(actor.lookAt&&typeof actor.lookAt==="string"&&!stageCopy.layers.some(l=>l.id===actor.lookAt))throw Error("Unknown gaze target "+actor.lookAt);for(const phase of actor.actionPhases||[])if(typeof phase.lookAt==='string'&&!stageCopy.layers.some(l=>l.id===phase.lookAt))throw Error('Unknown phase gaze target '+phase.lookAt);for(const cue of actor.emotionCues||[])if(typeof cue.lookAt==="string"&&!stageCopy.layers.some(l=>l.id===cue.lookAt))throw Error("Unknown emotional gaze target "+cue.lookAt);for(const c of actor.contacts)if(typeof c.target==="string"&&!stageCopy.layers.some(l=>l.id===c.target))throw Error("Unknown contact target "+c.target);}for(const omit of b.omit||[]){const j=stageCopy.layers.findIndex(l=>l.id===omit);if(j>=0)stageCopy.layers.splice(j,1)}
   if(practical.motion?.sourceProp&&!stageCopy.layers.some(l=>l.id===practical.motion.sourceProp&&l.type==="prop"))throw Error("Unknown practical light prop "+practical.motion.sourceProp);
   const history=mirrorHistory.get(location)||[];
   for(const layer of stageCopy.layers)if(layer.type==="mirror"&&layer.delayFrames&&layer.mode==="copy"){
     layer.history=history.filter(prior=>prior.end>=a-layer.delayFrames&&prior.stage===b.stage);
   }
   mirrorHistory.set(location,[...history.filter(prior=>prior.end>=end-90),{id:"beat_"+i,start:a,end,stage:b.stage}]);
   const finalLayers=stageCopy.layers.map(l=>at(l,end));for(const c of b.furnitureMoves||[]){if(!baseFurniture.has(c.id))continue;const l=finalLayers.find(q=>q.id===c.id);if(l){if(c.persistent===false)furn.delete(c.id);else furn.set(c.id,{x:l.x,y:l.y});}}const finalActors=actorPerformance(finalLayers.filter(l=>l.type==="actor").map(l=>poseActor(l,end)),finalLayers,end,[]);const finalMap=new Map(finalActors.map(v=>[v.id,v]));for(const actor of actors){if(actor.portal?.kind==="exit"){delete anchors[location+"/"+actor.id];continue;}anchors[location+"/"+actor.id]={slot:actor.finalSlot||actor.slot,end,face:finalMap.has(actor.id)?Object.fromEntries(["yaw","headYaw","gazeX","gazeY"].filter(k=>Number.isFinite(finalMap.get(actor.id)[k])).map(k=>[k,finalMap.get(actor.id)[k]])):null,pose:{...sequenceActor(at(actor,end),end),slot:actor.finalSlot||actor.slot,transitionFrom:undefined,gazeTransition:undefined}};}rememberScene(b,stageCopy,memory,end,at,(id,side)=>finalMap.has(id)?hand(finalMap.get(id),side,end):null,spec=>finalMap.has(spec.holder)?propTransform(spec,finalMap.get(spec.holder),end,hand):null);rememberPortable(b,stageCopy,portable,end,at);events.push(...eventClock(b,actors,a,end,events));const lightCue=practicalSound(practical.motion,events,a,end);if(lightCue)events.push(lightCue);if(b.stageMotion!==false)events.push(...surfaceDripEvents(stage.background,surface,a,end).filter(cue=>!events.some(e=>e.type===cue.type&&Math.abs(e.frame-cue.frame)<5)));events.push(...actionSoundEvents(b,actors,stageCopy,a,end,events,at));const localized=spatializeEvents(events,actors,stageCopy.layers,a,end,at);events.splice(0,events.length,...localized);const setId="beat_"+i;sets[setId]=stageCopy;
   const focus=(id,framing,frame)=>{
     if(id==="wide")return {x:288,y:512,zoom:1};
     const layers=stageCopy.layers.map(layer=>at(layer,frame));
     const item=layers.find(l=>l.id===id);
     if(item?.type==="actor")return frameSubject({...poseActor(item,frame),_frame:frame},framing);
     if(item?.h&&item.w){
       const holder=item.holder&&layers.find(l=>l.id===item.holder&&l.type==="actor");
       if(!holder)return frameSubject(item,"detail");
       const posed=actorPerformance(layers.filter(l=>l.type==="actor").map(l=>poseActor(l,frame)),layers,frame,[]);
       const {x,y}=propTransform(item,posed.find(l=>l.id===holder.id),frame,hand);
       return frameSubject({...item,x,y},"detail");
     }
     if(stageCopy.focus[id])return cameraFor(stageCopy,id);
     throw Error("Unknown camera subject "+id);
   };
   const clip=(c)=>{const z=Math.max(1,Math.min(7,c.zoom)),hw=288/z,hh=512/z;return {x:Math.max(hw,Math.min(576-hw,c.x)),y:Math.max(hh,Math.min(1024-hh,c.y)),zoom:z}};
   const directions=b.shots||[{frames:n,focus:b.focus||"wide",movement:b.movement||"hold"}];let start=a;
   for(const [j,d] of directions.entries()){if(!Number.isInteger(d.frames)||d.frames<1)throw Error("Invalid shot duration");const stop=start+d.frames-1;let actualSet=setId;let c=clip(d.group?groupCamera(stageCopy.layers.filter(l=>l.type==="actor"&&d.group.includes(l.id)).map(actor=>poseActor(at(actor,start),start))):focus(d.focus||"wide",d.framing||"medium",start));if(d.architectureAsset&&!actors.length&&assets[d.architectureAsset]){actualSet=setId+"_architecture_"+j;sets[actualSet]={layers:[{id:"background",type:"image",asset:d.architectureAsset,x:0,y:0,w:576,h:1024,depth:-10}]};c={x:288,y:512,zoom:1};}if(d.graphic){actualSet=setId+"_graphic_"+j;sets[actualSet]=['decision_tree','branch_compare','countdown','progress','consequences'].includes(d.graphic.kind)?interfaceLayers(d.graphic,start,stop):['timeline','schematic','sequence'].includes(d.graphic.kind)?specializedGraphic(d.graphic,start,stop):['inventory','diagram','decision','objectives'].includes(d.graphic.kind)?simulationLayers(d.graphic,start,stop):graphicScene(plan.visualStyle==="noir"&&d.graphic.palette==="paper"?{...d.graphic,palette:"darkPaper"}:d.graphic,actors,stageCopy,start,stop);c={x:288,y:512,zoom:1};}let finish=c;if(d.movement==="push")finish=clip({...c,zoom:c.zoom*1.12});else if(d.movement==="pull")finish=clip({...c,zoom:Math.max(1,c.zoom*.87)});else if(d.movement==="reveal")finish=clip(focus(d.to||"wide","medium",stop));else if(d.movement==="pan")finish=clip({...c,x:c.x+30});else if(d.movement&&d.movement!=="hold"&&d.movement!=="follow")throw Error("Unknown camera movement "+d.movement);const camera={...c,tracks:{}};if(stop>start)for(const k of ["x","y","zoom"])camera.tracks[k]=[{f:start,v:c[k]},{f:stop,v:finish[k]}];shots.push({id:"shot_"+i+"_"+j,a:start,b:stop,set:actualSet,camera,follow:!d.graphic&&(d.follow||d.movement==="follow")?(d.group?{group:d.group}:{id:d.focus,framing:d.framing||"medium"}):null,role:d.role||null,pointOfView:d.pointOfView,cameraImpulse:b.scare&&d.impulse?{frame:a+b.scare.frame,amount:d.impulse}:null,composition:d.composition||null,cameraSequence:d.graphic?null:compileCameraSequence(d.cameraSequence,start,stop,stageCopy.layers.map(l=>l.id)),narrativeVisual:visual,transition:d.transition||(j===0?narrativeTransition(previousVisual,visual,d.frames):null),depthSettings:d.graphic?{shadows:false}:{...(!d.group&&d.follow&&["portrait","close"].includes(d.framing)&&!d.cameraSequence?{backgroundBlur:1.15}:{}),...(b.depthSettings||{}),...(d.depthSettings||{})},lighting:d.graphic?null:lightingFor(b.stage,d.lighting||b.lighting,stage.focus.corridor_axis?stage.practicalFixture:undefined),practicalMotion:d.graphic?null:practical.motion,atmosphere:d.graphic?null:(atmosphere||['noir','horror'].includes(plan.visualStyle)?{lights:atmosphere?.lights||[],reflection:atmosphere?.reflection||surfaceReflection(stage.background,b.stageMotion===false?{disabled:true}:surface)}:null),overlay:[...(!d.graphic&&d.foreground&&stageCopy.foreground&&d.focus==='wide'&&!d.group?[{id:'location-foreground',type:'image',asset:stageCopy.foreground,x:0,y:0,w:576,h:1024,opacity:.76}]:[]),...(b.meter?meterLayers(b.meter,a,end):[]),...(b.scenarioHUD?interfaceLayers(b.scenarioHUD,a,end,true):[])],horror:['horror','noir'].includes(plan.visualStyle)&&!d.graphic,noir:plan.visualStyle==='noir'&&!d.graphic,vignette:d.graphic?.kind==="portrait"?.15:(d.vignette??b.vignette??(plan.visualStyle==='noir'&&!d.graphic?.kind? .19:plan.visualStyle==='horror'&&!d.graphic?.kind? .29:.26))});start=stop+1;}
   if(start!==end+1)throw Error("Shots do not cover beat "+i);previousVisual=visual;
 }
 if(missing.length)throw Error("Missing resources (no render): "+[...new Set(missing)].join(", "));
 events.push(...cinematicCutEvents(plan,shots,events));const audio=buildSoundPlan(plan,events.sort((a,b)=>a.frame-b.frame),shots);const project={id:plan.id,fps:30,frames:cursor,width:576,height:1024,outputWidth:1080,outputHeight:1920,cast,sets,shots,assets,evidence,events:audio.events,audioSections:audio.sections,scoreSections:audio.scoreSections,simulationLog:sim.log};return {project,files};
}
export {compileFilm};
