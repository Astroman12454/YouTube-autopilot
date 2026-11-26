function restoreScene(beat,memory,visible){
 const props=(beat.props||[]).map(p=>({...p})),doors=(beat.doors||[]).map(d=>({...d}));
 const forgotten=new Set(beat.forget||[]);
 for(const id of forgotten)memory.delete(id);
 for(const [id,entry] of memory){
  if(entry.kind==="prop"){
   const i=props.findIndex(p=>p.id===id);
   if(i>=0){props[i]={...entry.spec,...props[i],persistent:props[i].persistent??true};}
   else if(!entry.spec.holder||visible.has(entry.spec.holder))props.push({...entry.spec});
  }else{
   const i=doors.findIndex(d=>d.id===id);
   if(i>=0)doors[i]={...entry.spec,...doors[i],persistent:doors[i].persistent??true};
   else doors.push({...entry.spec});
  }
 }
 return {...beat,props,doors};
}

function rememberScene(beat,stage,memory,frame,at,resolveHand,resolveTransform){
 for(const [kind,items] of [["prop",beat.props||[]],["door",beat.doors||[]]]){
  for(const item of items){
   if(item.persistent===false){memory.delete(item.id);continue;}
   if(!item.persistent)continue;
   const layer=stage.layers.find(l=>l.id===item.id);
   if(!layer){memory.delete(item.id);continue;}
   const final=at(layer,frame);
   if(kind==="prop"){
    const {tracks,from,to,...spec}=final;
    if(spec.holder&&resolveTransform){const tr=resolveTransform(spec);if(tr){spec.x=tr.x;spec.y=tr.y;spec.angle=tr.angle*180/Math.PI;}}else if(spec.holder&&resolveHand){const point=resolveHand(spec.holder,spec.side||"right");if(point){spec.x=point[0];spec.y=point[1];}}
    memory.set(item.id,{kind,spec:{...spec,persistent:true}});
   }else{
    const {keys,tracks,actor,contactFrom,contactTo,fadeIn,fadeOut,from,to,...spec}=final;
    memory.set(item.id,{kind,spec:{...spec,persistent:true,keys:[{f:0,v:final.open??0}]}});
   }
  }
 }
}

function restorePortable(beat,portable,visible){
 const forgotten=new Set(beat.forget||[]),props=[...(beat.props||[])],explicit=new Set(props.map(p=>p.id));
 for(const id of forgotten)portable.delete(id);
 for(const [id,spec] of portable)if(!explicit.has(id)&&visible.has(spec.holder))props.push({...spec});
 return {...beat,props};
}
function rememberPortable(beat,stage,portable,frame,at){
 for(const p of beat.props||[]){
  if(p.portable===false||p.persistent===false){portable.delete(p.id);continue;}
  if(!p.portable)continue;
  const l=stage.layers.find(q=>q.id===p.id);if(!l)continue;
  const {tracks,from,to,...spec}=at(l,frame);
  if(spec.holder)portable.set(p.id,{...spec,persistent:true,portable:true});else portable.delete(p.id);
 }
}
function continueActor(actor,previous,first,length,at){
 if(!previous||previous.end!==first-1||previous.slot!==actor.slot)return actor;
 const before=at(previous.pose,first-1);
 const out={...actor};const seatedActions=new Set(["idle","wait","talk","listen","look","phone","read","write","drink","inspect","drive"]);if(before.seat&&before.action!=="stand_up"&&actor.seat===undefined&&(seatedActions.has(actor.action)||actor.action==="stand_up")&&!actor.move&&!actor.portal&&!actor.actionPhases?.length&&!actor.tracks?.x&&!actor.tracks?.y){out.seat=before.seat;if(actor.action!=="stand_up")out.seated=true;}if((before.action==="stand_up"||before.anchorPosition)&&!out.seat&&!actor.move&&!actor.portal&&!actor.actionPhases?.length&&!actor.tracks?.x&&!actor.tracks?.y&&Number.isFinite(before.x)&&Number.isFinite(before.y)){out.x=before.x;out.y=before.y;out.anchorPosition=true;}if(previous.face&&length>1&&!actor.portal){const targetChanged=JSON.stringify(before.lookAt??null)!==JSON.stringify(actor.lookAt??null)||before.facing!==actor.facing||before.view!==actor.view;if(targetChanged&&before.facing===actor.facing){out.gazeTransition={from:first,frames:Math.min(9,length-1),face:previous.face};}}
 if(before.action===out.action&&["idle","talk","listen","look"].includes(out.action)&&!Object.keys(out.tracks||{}).length)out.actionStart=before.actionStart??first;
 if(before.expression!==out.expression&&before.expression&&out.expression&&out.expressionMix===undefined&&!out.tracks?.expression&&!out.tracks?.expressionMix&&!out.nextExpression){out.expressionFrom=before.expression;out.expressionStart=first;out.expressionFrames=Math.min(10,Math.max(1,length-1));}
 if(before.action!==out.action&&length>1){const moving=new Set(["walk","run","stairs_up","stairs_down","carry"]);out.transitionFrom={...before,transitionFrom:undefined,atFrame:first-1};out.transitionFrames=Math.min(moving.has(before.action)||moving.has(out.action)?8:12,length-1);out.transitionStart=first;}
 return out;
}
export {restoreScene,rememberScene,restorePortable,rememberPortable,continueActor};
