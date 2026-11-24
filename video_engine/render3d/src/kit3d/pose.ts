// Deterministic two-bone articulated pose solver for ORYNAX card actors.
// Every limb has fixed upper/lower lengths, even while blending gestures.
import {clamp,lerp} from "./motion";
export type Point2=[number,number];
export type Limb=[Point2,Point2,Point2];
export function solveLimb(root:Point2,goal:Point2,upper:number,lower:number,bend:number):Limb{
 const dx=goal[0]-root[0],dy=goal[1]-root[1],raw=Math.hypot(dx,dy);
 const length=clamp(raw,Math.abs(upper-lower)+.01,upper+lower-.01);
 const ux=raw>1e-6?dx/raw:0,uy=raw>1e-6?dy/raw:1;
 const along=(upper*upper-lower*lower+length*length)/(2*length);
 const perpendicular=Math.sqrt(Math.max(0,upper*upper-along*along))*(bend<0?-1:1);
 return [root,[root[0]+ux*along-uy*perpendicular,root[1]+uy*along+ux*perpendicular],[root[0]+ux*length,root[1]+uy*length]];
}
export function blendGoal(a:Point2,b:Point2,w:number):Point2{return [lerp(a[0],b[0],w),lerp(a[1],b[1],w)];}
// A physical carry pose holds the object beside the torso. The free arm
// remains available for gestures; both ends ease to a shared handoff point.
export function carryGoal(side:number,bob:number):Point2{return [side*50,-230-bob];}
export function transferGoal(side:number,bob:number,contact:Point2,u:number,receiving:boolean):Point2{
 const w=u<=.31?clamp(u/.31):u<=.72?1:clamp((1-u)/.28);
 const ease=w*w*(3-2*w);
 const idle:Point2=[side*49,-220-bob],carry=carryGoal(side,bob);
 const rest=receiving?(u<.5?idle:carry):(u<.5?carry:idle);
 return blendGoal(rest,contact,ease);
}
