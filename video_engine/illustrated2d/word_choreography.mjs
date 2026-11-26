function expandWordChoreography(line,resolveWordCue){
 const n=line.frames,report=[];
 const cue=(word,label)=>{const frame=resolveWordCue(line,word);report.push({event:label,word,frame});return frame;};
 const map=(q,fields,label)=>{const p={...q};for(const k of fields){const key=k+"Word";if(p[key]!==undefined){if(p[k]!==undefined)throw Error("Specify either "+k+" or "+key);p[k]=cue(p[key],label+"."+k);delete p[key];}}return p;};
 const phases=(qs,label)=>{
 if(!Array.isArray(qs)||!qs.length)throw Error("Empty word phase sequence");
 const keys=qs.map((q,i)=>{const p=map(q,["from"],label+"."+i);if(p.frames!==undefined)throw Error("Word phases use start times");return {...p,from:p.from??(i===0?0:undefined)};});
 if(keys[0].from!==0||keys.some((q,i)=>!Number.isInteger(q.from)||q.from<0||q.from>=n||i&&q.from-keys[i-1].from<2)||n-keys.at(-1).from<2)throw Error("Word phase starts must cover the sentence");
 return keys.map(({from,...p},i)=>({...p,frames:(keys[i+1]?.from??n)-from}));
 };
 const out={...line};
 if(line.wordPhases){if(line.actionSequence)throw Error("Use one phase sequence");out.actionSequence=phases(line.wordPhases,"primary.phase");}
 if(line.actors)out.actors=line.actors.map(a=>{if(!a.wordPhases)return a;if(a.actionSequence)throw Error("Use one actor phase sequence");return {...a,actionSequence:phases(a.wordPhases,a.id+".phase")};});
 for(const [key,fields] of [["objectActions",["frame"]],["objectPhysics",["frame"]],["mechanismCommands",["from","to"]],["furnitureMoves",["from","to"]],["emotionalEvents",["from","to"]]]){
 if(line[key])out[key]=line[key].map((p,i)=>map(p,fields,key+"."+i));
 }
 if(line.pairActions)out.pairActions=line.pairActions.map((p,i)=>{const label="pair."+i,q=map(p,["from","to"],label);if(q.contactWord!==undefined){if(q.from!==undefined||q.to!==undefined)throw Error("Contact word defines pair window");const f=cue(q.contactWord,label+".contact"),half=q.halfFrames??12;if(!Number.isInteger(half)||half<6||f-half<0||f+half>=n)throw Error("Pair contact needs room before and after cue");q.from=f-half;q.to=f+half;delete q.contactWord;delete q.halfFrames;}return q;});
 if(line.groupPerformance)out.groupPerformance={...line.groupPerformance,turns:(line.groupPerformance.turns||[]).map((q,i)=>map(q,["from","to"],"turn."+i))};
 if(line.groupMotion)out.groupMotion={...line.groupMotion,members:(line.groupMotion.members||[]).map((q,i)=>map(q,["delay"],"group."+i))};
 if(line.cameraSequence){out.cameraSequence={...line.cameraSequence};for(const k of ["camera","focus"])if(line.cameraSequence[k])out.cameraSequence[k]=line.cameraSequence[k].map((q,i)=>map(q,["frame"],k+"."+i));}
 return {line:out,report};
}
export {expandWordChoreography};
