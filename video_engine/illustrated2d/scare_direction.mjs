const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const disbelief=/\b(?:not|never|didn.t|doesn.t|might|could|imagines?|as if|what if)\b/i;

function directScare(line,n,{actor,watcher,door,sound,resolveWordCue}){
 if(line.scare===false)return null;
 const spec=line.scare;
 if(!spec&&(line.autoVisual===false||disbelief.test(line.text)))return null;
 const sudden=/\b(?:sudden|suddenly|abruptly|all at once|sharp)\b/i.test(line.text);
 const slammed=door?.open===0&&/\b(?:slams?|slammed) shut\b/i.test(line.text);
 const kind=spec?.kind??(slammed?"door":sudden&&watcher?"apparition":sudden&&sound?"sound":null);
 if(!kind)return null;
 if(!["door","apparition","sound"].includes(kind))throw Error("Unknown scare kind "+kind);
 const target=kind==="door"?door:kind==="apparition"?watcher:sound;
 if(!target)throw Error("Scare needs a matching scripted event: "+kind);
 const defaultFrame=kind==="door"?Math.round((n-1)*.61):kind==="apparition"?watcher.reveal:sound.frame;
 const frame=spec?.word!==undefined&&line.wordClock?.length?resolveWordCue(line,spec.word):spec?.frame??defaultFrame;
 const intensity=spec?.intensity??(kind==="door"?.85:kind==="sound"?.58:.78);
 if(!Number.isInteger(frame)||frame<(kind==="door"?1:0)||frame>=n||!Number.isFinite(intensity)||intensity<.2||intensity>1)throw Error("Invalid scare timing or intensity");
 if(kind==="door")door.impactFrame=frame;
 if(kind==="apparition"){
  watcher.reveal=frame;watcher.abrupt=true;
  if(watcher.exit!==null&&watcher.exit<=frame)throw Error("Apparition needs time before it leaves");
 }
 if(kind==="sound")sound.frame=frame;
 return {kind,frame,intensity,actor:spec?.actor??actor};
}

function scareShots(scare,n,{actor,focus}){
 const {frame,intensity}=scare;
 const reactions={focus:actor,framing:"gesture",follow:true,movement:scare.kind==="sound"?"pull":"hold",role:"startle_recovery",impulse:intensity};
 if(scare.kind==="sound"){
  if(frame>=18&&n-frame>=19)return [
   {focus:actor,framing:"medium",follow:true,movement:"push",frames:frame,role:"scare_setup"},
   {...reactions,frames:n-frame}
  ];
  return [{...reactions,frames:n}];
 }
 // Hold the same viewpoint briefly before and after the visible event.
 const reveal={focus,movement:"hold",role:"scare_reveal",...(actor?{pointOfView:actor}:{})};
 if(!actor)return [{...reveal,frames:n}];
 const setup=frame-9,after=frame+9;
 if(setup>=16&&n-after>=18)return [
  {focus:actor,framing:"portrait",follow:true,movement:"push",frames:setup,role:"scare_setup"},
  {...reveal,frames:after-setup},{...reactions,frames:n-after}
 ];
 if(after>=18&&n-after>=18)return [{...reveal,frames:after},{...reactions,frames:n-after}];
 return [{...reveal,frames:n}];
}

function poseStartle(pose,a,frame){
 const cue=a.startle;
 if(!cue||a.uncanny&&!a.humanManner||a.fullBody||a.gait||a.secondaryMotion===false)return pose;
 const elapsed=frame-cue.frame-2;
 if(elapsed<0||elapsed>=36)return pose;
 const kick=smooth(elapsed/4)*(1-smooth((elapsed-4)/16))*cue.intensity;
 const tension=smooth(elapsed/5)*(1-smooth((elapsed-11)/25))*cue.intensity;
 const p={...pose,emotionExpression:elapsed<15?"shock":"fear",emotionWeight:Math.max(kick,tension*.72),startleProjection:tension};
 if(cue.look)p.emotionalLook={target:cue.look,weight:tension};
 if(!a.tracks?.bodyLean&&a.bodyLean===undefined)p.bodyLean=(p.bodyLean??0)-kick*13-tension*2;
 if(!a.tracks?.headTilt&&a.headTilt===undefined)p.headTilt=(p.headTilt??0)-kick*9+tension*2;
 if(!a.tracks?.breath&&a.breath===undefined)p.breath=(p.breath??0)+kick*2.6;
 for(const [side,sign] of [["left",-1],["right",1]]){
  if(!["idle","wait","listen","look","talk","sit","phone"].includes(a.action||"idle")||a.tracks?.[side+"Hand"]||a[side+"Hand"]||
    a.occupiedHands?.includes(side)||a.contacts?.some(c=>c.side===side&&c.from<=frame&&frame<=c.to))continue;
  if(side==="right"&&["phone","talk"].includes(a.action))continue;
  const hand=p[side+"Hand"]??[sign*36,120],weight=tension*.84;
  p[side+"Hand"]=[hand[0]+(sign*39-hand[0])*weight,hand[1]+(63-hand[1])*weight];
 }
 return p;
}

function responseCamera(camera,cue,frame,clip){
 if(!cue)return camera;
 const t=frame-cue.frame;
 if(t<0||t>=24)return camera;
 const envelope=cue.amount*Math.exp(-t/7)*smooth((24-t)/9);
 const offset=5*envelope/camera.zoom;
 return clip({...camera,x:camera.x+Math.cos(t*.57)*offset,y:camera.y+Math.sin(t*.85-.6)*offset*.64,
              zoom:camera.zoom*(1+.032*envelope)});
}
export {directScare,scareShots,poseStartle,responseCamera};
