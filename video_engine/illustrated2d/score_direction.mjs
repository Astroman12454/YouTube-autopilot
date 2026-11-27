const beds={mystery:"unease",uneasy:"dread",tension:"pressure",reveal:"pressure",grief:"release"};
const strengths={unease:.49,dread:.63,pressure:.84,release:.40,sting:.82};
const impacts=new Set(["tension_hit","soft_impact","knock","door","notification","ring","latch"]);
const detail=new Set(["reveal_detail","evidence_insert","reveal"]);
const resting=new Set(["hold_breath","listen_at_door","listen_for_sound"]);

function scoreBeat(beat,first,shots,events){
 const audio=beat.audio||{},n=beat.frames,mood=audio.mood||"calm";
 if(audio.score===false||audio.musicGain===0||mood==="silence"||audio.editEffects===false)return {sections:[],duck:null};
 const suspense=beat.suspenseActions?.[0];
 const cut=shots.find(shot=>shot.a>=first&&shot.a<first+n&&detail.has(shot.role));
 const appearance=beat.watcher&&!beat.watcher.continued?beat.watcher.reveal:null;
 const reveal=beat.scare?.frame??appearance??(cut?cut.a-first:null);
 const bed=beds[mood]??(suspense?"dread":reveal!==null?"unease":null);
 const spans=[];
 const add=(kind,from,to)=>{
  const a=Math.max(0,from),b=Math.min(n,to);
  if(kind&&b>a)spans.push({kind,from:first+a,to:first+b,energy:strengths[kind]});
 };
 let duck=null;
 if(reveal!==null){
  const before=Math.max(0,reveal-13),hasImpact=events.some(event=>Math.abs(event.frame-(first+reveal))<=3&&impacts.has(event.type));
  const after=Math.min(n,reveal+(hasImpact?14:22));
  add(bed,0,before);
  if(!hasImpact)add("sting",reveal,after);
  add("release",after,n);
  duck={from:before,to:after,gain:.16};
 }else if(suspense){
  const {kind,frame,duration}=suspense;
  const isRest=resting.has(kind),before=Math.max(0,frame-(isRest?6:15));
  const quiet=isRest?Math.min(n,frame+Math.round(duration*.65)):Math.min(n,frame+10);
  add(bed,0,before);
  if(!isRest)add("pressure",before,frame);
  add(isRest?"unease":"release",quiet,n);
  duck={from:isRest?before:frame,to:quiet,gain:isRest?.14:.3};
 }else add(bed,0,n);
 return {sections:spans,duck};
}

function joinScore(sections,spans){
 for(const span of spans){
  const last=sections.at(-1);
  if(last?.to===span.from&&last.kind===span.kind&&last.energy===span.energy&&span.kind!=="sting")last.to=span.to;
  else sections.push(span);
 }
}
export {scoreBeat,joinScore};
