// The stage is the single owner of physical props and their action anchors.
// An authored scene supplies positions, IDs and bindings; no random objects.
import React from "react";
import {CardActor,CardSpec,activeSpec} from "./CardActor";
import {CardAct,PropKind} from "./actions";
import {Vec3} from "./motion";
import {VehicleSpec,PeriodSedan,occupantState} from "./Vehicle";
import {MechanismSpec,handlePosition} from "./Mechanism";
import {Chair,ChairSpec,Desk,DeskSpec,HingedDoor,DoorSpec,PeriodPhone,PhoneSpec,GroundedProp,currentDoorTarget,phoneReceiverAnchor,chairSeat} from "./StageProps";

type BoundDoor={id:string;actorId:string;spec:Omit<DoorSpec,"action">};
type BoundPhone={id:string;actorId:string;spec:Omit<PhoneSpec,"action">};
type BoundChair={id:string;actorId?:string;spec:ChairSpec};
type BoundObject={id:string;actorId?:string;kind:PropKind;position:Vec3;grip?:Vec3};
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
  return [{...d,spec:{...d.spec,action:action??{type:"open_door" as const,at:Infinity,duration:1}}}];
 });
 const boundPhones=(layout.phones??[]).map(p=>{
  return {...p,spec:{...p.spec,action:authored(p.actorId,"phone",p.id)}};
 });
 const actors=current.map(c=>{
  let a:CardAct={...c.action};
  const fixture=(layout.mechanisms??[]).find(m=>m.actorId===c.id&&m.id===a.resourceId);
  if(fixture&&a.type==="open_fixture")a={...a,target:handlePosition(fixture,t)};
  const door=boundDoors.find(d=>d.actorId===c.id&&(!a.resourceId||d.id===a.resourceId));
  if(door&&a.type==="open_door")a={...a,target:currentDoorTarget(door.spec,t)};
  const phone=boundPhones.find(p=>p.actorId===c.id&&(!a.resourceId||p.id===a.resourceId));
  if(phone&&a.type==="phone")a={...a,target:phoneReceiverAnchor(phone.spec),prop:"receiver"};
  const chair=(layout.chairs??[]).find(v=>v.actorId===c.id&&(!a.resourceId||v.id===a.resourceId));
  if(chair&&["sit","stand"].includes(a.type))a={...a,seatHeight:chair.spec.seatHeight??.49,target:chairSeat(chair.spec)};
  const object=(layout.objects??[]).find(o=>o.actorId===c.id&&(!a.resourceId||o.id===a.resourceId));
  if(object&&a.type==="take")a={...a,target:object.grip??object.position,prop:object.kind};
  if(object&&a.type==="write")a={...a,target:object.grip??object.position,prop:"pen"};
  const vehicle=(layout.vehicles??[]).find(v=>v.occupants?.some(o=>o.actorId===c.id));
  const seat=vehicle?.occupants?.find(o=>o.actorId===c.id);
  if(vehicle&&seat){
   const state=occupantState(vehicle,seat,t);
   return {...c,start:state.pos,seated:state.seated,look:{...c.look,size:Math.min(c.look.size??1,.66)},shadow:!state.inside,action:{type:"sit" as const,at:-1,duration:.5,seatHeight:.40}};
  }
  return {...c,action:a};
 });
 return <>
  {(layout.vehicles??[]).map(v=><PeriodSedan key={v.id} spec={v} t={t}/>)}
  {(layout.desks??[]).map(d=><Desk key={d.id} spec={d.spec}/>)}
  {(layout.chairs??[]).map(c=><Chair key={c.id} spec={c.spec}/>)}
  {boundDoors.map(d=><HingedDoor key={d.id} spec={d.spec} t={t}/>)}
  {boundPhones.map(p=><PeriodPhone key={p.id} spec={p.spec} t={t}/>)}
  {(layout.objects??[]).map(o=><GroundedProp key={o.id} kind={o.kind} position={o.position} action={authored(o.actorId,"take",o.id)} t={t}/>)}
  {actors.map(spec=><CardActor key={spec.id} spec={spec} frame={frame} fps={fps}/>)}
 </>;
};
