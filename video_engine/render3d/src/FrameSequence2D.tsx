/** Frame-exact bridge for Motion Canvas and DragonBones authored 2D exports.
 * The upstream tools export PNG/WebP/JPEG frames. ORYNAX owns sound, grade and MP4 assembly.
 */
import React from "react";
import {AbsoluteFill,Img,staticFile,useCurrentFrame,useVideoConfig} from "remotion";
import {GradeOverlay} from "./Grade";
import {HookTitle} from "./HookTitle";
import {editorialScale} from "./EditorialCuts";

export type FrameSequence2DProps={
  duration_s:number;editorial_cuts?:number[];frames:string[];source_fps:number;
  source:"motion-canvas"|"dragonbones";mood?:string;hook?:boolean;hook_text?:string|null
};
export const FrameSequence2D:React.FC<FrameSequence2DProps>=({frames,source_fps,mood,hook,hook_text,editorial_cuts})=>{
  const frame=useCurrentFrame(),{fps}=useVideoConfig();
  const index=Math.min(frames.length-1,Math.max(0,Math.floor(frame*source_fps/fps)));
  if(!frames.length)return <AbsoluteFill style={{background:"#111"}}/>;
  return <AbsoluteFill style={{background:"#111",overflow:"hidden"}}>
    <Img src={staticFile(frames[index])} style={{width:"100%",height:"100%",objectFit:"cover",transform:`scale(${editorialScale(frame,editorial_cuts,.45)})`}}/>
    <GradeOverlay mood={mood} strength={0.5}/>
    <HookTitle text={hook?hook_text:null}/>
  </AbsoluteFill>;
};
