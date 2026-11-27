import {scoreBeat,joinScore} from './score_direction.mjs';
import {NOIR_LOCATIONS} from './noir_catalog.mjs';
const EFFECTS=new Set(["ring","lift","paper","pen","knock","step","door","tap","cloth","sip","latch","page","keyboard","phone_tap","watch_tick","zipper","metal_clink","glass_set","box_set","seat_creak","engine_start","brake","train_roll","rain_drop","wind_gust","breath","heartbeat","soft_impact","notification","switch","drawer_slide","cabinet_close","tension_hit","tension_swell","room_creak","door_scrape","wall_tick","pipe_moan","fixture_buzz","distant_cry"]);
const SURFACES=new Set(["wood","tile","pavement","carpet","gravel","grass","metal","concrete","stairs","glass","fabric"]);
const STAGES={horror_porch:["night_street","concrete"],horror_basement:["hall","concrete"],horror_attic:["night","wood"],horror_bedroom:["night","wood"],horror_hall:["hall","wood"],horror_closet:["night","wood"],horror_entry:["hall","wood"],horror_stairs:["hall","stairs"],horror_study:["night","wood"],horror_bathroom:["tile","tile"],horror_platform:["station","concrete"],horror_train:["station","metal"],horror_train_dark:["station","metal"],horror_living_room:["night","carpet"],horror_kitchen:["tile","tile"],horror_street:["night_street","pavement"],archive:["office","concrete"],hospital_corridor:["hall","tile"],diner:["market","tile"],motel_exterior:["street","pavement"],motel_exterior_night:["night_street","pavement"],parking_garage:["warehouse","concrete"],study_night:["night","wood"],bedroom_night:["night","carpet"],interview_warm:["room","tile"],hallway_old:["hall","tile"],living_room_night:["night","carpet"],office_night:["office","carpet"],warehouse_night:["warehouse","concrete"],street_night:["night_street","pavement"],"study":["room","wood"],"bedroom":["night","carpet"],"bathroom":["tile","tile"],"hallway":["hall","tile"],"interview":["room","tile"],"street":["street","pavement"],"city_day":["street","pavement"],"city_night":["night_street","pavement"],"bus_interior":["bus","metal"],"market":["market","tile"],"stockroom":["room","concrete"],"stairwell":["hall","stairs"],"living_room":["room","carpet"],"office":["office","carpet"],"reception_lobby":["lobby","tile"],"locker_room":["tile","tile"],"station_platform":["station","concrete"],"car_interior":["car","fabric"],"warehouse":["warehouse","concrete"]};
function actionSoundEvents(beat,actors,stage,first,last,existing,at){
 const output=[],add=(type,frame,source,opts={})=>{if(frame<first||frame>last||existing.some(e=>e.type===type&&e.source===source&&Math.abs(e.frame-frame)<=2)||output.some(e=>e.type===type&&e.source===source&&Math.abs(e.frame-frame)<=2))return;output.push({type,frame,source,...opts});};
 for(const a of actors){
 for(const cue of a.emotionCues||[]){if(beat.audio?.emotionFoley!==true)continue;const f=cue.from+cue.attack;if(["fear","surprise"].includes(cue.kind))add("breath",f,a.id,{gain:.45*cue.intensity});if(cue.kind==="fear")add("heartbeat",f,a.id,{gain:.4*cue.intensity});}
 if(a.action==="sit_down"&&a.seat)add("seat_creak",Math.min(last,first+Math.round(27/Math.max(.1,a.actionSpeed??1))),a.id,{gain:.6,surface:"fabric"});for(const p of a.actionPhases||[])if(p.action==="sit_down"&&a.seat)add("seat_creak",Math.min(p.end,p.start+Math.round(27/Math.max(.1,p.speed??1))),a.id,{gain:.6,surface:"fabric"});
 }
 for(const c of beat.mechanismCommands||[]){const l=stage.layers.find(v=>v.id===c.id);if(!l)continue;const start=first+(c.from??0),end=first+(c.to??last-first);if(l.kind==="drawer")add("drawer_slide",start,l.id,{gain:.7});if(l.kind==="cabinet"&&c.open===0)add("cabinet_close",end,l.id,{gain:.75});}
 // Sample the position of each source at the event frame. Manual pan remains authoritative.
 return output;
}
function spatializeEvents(events,actors,layers,first,last,at){
 const byId=new Map([...layers,...actors].map(x=>[x.id,x]));
 return events.map(e=>{if(e.frame<first||e.frame>last||!e.source||e.pan!==undefined)return e;const raw=byId.get(e.source);if(!raw)return e;const p=at(raw,e.frame),x=p.x+(p.type==="image"||p.type==="mechanism"||p.type==="door"?(p.w||0)/2:0);if(!Number.isFinite(x))return e;return {...e,pan:Math.max(-.65,Math.min(.65,(x-288)/288*.65))};});
}
// Sound follows shot semantics, not the mere existence of an edit.
function cinematicCutEvents(plan,shots,existing=[]){
 if(!["noir","horror"].includes(plan.visualStyle))return [];
 const beats=[];let cursor=0;for(const b of plan.beats){beats.push({start:cursor,end:cursor+b.frames,beat:b});cursor+=b.frames;}
 const out=beats.filter(({beat})=>beat.scare?.kind==="apparition"&&beat.audio?.editEffects!==false&&beat.audio?.mood!=="silence")
  .map(({start,beat})=>({type:"tension_hit",frame:start+beat.scare.frame,gain:.45*beat.scare.intensity,pan:0,source:"apparition",durationFrames:19}));
 let last=-1000;
 for(const shot of shots){
  const f=shot.a;if(f<15||f-last<85||shot.b-f<15)continue;
  const b=beats.find(x=>f>=x.start&&f<x.end)?.beat;if(!b)continue;
  const reveal=shot.role==="evidence_insert"||shot.role==="reveal_detail"||shot.role==="reveal"||b.audio?.mood==="reveal"&&f===beats.find(x=>x.beat===b)?.start;
  const location=shot.role==="location_establish"||shot.role==="room_traversal";
  if(!reveal&&!location)continue;
  if(existing.some(e=>Math.abs(e.frame-f)<10&&["knock","notification","ring","soft_impact","latch","drawer_slide"].includes(e.type)))continue;
  const type=reveal?"tension_hit":"tension_swell";
  if(b.audio?.mood==="silence"&&!reveal||b.audio?.editEffects===false)continue;
  const start=reveal?f:Math.max(0,f-12);
  out.push({type,frame:start,gain:reveal?.78:.48,pan:0,source:"cinematic_edit",durationFrames:reveal?30:34});last=f;
 }
 return out;
}
function buildSoundPlan(plan,events,shots=[]){
 const stageProfile=Object.fromEntries(Object.entries(STAGES).map(([k,v])=>[k,v[0]]));
 const moods={calm:.8,uneasy:1,tension:1.15,reveal:.65,silence:0,hope:.85,grief:.55,mystery:.9};
 const allowed=new Set(["room","night","tile","hall","street","night_street","bus","market","silence","office","lobby","station","car","warehouse","rain","wind","horror_room","horror_hall","horror_study"]);
 const bounded=(x,def,min,max)=>{if(x===undefined)return def;if(!Number.isFinite(x)||x<min||x>max)throw Error("Invalid sound level");return x;};
 let cursor=0;const sections=[],scoreSections=[];
 for(const b of plan.beats){
  const a=b.audio||{},catalog=NOIR_LOCATIONS[b.stage],horror=["noir","horror"].includes(plan.visualStyle),ambient=a.ambience||catalog?.ambience||(horror&&b.stage.startsWith("horror_")?(/hall|entry|stairs|platform|train/.test(b.stage)?"horror_hall":/study/.test(b.stage)?"horror_study":"horror_room"):stageProfile[b.stage])||"room",mood=a.mood||"calm";if(!allowed.has(ambient)||!Object.hasOwn(moods,mood))throw Error("Unknown soundscape profile");
  const surface=a.surface||catalog?.surface||STAGES[b.stage]?.[1]||"wood";if(!SURFACES.has(surface))throw Error("Unknown surface "+surface);
  const section={surface,from:cursor,to:cursor+b.frames,ambience:ambient,ambientGain:bounded(a.ambientGain,ambient==="silence"?0:horror?.8:.65,0,1.5),musicGain:bounded(a.musicGain,moods[mood],0,1.5),fxGain:bounded(a.fxGain,1,0,1.5)};
  const score=horror?scoreBeat(b,cursor,shots,events):{sections:[],duck:null};
  joinScore(scoreSections,score.sections);
  const pivot=b.scare?.frame??b.watcher?.reveal;
  const legacyDuck=pivot===undefined?null:{from:Math.max(0,pivot-16),to:Math.min(b.frames,pivot+20),gain:.16};
  const duck=score.duck??legacyDuck;
  const useDuck=duck&&horror&&a.editEffects!==false&&a.musicGain===undefined&&section.musicGain>0;
  const spans=useDuck?[
   {...section,to:cursor+duck.from},
   {...section,from:cursor+duck.from,to:cursor+duck.to,musicGain:section.musicGain*duck.gain,
    ...(score.duck?{musicRampFrames:2}:{})},
   {...section,from:cursor+duck.to}
  ]:[section];
  for(const span of spans){
   if(span.from===span.to)continue;
   const last=sections.at(-1);
   if(last&&["surface","ambience","ambientGain","musicGain","fxGain","musicRampFrames"].every(k=>last[k]===span[k]))last.to=span.to;
   else sections.push(span);
  }
  cursor+=b.frames;
 }
 return {sections,scoreSections,events:events.map(e=>{const section=sections.find(x=>e.frame>=x.from&&e.frame<x.to);if(!EFFECTS.has(e.type))throw Error("Unknown sound "+e.type);if(e.surface&&!SURFACES.has(e.surface))throw Error("Unknown event surface "+e.surface);return {...e,gain:bounded(e.gain,1,0,2)*(section?.fxGain??1),pan:bounded(e.pan,0,-1,1),surface:e.surface||section?.surface||"wood"};})};
}
export {EFFECTS,SURFACES,buildSoundPlan,cinematicCutEvents,actionSoundEvents,spatializeEvents};
