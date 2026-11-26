import {resolveWordCue} from './word_clock.mjs';
function narrativeRhythm(line,n){
 const tokens=line.text.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g)||[],words=tokens.map(v=>v.toLowerCase()),w=tokens.length,rate=w*30/n;
 const explicit=line.narrativeBeat;
 const markers=[["reveal",/\b(?:but|however|until|except|suddenly|instead|actually|the truth|turns out)\b/i],["question",/\?/],["resolution",/\b(?:finally|at last|in the end)\b/i]];
 let kind=explicit?.kind||"context",wordIndex=null;
 if(!explicit){for(const [k,re] of markers){const m=re.exec(line.text);if(m){kind=k;wordIndex=(line.text.slice(0,m.index).match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g)||[]).length;break;}}}
 if(!["context","hook","question","uncertainty","reveal","reaction","resolution"].includes(kind))throw Error("Unknown narrative beat kind");
 let cue=null,timing="none";
 if(explicit?.word!==undefined){if(explicit.frame!==undefined)throw Error('Use frame or word, not both');cue=resolveWordCue(line,explicit.word);timing='confirmed_word';}
 else if(explicit?.frame!==undefined){if(!Number.isInteger(explicit.frame)||explicit.frame<0||explicit.frame>=n)throw Error("Narrative cue outside sentence");cue=explicit.frame;timing="authored";}
 else if(wordIndex!==null){const match=line.wordClock?.[wordIndex];if(match?.confirmed){cue=match.frame;timing="confirmed_word";}else{cue=Math.min(n-1,Math.round(n*wordIndex/Math.max(1,w)));timing="estimated";}}
 else if(explicit&&kind!=="context"){cue=Math.round((n-1)*.5);timing="estimated";}
 return {kind,cue,timing,words:w,wordsPerSecond:Math.round(rate*100)/100,targetWordsPerSecond:3};
}

function directRhythm({line,n,intent,primary,insert,shots,actors,previousShot,rhythm}){
 if(line.rhythm===false||line.montage===false||line.cameraSequence||line.groupMotion||line.actionSequence||actors.some(a=>a.actionSequence||a.move||a.tracks?.holder)||shots.some(s=>s.graphic)||!primary||!actors.some(a=>a.id===primary))return shots;
 // Preserve action-critical coverage and explicit interaction timings.
 if(!["reaction","inspect","read","wait","establish","nod","shake_head","cover_mouth","facepalm"].includes(intent)||line.objectActions||line.objectPhysics||line.furnitureMoves||line.pairActions||line.groupPerformance)return shots;
 if(!["hook","question","uncertainty","reveal","reaction","resolution"].includes(rhythm.kind))return shots;
 const min=line.montage?.minFrames??21;
 if(n<min*2){if(intent==="reaction"&&n>=min&&shots.length===1)return [{...shots[0],movement:"push"}];return shots;}
 let split=rhythm.cue??Math.round(n*.52);
 // Never claim an exact word-synchronous cut when the marker is at the boundary.
 split=Math.max(min,Math.min(n-min,split));
 const make=(focus,framing,frames,role)=>({focus,framing,frames,role,movement:"hold",follow:focus!=="wide"});
 const start=insert?make(primary,"medium",split,"narrative_context"):make(primary,previousShot.startsWith(primary+"/medium")?"full":"medium",split,"narrative_context");
 const finish=insert&&rhythm.kind==="reveal"?make(insert,"detail",n-split,"reveal_detail"):make(primary,"portrait",n-split,rhythm.kind==="reveal"?"reveal_reaction":"narrative_emphasis");
 return [start,finish];
}
function narrativeTreatment(line,rhythm,context={}){
 if(line.autoVisual===false)return {};
 const key=rhythm.kind,colors={hook:{strength:.19,ambient:.11},uncertainty:{strength:.19,ambient:.13,shadowStrength:.21},reveal:{strength:.22,ambient:.09},resolution:{strength:.15,ambient:.05}};
 const moods={hook:"uneasy",question:"mystery",uncertainty:"tension",reveal:"reveal",resolution:"calm"};
 return {...(!line.audio&&!context.audio&&moods[key]?{audio:{mood:moods[key]}}:{}),...(!line.lighting&&colors[key]?{lighting:colors[key]}:{})};
}
export {narrativeRhythm,directRhythm,narrativeTreatment};
