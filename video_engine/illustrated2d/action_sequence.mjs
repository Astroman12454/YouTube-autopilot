function compileActionSequence(sequence,first,n,supported,expressions){
 if(sequence===undefined)return null;
 if(!Array.isArray(sequence)||!sequence.length||sequence.length>16)throw Error("Action sequence needs 1–16 phases");
 const rootMotion=new Set(["enter_vehicle","exit_vehicle"]);
 let cursor=0;return sequence.map((q,i)=>{
 if(!Number.isInteger(q.frames)||q.frames<2||!supported.has(q.action)||rootMotion.has(q.action))throw Error("Invalid action phase "+i);
 if(q.facing!==undefined&&![1,-1].includes(q.facing))throw Error("Invalid phase facing");if(q.view!==undefined&&!["front","threeQuarter","profile","back"].includes(q.view))throw Error("Invalid phase view");
 if(q.expression!==undefined&&!expressions.has(q.expression))throw Error("Unknown phase expression");
 if(q.speed!==undefined&&(!Number.isFinite(q.speed)||q.speed<.25||q.speed>3))throw Error("Invalid phase speed");
 if(q.seated!==undefined&&typeof q.seated!=="boolean")throw Error("Invalid phase seated state");
 if(q.lookAt!==undefined&&!(typeof q.lookAt==="string"||Array.isArray(q.lookAt)&&q.lookAt.length===2&&q.lookAt.every(Number.isFinite)))throw Error("Invalid phase gaze");
 const blend=q.blend??Math.min(6,q.frames-1);if(!Number.isInteger(blend)||blend<0||blend>=q.frames)throw Error("Invalid action phase blend");
 const start=first+cursor;cursor+=q.frames;if(cursor>n||i===sequence.length-1&&cursor!==n)throw Error("Action phases must cover entire beat");
 return {...q,start,end:first+cursor-1,blend};
 });
}

function sequenceActor(actor,f,index){
 const seq=actor.actionPhases;if(!seq?.length)return actor;
 const i=index??Math.max(0,seq.findIndex(q=>f<=q.end)),q=seq[i];
 const a={...actor,action:q.action,actionStart:q.start,actionSpeed:q.speed??actor.actionSpeed??1,actionPhases:undefined,actionSequence:undefined};
 if(i>0){delete a.transitionFrom;delete a.expressionFrom;}
 if(q.expression!==undefined)a.expression=q.expression;
 if(q.facing!==undefined)a.facing=q.facing;if(q.view!==undefined)a.view=q.view;if(q.gait)a.gait=q.gait;else delete a.gait;
 if(q.lookAt!==undefined)a.lookAt=q.lookAt;
 if(q.seated!==undefined){a.seated=q.seated;a.sitAmount=q.seated?1:0;}
 return a;
}

function sequencePose(actor,f,pose,blend){
 const phases=actor.actionPhases;if(!phases?.length)return pose(actor,f);
 const i=Math.max(0,phases.findIndex(q=>f<=q.end)),q=phases[i],current=sequenceActor(actor,f,i);
 let p=pose(current,f);
 if(i&&q.blend&&f-q.start<q.blend){
 const previous=sequenceActor(actor,q.start-1,i-1),old=pose(previous,q.start-1);
 const u=Math.max(0,Math.min(1,(f-q.start)/q.blend)),t=u*u*(3-2*u);
 p=blend(p,old,u);
 // Explicit frame tracks take priority over a procedural crossfade.
 for(const k of ["leftHand","rightHand","leftFoot","rightFoot","hipOffset","bodyLean","headTilt","sitAmount"])if(actor.tracks?.[k])p[k]=actor[k];
 if(old.expression!==p.expression&&!actor.tracks?.expression){p.expression=old.expression;p.nextExpression=current.expression||"neutral";p.expressionMix=t;}
 p.talk=(old.talk??0)+((p.talk??0)-(old.talk??0))*t;
 }
 return p;
}

function sequenceSounds(actors,first,last,existing,clipEvents){
 const events=[];
 for(const a of actors){if(!a.actionPhases?.length){events.push(...clipEvents([a],first,last,[...existing,...events]));continue;}
 for(const q of a.actionPhases){events.push(...clipEvents([sequenceActor(a,q.start)],q.start,q.end,[...existing,...events]));for(const k of q.gait?.contacts||[])if(![...existing,...events].some(e=>e.type==="step"&&e.source===a.id&&Math.abs(e.frame-k.frame)<=2))events.push({type:"step",frame:k.frame,source:a.id});}}
 return events;
}
export {compileActionSequence,sequenceActor,sequencePose,sequenceSounds};
