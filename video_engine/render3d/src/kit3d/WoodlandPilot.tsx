// ORYNAX original experimental 2.5D scene using the supplied kit's motion and paint helpers.
// No reference imagery, historical likenesses, narration provider, or publishing integration.
import React,{useMemo,useEffect} from "react";
import {AbsoluteFill,useCurrentFrame,useVideoConfig} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import * as THREE from "three";
import {CameraKey,Vec3} from "./motion";
import {CinematicCamera,CinematicLens,CameraDirection} from "./CinematicCamera";
import {WorldInk} from "./WorldInk";
import {CardSpec} from "./CardActor";
import {InteractionStage} from "./InteractionStage";
import {Lighting,LIGHT_PRESETS} from "./Lighting";
import {Atmosphere} from "./Atmosphere";
import {rng,tex,beam,mossy,grass,woodlandSoil} from "./paint";

export type WoodlandPilotProps={duration_s:number;mode:"approach"|"discovery"|"tree";cast?:CardSpec[];camera?:CameraKey[];editorial_cuts?:number[];direction?:CameraDirection;cinematicFear?:boolean};
const BarkTree:React.FC<{x:number;z:number;scale:number;seed:number}>=({x,z,scale,seed})=>{
 const random=useMemo(()=>rng(seed),[seed]);
 const crown=useMemo(()=>Array.from({length:6},()=>[(random()-.5)*1.9,3.2+random()*1.5,(random()-.5)*1.4,.8+random()*.45] as const),[seed]);
 return <group position={[x,0,z]} scale={scale}>
  <mesh position={[0,1.8,0]} castShadow receiveShadow><cylinderGeometry args={[.15,.29,3.6,7]}/><meshToonMaterial color="#68513b"/></mesh>
  {crown.map(([a,b,c,s],i)=><mesh key={i} position={[a,b,c]} scale={[s,s*.78,s]} castShadow><icosahedronGeometry args={[1,1]}/><meshToonMaterial color={["#465e3a","#597044","#3b5034"][i%3]}/></mesh>)}
 </group>;
};
const HollowTree:React.FC=()=>{
 const {geometry,material,inner}=useMemo(()=>{
  // Actual extruded trunk with irregular THROUGH opening; dark inner bark sits
  // behind the opening. No door, transparent panel or overlay.
  const s=new THREE.Shape();
  s.moveTo(-1.03,0);s.bezierCurveTo(-.60,.32,-.48,.72,-.58,1.25);
  s.bezierCurveTo(-.75,2.3,-.36,3.4,-1.25,4.3);
  s.lineTo(-.96,4.55);s.lineTo(-.20,3.62);s.lineTo(-.13,5.2);
  s.lineTo(.23,5.1);s.lineTo(.36,3.54);s.lineTo(1.10,4.62);
  s.lineTo(1.37,4.38);s.bezierCurveTo(.48,3.12,.72,1.9,.57,1.05);
  s.quadraticCurveTo(.53,.33,1.03,0);s.lineTo(.31,.13);s.lineTo(-.19,.03);s.closePath();
  const h=new THREE.Path();
  h.moveTo(-.16,.88);h.bezierCurveTo(-.44,1.06,-.39,1.67,-.27,1.98);
  h.bezierCurveTo(-.17,2.26,.03,2.45,.18,2.19);
  h.bezierCurveTo(.37,1.94,.38,1.42,.23,1.08);
  h.quadraticCurveTo(.08,.80,-.16,.88);h.closePath();s.holes.push(h);
  const geometry=new THREE.ExtrudeGeometry(s,{depth:.60,bevelEnabled:true,bevelSize:.045,bevelThickness:.055,bevelSegments:2,curveSegments:20});
  const material=new THREE.MeshToonMaterial({map:tex(mossy(beam(41,[30,33,35]),42,.55),.8,.40),color:"#c3a47c"});
  const inner=new THREE.MeshToonMaterial({color:"#1d1915"});
  return {geometry,material,inner};
 },[]);
 useEffect(()=>()=>{geometry.dispose();material.map?.dispose();material.dispose();inner.dispose();},[geometry,material,inner]);
 return <group position={[2.15,0,-.9]}>
  <mesh geometry={geometry} material={material} castShadow receiveShadow/>
  <mesh position={[0,1.61,-.14]} material={inner}><boxGeometry args={[.95,1.7,.22]}/></mesh>
  {[-1,1].map((d,i)=><mesh key={d} position={[d*.61,.16,.28]} rotation={[0,0,d*.35]} castShadow receiveShadow><coneGeometry args={[.19,.95,6]}/><meshToonMaterial color="#6d5136"/></mesh>)}
  {Array.from({length:9},(_,i)=><mesh key={i} position={[Math.sin(i*2.3)*1.25,4.3+(i%3)*.51,Math.cos(i*2.3)*.63]} scale={[1.1,.86,1.0]} castShadow><icosahedronGeometry args={[1,1]}/><meshToonMaterial color={["#405b36","#536c3e","#304932"][i%3]}/></mesh>)}
 </group>;
};
const Ground:React.FC=()=>{
 const soil=useMemo(()=>tex(woodlandSoil(78),10,10),[]);
 const verge=useMemo(()=>tex(grass(79),12,12),[]);
 useEffect(()=>()=>{soil.dispose();verge.dispose();},[soil,verge]);
 const litter=useMemo(()=>{const r=rng(91);return Array.from({length:100},()=>[(r()-.5)*14,(r()-.65)*12,r()*.04+.02,r()*Math.PI] as const);},[]);
 return <>
 <mesh rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[80,80]}/><meshToonMaterial map={verge} color="#7e8666"/></mesh>
 <mesh position={[0,.009,0]} rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[10,5.5]}/><meshToonMaterial map={soil}/></mesh>
 {litter.map(([x,z,s,rot],i)=><mesh key={i} position={[x,.015,z]} rotation={[-Math.PI/2,0,rot]} scale={[s*2,s,1]}><circleGeometry args={[1,5]}/><meshBasicMaterial color={["#96784b","#394e32","#766342"][i%3]}/></mesh>)}
 </>;
};
// Independent stable cast IDs, explicit world destinations and one shared
// discovery target. The director chooses the cue; CardActor executes it.
const coats=["#646b50","#6c5140","#475d64","#887044"];
const makeCast=(mode:WoodlandPilotProps["mode"]):CardSpec[]=>[0,1,2,3].map(i=>{
 const z=.35+(i%2)*.32;
 const start:Vec3=[(mode==="approach"?-3.15:-2.10)+i*1.05,0,z];
 return {id:"woodland_boy_"+(i+1),seed:17+i*7,start,
  look:{coat:coats[i],hair:["#59412f","#382c23","#645039","#453525"][i],hat:i===1?"flatcap":"none",size:[.94,.91,1,.96][i],outfit:i===0?"suit":"coat"},
  expressions:mode==="discovery"?[{at:1.37+(3-i)*.17,duration:.35,expression:i===3?"shock":"think"}]:[],
  action:mode==="approach"?{type:"walk",at:.65+i*.10,duration:2.05,to:[start[0]+1.05,0,z]}:
  {type:i===3?"point":"look",at:1.25+(3-i)*.17,duration:.72,target:[2.15,1.66,-.25]}};
});
// Curved approaches stay in the clear foreground lane; discovery reframes
// towards the cavity after the group has noticed it, keeping all four in view.
function woodlandCamera(mode:WoodlandPilotProps["mode"],last:number):CameraKey[]{
 if(mode==="tree")return [{f:0,pos:[1.7,2.1,6.9],look:[2.15,1.66,-.25],fov:39},{f:last,pos:[2.55,1.86,6.05],path:[[2.1,2.02,6.55]],look:[2.15,1.66,-.25],fov:36}];
 if(mode==="approach")return [{f:0,pos:[-.7,3.5,14.9],look:[-.4,1.7,.1],fov:44},{f:last,pos:[.40,3.45,14.3],path:[[0,3.49,14.6]],look:[.1,1.7,.1],fov:44}];
 return [{f:0,pos:[-.25,3.65,15.3],look:[.05,1.95,0],fov:44},{f:last,pos:[.55,3.48,14.65],path:[[.16,3.60,15.0]],look:[.28,1.88,0],fov:44}];
}
const woodlandDirection:CameraDirection={creep:.0004,depthOfField:false};
export const WoodlandPilot:React.FC<WoodlandPilotProps>=({mode,duration_s,cast:authoredCast,camera,editorial_cuts,direction,cinematicFear=false})=>{
 const frame=useCurrentFrame(),{width,height,durationInFrames,fps}=useVideoConfig();
 const cast=useMemo(()=>(authoredCast??makeCast(mode)).map(c=>({...c,tint:cinematicFear?"#ffffff":LIGHT_PRESETS.overcast.tint,cinematicFear})),[mode,authoredCast,cinematicFear]);
 const grove=useMemo(()=>{const r=rng(119);return Array.from({length:36},(_,i)=>({x:(r()-.5)*23,z:-3-r()*18,scale:.6+r()*.8,seed:123+i}));},[]);
 return <AbsoluteFill style={{background:"#a4afa0"}}>
  <ThreeCanvas width={width} height={height} shadows gl={{antialias:true}}>
   <CinematicCamera keys={camera?.length?camera:woodlandCamera(mode,Math.max(1,durationInFrames-1))} frame={frame} fps={fps} direction={direction??woodlandDirection} cast={cast} editorial_cuts={editorial_cuts}/>
   <Lighting mood="overcast" focus={[0,0,-2]} extent={12} t={frame/fps} cinematicFear={cinematicFear}/>
   <WorldInk enabled={cinematicFear} frame={frame}>
    <Ground/>{grove.map((a,i)=><BarkTree key={i} {...a}/>)}
    {mode!=="approach"&&<HollowTree/>}
    {mode!=="tree"&&<InteractionStage cast={cast} frame={frame} fps={fps}/>}
   </WorldInk>
   <Atmosphere effects={[{kind:"leaves",origin:[0,2,-2],size:[11,4,6],density:.22,seed:73,physical:cinematicFear}]} t={frame/fps}/>
   {cinematicFear&&mode==="tree"&&direction?.depthOfField&&<CinematicLens keys={camera?.length?camera:woodlandCamera(mode,Math.max(1,durationInFrames-1))} frame={frame} fps={fps} direction={direction} cast={cast} editorial_cuts={editorial_cuts}/>}
  </ThreeCanvas>
  <AbsoluteFill style={{pointerEvents:"none",background:"radial-gradient(ellipse at center, transparent 55%, rgba(12,19,12,.30) 100%)"}}/>
 </AbsoluteFill>;
};
