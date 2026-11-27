import {suspenseMatches,directSuspense,suspenseShots} from './suspense_performance.mjs';
import {directFacialActions} from './facial_performance.mjs';
import {directScare,scareShots} from './scare_direction.mjs';
import {inferReflectionDelay,directWatcher,watcherShots} from './suspense_direction.mjs';
import {inferHouseDoor} from './house_motion.mjs';
import {inferRoomNoise,directRoomNoise,directUneasyPair,characterDirection} from './dread_direction.mjs';
import {directCreatureReveal} from './uncanny_direction.mjs';
import {sceneChoice,sceneCoverage} from './scene_direction.mjs';
import {evidenceShots} from './evidence_direction.mjs';
import {expandWordChoreography} from './word_choreography.mjs';
import {resolveWordCue,timedSounds} from './word_clock.mjs';
import {narrativeRhythm,directRhythm,narrativeTreatment} from './narrative_rhythm.mjs';
import {inferredVisualActions,nonLiteral,objectRecipe,chooseVisualContext} from './visual_recipes.mjs';
import {narrativeLocation} from './narrative_effects.mjs';
import {directMontage} from './montage_language.mjs';
import {CLIPS,FULL_BODY} from './action_library.mjs';
import {inferPractical} from './practical_motion.mjs';
import {surfaceState} from './surface_life.mjs';
function inferIntent(text){
 if(nonLiteral(text))return null;
 const t=text.toLowerCase();
 const rules=[
 ["phone",/\b(?:(?:answers?|answered) (?:the|a|his|her|your) (?:phone|call)|(?:picks?|picked) up (?:the|a|his|her|your) phone|(?:calls?|called) (?:you|him|her|them|home|the police))\b/],
 ["conversation",/\b(?:(?:talks?|talked) to|(?:speaks?|spoke) to|(?:asks?|asked) (?:you|him|her|them)|(?:tells?|told) (?:you|him|her|them))\b/],
 ["read",/\b(?:reads?|reading) (?:the|a|his|her|your) (?:letter|book|note|document|report|statement|file)\b/],
 ["write",/\b(?:writes?|writing|wrote) (?:the|a|his|her|your) (?:letter|note|message)\b/],
 ["drink",/\b(?:drinks?|drank|sips?|sipped) (?:the|a|his|her|your|some) (?:coffee|tea|water)\b/],
 ["sit",/\b(?:(?:sits?|sat) down|(?:takes?|took) a seat|is seated)\b/],
 ["room_entry",/\b(?:enters?|entered) (?:the|a|his|her|your) (?:room|hallway|corridor|hospital corridor|parking garage)\b/],
 ["room_exit",/\b(?:leaves?|left|exits?|exited) (?:the|a|his|her|your) (?:room|hallway|corridor|hospital corridor|parking garage)\b/],
 ["walk",/\b(?:walks?|walking|walked) (?:toward|to|across|into)\b/],
 ["reaction",/\b(?:feels? (?:afraid|terrified|relieved|confused|sad)|is (?:afraid|terrified|relieved|shocked|confused))\b/],
 ["inspect",/\b(?:examines?|examined|inspects?|inspected) (?:the|a|his|her|your) (?:photo|picture|letter|document)\b/],
 ["look",/\b(?:watches?|watched|watching) (?:the |a )?(?:television|TV)\b/],
 ["drive",/\b(?:drives?|drove|driving) (?:the|a|his|her|your) car\b/],
 ["wave",/\b(?:waves?|waved) (?:at|to) (?:you|him|her|them|the (?:neighbor|visitor|stranger))\b/],
 ["wait",/\b(?:waits?|waiting|waited)\b/]
 ];
 const literal=rules.filter(([,r])=>r.test(t)).map(([k])=>k);
 const visual=inferredVisualActions(text).filter(action=>action!=="wave_repeat"||!literal.includes("wave"));
 const found=[...new Set([...literal,...visual])];
 return found.length===1?found[0]:found.length===0&&suspenseMatches(text).length?"look":null;
}

// Only direct ASR word matches may establish an automatic action cue.
function automaticActionWord(line,intent){
 if(line.autoVisual===false||line.actionWord!==undefined||line.actionSequence||line.wordPhases||line.actors?.some(a=>a.actionSequence||a.wordPhases)||nonLiteral(line.text)||!line.wordClock?.length)return null;
 const words=line.wordClock,n=line.frames;
 const patterns={phone:[/^(?:answers?|answered)$/i,/^(?:picks?|picked)$/i],drop_object:[/^(?:drops?|dropped|dropping)$/i]};
 const rules=patterns[intent];if(!rules)return null;
 const matches=words.filter((w,i)=>w.confirmed&&rules.some(re=>re.test(w.word))&&(intent!=="phone"||(!/^pick/i.test(w.word)||words[i+1]?.word==="up"&&words[i+1]?.confirmed)));
 const min=intent==="phone"?2:6,max=n-(intent==="phone"?5:6);
 if(matches.length!==1||matches[0].frame<min||matches[0].frame>max)return null;
 // resolveWordCue requires the word itself to be unique in the whole sentence.
 const w=matches[0];if(words.filter(q=>q.word===w.word).length!==1)return null;
 return {phrase:w.word};
}
function phoneHand(u){
 const k=Math.max(0,Math.min(1,u)),t=k*k*(3-2*k),rad=Math.PI/180;
 const upper=(10+65*t)*rad,fore=(25+180*t)*rad;
 return [28+39*Math.sin(upper)+40*Math.sin(fore),49+39*Math.cos(upper)+40*Math.cos(fore)];
}
function phoneDirection(line){
 if(line.callDirection==="incoming"||line.callDirection==="outgoing"||line.callDirection==="unknown")return line.callDirection;
 if(/\b(?:answers?|answered) (?:the|a|his|her|your) (?:phone|call)\b/i.test(line.text))return "incoming";
 if(/\b(?:calls?|called|phoned|phones) (?:you|him|her|them|home|the police)\b/i.test(line.text))return "outgoing";
 return "unknown";
}
function directNarrative(script,art,stages){
 if(!script?.id||!script.cast||!Array.isArray(script.lines)||!script.lines.length)throw Error("Narrative requires id, cast and timed lines");
 const cast=script.cast,beats=[],coverage=[],locations=new Map(),orientations=new Map(),sceneContexts=new Map();const presenceCast=new Map();let cursor=0,previousShot="",previousScene=null,priorPresence=null;
 const assets={...art.assets,...stages.assets};for(const [id,d] of Object.entries(cast))if(!art.cast[d])throw Error("Unknown cast design "+id);
 const require=(condition,message)=>{if(!condition)throw Error(message)};
 const allowed=new Set(["drive","room_entry","room_exit","look","conversation","phone","read","write","drink","sit","walk","reaction","inspect","wait","wave","transfer","diagram","inventory","decision","objectives","timeline","schematic","sequence","decision_tree","branch_compare","countdown","progress","consequences","establish","drop_object"]);
 for(const name of Object.keys(CLIPS))allowed.add(name);
 const emotions={afraid:"fear",terrified:"fear",relieved:"relief",confused:"doubt",shocked:"shock",sad:"sad"};
 for(const [i,rawLine] of script.lines.entries()){const {line,report:wordChoreography}=expandWordChoreography(rawLine,resolveWordCue);const autoCue=automaticActionWord(line,line.intent||inferIntent(line.text));if(autoCue){line.actionWord=autoCue;wordChoreography.push({event:"automatic_action",word:autoCue,frame:resolveWordCue(line,autoCue)});}
  require(typeof line.text==="string"&&line.text.trim(),"Missing sentence "+i);
  const n=line.frames;if(line.actionWord!==undefined&&!["phone","drop_object","transfer"].includes(line.intent||inferIntent(line.text)))throw Error("Word action cue supports phone, transfer and object release; use wordPhases for other actions");require(Number.isInteger(n)&&n>=15,"Sentence requires >=15 measured frames: "+i);
  const scene=sceneChoice(line,stages,previousScene,sceneContexts,script.visualStyle);const selectedStage=scene.selected;const stage=stages.sets[selectedStage];require(stage,"Unknown stage at sentence "+i);
  const candidate=line.creatureReveal||script.visualStyle==="noir"
   ?directCreatureReveal(line,line.subject||line.actors?.[0]?.id,resolveWordCue):null;
  const roomNoise=script.visualStyle==="noir"?inferRoomNoise(line):null;
  const houseDoorMotion=script.visualStyle==="noir"?inferHouseDoor(line,stage):null;
  const surfaces=["noir","horror"].includes(script.visualStyle)?surfaceState(line):null;
  const practicalCue=["noir","horror"].includes(script.visualStyle)||line.practicalMotion?inferPractical(line):null;
  const horror=["noir","horror"].includes(script.visualStyle);
  const watcher=horror?directWatcher(line,stage,n,resolveWordCue,priorPresence?.scope===scene.scopeKey&&priorPresence.stage===selectedStage?priorPresence.watcher:null,presenceCast):null;
  priorPresence=watcher?{scope:scene.scopeKey,stage:selectedStage,watcher}:null;
  if(watcher)watcher.beatFrames=n;
  const reflection=script.visualStyle==="noir"?inferReflectionDelay(line,stage,line.subject||line.actors?.[0]?.id):null;
  if(reflection)line.environment={...line.environment,mirror:reflection};
  const facialActions=script.visualStyle==="noir"||line.facialActions
   ?directFacialActions(line,line.subject||line.actors?.[0]?.id,resolveWordCue):[];
  const catalogLocation=stage.catalog&&scene.reason==="inferred_location";
  const catalogIntent=catalogLocation&&/\b(?:you|he|she|they) (?:enters?|entered)\b/i.test(line.text)&&(line.subject||line.actors?.length)?"room_entry":
   catalogLocation&&(!line.subject&&!line.actors?.length||/\b(?:you|he|she|they) (?:are|is|stand|stands|stood) (?:in|on|at|inside)\b/i.test(line.text))?"establish":null;
  const inferredIntent=inferIntent(line.text);
  const timedGasp=inferredIntent==="gasp"&&facialActions.some(c=>c.kind==="gasp")&&!line.actors?.some(actor=>actor.action==="gasp");
  const authoredIntent=line.intent||inferredIntent;
  const suspenseActor=line.subject||line.actors?.[0]?.id;
  const canLayerSuspense=(!authoredIntent||["look","reaction","wait","establish","hold_breath","double_take"].includes(authoredIntent))&&!line.actionSequence&&!line.actors?.some(actor=>actor.actionSequence||actor.action==="hold_breath"||actor.action==="double_take");
  const suspenseActions=line.suspenseActions||horror&&canLayerSuspense?directSuspense(line,suspenseActor,stage,{watcher}):[];
  const replaceAction=["hold_breath","double_take"].includes(authoredIntent)&&suspenseActions.some(cue=>cue.kind===authoredIntent);
  const intent=replaceAction?"reaction":line.intent||(timedGasp?"reaction":inferredIntent)||catalogIntent||
   (candidate||facialActions.length||suspenseActions.length?"reaction":roomNoise||practicalCue||houseDoorMotion||watcher||reflection||surfaces?.drip!==undefined&&stage.background==="set_horror_kitchen"?(suspenseActor?"reaction":"establish"):null);require(allowed.has(intent),"Unsupported or ambiguous visual intent at sentence "+i+": "+line.text);
  const location=scene.location,scope=narrativeLocation(location,line.narrativeVisual),existing=locations.get(scope)||{},used=new Set(),actors=[],props=[],sounds=[];
  const explicit=line.actors||[];const primary=line.subject||explicit[0]?.id;const secondary=line.other||explicit[1]?.id;
  const graphic=["diagram","inventory","decision","objectives","timeline","schematic","sequence","decision_tree","branch_compare","countdown","progress","consequences"].includes(intent);
  require(graphic||intent==="establish"||cast[primary],"Missing subject at sentence "+i);
  const participants=explicit.length?explicit:(primary?[{id:primary},...(secondary?[{id:secondary}]:[]),...(line.participants||[]).filter(id=>id!==primary&&id!==secondary).map(id=>({id}))]:[]);
  for(const [j,p] of participants.entries()){
   require(cast[p.id]&&!actors.some(a=>a.id===p.id),"Invalid cast at sentence "+i);
   const old=existing[p.id],pref=p.slot||old||(intent==="drive"&&p.id===primary&&stage.slots.left?"left":participants.length===1?"center":j===0?"left":j===1?"right":"center"),reserved=new Set(participants.filter(q=>q.id!==p.id).map(q=>q.slot||existing[q.id]).filter(Boolean)),slot=stage.slots[pref]&&!used.has(pref)&&(!reserved.has(pref)||p.slot||old)?pref:Object.keys(stage.slots).find(k=>!used.has(k)&&!reserved.has(k));
   require(slot,"No available stage anchor at sentence "+i);require(!old||old===slot||p.move||intent==="walk"||intent==="room_entry"||intent==="room_exit","Unexplained relocation at sentence "+i);
   used.add(slot);existing[p.id]=slot;const key=scope+"/"+p.id,oldDirection=orientations.get(key);const frontFacing=p.frontFacing??(script.frontFacing!==false&&(!p.view||p.view==="front")),facing=p.facing??(frontFacing?1:(oldDirection?.facing??(participants.length>1?(stage.slots[slot].x<=288?1:-1):1))),view=p.view||(frontFacing?"front":participants.length>1?"threeQuarter":oldDirection?.view||"front");orientations.set(key,{facing,view});
   actors.push({...characterDirection(script.characterProfiles?.[p.id],p,art.cast[cast[p.id]]),slot,action:p.action||"listen",expression:p.expression||"neutral",facing,view,frontFacing});
  }
  locations.set(scope,existing);
  const a=actors.find(p=>p.id===primary),other=actors.find(p=>p.id===secondary);
  const speaker=line.speaker||line.dialogueActor;if(speaker&&!line.speechOffscreen)require(actors.some(q=>q.id===speaker),"Speaking actor must be visible or explicitly offscreen at sentence "+i);if(speaker&&!line.speechOffscreen){const talker=actors.find(q=>q.id===speaker);if(talker&&!line.actors?.find(q=>q.id===speaker)?.action)talker.action='talk';}
  const setAction=(action)=>{a.action=action;};
  const pos=a?stage.slots[a.slot]:null;
  const size={prop_phone:[29,51],prop_letter:[52,68],prop_photo:[56,64],prop_book:[63,48],prop_pen:[10,45],prop_mug:[44,40]};
  const prop=(id,asset,opts={})=>{require(assets[asset]||script.resources?.[asset],"Missing asset "+asset+" at sentence "+i);const [w,h]=size[asset]||line.objectSize||[60,75];props.push({id,asset,w,h,x:pos?.x||288,y:(pos?.y||420)+100,depth:3,...opts});return id;};
  const sound=(type,frame)=>sounds.push({type,frame:Math.min(n-1,Math.max(0,frame)),source:primary});
  let focus=primary||"wide",insert=null;const recipe=objectRecipe(intent,line,a,pos,n,prop),visualContext=chooseVisualContext(line,intent);if(recipe){setAction(recipe.action);insert=recipe.insert;}
  let conversationalSpeaker=primary,conversationalListener=secondary;
  if(intent==="conversation"){
   require(a&&other&&a!==other,"Conversation requires two visible interlocutors at sentence "+i);
   const visibleSpeaker=speaker&&actors.find(q=>q.id===speaker);
   const talker=visibleSpeaker||a,listener=talker===a?other:a;
   conversationalSpeaker=talker.id;conversationalListener=listener.id;focus=talker.id;
   for(const actor of actors){
    const authored=explicit.find(q=>q.id===actor.id);
    if(!authored?.action)actor.action=actor===talker?"talk":"listen";
    actor.lookAt??=actor===talker?listener.id:talker.id;
    if(!speaker)actor.visualConversation=true;
   }
  }
  if(["room_entry","room_exit"].includes(intent)){require(line.portal?.threshold||stage.edgeAccess?.length,"Room traversal requires a threshold");a.portal={...line.portal,kind:intent==="room_entry"?"enter":"exit"};setAction("walk");}if(intent==="look")setAction("look");if(intent==="reaction"){setAction("listen");a.expression=line.expression||line.actors?.find(p=>p.id===a.id)?.expression||emotions[line.text.toLowerCase().match(/\b(afraid|terrified|relieved|confused|shocked|sad)\b/)?.[1]]||"doubt";}
  if(intent==="wave"){
   a.action="wave";
   a.actionDuration=a.actionDuration??Math.min((n-1)/30,1.8);
   if(other&&!a.lookAt)a.lookAt=other.id;
  }
  if(intent==="wait")setAction("wait");const watchingTV=intent==="look"&&/\b(?:watches?|watched|watching) (?:the |a )?(?:television|TV)\b/i.test(line.text)&&!nonLiteral(line.text)&&stage.props.some(p=>p[0]==="television");if(watchingTV){setAction("look");a.lookAt="television";}if(Object.hasOwn(CLIPS,intent)&&!recipe){setAction(intent);if(CLIPS[intent].duration>=15&&!CLIPS[intent].loop&&a.actionSpeed===undefined)a.actionSpeed=Math.max(.65,Math.min(2.5,CLIPS[intent].duration/Math.max(15,n-5)));}if(["run","stairs_up","stairs_down","carry"].includes(intent)&&line.destination){require(stage.slots[line.destination],"Unknown destination");require(existing[a.id]!==line.destination,"Movement requires distinct destination");require(beats.some(b=>narrativeLocation(b.location,b.narrativeVisual)===scope&&b.actors.some(x=>x.id===a.id)),"Movement requires established starting position");a.slot=line.destination;a.move=stage.routes?.[intent]?{route:intent}:line.obstacles?.length?{avoid:true}:true;existing[a.id]=a.slot;}if(["carry","lift_box","lower_box"].includes(intent)){require(line.asset,"Load action requires asset");const obj=prop("featured_load",line.asset,{holder:a.id,side:"both",...(line.load||{})});if(intent!=="carry")require(line.load?.tracks?.holder,"Lift/lower requires authored holder timing");}
  if(intent==="drive"){setAction("drive");const wheel=stage.props.find(p=>p[0]==="wheel"),seat=stage.props.find(p=>p[0]==="driver_seat");if(wheel&&seat){a.seat=seat[0];a.seated=true;a.lookAt=a.lookAt||[pos.x,pos.y-120];if(!a.contacts?.length&&!a.tracks?.leftHand&&!a.tracks?.rightHand){a.contacts=[{side:"left",target:wheel[0],offset:[-wheel[4]*.28,0],from:0,to:n-1,fadeIn:0,fadeOut:0,grip:"grip"},{side:"right",target:wheel[0],offset:[wheel[4]*.28,0],from:0,to:n-1,fadeIn:0,fadeOut:0,grip:"grip"}];}}}
  if(intent==="sit"){setAction("sit_down");a.actionSpeed=a.actionSpeed??Math.max(1,34/Math.max(1,n-1));const seats=stage.props.filter(p=>stage.anchors?.[p[0]]?.seatAnchor||["prop_chair","prop_sofa","prop_bench","prop_vehicle_seat","prop_diner_booth","prop_medical_chair"].includes(p[1])).map(p=>({id:p[0],distance:Math.abs(p[2]+p[4]*(stage.anchors?.[p[0]]?.seatAnchor?.[0]??.5)-pos.x)})).filter(p=>p.distance<95).sort((a,b)=>a.distance-b.distance);const seat=line.seat||seats[0]?.id;require(seat,"Seat must be specified or available at sentence "+i);a.seat=seat;}
  if(intent==="stand_up"){a.actionSpeed=a.actionSpeed??Math.max(1,34/Math.max(1,n-1));if(line.seat)a.seat=line.seat;}
  if(intent==="walk"){setAction("walk");require(line.destination&&stage.slots[line.destination],"Walking requires destination at sentence "+i);require(!line.actors?.find(p=>p.id===a.id)?.slot||a.slot!==line.destination,"Specify starting position separately");const old=existing[a.id];require(old!==line.destination,"Walking needs distinct start and destination");a.slot=line.destination;
   const approach=stage.routes?.approach;
   a.move=line.obstacles?.length?{avoid:true}:approach?.from===old&&approach.to===a.slot?{route:"approach"}:true;
   const authored=explicit.find(actor=>actor.id===a.id);
   if(a.move.route==="approach"&&authored?.view===undefined&&authored?.frontFacing===undefined){
    a.view="back";a.frontFacing=false;
   }
   existing[a.id]=a.slot; // first occurrence has no previous anchor: explicit tracks provide start
   if(!beats.some(b=>narrativeLocation(b.location,b.narrativeVisual)===scope&&b.actors.some(x=>x.id===a.id)))throw Error("Walking requires a prior establishing sentence for "+a.id);
   // Footfall cues are derived from the authored walk cycle in compileFilm.
  }
  if(intent==="phone"){setAction("phone");const pickup=line.actionWord!==undefined?resolveWordCue(line,line.actionWord):Math.min(n-5,Math.max(8,Math.round(n*.25))),lift=Math.min(n-1,pickup+12),sign=a.facing===-1?-1:1,s=a.scale||pos.scale;
   if(line.actionWord!==undefined&&(pickup<2||pickup>n-5))throw Error("Phone cue needs time before and after pickup");const adult=script.visualStyle==="noir",phoneW=adult?16*s:29,phoneH=adult?30*s:51,bw=art.cast[cast[a.id]]?.bodyWidth??1,begin=phoneHand(0),gripAnchor=[0,.24],point=[pos.x+sign*s*begin[0]*bw,pos.y+s*begin[1]-phoneH*gripAnchor[1]];
   const liftHand=u=>{const h=phoneHand(u);if(!adult)return h;const end=phoneHand(1),k=u*u*(3-2*u),goal=[20/bw,15];return h.map((v,i)=>v+(goal[i]-end[i])*k);};
   prop("featured_phone","prop_phone",{w:phoneW,h:phoneH,x:point[0],y:point[1],side:"right",gripAnchor,tracks:{holder:[{f:0,v:null,ease:"hold"},{f:pickup,v:a.id}]}});
   a.frontFacing=true;a.view="front";a.bodyLean=0;a.breath=0;a.rightElbowBend=1;a.rightGrip="grip";
   a.tracks={...(a.tracks||{}),rightHand:[{f:0,v:begin},{f:pickup,v:begin},...Array.from({length:lift-pickup},(_,i)=>({f:pickup+i+1,v:liftHand((i+1)/(lift-pickup)),ease:"linear"}))]};const direction=phoneDirection(line);if(direction==="incoming"&&pickup>0)sounds.push({type:"ring",frame:0,durationFrames:pickup,source:primary});sound("lift",pickup);insert="featured_phone";
  }
  if(["read","write","drink","inspect"].includes(intent)){setAction(intent);let asset=line.asset||({read:"prop_letter",write:"prop_pen",drink:"prop_mug",inspect:"prop_photo"}[intent]);const resource=script.resources?.[asset],evidence=["document","photo","phone_screen","surveillance"].includes(resource?.type);insert=prop(line.objectId||"featured_object",asset,{holder:a.id,...(line.portable?{portable:true,persistent:true}:{}),...(evidence?{w:["phone_screen","surveillance"].includes(resource?.type)?36:60,h:["phone_screen","surveillance"].includes(resource?.type)?64:80,angle:0,side:"right",gripAnchor:[-.32,.42]}:{})});if(evidence&&["read","inspect"].includes(intent)&&!a.tracks?.rightHand&&!a.contacts?.length&&!a.actionSequence){a.tracks={...a.tracks,rightHand:[{f:0,v:[30,82]},{f:Math.min(n-1,12),v:[54,63]}].filter((q,i,ks)=>!i||q.f>ks[i-1].f)};}if(intent==="write"){const phaseRate=2*Math.PI*1.5*(a.actionSpeed??1)/30,period=Math.max(4,Math.round(2*Math.PI/phaseRate));for(let f=Math.max(1,Math.round(period*.25));f<n;f+=period)sound("pen",f);}if(intent==="read"||intent==="inspect")sound(["phone_screen","surveillance"].includes(resource?.type)?"phone_tap":"paper",Math.min(8,n-1));if(intent==="drink")sound("sip",Math.min(n-1,Math.round(n*.45)));}
  const transfers=[];
  if(intent==="transfer"){require(other&&line.asset&&Array.isArray(line.meetingPoint),"Transfer requires recipient, object and shared point");setAction("offer");other.action="receive";a.lookAt=other.id;other.lookAt=a.id;const obj=prop(line.objectId||"featured_object",line.asset,{...(line.portable?{portable:true,persistent:true}:{})});const handover=line.actionWord!==undefined?resolveWordCue(line,line.actionWord):Math.floor(n*.5);transfers.push({prop:obj,from:a.id,to:other.id,point:line.meetingPoint,frame:handover});sound("lift",handover);}
  if(a&&line.emotions)a.emotions=line.emotions;if(a&&line.actionSequence)a.actionSequence=line.actionSequence;for(const actor of actors){const lastMove=(actor.actionSequence||[]).filter(q=>q.destination).at(-1);if(lastMove){require(stage.slots[lastMove.destination],"Unknown phase destination");existing[actor.id]=lastMove.destination;}const lastFacing=(actor.actionSequence||[]).filter(q=>q.facing!==undefined).at(-1);if(lastFacing)orientations.set(scope+"/"+actor.id,{facing:lastFacing.facing,view:lastFacing.view||actor.view});}
  // An explicitly authored action always wins. Otherwise, enrich static
  // narration with a uniquely matched literal performance from the catalog.
  if(a&&["establish","reaction","wait","look"].includes(intent)&&line.autoVisual!==false&&!nonLiteral(line.text)&&!a.contacts?.length&&!a.actionSequence&&!a.move&&!a.tracks?.leftHand&&!a.tracks?.rightHand){
   const authored=line.actors?.find(q=>q.id===a.id)?.action;
   const matches=inferredVisualActions(line.text).filter(id=>Object.hasOwn(CLIPS,id)&&!FULL_BODY.has(id)&&!["scroll_phone","turn_page","type_keyboard"].includes(id));
   if(matches.length===1&&(!authored||["idle","listen","wait","look"].includes(authored))){a.action=matches[0];const clip=CLIPS[a.action];if(!clip.loop&&a.actionSpeed===undefined)a.actionSpeed=Math.max(.65,Math.min(2.5,clip.duration/Math.max(15,n-5)));}
  }
  for(const p of line.props||[])props.push({...p});for(const e of line.sounds||[])sounds.push({...e});for(const e of timedSounds(line))sounds.push(e);
  let shots;
  if(graphic){require(line.graphic?.kind===intent,"Graphic intent requires authored factual/fictional data at sentence "+i);shots=[{frames:n,focus:"wide",graphic:line.graphic,movement:"hold"}];}
  else if(intent==="establish"){shots=[{frames:n,focus:"wide",movement:"hold"}];}
  else if(n>=60&&insert){const m=intent==="phone"?Math.min(n-30,Math.max(18,Math.round(n*.24))):Math.round(n*.37);shots=[{frames:m,focus:insert,framing:"detail",movement:"hold",...(intent==="phone"?{}:{graphic:{kind:"object",subject:insert,palette:"paper"}})},{frames:n-m,focus,framing:"medium",movement:"hold"}];}
  else if(n>=70&&intent==="conversation"){const m=Math.round(n*.58);shots=[{frames:m,focus,framing:"medium",movement:"hold"},{frames:n-m,focus:conversationalListener,framing:"portrait",movement:"hold"}];}
  else{const framing=intent==="reaction"?"portrait":FULL_BODY.has(intent)?"full":intent==="walk"||intent==="sit"||intent==="transfer"?"full":"medium";const key=focus+"/"+framing;shots=[{frames:n,focus:intent==="walk"||intent==="transfer"?"wide":focus,framing,movement:key===previousShot?"push":"hold"}];}
  if(!graphic&&intent!=="establish"&&line.montage!==false){const improved=directMontage({frames:n,intent,primary:conversationalSpeaker,secondary:conversationalListener,insert,actors,sounds,line,previousShot});if(improved)shots=improved;}
  for(const shot of shots){if(!shot.graphic&&shot.focus!=="wide")shot.follow=true;if((intent==="walk"||intent==="sit"||FULL_BODY.has(intent))&&!shot.graphic&&!shot.role){shot.focus=primary;shot.framing="full";shot.movement="follow";shot.follow=true;}if(intent==="transfer"&&!shot.graphic&&!shot.role){shot.group=[primary,secondary];shot.follow=true;}}if(actors.some(a=>a.actionSequence?.some(q=>q.destination)))shots=[{frames:n,focus:primary,framing:"full",movement:"follow",follow:true}];if(line.pairActions?.length&&!line.cameraSequence){shots=[{frames:n,focus:"wide",group:actors.map(a=>a.id),follow:true,movement:"hold",role:"pair_contact"}];}if(line.groupMotion){const members=line.groupMotion.members||[];for(const m of members){require(actors.some(a=>a.id===m.id)&&stage.slots[m.destination],"Invalid group destination");existing[m.id]=m.destination;}shots=[{frames:n,focus:"wide",group:members.map(m=>m.id),follow:true,movement:"hold"}];}if(recipe?.physics&&!line.cameraSequence){const cut=Math.min(n-15,Math.max(15,recipe.release+4));shots=[{frames:cut,focus:primary,framing:'medium',movement:'hold',follow:true},{frames:n-cut,focus:recipe.insert,framing:'detail',movement:'follow',follow:true}];}if(["room_entry","room_exit"].includes(intent)&&!line.cameraSequence)shots=[{frames:n,focus:"wide",framing:"full",movement:"hold",role:"room_traversal"}];if(line.cameraSequence){if(graphic)throw Error('Camera sequence requires an illustrated scene');shots=[{frames:n,focus:'wide',movement:'hold',cameraSequence:line.cameraSequence}];}const rhythm=narrativeRhythm(line,n);shots=directRhythm({line,n,intent,primary,insert,shots,actors,previousShot,rhythm});const evidenceResource=script.resources?.[props.find(p=>p.id===insert)?.asset];const reveal=evidenceShots({line,n,primary,other,insert,resource:evidenceResource,rhythm});if(reveal&&['read','inspect'].includes(intent))shots=reveal;const directed=sceneCoverage({line,n,intent,primary,actors,shots,scene,stage,previousShot,rhythm});shots=directed.shots;if(directed.reason==="suspense_look_cut"&&a&&!a.lookAt)a.lookAt=stage.focus[stage.suspenseFocus].slice(0,2);if(['noir','horror'].includes(script.visualStyle)&&intent==='establish'&&actors.length>=3&&!line.cameraSequence&&!line.environment?.mirror&&line.montage!==false&&shots.every(s=>!s.graphic)&&n>=60){const cut=Math.max(30,Math.min(n-24,Math.round(n*.55)));shots=[{frames:cut,focus:'wide',group:actors.map(a=>a.id),follow:true,movement:'hold',role:'group_establish'},{frames:n-cut,focus:primary,framing:'portrait',follow:true,movement:'hold',role:'emotional_emphasis'}];}if(['noir','horror'].includes(script.visualStyle)&&intent==='establish'&&actors.length===2&&!line.cameraSequence&&!line.environment?.mirror&&line.montage!==false&&!line.props?.some(p=>p.tracks)&&shots.every(s=>!s.graphic)){shots=[{frames:n,focus:'wide',group:actors.map(a=>a.id),follow:true,movement:'hold',role:'two_subject_tension'}];}if(line.environment?.mirror&&['noir','horror'].includes(script.visualStyle)&&!line.cameraSequence){const q=line.environment.mirror,coverage=q.coverage||'reveal';if(coverage==='subject'&&primary)shots=[{frames:n,focus:primary,framing:'portrait',movement:'hold',follow:true,role:'emotional_emphasis'}];else if(coverage==='wide')shots=[{frames:n,focus:'wide',framing:'full',movement:'hold',role:'mirror_context'}];else if(coverage==='detail'||n<55)shots=[{frames:n,focus:'environment_mirror',framing:'detail',movement:'hold',role:q.mode==='copy'?'mirror_context':'reveal_detail'}];else{const cut=Math.max(24,Math.min(n-28,Math.round(n*.38)));shots=[{frames:cut,focus:'wide',framing:'full',movement:'hold',role:'mirror_context'},{frames:n-cut,focus:'environment_mirror',framing:'detail',movement:'hold',role:q.mode==='copy'?'mirror_context':'reveal_detail'}];}}previousScene=scene;if(intent==="room_exit"&&a){delete existing[a.id];orientations.delete(scope+"/"+a.id);}if(line.transition)shots[0].transition=line.transition;
  if(intent==="wave"&&!line.cameraSequence)
   shots=shots.map(shot=>shot.focus===primary&&!shot.graphic?{...shot,framing:"gesture",follow:true}:shot);
  previousShot=shots.at(-1).architectureAsset?"architecture/insert":shots.at(-1).focus+"/"+(shots.at(-1).framing||"");
  let practicalMotion=practicalCue;
  if(practicalMotion&&!practicalMotion.sourceProp&&!practicalMotion.source){
   const kind=practicalMotion.kind;
   if(kind==="phone_glow"||kind==="flashlight_search"){
    const wanted=kind==="phone_glow"?"prop_phone":"prop_flashlight";
    let emitter=props.find(p=>p.asset===wanted||kind==="phone_glow"&&script.resources?.[p.asset]?.type==="phone_screen")?.id;
    if(!emitter&&kind==="flashlight_search"&&a){
     const scale=a.scale??pos.scale;
     const sweep=Math.round((n-1)*.52);
     emitter=prop("featured_flashlight",wanted,{holder:a.id,w:15*scale,h:36*scale,
      gripAnchor:[0,.19],tracks:{angle:[{f:0,v:-58},{f:sweep,v:12},{f:n-1,v:61}]}});
     if(!a.tracks?.rightHand&&!a.rightHand&&!a.actionSequence&&!a.contacts?.some(c=>c.side==="right")){
      a.tracks={...a.tracks,rightHand:[{f:0,v:[15,72]},{f:sweep,v:[35,64]},{f:n-1,v:[51,75]}]};
     }
     if(!line.cameraSequence){
      shots=shots.map(shot=>shot.focus===a.id&&!shot.graphic?{...shot,framing:"full"}:shot);
      previousShot=shots.at(-1).focus+"/"+(shots.at(-1).framing||"");
     }
    }
    if(emitter)practicalMotion={...practicalMotion,sourceProp:emitter};
   }
  }
  const creatureReveal=line.creatureReveal||["establish","reaction","look","wait"].includes(intent)?candidate:null;
  if(creatureReveal&&creatureReveal.kind!=="human"&&!line.cameraSequence&&line.montage!==false
    &&n>=52&&shots.every(q=>!q.graphic)
    &&!actors.some(q=>q.move||q.portal||q.actionSequence)&&!line.groupMotion&&!line.groupPerformance&&!insert){
   const cut=Math.max(20,Math.min(n-22,creatureReveal.frame??Math.round(n*.40)));
   const subject=creatureReveal.actor;
   shots=[{frames:cut,focus:subject,framing:"medium",movement:"hold",follow:true,role:"uncanny_setup"},
    {frames:n-cut,focus:subject,framing:["long_arms","hollow"].includes(creatureReveal.kind)?"full":"portrait",movement:"push",follow:true,role:"uncanny_reveal"}];
   previousShot=subject+"/"+shots[1].framing;
  }
  if(houseDoorMotion&&!line.cameraSequence&&line.montage!==false&&!insert&&!line.actionSequence&&!line.groupPerformance
    &&["establish","look","reaction","wait"].includes(intent)){
   const view=stage.houseDoor.focus,doorShot={focus:view,framing:"full",movement:"push",role:"house_door",...(a?{pointOfView:a.id}:{})};
   if(a&&!a.lookAt)a.lookAt=stage.focus[view].slice(0,2);
   if(a&&n>=64){
    const cut=Math.round(n*.23);
    shots=[{focus:a.id,framing:"portrait",frames:cut,movement:"hold",follow:true,role:"look_setup"},
     {...doorShot,frames:n-cut}];
   }else shots=[{...doorShot,frames:n}];
   previousShot=view+"/full";
  }
  if(surfaces?.drip===true&&stage.focus.faucet&&!line.cameraSequence&&line.montage!==false&&!insert
     &&["establish","look","reaction","wait"].includes(intent)&&!line.actionSequence){
   const detail={focus:"faucet",movement:"hold",role:"house_detail",...(a?{pointOfView:a.id}:{})};
   const cut=a&&n>=61?Math.max(39,Math.min(n-21,Math.round(n*.6))):n;
   shots=[{...detail,frames:cut}];
   if(cut<n)shots.push({focus:a.id,framing:"portrait",frames:n-cut,movement:"hold",follow:true,role:"reaction"});
   previousShot=shots.at(-1).focus+"/"+(shots.at(-1).framing||"");
  }
  if(reflection&&a&&!a.actionSequence&&!a.tracks?.rightHand&&!line.actors?.find(q=>q.id===a.id)?.action){
   const move=Math.max(4,Math.min(n-6,Math.round(n*.24)));
   const swing=Math.max(2,Math.floor((n-1-move)/5));
   const hands=[[0,[44,118]],[move,[48,18]],[move+swing,[65,16]],
    [move+swing*2,[47,16]],[move+swing*3,[59,18]],[move+swing*4,[44,118]]];
   a.tracks={...a.tracks,rightHand:hands.filter(([f])=>f<n).map(([f,v])=>({f,v}))};
   const authored=line.actors?.find(q=>q.id===a.id),mirrorTarget=stage.focus.mirror;
   a.lookAt??=mirrorTarget.slice(0,2);
   a.waveHand="right";
   if(authored?.view===undefined&&authored?.frontFacing===undefined){a.frontFacing=false;a.view="threeQuarter";}

  }
  if(intent==="walk"&&a?.move?.route==="approach"&&stage.focus.interior_axis&&
     !line.cameraSequence&&line.montage!==false&&!line.groupMotion&&!line.groupPerformance){
   shots=[{frames:n,focus:"interior_axis",movement:"hold",role:"depth_traversal"}];
   previousShot="interior_axis/full";
  }
  if(watcher){
   const target=watcher.target??primary;
   if(watcher.placement==="pursuit")require(actors.some(p=>p.id===target),"Pursuit needs a visible target at sentence "+i);
   const pursuit=watcher.placement==="pursuit";
   if(!pursuit&&a&&!a.lookAt)a.lookAt=stage.focus[watcher.focus].slice(0,2);
   if(!line.cameraSequence&&line.montage!==false&&!insert&&!line.actionSequence&&!line.groupPerformance&&!line.groupMotion
      &&(["establish","look","reaction","wait"].includes(intent)||pursuit&&["walk","run","room_entry","room_exit"].includes(intent))){
    shots=watcherShots(watcher,n,target);
    previousShot=watcher.focus+"/full";
   }
  }
  const strangeSound=directRoomNoise(line,roomNoise,stage,n,resolveWordCue,sounds);
  if(strangeSound){
   sounds.push(strangeSound);
   if(a&&!a.uncanny&&(intent==="reaction"||intent==="look")){
    a.lookAt??=strangeSound.origin;
    if(!a.reaction&&!a.actionSequence&&!a.tracks?.bodyLean)a.soundReactionFrame=strangeSound.frame;
   }
  }
  const scare=(script.visualStyle==="noir"||horror&&watcher)&&watcher?.placement!=="pursuit"&&["establish","look","reaction","wait"].includes(intent)
   ?directScare(line,n,{actor:primary,watcher,door:houseDoorMotion,sound:strangeSound,resolveWordCue}):null;
  if(watcher?.sound){
   const contactFrame=watcher.sound==="tap"&&watcher.placement==="window"?Math.min(n-1,watcher.exit??n-1,watcher.reveal+8):watcher.reveal;
   const existing=sounds.find(event=>event.type===watcher.sound&&Math.abs(event.frame-contactFrame)<=2);
   watcher.contactFrame=existing?.frame??contactFrame;
   if(!existing)sounds.push({type:watcher.sound,frame:contactFrame,gain:.45,source:"doorway_watcher",
    ...(watcher.placement==="window"?{surface:"glass"}:{})});
  }
  if(scare?.kind==="sound")for(const actor of actors)if(actor.id===scare.actor){
   delete actor.soundReactionFrame;
   if(actor.lookAt===strangeSound.origin){
    scare.look=strangeSound.origin;
    delete actor.lookAt;
   }
  }
  if(scare&&!line.cameraSequence&&line.montage!==false&&!insert&&!line.actionSequence&&!line.groupPerformance
     &&!actors.some(actor=>actor.move||actor.portal||actor.actionSequence)){
   const focus=scare.kind==="door"?stage.houseDoor.focus:watcher?.focus;
   if(scare.actor&&!actors.some(actor=>actor.id===scare.actor))throw Error("Scare reaction needs a visible actor");
   if(scare.actor||focus)shots=scareShots(scare,n,{actor:scare.actor,focus});
   previousShot=shots.at(-1).focus+"/"+(shots.at(-1).framing||"");
  }
  const face=facialActions.find(cue=>cue.actor===primary);
  if(face&&!scare&&!watcher&&!reflection&&!creatureReveal&&!insert&&!houseDoorMotion&&!line.cameraSequence&&line.montage!==false&&
    ["establish","reaction","wait","look"].includes(intent)&&actors.length===1&&!a.actionSequence&&!a.move&&!a.portal&&n>=44){
   const setup=Math.max(14,Math.min(n-24,face.frame-4));
   shots=[{frames:setup,focus:primary,framing:"medium",follow:true,movement:"hold",role:"expression_setup"},
    {frames:n-setup,focus:primary,framing:"portrait",follow:true,movement:"hold",role:"expression_detail"}];
   previousShot=primary+"/portrait";
  }
  let suspenseCut=false;
  if(suspenseActions.length&&!scare&&!watcher&&!reflection&&!creatureReveal&&!insert&&!houseDoorMotion&&!face&&
    !line.cameraSequence&&line.montage!==false&&!line.groupMotion&&!line.groupPerformance&&!line.pairActions&&!line.objectActions&&
    ["look","reaction","wait","establish"].includes(intent)&&actors.length===1&&!a.move&&!a.portal){
   const cue=suspenseActions.find(q=>q.actor===primary);
   const directedShots=suspenseShots(cue,n,line.montage?.minFrames??20);
   if(directedShots){shots=directedShots;suspenseCut=true;previousShot=shots.at(-1).focus+"/"+(shots.at(-1).framing||"");}
  }
  for(const cue of facialActions)if(cue.kind==="gasp"&&(!speaker||speaker!==cue.actor||line.speechOffscreen)&&
    !sounds.some(e=>e.type==="breath"&&Math.abs(e.frame-cue.frame)<10)){
   sounds.push({type:"breath",frame:cue.frame,gain:.58,source:cue.actor});
  }
  if(horror)directUneasyPair(line,actors,primary,secondary);
  beats.push({frames:n,stage:selectedStage,location,...(suspenseActions.length?{suspenseActions}:{}),...(facialActions.length?{facialActions}:{}),...(scare?{scare}:{}),...(watcher?{watcher}:{}),...(houseDoorMotion?{houseDoorMotion}:{}),...(creatureReveal?{creatureReveal}:{}),...(surfaces?{surfaceState:surfaces}:{}),...(practicalMotion?{practicalMotion}:{}),...(line.narrativeVisual?{narrativeVisual:line.narrativeVisual}:{}),actors,...visualContext,...narrativeTreatment(line,rhythm,visualContext),...(recipe?.physics?{objectPhysics:recipe.physics}:{}),...(line.atmosphere?{atmosphere:line.atmosphere}:{}),...(line.travel?{travel:line.travel}:{}),...(line.objectPhysics?{objectPhysics:line.objectPhysics}:{}),...(line.furnitureMoves?{furnitureMoves:line.furnitureMoves}:{}),...(line.doors?{doors:line.doors}:{}),...(line.groupMotion?{groupMotion:line.groupMotion}:{}),...(line.objectActions?{objectActions:line.objectActions}:{}),props:[...props,...(line.mechanisms||[])],sounds,shots,transfers,...((watchingTV||line.screenStates)?{screenStates:{...(watchingTV?{television:{on:true}}:{}),...(line.screenStates||{})}}:{}),...(line.stageMotion===false?{stageMotion:false}:{}),...(line.forget?{forget:line.forget}:{}),...(line.mechanismCommands?{mechanismCommands:line.mechanismCommands}:{}),obstacles:line.obstacles||[],...(line.pairActions?{pairActions:line.pairActions}:{}),...(line.environment?{environment:line.environment}:{}),...(line.groupPerformance?{groupPerformance:line.groupPerformance}:{}),...(line.emotionalEvents?{emotionalEvents:line.emotionalEvents}:{}),...(line.scenarioState?{scenarioState:line.scenarioState}:{}),...(line.scenarioMeter?{scenarioMeter:line.scenarioMeter}:{}),...(line.scenarioHUD?{scenarioHUD:line.scenarioHUD}:{}),...(line.parallax?{parallax:line.parallax}:{}),...((line.depthSettings||intent==="conversation"&&!line.groupMotion&&!line.actionSequence&&!line.groupPerformance&&!line.pairActions)?{depthSettings:{...(intent==="conversation"?{sortActors:true,attachProps:true}:{}),...(line.depthSettings||{})}}:{}),...(line.perspective?{perspective:line.perspective}:{}),...(line.audio?{audio:line.audio}:{}),...(line.lighting?{lighting:line.lighting}:{})});
  coverage.push({sentence:i,text:line.text,from:cursor,to:cursor+n-1,intent,stage:selectedStage,stageReason:scene.reason,coverageReason:scare?"timed_scare":watcher?"horror_presence":suspenseCut?"suspense_action":directed.reason,...(suspenseActions.length?{suspenseActions}:{}),...(facialActions.length?{facialActions}:{}),...(scare?{scare}:{}),...(watcher?{watcher}:{}),...(creatureReveal?{creatureReveal}:{}),actors:actors.map(x=>x.id),assets:props.map(x=>x.asset),sounds:sounds.map(x=>x.type),shots:shots.length,recipe:recipe?intent:null,derivedAtmosphere:!!visualContext.atmosphere,derivedMood:visualContext.audio?.mood||null,physics:!!recipe?.physics,wordChoreography,wordClock:line.wordClock?{confirmed:line.wordClock.filter(q=>q.confirmed).length,total:line.wordClock.length,actionFrame:line.actionWord!==undefined?resolveWordCue(line,line.actionWord):null}:null,rhythm,cutFrames:shots.slice(0,-1).map((_,j)=>shots.slice(0,j+1).reduce((sum,v)=>sum+v.frames,0))});cursor+=n;
 }
 return {plan:{id:script.id,cast,characterProfiles:script.characterProfiles,beats,resources:script.resources||{},simulation:script.simulation,visualStyle:script.visualStyle},coverage:{frames:cursor,words:coverage.reduce((sum,v)=>sum+v.rhythm.words,0),targetWordsPerSecond:3,wordsPerSecond:Math.round(coverage.reduce((sum,v)=>sum+v.rhythm.words,0)*3000/cursor)/100,sentences:coverage}};
}
export {inferIntent,directNarrative};
