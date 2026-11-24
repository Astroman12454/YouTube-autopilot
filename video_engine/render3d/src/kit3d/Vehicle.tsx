// Adapted from the supplied blender/parts/b_props.py make_car/tire and
// rounded box geometry (MIT, see LICENSE). ORYNAX world-space sedan rig.
// +Z is the front; distances are metres. No vehicle is inferred from text.
import React from "react";
import {RoundedBoxGeometry} from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {Vec3,M,clamp,lerp3} from "./motion";
import {useMemo,useEffect} from "react";
export type VehicleCue={at:number;duration:number};
export type VehicleDoor=VehicleCue&{side:-1|1;row?:"front"|"rear";closeAt?:number;closeDuration?:number};
export type VehicleSpec={id:string;position:Vec3;heading?:number;color?:string;roof?:string;
 style?:"period_sedan"|"finned_1950s";travel?:VehicleCue&{to:Vec3};
 door?:VehicleDoor;doors?:VehicleDoor[];
 headlights?:boolean;occupants?:OccupantSpec[]};
export type OccupantSpec={actorId:string;seat:"driver"|"passenger"|"rear_left"|"rear_right";enter?:VehicleCue;exit?:VehicleCue};
const W=1.9,L=4.7,R=.34;
export function vehicleState(s:VehicleSpec,t:number){
 const u=s.travel?M.smooth(clamp((t-s.travel.at)/Math.max(.01,s.travel.duration))):0;
 const to=s.travel?.to??s.position,pos=lerp3(s.position,to,u);
 const distance=Math.hypot(pos[0]-s.position[0],pos[2]-s.position[2]);
 const heading=s.heading??(s.travel?Math.atan2(to[0]-s.position[0],to[2]-s.position[2]):0);
 return {pos,heading,distance,doorAngle:doorOpening(s,t,s.door?.side??1,s.door?.row??"front")};
}
export function doorOpening(s:VehicleSpec,t:number,side:-1|1,row:"front"|"rear"){
 if(s.travel&&t>s.travel.at&&t<s.travel.at+s.travel.duration)return 0;
 const cues=(s.doors??(s.door?[s.door]:[])).filter(d=>d.side===side&&(d.row??"front")===row);
 let angle=0;
 for(const d of cues){let u=M.smooth(clamp((t-d.at)/Math.max(.01,d.duration)));if(d.closeAt!=null)u*=1-M.smooth(clamp((t-d.closeAt)/Math.max(.01,d.closeDuration??d.duration)));angle=Math.max(angle,u*Math.PI*.38);}
 return angle;
}
export function localToWorld(s:VehicleSpec,t:number,p:Vec3):Vec3{
 const v=vehicleState(s,t),c=Math.cos(v.heading),n=Math.sin(v.heading);
 return [v.pos[0]+p[0]*c+p[2]*n,v.pos[1]+p[1],v.pos[2]-p[0]*n+p[2]*c];
}
export const SEATS:Record<NonNullable<VehicleSpec["occupants"]>[number]["seat"],Vec3>={
 driver:[-.39,.31,.27],passenger:[.39,.31,.27],rear_left:[-.39,.31,-.72],rear_right:[.39,.31,-.72]
};
export const seatOrigin=(s:VehicleSpec,t:number,seat:keyof typeof SEATS)=>localToWorld(s,t,SEATS[seat]);
// Front-door boarding uses shared world coordinates. A scene must author
// the door and actor arrival; rear boarding is not silently substituted.
export function occupantState(s:VehicleSpec,o:OccupantSpec,t:number){
 const seat=SEATS[o.seat],side=seat[0]<0?-1:1;
 const outside:Vec3=[side*1.48,0,seat[2]-.08],threshold:Vec3=[side*.94,.12,seat[2]];
 const progress=(cue:VehicleCue)=>clamp((t-cue.at)/Math.max(.01,cue.duration));
 let u=o.enter?progress(o.enter):1;
 if(o.exit)u*=1-progress(o.exit);

 const q=M.smooth(clamp((u-.25)/.50)),entry=u<=.25?outside:q<.48?lerp3(outside,threshold,q/.48):lerp3(threshold,seat,(q-.48)/.52);
 const outsideTime=o.enter&&t<o.enter.at?o.enter.at:o.exit&&t>o.exit.at+o.exit.duration?o.exit.at+o.exit.duration:t;
 const pos=localToWorld(s,u<=.25?outsideTime:t,entry);
 const row=o.seat.startsWith("rear")?"rear":"front";
 const angle=-side*doorOpening(s,t,side,row);
 const hingeZ=row==="rear"?-.18:.78,handleZ=row==="rear"?-.72:-.73,handleX=side*.065;
 const handle=localToWorld(s,t,[side*.91+handleX*Math.cos(angle)+handleZ*Math.sin(angle),.79,hingeZ-handleX*Math.sin(angle)+handleZ*Math.cos(angle)]);
 return {pos,seated:M.smooth(clamp((u-.26)/.48)),inside:u>=.75,side,progress:u,scaleBlend:M.smooth(clamp((u-.25)/.50)),handle};
}

const Box:React.FC<{p:Vec3;size:Vec3;c:string;round?:number;metal?:boolean}>=({p,size,c,round=0,metal=false})=>{
 const [w,h,d]=size;
 const geo=useMemo(()=>round>0?new RoundedBoxGeometry(w,h,d,3,Math.min(round,w*.45,h*.45,d*.45)):null,[w,h,d,round]);
 useEffect(()=>()=>geo?.dispose(),[geo]);
 return <mesh position={p} castShadow receiveShadow>{geo?<primitive object={geo} attach="geometry"/>:<boxGeometry args={size}/>}
  <meshStandardMaterial color={c} metalness={metal?.65:0} roughness={metal?.31:.72}/></mesh>;
};
const chrome="#d7d9d5",black="#292725";
const Tire:React.FC<{p:Vec3;spin:number;white:boolean}>=({p,spin,white})=>
 <group position={p} rotation={[spin,0,0]}>
  <mesh rotation={[0,Math.PI/2,0]} castShadow><torusGeometry args={[R-.10,.10,12,28]}/><meshStandardMaterial color="#211e20" roughness={.86}/></mesh>
  {white&&<mesh position={[Math.sign(p[0])*.076,0,0]} rotation={[0,Math.PI/2,0]}><torusGeometry args={[R-.13,.033,8,28]}/><meshStandardMaterial color="#dedbd0"/></mesh>}
  <mesh rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.17,.17,.16,24]}/><meshStandardMaterial color={chrome} metalness={.68} roughness={.35}/></mesh>
  <Box p={[Math.sign(p[0])*.087,0,0]} size={[.015,.035,.19]} c="#776859"/>
 </group>;
export const PeriodSedan:React.FC<{spec:VehicleSpec;t:number}>=({spec:s,t})=>{
 const v=vehicleState(s,t),c=s.color??"#53645f",roof=s.roof??"#bcb5a3",fin=s.style==="finned_1950s";
 return <group position={v.pos} rotation={[0,v.heading,0]}>
  <Box p={[0,.34,0]} size={[W,.19,L]} c={black} round={.08}/>
  <Box p={[0,.63,1.57]} size={[W,.51,1.52]} c={c} round={.14}/>
  <Box p={[0,.63,-1.68]} size={[W,.51,1.30]} c={c} round={.14}/>
  <Box p={[0,.50,-.12]} size={[1.65,.16,1.92]} c={black}/>
  {[.27,-.72].map(z=><group key={z}>
    <Box p={[0,.71,z]} size={[1.46,.15,.49]} c="#8c7763" round={.05}/>
    <Box p={[0,.97,z-.25]} size={[1.46,.45,.10]} c="#8c7763" round={.04}/>
  </group>)}
  <Box p={[0,1.49,-.18]} size={[1.66,.13,1.93]} c={roof} round={.055}/>
  {[-1,1].map(d=><group key={d}>
    {[-1.08,.79].map(z=><Box key={z} p={[d*.78,1.17,z]} size={[.075,.61,.075]} c={roof}/>)}
    <group position={[d*.91,.62,-.18]} rotation={[0,-d*doorOpening(s,t,d as -1|1,"rear"),0]}>
      <Box p={[0,.02,-.45]} size={[.12,.50,.90]} c={c} round={.04}/>
      <Box p={[d*.065,.17,-.72]} size={[.035,.04,.15]} c={chrome} metal/>
      <Box p={[0,.38,-.85]} size={[.055,.48,.055]} c={roof}/>
      <Box p={[0,.63,-.44]} size={[.055,.05,.86]} c={roof}/>
    </group>
    <group position={[d*.91,.62,.78]} rotation={[0,-d*doorOpening(s,t,d as -1|1,"front"),0]}>
      <Box p={[0,0,-.46]} size={[.115,.51,.93]} c={c} round={.045}/>
      <Box p={[d*.065,.17,-.73]} size={[.035,.04,.15]} c={chrome} metal/>
      <Box p={[0,.38,-.86]} size={[.055,.48,.055]} c={roof}/>
      <Box p={[0,.63,-.45]} size={[.055,.05,.87]} c={roof}/>
    </group>
    <Box p={[d*.94,.55,1.50]} size={[.035,.075,1.30]} c={chrome} metal/>
    {fin&&<Box p={[d*.83,.94,-1.75]} size={[.16,.28,1.04]} c={c} round={.045}/>}
    <mesh position={[d*.65,.70,2.30]}><sphereGeometry args={[.10,16,12]}/><meshStandardMaterial color="#efe6cf" emissive={s.headlights?"#ffedb0":"#000000"} emissiveIntensity={s.headlights?1.1:0}/></mesh>
    <mesh position={[d*.76,.71,-2.30]}><sphereGeometry args={[.066,12,10]}/><meshStandardMaterial color="#9b3030"/></mesh>
    {[1.45,-1.45].map(z=><Tire key={z} p={[d*.86,R,z]} spin={v.distance/R} white={fin}/>)}
  </group>)}
  {[.84,-1.15].map(z=><mesh key={z} position={[0,1.19,z]}>
    <boxGeometry args={[1.48,.46,.025]}/><meshStandardMaterial color="#9fc1c6" transparent opacity={.18} roughness={.16} depthWrite={false}/>
  </mesh>)}
  {[-2.39,2.39].map(z=><Box key={z} p={[0,.43,z]} size={[1.97,.14,.15]} c={chrome} round={.05} metal/>)}
  <Box p={[0,.65,2.34]} size={[1.10,.23,.065]} c="#343534"/>
  {Array.from({length:5},(_,i)=><Box key={i} p={[0,.565+i*.042,2.38]} size={[1.06,.018,.04]} c={chrome} metal/>)}
 </group>;
};
