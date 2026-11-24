// ORYNAX 2.5D card rig. Adapted pose interpolation, gaze, blink and idle
// concepts from the supplied MIT character/motion kit; original ORYNAX art.
// A common foot origin and world-space targets serve any authored 3D set.
import React,{useMemo,useEffect} from "react";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {M,clamp,lerp,idle,blinkAt,Vec3} from "./motion";

type Pt=[number,number];
type Arm=[Pt,Pt,Pt];
export type CardLook={coat:string;hair:string;hat?:"flatcap"|"none";trousers?:string;size?:number};
export type CardAct={type:"idle"|"walk"|"point"|"look"|"read";at:number;duration:number;to?:Vec3;target?:Vec3};
export type CardSpec={id:string;seed:number;start:Vec3;look:CardLook;action:CardAct};
const W=384,H=768,BASE=748,PIX=240,LINE="#2c2722";
const mix=(a:Pt,b:Pt,k:number):Pt=>[lerp(a[0],b[0],k),lerp(a[1],b[1],k)];
const armMix=(a:Arm,b:Arm,k:number):Arm=>[mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)];
const limb=(g:CanvasRenderingContext2D,p:Arm,color:string,width:number)=>{
 g.beginPath();g.moveTo(...p[0]);g.quadraticCurveTo(...p[1],...p[2]);g.lineWidth=width;g.strokeStyle=color;g.stroke();
};
const ellipse=(g:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,c:string,outline=0)=>{
 g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=c;g.fill();if(outline){g.lineWidth=outline;g.strokeStyle=LINE;g.stroke();}
};
function draw(g:CanvasRenderingContext2D,s:CardSpec,frame:number,distance:number,walkWeight:number,gesture:number,gaze:Pt){
 const size=s.look.size??1,life=idle(frame,s.seed),bl=blinkAt(frame,s.seed);
 g.clearRect(0,0,W,H);g.save();g.translate(W/2,BASE);g.scale(size,size);g.lineCap="round";g.lineJoin="round";
 // The step cycle follows ACTUAL world travel. Each stance foot moves
 // backwards in card space while the body advances; no gait while stationary.
 const step=.42,cycle=distance/(2*step),bob=life.bob*PIX+walkWeight*4*Math.sin(cycle*4*Math.PI)**2;
 for(const side of [-1,1]){
  const ph=((cycle+(side===1?.5:0))%1+1)%1;
  const swing=ph>=.5,phase=swing?(ph-.5)*2:ph*2;
  const local=swing?lerp(-step/2,step/2,M.smooth(phase)):lerp(step/2,-step/2,phase);
  const foot:Pt=[side*20+walkWeight*local*PIX,-8-walkWeight*(swing?Math.sin(phase*Math.PI)*28:0)];
  const hip:Pt=[side*18,-190-bob];
  const knee:Pt=[lerp(hip[0],foot[0],.55),-100-(swing?walkWeight*9:0)];
  limb(g,[hip,knee,foot],s.look.trousers??"#39372f",20);
  ellipse(g,foot[0]+8,foot[1],21,9,"#292621");
 }
 const coat=g.createLinearGradient(-46,-330,46,-184);coat.addColorStop(0,s.look.coat);coat.addColorStop(1,"#3b3b32");
 // Separate shoulders, elbow and hand anchors. Pose blends preserve joint
 // continuity rather than changing the entire drawing at a cue.
 for(const side of [-1,1]){
  const shoulder:Pt=[side*37,-319-bob];
  const wave=Math.sin((cycle+(side===1?0:.5))*2*Math.PI)*32*walkWeight;
  const rest:Arm=[shoulder,[side*50+wave*.55,-270-bob],[side*49+wave,-220-bob]];
  let target:Arm=rest,k=0;
  if(s.action.type==="point"&&side===(gaze[0]<0?-1:1)){
   const ang=Math.atan2(gaze[1],Math.abs(gaze[0])||.1),ux=side*Math.cos(ang),uy=Math.sin(ang);
   target=[shoulder,[shoulder[0]+ux*55,shoulder[1]+uy*55],[shoulder[0]+ux*108,shoulder[1]+uy*108]];k=gesture;
  }else if(s.action.type==="read"){
   target=[shoulder,[side*59,-254-bob],[side*29,-276-bob]];k=gesture;
  }
  const a=armMix(rest,target,k);limb(g,a,LINE,21);limb(g,a,s.look.coat,14);ellipse(g,...a[2],10,10,"#e9d4b9",2);
  if(s.action.type==="point"&&k>.4){const dx=a[2][0]-a[1][0],dy=a[2][1]-a[1][1],n=Math.hypot(dx,dy)||1;g.beginPath();g.moveTo(...a[2]);g.lineTo(a[2][0]+dx/n*14,a[2][1]+dy/n*14);g.lineWidth=5;g.strokeStyle=LINE;g.stroke();}
 }
 g.beginPath();g.moveTo(-39,-329-bob);g.quadraticCurveTo(-57,-276-bob,-40,-190-bob);g.quadraticCurveTo(0,-176-bob,40,-190-bob);g.quadraticCurveTo(57,-276-bob,39,-329-bob);g.closePath();g.fillStyle=coat;g.fill();g.lineWidth=5;g.strokeStyle=LINE;g.stroke();
 // Collar, coat seam and buttons distinguish the period outfits.
 g.beginPath();g.moveTo(-28,-326-bob);g.lineTo(0,-298-bob);g.lineTo(28,-326-bob);g.strokeStyle="#e1d5b9";g.lineWidth=5;g.stroke();
 for(let j=0;j<3;j++)ellipse(g,1,-275+j*24-bob,3,3,"#b5a17d");
 if(s.action.type==="read"&&gesture>.04){
  g.save();g.translate(0,-276-bob);g.scale(.7+.3*gesture,.7+.3*gesture);g.fillStyle="#e7ddc5";g.strokeStyle=LINE;g.lineWidth=3;g.fillRect(-46,-26,92,56);g.strokeRect(-46,-26,92,56);for(let i=0;i<4;i++){g.fillStyle="#928a79";g.fillRect(-37,-17+i*10,72,2);}g.restore();
 }
 g.save();g.translate(0,-400-bob);g.rotate(life.headTilt*Math.PI/180+gesture*gaze[1]*.12);
 const shade=g.createRadialGradient(-22,-25,8,0,0,75);shade.addColorStop(0,"#fffaf0");shade.addColorStop(1,"#d6cabc");
 g.beginPath();g.ellipse(0,0,65,61,0,0,Math.PI*2);g.fillStyle=shade;g.fill();g.strokeStyle=LINE;g.lineWidth=6;g.stroke();
 g.fillStyle=s.look.hair;g.beginPath();g.ellipse(-8,-47,49,17,-.12,Math.PI,Math.PI*2);g.fill();
 if(s.look.hat==="flatcap"){g.beginPath();g.ellipse(0,-54,65,18,-.08,0,Math.PI*2);g.fillStyle="#6d6049";g.fill();g.lineWidth=4;g.stroke();ellipse(g,29,-42,42,7,"#504637",3);}
 const lx=clamp(gaze[0],-1,1)*12*gesture,ly=clamp(gaze[1],-1,1)*6*gesture;
 for(const side of [-1,1]){
  ellipse(g,side*24+lx,-4+ly,6,Math.max(1,(10+gesture*3)*(1-bl)),LINE);
  g.beginPath();g.moveTo(side*24-10+lx,-25-gesture*8);g.quadraticCurveTo(side*24+lx,-30-gesture*9,side*24+10+lx,-25-gesture*8);g.lineWidth=4;g.stroke();
 }
 if(s.action.type==="point"&&gesture>.65)ellipse(g,lx*.6,24,8,6,LINE);
 else{g.beginPath();g.moveTo(lx*.6-10,24);g.quadraticCurveTo(lx*.6,22-gesture*3,lx*.6+10,24);g.lineWidth=4;g.stroke();}
 g.restore();g.restore();
}
export function cardState(s:CardSpec,frame:number,fps:number){
 const t=frame/fps,a=s.action,u=clamp((t-a.at)/Math.max(.01,a.duration));
 // Smooth acceleration/deceleration with a stable stationary end pose.
 const progress=M.smooth(u),to=a.to??s.start;
 const pos:Vec3=a.type==="walk"?s.start.map((x,i)=>lerp(x,to[i],progress)) as Vec3:s.start;
 const distance=Math.hypot(pos[0]-s.start[0],pos[2]-s.start[2]);
 const walkWeight=a.type==="walk"?Math.min(M.smooth(u/.12),M.smooth((1-u)/.12)):0;
 return {pos,distance,walkWeight,gesture:a.type==="walk"||a.type==="idle"?0:progress};
}
export const CardActor:React.FC<{spec:CardSpec;frame:number;fps:number}>=({spec,frame,fps})=>{
 const {camera}=useThree();
 const {canvas,texture}=useMemo(()=>{const canvas=document.createElement("canvas");canvas.width=W;canvas.height=H;const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return {canvas,texture};},[]);
 useEffect(()=>()=>texture.dispose(),[texture]);
 const state=cardState(spec,frame,fps),[x,y,z]=state.pos;
 const yaw=Math.atan2(camera.position.x-x,camera.position.z-z);
 const target=spec.action.target??[x+1,y+1.2,z];
 const dx=(target[0]-x)*Math.cos(yaw)-(target[2]-z)*Math.sin(yaw);
 const dy=target[1]-y-1.36;
 const norm=Math.hypot(dx,dy)||1;
 draw(canvas.getContext("2d")!,spec,frame,state.distance,state.walkWeight,state.gesture,[dx/norm,-dy/norm]);
 texture.needsUpdate=true;
 const h=H/PIX,w=W/PIX;
 return <group position={state.pos}>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,.023,0]} scale={[.29,.19,1]}><circleGeometry args={[1,28]}/><meshBasicMaterial color="#171c13" transparent opacity={.32} depthWrite={false}/></mesh>
  <mesh rotation={[0,yaw,0]} position={[0,h/2-(H-BASE)/PIX,0]}><planeGeometry args={[w,h]}/><meshBasicMaterial map={texture} transparent alphaTest={.035} side={THREE.DoubleSide}/></mesh>
 </group>;
};
