const blocked=/\b(?:not|never|without|might|could|would|imagines?|pretends?|as if|what if)\b/i;

function inferHouseDoor(line,stage){
 if(!stage.houseDoor||line.autoVisual===false||line.doors?.length||blocked.test(line.text))return null;
 const door="(?:the |a )?(?:front |hallway )?door";
 const movement="(?:slowly |suddenly )?";
 if(new RegExp(`\\b${door} ${movement}(?:opens?|opened|creaks? open|creaked open|drifts? open|drifted open|inches? open|inched open|swings? open|swung open)\\b`,"i").test(line.text))return {open:.84};
 if(new RegExp(`\\b${door} ${movement}(?:closes?|closed|creaks? shut|creaked shut|swings? shut|swung shut|slams? shut|slammed shut)\\b`,"i").test(line.text))return {open:0};
 return null;
}

function stageDoor(beat,stage){
 const motion=beat.houseDoorMotion,spec=stage.houseDoor;
 if(!motion)return beat;
 if(!spec||!Number.isFinite(motion.open)||motion.open<0||motion.open>1)throw Error("Unusable house door motion");
 const previous=beat.doors.find(d=>d.id===spec.id);
 const open=previous?.open??(motion.impactFrame!==undefined?.74:spec.open);
 const last=beat.frames-1;
 const slam=motion.impactFrame!==undefined;
 const end=slam?Math.min(last,motion.impactFrame):Math.max(1,Math.round(last*.83));
 const start=slam?Math.max(0,end-8):Math.min(end-1,Math.round(last*.24));
 if(last<2||end<1||Math.abs(open-motion.open)<.01)return beat;
 const keys=[{f:0,v:open,ease:"hold"}];
 if(start>0)keys.push({f:start,v:open});
 else delete keys[0].ease;
 keys.push({f:Math.min(last,end),v:motion.open});
 return {...beat,doors:[...beat.doors.filter(d=>d.id!==spec.id),{...spec,open,keys,persistent:true,slam}]};
}
export {inferHouseDoor,stageDoor};
