import {poseSuspense} from './suspense_performance.mjs';
import {posePresenceTurn} from './suspense_direction.mjs';
import {microGaze,listenerReaction} from './living_character.mjs';
import {bodyGeometry} from './master_body.mjs';
import {solveRigidGrip,dynamicContactPoint} from './coordinated_contact.mjs';
import {mechanismGeometry} from './mechanisms.mjs';
import {doorGeometry} from './scene_physics.mjs';
function actorPerformance(actors,layers,frame,dialogue){
 const byId=new Map(layers.map(l=>[l.id,l])),actorMap=new Map(actors.map(a=>[a.id,a]));
 const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
 const point=(target,offset=[0,0])=>{if(Array.isArray(target))return [target[0]+offset[0],target[1]+offset[1]];const l=byId.get(target);if(!l)return null;if(l.type==="mechanism"){const h=mechanismGeometry(l).handle;return [h[0]+offset[0],h[1]+offset[1]];}if(l.type==="door"){const h=doorGeometry(l).handle;return [h[0]+offset[0],h[1]+offset[1]];}const a=actorMap.get(target);if(a)return [a.x+offset[0],a.y+(a.sitAmount??(a.seated?1:0))*35*(a.scale??1)+offset[1]];const center=l.type==="image";return [l.x+(center?(l.w||0)/2:0)+offset[0],l.y+(center?(l.h||0)/2:0)+offset[1]];};
 return actors.map(a=>{
  const p={...a,_posed:true},s=a.scale??1,sign=a.facing===-1?-1:1;
  const look=point(a.lookAt);if(look){const dx=(look[0]-a.x)*sign,dy=look[1]-a.y;p.gazeX=a.gazeX??clamp(dx/(80*s),-1,1);p.gazeY=a.gazeY??clamp(dy/(120*s),-1,1);if(a.yaw===undefined&&a.view!=="back")p.yaw=clamp(dx/(105*s),-.95,.95);if(a.headYaw===undefined&&a.yaw===undefined&&a.view!=="back"&&actorMap.has(a.lookAt))p.headYaw=clamp(dx/(155*s),-.72,.72);}
  if(a.emotionalLook){const q=point(a.emotionalLook.target);if(q){const w=clamp(a.emotionalLook.weight),dx=(q[0]-a.x)*sign,dy=q[1]-a.y;const x=clamp(dx/(80*s),-1,1),y=clamp(dy/(120*s),-1,1),yaw=clamp(dx/(105*s),-.95,.95);p.gazeX=(p.gazeX??0)*(1-w)+x*w;p.gazeY=(p.gazeY??0)*(1-w)+y*w;const initial=p.yaw??({front:0,threeQuarter:.48,profile:.95,back:1.8}[a.view]??0);p.yaw=initial*(1-w)+yaw*w;if(p.headYaw!==undefined&&!a.tracks?.headYaw&&a.headYaw===undefined)p.headYaw=p.headYaw*(1-w)+clamp(yaw,-.58,.58)*w;}}
  if(a.masterBody&&a.secondaryMotion!==false&&["idle","listen","wait","look","sit","talk"].includes(a.action||"idle")){const still=(1-.90*(a.faceSignals?.still??0))*(a.humanManner?.gaze??1),[gx,gy]=microGaze(a,frame).map(v=>v*still);if(a.gazeX===undefined&&!a.tracks?.gazeX&&!a.emotionalLook)p.gazeX=clamp((p.gazeX??0)+gx,-1,1);if(a.gazeY===undefined&&!a.tracks?.gazeY&&!a.emotionalLook)p.gazeY=clamp((p.gazeY??0)+gy,-1,1);p.headTilt=(p.headTilt||0)+listenerReaction(a,actorMap,frame)*(a.humanManner?.gaze??1);}
  if(a.uncanny&&a.lookAt&&actorMap.has(a.lookAt)&&!a.tracks?.gazeX&&!a.tracks?.gazeY&&look){
   // Track the other person without the ordinary listener's scanning saccades.
   p.gazeX=a.gazeX??clamp((look[0]-a.x)*sign/(95*s),-1,1);
   p.gazeY=a.gazeY??clamp((look[1]-a.y)/(115*s),-1,1);
  }
  if(a.uneasyAround&&actorMap.has(a.uneasyAround)&&!a.uncanny&&!a.emotionalLook&&
     !a.tracks?.gazeX&&!a.tracks?.gazeY&&a.gazeX===undefined&&a.gazeY===undefined){
   const elapsed=frame-(a.actionStart??0);
   const glance=elapsed<10?0:Math.sin(Math.PI*clamp((elapsed%92-13)/39))**2;
   p.gazeX=(p.gazeX??0)*(1-.50*glance);
   p.gazeY=clamp((p.gazeY??0)+.56*glance,-1,1);
  }
  const gt=a.gazeTransition;if(gt&&frame>=gt.from&&frame<gt.from+gt.frames&&a.view!=="back"){const u=smooth((frame-gt.from)/gt.frames),defaults={yaw:({front:0,threeQuarter:.48,profile:.95}[a.view]??0),headYaw:p.yaw??({front:0,threeQuarter:.48,profile:.95}[a.view]??0),gazeX:0,gazeY:0};for(const k of ["yaw","headYaw","gazeX","gazeY"]){if(!Number.isFinite(gt.face[k])||a.tracks?.[k]||a[k]!==undefined)continue;const goal=p[k]??defaults[k];if(Number.isFinite(goal))p[k]=gt.face[k]+(goal-gt.face[k])*u;}}
  for(const c of a.contacts||[]){if(frame<c.from||frame>c.to)continue;const pt=c.partner?dynamicContactPoint(c,a,actorMap,frame,bodyGeometry):point(c.target,c.offset);if(!pt)continue;const fadeIn=c.fadeIn??6,fadeOut=c.fadeOut??6,w=Math.min(fadeIn?smooth((frame-c.from)/fadeIn):1,fadeOut?smooth((c.to-frame)/fadeOut):1);p[c.side+"WorldTarget"]=pt;p[c.side+"ContactWeight"]=w;if(c.grip)p[c.side+"Grip"]=c.grip;}
  const cue=(dialogue||[]).find(d=>d.actor===a.cast&&frame>=d.from&&frame<=d.to);
  if(cue){
   const k=frame-cue.from,amp=clamp(cue.amplitude[k]||0),before=clamp(cue.amplitude[Math.max(0,k-2)]||0);
   p.talk=amp;p.speechActive=true;p.mouthRound=clamp(cue.round?.[k]??.3);
   // Speech-driven emphasis without overriding authored pose, contact or grip.
   if(a.secondaryMotion!==false&&!a.tracks?.headTilt)p.headTilt=(p.headTilt||0)+(amp-before)*2.4;
   if(a.adultAnatomy&&a.secondaryMotion!==false&&!a.tracks?.gazeY)p.gazeY=clamp((p.gazeY??0)+(before-amp)*.08,-1,1);
   if(a.secondaryMotion!==false&&!a.tracks?.breath)p.breath=(p.breath||0)+amp*.65;
  }else if(a.dialogueOnly||Array.isArray(dialogue)&&!a.visualConversation&&(a.action==="talk"||p.talk>0)){p.talk=0;p.speechActive=true;}
  for(const l of layers){if(l.type!=='prop'||l.holder!==a.id||l.side!=='both'||!l.rigidGrip||!l.gripPoints)continue;const solved=solveRigidGrip(l,p,frame,bodyGeometry);if(!solved)continue;for(const side of ['left','right']){p[side+'WorldTarget']=solved[side];p[side+'ContactWeight']=1;p[side+'Grip']='grip';}}
  if(a.frontFacing){p.view="front";const visibleTurn=a.adultAnatomy?clamp(p.headYaw??p.yaw??0,a.uncanny?-.30:-.38,a.uncanny?.30:.38):0;p.yaw=0;p.headYaw=visibleTurn;p.gazeX=clamp((p.gazeX??0)-visibleTurn*.38,-.45,.45);p.gazeY=clamp(p.gazeY??0,-.5,.5);}
  return posePresenceTurn(a,poseSuspense(a,p,frame,p.speechActive||a.action==="talk"),frame);
 });
}

function compileContacts(contacts,start,n){
 return (contacts||[]).map(c=>{if(!["left","right"].includes(c.side)||!(typeof c.target==="string"||Array.isArray(c.target)&&c.target.length===2&&c.target.every(Number.isFinite)))throw Error("Invalid hand contact");const from=c.from??0,to=c.to??n-1;if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to>=n||to<from)throw Error("Contact outside beat");return {...c,from:start+from,to:start+to};});
}
export {actorPerformance,compileContacts};
