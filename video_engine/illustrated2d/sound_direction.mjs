function buildSoundPlan(plan,events){
 const stageProfile={study:"room",bedroom:"night",bathroom:"tile",hallway:"hall",interview:"room",street:"street",city_day:"street",city_night:"night_street",bus_interior:"bus",market:"market",stockroom:"room"};
 const moods={calm:.8,uneasy:1,tension:1.15,reveal:.65,silence:0};
 const allowed=new Set(["room","night","tile","hall","street","night_street","bus","market","silence"]);
 const bounded=(x,def,min,max)=>{if(x===undefined)return def;if(!Number.isFinite(x)||x<min||x>max)throw Error("Invalid sound level");return x;};
 let cursor=0;const sections=[];
 for(const b of plan.beats){
  const a=b.audio||{},ambient=a.ambience||stageProfile[b.stage]||"room",mood=a.mood||"calm";if(!allowed.has(ambient)||!Object.hasOwn(moods,mood))throw Error("Unknown soundscape profile");
  const section={from:cursor,to:cursor+b.frames,ambience:ambient,ambientGain:bounded(a.ambientGain,ambient==="silence"?0:.65,0,1.5),musicGain:bounded(a.musicGain,moods[mood],0,1.5),fxGain:bounded(a.fxGain,1,0,1.5)};
  const last=sections.at(-1);if(last&&["ambience","ambientGain","musicGain","fxGain"].every(k=>last[k]===section[k]))last.to=section.to;else sections.push(section);
  cursor+=b.frames;
 }
 return {sections,events:events.map(e=>{const section=sections.find(x=>e.frame>=x.from&&e.frame<x.to);return {...e,gain:bounded(e.gain,1,0,2)*(section?.fxGain??1),pan:bounded(e.pan,0,-1,1),surface:e.surface|| (section?.ambience==="tile"?"tile":section?.ambience==="street"?"pavement":"wood")};})};
}
export {buildSoundPlan};
