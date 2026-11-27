import {tokens,resolveWordCue} from './word_clock.mjs';

const gestures={
 hold_breath:{duration:54,rule:/\b(?:holds?|held) (?:his|her|your|their) breath\b/i},
 listen_at_door:{duration:54,rule:/\b(?:listens?|listened|listening) (?:at|by) (?:the |a )?(?:(?:front|closed) )?door\b/i},
 listen_for_sound:{duration:47,rule:/\b(?:listens?|listened|listening) for (?:a |the )?(?:noise|sound|footsteps?|movement)\b/i},
 look_back:{duration:31,rule:/\b(?:(?:looks?|looked|glances?|glanced) over (?:his|her|your|their) shoulder|(?:looks?|looked) back over (?:his|her|your|their) shoulder)\b/i},
 double_take:{duration:38,rule:/\b(?:do|does|did) a double take\b/i}
};
const uncertain=/\b(?:not|never|without|pretends?|imagines?|might|could|would|as if|what if|didn.t|doesn.t|don.t)\b/i;
const rest=new Set(["look","listen","idle","wait","sit","talk"]);
const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
const smooth=x=>{const u=clamp(x);return u*u*(3-2*u)};
const mix=(a,b,u)=>a+(b-a)*u;

function suspenseMatches(text){
 if(uncertain.test(text))return [];
 return Object.entries(gestures).flatMap(([kind,{rule}])=>{
  const match=rule.exec(text);
  return match?[{kind,index:tokens(text.slice(0,match.index)).length}]:[];
 });
}

function directSuspense(line,primary,stage,{watcher}={}){
 if(line.suspenseActions===false)return [];
 const authored=line.suspenseActions;
 if(authored!==undefined&&!Array.isArray(authored))throw Error("Suspense actions must be an array");
 if(!authored&&(line.autoVisual===false||!primary))return [];
 const n=line.frames,count=tokens(line.text).length;
 const cues=(authored??suspenseMatches(line.text)).flatMap(spec=>{
  const {kind,index,word,frame,actor=primary,duration=gestures[kind]?.duration}=spec;
  if(!gestures[kind])throw Error("Unknown suspense action "+kind);
  if(!authored&&kind==="look_back"&&watcher?.turnFrame!=null)return [];
  if(word!==undefined&&frame!==undefined)throw Error("Use a word or frame for the suspense action");
  const matched=line.wordClock?.[index];
  const start=word!==undefined?resolveWordCue(line,word):frame??(matched?.confirmed?matched.frame:Math.round((n-1)*clamp((index??0)/Math.max(1,count),.15,.87)));
  const timing=word!==undefined||matched?.confirmed&&frame===undefined?"confirmed_word":frame!==undefined?"authored":"estimated";
  const doorRole=kind==="listen_at_door";
  const doorFocus=stage.houseDoor?.focus??(stage.focus.doorway?"doorway":null);
  const glancedAt=kind==="look_back"?/\bshoulder (?:at|towards?) (?:the |a )?(?:(?:dark|front|closed) )?(doorway|door|window)\b/i.exec(line.text)?.[1]?.toLowerCase():null;
  const inferred=glancedAt==="window"&&stage.focus.window?"window":(doorRole||glancedAt==="door"||glancedAt==="doorway")?doorFocus:null;
  const emptyDoor=kind==="double_take"&&/\bthe doorway (?:is|was) empty\b/i.test(line.text);
  const focus=spec.focus??(emptyDoor?doorFocus:inferred);
  if(spec.focus!=null&&!Object.hasOwn(stage.focus,spec.focus))throw Error("Unknown suspense focus "+spec.focus);
  if(kind==="listen_at_door"&&!focus)throw Error("Listening at a door needs a staged door");
  const [x,y]=stage.focus[focus]??[];
  return [{kind,actor,frame:start,duration,timing,...(focus?{focus,target:[x,y]}:{})}];
 });
 return cues.sort((a,b)=>a.frame-b.frame);
}

function compileSuspense(cues,actor,first,n,previous=[]){
 const live=previous.filter(c=>c.start+c.duration>first);
 for(const cue of cues||[]){
  if(cue.actor!==actor)continue;
  if(!gestures[cue.kind]||!Number.isInteger(cue.frame)||cue.frame<0||cue.frame>=n||
    !Number.isInteger(cue.duration)||cue.duration<8||cue.duration>150||
    cue.target&&(!Array.isArray(cue.target)||cue.target.length!==2||!cue.target.every(Number.isFinite)))
   throw Error("Invalid suspense action "+cue.kind);
  live.push({...cue,start:first+cue.frame});
 }
 return live;
}

function suspenseShots(cue,n,min=20){
 if(!cue)return null;
 // The visual event is the head settling in the new direction, or the breath stopping.
 const actionCut=cue.frame+(cue.kind==="double_take"?Math.round(cue.duration*.51):cue.kind==="hold_breath"?6:9);
 if(actionCut<min||n-actionCut<min)return null;
 const first={focus:cue.actor,framing:cue.kind==="look_back"?"medium":"gesture",movement:"hold",follow:true,frames:actionCut,role:"suspense_setup"};
 const second=cue.focus?{focus:cue.focus,movement:"hold",pointOfView:cue.actor,role:"suspense_eyeline"}:
  {focus:cue.actor,framing:"portrait",movement:"hold",follow:true,role:"suspense_reaction"};
 return [first,{...second,frames:n-actionCut}];
}

function poseSuspense(a,p,f,speech=false){
 const cues=a.suspenseCues||[];
 if(!cues.length||a.secondaryMotion===false)return p;
 const out={...p},sign=a.facing===-1?-1:1;
 const controlled=(key)=>a.tracks?.[key]||a.suspenseLocks?.includes(key);
 const fixed=a.gait||a.fullBody||a.contacts?.some(c=>f>=c.from&&f<=c.to)||a.occupiedHands?.length||
  a.leftWorldTarget||a.rightWorldTarget;
 for(const cue of cues){
  const t=(f-cue.start)/cue.duration;
  if(t<=0||t>=1)continue;
  const listening=cue.kind==="listen_at_door"||cue.kind==="listen_for_sound";
  const hold=cue.kind==="hold_breath",double=cue.kind==="double_take";
  const eyeWeight=double?
   .59*smooth(t/.12)*(1-smooth((t-.19)/.12))+smooth((t-.36)/.16)*(1-smooth((t-.78)/.22)):
   smooth(t/.13)*(1-smooth((t-.76)/.24));
  const headWeight=double?
   .35*smooth((t-.06)/.14)*(1-smooth((t-.24)/.13))+smooth((t-.42)/.16)*(1-smooth((t-.75)/.25)):
   smooth((t-.06)/.22)*(1-smooth((t-.72)/.28));
  if((hold||listening)&&!speech&&!controlled("breath")){
   const steady=smooth(t/.18)*(1-smooth((t-.76)/.24));
   out.breath=mix(out.breath??0,hold?2.1:.15,steady*(hold?.98:.78));
  }
  if(hold)continue;
  const direction=cue.target?(Math.sign((cue.target[0]-a.x)*sign)||1):cue.kind==="look_back"?-sign:sign;
  const looking=cue.kind==="look_back"||double||cue.target;
  if(looking&&!controlled("gazeX"))out.gazeX=mix(out.gazeX??0,direction*(listening?.46:.67),eyeWeight);
  if(cue.target&&!controlled("gazeY")){
   const dy=clamp((cue.target[1]-a.y)/(110*(a.scale??1)),-.45,.45);
   out.gazeY=mix(out.gazeY??0,dy,eyeWeight);
  }
  if(looking&&!controlled("headYaw")&&!controlled("yaw")&&a.view!=="back")
   out.headYaw=mix(out.headYaw??out.yaw??0,direction*(cue.kind==="look_back"?1.07:listening?.64:.85),headWeight);
  if(!controlled("headTilt"))out.headTilt=(out.headTilt??0)+direction*headWeight*(listening?7:double?3:5);
  if(!fixed&&!controlled("bodyLean")&&rest.has(a.action||"idle"))
   out.bodyLean=(out.bodyLean??0)+direction*headWeight*(listening?4:2);
 }
 return out;
}
export {suspenseMatches,directSuspense,compileSuspense,suspenseShots,poseSuspense};
