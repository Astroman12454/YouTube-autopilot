// Opt-in Remotion composition for the ORYNAX experimental world. All sets,
// actors and camera keys come from authored shot data; no paid generation.
import React from "react";
import {AbsoluteFill,useCurrentFrame,useVideoConfig} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {CameraKey} from "./motion";
import {CinematicCamera,CinematicLens,CameraDirection} from "./CinematicCamera";
import {Environment,SetKind} from "./Environment";
import {AuthoredSet,AuthoredSetSpec} from "./AuthoredSet";
import {InteractionStage,InteractionLayout} from "./InteractionStage";
import {CardSpec} from "./CardActor";
import {Lighting,LightMood,PracticalLight,LIGHT_PRESETS} from "./Lighting";
import {Atmosphere,AmbientSpec} from "./Atmosphere";
import {WorldInk} from "./WorldInk";
export type KitSceneProps={duration_s:number;set:SetKind|"authored";authored?:AuthoredSetSpec;cast:CardSpec[];layout?:InteractionLayout;camera?:CameraKey[];night?:boolean;inscription?:string;lightMood?:LightMood;practicals?:PracticalLight[];effects?:AmbientSpec[];direction?:CameraDirection;editorial_cuts?:number[];cinematicFear?:boolean};
export const defaultKitProps:KitSceneProps={duration_s:5,set:"archive",cast:[]};
export const KitScene:React.FC<KitSceneProps>=({set,authored,cast,layout,camera,night=false,inscription,lightMood,practicals,effects,direction,editorial_cuts,cinematicFear=false})=>{
 const frame=useCurrentFrame(),{fps,width,height,durationInFrames}=useVideoConfig();
 const wall=set==="brick_wall",outside=Boolean(authored?.exterior);
 const keys=camera?.length?camera:[{f:0,pos:[0,2.5,wall?8.5:outside?14:9.8],look:[0,1.7,-.8],fov:wall?44:47},{f:Math.max(1,durationInFrames-1),pos:[.24,2.45,wall?8.1:outside?13.5:9.2],look:[0,1.7,-.8],fov:wall?44:47}] as CameraKey[];
 const mood=lightMood??(night?"night":set==="street"||wall||outside?"day":"interior");
 const preset=LIGHT_PRESETS[mood],sky=preset.fog;
 const litCast=cast.map(c=>({...c,tint:c.tint??(cinematicFear?"#ffffff":preset.tint)}));
 return <AbsoluteFill style={{background:sky}}>
  <ThreeCanvas width={width} height={height} shadows gl={{antialias:true}}>
   <CinematicCamera keys={keys} frame={frame} fps={fps} direction={direction} cast={litCast} vehicles={layout?.vehicles} editorial_cuts={editorial_cuts}/>
   <Lighting mood={mood} t={frame/fps} practicals={practicals} cinematicFear={cinematicFear}/>
   <WorldInk enabled={cinematicFear} frame={frame}>
    {set==="authored"?(authored&&<AuthoredSet spec={authored} t={frame/fps} cinematicFear={cinematicFear}/>):<Environment kind={set} night={night} inscription={inscription}/>}
    <InteractionStage cast={litCast} layout={layout} frame={frame} fps={fps}/>
   </WorldInk>
   <Atmosphere effects={effects} t={frame/fps}/>
   <CinematicLens keys={keys} frame={frame} fps={fps} direction={direction} cast={litCast} vehicles={layout?.vehicles} editorial_cuts={editorial_cuts}/>
  </ThreeCanvas>
  <AbsoluteFill style={{pointerEvents:"none",background:`radial-gradient(ellipse at center,transparent 55%,rgba(22,22,18,${preset.vignette}) 100%)`}}/>
 </AbsoluteFill>;
};
