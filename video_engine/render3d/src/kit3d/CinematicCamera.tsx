// Source kit: continuous camera travel and independent focal-plane keys.
// ORYNAX adapter for the existing React Three Fiber/Remotion compositor.
// No extra render pass unless depth of field is explicitly requested.
import React,{useMemo} from "react";
import {useThree} from "@react-three/fiber";
import {editorialIndex} from "../EditorialCuts";
import {EffectComposer,DepthOfField} from "@react-three/postprocessing";
import * as THREE from "three";
import {CameraKey,CameraOptions,Vec3,M,clamp,camFromKeys,lerp3} from "./motion";
import {CardSpec,cardState} from "./CardActor";
import {VehicleSpec,vehicleState,occupantState} from "./Vehicle";

export type SubjectRef={kind:"point";position:Vec3}|{kind:"actor";id:string;offset?:Vec3}|{kind:"vehicle";id:string;offset?:Vec3};
export type FollowCue={at:number;duration:number;subject:SubjectRef;offset?:Vec3;weight?:number;release?:number;mode?:"look"|"track"};
export type FocusCue={at:number;duration:number;subject:SubjectRef;aperture?:number};
export type CameraDirection={follow?:FollowCue[];focus?:FocusCue[];creep?:number;kicks?:CameraOptions["kicks"];depthOfField?:boolean;continuous?:boolean};
const plus=(a:Vec3,b:Vec3):Vec3=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export function resolveSubject(ref:SubjectRef,t:number,cast:CardSpec[],vehicles:VehicleSpec[],fps:number):Vec3|undefined{
 if(ref.kind==="point")return ref.position;
 if(ref.kind==="vehicle"){
  const v=vehicles.find(v=>v.id===ref.id);
  return v?plus(vehicleState(v,t).pos,ref.offset??[0,1,0]):undefined;
 }
 const actor=cast.find(c=>c.id===ref.id);
 if(!actor)return undefined;
 const v=vehicles.find(v=>v.occupants?.some(o=>o.actorId===ref.id)),seat=v?.occupants?.find(o=>o.actorId===ref.id);
 const p=v&&seat?occupantState(v,seat,t).pos:cardState(actor,t*fps,fps).pos;
 return plus(p,ref.offset??[0,1.40*(actor.look.size??1),0]);
}
export function directedCamera(keys:CameraKey[],frame:number,fps:number,direction:CameraDirection={},cast:CardSpec[]=[],vehicles:VehicleSpec[]=[],editorial_cuts?:number[]){
 const t=frame/fps,c=camFromKeys(keys,frame,{creep:direction.creep??0,kicks:direction.kicks});
 // Explicit IDs only. No inferred targets, new objects or screen-space shortcuts.
 for(const cue of [...(direction.follow??[])].sort((a,b)=>a.at-b.at)){
  if(t<cue.at||t>cue.at+cue.duration)continue;
  const target=resolveSubject(cue.subject,t,cast,vehicles,fps);
  if(!target)continue;
  const dt=t-cue.at,release=Math.max(.05,Math.min(cue.release??.35,cue.duration/2));
  const blend=M.smooth(clamp(dt/release))*M.smooth(clamp((cue.duration-dt)/release))*clamp(cue.weight??1);
  const look=plus(target,cue.offset??[0,0,0]);
  if(cue.mode==="track"){
   const delta:Vec3=[look[0]-c.look[0],look[1]-c.look[1],look[2]-c.look[2]];
   c.pos=plus(c.pos,delta.map(v=>v*blend) as Vec3);
  }
  c.look=lerp3(c.look,look,blend);
 }
 let focus=c.focus??c.look,aperture=c.aperture??0;
 // Rack focus uses independent, authored timing and persists until the next cue.
 for(const cue of [...(direction.focus??[])].sort((a,b)=>a.at-b.at)){
  if(t<cue.at)continue;
  const target=resolveSubject(cue.subject,t,cast,vehicles,fps);
  if(!target)continue;
  const u=cue.at===0&&cue.duration<=.05?1:M.smooth(clamp((t-cue.at)/Math.max(.05,cue.duration)));
  focus=lerp3(focus,target,u);aperture=aperture+((cue.aperture??.5)-aperture)*u;
 }
 // Cut on the authored clock while the same actors keep moving in world time.
 // Change focal length (not actor coordinates) and preserve the tracked target.
 const shot=editorialIndex(frame,editorial_cuts)%4;
 const focal=[1,.91,1.04,.94][shot];
 if(!direction.continuous)c.fov=clamp(c.fov*focal,22,75);
 return {...c,focus,aperture:clamp(aperture,0,1)};
}
export type CinematicCameraProps={keys:CameraKey[];frame:number;fps:number;direction?:CameraDirection;cast?:CardSpec[];vehicles?:VehicleSpec[];editorial_cuts?:number[]};
export const CinematicCamera:React.FC<CinematicCameraProps>=({keys,frame,fps,direction,cast,vehicles,editorial_cuts})=>{
 const {camera}=useThree();const c=camera as THREE.PerspectiveCamera;
 const state=directedCamera(keys,frame,fps,direction,cast,vehicles,editorial_cuts);
 c.position.set(...state.pos);c.up.set(0,1,0);c.lookAt(...state.look);c.rotateZ(THREE.MathUtils.degToRad(state.roll??0));
 c.fov=state.fov;c.updateProjectionMatrix();c.updateMatrixWorld();
 return null;
};
export const CinematicLens:React.FC<CinematicCameraProps>=({keys,frame,fps,direction,cast,vehicles,editorial_cuts})=>{
 const state=directedCamera(keys,frame,fps,direction,cast,vehicles,editorial_cuts);
 const target=useMemo(()=>new THREE.Vector3(),[]);
 target.set(...state.focus);
 // Disabled by default, especially for low-cost production and documentary evidence.
 // DepthOfField uses actual scene depth, not a full-frame blur.
 if(!direction?.depthOfField)return null;
 return <EffectComposer multisampling={0}><DepthOfField target={target} focalLength={.025+.045*state.aperture} bokehScale={state.aperture*12.0} height={480}/></EffectComposer>;
};
