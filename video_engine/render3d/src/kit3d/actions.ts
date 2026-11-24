// Shared action vocabulary for the experimental 2.5D renderer.
// All phases are driven by absolute episode time: no timers or randomness.
import {M,clamp,lerp,Vec3} from "./motion";

export type PropKind="paper"|"book"|"briefcase"|"envelope"|"receiver"|"pen"|"cup";
export type ActionKind="idle"|"walk"|"run"|"point"|"look"|"read"|"talk"|"listen"|"sit"|"stand"|"crouch"|"take"|"carry"|"phone"|"write"|"open_door"|"handshake"|"give"|"receive"|"type";
export type CardAct={
 type:ActionKind;at:number;duration:number;to?:Vec3;target?:Vec3;
 prop?:PropKind;seatHeight?:number;facing?:-1|1;machine?:{position:Vec3;scale:number;rate:number};
};
export const ACTION_LIBRARY:Record<ActionKind,{minDuration:number;target:boolean;prop?:PropKind}>={
 idle:{minDuration:.1,target:false},walk:{minDuration:.6,target:false},run:{minDuration:.45,target:false},
 point:{minDuration:.4,target:true},look:{minDuration:.35,target:true},
 read:{minDuration:.6,target:false,prop:"paper"},talk:{minDuration:.6,target:true},listen:{minDuration:.35,target:true},
 sit:{minDuration:.75,target:false},stand:{minDuration:.75,target:false},crouch:{minDuration:.65,target:false},
 take:{minDuration:.8,target:true},carry:{minDuration:.4,target:false},phone:{minDuration:1.1,target:true,prop:"receiver"},
 write:{minDuration:.7,target:true,prop:"pen"},open_door:{minDuration:.85,target:true},
 handshake:{minDuration:1.2,target:true},give:{minDuration:1.0,target:true},receive:{minDuration:1.0,target:true},type:{minDuration:.8,target:true}
};
export function typingKey(t:number,a:CardAct){
 const m=a.machine;if(!m)return null;
 const elapsed=clamp(t-a.at,0,a.duration),index=Math.floor(elapsed*m.rate),phase=elapsed*m.rate-index,k=(index*11)%32;
 const press=t>=a.at&&t<a.at+a.duration?Math.sin(phase*Math.PI):0;
 const [x,y,z]=m.position,s=m.scale;
 return {index,press,position:[x+(-.16+(k%8)*.045)*s,y+(.12-.014*press)*s,z+(.015+Math.floor(k/8)*.038)*s] as Vec3};
}
export const actionProgress=(a:CardAct,t:number)=>clamp((t-a.at)/Math.max(.01,a.duration));
const smooth=(u:number,a:number,b:number)=>M.smooth(clamp((u-a)/(b-a)));
export function actionPhase(a:CardAct,t:number){
 const u=actionProgress(a,t),active=t>=a.at&&t<a.at+a.duration;
 const reach=smooth(u,0,.31),grip=smooth(u,.31,.43),lift=smooth(u,.43,.85);
 const transfer=smooth(u,.38,.62);
 const seated=a.type==="sit"?smooth(u,.05,.90):a.type==="stand"?1-smooth(u,.05,.90):a.type==="crouch"?.66*smooth(u,.05,.9):0;
 const reciprocal=["handshake","give","receive"].includes(a.type);
 return {u,active,reach,grip,lift,transfer,seated,
  gesture:reciprocal?reach*(1-smooth(u,.72,1)):["take","phone","open_door","write","type"].includes(a.type)?reach:smooth(u,0,.75),
  speaking:a.type==="talk"&&active?Math.pow(Math.max(0,Math.sin(t*15.2)),.7):0,
  nod:a.type==="listen"&&active?Math.sin(u*Math.PI*4)*.065:0,
  held:a.type==="receive"?u>=.5:a.type==="give"?u<.5:a.type==="take"||a.type==="phone"?u>=.40:true
 };
}
export function doorAngle(a:CardAct,t:number,maximum=Math.PI/2){
 // Reach and grip precede the swing; the door does not move by itself.
 return -maximum*smooth(actionProgress(a,t),.32,.88);
}
export function doorHandle(hinge:Vec3,width:number,handleHeight:number,angle:number):Vec3{
 return [hinge[0]+Math.cos(angle)*width,hinge[1]+handleHeight,hinge[2]-Math.sin(angle)*width];
}
export function pairedInteraction(kind:"handshake"|"give",at:number,duration:number,target:Vec3,prop:PropKind="envelope"):[CardAct,CardAct]{
 return [{type:kind,at,duration,target,prop},{type:kind==="give"?"receive":"handshake",at,duration,target,prop}];
}
export function walkPosition(start:Vec3,a:CardAct,t:number):Vec3{
 if(!["walk","run","carry"].includes(a.type)||!a.to)return start;
 const k=M.smooth(actionProgress(a,t));
 return start.map((v,i)=>lerp(v,a.to![i],k)) as Vec3;
}

// Carry pose and world location through consecutive authored actions.
// Gaps keep the last settled pose, rather than resetting to the first frame.
export function resolveTrack(start:Vec3,base:CardAct,track:CardAct[]|undefined,t:number):{start:Vec3;action:CardAct}{
 if(!track?.length)return {start,action:base};
 const ordered=[...track].sort((a,b)=>a.at-b.at);
 let origin=start,previous:CardAct|undefined;
 for(const action of ordered){
  if(t<action.at)break;
  if(previous)origin=walkPosition(origin,previous,action.at);
  previous=action;
 }
 if(!previous)return {start,action:{type:"idle",at:0,duration:.1}};
 return {start:origin,action:previous};
}
