// Set composition adapted from the supplied kit's d_sets_example.py and
// painted textures. Original ORYNAX layouts; all geometry uses shared anchors.
import React,{useMemo,useEffect} from "react";
import * as THREE from "three";
import {MATERIALS,MaterialKind,tex,rng} from "./paint";
import {Vec3} from "./motion";
import {Desk,Chair,PeriodPhone,GroundedProp} from "./StageProps";

// Bounded CPU-side texture cache. Each scene owns its GPU texture so
// overlapping sequences and unmounts cannot dispose another scene's map.
const painted=new Map<string,HTMLCanvasElement>();
function paintedCanvas(kind:MaterialKind,seed:number){
 const key=kind+":"+seed,hit=painted.get(key);
 if(hit){painted.delete(key);painted.set(key,hit);return hit;}
 const canvas=MATERIALS[kind](seed);
 painted.set(key,canvas);
 if(painted.size>48){const first=painted.keys().next().value;if(first!==undefined)painted.delete(first);}
 return canvas;
}
export function usePaint(kind:MaterialKind,seed:number,repeatX=1,repeatY=1){
 const texture=useMemo(()=>tex(paintedCanvas(kind,seed),repeatX,repeatY),[kind,seed,repeatX,repeatY]);
 useEffect(()=>()=>texture.dispose(),[texture]);return texture;
}
export const PaintedBox:React.FC<{position:Vec3;size:Vec3;material:MaterialKind;seed?:number;repeat?:[number,number];color?:string;rotation?:Vec3}>=
 ({position,size,material,seed=1,repeat=[1,1],color="#ffffff",rotation=[0,0,0]})=>{
 const map=usePaint(material,seed,...repeat);
 return <mesh position={position} rotation={rotation} castShadow receiveShadow><boxGeometry args={size}/><meshToonMaterial map={map} color={color}/></mesh>;
};
const Solid:React.FC<{position:Vec3;size:Vec3;color:string}>=({position,size,color})=>
 <mesh position={position} castShadow receiveShadow><boxGeometry args={size}/><meshToonMaterial color={color}/></mesh>;

type BoxInstance={position:Vec3;size:Vec3;color:string};
const BoxBatch:React.FC<{items:BoxInstance[]}>=({items})=>{
 const mesh=useMemo(()=>{
  const geo=new THREE.BoxGeometry(1,1,1),mat=new THREE.MeshToonMaterial();
  const m=new THREE.InstancedMesh(geo,mat,items.length),o=new THREE.Object3D();
  items.forEach((b,i)=>{o.position.set(...b.position);o.scale.set(...b.size);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,new THREE.Color(b.color));});
  m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;
  m.computeBoundingSphere();m.castShadow=true;m.receiveShadow=true;return m;
 },[items]);
 useEffect(()=>()=>{mesh.geometry.dispose();(mesh.material as THREE.Material).dispose();mesh.dispose();},[mesh]);
 return <primitive object={mesh} dispose={null}/>;
};
export const Bookcase:React.FC<{position:Vec3;seed:number;width?:number;height?:number}>=({position,seed,width=1.48,height=2.5})=>{
 const books=useMemo(()=>{const r=rng(seed);return Array.from({length:4},(_,row)=>Array.from({length:9},(_,i)=>({x:-width*.40+i*width*.10,h:.16+r()*.26,color:["#7e4738","#4d6555","#796545","#435b6b","#9b8a6b"][Math.floor(r()*5)]})));},[seed,width]);
 const instances=useMemo(()=>books.flatMap((row,j)=>row.flatMap(b=>{
  const y=.15+j*(height-.20)/4+b.h/2;
  return [{position:[b.x,y,.045],size:[width*.075,b.h,.24],color:b.color},
   {position:[b.x,y+b.h*.27,.171],size:[width*.064,.013,.006],color:"#bcac81"},
   {position:[b.x,y-b.h*.28,.171],size:[width*.064,.013,.006],color:"#bcac81"}] as BoxInstance[];
 })),[books,height,width]);
 return <group position={position}>
  <PaintedBox position={[0,height/2,-.20]} size={[width,height,.08]} material="beam" seed={seed} color="#8c735c"/>
  {[-1,1].map(d=><PaintedBox key={d} position={[d*(width/2-.045),height/2,0]} size={[.09,height,.44]} material="beam" seed={seed+d+2} color="#aa8d70"/>)}
  {Array.from({length:5},(_,i)=><PaintedBox key={i} position={[0,.10+i*(height-.20)/4,0]} size={[width,.08,.44]} material="planks" seed={seed+i} color="#9d8166"/>)}
  <BoxBatch items={instances}/>
 </group>;
};
export const WindowFrame:React.FC<{position:Vec3;width?:number;height?:number}>=({position,width=1.65,height=1.8})=>
 <group position={position}>
  <Solid position={[0,0,0]} size={[width+.12,height+.12,.13]} color="#5a4939"/>
  <mesh position={[0,0,.073]}><planeGeometry args={[width,height]}/><meshBasicMaterial color="#a2b9bd"/></mesh>
  {[-1,1].map(d=><Solid key={d} position={[d*width*.24,0,.085]} size={[.035,height,.04]} color="#514235"/>)}
  <Solid position={[0,0,.085]} size={[width,.045,.04]} color="#514235"/>
  <Solid position={[0,-height/2-.07,.14]} size={[width+.20,.10,.30]} color="#87715b"/>
 </group>;
export const DeskLamp:React.FC<{position:Vec3;on?:boolean}>=({position,on=true})=>
 <group position={position}>
  <mesh position={[0,.025,0]}><cylinderGeometry args={[.14,.16,.05,20]}/><meshToonMaterial color="#4d513e"/></mesh>
  <mesh position={[0,.23,0]}><cylinderGeometry args={[.018,.022,.40,12]}/><meshToonMaterial color="#a38752"/></mesh>
  <mesh position={[.04,.43,0]} rotation={[0,0,-.18]}><coneGeometry args={[.17,.19,22,1,true]}/><meshToonMaterial color="#506544" side={THREE.DoubleSide}/></mesh>
  {on&&<pointLight position={[.04,.35,.02]} intensity={3.5} distance={2.4} color="#ffe2a3"/>}
 </group>;
export type SetKind="archive"|"study"|"brick_wall"|"street";
export const ArchiveSet:React.FC<{study?:boolean}>=({study=false})=>
 <group>
  <PaintedBox position={[0,-.08,0]} size={[10,.16,12]} material="planks" repeat={[3,3]} color="#a89078"/>
  <PaintedBox position={[0,1.8,-3.4]} size={[10,3.6,.19]} material="plaster" repeat={[4,2]} color={study?"#b5a087":"#b9b4a2"}/>
  <PaintedBox position={[-5,1.8,-.2]} size={[.19,3.6,6.5]} material="plaster" repeat={[3,2]} color="#aea38f"/>
  <PaintedBox position={[0,.16,-3.26]} size={[10,.25,.09]} material="beam" repeat={[4,1]} color="#967958"/>
  <Bookcase position={[-2.75,0,-2.9]} seed={11}/><Bookcase position={[2.80,0,-2.9]} seed={17}/>
  <WindowFrame position={[0,2.1,-3.27]}/>
  <Desk spec={{position:[-1.25,0,-1.15],width:1.6,depth:.78}}/>
  <DeskLamp position={[-1.77,.8,-1.30]}/>
  <PeriodPhone spec={{position:[-.86,.8,-1.32]}} t={0}/>
  <GroundedProp kind="paper" position={[-1.28,.80,-.97]} t={0}/>
  <GroundedProp kind="book" position={[-1.15,.80,-1.38]} t={0}/>
  <Chair spec={{position:[-1.25,0,-1.9]}}/>
  <PaintedBox position={[1.85,.45,-2.3]} size={[.8,.9,.65]} material="beam" color="#9f8a71"/>
  {[0,1,2].map(i=><group key={i}><Solid position={[1.85,.16+i*.29,-1.96]} size={[.73,.25,.025]} color="#8d8273"/><Solid position={[1.85,.16+i*.29,-1.93]} size={[.16,.035,.035]} color="#4b453d"/></group>)}
 </group>;
export const InscriptionWall:React.FC<{text?:string}>=({text})=>{
 const texture=useMemo(()=>{
  if(!text)return null;
  const c=document.createElement("canvas");c.width=1024;c.height=512;const g=c.getContext("2d")!;
  g.font="italic bold 76px DejaVu Sans, sans-serif";g.textAlign="center";g.textBaseline="middle";
  const lines=text.split("\n").slice(0,4);g.fillStyle="#d8d1ba";
  lines.forEach((line,i)=>{g.save();g.translate(512,256+(i-(lines.length-1)/2)*91);g.rotate((i%2?1:-1)*.024);g.fillText(line,0,0,960);g.restore();});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
 },[text]);
 useEffect(()=>()=>texture?.dispose(),[texture]);
 return <group>
  <PaintedBox position={[0,1.8,-1.5]} size={[9,3.6,.23]} material="brick" repeat={[5,2]}/>
  <PaintedBox position={[0,-.09,0]} size={[12,.18,12]} material="stone" repeat={[5,5]} color="#a5a097"/>
  {texture&&<mesh position={[0,1.95,-1.376]}><planeGeometry args={[4.7,2.35]}/><meshBasicMaterial map={texture} transparent depthWrite={false} opacity={.88}/></mesh>}
 </group>;
};
const House:React.FC<{x:number;h:number;seed:number;color:string}>=({x,h,seed,color})=>
 <group position={[x,0,-6]}>
  <PaintedBox position={[0,h/2,0]} size={[2.7,h,2.6]} material="plaster" seed={seed} repeat={[2,2]} color={color}/>
  <PaintedBox position={[0,h+.25,0]} size={[2.95,.5,2.9]} material="roof" seed={seed} repeat={[3,2]}/>
  <PaintedBox position={[-.68,.85,1.32]} size={[.60,1.7,.08]} material="beam" seed={seed} color="#957658"/>
  <WindowFrame position={[.61,h*.67,1.37]} width={.77} height={.83}/>
  <PaintedBox position={[.76,h+.68,-.36]} size={[.35,.60,.35]} material="brick" seed={seed}/>
 </group>;
export const StreetSet:React.FC<{night?:boolean}>=({night=false})=>
 <group>
  <PaintedBox position={[0,-.08,0]} size={[40,.16,18]} material="stone" repeat={[15,7]} color="#787775"/>
  <PaintedBox position={[0,.07,-3.2]} size={[40,.14,2.2]} material="stone" repeat={[15,2]} color="#b9b3a5"/>
  {Array.from({length:7},(_,i)=><House key={i} x={-9+i*3} h={2.65+(i*37%5)*.35} seed={50+i} color={["#b28f7b","#b3a28a","#8da3a3","#a0aa88","#a9a096"][i%5]}/>)}
  {Array.from({length:6},(_,i)=><group key={i} position={[-8+i*3.2,0,-2.4]}>
   <mesh position={[0,1.3,0]} castShadow><cylinderGeometry args={[.045,.065,2.6,10]}/><meshToonMaterial color="#393b39"/></mesh>
   <mesh position={[0,2.65,0]}><sphereGeometry args={[.115,14,10]}/><meshBasicMaterial color={night?"#ffdfa2":"#d5cab1"}/></mesh>
   {night&&<pointLight position={[0,2.62,0]} intensity={6} distance={5} color="#ffe0a0"/>}
  </group>)}
 </group>;
export const Environment:React.FC<{kind:SetKind;inscription?:string;night?:boolean}>=({kind,inscription,night})=>
 kind==="archive"||kind==="study"?<ArchiveSet study={kind==="study"}/>:kind==="brick_wall"?<InscriptionWall text={inscription}/>:<StreetSet night={night}/>;
