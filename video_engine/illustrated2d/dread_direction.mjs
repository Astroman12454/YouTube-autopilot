const noiseRules=[
 ["knock",/\b(?:sudden |sharp )?(?:knock|knocks|knocking) (?:at|on|from) (?:the |a )?(?:front |closed )?door\b/i],
 ["door_scrape",/\b(?:scratch(?:ing|es)?|scrap(?:ing|es?))(?: sounds?| noises?)?(?: (?:comes?|came|echoes?|echoed))? (?:from |behind |against |under |at )+(?:the |a )?(?:closed )?door\b/i],
 ["wall_tick",/\b(?:tapping|ticks?|knocking)(?: sounds?| noises?)?(?: (?:comes?|came|echoes?|echoed))? (?:from |inside |within |behind |in )+(?:the |a )?walls?\b/i],
 ["pipe_moan",/\b(?:pipes? (?:moans?|groans?|rattles?|hums?)|(?:groan|moan|hum) (?:from|in) (?:the )?pipes?)\b/i]
];
const speculative=/\b(?:not|never|without|imagines?|might|could|as if|what if|no longer)\b/i;

function inferRoomNoise(line){
 if(line.autoVisual===false||speculative.test(line.text))return null;
 return noiseRules.find(([,rule])=>rule.test(line.text))?.[0]??null;
}

function directRoomNoise(line,kind,stage,frames,resolveWordCue,existing){
 if(!kind||existing.some(cue=>cue.type===kind))return null;
 const origin=stage.soundOrigins?.[kind]??(kind==="knock"?stage.soundOrigins?.door_scrape:null)??[288,450];
 const match=noiseRules.find(([type])=>type===kind)?.[1].exec(line.text);
 const word=match?.[0].split(/\s+/).find(token=>line.wordClock?.filter(row=>row.confirmed&&row.word===token.toLowerCase()).length===1);
 const frame=word?resolveWordCue(line,word):Math.round((frames-1)*.43);
 return {type:kind,frame,origin,pan:Math.max(-.68,Math.min(.68,(origin[0]-288)/360)),gain:kind==="wall_tick"?.65:.73};
}

function characterDirection(profile,appearance,design){
 const fallback=appearance.uncanny===undefined?design?.defaultPresence:(appearance.uncanny?"unsettling":"natural");
 const role=appearance.presence??profile??fallback??"natural";
 if(!["natural","unsettling"].includes(role))throw Error("Unknown character presence "+role);
 const uncanny=appearance.uncanny??role==="unsettling";
 return {...appearance,presence:role,uncanny,
  ...(design?.restPosture!==undefined?{restPosture:design.restPosture}:{}),
  ...(uncanny&&design?.humanManner?{humanManner:design.humanManner}:{})};
}

function directUneasyPair(line,actors,primary,secondary){
 if(actors.length!==2||line.autoVisual===false)return;
 const observer=actors.find(a=>a.id===primary),other=actors.find(a=>a.id===secondary);
 if(!observer||!other)return;
 const explicitStare=/\b(?:stares?|stared|holds? (?:your|his|her) gaze)\b/i.test(line.text)&&!speculative.test(line.text);
 const uncanny=[observer,other].filter(a=>a.uncanny);
 if(uncanny.length!==1||!explicitStare&&!["talk","listen"].every(action=>actors.some(a=>a.action===action)))return;
 const still=uncanny[0],listener=still===observer?other:observer;
 still.lookAt??=listener.id;
 listener.lookAt??=still.id;
 if(listener.lookAt===still.id)listener.uneasyAround=still.id;
}
export {inferRoomNoise,directRoomNoise,characterDirection,directUneasyPair};
