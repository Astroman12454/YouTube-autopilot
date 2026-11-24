// Moving dissolves and continuous camera-led reframing inspired by the
// supplied kit's shot timeline. Explicit opt-in composition: only overlaps
// two renderers during a requested short dissolve, otherwise a single scene.
import React from "react";
import {AbsoluteFill,Sequence,useCurrentFrame,useVideoConfig} from "remotion";
import {KitScene,KitSceneProps} from "./KitScene";
import {M,clamp,CameraKey,Vec3} from "./motion";

export type Shot={id:string;scene:KitSceneProps;transitionIn?:{kind:"cut"|"moving_dissolve";frames?:number}};
export type ShotSequenceProps={shots:Shot[]};
export function sequenceLayout(shots:Shot[],fps=30){
 let end=0;
 return shots.map((shot,i)=>{
  const frames=Math.max(1,Math.round(shot.scene.duration_s*fps));
  const prev=shots[i-1];
  const overlap=i&&shot.transitionIn?.kind==="moving_dissolve"?Math.max(0,Math.min(10,Math.round(shot.transitionIn.frames??8),Math.floor(frames/3),Math.floor(prev.scene.duration_s*fps/3))):0;
  const start=end-overlap;
  end=start+frames;
  return {...shot,start,frames,overlap};
 });
}
export const sequenceFrames=(shots:Shot[],fps=30)=>{const s=sequenceLayout(shots,fps),last=s[s.length-1];return last?last.start+last.frames:1;};
export const defaultShotSequence:ShotSequenceProps={shots:[{id:"archive",scene:{duration_s:5,set:"archive",cast:[]}}]};
const Layer:React.FC<{shot:ReturnType<typeof sequenceLayout>[number]}>=({shot})=>{
 const f=useCurrentFrame();
 const opacity=shot.overlap?M.smooth(clamp(f/shot.overlap)):1;
 return <AbsoluteFill style={{opacity}}><KitScene {...shot.scene}/></AbsoluteFill>;
};
export const ShotSequence:React.FC<ShotSequenceProps>=({shots})=>{
 const {fps}=useVideoConfig();
 return <AbsoluteFill style={{background:"#171717"}}>
  {sequenceLayout(shots,fps).map(shot=><Sequence key={shot.id} name={shot.id} from={shot.start} durationInFrames={shot.frames} layout="absolute-fill"><Layer shot={shot}/></Sequence>)}
 </AbsoluteFill>;
};

// A pull-back reveal or orbit is one shot, not a crossfade. The director
// supplies an unobstructed via point in the actual set's coordinate system.
export type Reframe={start:CameraKey;end:CameraKey;via?:Vec3[]};
export function continuousReframe(r:Reframe):CameraKey[]{
 return [{...r.start},{...r.end,ease:r.end.ease??"smooth",path:r.via??r.end.path}];
}
