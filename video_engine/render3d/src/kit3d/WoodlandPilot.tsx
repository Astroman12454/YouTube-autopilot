// ORYNAX original experimental 2.5D scene using the supplied kit's motion and paint helpers.
// No reference imagery, historical likenesses, narration provider, or publishing integration.
import React,{useMemo,useEffect} from "react";
import {AbsoluteFill,useCurrentFrame,useVideoConfig} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useThree} from "@react-three/fiber";
import * as THREE from "three";
import {M,clamp,lerp,camFromKeys,idle,blinkAt,walk} from "./motion";
import {rng,tex,beam,woodlandSoil} from "./paint";

export type WoodlandPilotProps={duration_s:number;mode:"approach"|"discovery"|"tree"};
const PINE="#354b37";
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
  const material=new THREE.MeshToonMaterial({map:tex(beam(41,[30,33,35]),.8,.40),color:"#c3a47c"});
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
 useEffect(()=>()=>soil.dispose(),[soil]);
 const litter=useMemo(()=>{const r=rng(91);return Array.from({length:100},()=>[(r()-.5)*14,(r()-.65)*12,r()*.04+.02,r()*Math.PI] as const);},[]);
 return <>
 <mesh rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[80,80]}/><meshToonMaterial map={soil}/></mesh>
 {litter.map(([x,z,s,rot],i)=><mesh key={i} position={[x,.015,z]} rotation={[-Math.PI/2,0,rot]} scale={[s*2,s,1]}><circleGeometry args={[1,5]}/><meshBasicMaterial color={["#96784b","#394e32","#766342"][i%3]}/></mesh>)}
 </>;
};
function drawCard(g:CanvasRenderingContext2D,frame:number,i:number,walking:boolean,point:number){
 const life=idle(frame,17+i*7),bl=blinkAt(frame,17+i*7);
 const phase=walk(frame,0,.55,.30).phase*2*Math.PI;
 const sway=walking?Math.sin(phase)*24:0;
 g.clearRect(0,0,256,512);g.save();g.translate(128,490);
 g.lineCap="round";g.lineJoin="round";
 const stroke=(pts:number[][],color:string,w:number)=>{g.beginPath();pts.forEach(([x,y],j)=>j?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=color;g.lineWidth=w;g.stroke();};
 const ellipse=(x:number,y:number,rx:number,ry:number,fill:string,line=0)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill();if(line){g.strokeStyle="#24201c";g.lineWidth=line;g.stroke();}};
 const bob=life.bob*220+(walking?Math.abs(Math.sin(phase))*3:0);
 // Independent strides from traveled distance; feet remain attached to ground.
 stroke([[-13,-123-bob],[-16+sway*.55,-65],[-19+sway, -5]],"#272723",15);
 stroke([[13,-123-bob],[16-sway*.55,-65],[19-sway,-5]],"#35332b",15);
 ellipse(-19+sway,-5,15,6,"#24201c");ellipse(19-sway,-5,15,6,"#24201c");
 const colors=["#646b50","#6c5140","#475d64","#887044"];
 stroke([[0,-205-bob],[0,-128-bob]],"#29251f",48);
 stroke([[0,-205-bob],[0,-128-bob]],colors[i],40);
 stroke([[-17,-197-bob],[-37-sway*.30,-163-bob],[-30-sway*.55,-126-bob]],"#29251f",13);
 stroke([[17,-197-bob],[lerp(37,63,point),lerp(-161,-205,point)-bob],[lerp(30,93,point)+sway*.55*(1-point),lerp(-126,-214,point)-bob]],"#29251f",13);
 ellipse(lerp(30,93,point)+sway*.55*(1-point),lerp(-126,-214,point)-bob,7,7,"#e0cbb0",3);
 g.save();g.translate(0,-254-bob);g.rotate(life.headTilt*.012);
 ellipse(0,0,43,40,"#f3ece0",6);
 g.fillStyle="#423529";g.beginPath();g.ellipse(-6,-32,36,12,-.13,Math.PI,Math.PI*2);g.fill();
 for(const x of [-6,21])ellipse(x,-3,4.5,Math.max(1,7*(1-bl)),"#2b231e");
 stroke([[-13,-16],[-2,-19]],"#2b231e",3);stroke([[14,-19],[27,-16]],"#2b231e",3);
 if(point>.4){ellipse(14,16,7,4,"#322820");}else{stroke([[9,15],[21,15]],"#322820",3);}
 g.restore();g.restore();
}
const Card:React.FC<{i:number;frame:number;p:number;mode:WoodlandPilotProps["mode"]}>=({i,frame,p,mode})=>{
 const {camera}=useThree();
 const {canvas,texture}=useMemo(()=>{const canvas=document.createElement("canvas");canvas.width=256;canvas.height=512;const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return {canvas,texture};},[]);
 useEffect(()=>()=>texture.dispose(),[texture]);
 const travel=mode==="approach"?M.smooth(p):0;
 const pointing=mode==="discovery"&&i===3?M.smooth(clamp((p-.25)*4)):0;
 drawCard(canvas.getContext("2d")!,frame,i,mode==="approach"&&p>.06&&p<.94,pointing);
 texture.needsUpdate=true;
 const x=-2.6+i*1.10+travel*.48;
 const z=.42+(i%2)*.32;
 const yaw=Math.atan2(camera.position.x-x,camera.position.z-z);
 return <group position={[x,0,z]}>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,.021,0]} scale={[.32,.19,1]}><circleGeometry args={[1,28]}/><meshBasicMaterial color="#161a12" transparent opacity={.29} depthWrite={false}/></mesh>
  <mesh rotation={[0,yaw,0]} position={[0,1.52,0]}><planeGeometry args={[1.45,3.04]}/><meshBasicMaterial map={texture} transparent alphaTest={.04} depthWrite={true} side={THREE.DoubleSide}/></mesh>
 </group>;
};
const Camera:React.FC<{frame:number;last:number;mode:WoodlandPilotProps["mode"]}>=({frame,last,mode})=>{
 const {camera}=useThree();const c=camera as THREE.PerspectiveCamera;
 const close=mode==="tree";
 const k=camFromKeys(close?[{f:0,pos:[2.1,2.0,6.8],look:[2.15,1.65,-.6],fov:37},{f:last,pos:[2.35,1.85,5.9],look:[2.15,1.65,-.6],fov:35}]:
 [{f:0,pos:[.15,3.65,14.4],look:[-.05,2.1,0],fov:39},{f:last,pos:[.45,3.5,13.9],look:[.05,2.0,0],fov:39}],frame);
 c.position.set(...k.pos);c.lookAt(...k.look);c.fov=k.fov;c.updateProjectionMatrix();return null;
};
export const WoodlandPilot:React.FC<WoodlandPilotProps>=({mode,duration_s})=>{
 const frame=useCurrentFrame(),{width,height,durationInFrames}=useVideoConfig();
 const p=frame/Math.max(1,durationInFrames-1);
 const grove=useMemo(()=>{const r=rng(119);return Array.from({length:36},(_,i)=>({x:(r()-.5)*23,z:-3-r()*18,scale:.6+r()*.8,seed:123+i}));},[]);
 return <AbsoluteFill style={{background:"#a4afa0"}}>
  <ThreeCanvas width={width} height={height} shadows gl={{antialias:true}}>
   <color attach="background" args={["#a4afa0"]}/><fog attach="fog" args={["#a4afa0",12,36]}/>
   <Camera frame={frame} last={durationInFrames-1} mode={mode}/>
   <hemisphereLight args={["#d9e1d0","#66523b",1.7]}/>
   <directionalLight position={[-5,9,5]} intensity={2.0} color="#fff0cc" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024}/>
   <Ground/>{grove.map((a,i)=><BarkTree key={i} {...a}/>)}
   {mode!=="approach"&&<HollowTree/>}
   {mode!=="tree"&&[0,1,2,3].map(i=><Card key={i} i={i} frame={frame} p={p} mode={mode}/>)}
  </ThreeCanvas>
  <AbsoluteFill style={{pointerEvents:"none",background:"radial-gradient(ellipse at center, transparent 55%, rgba(12,19,12,.30) 100%)"}}/>
 </AbsoluteFill>;
};
