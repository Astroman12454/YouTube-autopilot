import {noirLocationCues} from './noir_catalog.mjs';
function sceneChoice(line,stages,previous,contexts,visualStyle=null){
 const names=stages.sets,explicit=line.stageVariant||line.stage;
 const rules=[["archive",/\b(?:in|inside|enters?|entered) (?:the|an|a) (?:archive|records room)\b/i],["hospital_corridor",/\b(?:in|inside|enters?|entered) (?:the|a) hospital (?:corridor|hallway)\b/i],["diner",/\b(?:in|inside|enters?|entered) (?:the|a) (?:diner|cafeteria)\b/i],["motel_exterior",/\b(?:outside|in front of|arrives? at|arrived at) (?:the|a) motel\b/i],["parking_garage",/\b(?:in|inside|enters?|entered) (?:the|a) parking garage\b/i],["bathroom",/\b(?:in|inside|enters?|entered) (?:the|a|your|his|her) bathroom\b/i],["bedroom",/\b(?:in|inside|enters?|entered) (?:the|a|your|his|her) bedroom\b/i],["living_room",/\b(?:in|inside|enters?|entered) (?:the|a|your|his|her) living room\b/i],["office",/\b(?:in|inside|enters?|entered) (?:the|an|your|his|her) office\b/i],["interview",/\b(?:in|inside|enters?|entered) (?:the|an) interview room\b/i],["hallway",/\b(?:in|inside|enters?|entered) (?:the|a) (?:hallway|corridor)\b/i],["reception_lobby",/\b(?:in|inside|enters?|entered) (?:the|a) (?:reception|lobby)\b/i],["warehouse",/\b(?:in|inside|enters?|entered) (?:the|a|an) warehouse\b/i],["street",/\b(?:on|onto|along) (?:the|a|your|his|her) (?:street|road)\b/i]];
 const blocked=/\b(?:not|never|instead of|imagines?|pretends?|might|would|could|without|almost|didn.t|doesn.t|can.t|won.t)\b/i.test(line.text);
 const noir=["noir","horror"].includes(visualStyle);
 const noirMap={bedroom:"horror_bedroom",bathroom:"horror_bathroom",living_room:"horror_living_room",office:"horror_study",hallway:"horror_hall",street:"horror_street"};
 const extra=noir?[["horror_porch",/\b(?:on|onto|at|across) (?:the|a|your|his|her) (?:front )?porch\b/i],["horror_basement",/\b(?:in|inside|enters?|entered|goes? down (?:to|into)|walks? into) (?:the|a|your|his|her) basement\b/i],["horror_attic",/\b(?:in|inside|enters?|entered|climbs? into|walks? into) (?:the|an|your|his|her) attic\b/i],["horror_kitchen",/\b(?:in|inside|enters?|entered|walks? into) (?:the|a|your|his|her) kitchen\b/i],["horror_train",/\b(?:inside|aboard|boards?|boarded|on) (?:the|a|your|his|her) (?:train|carriage)\b/i],["horror_stairs",/\b(?:on|at|climbs?|climbed) (?:the|a|your|his|her) (?:stairs|staircase)\b/i]]:[];
 const catalog=noir&&!blocked?noirLocationCues(line.text):{ids:[],remaining:line.text};
 const inferred=blocked?[]:[...new Set([...catalog.ids.filter(id=>names[id]),...[...rules,...extra].filter(([,re])=>re.test(catalog.remaining))
   .map(([id])=>noir&&names[noirMap[id]]?noirMap[id]:id).filter(id=>names[id])])];
 if(!explicit&&inferred.length>1)throw Error("Ambiguous scene location: "+line.text);
 const rawBase=line.stage||line.stageVariant||inferred[0]||previous?.base;
 if(!rawBase||!names[rawBase])throw Error("Missing or unknown stage: "+rawBase);
 const base=rawBase.endsWith("_night")&&names[rawBase.slice(0,-6)]?rawBase.slice(0,-6):rawBase;
 const visual=typeof line.narrativeVisual==="string"?{kind:line.narrativeVisual}:line.narrativeVisual||{};
 const mode=visual.kind||"present",branch=visual.branch||"default",world=JSON.stringify([mode,branch]);
 // An omitted location continues a named set only within the same narrative world and stage family.
 const location=line.location||(previous?.base===base&&previous.world===world?previous.location:base),scopeKey=JSON.stringify([location,mode,branch]);
 const prior=contexts.get(scopeKey),night=/^(?:at night|that night|later that night|after dark|at midnight)\b/i.test(line.text.trim()),day=/^(?:at dawn|the next morning|that morning|in daylight|at noon)\b/i.test(line.text.trim());
 const wanted=line.timeOfDay??(!blocked&&night?"night":!blocked&&day?"day":null);
 if(wanted&&!["night","day"].includes(wanted))throw Error("Unknown time of day");
 const family=base.replace(/_night$/,"");
 let selected=line.stageVariant||rawBase,reason=line.stageVariant?"authored_variant":line.stage?"authored_stage":inferred.length?"inferred_location":"previous_location";
 const explicitNight=Boolean(line.stage?.endsWith("_night"));
 if(!line.stageVariant&&!explicitNight&&line.autoVisual!==false){
   if(wanted==="night"&&names[family+"_night"]){selected=family+"_night";reason=line.timeOfDay?"authored_time":"literal_night";}
   else if(wanted==="day"){selected=base;reason=line.timeOfDay?"authored_time":"literal_day";}
   else if(prior?.base===base&&prior.selected&&names[prior.selected]){selected=prior.selected;reason="location_continuity";}
 }
 if(!names[selected])throw Error("Unknown stage variant "+selected);
 const changed=!previous||previous.location!==location||previous.selected!==selected||previous.scopeKey!==scopeKey;
 const result={base,selected,location,scopeKey,world,changed,reason};contexts.set(scopeKey,result);return result;
}

function sceneCoverage({line,n,intent,primary,actors,shots,scene,stage,previousShot,rhythm}){
 const locked=line.autoVisual===false||line.montage===false||line.cameraSequence||line.groupMotion||line.actionSequence||line.groupPerformance||line.objectActions||line.objectPhysics||line.furnitureMoves||line.mechanismCommands||line.pairActions||line.travel||actors.some(a=>a.actionSequence||a.move||a.tracks?.x||a.tracks?.y)||shots.some(s=>s.graphic);
 if(locked)return {shots,reason:"authored_or_action_locked"};
 if(line.stageView==="architecture"&&intent==="establish"&&!actors.length&&stage?.detailViews?.architecture)return {shots:[{frames:n,focus:"wide",architectureAsset:stage.detailViews.architecture,movement:"hold",role:"independent_architecture"}],reason:"authored_architecture_insert"};
 if(line.stageView&&intent==="establish"&&!actors.length&&stage?.focus?.[line.stageView])return {shots:[{frames:n,focus:line.stageView,framing:"full",movement:"hold",role:"architecture_detail"}],reason:"authored_room_view"};
 const a=actors.find(q=>q.id===primary);
 if(!a){if(intent==="establish"&&shots.length===1&&shots[0].focus==="wide"&&!shots[0].group){if(scene.changed)return {shots:[{...shots[0],foreground:true}],reason:"empty_location_establish"};if(n>=45&&stage?.detailViews?.architecture&&!previousShot.startsWith("architecture/"))return {shots:[{frames:n,focus:"wide",architectureAsset:stage.detailViews.architecture,movement:"push",role:"independent_architecture"}],reason:"independent_architecture_insert"};const view=previousShot.startsWith("room_left/")?"room_right":"room_left";if(n>=30&&stage?.focus?.[view])return {shots:[{...shots[0],focus:view,framing:"full",movement:"hold",role:"architecture_detail"}],reason:"alternate_room_coverage"};}return {shots,reason:"no_subject"};}
 const tensionTarget=stage?.suspenseFocus;
 const environmentalLook={
  doorway:/\b(?:stare|look|peer|glance)\w* (?:at|toward|into|through) (?:the )?(?:open |dark )?(?:doorway|door)\b/i,
  threshold:/\b(?:light|shadow) (?:under|beneath) (?:the )?door\b/i,
  closet:/\b(?:stare|look|peer|glance)\w* (?:at|toward|into) (?:the )?(?:open |dark )?(?:wardrobe|closet)\b/i,
  window:/\b(?:stare|look|peer|glance)\w* (?:at|toward|through|out of) (?:the )?window\b/i,
  mirror:/\b(?:stare|look|peer|glance)\w* (?:at|into) (?:the )?mirror\b/i
 };
 if(stage?.catalog&&tensionTarget&&!environmentalLook[tensionTarget]){
  const label=tensionTarget.replaceAll("_"," ");
  environmentalLook[tensionTarget]=new RegExp(`\\b(?:stare|look|peer|glance)\\w* (?:at|toward|into|through) (?:the )?${label}\\b`,"i");
 }
 const blockedLook=/\b(?:not|never|without|cannot|can't|didn't|imagines?|pretends?)\b/i.test(line.text);
 const minInsert=line.montage?.minFrames??21;
 if(intent==="look"&&actors.length===1&&tensionTarget&&n>=minInsert*2&&!blockedLook
    &&environmentalLook[tensionTarget]?.test(line.text)&&!line.practicalMotion&&!line.environment?.mirror
    &&!actors[0].contacts?.length&&!actors[0].tracks?.leftHand&&!actors[0].tracks?.rightHand){
   const cut=Math.max(minInsert,Math.min(n-minInsert,Math.round(n*.42)));
   return {shots:[
    {focus:primary,framing:"portrait",follow:true,movement:"hold",frames:cut,role:"look_setup"},
    {focus:tensionTarget,framing:"full",movement:"push",frames:n-cut,role:"environmental_look",pointOfView:primary}
   ],reason:"suspense_look_cut"};
 }
 // Do not overwrite a reveal/reaction cut already timed by the narrative director.
 if(shots.some(s=>["narrative_context","narrative_emphasis","reveal_detail","reveal_reaction"].includes(s.role)))return {shots,reason:"narrative_cut_preserved"};
 const min=line.montage?.minFrames??21,wide=stage?.background?.startsWith("set_horror_")&&stage.background!=="set_horror_porch"&&!stage.catalog?{focus:primary,framing:"full",follow:true,role:"location_establish",movement:"hold"}:{focus:"wide",framing:"full",role:"location_establish",movement:"hold",foreground:true};
 const axis=stage.focus.corridor_axis?"corridor_axis":stage.focus.interior_axis?"interior_axis":null;
 if(scene.changed&&axis&&["establish","look","wait"].includes(intent)&&actors.length===1&&n>=min*2){
  const cut=Math.max(min,Math.min(n-min,Math.round(n*.36)));
  return {shots:[
   {focus:axis,frames:cut,movement:"hold",role:"location_establish"},
   {focus:primary,framing:"medium",frames:n-cut,follow:true,movement:"hold",role:"subject_context"}
  ],reason:axis+"_then_subject"};
 }
 const mid={focus:primary,framing:"medium",follow:true,role:"subject_context",movement:"hold"};
 const portrait={focus:primary,framing:"portrait",follow:true,role:"emotional_emphasis",movement:"hold",composition:{headroom:.045}};
 // On arrival, first show both speakers in their shared environment, without adding cuts or moving the reaction cue.
 if(scene.changed&&intent==="conversation"&&actors.length===2&&shots.length>=3&&shots[0].role==="dialogue"&&shots[1].group?.length===2&&shots[1].role==="establish"){
 const [speaker,context,...rest]=shots;return {shots:[{...context,frames:speaker.frames},{...speaker,frames:context.frames},...rest],reason:"new_location_conversation_context"};
 }
 if(scene.changed&&intent==="establish"&&actors.length===1&&n>=min*2){
 const cut=Math.max(min,Math.min(n-min,Math.round(n*.32)));return {shots:[{...wide,frames:cut},{...mid,frames:n-cut}],reason:"new_location_then_subject"};
 }
 if(scene.changed&&intent==="wait"&&actors.length===1&&n>=min*2){
 const cut=Math.max(min,Math.min(n-min,Math.round(n*.36)));return {shots:[{...wide,frames:cut},{...portrait,frames:n-cut}],reason:"new_location_then_wait"};
 }
 if(!scene.changed&&intent==="establish"&&actors.length===1&&n>=min&&shots.length===1){return {shots:[{...(previousShot===primary+"/medium"?portrait:mid),frames:n}],reason:"avoid_repeated_wide"};}
 if(!scene.changed&&["wait","look","reaction"].includes(intent)&&actors.length===1&&n>=min&&shots.length===1&&previousShot===shots[0].focus+"/"+(shots[0].framing||"")){const next=shots[0].framing==="portrait"||shots[0].framing==="close"?{...mid,movement:"pull"}:{...portrait,movement:"push"};return {shots:[{...next,frames:n}],reason:"vary_repeated_stationary_coverage"};}
 // Reserve foreground architecture for wide, static context, never use it on action-critical or evidence shots.
 if(scene.changed&&shots[0]?.focus==="wide"&&!shots[0].group&&["establish","wait"].includes(intent))return {shots:[{...shots[0],foreground:true},...shots.slice(1)],reason:"framed_location"};
 return {shots,reason:"standard_montage"};
}
export {sceneChoice,sceneCoverage};
