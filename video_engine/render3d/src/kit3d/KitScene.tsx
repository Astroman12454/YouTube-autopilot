// Opt-in Remotion composition for the ORYNAX experimental world. All sets,
// actors and camera keys come from authored shot data; no paid generation.
import React from "react";
import {AbsoluteFill,useCurrentFrame,useVideoConfig} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {camFromKeys,CameraKey} from "./motion";
import {Environment,SetKind} from "./Environment";
import {InteractionStage,InteractionLayout} from "./InteractionStage";
import {CardSpec} from "./CardActor";
export type KitSceneProps={duration_s:number;set:SetKind;cast:CardSpec[];layout?:InteractionLayout;camera?:CameraKey[];night?:boolean;inscription?:string};
export const defaultKitProps:KitSceneProps={duration_s:5,set:"archive",cast:[]};
const Camera:React.FC<{keys:CameraKey[];frame:number}>=({keys,frame})=>{
 const {camera}=useThree();const c=camera as THREE.PerspectiveCamera,k=camFromKeys(keys,frame);
 c.position.set(...k.pos);c.lookAt(...k.look);c.fov=k.fov;c.updateProjectionMatrix();return null;
};
export const KitScene:React.FC<KitSceneProps>=({set,cast,layout,camera,night=false,inscription})=>{
 const frame=useCurrentFrame(),{fps,width,height,durationInFrames}=useVideoConfig();
 const wall=set==="brick_wall";
 const keys=camera?.length?camera:[{f:0,pos:[0,2.5,wall?8.5:9.8],look:[0,1.7,-.8],fov:wall?44:47},{f:Math.max(1,durationInFrames-1),pos:[.24,2.45,wall?8.1:9.2],look:[0,1.7,-.8],fov:wall?44:47}] as CameraKey[];
 const sky=night?"#202b36":set==="street"?"#b7c7cd":"#9f998b";
 return <AbsoluteFill style={{background:sky}}>
  <ThreeCanvas width={width} height={height} shadows gl={{antialias:true}}>
   <color attach="background" args={[sky]}/>
   <fog attach="fog" args={[sky,night?10:18,night?26:45]}/>
   <Camera keys={keys} frame={frame}/>
   <hemisphereLight args={[night?"#9aafd5":"#e4e8df","#655444",night?.7:1.55]}/>
   <directionalLight position={[-4,7,5]} color={night?"#adc7ef":"#fff1d8"} intensity={night?.65:1.7} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024}/>
   <Environment kind={set} night={night} inscription={inscription}/>
   <InteractionStage cast={cast} layout={layout} frame={frame} fps={fps}/>
  </ThreeCanvas>
  <AbsoluteFill style={{pointerEvents:"none",background:"radial-gradient(ellipse at center,transparent 55%,rgba(22,22,18,.24) 100%)"}}/>
 </AbsoluteFill>;
};
