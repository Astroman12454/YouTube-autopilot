// Reusable world-space interaction props. The same anchors drive the
// geometry and character actions; no automatically invented doors.
import React from "react";
import {Vec3} from "./motion";
import {CardAct,PropKind,doorAngle,doorHandle,actionPhase} from "./actions";

const wood="#78563b",dark="#42372d",metal="#a79775";
const Block:React.FC<{position:Vec3;size:Vec3;color:string}>=({position,size,color})=><mesh position={position} castShadow receiveShadow><boxGeometry args={size}/><meshToonMaterial color={color}/></mesh>;

export type DoorSpec={hinge:Vec3;width:number;height:number;handleHeight:number;action:CardAct;actions?:CardAct[];initialOpen?:boolean;color?:string};
export function boundDoorAngle(s:DoorSpec,t:number){
 let angle=s.initialOpen?-Math.PI/2:0;
 for(const a of [...(s.actions??[s.action])].sort((a,b)=>a.at-b.at)){
  if(t<a.at)break;
  angle=doorAngle(a,t);
 }
 return angle;
}
export function currentDoorTarget(s:DoorSpec,t:number):Vec3{
 return doorHandle(s.hinge,s.width-.10,s.handleHeight,boundDoorAngle(s,t));
}
export const HingedDoor:React.FC<{spec:DoorSpec;t:number}>=({spec:s,t})=>{
 const a=boundDoorAngle(s,t),c=s.color??wood;
 return <group position={s.hinge}>
  <Block position={[-.07,s.height/2,0]} size={[.14,s.height+.13,.20]} color={dark}/>
  <Block position={[s.width+.07,s.height/2,0]} size={[.14,s.height+.13,.20]} color={dark}/>
  <Block position={[s.width/2,s.height+.065,0]} size={[s.width+.28,.13,.20]} color={dark}/>
  <group rotation={[0,a,0]}>
   <Block position={[s.width/2,s.height/2,0]} size={[s.width,s.height,.085]} color={c}/>
   <Block position={[s.width*.5,s.height*.69,.052]} size={[s.width*.73,s.height*.37,.035]} color="#957052"/>
   <Block position={[s.width*.5,s.height*.28,.052]} size={[s.width*.73,s.height*.29,.035]} color="#957052"/>
   <mesh position={[s.width-.10,s.handleHeight,0]}><sphereGeometry args={[.038,12,10]}/><meshStandardMaterial color={metal} metalness={.55} roughness={.44}/></mesh>
   <Block position={[s.width-.10,s.handleHeight,.07]} size={[.13,.026,.04]} color={metal}/>
  </group>
 </group>;
};

export type DeskSpec={position:Vec3;width?:number;depth?:number;height?:number};
export const desktop=(s:DeskSpec,x=0,z=0):Vec3=>[s.position[0]+x,s.position[1]+(s.height??.80),s.position[2]+z];
export const Desk:React.FC<{spec:DeskSpec}>=({spec:s})=>{
 const w=s.width??1.6,d=s.depth??.75,h=s.height??.8;
 return <group position={s.position}>
  <Block position={[0,h-.04,0]} size={[w,.08,d]} color={wood}/>
  {[-1,1].flatMap(x=>[-1,1].map(z=><Block key={x+":"+z} position={[x*(w/2-.07),(h-.08)/2,z*(d/2-.07)]} size={[.10,h-.08,.10]} color={dark}/>))}
  <Block position={[0,h-.15,-d/2+.05]} size={[w-.17,.18,.09]} color={wood}/>
 </group>;
};

export type ChairSpec={position:Vec3;seatHeight?:number;rotation?:number};
export const chairSeat=(s:ChairSpec):Vec3=>[s.position[0],s.position[1]+(s.seatHeight??.49),s.position[2]];
export const Chair:React.FC<{spec:ChairSpec}>=({spec:s})=>{
 const h=s.seatHeight??.49;
 return <group position={s.position} rotation={[0,s.rotation??0,0]}>
  <Block position={[0,h-.04,0]} size={[.53,.08,.52]} color={wood}/>
  {[-1,1].flatMap(x=>[-1,1].map(z=><Block key={x+":"+z} position={[x*.20,(h-.08)/2,z*.20]} size={[.075,h-.08,.075]} color={dark}/>))}
  <Block position={[0,h+.26,-.23]} size={[.53,.44,.075]} color={wood}/>
 </group>;
};

export type PhoneSpec={position:Vec3;action?:CardAct};
export const phoneReceiverAnchor=(s:PhoneSpec):Vec3=>[s.position[0],s.position[1]+.17,s.position[2]];
export const PeriodPhone:React.FC<{spec:PhoneSpec;t:number}>=({spec:s,t})=>{
 const lifted=s.action&&actionPhase(s.action,t).held;
 return <group position={s.position}>
  <Block position={[0,.065,0]} size={[.35,.13,.26]} color="#262827"/>
  <mesh position={[0,.139,.045]} rotation={[-Math.PI/2,0,0]}><cylinderGeometry args={[.087,.087,.018,24]}/><meshStandardMaterial color="#beb7a8" roughness={.6}/></mesh>
  {Array.from({length:10},(_,i)=><mesh key={i} position={[Math.cos(i*Math.PI/5)*.062,.151,.045+Math.sin(i*Math.PI/5)*.062]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.012,10]}/><meshBasicMaterial color="#252726"/></mesh>)}
  {!lifted&&<group position={[0,.17,0]}><Block position={[0,0,0]} size={[.27,.047,.055]} color="#202221"/>{[-1,1].map(d=><Block key={d} position={[d*.125,0,0]} size={[.075,.06,.105]} color="#202221"/>)}</group>}
 </group>;
};

export const GroundedProp:React.FC<{kind:PropKind;position:Vec3;action?:CardAct;t:number}>=({kind,position,action,t})=>{
 if(action&&actionPhase(action,t).held&&["take","phone"].includes(action.type))return null;
 if(kind==="cup")return <group position={position}><mesh position={[0,.062,0]} castShadow><cylinderGeometry args={[.045,.041,.124,18]}/><meshToonMaterial color="#e2d6bf"/></mesh></group>;
 const isCase=kind==="briefcase",book=kind==="book";
 const size:Vec3=isCase?[.32,.08,.24]:book?[.22,.036,.16]:kind==="pen"?[.013,.013,.14]:[.25,.006,.17];
 return <group position={position}><Block position={[0,size[1]/2,0]} size={size} color={isCase?"#6b4932":book?"#7b5840":kind==="pen"?"#302d29":"#e7ddc5"}/></group>;
};
