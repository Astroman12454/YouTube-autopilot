// A modular set constructed from the existing director's real item inventory.
// The Python adapter supplies the same world positions to props and actors.
import React from "react";
import {Vec3,M,clamp,lerp3} from "./motion";
import {MaterialKind} from "./paint";
import {PaintedBox,Bookcase,WindowFrame,DeskLamp} from "./Environment";
import {SpecializedProp,MachineCue} from "./SpecializedProps";
import {Mechanism,MechanismSpec} from "./Mechanism";
import {CardAct} from "./actions";

export type SetPiece={id:string;kind:string;position:Vec3;scale?:number;color?:string;travel?:{at:number;duration:number;to:Vec3};machine?:MachineCue;heading?:number;railLength?:number;railGauge?:number;openingAction?:CardAct;openingActions?:CardAct[];initialOpen?:boolean};
export type AuthoredSetSpec={wall?:MaterialKind;floor?:MaterialKind;wallColor?:string;floorColor?:string;pieces:SetPiece[];exterior?:boolean;backdrop?:string};
const Box:React.FC<{p:Vec3;d:Vec3;c:string}>=({p,d,c})=>
 <mesh position={p} castShadow receiveShadow><boxGeometry args={d}/><meshToonMaterial color={c}/></mesh>;
const Cylinder:React.FC<{p:Vec3;r:number;h:number;c:string}>=({p,r,h,c})=>
 <mesh position={p} castShadow receiveShadow><cylinderGeometry args={[r,r,h,20]}/><meshToonMaterial color={c}/></mesh>;
const FilingCabinet:React.FC=()=> <group>
 <Box p={[0,.68,0]} d={[.65,1.36,.48]} c="#777e76"/>
 {Array.from({length:4},(_,i)=><group key={i}>
  <Box p={[0,.18+i*.33,.248]} d={[.59,.29,.035]} c="#92978d"/>
  <Box p={[0,.19+i*.33,.282]} d={[.18,.038,.055]} c="#434845"/>
  <Box p={[0,.27+i*.33,.271]} d={[.16,.055,.01]} c="#d5cbb4"/>
 </group>)}
 </group>;
const FileBoxes:React.FC=()=> <group>
 {Array.from({length:3},(_,i)=><group key={i} position={[(i-1)*.32,0,0]}>
 <Box p={[0,.20,0]} d={[.28,.40,.45]} c={i%2?"#887358":"#6e6252"}/>
 <Box p={[0,.28,.234]} d={[.18,.08,.02]} c="#c9bc9c"/>
 <Box p={[0,.14,.234]} d={[.10,.035,.024]} c="#44413b"/>
 </group>)}
 </group>;
const Armchair:React.FC=()=> <group>
 {[-1,1].flatMap(x=>[-1,1].map(z=><Box key={x+":"+z} p={[x*.30,.095,z*.28]} d={[.08,.19,.08]} c="#664b34"/>))}
 <Box p={[0,.34,0]} d={[.72,.35,.70]} c="#796756"/>
 <Box p={[0,.57,-.30]} d={[.69,.82,.18]} c="#89796a"/>
 {[-1,1].map(s=><Box key={s} p={[s*.35,.54,0]} d={[.16,.33,.68]} c="#746052"/>)}
 <Box p={[0,.48,.03]} d={[.55,.12,.55]} c="#93816f"/>
 </group>;
const Clock:React.FC<{t:number}>=({t})=> <group rotation={[Math.PI/2,0,0]}>
 <Cylinder p={[0,0,0]} r={.25} h={.075} c="#493a2c"/>
 <Cylinder p={[0,.043,0]} r={.217} h={.018} c="#e3d9bd"/>
 {Array.from({length:12},(_,i)=><group key={i} rotation={[0,i*Math.PI/6,0]}><Box p={[0,.06,.18]} d={[.013,.012,.045]} c="#443b32"/></group>)}
 <group rotation={[0,.9,0]}><Box p={[0,.07,.047]} d={[.018,.015,.11]} c="#443b32"/></group>
 <group rotation={[0,-1.2-t*Math.PI/1800,0]}><Box p={[0,.075,.075]} d={[.012,.015,.16]} c="#443b32"/></group>
 <group rotation={[0,-t*Math.PI/30,0]}><Box p={[0,.084,.09]} d={[.007,.008,.19]} c="#8d493b"/></group>
 </group>;
const Crate:React.FC=()=> <group>
 <PaintedBox position={[0,.24,0]} size={[.63,.48,.49]} material="planks" color="#a68b69"/>
 {[-1,1].map(x=><Box key={x} p={[x*.25,.24,.257]} d={[.065,.49,.035]} c="#634a35"/>)}
 </group>;
const Bench:React.FC=()=> <group>
 <Box p={[0,.44,0]} d={[1.5,.10,.40]} c="#795e44"/>
 <Box p={[0,.75,-.18]} d={[1.5,.28,.09]} c="#876b50"/>
 {[-1,1].map(x=><Box key={x} p={[x*.61,.22,0]} d={[.10,.44,.36]} c="#574a3f"/>)}
 </group>;
const Bed:React.FC=()=> <group>
 <Box p={[0,.30,0]} d={[.98,.20,1.95]} c="#624c39"/>
 <Box p={[0,.46,0]} d={[.94,.16,1.85]} c="#ded8c7"/>
 <Box p={[0,.61,-.65]} d={[.76,.13,.34]} c="#eee8d9"/>
 <Box p={[0,.58,.22]} d={[.97,.08,1.12]} c="#79867d"/>
 <Box p={[0,.65,-.97]} d={[1.03,1.12,.12]} c="#795a42"/>
 </group>;
export const AuthoredPiece:React.FC<{piece:SetPiece;t?:number}>=({piece:s,t=0})=>{
 const k=s.kind;
 if((s.openingAction||s.openingActions||s.initialOpen)&&["window","shutter_window","filing_cabinet","rustic_chest"].includes(k))return <Mechanism spec={{...s,kind:k as MechanismSpec["kind"],action:s.openingAction,actions:s.openingActions}} t={t}/>;
 const p=s.travel?lerp3(s.position,s.travel.to,M.smooth(clamp((t-s.travel.at)/Math.max(.01,s.travel.duration)))):s.position;
 const distance=Math.hypot(p[0]-s.position[0],p[2]-s.position[2])/Math.max(.01,s.scale??1);
 return <group position={p} rotation={[0,s.heading??0,0]} scale={s.scale??1}>
  {k==="window"||k==="shutter_window"?<WindowFrame position={[0,0,0]} width={1.25} height={1.45}/>:
   k==="bookshelf"?<Bookcase position={[0,0,0]} seed={33}/>:
   k==="filing_cabinet"?<FilingCabinet/>:
   k==="file_boxes"?<FileBoxes/>:
   k==="armchair"?<Armchair/>:
   k==="clock"?<Clock t={t}/>:
   k==="crate"?<Crate/>:
   k==="bench"||k==="waiting_seats"?<Bench/>:
   k==="bed"?<Bed/>:
   k==="mirror"||k==="two_way_mirror"?<group><Box p={[0,0,0]} d={[1.45,.93,.075]} c="#5b5045"/><Box p={[0,0,.046]} d={[1.32,.80,.024]} c="#9eaeb0"/></group>:
   k==="oil_lantern"||k==="desk_lamp"?<DeskLamp position={[0,0,0]}/>:
   k==="rustic_chest"?<group><PaintedBox position={[0,.25,0]} size={[.90,.50,.52]} material="planks" color="#927254"/><Box p={[0,.48,0]} d={[.94,.10,.56]} c="#674b34"/><Box p={[0,.31,.28]} d={[.10,.09,.025]} c="#ba9c62"/></group>:<SpecializedProp kind={k} distance={distance} cue={s.machine} t={t} railLength={s.railLength} railGauge={s.railGauge}/>}
 </group>;
};
// Partition wall into rectangular cells around real window openings.
function WallWithOpenings({spec:s}:{spec:AuthoredSetSpec}){
 const holes=s.pieces.filter(p=>["window","shutter_window"].includes(p.kind)&&Math.abs(p.position[2]+3.39)<.3).map(p=>{
 const k=p.scale??1;return {x0:Math.max(-5,p.position[0]-.57*k),x1:Math.min(5,p.position[0]+.57*k),y0:Math.max(0,p.position[1]-.67*k),y1:Math.min(3.6,p.position[1]+.67*k)};
 }).filter(h=>h.x1>h.x0&&h.y1>h.y0);
 const xs=[...new Set([-5,5,...holes.flatMap(h=>[h.x0,h.x1])])].sort((a,b)=>a-b);
 const ys=[...new Set([0,3.6,...holes.flatMap(h=>[h.y0,h.y1])])].sort((a,b)=>a-b);
 return <group>{xs.slice(0,-1).flatMap((x,i)=>ys.slice(0,-1).map((y,j)=>{
 const w=xs[i+1]-x,h=ys[j+1]-y,cx=x+w/2,cy=y+h/2;
 if(holes.some(o=>cx>o.x0&&cx<o.x1&&cy>o.y0&&cy<o.y1))return null;
 return <PaintedBox key={i+":"+j} position={[cx,cy,-3.5]} size={[w,h,.16]} material={s.wall??"plaster"} repeat={[Math.max(.1,w*.4),Math.max(.1,h*.55)]} color={s.wallColor??"#c0b7a5"}/>;
 }))}</group>;
}
// Architectural detail only: no invented evidence or exact historical
// property. Backdrop volumes are placed behind all authored interactions.
const DistantBuildings:React.FC<{suburb:boolean}>=({suburb})=><group>
 {Array.from({length:8},(_,i)=>{
  const x=-17+i*4.8,z=-12-(i%3)*2.4,h=suburb?2.6+(i%2)*.6:4.2+(i%4)*1.3;
  return <group key={i} position={[x,0,z]}>
   <Box p={[0,h/2,0]} d={[3.7,h,2.5]} c={["#55585a","#68645e","#5e6164"][i%3]}/>
   {suburb&&<mesh position={[0,h+.36,0]} rotation={[0,Math.PI/4,0]}><coneGeometry args={[2.45,.75,4]}/><meshToonMaterial color="#484344"/></mesh>}
   {Array.from({length:suburb?1:Math.floor(h/1.3)},(_,j)=><group key={j}>{[-1,0,1].map(col=><Box key={col} p={[col*1.03,.95+j*1.17,1.27]} d={[.51,.66,.035]} c="#42494e"/>)}</group>)}
  </group>;
 })}
 </group>;
export const AuthoredSet:React.FC<{spec:AuthoredSetSpec;t?:number;cinematicFear?:boolean}>=({spec:s,t=0,cinematicFear=false})=>
 <group>
  <PaintedBox position={[0,-.08,0]} size={s.exterior?[40,.16,40]:[10,.16,12]} material={s.floor??"planks"} repeat={[4,4]} color={s.floorColor??"#c2b7a8"}/>
  {!s.exterior&&<><WallWithOpenings spec={s}/>
  <PaintedBox position={[-5,1.8,-.2]} size={[.16,3.6,6.5]} material={s.wall??"plaster"} repeat={[3,2]} color={s.wallColor??"#c0b7a5"}/></>}
  {cinematicFear&&!s.exterior&&<PaintedBox position={[-4.95,.105,-.2]} size={[.07,.21,6.5]} material="beam" repeat={[1,4]} color="#706458"/>}
  {cinematicFear&&s.exterior&&(s.backdrop==="city"||s.backdrop==="suburb")&&<DistantBuildings suburb={s.backdrop==="suburb"}/>}
  {s.exterior&&s.backdrop==="forest"&&Array.from({length:12},(_,i)=><group key={i} position={[-10+(i%6)*4,0,-7-Math.floor(i/6)*4]} scale={.8+(i%3)*.15}><SpecializedProp kind="pine"/></group>)}
  {s.exterior&&s.backdrop==="hills"&&Array.from({length:5},(_,i)=><mesh key={i} position={[-16+i*8,-1,-15-i%2*3]} scale={[7,3.7,5]}><sphereGeometry args={[1,18,12]}/><meshToonMaterial color="#697459"/></mesh>)}
  {!s.exterior&&s.pieces.some(p=>p.kind==="cinema_seats")&&<group position={[0,2.05,-3.28]}>
   {/* Generic cinema screen: moving projection light only, no fabricated
       footage or historical movie frame. */}
   <Box p={[0,0,-.04]} d={[3.94,1.98,.10]} c="#342c2b"/>
   <mesh position={[0,0,.025]}><planeGeometry args={[3.70,1.74]}/><meshBasicMaterial color={`rgb(${Math.round(186+8*Math.sin(t*8))},${Math.round(192+7*Math.sin(t*7))},${Math.round(203+9*Math.sin(t*5))})`}/></mesh>
   {[-2.08,2.08].map(x=><Box key={x} p={[x,0,.04]} d={[.26,2.22,.18]} c="#79443d"/>)}
  </group>}
  {s.pieces.map(piece=><AuthoredPiece key={piece.id} piece={piece} t={t}/>)}
 </group>;
