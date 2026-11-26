const forms=new Set(["distorted","faceless","long_arms","hollow","human"]);
const blocked=/\b(?:never|not|without|imagines?|imagined|could|might|pretends?|dreams?)\b|\b(?:what if|looks? like|as if)\b/i;

function directCreatureReveal(line,primary,resolveWordCue){
 if(line.creatureReveal===false)return null;
 let reveal=line.creatureReveal;
 if(!reveal&&line.autoVisual!==false&&primary&&!blocked.test(line.text)){
  const text=line.text;
  if(/\b(?:face|features) (?:twists?|twisted|distorts?|distorted|stretches?|stretched|warps?|warped)\b/i.test(text))reveal={kind:"distorted"};
  else if(/\bfaceless (?:figure|creature|stranger) (?:appears?|appeared|stands?|stood|emerges?|emerged|waits?|waited)\b/i.test(text))reveal={kind:"faceless"};
  else if(/\b(?:hollow|sunken-faced) (?:figure|creature) (?:appears?|appeared|stands?|stood|emerges?|emerged|waits?|waited)\b/i.test(text))reveal={kind:"hollow"};
  else if(/\b(?:arms|limbs) (?:lengthen|lengthens|lengthened|grow longer|grew longer)\b/i.test(text))reveal={kind:"long_arms"};
 }
 if(!reveal)return null;
 const {actor=primary,kind}=reveal;
 const frame=reveal.word!==undefined&&line.wordClock?.length?resolveWordCue(line,reveal.word):reveal.frame;
 return {actor,kind,...(frame!==undefined?{frame}:{}),...(reveal.duration!==undefined?{duration:reveal.duration}:{})};
}

function creatureTracks(spec,previous,first,last){
 if(!spec)return previous?{kind:previous.kind,amount:previous.amount,tracks:null}:null;
 if(!forms.has(spec.kind))throw Error("Unknown creature form "+spec.kind);
 const frame=spec.frame??Math.round((last-first)*.40),duration=spec.duration??12;
 if(!Number.isInteger(frame)||frame<0||first+frame>last||!Number.isInteger(duration)||duration<0)throw Error("Invalid creature timing");
 const kind=spec.kind==="human"?previous?.kind??"distorted":spec.kind;
 const startValue=previous?.kind===kind?previous.amount:0;
 const target=spec.kind==="human"?0:1;
 const start=first+frame,end=Math.min(last,start+duration);
 const tracks=[];
 if(start>first)tracks.push({f:first,v:startValue,ease:"hold"});
 tracks.push({f:start,v:end===start?target:startValue});
 if(end>start)tracks.push({f:end,v:target});
 return {kind,amount:target,tracks};
}
function poseCreature(pose,frame){
 const {creatureKind:kind,creatureAmount:amount}=pose;
 if(!kind||!(amount>0)||pose.tracks?.headTilt)return pose;
 const t=frame/30,drift=Math.sin(t*1.13);
 const tilt=kind==="hollow"?10+2.6*drift:kind==="distorted"?-7+1.35*drift:kind==="faceless"?3+.8*drift:1.5*drift;
 return {...pose,headTilt:(pose.headTilt??0)+tilt*amount};
}
export {directCreatureReveal,creatureTracks,poseCreature};
