// The stage is the single owner of physical props and their action anchors.
// An authored scene supplies positions, IDs and bindings; no random objects.
import React from "react";
import {CardActor,CardSpec,activeSpec} from "./CardActor";
import {CardAct,PropKind,actionPhase,walkPosition} from "./actions";
import {Vec3,M,clamp,lerp} from "./motion";
import {VehicleSpec,PeriodSedan,occupantState} from "./Vehicle";
import {MechanismSpec,handlePosition} from "./Mechanism";
import {Chair,ChairSpec,Desk,DeskSpec,HingedDoor,DoorSpec,PeriodPhone,PhoneSpec,GroundedProp,currentDoorTarget,phoneReceiverAnchor,chairSeat} from "./StageProps";

type BoundDoor={id:string;actorId:string;spec:Omit<DoorSpec,"action">;actions?:CardAct[]};
type BoundPhone={id:string;actorId:string;spec:Omit<PhoneSpec,"action">};
type BoundChair={id:string;actorId?:string;spec:ChairSpec};
type BoundObject={id:string;actorId?:string;kind:PropKind;position:Vec3;grip?:Vec3;initiallyHeld?:boolean};
// Replay ownership events deterministically, including re-pickup and deposition.
export function groundedState(o:BoundObject,cast:CardSpec[],t:number){
 let visible=!o.initiallyHeld,position=o.position;
 const changes=cast.flatMap(c=>(c.track??[c.action]).filter(a=>a.resourceId===o.id&&["take","place","give","receive"].includes(a.type))).sort((a,b)=>a.at-b.at);
 for(const a of changes){
  const phase=actionPhase(a,t);if(t<a.at)break;
  if(a.type==="take"&&phase.held)visible=false;
  if(a.type==="place"&&!phase.held){position=a.placement??a.target??position;visible=true;}
 }
 // A review temporarily lifts the already existing sheet; it is never
 // duplicated on the desk while it is visible in the actor's hands.
 const reviewing=cast.some(c=>(c.track??[c.action]).some(a=>a.resourceId===o.id&&a.type==="inspect"&&a.paperReview&&t>=a.at&&t<a.at+a.duration&&actionPhase(a,t).held));
 return {visible:visible&&!reviewing,position};
}
export type InteractionLayout={
 desks?:{id:string;spec:DeskSpec}[];chairs?:BoundChair[];
 doors?:BoundDoor[];phones?:BoundPhone[];objects?:BoundObject[];vehicles?:VehicleSpec[];mechanisms?:MechanismSpec[];
};
export const InteractionStage:React.FC<{cast:CardSpec[];layout?:InteractionLayout;frame:number;fps:number}>=({cast,layout={},frame,fps})=>{
 const t=frame/fps;
 const current=cast.map(c=>activeSpec(c,t));
 const find=(id:string|undefined)=>current.find(c=>c.id===id);
 const authored=(id:string|undefined,type:CardAct["type"],resourceId?:string)=>{const c=cast.find(c=>c.id===id);return (c?.track??(c?[c.action]:[])).find(a=>a.type===type&&(!a.resourceId||a.resourceId===resourceId));};
 const boundDoors=(layout.doors??[]).flatMap(d=>{
  const action=authored(d.actorId,"open_door",d.id);
  return [{...d,spec:{...d.spec,actions:d.actions,action:action??{type:"open_door" as const,at:Infinity,duration:1}}}];
 });
 const boundPhones=(layout.phones??[]).map(p=>{
  return {...p,spec:{...p.spec,action:authored(p.actorId,"phone",p.id)}};
 });
 const actors=current.map(c=>{
  let a:CardAct={...c.action};
  // Gaze follows the live position of the intended partner rather than a
  // fixed screen coordinate. The two contact hands share the same anchor.
  const partner=find(a.partnerId);
  if(partner){
   const p=walkPosition(c.start,a,t),q=walkPosition(partner.start,partner.action,t);
   if(["talk","listen"].includes(a.type))a={...a,target:[q[0],q[1]+1.67*(partner.look.size??1),q[2]]};
   if(["handshake","give","receive"].includes(a.type)){
    const sa=c.look.size??1,sb=partner.look.size??1,k=sa/(sa+sb);
    const u=actionPhase(a,t).u;
    const shake=a.type==="handshake"?Math.sin(clamp((u-.34)/.38)*Math.PI*4)*.045*M.smooth(clamp((u-.30)/.10))*(1-M.smooth(clamp((u-.66)/.10))):0;
    a={...a,target:[p[0]+(q[0]-p[0])*k,(p[1]+q[1])/2+1.25*Math.min(sa,sb)+shake,p[2]+(q[2]-p[2])*k]};
   }
  }
  const fixture=(layout.mechanisms??[]).find(m=>m.id===a.resourceId);
  if(fixture&&a.type==="open_fixture")a={...a,target:handlePosition(fixture,t)};
  const door=boundDoors.find(d=>d.actorId===c.id&&(!a.resourceId||d.id===a.resourceId));
  if(door&&a.type==="open_door")a={...a,target:currentDoorTarget(door.spec,t)};
  const phone=boundPhones.find(p=>p.actorId===c.id&&(!a.resourceId||p.id===a.resourceId));
  if(phone&&a.type==="phone")a={...a,target:phoneReceiverAnchor(phone.spec),prop:"receiver"};
  const chair=(layout.chairs??[]).find(v=>v.actorId===c.id&&(!a.resourceId||v.id===a.resourceId));
  if(chair&&["sit","stand"].includes(a.type))a={...a,seatHeight:chair.spec.seatHeight??.49,target:chairSeat(chair.spec)};
  const object=(layout.objects??[]).find(o=>a.resourceId?o.id===a.resourceId:o.actorId===c.id);
  if(object&&a.type==="take")a={...a,target:a.target??object.grip??object.position,prop:object.kind};
  if(object&&a.type==="place")a={...a,target:a.target??a.placement,prop:object.kind};
  if(object&&a.type==="write")a={...a,target:object.grip??object.position,prop:"pen"};
  const vehicle=(layout.vehicles??[]).find(v=>v.occupants?.some(o=>o.actorId===c.id));
  const seat=vehicle?.occupants?.find(o=>o.actorId===c.id);
  if(vehicle&&seat){
   const state=occupantState(vehicle,seat,t);
   const size=c.look.size??1,boarding=["enter_vehicle","exit_vehicle"].includes(a.type);
   return {...c,start:state.pos,seated:state.seated,crouched:0,seatHeight:.40,look:{...c.look,size:lerp(size,Math.min(size,.66),state.scaleBlend)},shadow:!state.inside,action:boarding?{...a,target:state.handle,seatHeight:.40}:{type:"idle" as const,at:0,duration:.1}};
  }
  // Existing secondary actors observe the authored action without inventing new witnesses.
  let attentionTarget:Vec3|undefined;
  if(c.cinematicFear&&a.type==="idle"){
   const performer=current.find(o=>o.id!==c.id&&["talk","point","inspect","take","open_door","open_fixture","give"].includes(o.action.type)&&t>=o.action.at&&t<=o.action.at+o.action.duration);
   if(performer){const q=walkPosition(performer.start,performer.action,t);attentionTarget=[q[0],q[1]+1.55*(performer.look.size??1),q[2]];}
  }
  return {...c,action:a,attentionTarget};
 });
 return <>
  {(layout.vehicles??[]).map(v=><PeriodSedan key={v.id} spec={v} t={t}/>)}
  {(layout.desks??[]).map(d=><Desk key={d.id} spec={d.spec}/>)}
  {(layout.chairs??[]).map(c=><Chair key={c.id} spec={c.spec}/>)}
  {boundDoors.map(d=><HingedDoor key={d.id} spec={d.spec} t={t}/>)}
  {boundPhones.map(p=><PeriodPhone key={p.id} spec={p.spec} t={t}/>)}
  {(layout.objects??[]).map(o=>{const state=groundedState(o,cast,t);return state.visible?<GroundedProp key={o.id} kind={o.kind} position={state.position} t={t}/>:null;})}
  {actors.map(spec=><CardActor key={spec.id} spec={spec} frame={frame} fps={fps}/>)}
 </>;
};
