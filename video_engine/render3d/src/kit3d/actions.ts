// Shared action vocabulary for the experimental 2.5D renderer.
// All phases are driven by absolute episode time: no timers or randomness.
import {M,clamp,lerp,Vec3} from "./motion";

export type PropKind="paper"|"book"|"briefcase"|"envelope"|"receiver"|"pen"|"cup";
export type ActionKind="idle"|"walk"|"run"|"point"|"look"|"read"|"talk"|"listen"|"sit"|"stand"|"crouch"|"take"|"carry"|"phone"|"write"|"open_door"|"handshake"|"give"|"receive"|"type"|"raise_hands"|"inspect"|"enter_vehicle"|"exit_vehicle"|"open_fixture"|"place"|"operate";
export type CardAct={
 type:ActionKind;at:number;duration:number;to?:Vec3;via?:Vec3[];target?:Vec3;
 prop?:PropKind;resourceId?:string;partnerId?:string;placement?:Vec3;contained?:boolean;fixtureLow?:boolean;paperReview?:boolean;closing?:boolean;initialOpen?:boolean;containerId?:string;seatHeight?:number;facing?:-1|1;machine?:{position:Vec3;scale:number;rate:number;kind?:"type"|"register"|"scope"};
};
export const ACTION_LIBRARY:Record<ActionKind,{minDuration:number;target:boolean;prop?:PropKind}>={
 idle:{minDuration:.1,target:false},walk:{minDuration:.6,target:false},run:{minDuration:.45,target:false},
 point:{minDuration:.4,target:true},look:{minDuration:.35,target:true},
 read:{minDuration:.6,target:false,prop:"paper"},talk:{minDuration:.6,target:true},listen:{minDuration:.35,target:true},
 sit:{minDuration:.75,target:false},stand:{minDuration:.75,target:false},crouch:{minDuration:.65,target:false},
 take:{minDuration:.8,target:true},carry:{minDuration:.4,target:false},phone:{minDuration:1.1,target:true,prop:"receiver"},
 write:{minDuration:.7,target:true,prop:"pen"},open_door:{minDuration:.85,target:true},
 handshake:{minDuration:1.2,target:true},give:{minDuration:1.0,target:true},receive:{minDuration:1.0,target:true},type:{minDuration:.8,target:true},raise_hands:{minDuration:.65,target:false},inspect:{minDuration:.7,target:true},enter_vehicle:{minDuration:1.5,target:true},exit_vehicle:{minDuration:1.5,target:true},open_fixture:{minDuration:1.0,target:true},place:{minDuration:.9,target:true},operate:{minDuration:.9,target:true}
};
export function typingKey(t:number,a:CardAct){
 const m=a.machine;if(!m)return null;
 const start=a.at+a.duration*.31,end=a.at+a.duration*.84;
 const elapsed=clamp(t-start,0,Math.max(.01,end-start)),index=Math.floor(elapsed*m.rate),phase=elapsed*m.rate-index,k=(index*11)%32;
 const press=t>=start&&t<end?Math.sin(phase*Math.PI):0;
 const [x,y,z]=m.position,s=m.scale;
 const j=(index*7)%15;
 const position:Vec3=m.kind==="scope"?[x+.075*s,y+.24*s,z-.065*s]:m.kind==="register"?[x+(-.15+j%5*.075)*s,y+(.12-.018*press)*s,z+(.035+Math.floor(j/5)*.045)*s]:[x+(-.16+(k%8)*.045)*s,y+(.12-.014*press)*s,z+(.015+Math.floor(k/8)*.038)*s];
 return {index,press,position};
}
export const actionProgress=(a:CardAct,t:number)=>clamp((t-a.at)/Math.max(.01,a.duration));
const smooth=(u:number,a:number,b:number)=>M.smooth(clamp((u-a)/(b-a)));
export function actionPhase(a:CardAct,t:number){
 const u=actionProgress(a,t),active=t>=a.at&&t<a.at+a.duration;
 const reach=smooth(u,0,.31),grip=smooth(u,.31,.43),lift=smooth(u,.43,.85);
 const transfer=smooth(u,.38,.62);
 const seated=a.type==="sit"?smooth(u,.05,.90):a.type==="stand"?1-smooth(u,.05,.90):a.type==="crouch"?.66*smooth(u,.05,.9):0;
 const reciprocal=["handshake","give","receive"].includes(a.type);
 const temporary=["phone","place","talk","inspect","open_door","open_fixture","write","type","operate"].includes(a.type);
 const release=temporary?1-smooth(u,.84,1):1;
 return {u,active,reach,grip,lift,transfer,seated,
  gesture:a.type==="inspect"&&a.paperReview?smooth(u,0,.20)*(1-smooth(u,.84,1)):reciprocal?reach*(1-smooth(u,.72,1)):["take","phone","open_door","open_fixture","write","type"].includes(a.type)?reach*release:smooth(u,0,.75)*release,
  speaking:a.type==="talk"&&active?Math.pow(Math.max(0,Math.sin(t*15.2)),.7)*smooth(u,0,.12)*(1-smooth(u,.84,1)):0,
  nod:a.type==="listen"&&active?Math.sin(Math.PI*clamp((u-.36)/.25))*.09:0,
  held:a.type==="inspect"&&a.paperReview?u>=.28&&u<.82:a.type==="receive"?u>=.5:a.type==="give"?u<.5:a.type==="place"?u<.62:a.type==="phone"?u>=.40&&u<.88:a.type==="take"?u>=.40:true
 };
}
export function doorAngle(a:CardAct,t:number,maximum=Math.PI/2){
 // Reach and grip precede the swing; the door does not move by itself.
 const u=smooth(actionProgress(a,t),.32,.88);
 const from=a.initialOpen??Boolean(a.closing),to=!a.closing;
 return -maximum*lerp(Number(from),Number(to),u);
}
export function doorHandle(hinge:Vec3,width:number,handleHeight:number,angle:number):Vec3{
 return [hinge[0]+Math.cos(angle)*width,hinge[1]+handleHeight,hinge[2]-Math.sin(angle)*width];
}
export function pairedInteraction(kind:"handshake"|"give",at:number,duration:number,target:Vec3,prop:PropKind="envelope"):[CardAct,CardAct]{
 return [{type:kind,at,duration,target,prop},{type:kind==="give"?"receive":"handshake",at,duration,target,prop}];
}
// A single arc-length parameter drives path travel, gait and contact audio.
export function walkPath(start:Vec3,a:CardAct):Vec3[]{
 return a.to?[start,...(a.via??[]),a.to]:[start];
}
export function pathLength(points:Vec3[]){
 let length=0;
 for(let i=1;i<points.length;i++)length+=Math.hypot(points[i][0]-points[i-1][0],points[i][2]-points[i-1][2]);
 return length;
}
export function walkDistance(start:Vec3,a:CardAct,t:number){
 return ["walk","run","carry"].includes(a.type)?pathLength(walkPath(start,a))*M.smooth(actionProgress(a,t)):0;
}
export function walkPosition(start:Vec3,a:CardAct,t:number):Vec3{
 if(!["walk","run","carry"].includes(a.type)||!a.to)return start;
 const points=walkPath(start,a);let remaining=walkDistance(start,a,t);
 for(let i=1;i<points.length;i++){
  const p=points[i-1],q=points[i],len=Math.hypot(q[0]-p[0],q[2]-p[2]);
  if(len>.00001&&remaining<=len)return p.map((v,j)=>lerp(v,q[j],remaining/len)) as Vec3;
  remaining-=len;
 }
 return a.to;
}
export type TrackState={start:Vec3;action:CardAct;heldItem?:PropKind;heldId?:string;heldSide?:-1|1;seated?:number;crouched?:number;seatHeight?:number;priorAction?:CardAct;priorAt?:number;poseBlend?:number};
type Posture={seated:number;crouched:number};
function posture(a:CardAct,t:number,previous:Posture):Posture{
 const p=actionPhase(a,t);
 let target:Posture|undefined,weight=0;
 if(a.type==="sit"||a.type==="stand"||a.type==="crouch"){
  target={seated:a.type==="sit"?1:0,crouched:a.type==="crouch"?1:0};
  weight=M.smooth(clamp((p.u-.05)/.85));
 }else if(a.type==="type"){
  target={seated:1,crouched:0};weight=M.smooth(clamp(p.u/.18));
 }else if((a.type==="open_fixture"||a.type==="place")&&a.fixtureLow){
  target={seated:0,crouched:1};weight=M.smooth(clamp(p.u/.28));
 }else if(["walk","run","carry"].includes(a.type)&&a.to){
  target={seated:0,crouched:0};weight=M.smooth(clamp(p.u/.18));
 }
 return target?{seated:lerp(previous.seated,target.seated,weight),crouched:lerp(previous.crouched,target.crouched,weight)}:previous;
}
function inventory(a:CardAct,t:number,held:PropKind|undefined){
 const p=actionPhase(a,t);
 if(a.type==="take"||a.type==="receive")return p.held?(a.prop??held):held;
 if(a.type==="give"||a.type==="place")return p.held?(held??a.prop):undefined;
 if(a.type==="carry")return held??a.prop;
 return held;
}
// Stateless chronological replay; results are independent of render order.
// A prop stays owned after pickup and changes hands at the transfer cue.
export function resolveTrack(start:Vec3,base:CardAct,track:CardAct[]|undefined,t:number):TrackState{
 if(!track?.length)return {start,action:base};
 const ordered=[...track].sort((a,b)=>a.at-b.at);
 let origin=start,previous:CardAct|undefined,priorAction:CardAct|undefined,held:PropKind|undefined,body:Posture={seated:ordered[0].type==="stand"?1:0,crouched:0},seatHeight=.49;
 let side:-1|1=ordered[0].facing??1,heldId:string|undefined;
 const first=ordered.find(a=>["take","receive","give","place","carry"].includes(a.type));
 if(first&&["give","place"].includes(first.type)){held=first.prop;heldId=first.resourceId;}
 for(const action of ordered){
  if(t<action.at)break;
  if(previous){
   origin=walkPosition(origin,previous,action.at);
   body=posture(previous,action.at,body);
   priorAction=previous;
   held=inventory(previous,action.at,held);
   if((previous.type==="take"||previous.type==="receive")&&held)heldId=previous.resourceId;
   if(!held)heldId=undefined;
  }
  if(action.seatHeight!==undefined)seatHeight=action.seatHeight;
  if(action.facing!==undefined&&(!held||["take","receive","give","place"].includes(action.type)))side=action.facing;
  previous=action;
 }
 if(!previous)return {start,action:{type:"idle",at:0,duration:.1},...body,seatHeight,heldItem:held,heldId,heldSide:side};
 const p=inventory(previous,t,held);
 if(["take","receive","give","carry","place"].includes(previous.type)&&p&&actionPhase(previous,t).held)heldId=previous.resourceId??heldId;
 if(!p)heldId=undefined;
 const poseBlend=M.smooth(clamp((t-previous.at)/Math.min(.24,Math.max(.08,previous.duration*.28))));
 return {start:origin,action:previous,heldItem:p,heldId,heldSide:side,...posture(previous,t,body),seatHeight,priorAction,priorAt:previous.at,poseBlend};
}
