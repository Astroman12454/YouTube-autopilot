// Original ORYNAX modular historical scenery. No external assets or render service.
import React from "react";
import {Vec3} from "./motion";
import {PaintedBox,WindowFrame} from "./Environment";
const B:React.FC<{p:Vec3;s:Vec3;c:string}>=({p,s,c})=><mesh position={p} castShadow receiveShadow><boxGeometry args={s}/><meshToonMaterial color={c}/></mesh>;
const C:React.FC<{p:Vec3;r:number;h:number;c:string;rot?:Vec3}>=({p,r,h,c,rot=[0,0,0]})=><mesh position={p} rotation={rot} castShadow receiveShadow><cylinderGeometry args={[r,r,h,16]}/><meshToonMaterial color={c}/></mesh>;
const S:React.FC<{p:Vec3;s:Vec3;c:string}>=({p,s,c})=><mesh position={p} scale={s} castShadow><icosahedronGeometry args={[1,1]}/><meshToonMaterial color={c}/></mesh>;
export const SPECIAL_MODELS=["train_carriage","city_bus","rail_tracks","luggage_trolley","hotel_luggage_cart","streetlamp","gas_streetlamp","tree","pine","bush","rock","fence","farmhouse","wood_cabin","period_shopfront","hospital_bed","privacy_screen","warehouse_rack","counter","kitchen_sink","barn_beam","barn_crossbeam","hay_bale","garage_shutter","garage_workbench","sofa","church_pew","podium","diner_booth","cinema_seats","tent"] as const;
const Rail:React.FC=()=> <group>
 {[-.71,.71].map(z=><B key={z} p={[0,.11,z]} s={[12,.11,.08]} c="#777b7c"/>)}
 {Array.from({length:24},(_,i)=><B key={i} p={[-5.75+i*.5,.04,0]} s={[.21,.08,1.95]} c="#64513b"/>)}
 </group>;
const Transit:React.FC<{bus:boolean}>=({bus})=>{
 const len=bus?6.2:8.2,base=bus?.37:.65,h=bus?2.55:2.9,n=bus?5:7,c=bus?"#846143":"#516057";
 return <group>
  <B p={[0,base+h*.49,0]} s={[len,h,1.95]} c={c}/>
  <B p={[0,base+h,0]} s={[len+.08,.16,2.01]} c="#c6bfae"/>
  <B p={[0,base+.55,1.0]} s={[len,.09,.045]} c="#ccb88a"/>
  {Array.from({length:n},(_,i)=><group key={i} position={[-len*.37+i*(len*.74/(n-1)),base+h*.69,1.005]}>
   <B p={[0,0,0]} s={[len/n*.64,.76,.06]} c="#d8d2bc"/><B p={[0,0,.04]} s={[len/n*.54,.64,.025]} c="#718d95"/>
   <B p={[0,0,.06]} s={[.035,.64,.025]} c="#ddd3b7"/>
  </group>)}
  {[-1,1].flatMap(x=>[-1,1].map(z=><group key={x+":"+z} position={[x*len*.34,base*.73,z*.83]}>
   <C p={[0,0,0]} r={bus?.39:.32} h={.22} rot={[Math.PI/2,0,0]} c="#2e3030"/>
   <C p={[0,0,z*.13]} r={.16} h={.05} rot={[Math.PI/2,0,0]} c="#96978f"/>
  </group>))}
  {bus?<group><B p={[len*.5+.02,base+1.7,0]} s={[.04,.84,1.72]} c="#779299"/><B p={[len*.39,base+1.0,1.02]} s={[.61,1.9,.06]} c="#3e4b49"/></group>:<B p={[0,base-.09,0]} s={[len,.19,1.8]} c="#343733"/>}
 </group>;
};
const Building:React.FC<{shop?:boolean;cabin?:boolean}>=({shop,cabin})=>
 <group>
 <PaintedBox position={[0,1.4,0]} size={[4,2.8,2.6]} material={cabin?"beam":shop?"brick":"plaster"} repeat={[3,2]} color={cabin?"#9e8261":"#cec2a4"}/>
 {[-1,1].map(d=><PaintedBox key={d} position={[d*.99,3.25,0]} size={[2.42,.17,2.95]} rotation={[0,0,-d*.41]} material="roof" repeat={[3,3]}/>)}
 <B p={[0,1.0,1.32]} s={[.77,2,.08]} c="#5e4c3b"/>
 <B p={[.25,1.02,1.38]} s={[.05,.06,.04]} c="#cbb585"/>
 {[-1,1].map(d=><WindowFrame key={d} position={[d*1.23,1.65,1.4]} width={shop?1.13:.73} height={1.07}/>)}
 {shop&&<group><B p={[0,2.53,1.39]} s={[3.84,.36,.1]} c="#66584a"/><B p={[0,2.37,1.76]} s={[3.86,.12,.78]} c="#b9a078"/></group>}
 <PaintedBox position={[1.28,3.57,-.58]} size={[.39,.82,.43]} material="brick"/>
 </group>;
const Tree:React.FC<{pine:boolean}>=({pine})=><group>
 <C p={[0,1.15,0]} r={.18} h={2.3} c="#73583e"/>
 {pine?[0,1,2].map(i=><mesh key={i} position={[0,1.55+i*.62,0]} castShadow><coneGeometry args={[1.02-i*.19,1.65,8]}/><meshToonMaterial color={["#40593a","#4b6342","#566b43"][i]}/></mesh>):[[-.53,2.4,0],[.48,2.63,.05],[0,3.05,-.15]].map((p,i)=><S key={i} p={p as Vec3} s={[.92,.84,.88]} c={["#4d633c","#596d43","#41563b"][i]}/>)}
 </group>;
const HospitalBed:React.FC=()=> <group>
 {[-1,1].flatMap(x=>[-1,1].map(z=><group key={x+":"+z}><C p={[x*.47,.31,z*.90]} r={.035} h={.58} c="#a7aaa5"/><C p={[x*.47,.07,z*.90]} r={.08} h={.07} rot={[0,0,Math.PI/2]} c="#373c3a"/></group>))}
 <B p={[0,.61,0]} s={[1,.12,2.03]} c="#b6b7ae"/><B p={[0,.75,0]} s={[.96,.18,1.95]} c="#eee9dc"/>
 <B p={[0,.88,-.71]} s={[.73,.12,.35]} c="#f6f3e8"/><B p={[0,.87,.24]} s={[.96,.08,1.12]} c="#9bafa5"/>
 {[-1,1].map(z=><B key={z} p={[0,.92,z]} s={[1.06,.12,.07]} c="#9baba9"/>)}
 </group>;
const Rack:React.FC=()=> <group>
 {[-1,1].flatMap(x=>[-1,1].map(z=><B key={x+":"+z} p={[x*.65,1.25,z*.28]} s={[.07,2.5,.07]} c="#66695f"/>))}
 {[.16,.92,1.68,2.43].map((y,i)=><group key={i}><B p={[0,y,0]} s={[1.42,.08,.65]} c="#8a7356"/>{i<3&&[-1,1].map(x=><B key={x} p={[x*.34,y+.24,0]} s={[.57,.39,.51]} c={i%2?"#967e5b":"#ad936e"}/>)}</group>)}
 </group>;
const Seats:React.FC<{kind:string}>=({kind})=><group>
 <B p={[0,.35,0]} s={[1.75,.35,.64]} c="#665247"/><B p={[0,.78,-.27]} s={[1.75,.55,.15]} c="#827063"/>
 {[-.57,0,.57].map(x=><B key={x} p={[x,.54,.05]} s={[.54,.16,.58]} c={kind==="cinema_seats"?"#895049":"#938273"}/>)}
 </group>;
export const SpecializedProp:React.FC<{kind:string}>=({kind:k})=>{
 if(k==="rail_tracks")return <Rail/>;
 if(k==="train_carriage"||k==="city_bus")return <Transit bus={k==="city_bus"}/>;
 if(k==="farmhouse"||k==="wood_cabin"||k==="period_shopfront")return <Building shop={k==="period_shopfront"} cabin={k==="wood_cabin"}/>;
 if(k==="tree"||k==="pine")return <Tree pine={k==="pine"}/>;
 if(k==="rock"||k==="bush")return <S p={[0,.27,0]} s={k==="rock"?[.51,.35,.37]:[.76,.51,.55]} c={k==="rock"?"#77766b":"#435c39"}/>;
 if(k==="fence")return <group>{[-1,0,1].map(x=><B key={x} p={[x*.8,.48,0]} s={[.095,.96,.11]} c="#6b543d"/>)}{[.32,.73].map(y=><B key={y} p={[0,y,0]} s={[1.78,.10,.07]} c="#927454"/>)}</group>;
 if(k==="streetlamp"||k==="gas_streetlamp")return <group><C p={[0,1.42,0]} r={.047} h={2.84} c="#454943"/><B p={[0,2.86,0]} s={[.22,.34,.22]} c="#d9c69d"/><mesh position={[0,3.08,0]}><coneGeometry args={[.19,.18,4]}/><meshToonMaterial color="#454943"/></mesh></group>;
 if(k==="hospital_bed")return <HospitalBed/>;
 if(k==="privacy_screen")return <group>{[-.55,.55].map(x=><C key={x} p={[x,.92,0]} r={.027} h={1.84} c="#858b87"/>)}<B p={[0,1.04,0]} s={[1.08,1.45,.05]} c="#c6d4c8"/><B p={[0,.14,0]} s={[1.32,.07,.25]} c="#858b87"/></group>;
 if(k==="warehouse_rack")return <Rack/>;
 if(k==="sofa"||k==="church_pew"||k==="diner_booth"||k==="cinema_seats")return <Seats kind={k}/>;
 if(k==="counter"||k==="garage_workbench"||k==="podium"||k==="kitchen_sink")return <group>
 <PaintedBox position={[0,.49,0]} size={[k==="podium"?.63:1.85,.98,.68]} material="planks" color="#94775b"/>
 <B p={[0,1.02,0]} s={[k==="podium"?.75:1.96,.08,.75]} c="#a6a398"/>
 {k==="kitchen_sink"&&<group><B p={[0,1.07,0]} s={[.66,.035,.43]} c="#656d6d"/><C p={[0,1.2,-.23]} r={.025} h={.26} c="#c5c7bd"/><B p={[0,1.32,-.14]} s={[.05,.05,.18]} c="#c5c7bd"/></group>}
 </group>;
 if(k==="hay_bale")return <group><PaintedBox position={[0,.39,0]} size={[1.06,.78,.68]} material="grass" color="#d7bd74"/>{[-.28,.28].map(x=><B key={x} p={[x,.4,.35]} s={[.035,.79,.02]} c="#7a6239"/>)}</group>;
 if(k==="barn_beam"||k==="barn_crossbeam")return <PaintedBox position={[0,0,0]} size={k==="barn_beam"?[.24,3.4,.25]:[3.8,.24,.25]} material="beam"/>;
 if(k==="garage_shutter")return <group>{Array.from({length:14},(_,i)=><B key={i} p={[0,-1.23+i*.18,0]} s={[2.55,.17,.08]} c={i%2?"#888e89":"#969c97"}/>)}</group>;
 if(k==="luggage_trolley"||k==="hotel_luggage_cart")return <group><B p={[0,.28,0]} s={[1.06,.10,.60]} c="#725e45"/>{[-1,1].map(x=><C key={x} p={[x*.37,.14,.27]} r={.14} h={.09} rot={[Math.PI/2,0,0]} c="#383a36"/>)}<B p={[-.48,.78,0]} s={[.06,1,.07]} c="#77766a"/><B p={[-.48,1.26,0]} s={[.09,.07,.49]} c="#77766a"/></group>;
 if(k==="tent")return <group><mesh position={[0,.76,0]} rotation={[0,0,Math.PI/2]} castShadow><cylinderGeometry args={[.95,.95,2.2,3]}/><meshToonMaterial color="#a49872"/></mesh><B p={[0,.04,0]} s={[2.2,.08,1.65]} c="#766e55"/></group>;
 return null;
};
