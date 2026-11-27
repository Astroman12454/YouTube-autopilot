const STYLES={
 // Time is normalized independently of the shot length. A channel's
 // final key returns to zero unless the reaction is intentionally held.
 startle:{frames:34,channels:{
  squeeze:[[0,0],[.05,1],[.13,0]],eyes:[[0,0],[.15,1],[.48,.65],[1,0]],
  brow:[[0,0],[.18,.96],[.68,.38],[1,0]],jaw:[[0,0],[.20,.93],[.60,.35],[1,0]],
  tension:[[0,0],[.20,.35],[.60,.72],[1,0]]}},
 flinch:{frames:20,channels:{
  squeeze:[[0,0],[.16,.96],[.47,.34],[.65,0]],brow:[[0,0],[.28,.75],[1,0]],
  tension:[[0,0],[.22,.95],[.58,.44],[1,0]],recoil:[[0,0],[.22,1],[.52,.40],[1,0]]}},
 gasp:{frames:29,channels:{
  squeeze:[[0,0],[.09,.36],[.17,0]],eyes:[[0,0],[.22,.82],[1,0]],
  jaw:[[0,0],[.19,1],[.42,.85],[1,0]],brow:[[0,0],[.22,.78],[1,0]],
  inhale:[[0,0],[.22,1],[.58,.44],[1,0]]}},
 freeze:{frames:47,channels:{
  eyes:[[0,0],[.11,.49],[.7,.54],[1,0]],tension:[[0,0],[.19,.89],[.72,.91],[1,0]],
  still:[[0,0],[.16,1],[.79,1],[1,0]],jaw:[[0,0],[.14,.23],[.67,.20],[1,0]]}},
 trembling:{frames:43,channels:{
  tension:[[0,0],[.24,.58],[.73,.65],[1,0]],tremor:[[0,0],[.22,.89],[.75,.85],[1,0]],
  eyes:[[0,0],[.31,.28],[1,0]],jaw:[[0,0],[.34,.27],[1,0]]}},
 swallow:{frames:25,channels:{
  tension:[[0,0],[.33,.60],[.65,.75],[1,0]],throat:[[0,0],[.26,.12],[.45,1],[.72,.22],[1,0]],
  squeeze:[[0,0],[.38,.25],[.58,0]]}},
 squint:{frames:30,channels:{
  squeeze:[[0,0],[.16,.50],[.71,.54],[1,0]],tension:[[0,0],[.36,.83],[.72,.61],[1,0]],
  tilt:[[0,0],[.18,.60],[.75,.63],[1,0]]}},
 forced_smile:{frames:46,channels:{
  smile:[[0,0],[.15,.11],[.42,.79],[.65,.93],[1,0]],
  asym:[[0,0],[.37,.85],[.79,.68],[1,0]],tension:[[0,0],[.3,.43],[.68,.50],[1,0]],
  still:[[0,0],[.30,.67],[.69,.75],[1,0]]}}
};
const literalRules={
 flinch:/\b(?:flinch(?:es|ed)?|winces?|winced)\b/i,
 gasp:/\b(?:gasps?|gasped|draws? a sharp breath|drew a sharp breath)\b/i,
 freeze:/\b(?:freezes? (?:in place|in fear|for a moment)|froze (?:in place|in fear)|goes? rigid|went rigid)\b/i,
 trembling:/\b(?:trembles?|trembled|(?:lips?|jaw) (?:quivers?|quivered))\b/i,
 swallow:/\b(?:swallows? hard|swallowed hard|gulps?|gulped)\b/i,
 squint:/\b(?:squints?|squinted|narrows? (?:his|her|their|your) eyes)\b/i,
 forced_smile:/\b(?:forces? a smile|forced a smile|manages? a smile|managed a smile)\b/i
};
const uncertain=/\b(?:not|never|without|pretends?|imagines?|might|could|as if|what if|didn.t|doesn.t)\b/i;
const smooth=v=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};

function directFacialActions(line,actor,resolveWordCue){
 if(line.facialActions===false)return [];
 const explicit=line.facialActions;
 if(explicit!==undefined&&!Array.isArray(explicit))throw Error("Facial actions must be an array");
 if(!explicit&&(line.autoVisual===false||!actor||uncertain.test(line.text)))return [];
 const found=explicit??Object.entries(literalRules).flatMap(([kind,rule])=>{
  const match=rule.exec(line.text);return match?[{kind,matched:match[0]}]:[];
 });
 return found.map(({kind,actor:id=actor,frame,word,matched,duration,intensity})=>{
  const terms=matched?.toLowerCase().split(/\s+/)||[];
  const spoken=word??terms.find(term=>line.wordClock?.filter(row=>row.confirmed&&row.word===term).length===1);
  const matchedIndex=matched?line.text.toLowerCase().indexOf(matched.toLowerCase()):0;
  const start=spoken!==undefined&&line.wordClock?.length?resolveWordCue(line,spoken):
   frame??Math.round((line.frames-1)*Math.min(.72,Math.max(.18,matchedIndex/Math.max(1,line.text.length))));
  return {actor:id,kind,frame:start,...(duration!==undefined?{duration}:{}),...(intensity!==undefined?{intensity}:{})};
 });
}

function compileFacialCues(cues,actor,first,length,previous=[]){
 const active=previous.filter(c=>c.start+c.duration>first);
 for(const cue of cues||[]){
  if(cue.actor!==actor)continue;
  const style=STYLES[cue.kind],duration=cue.duration??style?.frames,intensity=cue.intensity??.85;
  if(!style||!Number.isInteger(cue.frame)||cue.frame<0||cue.frame>=length||
    !Number.isInteger(duration)||duration<6||duration>180||!Number.isFinite(intensity)||intensity<.1||intensity>1)
   throw Error("Invalid facial action "+cue.kind);
  active.push({kind:cue.kind,start:first+cue.frame,duration,intensity});
 }
 return active;
}

function valueAt(keys,t){
 if(t<keys[0][0]||t>keys.at(-1)[0])return 0;
 const i=keys.findIndex(k=>k[0]>t);
 if(i<1)return keys.at(-1)[1];
 const [a,b]=[keys[i-1],keys[i]],u=smooth((t-a[0])/(b[0]-a[0]));
 return a[1]+(b[1]-a[1])*u;
}
function poseFacial(pose,a,frame){
 const own=a.facialCues||[];
 const automatic=a.startle&&!a.uncanny?{kind:"startle",start:a.startle.frame+1,duration:STYLES.startle.frames,intensity:a.startle.intensity}:null;
 const cues=automatic?[automatic,...own]:own,signals={};
 for(const cue of cues){
  const elapsed=frame-cue.start;
  if(elapsed<0||elapsed>cue.duration)continue;
  const t=elapsed/cue.duration;
  for(const [channel,keys] of Object.entries(STYLES[cue.kind].channels)){
   const value=cue.intensity*valueAt(keys,t);
   if(value>0)signals[channel]=Math.max(signals[channel]??0,value);
  }
 }
 if(!Object.keys(signals).length)return pose;
 const p={...pose,faceSignals:signals},tremor=(signals.tremor??0)*Math.sin(frame*1.72);
 if(!a.tracks?.headTilt&&a.headTilt===undefined)
  p.headTilt=(p.headTilt??0)*(1-.65*(signals.still??0))+tremor*1.55-(signals.recoil??0)*5+(signals.tilt??0)*4;
 if(!a.tracks?.breath&&a.breath===undefined)
  p.breath=(p.breath??0)*(1-.82*(signals.still??0))+(signals.inhale??0)*2.4;
 if(!a.tracks?.bodyLean&&a.bodyLean===undefined&&!a.gait&&!a.fullBody)
  p.bodyLean=(p.bodyLean??0)-(signals.recoil??0)*8+tremor*.75;
 const brace=signals.recoil??0;
 if(!a.gait&&!a.fullBody&&["idle","listen","look","wait","sit","phone"].includes(p.action||"idle")&&(brace||signals.tremor)){
  for(const [side,sign] of [["left",-1],["right",1]]){
   const key=side+"Hand";
   if(a[key]||a.tracks?.[key]||a.occupiedHands?.includes(side)||
      a.contacts?.some(c=>c.side===side&&frame>=c.from&&frame<=c.to)||side==="right"&&p.action==="phone")continue;
   const hand=p[key]??[sign*36,118],w=brace*.57;
   p[key]=[hand[0]+(sign*38-hand[0])*w+tremor*sign*1.1,
           hand[1]+(82-hand[1])*w+tremor*1.7];
  }
 }
 return p;
}
export {directFacialActions,compileFacialCues,poseFacial};
