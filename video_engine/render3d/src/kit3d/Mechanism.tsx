// Shared hinges and slider coordinates for original ORYNAX furniture.
import React from "react";
import {Vec3,M,clamp} from "./motion";
import {CardAct} from "./actions";
export type MechanismKind="window"|"shutter_window"|"filing_cabinet"|"rustic_chest";
export type MechanismSpec={id:string;kind:MechanismKind;position:Vec3;scale?:number;actorId?:string;action?:CardAct;actions?:CardAct[];initialOpen?:boolean};
export function opening(s:MechanismSpec,t:number){
 let value=s.initialOpen?1:0;
 for(const a of [...(s.actions??(s.action?[s.action]:[]))].sort((a,b)=>a.at-b.at)){
  if(t<a.at)break;
  const u=M.smooth(clamp(((t-a.at)/Math.max(.01,a.duration)-.28)/.55));
  value+=(Number(!a.closing)-value)*u;
 }
 return value;
}
export function handlePosition(s:MechanismSpec,t:number):Vec3{
 const u=opening(s,t),a=u*Math.PI*.37,k=s.kind;
 let local:Vec3=k==="filing_cabinet"?[0,1.18,.282+.34*u]:k==="rustic_chest"?[0,.48+.02*Math.cos(a)+.50*Math.sin(a),-.26+.50*Math.cos(a)-.02*Math.sin(a)]:[-.57+1.08*Math.cos(a)-.025*Math.sin(a),0,.09+1.08*Math.sin(a)+.025*Math.cos(a)];
 const p=s.position,scale=s.scale??1;
 return [p[0]+local[0]*scale,p[1]+local[1]*scale,p[2]+local[2]*scale];
}
const B:React.FC<{p:Vec3;d:Vec3;c:string}>=({p,d,c})=><mesh position={p} castShadow receiveShadow><boxGeometry args={d}/><meshToonMaterial color={c}/></mesh>;
const wood="#795d41",edge="#594735";
export const Mechanism:React.FC<{spec:MechanismSpec;t:number}>=({spec:s,t})=>{
 const u=opening(s,t),a=u*Math.PI*.37,k=s.kind;
 return <group position={s.position} scale={s.scale??1}>
 {k==="filing_cabinet"?<>
 <B p={[0,.68,-.225]} d={[.65,1.36,.04]} c="#777e76"/>
 {[-1,1].map(x=><B key={x} p={[x*.31,.68,0]} d={[.04,1.36,.48]} c="#777e76"/>)}
 {[.02,1.34].map(y=><B key={y} p={[0,y,0]} d={[.65,.04,.48]} c="#777e76"/>)}
 {Array.from({length:4},(_,i)=><group key={i} position={[0,.18+i*.33,i===3?.34*u:0]}>
  <B p={[0,-.125,0]} d={[.55,.035,.42]} c="#686e66"/>
  {[-1,1].map(x=><B key={x} p={[x*.26,0,0]} d={[.03,.23,.41]} c="#83877e"/>)}
  <B p={[0,0,-.19]} d={[.55,.23,.035]} c="#83877e"/>
  <B p={[0,0,.248]} d={[.59,.29,.035]} c="#92978d"/>
  <B p={[0,.01,.282]} d={[.18,.038,.055]} c="#434845"/>
  <B p={[0,.09,.271]} d={[.16,.055,.01]} c="#d5cbb4"/>
 </group>)}
 </>:k==="rustic_chest"?<>
 <B p={[0,.04,0]} d={[.90,.08,.52]} c={wood}/>
 {[-1,1].map(x=><B key={x} p={[x*.42,.25,0]} d={[.06,.42,.52]} c={wood}/>)}
 {[-1,1].map(z=><B key={z} p={[0,.25,z*.235]} d={[.90,.42,.05]} c={wood}/>)}
 <group position={[0,.48,-.26]} rotation={[-a,0,0]}>
  <B p={[0,0,.26]} d={[.94,.065,.56]} c={edge}/>
  <B p={[0,.02,.50]} d={[.12,.045,.04]} c="#ba9c62"/>
 </group>
 </>:<>
 {[-.615,.615].map(x=><B key={x} p={[x,0,0]} d={[.09,1.52,.09]} c={edge}/>)}
 {[-.715,.715].map(y=><B key={y} p={[0,y,0]} d={[1.14,.09,.09]} c={edge}/>)}
 <group position={[-.57,0,.09]} rotation={[0,-a,0]}>
  <B p={[.57,0,0]} d={[1.14,1.34,.035]} c={k==="shutter_window"?"#9b927e":"#a1b8ba"}/>
  {[-.64,.64].map(y=><B key={y} p={[.57,y,.029]} d={[1.14,.06,.04]} c={wood}/>)}
  {[.025,.57,1.115].map(x=><B key={x} p={[x,0,.029]} d={[.05,1.34,.04]} c={wood}/>)}
  <B p={[.57,0,.029]} d={[1.14,.045,.04]} c={wood}/>
  <B p={[1.08,0,.025]} d={[.08,.035,.045]} c="#c9b38b"/>
 </group>
 <B p={[0,-.78,.12]} d={[1.45,.10,.30]} c={wood}/>
 </>}
 </group>;
};
