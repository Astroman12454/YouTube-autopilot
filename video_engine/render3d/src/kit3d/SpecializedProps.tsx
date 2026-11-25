// Original ORYNAX modular historical scenery. No external assets or render service.
import React from "react";
import {Vec3,clamp,M} from "./motion";
import {PaintedBox,WindowFrame} from "./Environment";
const B:React.FC<{p:Vec3;s:Vec3;c:string}>=({p,s,c})=><mesh position={p} castShadow receiveShadow><boxGeometry args={s}/><meshToonMaterial color={c}/></mesh>;
const C:React.FC<{p:Vec3;r:number;h:number;c:string;rot?:Vec3}>=({p,r,h,c,rot=[0,0,0]})=><mesh position={p} rotation={rot} castShadow receiveShadow><cylinderGeometry args={[r,r,h,16]}/><meshToonMaterial color={c}/></mesh>;
const S:React.FC<{p:Vec3;s:Vec3;c:string}>=({p,s,c})=><mesh position={p} scale={s} castShadow><icosahedronGeometry args={[1,1]}/><meshToonMaterial color={c}/></mesh>;
export const SPECIAL_MODELS=["train_carriage","city_bus","rail_tracks","luggage_trolley","hotel_luggage_cart","streetlamp","gas_streetlamp","tree","pine","bush","rock","fence","farmhouse","wood_cabin","period_shopfront","hospital_bed","privacy_screen","warehouse_rack","counter","kitchen_sink","barn_beam","barn_crossbeam","hay_bale","garage_shutter","garage_workbench","sofa","church_pew","podium","diner_booth","cinema_seats","tent","microscope","typewriter","cash_register","chess_table","early_public_call_box","marquee","fingerprint_kit","evidence_bag","map_pinned","poster"] as const;
const Rail:React.FC<{length?:number;gauge?:number}>=({length=12,gauge=1.42})=> <group>
 {[-gauge/2,gauge/2].map(z=><B key={z} p={[0,.11,z]} s={[length,.11,.08]} c="#777b7c"/>)}
 {Array.from({length:Math.max(1,Math.floor(length/.5))},(_,i)=><B key={i} p={[-length/2+.25+i*.5,.04,0]} s={[.21,.08,gauge+.53]} c="#64513b"/>)}
 </group>;
const Transit:React.FC<{bus:boolean;distance?:number}>=({bus,distance=0})=>{
 const len=bus?6.2:8.2,base=bus?.37:.65,h=bus?2.55:2.9,n=bus?5:7,c=bus?"#846143":"#516057";
 return <group>
  <B p={[0,base+h*.49,0]} s={[len,h,1.95]} c={c}/>
  <B p={[0,base+h,0]} s={[len+.08,.16,2.01]} c="#c6bfae"/>
  <B p={[0,base+.55,1.0]} s={[len,.09,.045]} c="#ccb88a"/>
  {Array.from({length:n},(_,i)=><group key={i} position={[-len*.37+i*(len*.74/(n-1)),base+h*.69,1.005]}>
   <B p={[0,0,0]} s={[len/n*.64,.76,.06]} c="#d8d2bc"/><B p={[0,0,.04]} s={[len/n*.54,.64,.025]} c="#718d95"/>
   <B p={[0,0,.06]} s={[.035,.64,.025]} c="#ddd3b7"/>
  </group>)}
  {[-1,1].flatMap(x=>[-1,1].map(z=><group key={x+":"+z} position={[x*len*.34,bus?.39:.32,z*.83]} rotation={[0,0,-distance/(bus?.39:.32)]}>
   <C p={[0,0,0]} r={bus?.39:.32} h={.22} rot={[Math.PI/2,0,0]} c="#2e3030"/>
   <C p={[0,0,z*.13]} r={.16} h={.05} rot={[Math.PI/2,0,0]} c="#96978f"/><B p={[0,0,z*.16]} s={[.035,.27,.025]} c="#67685e"/>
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
const Seats:React.FC<{kind:string}>=({kind})=>kind==="cinema_seats"?<group>
 {[-.57,0,.57].map(x=><group key={x} position={[x,0,0]}>
  <B p={[0,.13,0]} s={[.10,.26,.42]} c="#37393e"/>
  <B p={[0,.49,.03]} s={[.50,.17,.51]} c="#92504b"/>
  <group position={[0,.86,-.24]} rotation={[.10,0,0]}><B p={[0,0,0]} s={[.49,.64,.17]} c="#a05c53"/></group>
  {[-.27,.27].map(a=><group key={a}><B p={[a,.50,.01]} s={[.045,.65,.035]} c="#3e3a38"/><B p={[a,.75,.04]} s={[.085,.085,.49]} c="#4d3b33"/></group>)}
 </group>)}
 </group>:<group>
 <B p={[0,.35,0]} s={[1.75,.35,.64]} c="#665247"/><B p={[0,.78,-.27]} s={[1.75,.55,.15]} c="#827063"/>
 {[-.57,0,.57].map(x=><B key={x} p={[x,.54,.05]} s={[.54,.16,.58]} c={kind==="cinema_seats"?"#895049":"#938273"}/>)}
 </group>;
export type MachineCue={at:number;duration:number;kind:"type"|"register"|"scope";rate?:number};
export const machinePhase=(cue:MachineCue|undefined,t:number)=>{
 if(!cue)return {index:-1,press:0,progress:0};
 const start=cue.at+cue.duration*.31,span=cue.duration*.53,dt=t-start,rate=cue.rate??4.5,elapsed=clamp(dt,0,span);
 const i=Math.floor(elapsed*rate),p=elapsed*rate-i;
 return {index:dt>=0&&dt<span?i:-1,press:dt>=0&&dt<span?Math.sin(p*Math.PI):0,progress:clamp(elapsed/Math.max(.01,span))};
};
export const SpecializedProp:React.FC<{kind:string;distance?:number;cue?:MachineCue;t?:number;railLength?:number;railGauge?:number}>=({kind:k,distance=0,cue,t=0,railLength,railGauge})=>{
 const m=machinePhase(cue,t);
 if(k==="rail_tracks")return <Rail length={railLength} gauge={railGauge}/>;
 if(k==="train_carriage"||k==="city_bus")return <Transit bus={k==="city_bus"} distance={distance}/>;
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
 if(k==="microscope")return <group>
 <B p={[0,.035,0]} s={[.30,.07,.32]} c="#474e4b"/><C p={[0,.22,-.08]} r={.043} h={.37} c="#68706b"/>
 <B p={[0,.19,.02]} s={[.22,.04,.18]} c="#343a36"/><C p={[0,.38-.025*m.progress,.01]} r={.045} h={.22} rot={[.32,0,0]} c="#a3a79d"/>
 <group position={[.075,.24,-.065]} rotation={[m.progress*Math.PI*2,0,0]}><C p={[0,0,0]} r={.035} h={.045} rot={[0,0,Math.PI/2]} c="#414742"/><B p={[.026,.02,0]} s={[.008,.014,.008]} c="#a3a79d"/></group>
 <C p={[0,.29,.045]} r={.026} h={.09} c="#3a3e3b"/>
 </group>;
 if(k==="typewriter")return <group>
 <B p={[0,.055,0]} s={[.42,.11,.32]} c="#343b39"/>
 <B p={[0,.13,-.095]} s={[.44,.13,.13]} c="#444945"/>
 {Array.from({length:32},(_,i)=><C key={i} p={[-.16+(i%8)*.045,.12-(m.index>=0&&i===(m.index*11)%32?.014*m.press:0),.015+Math.floor(i/8)*.038]} r={.016} h={.018} c="#d5cfb8"/>)}
 <group position={[-.065+.13*m.progress,0,0]}><C p={[0,.22,-.12]} r={.035} h={.46} rot={[0,0,Math.PI/2]} c="#252b2a"/>
 <B p={[0,.31+.045*m.progress,-.145]} s={[.24,.22,.012]} c="#e4dac3"/></group>
 </group>;
 if(k==="cash_register")return <group><B p={[0,.055,0]} s={[.43,.11,.36]} c="#5d5140"/>
 <B p={[0,.19,-.07]} s={[.39,.23,.20]} c="#8c7c5b"/>
 <B p={[0,.245,.039]} s={[.27,.065,.025]} c="#454e44"/>
 {Array.from({length:15},(_,i)=><C key={i} p={[-.15+i%5*.075,.12-(m.index>=0&&i===(m.index*7)%15?.018*m.press:0),.035+Math.floor(i/5)*.045]} r={.024} h={.025} c="#d4c8ac"/>)}
 <B p={[0,.045,.189]} s={[.12,.025,.025]} c="#c0a879"/></group>;
 if(k==="chess_table")return <group>
 <B p={[0,.78,0]} s={[.83,.08,.83]} c="#664d35"/>
 <B p={[0,.38,0]} s={[.18,.72,.18]} c="#6f5238"/>
 <B p={[0,.06,0]} s={[.51,.10,.51]} c="#6f5238"/>
 {Array.from({length:64},(_,i)=><B key={i} p={[-.315+i%8*.09,.827,-.315+Math.floor(i/8)*.09]} s={[.09,.014,.09]} c={(i%8+Math.floor(i/8))%2?"#79583c":"#d6c9a7"}/>)}
 </group>;
 if(k==="early_public_call_box")return <group>
 <B p={[0,.05,0]} s={[1.02,.10,.91]} c="#77746b"/>
 {[-1,1].flatMap(x=>[-1,1].map(z=><B key={x+":"+z} p={[x*.43,1.18,z*.39]} s={[.09,2.26,.09]} c="#756f63"/>))}
 <B p={[0,2.31,0]} s={[1.04,.16,.97]} c="#b2a695"/>
 <B p={[0,1.17,-.40]} s={[.80,2.15,.07]} c="#b2a695"/>
 {[-1,1].map(x=><group key={x}><B p={[x*.43,.32,0]} s={[.07,.50,.79]} c="#a49783"/><B p={[x*.43,1.47,0]} s={[.04,1.55,.78]} c="#80999e"/></group>)}
 <B p={[0,1.38,-.32]} s={[.22,.43,.14]} c="#303532"/>
 </group>;
 if(k==="marquee")return <group><B p={[0,2.0,0]} s={[3.4,3.9,.4]} c="#8c8072"/>
 <B p={[0,2.64,.46]} s={[3.45,.55,.75]} c="#786849"/>
 <B p={[0,2.64,.85]} s={[3.13,.38,.03]} c="#dccb9f"/>
 {Array.from({length:14},(_,i)=><C key={i} p={[-1.48+i*.23,2.37,.82]} r={.032} h={.035} rot={[Math.PI/2,0,0]} c="#f1dfb8"/>)}
 <B p={[0,.95,.24]} s={[1.30,1.9,.08]} c="#514d42"/></group>;
 if(k==="fingerprint_kit")return <group>
 <B p={[0,.032,0]} s={[.43,.065,.30]} c="#776d5d"/>
 <B p={[0,.068,-.08]} s={[.42,.012,.13]} c="#c4b9a4"/>
 <C p={[-.13,.10,.035]} r={.045} h={.09} c="#454a45"/>
 <C p={[-.13,.151,.035]} r={.049} h={.014} c="#a39c86"/>
 <B p={[.075,.08,.035]} s={[.18,.016,.026]} c="#856b4c"/>
 <B p={[.165,.08,.035]} s={[.047,.03,.047]} c="#3e3b35"/>
 </group>;
 if(k==="evidence_bag")return <group>
 <mesh position={[0,.008,0]} rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[.25,.34]}/><meshStandardMaterial color="#d8ded6" transparent opacity={.62} roughness={.38} side={2}/></mesh>
 <B p={[0,.016,-.15]} s={[.25,.008,.021]} c="#a5ada0"/>
 <B p={[.065,.018,.06]} s={[.08,.004,.07]} c="#e7ddc8"/>
 </group>;
 if(k==="poster")return <group rotation={[0,0,-.025]}>
 <B p={[0,0,0]} s={[.57,.76,.018]} c="#ded3b7"/>
 <B p={[0,.25,.012]} s={[.42,.072,.008]} c="#514c42"/>
 <B p={[0,-.015,.013]} s={[.40,.36,.009]} c="#887361"/>
 {Array.from({length:3},(_,i)=><B key={i} p={[0,-.25+i*.038,.013]} s={[.37-i*.035,.012,.008]} c="#7d7161"/>)}
 </group>;
 if(k==="map_pinned")return <group>
 <B p={[0,0,0]} s={[1.22,.84,.035]} c="#d0c4a8"/>
 <B p={[0,0,.021]} s={[1.13,.75,.007]} c="#ded5bf"/>
 {Array.from({length:5},(_,i)=><B key={i} p={[0,-.3+i*.15,.03]} s={[1.12,.008,.004]} c="#b5ad98"/>)}
 {Array.from({length:7},(_,i)=><B key={i} p={[-.48+i*.16,0,.031]} s={[.008,.74,.004]} c="#b5ad98"/>)}
 {/* Neutral cartographic grid only, no fabricated locations or evidence pins. */}
 </group>;
 return null;
};
