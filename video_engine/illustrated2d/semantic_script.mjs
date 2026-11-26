import {inferredVisualActions,nonLiteral} from './visual_recipes.mjs';
import {sceneChoice} from './scene_direction.mjs';
function semanticIntent(text,infer){
 const t=text.toLowerCase().replace(/[’]/g,"'");
 if(/\b(?:not|never|cannot|can't|don't|doesn't|didn't|won't|wouldn't|shouldn't|without|instead of|pretends? to|imagines?|dreams? of|almost|might|could|would)\b/.test(t))return null;
 const matches=[
 ["conversation",/\b(?:(?:talks?|talked) to|(?:speaks?|spoke) (?:to|with)|(?:asks?|asked)|(?:tells?|told)|explains? to|answers? a question)\b/],
 ["phone",/\b(?:(?:answers?|answered) (?:the|a|his|her|your) (?:phone|call)|(?:picks?|picked) up (?:the|a|his|her|your) phone|(?:calls?|called) (?:you|him|her|them|home|the police))\b/],
 ["read",/\b(?:reads?|reading)\b/],
 ["write",/\b(?:writes?|writing|wrote|jots? down)\b/],
 ["drink",/\b(?:drinks?|drank|sips?|sipped)\b/],
 ["sit",/\b(?:(?:sits?|sat) down|(?:takes?|took) a seat|is seated)\b/],
 ["walk",/\b(?:walks?|walking|walked|heads?) (?:towards?|to|across|into)\b/],
 ["reaction",/\b(?:feels?|looks?|becomes?|is|are) (?:afraid|terrified|relieved|confused|sad|shocked|angry|happy|exhausted|worried|nervous)\b/],
 ["inspect",/\b(?:examines?|examined|inspects?|inspected|looks? closely at|studies)\b/],
 ["wait",/\b(?:waits?|waiting|waited)\b/]
 ].filter(([,re])=>re.test(t)).map(([k])=>k);
 // Require one unambiguous action; never pick the first of several.
 const candidates=[...new Set([...matches,...inferredVisualActions(text)])];if(candidates.length>1)return null;
 return candidates[0]||infer(text);
}

function normalizeNarrative(input,infer,stages=null){
 if(!input?.semantic&&!input?.lines?.some(l=>l.sequence))return {script:input,report:null};
 if(!input.cast||!Array.isArray(input.lines)||!input.lines.length)throw Error("Semantic narrative requires cast and lines");
 const cast=input.cast,aliases=new Map(),out=[],report=[],context={stage:null,location:null,subject:null};let cursor=0;let previousScene=null;const sceneContexts=new Map();
 const clean=x=>String(x).toLowerCase().replace(/[’]/g,"'").trim();
 const phrase=(text,word)=>new RegExp("(^|[^a-z0-9_])"+word.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"(?=$|[^a-z0-9_])","i").test(text);
 for(const id of Object.keys(cast)){
  const names=[id.replaceAll("_"," "),...(input.aliases?.[id]||[])];
  if(id===input.protagonist)names.push("you");
  for(const name of names){const k=clean(name);if(!k||aliases.has(k)&&aliases.get(k)!==id)throw Error("Ambiguous actor alias "+k);aliases.set(k,id);}
 }
 const resolve=(text)=>[...new Set([...aliases].filter(([name])=>phrase(text,name)).map(([,id])=>id))];
 const startsWithActor=(text)=>{const t=clean(text).replace(/^(?:then|next|afterwards|later)\s*,?\s*/,"");const a=[...aliases].filter(([name])=>t===name||t.startsWith(name+" ")).sort((a,b)=>b[0].length-a[0].length);return a[0]?.[1];};
 const objects=[["prop_book",/\b(?:book|novel|journal)\b/i],["prop_letter",/\b(?:letter|note|document|report|statement|file)\b/i],["prop_photo",/\b(?:photo|picture|photograph)\b/i],["prop_pen",/\b(?:pen|pencil)\b/i],["prop_mug",/\b(?:coffee|tea|mug|cup)\b/i]];
 const emotions={afraid:"fear",terrified:"fear",worried:"fear",nervous:"doubt",relieved:"relief",confused:"doubt",shocked:"shock",sad:"sad",angry:"angry",happy:"smile",exhausted:"tired"};
 for(const [i,line] of input.lines.entries()){
  if(!Number.isInteger(line.frames)||line.frames<15||typeof line.text!=="string"||!line.text.trim())throw Error("Invalid measured sentence "+i);
  let parts;
  if(line.sequence){if(!Array.isArray(line.sequence)||!line.sequence.length)throw Error("Empty sequence "+i);parts=line.sequence.map(p=>({...p}));if(parts.some(p=>!Number.isInteger(p.frames)||p.frames<15||typeof p.text!=="string"||!p.text.trim())||parts.reduce((n,p)=>n+p.frames,0)!==line.frames)throw Error("Sequence frames must exactly cover sentence "+i);}
  else {const split=line.intent?[line.text]:line.text.split(/\s*(?:;\s*|\band then\b|\bthen\b)\s*/i).filter(Boolean);if(split.length>1){if(line.frames<15*split.length)throw Error("Insufficient sentence duration "+i);const weights=split.map(t=>Math.max(1,t.trim().split(/\s+/).length)),total=weights.reduce((a,b)=>a+b,0);let prev=0,sum=0;parts=split.map((t,j)=>{sum+=weights[j];const end=j===split.length-1?line.frames:Math.max(prev+15,Math.min(line.frames-15*(split.length-j-1),Math.round(line.frames*sum/total)));const p={text:t,frames:end-prev};prev=end;return p;});}else parts=[{...line}];}
  const sourceStart=cursor,segments=[];
  for(const [j,part] of parts.entries()){
   const {sequence,frames,text,...defaults}=line;
   // Line-level intent/actor lists apply only to unsplit lines. Per-clause semantics override.
   const shared={...defaults};if(parts.length>1){delete shared.intent;delete shared.subject;delete shared.actors;delete shared.other;delete shared.participants;delete shared.asset;delete shared.expression;delete shared.graphic;delete shared.destination;delete shared.meetingPoint;delete shared.transition;delete shared.narrativeBeat;}
   const p={...shared,...part},selected=stages?sceneChoice(p,stages,previousScene,sceneContexts,input.visualStyle):null,stage=selected?.selected||p.stage||context.stage,location=selected?.location||p.location||(stage===context.stage?context.location:stage);if(selected)previousScene=selected;
   if(!stage)throw Error("No established location in sentence "+i);
   const simultaneous=!p.intent&&!p.actors&&!nonLiteral(p.text)?p.text.match(/^(.+?)\s+while\s+(.+)$/i):null;
   const safeGestures=new Set(["nod","shake_head","cover_mouth","rub_eyes","cross_arms","hands_on_hips","yawn","stretch","facepalm"]);
   const lead=simultaneous?startsWithActor(simultaneous[1]):null,reactor=simultaneous?startsWithActor(simultaneous[2]):null;
   const leadIntent=simultaneous?semanticIntent(simultaneous[1],infer):null,reactIntent=simultaneous?semanticIntent(simultaneous[2],infer):null;
   const parallel=Boolean(simultaneous&&lead&&reactor&&lead!==reactor&&leadIntent==="conversation"&&safeGestures.has(reactIntent)&&resolve(simultaneous[1]).includes(reactor));
   const intent=p.intent||(parallel?leadIntent:semanticIntent(p.text,infer));
   if(!intent)throw Error("Unresolved meaning at sentence "+i+", clause "+j+": "+p.text);
   const graphic=["diagram","inventory","decision","objectives","timeline","schematic","sequence","decision_tree","branch_compare","countdown","progress","consequences"].includes(intent),needsActor=!graphic&&intent!=="establish";
   const named=resolve(p.text),leading=startsWithActor(p.text);
   const subject=p.subject||p.actors?.[0]?.id||leading||(named.length===1&&!/^(?:he|she|they)\b/i.test(p.text.trim())?named[0]:undefined)||(!named.length&&/^(?:reads?|writes?|walks?|drinks?|sits?|feels?|looks?|waits?|answers?|examines?|examined|inspects?|inspected|scrolls?|swipes?|turns?|flips?|drops?|nods?|shakes?|covers?|searches?|checks?|facepalms?|he|she|they|waited|walked|stood|nodded|crossed|rubbed|checked|dropped)\b/i.test(p.text.trim())?context.subject:undefined);
   if(needsActor&&(!subject||!Object.hasOwn(cast,subject)))throw Error("Unresolved actor at sentence "+i+", clause "+j);
   const other=p.other||p.actors?.[1]?.id||(named.filter(x=>x!==subject).length===1?named.find(x=>x!==subject):undefined);
   if(["conversation","transfer"].includes(intent)&&(!other||other===subject||!Object.hasOwn(cast,other)))throw Error("Unresolved interlocutor at sentence "+i+", clause "+j);
   const row={...p,stage,location,intent};delete row.sequence;if(parallel&&!p.other&&subject===lead&&other===reactor)row.actors=[{id:lead},{id:reactor,action:reactIntent}];
   if(subject)row.subject=subject;if(other)row.other=other;
   if(!row.asset&&["read","inspect"].includes(intent)){const found=objects.filter(([,re])=>re.test(p.text));if(found.length===1)row.asset=found[0][0];else throw Error("Object must be identified at sentence "+i+", clause "+j);}
   if(!row.expression&&intent==="reaction"){const e=Object.keys(emotions).find(x=>phrase(p.text,x));if(e)row.expression=emotions[e];}
   out.push(row);segments.push({from:cursor,to:cursor+p.frames-1,intent,subject:subject||null,other:other||null,stage,asset:row.asset||null,text:p.text});cursor+=p.frames;
   context.stage=stage;context.location=location;if(subject)context.subject=subject;
  }
  report.push({sentence:i,text:line.text,from:sourceStart,to:cursor-1,timing:line.sequence?"authored":parts.length>1?"estimated_clause_split":"measured_sentence",segments});
 }
 return {script:{...input,lines:out},report:{frames:cursor,sentences:report}};
}
export {semanticIntent,normalizeNarrative};
