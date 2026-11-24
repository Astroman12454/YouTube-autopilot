/**
 * Compositor de escenas generadas: el sistema (director visual con IA) describe cada escena en un JSON
 * (tipo de lugar, paredes, suelo, fondo, luz y una lista de piezas colocadas) y este componente la dibuja
 * con el mismo estilo de ilustración (tinta, paleta apagada, sombreado plano).
 * No hay habitaciones prefabricadas: cada lugar se compone a partir de piezas paramétricas.
 */
import React from "react";
import { useStick, StickThemeCtx } from "./Stickman";

export type GenItem = {
  type: string;
  x: number;                                   // 0–1 de izquierda a derecha
  layer: "wall" | "back" | "mid" | "front";    // pared, al fondo, en medio (detrás de personajes), primer plano
  y?: number;                                  // solo pared: 0 (arriba) – 1 (abajo)
  scale?: number;                              // 0.5–1.8
  color?: string;
  flip?: boolean;
  text?: string; // source-backed wall inscription
};
export type GenSpec = {
  kind: "interior" | "exterior";
  time: "day" | "dusk" | "night";
  weather?: "clear" | "rain" | "snow" | "fog";
  wall?: { style: string; color: string };
  floor?: { style: string; color: string };
  backdrop?: "city" | "suburb" | "forest" | "hills" | "water" | "desert" | "none";
  light?: { type: string; x: number; color?: string; shadow?: "soft" | "hard"; haze?: boolean };
  tint?: string;                               // sesgo de paleta de la escena (tónica / continuidad)
  density?: "low" | "medium" | "high";
  items: GenItem[];
};

const W = 1080;
const H = 1920;
export const GEN_GROUND = 1390;
const INK = "#1d1a17";
const SW = 6;

function shade(hex: string, k: number) {
  const h = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : "#777777";
  const n = parseInt(h.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
}
const rnd = (i: number) => ((Math.sin(i * 127.1) * 43758.5453) % 1 + 1) % 1;

/* ------------------------------------------------------------- piezas de suelo */
// Todas dibujan con la base en (0,0) y crecen hacia arriba (y negativa).
const FLOOR: Record<string, (c: string, t: number) => React.ReactNode> = {
  // Rural historical mystery kit. Every piece shares GEN_GROUND and ink palette.
  train_carriage: (c) => <g stroke={INK} strokeWidth={6}>
    <rect x={-475} y={-415} width={950} height={345} rx={26} fill={c}/>
    <path d="M -445 -407 Q 0 -460 445 -407" stroke="#434a50" strokeWidth={20} fill="none"/>
    {[-333,-165,3,171,339].map(x=><g key={x}><rect x={x-61} y={-340} width={122} height={115} rx={9} fill="#657781"/><path d={`M ${x-50} -325 l 45 87`} stroke="#b7c2c4" strokeWidth={5} opacity={.45}/></g>)}
    <path d="M -463 -165 H 463" stroke="#a1a5a4" strokeWidth={12}/>
    {[-320,-220,220,320].map(x=><g key={x}><circle cx={x} cy={-45} r={41} fill="#24292d"/><circle cx={x} cy={-45} r={17} fill="#82888a"/></g>)}
    <path d="M -475 -55 H 475" stroke="#41494c" strokeWidth={18}/>
  </g>,
  city_bus: (c) => <g stroke={INK} strokeWidth={6}>
    <rect x={-445} y={-375} width={890} height={315} rx={27} fill={c}/>
    <path d="M -423 -344 H 422 V -228 H -423 Z" fill="#56666f"/>
    {[-275,-105,65,235].map(x=><path key={x} d={`M ${x} -344 V -228`} strokeWidth={10}/>)}
    <rect x={315} y={-221} width={98} height={151} fill="#414b50"/>
    <path d="M 364 -221 V -70 M -431 -186 H 309" stroke="#9ba3a4" strokeWidth={7}/>
    {[-275,278].map(x=><g key={x}><circle cx={x} cy={-60} r={56} fill="#161a1e"/><circle cx={x} cy={-60} r={24} fill="#889095"/></g>)}
    <rect x={419} y={-129} width={20} height={30} rx={5} fill="#f1e5bb"/>
  </g>,
  luggage_trolley: (c) => <g stroke={INK} strokeWidth={5}>
    <path d="M -105 -33 H 113 L 143 -265 H 105" fill="none" stroke="#889397" strokeWidth={14}/>
    <rect x={-102} y={-51} width={212} height={22} fill="#69757a"/>
    <rect x={-75} y={-162} width={151} height={111} rx={10} fill={c}/>
    <rect x={-51} y={-238} width={111} height={76} rx={8} fill="#777575"/>
    <path d="M -10 -243 V -253 H 24 V -243" fill="none"/>
    {[-82,89].map(x=><circle key={x} cx={x} cy={-15} r={12} fill="#34393c"/>)}
  </g>,
  warehouse_rack: (c) => <g stroke={INK} strokeWidth={5}>
    <path d="M -168 0 V -530 M 168 0 V -530 M -168 -10 H 168 M -168 -180 H 168 M -168 -350 H 168 M -168 -530 H 168" fill="none" stroke="#687176" strokeWidth={15}/>
    {[[-110,-180],[29,-180],[-100,-350],[24,-350]].map(([x,y],i)=><g key={i}><rect x={x} y={y-111} width={108} height={111} fill={c}/><path d={`M ${x+53} ${y-111} V ${y}`} stroke="#545658" strokeWidth={5}/><rect x={x+13} y={y-35} width={30} height={15} fill="#c4c3b7"/></g>)}
  </g>,
  hotel_luggage_cart: (c) => <g stroke={INK} strokeWidth={5}>
    <path d="M -125 -35 V -330 Q 0 -460 125 -330 V -35 M -125 -35 H 125" fill="none" stroke="#a29b86" strokeWidth={13}/>
    <rect x={-145} y={-49} width={290} height={24} rx={6} fill="#626769"/>
    {[-110,110].map(x=><circle key={x} cx={x} cy={-14} r={11} fill="#32373a"/>)}
    <rect x={-98} y={-155} width={187} height={106} rx={9} fill={c}/>
    <path d="M -28 -156 V -172 H 25 V -156" fill="none" strokeWidth={9}/>
  </g>,
  hospital_bed: (c) => <g stroke={INK} strokeWidth={6}>
    <rect x={-246} y={-160} width={492} height={38} rx={9} fill="#aeb8bb"/>
    <rect x={-239} y={-201} width={478} height={48} rx={12} fill="#d9ddda"/>
    <rect x={-226} y={-222} width={115} height={24} rx={10} fill="#eceeed"/>
    <path d="M -245 -120 V -290 M 245 -120 V -245 M -220 -122 V -32 M 220 -122 V -32" stroke="#70797e" strokeWidth={15}/>
    <path d="M -160 -156 V -110 H 170 V -156" fill="none" stroke="#899296" strokeWidth={9}/>
    {[-220,220].map(x=><circle key={x} cx={x} cy={-18} r={15} fill="#34383b"/>)}
  </g>,
  privacy_screen: (c) => <g stroke={INK} strokeWidth={5}>
    <path d="M -145 -15 V -465 H 145 V -15 M 0 -465 V -25" fill="none" stroke="#81878b" strokeWidth={12}/>
    <path d="M -136 -450 H 136 V -55 H -136 Z" fill={c}/>
    {[-110,-65,-20,25,70,115].map(x=><path key={x} d={`M ${x} -445 Q ${x+12} -255 ${x} -57`} stroke="#9b9d9e" opacity={.48} fill="none"/>)}
    {[-145,145].map(x=><path key={x} d={`M ${x-25} -5 H ${x+25}`} strokeWidth={12}/>)}
  </g>,
  filing_cabinet: (c) => <g stroke={INK} strokeWidth={5}>
    <rect x={-90} y={-410} width={180} height={410} rx={4} fill={c}/>
    {[0,1,2,3].map(i=><g key={i}><rect x={-80} y={-397+i*99} width={160} height={91} fill="#777e81"/><rect x={-22} y={-379+i*99} width={44} height={18} rx={3} fill="#c7cdcd"/><path d={`M -20 ${-343+i*99} H 20`} strokeWidth={9}/></g>)}
  </g>,
  interview_table: (c) => <g stroke={INK} strokeWidth={6}>
    <rect x={-205} y={-188} width={410} height={34} rx={4} fill={c}/>
    <path d="M -173 -154 V 0 M 173 -154 V 0" stroke="#555c60" strokeWidth={25}/>
    <path d="M -170 -25 H 170" stroke="#53595c" strokeWidth={12}/>
  </g>,
  kitchen_sink: (c) => <g stroke={INK} strokeWidth={5}>
    <rect x={-180} y={-240} width={360} height={240} fill={c}/>
    <rect x={-194} y={-252} width={388} height={30} rx={5} fill="#b0b4b4"/>
    <ellipse cy={-240} rx={92} ry={15} fill="#717b81"/>
    <path d="M -15 -253 V -300 Q -15 -329 17 -329 Q 39 -329 39 -295" fill="none" stroke="#adb4b8" strokeWidth={12}/>
    <path d="M 0 -222 V -10 M -165 -72 H 165" stroke="#54585a"/>
    <path d="M -35 -185 H -16 M 16 -185 H 35" strokeWidth={8}/>
  </g>,
  waiting_seats: (c) => <g stroke={INK} strokeWidth={6}>
    <path d="M -225 -95 H 225 M -170 -95 V 0 M 170 -95 V 0" stroke="#5e6669" strokeWidth={19}/>
    {[-150,0,150].map(x=><g key={x} transform={`translate(${x} 0)`}><rect x={-66} y={-260} width={132} height={151} rx={17} fill={c}/><rect x={-69} y={-123} width={138} height={31} rx={9} fill={c}/></g>)}
  </g>,
  farmhouse: (c, t) => <g stroke={INK} strokeWidth={7}>
    <path d="M -370 -470 L 0 -760 L 370 -470 Z" fill="#382b25" />
    <path d="M -415 -479 L 0 -786 L 415 -479" fill="none" stroke="#201a17" strokeWidth={22} />
    {[-235, -155, -75, 0, 75, 155, 235].map((x, i) =>
      <path key={i} d={`M ${x} ${-760 + Math.abs(x) * .82} L ${x + 24} ${-760 + Math.abs(x + 24) * .82 + 8}`}
        stroke="#75604a" strokeWidth={7} opacity={.5} />)}
    <rect x={175} y={-750} width={82} height={176} fill="#5d4437" />
    <rect x={-357} y={-84} width={715} height={82} fill="#3f332a" opacity={0.75} />
    <path d="M -325 -470 L 325 -470 L 325 0 L -325 0 Z" fill={c} />
    {[-230, -85, 85, 230].map((x) => <rect key={x} x={x - 11} y={-455} width={22} height={455} fill="#392b22" strokeWidth={3} />)}
    <rect x={-240} y={-365} width={130} height={164} fill="#18212b" />
    <rect x={112} y={-365} width={130} height={164} fill="#161f29" />
    <path d="M -175 -365 V -200 M 175 -365 V -200" stroke="#77593f" strokeWidth={12} />
    <path d="M -245 -365 V -201 M -106 -365 V -201 M 108 -365 V -201 M 245 -365 V -201" stroke="#36281e" strokeWidth={10} />
    <path d="M -242 -455 H 242 M -240 -180 H -110 M 112 -180 H 243" stroke="#9c8063" strokeWidth={11} />
    <path d="M -345 -470 L -340 -18 M 340 -470 L 345 -18" stroke="#3b2921" strokeWidth={13} />
    <rect x={-65} y={-280} width={130} height={280} fill="#31241e" />
    <circle cx={36} cy={-140} r={9} fill="#d3a768" strokeWidth={2} />
    <path d="M -390 -472 L 0 -780 L 390 -472" fill="none" stroke="#181616" strokeWidth={17} />
    {[-250, 250].map((x) => <path key={x} d={`M ${x} -457 L ${x} -30`} stroke="#806447" strokeWidth={5} />)}
  </g>,
  rustic_table: (c) => <g stroke={INK} strokeWidth={6}>
    <rect x={-210} y={-180} width={420} height={36} fill={c} />
    <path d="M -175 -144 L -190 0 M 175 -144 L 190 0" stroke="#49352a" strokeWidth={24} />
    <path d="M -175 -105 L 175 -105" stroke="#3d2d24" strokeWidth={14} />
  </g>,
  stool: (c) => <g stroke={INK} strokeWidth={5}><ellipse cy={-140} rx={90} ry={27} fill={c} />
    <path d="M -65 -120 L -85 0 M 65 -120 L 85 0 M -70 -35 L 70 -35" stroke="#4b3525" strokeWidth={17} />
  </g>,
  rustic_chest: (c) => <g stroke={INK} strokeWidth={7}><rect x={-150} y={-210} width={300} height={210} rx={8} fill={c} />
    <rect x={-164} y={-235} width={328} height={42} fill="#685039" />
    <path d="M -80 -196 V -10 M 80 -196 V -10" stroke="#34281e" strokeWidth={15} />
    <rect x={-28} y={-145} width={56} height={32} rx={5} fill="#b29b72" />
  </g>,
  hay_bale: (c) => <g stroke={INK} strokeWidth={4}><path d="M -170 -128 Q -160 -170 -100 -172 L 112 -166 Q 173 -153 172 -100 L 158 0 L -171 0 Z" fill={c || "#9b8150"} />
    {[-85, 25, 95].map((x) => <path key={x} d={`M ${x} -165 L ${x + 9} -10`} stroke="#beac79" strokeWidth={7} />)}
    <path d="M -170 -77 H 172" stroke="#806d4e" strokeWidth={8} />
  </g>,
  oil_lantern: (c, t) => <g stroke={INK} strokeWidth={5}><ellipse cx={0} cy={-177} rx={160} ry={135} fill="#edac4f" opacity={0.1 + 0.02 * Math.sin(t * 4)} stroke="none" />
    <path d="M -45 -130 L -34 -290 L 34 -290 L 45 -130 Z" fill="#dca45b" opacity={0.76} />
    <path d="M -47 -300 L -60 -168 L 60 -168 L 47 -300 M -45 -130 H 45" fill="none" stroke="#4f4540" strokeWidth={14} />
    <path d="M -35 -299 Q 0 -345 35 -299" fill="none" stroke="#4f4540" strokeWidth={10} />
    <path d="M -35 -128 H 35" stroke="#3d322b" strokeWidth={18} />
  </g>,
  // The handle terminates at the shared floor anchor (local y=0), not
  // twenty pixels in mid-air. Contact shadow follows that anchor/camera depth.
  farm_mattock: () => <g strokeLinecap="round">
    <ellipse cx={-110} cy={5} rx={43} ry={11} fill="#090a0b" opacity={0.5} />
    <path d="M -110 0 L 90 -265" stroke="#30271c" strokeWidth={29} />
    <path d="M -110 0 L 90 -265" stroke="#795536" strokeWidth={20} />
    <path d="M 28 -290 Q 80 -285 144 -240 L 160 -262 Q 108 -315 64 -321 Z" fill="#777b7c" stroke={INK} strokeWidth={7} />
  </g>,
  mud_tracks: () => <g fill="#25211d" opacity={0.78}>{[0, 1, 2, 3, 4].map((i) => <g key={i} transform={`translate(${-150 + i * 72} ${-10 - (i % 2) * 14}) rotate(${i % 2 ? -18 : 14})`}>
    <ellipse rx={24} ry={13} /><ellipse cy={-18} rx={20} ry={9} /></g>)}</g>,
  old_latch: (c) => <g stroke={INK} strokeWidth={5}><rect x={-110} y={-130} width={220} height={130} fill={c} />
    <rect x={-100} y={-100} width={170} height={22} fill="#a29a80" /><circle cx={75} cy={-88} r={17} fill="#34302a" /></g>,
  // Reusable murder-case scenery: neutral silhouettes, no simulated violence.
  wood_cabin: (c) => <g stroke={INK} strokeWidth={7}>
    <path d="M -330 -455 L 0 -700 L 330 -455 Z" fill="#332a25"/>
    <rect x={-294} y={-460} width={588} height={460} fill={c}/>
    {Array.from({length:13}).map((_,i)=><line key={i} x1={-286} y1={-430+i*36} x2={286} y2={-430+i*36} stroke={shade(c,.7)} strokeWidth={8}/>)}
    <rect x={-85} y={-245} width={170} height={245} fill="#312b27"/>
    <rect x={-236} y={-370} width={110} height={120} fill="#222d37"/>
    <path d="M -232 -310 H -128 M -181 -367 V -250" stroke="#99856a" strokeWidth={8}/>
    <rect x={-314} y={-20} width={628} height={20} fill="#5d5144"/>
  </g>,
  period_shopfront: (c) => <g stroke={INK} strokeWidth={7}>
    <rect x={-330} y={-530} width={660} height={530} fill={c}/>
    <rect x={-270} y={-385} width={285} height={325} fill="#394c52"/>
    <rect x={65} y={-385} width={200} height={385} fill="#4b342c"/>
    <rect x={-350} y={-557} width={700} height={88} fill="#716049"/>
    <path d="M -336 -460 L -265 -403 L -194 -460 L -123 -403 L -52 -460 L 19 -403 L 90 -460 L 161 -403 L 232 -460 L 315 -403" fill="none" stroke="#d9b996" strokeWidth={22}/>
    <path d="M -121 -385 V -60 M -265 -225 H 15" stroke="#a0a9a3" strokeWidth={12}/>
  </g>,
  horse_cart: (c) => <g stroke={INK} strokeWidth={7}>
    <path d="M -310 -135 L 240 -135 L 190 -285 L -240 -285 Z" fill={c} />
    <rect x={-250} y={-305} width={440} height={28} fill={shade(c, 1.13)} />
    {[-220,175].map(x=><g key={x}><circle cx={x} cy={-62} r={70} fill="#332d27"/><circle cx={x} cy={-62} r={50} fill="#b18d60" />
      <path d={"M "+(x-46)+" -62 H "+(x+46)+" M "+x+" -108 V -16"} stroke="#57432f" strokeWidth={9}/></g>)}
    <path d="M 210 -210 L 450 -230 M 210 -175 L 450 -180" stroke="#6b4b31" strokeWidth={16}/>
  </g>,
  gas_streetlamp: (c) => <g stroke={INK} strokeWidth={6}>
    <rect x={-13} y={-715} width={26} height={715} fill="#292c2f"/>
    <path d="M -83 -760 L 83 -760 L 57 -620 L -57 -620 Z" fill="#dbb46e"/>
    <path d="M -75 -767 L 0 -841 L 75 -767" fill="#30312e"/>
    <ellipse cy={-645} rx={110} ry={100} fill="#ffdfac" opacity={.15} stroke="none"/>
  </g>,
  church_pew: (c) => <g stroke={INK} strokeWidth={6}>
    <rect x={-300} y={-220} width={600} height={55} fill={c}/>
    <rect x={-295} y={-130} width={590} height={64} fill={shade(c,.83)}/>
    <path d="M -270 -66 L -288 0 M 270 -66 L 288 0 M -300 -268 V -73 M 300 -268 V -73" strokeWidth={22}/>
  </g>,
  cinema_seats: (c) => <g stroke={INK} strokeWidth={6}>
    {[-160,0,160].map(x=><g key={x}>
      <rect x={x-70} y={-275} width={140} height={200} rx={18} fill={c}/>
      <rect x={x-82} y={-124} width={164} height={88} rx={14} fill={shade(c,1.16)}/>
      <path d={"M "+(x-76)+" -115 V 0 M "+(x+76)+" -115 V 0"} stroke="#3b302d" strokeWidth={16}/>
    </g>)}
  </g>,
  diner_booth: (c) => <g stroke={INK} strokeWidth={6}>
    <rect x={-286} y={-320} width={572} height={180} rx={12} fill={c}/>
    <rect x={-305} y={-155} width={610} height={125} rx={17} fill={shade(c,1.13)}/>
    <rect x={-305} y={-36} width={610} height={36} fill="#302e2d"/>
    {[-180,-60,60,180].map(x=><line key={x} x1={x} y1={-310} x2={x} y2={-143} stroke="#efdeca" strokeWidth={4} opacity={.25}/>)}
  </g>,
  rail_tracks: () => <g strokeLinecap="round">
    {[-155,-90,-25].map(y=><line key={y} x1={-340} y1={y} x2={340} y2={y} stroke="#796b58" strokeWidth={20}/>)}
    <path d="M -245 -215 L -150 0 M 245 -215 L 150 0" fill="none" stroke="#8e9498" strokeWidth={17}/>
  </g>,
  evidence_marker: () => <g stroke={INK} strokeWidth={5}>
    <path d="M -60 -96 L 10 -96 L 74 0 L -60 0 Z" fill="#deb73c"/>
    <path d="M 10 -96 V 0" fill="none"/>
    <rect x={-22} y={-75} width={28} height={12} fill="#393329" stroke="none"/>
  </g>,
  // Reusable early-20th-century chess-club table, showing a full 8x8
  // perspective chessboard. Decorative pieces are deliberately absent:
  // an exact game position was NOT verified by historical sources.
  chess_table: (c) => <g stroke={INK} strokeWidth={5}>
    <ellipse cx={0} cy={5} rx={234} ry={22} fill="#121317" opacity={.27} stroke="none"/>
    <rect x={-220} y={-156} width={440} height={32} rx={5} fill={c}/>
    <path d="M -192 -125 L -211 0 M 192 -125 L 211 0" strokeWidth={24}/>
    <path d="M -190 -78 H 190" strokeWidth={12} stroke={shade(c,.65)}/>
    <g transform="translate(-120 -213) skewX(-10) scale(1 0.25)" stroke="none">
      <rect x={-12} y={-12} width={264} height={264} fill="#332721"/>
      {Array.from({length:8}).map((_,i)=>Array.from({length:8}).map((_,j)=>
        <rect key={i*8+j} x={i*30} y={j*30} width={30} height={30}
          fill={(i+j)%2?"#704c39":"#e4c89e"}/>))}
      <rect x={0} y={0} width={240} height={240} fill="none"
        stroke="#9a7c56" strokeWidth={8}/>
    </g>
  </g>,
  garage_workbench: (c) => <g stroke={INK} strokeWidth={6}>
    <rect x={-300} y={-210} width={600} height={38} fill={c}/>
    <path d="M -266 -172 V 0 M 266 -172 V 0" strokeWidth={28}/>
    <rect x={-228} y={-159} width={456} height={99} fill="#66625b" opacity={.4}/>
  </g>,
  table: (c) => <g><rect x={-170} y={-150} width={340} height={26} fill={c} stroke={INK} strokeWidth={SW} />
    <rect x={-150} y={-124} width={20} height={124} fill={shade(c, 0.7)} /><rect x={130} y={-124} width={20} height={124} fill={shade(c, 0.7)} /></g>,
  desk: (c) => <g><rect x={-200} y={-160} width={400} height={30} fill={c} stroke={INK} strokeWidth={SW} />
    <rect x={-190} y={-130} width={130} height={130} fill={shade(c, 0.75)} stroke={INK} strokeWidth={SW} />
    {[0, 1, 2].map((i) => <rect key={i} x={-170} y={-118 + i * 40} width={90} height={28} fill={shade(c, 0.85)} stroke={INK} strokeWidth={3} />)}
    <rect x={170} y={-130} width={20} height={130} fill={shade(c, 0.7)} /></g>,
  counter: (c) => <g><rect x={-300} y={-200} width={600} height={200} fill={shade(c, 0.8)} stroke={INK} strokeWidth={SW} />
    <rect x={-320} y={-224} width={640} height={30} fill={c} stroke={INK} strokeWidth={SW} /></g>,
  chair: (c) => <g stroke={INK} strokeWidth={SW} fill={c}><rect x={-60} y={-120} width={120} height={20} /><rect x={-60} y={-260} width={20} height={160} />
    <rect x={-56} y={-100} width={14} height={100} /><rect x={42} y={-100} width={14} height={100} /></g>,
  armchair: (c) => <g stroke={INK} strokeWidth={SW}><rect x={-120} y={-230} width={240} height={150} rx={30} fill={c} />
    <rect x={-140} y={-130} width={280} height={110} rx={24} fill={shade(c, 1.12)} /><rect x={-120} y={-20} width={20} height={20} fill={INK} /><rect x={100} y={-20} width={20} height={20} fill={INK} /></g>,
  sofa: (c) => <g stroke={INK} strokeWidth={SW}><rect x={-260} y={-240} width={520} height={160} rx={30} fill={c} />
    <rect x={-290} y={-130} width={580} height={110} rx={30} fill={shade(c, 1.12)} /><rect x={-250} y={-20} width={20} height={20} fill={INK} /><rect x={230} y={-20} width={20} height={20} fill={INK} /></g>,
  bed: (c) => <g stroke={INK} strokeWidth={SW}><rect x={-300} y={-260} width={40} height={260} fill={shade(c, 0.7)} />
    <rect x={-290} y={-120} width={580} height={90} fill="#ece6da" /><rect x={-280} y={-150} width={130} height={50} rx={18} fill="#f6f2ea" />
    <rect x={-140} y={-140} width={430} height={70} rx={10} fill={c} /><rect x={-290} y={-30} width={580} height={30} fill={shade(c, 0.6)} /></g>,
  bookshelf: (c) => <g><rect x={-130} y={-520} width={260} height={520} fill={shade(c, 0.8)} stroke={INK} strokeWidth={SW} />
    {[0, 1, 2, 3].map((r) => <g key={r}><rect x={-120} y={-500 + r * 125} width={240} height={12} fill={shade(c, 0.6)} />
      {Array.from({ length: 7 }).map((_, i) => <rect key={i} x={-112 + i * 33} y={-488 + r * 125 + (i % 3) * 8} width={26} height={100 - (i % 3) * 8}
        fill={["#7d2f2a", "#2f4a6b", "#5d6b57", "#b38f4a", "#4a3a5a"][(i + r) % 5]} stroke={INK} strokeWidth={2} />)}</g>)}</g>,
  cabinet: (c) => <g><rect x={-110} y={-420} width={220} height={420} fill={c} stroke={INK} strokeWidth={SW} />
    {[0, 1, 2].map((i) => <g key={i}><rect x={-94} y={-404 + i * 135} width={188} height={120} fill={shade(c, 1.1)} stroke={INK} strokeWidth={3} /><rect x={-20} y={-354 + i * 135} width={40} height={12} fill="#a59d84" /></g>)}</g>,
  floor_lamp: (c, t) => <g><rect x={-6} y={-560} width={12} height={560} fill="#2a2420" /><path d="M -60 -560 L 60 -560 L 40 -640 L -40 -640 Z" fill={c} stroke={INK} strokeWidth={5} />
    <ellipse cx={0} cy={-520} rx={200 + Math.sin(t * 3) * 4} ry={160} fill="rgba(255,205,130,.18)" /></g>,
  plant: (c) => <g><path d="M -50 0 L -60 -110 L 60 -110 L 50 0 Z" fill="#8a5a3c" stroke={INK} strokeWidth={5} />
    {[-50, -20, 10, 40, -35, 25].map((x, i) => <ellipse key={i} cx={x} cy={-160 - (i % 3) * 50} rx={30} ry={70} fill={shade(c, 0.8 + (i % 3) * 0.12)} stroke={INK} strokeWidth={3} transform={`rotate(${x / 2} ${x} ${-160 - (i % 3) * 50})`} />)}</g>,
  tv_crt: (c, t) => <g><rect x={-120} y={-150} width={240} height={150} fill={shade(c, 0.7)} stroke={INK} strokeWidth={SW} />
    <rect x={-130} y={-360} width={260} height={210} rx={20} fill="#3a3a3a" stroke={INK} strokeWidth={SW} />
    <rect x={-104} y={-338} width={190} height={166} rx={14} fill={`rgb(${150 + Math.floor(rnd(Math.floor(t * 10)) * 50)},${170 + Math.floor(rnd(Math.floor(t * 10) + 1) * 40)},200)`} /></g>,
  boxes: (c) => <g stroke={INK} strokeWidth={5}><rect x={-140} y={-110} width={150} height={110} fill={c} /><rect x={10} y={-90} width={130} height={90} fill={shade(c, 0.88)} />
    <rect x={-100} y={-200} width={130} height={90} fill={shade(c, 1.08)} /><line x1={-65} y1={-110} x2={-65} y2={0} stroke={shade(c, 0.6)} strokeWidth={8} /></g>,
  crate: (c) => <g stroke={INK} strokeWidth={5}><rect x={-100} y={-180} width={200} height={180} fill={c} /><path d="M -100 -180 L 100 0 M 100 -180 L -100 0" stroke={shade(c, 0.6)} strokeWidth={10} /></g>,
  barrel: (c) => <g stroke={INK} strokeWidth={5}><rect x={-70} y={-220} width={140} height={220} rx={30} fill={c} />
    {[-180, -40].map((y) => <rect key={y} x={-70} y={y} width={140} height={14} fill={shade(c, 0.55)} />)}</g>,
  safe: (c) => <g stroke={INK} strokeWidth={SW}><rect x={-120} y={-260} width={240} height={260} rx={10} fill={c} /><rect x={-96} y={-236} width={192} height={212} fill={shade(c, 1.12)} />
    <circle cx={0} cy={-130} r={40} fill="#b9bcc0" /><line x1={0} y1={-130} x2={26} y2={-150} strokeWidth={6} /><rect x={60} y={-150} width={18} height={60} fill="#b9bcc0" /></g>,
  trash_can: (c) => <g stroke={INK} strokeWidth={5}><path d="M -55 0 L -65 -170 L 65 -170 L 55 0 Z" fill={c} /><rect x={-72} y={-185} width={144} height={20} rx={6} fill={shade(c, 0.8)} /></g>,
  bench: (c) => <g stroke={INK} strokeWidth={5} fill={c}><rect x={-200} y={-120} width={400} height={22} /><rect x={-200} y={-200} width={400} height={18} /><rect x={-180} y={-98} width={16} height={98} /><rect x={164} y={-98} width={16} height={98} /></g>,
  streetlamp: (c, t) => <g><rect x={-9} y={-760} width={18} height={760} fill="#111" /><rect x={-34} y={-790} width={68} height={40} fill="#f6dca8" stroke={INK} strokeWidth={4} />
    <circle cx={0} cy={-770} r={280 + Math.sin(t * 2) * 6} fill="rgba(255,214,150,.18)" /></g>,
  tree: (c) => <g><rect x={-24} y={-380} width={48} height={380} fill="#4a3424" stroke={INK} strokeWidth={5} />
    {[[-90, -420, 120], [60, -460, 130], [-10, -560, 140], [-120, -540, 90], [110, -560, 90]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={shade(c, 0.8 + i * 0.07)} stroke={INK} strokeWidth={4} />)}</g>,
  // Reusable hollow broadleaf trunk: cavity lip, shaded interior and roots.
  // Opening centered at local (0,-350); physical trunk half-width 138px.
  hollow_tree: (c) => <g strokeLinejoin="round">
    <g fill={shade(c,.76)} stroke={INK} strokeWidth={5}>
      {[[ -160,-690,155],[110,-760,170],[0,-900,180],[-220,-850,120],[210,-870,125]].map(([x,y,r],i)=><circle key={i} cx={x} cy={y} r={r}/>)}
    </g>
    <path d="M -205 0 Q -120 -44 -111 -140 L -126 -510 Q -142 -665 -254 -751 L -200 -800 Q -91 -723 -35 -644 L -12 -916 L 48 -908 L 84 -644 Q 152 -764 252 -792 L 274 -733 Q 140 -657 124 -520 L 128 -129 Q 137 -44 215 0 L 98 -12 L 36 5 L -50 -9 Z" fill="#59422e" stroke={INK} strokeWidth={8}/>
    <path d="M -79 -16 Q -50 -142 -79 -283 M 93 -29 Q 65 -135 90 -243 M -104 -479 Q -66 -593 -82 -680 M 91 -492 Q 49 -608 71 -696" fill="none" stroke="#9b7851" strokeWidth={9} opacity={.7}/>
    <path d="M -65 -210 Q -121 -310 -77 -434 Q -40 -506 13 -491 Q 93 -465 78 -337 Q 67 -242 21 -198 Q -27 -177 -65 -210Z" fill="#2c211a" stroke="#a07c54" strokeWidth={12}/>
    <path d="M -48 -225 Q -79 -310 -50 -418 Q -21 -473 9 -456 Q 65 -429 53 -325 Q 44 -250 11 -217Z" fill="#100e0c"/>
    <path d="M -60 -228 Q -12 -202 35 -222" fill="none" stroke="#694a32" strokeWidth={11}/>
  </g>,
  pine: (c) => <g><rect x={-18} y={-120} width={36} height={120} fill="#4a3424" />
    {[0, 1, 2].map((i) => <path key={i} d={`M ${-150 + i * 30} ${-100 - i * 140} L 0 ${-300 - i * 140} L ${150 - i * 30} ${-100 - i * 140} Z`} fill={shade(c, 0.85 + i * 0.08)} stroke={INK} strokeWidth={4} />)}</g>,
  bush: (c) => <g>{[-70, 0, 70].map((x, i) => <circle key={i} cx={x} cy={-70 - (i % 2) * 20} r={80} fill={shade(c, 0.85 + i * 0.08)} stroke={INK} strokeWidth={4} />)}</g>,
  fence: (c) => <g>{Array.from({ length: 9 }).map((_, i) => <path key={i} d={`M ${-320 + i * 80} 0 L ${-320 + i * 80} -200 L ${-300 + i * 80} -230 L ${-280 + i * 80} -200 L ${-280 + i * 80} 0 Z`} fill={c} stroke={INK} strokeWidth={4} />)}
    <rect x={-330} y={-160} width={660} height={18} fill={shade(c, 0.8)} /><rect x={-330} y={-70} width={660} height={18} fill={shade(c, 0.8)} /></g>,
  car_sedan: (c) => <g><path d="M -360 -40 L -360 -150 Q -330 -190 -240 -200 L -150 -290 L 170 -290 L 250 -200 Q 350 -190 380 -150 L 380 -40 Z" fill={c} stroke={INK} strokeWidth={8} />
    <path d="M -130 -276 L 150 -276 L 210 -205 L -200 -205 Z" fill="#1a2230" stroke={INK} strokeWidth={5} />
    {[-220, 240].map((x) => <g key={x}><circle cx={x} cy={-70} r={66} fill="#0b0b0c" stroke={INK} strokeWidth={8} /><circle cx={x} cy={-70} r={26} fill="#6f737a" /></g>)}
    <rect x={-362} y={-130} width={40} height={30} rx={8} fill="#ffe7a8" stroke={INK} strokeWidth={4} /></g>,
  car_police: (c, t) => <g>{FLOOR.car_sedan(c, t)}<rect x={-60} y={-322} width={56} height={32} fill={Math.floor(t * 3) % 2 ? "#ff3a3a" : "#5a1414"} stroke={INK} strokeWidth={4} />
    <rect x={4} y={-322} width={56} height={32} fill={Math.floor(t * 3) % 2 ? "#16224a" : "#3d6dff"} stroke={INK} strokeWidth={4} /></g>,
  van: (c) => <g><path d="M -380 -40 L -380 -380 L 200 -380 L 300 -240 L 400 -220 L 400 -40 Z" fill={c} stroke={INK} strokeWidth={8} />
    <path d="M 210 -360 L 290 -245 L 210 -245 Z" fill="#1a2230" stroke={INK} strokeWidth={5} />
    {[-240, 260].map((x) => <g key={x}><circle cx={x} cy={-70} r={66} fill="#0b0b0c" stroke={INK} strokeWidth={8} /><circle cx={x} cy={-70} r={26} fill="#6f737a" /></g>)}</g>,
  mailbox: (c) => <g stroke={INK} strokeWidth={5}><rect x={-8} y={-200} width={16} height={200} fill="#3a3a3a" /><path d="M -60 -200 L -60 -260 Q 0 -300 60 -260 L 60 -200 Z" fill={c} /></g>,
  phone_booth: (c) => <g stroke={INK} strokeWidth={SW}><rect x={-110} y={-620} width={220} height={620} fill={c} /><rect x={-86} y={-540} width={172} height={460} fill="#cfe0e6" opacity={0.7} />
    <rect x={-110} y={-660} width={220} height={50} fill={shade(c, 0.8)} /></g>,
  // An EARLY British public call office (1920s–early 1930s), K1-era
  // materials/geometry. This is a generic illustrative telephone kiosk,
  // NOT a claim that the exact Wallace call box was this make or layout.
  // Crucially it must not look like the later 1936 K6 red kiosk.
  early_public_call_box: (c) => <g stroke={INK} strokeWidth={6}>
    <ellipse cx={0} cy={8} rx={155} ry={20} fill="#101218" opacity={.27} stroke="none"/>
    <rect x={-128} y={-676} width={256} height={674} rx={4} fill="#d0c8b7"/>
    <path d="M -150 -675 L 0 -785 L 150 -675 Z" fill="#bcb3a0"/>
    <path d="M -150 -679 L 0 -790 L 150 -679" fill="none" stroke="#544d47" strokeWidth={12}/>
    <circle cx={0} cy={-791} r={13} fill="#c8c1ac"/>
    <rect x={-123} y={-664} width={246} height={65} fill="#ddd7c9"/>
    <rect x={-115} y={-656} width={230} height={46} fill="#e7e0ce"/>
    <text x={0} y={-625} fontFamily="Georgia,serif" fontSize={20} fontWeight={800}
      textAnchor="middle" fill="#443d37" stroke="none" letterSpacing={1.2}>PUBLIC TELEPHONE</text>
    <rect x={-95} y={-585} width={190} height={561} fill="#823e37" strokeWidth={7}/>
    <rect x={-82} y={-567} width={164} height={335} fill="#a8b8b5" opacity={.92}/>
    {[-490,-410,-330,-250].map(y=><line key={y} x1={-82} y1={y} x2={82} y2={y}
      stroke="#7b332d" strokeWidth={10}/>)}
    <rect x={-6} y={-567} width={13} height={335} fill="#7b332d" stroke="none"/>
    <rect x={-73} y={-192} width={146} height={118} fill="#a77a58"/>
    <rect x={-62} y={-185} width={124} height={35} fill="#d8c6a6"/>
    <text x={0} y={-161} textAnchor="middle" fontSize={14}
      fontFamily="Georgia,serif" fill="#4d3530" stroke="none">OPEN ALWAYS</text>
    <circle cx={66} cy={-107} r={8} fill="#d6ac72" strokeWidth={3}/>
    <rect x={-143} y={-16} width={286} height={18} fill="#8f8679" strokeWidth={6}/>
  </g>,
  hydrant: (c) => <g stroke={INK} strokeWidth={5}><rect x={-40} y={-150} width={80} height={150} rx={14} fill={c} /><circle cx={0} cy={-160} r={40} fill={c} /><rect x={-64} y={-110} width={128} height={26} rx={10} fill={shade(c, 0.8)} /></g>,
  door: (c) => <g stroke={INK} strokeWidth={SW}><rect x={-110} y={-520} width={220} height={520} fill={c} /><rect x={-86} y={-490} width={172} height={200} fill={shade(c, 1.1)} />
    <rect x={-86} y={-270} width={172} height={240} fill={shade(c, 1.1)} /><circle cx={70} cy={-260} r={12} fill="#c9a24f" /></g>,
  rock: (c) => <path d="M -140 0 Q -150 -90 -60 -130 Q 30 -170 110 -100 Q 160 -40 140 0 Z" fill={c} stroke={INK} strokeWidth={5} />,
  tent: (c) => <g stroke={INK} strokeWidth={5} strokeLinejoin="round">
    {/* 1960s A-frame canvas tent: dimensional fabric, seam, guy-lines and
        footprint. These are generic construction details, NOT crime evidence. */}
    <ellipse cx={0} cy={9} rx={293} ry={23} fill="#0f191a" stroke="none" opacity={.32}/>
    <path d="M -260 0 L 0 -320 L 260 0 Z" fill={c}/>
    <path d="M 0 -320 L 260 0 L 86 0 Z" fill={shade(c,.73)} stroke="none"/>
    <path d="M -260 0 L 0 -320 L -84 0 Z" fill={shade(c,1.12)} stroke="none" opacity={.65}/>
    <path d="M -260 0 L 0 -320 L 260 0" fill="none" stroke={INK} strokeWidth={8}/>
    <path d="M 0 -320 L 0 -206 M -178 -103 Q -108 -126 -55 -159 M 110 -133 Q 166 -111 201 -72"
      fill="none" stroke={shade(c,1.28)} opacity={.57} strokeWidth={4}/>
    <path d="M -103 0 L 0 -224 L 105 0 Z" fill={shade(c,.62)} stroke="#252323" strokeWidth={6}/>
    <path d="M -39 0 L 0 -155 L 39 0 Z" fill="#11171a" stroke="#3e352f" strokeWidth={5}/>
    <path d="M -91 -5 L -8 -196 M 90 -5 L 8 -196" stroke={shade(c,1.3)} strokeWidth={4} opacity={.65}/>
    <path d="M 0 -320 L -311 -49 M 0 -320 L 311 -49"
      fill="none" stroke="#b4a585" strokeWidth={3} opacity={.73}/>
    <path d="M -317 -50 L -308 -39 L -326 -39 Z M 307 -50 L 316 -39 L 298 -39 Z" fill="#53504a"/>
  </g>,
  boat: (c) => <g stroke={INK} strokeWidth={SW}><path d="M -300 -100 L 300 -100 L 230 0 L -230 0 Z" fill={c} /><rect x={-10} y={-460} width={20} height={360} fill="#4a3424" />
    <path d="M 10 -440 L 220 -140 L 10 -140 Z" fill="#ece6da" /></g>,
  raft: (c) => <g stroke={INK} strokeWidth={5}><ellipse cx={0} cy={-30} rx={240} ry={44} fill={c} /><ellipse cx={0} cy={-44} rx={200} ry={28} fill={shade(c, 1.15)} />
    <rect x={-150} y={-80} width={220} height={12} rx={6} fill="#6e5236" transform="rotate(-18)" /><rect x={-30} y={-90} width={200} height={12} rx={6} fill="#6e5236" transform="rotate(14)" /></g>,
  // Restrained ink-like red mark for verified crime-scene reconstructions.
  // Abstract floor graphic, no simulated wounds, victims or photorealistic gore.
  stylized_red_stain: () => <g>
    <path d="M -128 -15 Q -94 -42 -52 -27 Q -8 -51 28 -25 Q 91 -46 130 -12 Q 103 14 54 9 Q 7 28 -35 11 Q -92 26 -128 -15 Z"
      fill="#833a40" opacity={.74} />
    <path d="M -70 -12 Q -20 -31 12 -14 Q 48 -22 67 -2 Q 14 15 -45 0 Z"
      fill="#a34d4c" opacity={.35} />
  </g>,
  rug: (c) => <ellipse cx={0} cy={-10} rx={300} ry={50} fill={c} stroke={INK} strokeWidth={5} opacity={0.9} />,
  coat_rack: (c) => <g><rect x={-8} y={-520} width={16} height={520} fill={c} /><path d="M -60 0 L 60 0" stroke={INK} strokeWidth={10} />
    <path d="M -50 -500 Q -70 -420 -40 -340 L 40 -340 Q 70 -420 50 -500 Z" fill="#3a332b" stroke={INK} strokeWidth={4} /></g>,
  stretcher: (c) => <g stroke={INK} strokeWidth={5}><rect x={-260} y={-150} width={520} height={30} fill={c} /><rect x={-240} y={-180} width={480} height={30} fill="#ece6da" />
    {[-220, 220].map((x) => <g key={x}><rect x={x - 6} y={-120} width={12} height={100} fill="#8a8f96" /><circle cx={x} cy={-14} r={14} fill="#222" /></g>)}</g>,
  dummy_bed: (c) => <g stroke={INK} strokeWidth={SW}><rect x={-300} y={-200} width={30} height={200} fill={shade(c, 0.7)} />
    <rect x={-290} y={-110} width={580} height={80} fill="#ece6da" /><rect x={-290} y={-30} width={580} height={30} fill={shade(c, 0.6)} />
    <ellipse cx={-200} cy={-150} rx={62} ry={50} fill="#e2c3a0" /><path d="M -262 -160 Q -200 -230 -138 -160 Z" fill="#5a3a24" />
    <path d="M -140 -150 Q 60 -200 270 -150 L 270 -100 L -140 -100 Z" fill={c} /></g>,
  raincoat_raft: () => <g stroke={INK} strokeWidth={5}><ellipse cx={0} cy={-34} rx={270} ry={52} fill="#c99a2e" />
    <ellipse cx={0} cy={-52} rx={220} ry={30} fill="#e3b84a" />{[-150, -60, 30, 120].map((x) => <path key={x} d={`M ${x} -78 L ${x + 30} -10`} stroke="#8a6a1e" strokeWidth={4} />)}
    <rect x={-40} y={-120} width={16} height={90} fill="#6e5236" transform="rotate(-30 -32 -75)" /></g>,
  ladder: (c) => <g stroke={INK} strokeWidth={5} fill={c}><rect x={-80} y={-620} width={20} height={620} transform="rotate(-10 -70 -310)" />
    <rect x={60} y={-620} width={20} height={620} transform="rotate(-10 70 -310)" />{[0, 1, 2, 3, 4, 5, 6].map((i) => <rect key={i} x={-60 + i * 12} y={-80 - i * 80} width={130} height={14} />)}</g>,
  shredder: (c) => <g stroke={INK} strokeWidth={SW}><rect x={-90} y={-240} width={180} height={240} fill={c} /><rect x={-100} y={-280} width={200} height={50} fill={shade(c, 0.75)} />
    <rect x={-70} y={-330} width={140} height={60} fill="#f4f1ea" />{[-50, -25, 0, 25, 50].map((x) => <rect key={x} x={x} y={-230} width={8} height={90} fill="#f4f1ea" strokeWidth={2} />)}</g>,
  file_boxes: (c) => <g stroke={INK} strokeWidth={5}>{[[-190, 0], [-60, 0], [70, 0], [-125, -110], [5, -110], [-60, -220]].map(([x, y], i) => <g key={i}>
    <rect x={x} y={y - 110} width={130} height={110} fill={shade(c, 0.9 + (i % 3) * 0.08)} /><rect x={x + 40} y={y - 80} width={50} height={22} fill="#f4f1ea" strokeWidth={3} /></g>)}</g>,
  camera_tripod: (c) => <g stroke={INK} strokeWidth={5}><line x1={0} y1={-300} x2={-90} y2={0} /><line x1={0} y1={-300} x2={90} y2={0} /><line x1={0} y1={-300} x2={0} y2={0} />
    <rect x={-80} y={-400} width={160} height={100} rx={10} fill={c} /><circle cx={-110} cy={-350} r={40} fill="#8aa0b0" /><circle cx={-20} cy={-440} r={36} fill={shade(c, 0.8)} /><circle cx={50} cy={-440} r={36} fill={shade(c, 0.8)} /></g>,
  marquee: (c, t) => <g stroke={INK} strokeWidth={SW}><rect x={-320} y={-520} width={640} height={520} fill={shade(c, 0.7)} />
    <path d="M -360 -520 L 360 -520 L 300 -680 L -300 -680 Z" fill={c} />{Array.from({ length: 12 }).map((_, i) => <circle key={i} cx={-280 + i * 51} cy={-540} r={11}
    fill={Math.floor(t * 4 + i) % 2 ? "#ffd46a" : "#8a6a2a"} strokeWidth={2} />)}<rect x={-120} y={-360} width={240} height={360} fill="#1d1a17" /></g>,
  vault_door: (c) => <g stroke={INK} strokeWidth={SW}><rect x={-260} y={-560} width={520} height={560} fill={shade(c, 0.7)} />
    <circle cx={0} cy={-280} r={220} fill={c} /><circle cx={0} cy={-280} r={70} fill={shade(c, 1.2)} />{[0, 60, 120, 180, 240, 300].map((a) => <line key={a} x1={0} y1={-280}
    x2={Math.cos(a * Math.PI / 180) * 150} y2={-280 + Math.sin(a * Math.PI / 180) * 150} strokeWidth={10} />)}</g>,
  podium: (c) => <g stroke={INK} strokeWidth={SW}><path d="M -110 0 L -90 -300 L 90 -300 L 110 0 Z" fill={c} /><rect x={-130} y={-330} width={260} height={40} fill={shade(c, 0.8)} />
    <rect x={-6} y={-420} width={12} height={90} fill="#222" /><circle cx={0} cy={-430} r={18} fill="#333" /></g>,
};

/* --------------------------------------------- objetos encima de un mueble */
const TOP: Record<string, (c: string, t: number) => React.ReactNode> = {
  microscope: (c) => <g stroke={INK} strokeWidth={5}>
    <rect x={-68} y={-16} width={136} height={16} rx={5} fill="#4a5156"/>
    <path d="M 25 -20 Q 80 -82 36 -155 L 12 -174" fill="none" stroke="#9ea7aa" strokeWidth={25}/>
    <g transform="translate(-4 -142) rotate(-22)"><rect x={-16} y={-43} width={32} height={81} rx={4} fill={c}/><rect x={-22} y={-48} width={44} height={14} fill="#282c30"/></g>
    <rect x={-52} y={-61} width={86} height={14} fill="#60696d"/><path d="M -15 -108 V -77" strokeWidth={14}/>
  </g>,
  document_tray: (c) => <g stroke={INK} strokeWidth={4}>
    <path d="M -77 -8 L -65 -54 H 65 L 77 -8 Z" fill={c}/>
    <path d="M -58 -47 L 52 -47 L 62 -22 L -64 -22 Z" fill="#dbdcd8"/>
    <path d="M -45 -39 H 40 M -39 -33 H 27" stroke="#92989a" strokeWidth={3}/>
    <path d="M -77 -8 H 77 V 0 H -77 Z" fill="#555c5e"/>
  </g>,

  // Paperwork and investigation tools are illustrative only. Never render
  // fake exact historical text or fingerprints as documentary evidence.
  sealed_envelope: () => <g stroke={INK} strokeWidth={4}>
    <rect x={-112} y={-72} width={224} height={72} rx={3} fill="#ede0c9"/>
    <path d="M -109 -70 L 0 -10 L 109 -70" fill="none" stroke="#968c7a" strokeWidth={3}/>
    <circle cy={-31} r={11} fill="#934b39" stroke="none"/>
  </g>,
  cipher_sheet: () => <g stroke={INK} strokeWidth={4}>
    <rect x={-112} y={-146} width={224} height={146} fill="#e9dfc9"/>
    {Array.from({length:5}).map((_,row)=>Array.from({length:7}).map((_,col)=>
      <g key={row*7+col} transform={"translate("+(-89+col*28)+" "+(-119+row*22)+")"}>
        {(row+col)%3===0?<circle r={7} fill="none" stroke="#4a4a46" strokeWidth={2}/>:
         (row+col)%3===1?<path d="M -7 6 L 0 -6 L 7 6 Z" fill="none" stroke="#4a4a46" strokeWidth={2}/>:
          <path d="M -6 -6 L 6 6 M 6 -6 L -6 6" stroke="#4a4a46" strokeWidth={2}/>}
      </g>))}
  </g>,
  ticket_stub: () => <g stroke={INK} strokeWidth={3}>
    <rect x={-112} y={-68} width={224} height={68} rx={5} fill="#e1c99e"/>
    <line x1={44} y1={-64} x2={44} y2={-5} strokeDasharray="4 7" stroke="#816b4a"/>
    <rect x={-92} y={-51} width={88} height={12} fill="#896d4f" stroke="none"/>
    <rect x={-92} y={-25} width={120} height={8} fill="#896d4f" stroke="none"/>
  </g>,
  fingerprint_kit: (c) => <g stroke={INK} strokeWidth={4}>
    <rect x={-115} y={-86} width={230} height={86} rx={8} fill={c}/>
    <rect x={-35} y={-109} width={70} height={25} rx={8} fill="#484747"/>
    <circle cx={-58} cy={-40} r={24} fill="#bbc5c2"/>
    <path d="M 10 -68 Q 28 -84 44 -59 Q 52 -34 30 -21" fill="none" stroke="#ede7d7" strokeWidth={6}/>
  </g>,
  evidence_bag: () => <g stroke={INK} strokeWidth={4}>
    <rect x={-94} y={-115} width={188} height={115} rx={7} fill="#d7e3df" opacity={.87}/>
    <rect x={-92} y={-110} width={184} height={17} fill="#bbc4be"/>
    <rect x={-55} y={-78} width={110} height={38} fill="#f5f0dc"/>
    {[0,1].map(i=><line key={i} x1={-42} y1={-66+i*15} x2={35} y2={-66+i*15} stroke="#aaa59b" strokeWidth={3}/>)}
  </g>,
  police_notebook: () => <g stroke={INK} strokeWidth={4}>
    <rect x={-87} y={-130} width={174} height={130} rx={5} fill="#d6c7a8"/>
    <rect x={-87} y={-130} width={24} height={130} fill="#434749"/>
    {[0,1,2,3,4].map(i=><line key={i} x1={-48} y1={-108+i*21} x2={66} y2={-108+i*21} stroke="#a1a098" strokeWidth={3}/>)}
  </g>,
  // Period tabletop handset, dial and coiled cord. This is generic
  // 1930s scenery, not an authentic object from a historical crime scene.
  phone: () => <g transform="scale(0.40)" stroke={INK} strokeWidth={10}>
    <ellipse cx={0} cy={10} rx={240} ry={24} fill="#091015" opacity={.32} stroke="none"/>
    <path d="M -230 0 L -187 -213 Q 0 -275 187 -213 L 230 0 Q 0 25 -230 0 Z"
      fill="#24282a" strokeWidth={16}/>
    <path d="M -242 -280 Q -210 -343 -153 -333 L 151 -333 Q 210 -343 242 -280 L 205 -256 Q 0 -302 -205 -256 Z"
      fill="#1b1e20" strokeWidth={16}/>
    <path d="M -208 -279 L -237 -302 M 208 -279 L 237 -302" stroke="#8d8172" strokeWidth={11}/>
    <circle cx={0} cy={-123} r={92} fill="#d7d0be" strokeWidth={10}/>
    <circle cx={0} cy={-123} r={26} fill="#3e4445" strokeWidth={7}/>
    {Array.from({length:10}).map((_,i)=>{
      const a=(Math.PI*2*i)/10-Math.PI/2;
      return <circle key={i} cx={Math.cos(a)*67} cy={-123+Math.sin(a)*67}
        r={13} fill="#353b3d" stroke="#c0b7a3" strokeWidth={3}/>;
    })}
    <path d="M 220 -250 Q 265 -232 241 -202 Q 214 -172 254 -151 Q 285 -134 256 -102"
      fill="none" stroke="#16191a" strokeWidth={17} strokeLinecap="round"/>
    <rect x={-166} y={-25} width={332} height={20} rx={8}
      fill="#3f4648" strokeWidth={5}/>
  </g>,
  typewriter: () => <g stroke={INK} strokeWidth={4}><path d="M -90 0 L -70 -60 L 70 -60 L 90 0 Z" fill="#2d2d2d" /><rect x={-70} y={-100} width={140} height={44} fill="#f4f1ea" /></g>,
  desk_lamp: (c) => <g stroke={INK} strokeWidth={4}><rect x={-40} y={-12} width={80} height={12} fill="#333" /><path d="M 0 -12 L 30 -110 L -10 -150" fill="none" strokeWidth={8} />
    <path d="M -60 -170 L 20 -150 L -10 -110 Z" fill={c} /><ellipse cx={-30} cy={-80} rx={140} ry={100} fill="rgba(255,205,130,.2)" stroke="none" /></g>,
  papers: () => <g stroke={INK} strokeWidth={3}><rect x={-80} y={-14} width={150} height={14} fill="#efe6cf" transform="rotate(-4)" /><rect x={-60} y={-24} width={150} height={12} fill="#f4f1ea" transform="rotate(3)" /></g>,
  // A message physically written on an envelope was described in Wallace
  // and Beattie's case statements. These lines are decorative blanks, NOT
  // a facsimile of Beattie's actual note or a fake handwritten quotation.
  written_message_envelope: () => <g transform="translate(0 -98)" stroke={INK} strokeWidth={4}>
    <rect x={-117} y={-56} width={234} height={140} rx={6}
      fill="#e6d8b9" transform="rotate(-6)"/>
    <path d="M -111 -45 L 0 26 L 111 -45" fill="none" stroke="#b6a183" strokeWidth={4}
      transform="rotate(-6)"/>
    <g transform="rotate(-6)">
      <rect x={-81} y={25} width={165} height={8} rx={2} fill="#7b6858" stroke="none"/>
      <rect x={-69} y={42} width={143} height={7} rx={2} fill="#988570" stroke="none"/>
      <rect x={-81} y={57} width={128} height={7} rx={2} fill="#988570" stroke="none"/>
    </g>
  </g>,
  // Illustrative diary: the source says Wallace copied the address into his
  // diary; no exact original pages or readable, invented handwritten text.
  period_diary: () => <g transform="translate(0 -30)" stroke={INK} strokeWidth={4}>
    <rect x={-130} y={-150} width={260} height={178} rx={8} fill="#62493c"/>
    <rect x={-113} y={-142} width={223} height={161} rx={5} fill="#eee6ce"/>
    <path d="M 1 -143 L 1 18" stroke="#ac967e" strokeWidth={4}/>
    {[0,1,2,3,4].map(i=><g key={i}>
      <line x1={-93} y1={-108+i*27} x2={-15} y2={-108+i*27}
        stroke="#a79a83" strokeWidth={3}/>
      <line x1={17} y1={-108+i*27} x2={91} y2={-108+i*27}
        stroke="#a79a83" strokeWidth={3}/>
    </g>)}
  </g>,

  cash: () => <g stroke={INK} strokeWidth={3}>{[0, 1, 2].map((i) => <rect key={i} x={-60 + i * 8} y={-14 - i * 12} width={120} height={14} fill="#a9b996" />)}</g>,
  bottle: (c) => <g stroke={INK} strokeWidth={4}><rect x={-22} y={-90} width={44} height={90} rx={10} fill={c} /><rect x={-10} y={-120} width={20} height={34} fill={shade(c, 0.8)} /></g>,
  computer_crt: () => <g stroke={INK} strokeWidth={5}><rect x={-100} y={-180} width={200} height={160} rx={14} fill="#d9d4c4" /><rect x={-80} y={-164} width={160} height={120} fill="#2d4a3a" />
    <rect x={-110} y={-20} width={220} height={20} fill="#cfc9b8" /></g>,
  cash_register: () => <g stroke={INK} strokeWidth={5}><path d="M -110 0 L -90 -140 L 90 -140 L 110 0 Z" fill="#4c4f55" /><rect x={-60} y={-200} width={120} height={60} fill="#3b3e44" /></g>,
  radio: () => <g stroke={INK} strokeWidth={4}><rect x={-80} y={-110} width={160} height={110} rx={20} fill="#7a5233" /><circle cx={-30} cy={-55} r={30} fill="#d8c9a3" /><rect x={20} y={-80} width={40} height={50} fill="#d8c9a3" /></g>,
  ashtray: () => <ellipse cx={0} cy={-8} rx={40} ry={12} fill="#9a9488" stroke={INK} strokeWidth={4} />,
  spoon_tools: () => <g stroke={INK} strokeWidth={4}><ellipse cx={-50} cy={-10} rx={18} ry={10} fill="#b9bcc0" /><rect x={-34} y={-14} width={80} height={8} fill="#b9bcc0" />
    <rect x={10} y={-34} width={70} height={22} rx={6} fill="#6e5236" /><rect x={74} y={-28} width={40} height={10} fill="#8a8f96" /></g>,
  dummy_head: () => <g stroke={INK} strokeWidth={5}><ellipse cx={0} cy={-70} rx={52} ry={64} fill="#e2c3a0" /><path d="M -52 -86 Q 0 -150 52 -86 Z" fill="#5a3a24" /><rect x={-30} y={-10} width={60} height={10} fill="#9a8a70" /></g>,
  ledger: () => <g stroke={INK} strokeWidth={4}><rect x={-90} y={-24} width={180} height={24} fill="#3a4a3a" /><rect x={-84} y={-40} width={168} height={18} fill="#f4f1ea" />
    {[-60, -20, 20, 60].map((x) => <line key={x} x1={x} y1={-38} x2={x} y2={-24} strokeWidth={2} />)}</g>,
  headphones: () => <g stroke={INK} strokeWidth={5}><path d="M -50 -20 Q -50 -90 0 -90 Q 50 -90 50 -20" fill="none" strokeWidth={8} /><rect x={-64} y={-40} width={28} height={44} rx={8} fill="#3a3a3a" /><rect x={36} y={-40} width={28} height={44} rx={8} fill="#3a3a3a" /></g>,
  magnifier: () => <g stroke={INK} strokeWidth={5}><circle cx={-10} cy={-50} r={40} fill="rgba(200,225,235,.6)" /><rect x={20} y={-26} width={70} height={16} rx={6} fill="#5a3a20" transform="rotate(35 20 -26)" /></g>,
  ransom_note: () => <g stroke={INK} strokeWidth={3}><rect x={-70} y={-12} width={140} height={12} fill="#efe6cf" transform="rotate(-6)" />
    <rect x={-60} y={-30} width={130} height={10} fill="#f4f1ea" transform="rotate(4)" /><circle cx={40} cy={-26} r={6} fill="#b3261e" stroke="none" /></g>,
  briefcase: (c) => <g stroke={INK} strokeWidth={5}><rect x={-90} y={-110} width={180} height={110} rx={10} fill={c} /><path d="M -30 -110 L -30 -140 L 30 -140 L 30 -110" fill="none" /></g>,
};
const SUPPORTS = { interview_table: 188, table: 150, desk: 160, counter: 224, cabinet: 420, bookshelf: 0, tv_crt: 0, dummy_bed: 110, chess_table: 156, garage_workbench: 210, rustic_table: 180 } as Record<string, number>;

/* ------------------------------------------------------------- piezas de pared */
const WALL: Record<string, (c: string, t: number, night: boolean) => React.ReactNode> = {
  garage_shutter: (c) => <g stroke={INK} strokeWidth={7}>
    <rect x={-372} y={-352} width={744} height={704} fill="#33383b"/>
    <rect x={-340} y={-325} width={680} height={620} fill={c}/>
    {Array.from({length:12}).map((_,i)=><line key={i} x1={-330} y1={-300+i*51} x2={330} y2={-300+i*51} stroke={shade(c,.7)} strokeWidth={9}/>)}
    <rect x={-390} y={-366} width={780} height={34} fill="#464442"/>
  </g>,
  theater_marquee: (c) => <g stroke={INK} strokeWidth={6}>
    <path d="M -330 -130 L 330 -130 L 300 120 L -300 120 Z" fill={c}/>
    <rect x={-285} y={-86} width={570} height={160} fill="#e5dec5"/>
    {[0,1,2].map(i=><rect key={i} x={-250} y={-53+i*45} width={480-i*70} height={12} fill="#54504a" stroke="none"/>)}
    {Array.from({length:8}).map((_,i)=><circle key={i} cx={-280+i*80} cy={103} r={10} fill="#e2b769" stroke="none"/>)}
  </g>,
  barn_crossbeam: (c) => <g stroke={INK} strokeWidth={5}>
    <rect x={-420} y={-44} width={840} height={86} fill={c || "#493326"} />
    <path d="M -410 -40 L 410 40 M -410 40 L 410 -40" stroke="#806049" strokeWidth={9} opacity={0.45} />
  </g>,
  barn_beam: (c) => <g stroke={INK} strokeWidth={5}>
    <rect x={-55} y={-410} width={110} height={820} fill={c || "#4a3326"} />
    <path d="M -50 -260 L 50 -100 M 48 150 L -48 300" stroke="#281c17" strokeWidth={9} />
  </g>,
  shutter_window: (c, t, night) => <g stroke={INK} strokeWidth={8}>
    <rect x={-170} y={-220} width={340} height={440} fill={night ? "#101823" : "#aac5c6"} />
    <rect x={-240} y={-230} width={65} height={460} fill={c || "#624b35"} />
    <rect x={175} y={-230} width={65} height={460} fill={c || "#624b35"} />
    <path d="M 0 -220 V 220 M -170 0 H 170" stroke="#3c2d26" strokeWidth={13} />
    {night && <circle cx={110} cy={-130} r={28} fill="#d5dce4" opacity={0.72} stroke="none" />}
  </g>,
  window: (c, t, night) => <g><rect x={-180} y={-220} width={360} height={440} fill={night ? "#121a2a" : "#bcd4e0"} stroke={INK} strokeWidth={10} />
    <line x1={0} y1={-220} x2={0} y2={220} stroke={INK} strokeWidth={8} /><line x1={-180} y1={0} x2={180} y2={0} stroke={INK} strokeWidth={8} />
    {night && <circle cx={100} cy={-130} r={30} fill="#dfe3ea" opacity={0.7} />}
    <rect x={-200} y={220} width={400} height={26} fill={shade(c, 0.9)} stroke={INK} strokeWidth={5} /></g>,
  blinds: (c, t, night) => <g><rect x={-180} y={-220} width={360} height={440} fill={night ? "#1d2b40" : "#c9d8de"} stroke={INK} strokeWidth={10} />
    {Array.from({ length: 11 }).map((_, i) => <rect key={i} x={-180} y={-208 + i * 39} width={360} height={18} fill={night ? "#2c3d57" : "#e8e4d6"} />)}</g>,
  frame: (c) => <g><rect x={-130} y={-100} width={260} height={200} fill="#d8b465" stroke={INK} strokeWidth={6} />
    <rect x={-106} y={-76} width={212} height={152} fill="#4b4636" /><rect x={-106} y={10} width={212} height={66} fill="#5d6a4a" /><circle cx={50} cy={-30} r={18} fill="#c9a86a" /></g>,
  empty_frame: () => <g><rect x={-150} y={-190} width={300} height={380} fill="#d8b465" stroke={INK} strokeWidth={6} /><rect x={-122} y={-162} width={244} height={324} fill="#3a3328" /></g>,
  clock: (c, t) => <g><circle r={70} fill="#f1ece1" stroke={INK} strokeWidth={8} /><line x1={0} y1={0} x2={0} y2={-48} stroke={INK} strokeWidth={6} />
    <line x1={0} y1={0} x2={Math.sin(t * 0.8) * 38} y2={-Math.cos(t * 0.8) * 38} stroke={INK} strokeWidth={6} /></g>,
  wall_shelf: (c) => <g><rect x={-200} y={0} width={400} height={20} fill={c} stroke={INK} strokeWidth={5} />
    {[-150, -90, -30, 40, 110].map((x, i) => <rect key={i} x={x} y={-70 + (i % 2) * 14} width={46} height={70 - (i % 2) * 14} fill={["#9a6a3a", "#4a5a6a", "#7d2f2a", "#5d6b57", "#b38f4a"][i]} stroke={INK} strokeWidth={3} />)}</g>,
  graffiti: () => null, // inscription rendered from authored GenItem.text below
  sign: (c) => <g><rect x={-220} y={-60} width={440} height={120} rx={10} fill={c} stroke={INK} strokeWidth={6} />
    {[0, 1].map((i) => <rect key={i} x={-170} y={-28 + i * 36} width={340 - i * 100} height={16} fill={shade(c, 0.6)} />)}</g>,
  poster: (c) => <g transform="rotate(-2)"><rect x={-110} y={-150} width={220} height={300} fill="#efe8d6" stroke={INK} strokeWidth={5} />
    <rect x={-80} y={-130} width={160} height={30} fill="#3a3a3a" /><circle cx={0} cy={-20} r={50} fill="#9a9488" /><rect x={-80} y={70} width={160} height={14} fill="#9a9488" /></g>,
  monitors: (c, t) => <g>{[0, 1, 2, 3].map((i) => <g key={i} transform={`translate(${(i % 2) * 230 - 115} ${Math.floor(i / 2) * 180 - 90})`}>
    <rect x={-100} y={-80} width={200} height={160} rx={12} fill="#2e3237" stroke={INK} strokeWidth={5} />
    <rect x={-86} y={-66} width={172} height={124} fill={`rgb(${130 + Math.floor(rnd(i + Math.floor(t * 8)) * 30)},${135 + Math.floor(rnd(i + 3 + Math.floor(t * 8)) * 30)},140)`} /></g>)}</g>,
  mirror: () => <g><ellipse rx={110} ry={150} fill="#cfe0e6" stroke="#8a6a2c" strokeWidth={14} /><path d="M -40 -80 L 20 -120" stroke="#fff" strokeWidth={8} opacity={0.6} /></g>,
  bars: () => <g>{Array.from({ length: 7 }).map((_, i) => <rect key={i} x={-180 + i * 60} y={-240} width={14} height={480} fill="#2a2b28" />)}
    <rect x={-190} y={-250} width={380} height={18} fill="#2a2b28" /><rect x={-190} y={230} width={380} height={18} fill="#2a2b28" /></g>,
  vent_grille: () => <g><rect x={-110} y={-80} width={220} height={160} fill="#55595e" stroke={INK} strokeWidth={8} />
    {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={-94} y={-64 + i * 24} width={188} height={12} fill="#2a2c2f" />)}
    <path d="M 90 -80 L 130 -110" stroke={INK} strokeWidth={6} /></g>,
  ticker_board: (c, t) => <g><rect x={-260} y={-90} width={520} height={180} fill="#121212" stroke={INK} strokeWidth={8} />
    {[0, 1, 2].map((r) => <g key={r}>{Array.from({ length: 9 }).map((_, i) => <rect key={i} x={-240 + ((i * 60 - t * 90 + r * 30) % 540 + 540) % 540 - 20} y={-70 + r * 54}
    width={40} height={30} fill={(i + r) % 3 ? "#d84a3a" : "#5ad870"} />)}</g>)}</g>,
  two_way_mirror: (c, t, night) => <g><rect x={-220} y={-160} width={440} height={320} fill={night ? "#1e2a33" : "#a9c0cc"} stroke={INK} strokeWidth={10} />
    <path d="M -160 -110 L -40 -150 M -120 40 L 60 -60" stroke="#fff" strokeWidth={8} opacity={0.35} /><rect x={-230} y={160} width={460} height={18} fill="#4a4036" /></g>,
  wanted_poster: () => <g transform="rotate(2)"><rect x={-110} y={-150} width={220} height={300} fill="#e9dcb8" stroke={INK} strokeWidth={5} />
    <rect x={-80} y={-130} width={160} height={26} fill="#3a2a1a" /><ellipse cx={0} cy={-20} rx={50} ry={60} fill="#9a8a70" /><rect x={-80} y={70} width={160} height={12} fill="#3a2a1a" /><rect x={-60} y={96} width={120} height={10} fill="#3a2a1a" /></g>,
  map_pinned: () => <g><rect x={-200} y={-140} width={400} height={280} fill="#e9dfc6" stroke={INK} strokeWidth={6} />
    {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={-200} y1={-140 + i * 70} x2={200} y2={-120 + i * 60} stroke="#cdbf9f" strokeWidth={4} />)}
    {[[-80, -40], [60, 30], [120, -70]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={12} fill="#b3261e" stroke={INK} strokeWidth={3} />)}</g>,
};

/* ----------------------------------------------------------- paredes y suelos */
const WallSurface: React.FC<{ style: string; color: string }> = ({ style, color }) => {
  const base = <rect width={W} height={GEN_GROUND} fill={color} />;
  if (style === "brick" || style === "stone")
    return <g>{base}{Array.from({ length: 160 }).map((_, i) => {
      const r = Math.floor(i / 8), w = style === "stone" ? 150 : 135, h = style === "stone" ? 100 : 60;
      return <rect key={i} x={(i % 8) * w + (r % 2 ? w / 2 : 0) - w / 2} y={r * (h + 8)} width={w - 8} height={h} rx={style === "stone" ? 12 : 2}
        fill={shade(color, 0.9 + rnd(i) * 0.18)} stroke={shade(color, 0.6)} strokeWidth={3} />;
    })}</g>;
  if (style === "wood")
    return <g>{base}
      {Array.from({length:14}).map((_,i)=>
        <line key={i} x1={i*86} y1={0} x2={i*86} y2={GEN_GROUND}
              stroke={shade(color,.72)} strokeWidth={7}/>)}
      {Array.from({length:20}).map((_,i)=>
        <path key={i} d={"M "+((i*127)%W)+" "+((i*191)%GEN_GROUND)+" q 35 -8 74 1"}
              fill="none" stroke={shade(color,1.11)} strokeWidth={3} opacity={.38}/>)}
    </g>;
  if (style === "plaster")
    return <g>{base}
      {Array.from({length:55}).map((_,i)=>
        <path key={i} d={"M "+((i*227)%W)+" "+((i*197)%GEN_GROUND)+" q 28 -5 52 4"}
              fill="none" stroke={shade(color,.86)} strokeWidth={3} opacity={.18}/>)}
      <rect y={GEN_GROUND-125} width={W} height={17} fill={shade(color,.78)} />
    </g>;
  if (style === "paneled")
    return <g>{base}{Array.from({ length: 8 }).map((_, i) => <rect key={i} x={i * 140 + 10} y={GEN_GROUND - 560} width={120} height={500} fill="none" stroke={shade(color, 0.7)} strokeWidth={6} />)}
      <rect y={GEN_GROUND - 600} width={W} height={24} fill={shade(color, 0.75)} /></g>;
  if (style === "wallpaper")
    return <g>{base}{Array.from({ length: 300 }).map((_, i) => <path key={i} d={`M ${(i % 15) * 80 + 40} ${Math.floor(i / 15) * 80 + 10} q 12 18 0 30 q -12 -12 0 -30`} fill={shade(color, 1.12)} />)}</g>;
  if (style === "tiles")
    return <g>{base}{Array.from({ length: 24 }).map((_, i) => <line key={`h${i}`} x1={0} y1={i * 60} x2={W} y2={i * 60} stroke={shade(color, 0.85)} strokeWidth={3} />)}
      {Array.from({ length: 19 }).map((_, i) => <line key={`v${i}`} x1={i * 60} y1={0} x2={i * 60} y2={GEN_GROUND} stroke={shade(color, 0.85)} strokeWidth={3} />)}</g>;
  if (style === "concrete")
    return <g>{base}{Array.from({ length: 40 }).map((_, i) => <circle key={i} cx={rnd(i) * W} cy={rnd(i + 99) * GEN_GROUND} r={3 + rnd(i + 5) * 5} fill={shade(color, 0.85)} />)}
      <rect y={GEN_GROUND - 220} width={W} height={10} fill={shade(color, 0.8)} /></g>;
  // Architectural trim adds scale cues without inventing windows, doors, or evidence.
  // Repeated wall bays sit behind all story-specific props and never occlude them.
  return <g>{base}
    <rect y={72} width={W} height={17} fill={shade(color, 0.76)} />
    <rect y={89} width={W} height={5} fill={shade(color, 1.12)} opacity={0.65} />
    {Array.from({ length: 5 }).map((_, i) => <g key={i}>
      <rect x={i * 270 + 8} y={94} width={8} height={GEN_GROUND - 245} fill={shade(color, 0.77)} opacity={0.43} />
      <rect x={i * 270 + 16} y={94} width={4} height={GEN_GROUND - 245} fill={shade(color, 1.17)} opacity={0.38} />
    </g>)}
    <rect y={GEN_GROUND - 140} width={W} height={18} fill={shade(color, 0.8)} />
    <rect y={GEN_GROUND - 122} width={W} height={8} fill={shade(color, 1.11)} opacity={0.45} />
  </g>;
};

const FloorSurface: React.FC<{ style: string; color: string; t: number }> = ({ style, color }) => {
  const stick = useStick();
  const base = <rect y={GEN_GROUND} width={W} height={H - GEN_GROUND} fill={color} />;
  if (style === "wood" && stick) return <g>{base}
    {Array.from({length:13},(_,i)=><line key={i} x1={W/2+(i-6)*32} y1={GEN_GROUND} x2={W/2+(i-6)*190} y2={H} stroke={shade(color,.73)} strokeWidth={3}/>)}
    {Array.from({length:7},(_,i)=><line key={i} x1={0} x2={W} y1={GEN_GROUND+18+i*i*13} y2={GEN_GROUND+18+i*i*13} stroke={shade(color,.83)} strokeWidth={2}/>)}
  </g>;
  if (style === "wood") return <g>{base}{Array.from({ length: 12 }).map((_, i) => <line key={i} x1={0} y1={GEN_GROUND + i * 46} x2={W} y2={GEN_GROUND + i * 46} stroke={shade(color, 0.75)} strokeWidth={4} />)}</g>;
  if (style === "tile") return <g>{base}{Array.from({ length: 14 }).map((_, i) => <line key={i} x1={W / 2 + (i - 7) * 60} y1={GEN_GROUND} x2={W / 2 + (i - 7) * 220} y2={H} stroke={shade(color, 0.8)} strokeWidth={4} />)}
    {Array.from({ length: 8 }).map((_, i) => <line key={`h${i}`} x1={0} y1={GEN_GROUND + i * i * 9 + 20} x2={W} y2={GEN_GROUND + i * i * 9 + 20} stroke={shade(color, 0.8)} strokeWidth={4} />)}</g>;
  if (style === "street") return <g>{base}<rect y={GEN_GROUND} width={W} height={30} fill={shade(color, 1.3)} />
    {Array.from({ length: 6 }).map((_, i) => <rect key={i} x={i * 200 + 40} y={GEN_GROUND + 300} width={110} height={14} fill="#d8d2b8" opacity={0.6} />)}</g>;
  if (style === "grass" || style === "dirt" || style === "sand" || style === "snow")
    return <g>{base}{Array.from({ length: 90 }).map((_, i) => <circle key={i} cx={rnd(i) * W} cy={GEN_GROUND + 20 + rnd(i + 7) * (H - GEN_GROUND)} r={3 + rnd(i + 3) * 4} fill={shade(color, style === "snow" ? 0.92 : 0.8)} />)}</g>;
  return base;
};

const Sky: React.FC<{ time: string }> = ({ time }) => {
  const [a, b] = time === "night" ? ["#070a14", "#25304a"] : time === "dusk" ? ["#1c2440", "#d99a5f"] : ["#7fa8c9", "#d9e6ee"];
  return <g><defs><linearGradient id="gsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs>
    <rect width={W} height={GEN_GROUND} fill="url(#gsky)" />
    {time === "night" && Array.from({ length: 40 }).map((_, i) => <circle key={i} cx={rnd(i) * W} cy={rnd(i + 40) * 700} r={1.5 + rnd(i + 80) * 2} fill="#fff" opacity={0.6} />)}
    {time === "night" && <circle cx={860} cy={260} r={60} fill="#dfe3ea" opacity={0.85} />}
    {time === "day" && <circle cx={860} cy={260} r={70} fill="#fff4cf" opacity={0.9} />}</g>;
};

const Backdrop: React.FC<{ kind: string; time: string; groundColor: string }> = ({ kind, time, groundColor }) => {
  const dark = time !== "day";
  const stick = useStick();
  if (kind === "city" || kind === "suburb") {
    const n = kind === "city" ? 7 : 5;
    // Distant buildings sit on a rear ground plane, not the same line as
    // foreground pedestrians. Keep the space between both planes grounded.
    const rearGround = GEN_GROUND - 115;
    return <g>{stick && kind==="city" && <g opacity={.42}>{Array.from({length:11},(_,i)=>{
      const bx=i*105-15, by=240+rnd(i+70)*510;
      return <rect key={i} x={bx} y={by} width={115} height={rearGround-by} fill={dark?"#38404c":"#9fa7aa"}/>;
    })}</g>}<rect y={rearGround} width={W} height={GEN_GROUND - rearGround + 1}
      fill={shade(groundColor, .85)} />{Array.from({ length: n }).map((_, i) => {
      const w = W / n + 30, x = i * (W / n) - 15, top = kind === "city" ? 300 + rnd(i) * 450 : 850 + rnd(i) * 200;
      return <g key={i}><rect x={x} y={top} width={w} height={rearGround - top} fill={dark ? (i % 2 ? "#1b1d24" : "#23252d") : (i % 2 ? "#a49c8c" : "#b8ae9b")} stroke={INK} strokeWidth={5} />
        {kind === "suburb" && <path d={`M ${x - 10} ${top} L ${x + w / 2} ${top - 120} L ${x + w + 10} ${top} Z`} fill={dark ? "#2a1e1a" : "#7d4a3a"} stroke={INK} strokeWidth={5} />}
        {Array.from({ length: 10 }).map((_, k) => {
          const lit = dark && rnd(i * 10 + k) > 0.6;
          const wy = top + 40 + Math.floor(k / 2) * 120;
          if (wy + 70 > rearGround - 30) return null;
          return <rect key={k} x={x + 24 + (k % 2) * (w / 2)} y={wy} width={w / 4} height={70}
            fill={lit ? "#f2c879" : dark ? "#2e3240" : "#d9e6ee"} stroke={INK} strokeWidth={3} />;
        })}</g>;
    })}</g>;
  }
  if (kind === "forest") return <g>{Array.from({ length: 9 }).map((_, i) => <g key={i} transform={`translate(${i * 130 + 20} ${GEN_GROUND}) scale(${0.8 + rnd(i) * 0.5})`}>
    {FLOOR.pine(dark ? "#1f3326" : "#4d6b45", 0)}</g>)}</g>;
  if (kind === "hills") return <g><path d={`M 0 ${GEN_GROUND - 300} Q 300 ${GEN_GROUND - 520} 600 ${GEN_GROUND - 320} T 1080 ${GEN_GROUND - 380} L 1080 ${GEN_GROUND} L 0 ${GEN_GROUND} Z`} fill={dark ? "#1f2a24" : "#7d9a6a"} stroke={INK} strokeWidth={5} /></g>;
  if (kind === "water") return <g><rect y={GEN_GROUND - 360} width={W} height={360} fill={dark ? "#1d2b3a" : "#6f97ad"} />
    {Array.from({ length: 12 }).map((_, i) => <path key={i} d={`M ${rnd(i) * W} ${GEN_GROUND - 330 + i * 26} q 40 -10 80 0`} stroke="rgba(255,255,255,.3)" strokeWidth={4} fill="none" />)}</g>;
  if (kind === "desert") return <path d={`M 0 ${GEN_GROUND - 200} Q 400 ${GEN_GROUND - 330} 800 ${GEN_GROUND - 210} T 1080 ${GEN_GROUND - 240} L 1080 ${GEN_GROUND} L 0 ${GEN_GROUND} Z`} fill={dark ? "#4a3a2a" : "#d9b07a"} stroke={INK} strokeWidth={5} />;
  return null;
};

const lightColor = (L: { type: string; color?: string }) =>
  L.color ?? (L.type === "neon" ? "#ff4fb0" : L.type === "tv" ? "#7fb2ff" : L.type === "moon" ? "#a9c2ff" : L.type === "spot" ? "#f4f0e0" : "#ffd28a");

const Lighting: React.FC<{ spec: GenSpec; t: number }> = ({ spec, t }) => {
  const L = spec.light ?? { type: "ambient", x: 0.5 };
  const lx = Math.max(0, Math.min(1, L.x ?? 0.5)) * W;
  const col = lightColor(L);
  const phase = Math.floor(t * 3) % 2 === 0;
  // Legacy storyboards without a source receive a neutral grade, not a fake lamp.
  if (L.type === "ambient") return null;
  if (L.type === "blinds") {
    // luz de persiana (motivo noir): bandas diagonales cálidas desde la ventana
    const slats = Array.from({ length: 9 });
    return (
      <g style={{ mixBlendMode: "screen" }}>
        {slats.map((_, i) => {
          const y0 = 260 + i * 70;
          const drift = Math.sin(t * 0.6) * 6;
          return <polygon key={i} points={`${lx - 260},${y0 + drift} ${lx + 40},${y0 + drift} ${lx + 640},${y0 + 520 + drift} ${lx + 340},${y0 + 520 + drift}`}
            fill={col} opacity={0.13} />;
        })}
      </g>
    );
  }
  return (
    <g style={{ mixBlendMode: "screen" }}>
      <defs><radialGradient id="glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor={col} stopOpacity={0.55} /><stop offset="1" stopColor={col} stopOpacity={0} /></radialGradient></defs>
      {L.type === "police"
        ? <g><defs><radialGradient id="pr" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor={phase ? "#ff2828" : "#3c6eff"} stopOpacity={0.5} /><stop offset="1" stopColor={phase ? "#ff2828" : "#3c6eff"} stopOpacity={0} /></radialGradient></defs>
            <circle cx={lx} cy={GEN_GROUND - 300} r={700} fill="url(#pr)" /></g>
        : L.type === "spot"
          ? <g><polygon points={`${lx - 40},0 ${lx + 40},0 ${lx + 300},${GEN_GROUND + 120} ${lx - 300},${GEN_GROUND + 120}`} fill={col} opacity={0.2} />
              <ellipse cx={lx} cy={GEN_GROUND + 110} rx={320} ry={60} fill={col} opacity={0.18} /></g>
          : L.type === "overhead"
            ? <polygon points={`${lx - 60},0 ${lx + 60},0 ${lx + 420},${H} ${lx - 420},${H}`} fill={col} opacity={0.12 + 0.02 * Math.sin(t * 2)} />
            : L.type === "window" || L.type === "sun"
              ? <ellipse cx={lx + 130} cy={880} rx={430} ry={1050} transform={`rotate(-13 ${lx + 130} 880)`} fill="url(#glow)" opacity={0.48} />
              : <circle cx={lx} cy={GEN_GROUND - 500} r={560 + (L.type === "tv" ? Math.sin(t * 17) * 30 : Math.sin(t * 3) * 8)} fill="url(#glow)" />}
    </g>
  );
};

/** Sombra dura: todo lo que queda lejos de la fuente de luz cae a negro (evita la luz plana). */
const ShadowFalloff: React.FC<{ spec: GenSpec }> = ({ spec }) => {
  const L = spec.light;
  if (!L || L.type === "ambient" || L.shadow !== "hard") return null;
  const cx = Math.max(0, Math.min(1, L.x ?? 0.5));
  const cy = L.type === "spot" || L.type === "overhead" ? 0.62 : 0.5;
  return (
    <g style={{ mixBlendMode: "multiply" }}>
      <defs><radialGradient id="falloff" cx={cx} cy={cy} r="0.75">
        <stop offset="0.35" stopColor="#ffffff" stopOpacity={0} /><stop offset="1" stopColor="#05060a" stopOpacity={0.45} />
      </radialGradient></defs>
      <rect width={W} height={H} fill="url(#falloff)" />
    </g>
  );
};

/** Bruma: velo suave y un haz visible de la fuente de luz (profundidad y atmósfera). */
const Haze: React.FC<{ spec: GenSpec; t: number }> = ({ spec, t }) => {
  if (!spec.light?.haze || spec.light.type === "ambient") return null;
  const col = lightColor(spec.light);
  const lx = Math.max(0, Math.min(1, spec.light.x ?? 0.5)) * W;
  return (
    <g>
      <defs><linearGradient id="hz" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#c8ccd4" stopOpacity={0} /><stop offset="0.55" stopColor="#c8ccd4" stopOpacity={0.14} /><stop offset="1" stopColor="#c8ccd4" stopOpacity={0.05} />
      </linearGradient></defs>
      <rect width={W} height={H} fill="url(#hz)" />
      <polygon points={`${lx - 30},120 ${lx + 30},120 ${lx + 260 + Math.sin(t) * 10},${GEN_GROUND} ${lx - 200},${GEN_GROUND}`}
        fill={col} opacity={0.07} style={{ mixBlendMode: "screen" }} />
    </g>
  );
};

/** Profundidad: perspectiva aérea entre el fondo y la capa media (lo lejano se aclara/tiñe un poco). */
const DepthVeil: React.FC<{ spec: GenSpec }> = ({ spec }) => {
  const c = spec.tint ?? (spec.time === "night" ? "#1a2030" : "#9aa4ae");
  return (
    <g>
      <defs><linearGradient id="dv" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={c} stopOpacity={0.2} /><stop offset="0.7" stopColor={c} stopOpacity={0.08} /><stop offset="1" stopColor={c} stopOpacity={0} />
      </linearGradient></defs>
      <rect width={W} height={GEN_GROUND} fill="url(#dv)" />
    </g>
  );
};

/** Sesgo de paleta de la escena (continuidad del episodio). */
const Tint: React.FC<{ spec: GenSpec }> = ({ spec }) =>
  spec.tint && /^#[0-9a-fA-F]{6}$/.test(spec.tint)
    ? <rect width={W} height={H} fill={spec.tint} opacity={0.22} style={{ mixBlendMode: "soft-light" }} />
    : null;

const Weather: React.FC<{ kind?: string; t: number }> = ({ kind, t }) => {
  if (kind === "rain" || kind === "snow")
    return <g>{Array.from({ length: 80 }).map((_, i) => {
      const x = (i * 97 + (kind === "snow" ? Math.sin(t + i) * 30 : 0)) % W;
      const y = (i * 211 + t * (kind === "snow" ? 120 : 1100)) % H;
      return kind === "snow" ? <circle key={i} cx={x} cy={y} r={4} fill="#fff" opacity={0.8} />
        : <line key={i} x1={x} y1={y} x2={x - 8} y2={y + 44} stroke="rgba(200,210,230,.28)" strokeWidth={2} />;
    })}</g>;
  if (kind === "fog") return <rect width={W} height={H} fill="rgba(200,205,215,.10)" />;   // .22 borraba los bordes: planos "vacíos" en la puerta visual
  return null;
};

/* ------------------------------------------------------------------ colocación */
const LAYER = {
  back: { y: GEN_GROUND - 6, s: 1.0 },
  mid: { y: GEN_GROUND + 50, s: 1.25 },
  front: { y: GEN_GROUND + 380, s: 1.6 },
} as const;

/** Contact shadows belong to the same camera-depth layer as the furniture.
 * A fixed shadow at the foot of a table is more convincing than a global
 * vignette: it visually grounds the prop while following the existing lamp.
 * Keep this on interior furniture; exterior trees/cars have different lighting.
 */
const FurnitureContactShadow: React.FC<{ kind: string; width: number; lightX: number | null; x: number; floorY: number; scale: number }> =
  ({ kind, width, lightX, x, floorY, scale }) => {
    // Without a justified light source, contact shadows stay beneath props.
    const offset = lightX === null ? 0 : Math.max(-90, Math.min(90, (x - lightX) * .12));
    const soft = kind === "table" || kind === "desk" ? .25 : .19;
    return <g pointerEvents="none">
      <ellipse cx={x + offset} cy={floorY + 9 * scale}
        rx={Math.min(440, Math.max(48, width * scale * .83))}
        ry={Math.max(13, 26 * scale)}
        fill="#0b0c12" opacity={soft} />
      <ellipse cx={x} cy={floorY + 3 * scale}
        rx={Math.min(340, Math.max(34, width * scale * .56))}
        ry={Math.max(7, 12 * scale)}
        fill="#08090d" opacity={.24} />
    </g>;
  };

const placeFloor = (items: GenItem[], layer: "back" | "mid" | "front", t: number, spec?: GenSpec) => {
  const own = items.filter((it) => it.layer === layer && (FLOOR[it.type] || TOP[it.type]));
  // A table must always paint before its contents, regardless of JSON ordering.
  // Sorting does not alter scene coordinates or the authored depth layer.
  const ordered = [...own.filter((it) => FLOOR[it.type]), ...own.filter((it) => !FLOOR[it.type])];
  const furniture = ordered.filter((it) => FLOOR[it.type]);
  return ordered.map((it, i) => {
    const L = LAYER[layer];
    const s = L.s * Math.max(0.5, Math.min(1.8, it.scale ?? 1));
    const x = Math.max(0, Math.min(1, it.x)) * W;
    const c = it.color ?? "#6e5236";
    if (FLOOR[it.type]) {
      // Shadow is drawn in world space, before the furniture, so zoom and
      // parallax move the contact point together with the prop.
      const hw = ({
        train_carriage: 478, city_bus: 448, luggage_trolley: 150, warehouse_rack: 176, hotel_luggage_cart: 148,
        hospital_bed: 249, privacy_screen: 175, filing_cabinet: 90, interview_table: 205, kitchen_sink: 194, waiting_seats: 225,
        desk: 200, table: 170, chess_table: 220, early_public_call_box: 150, counter: 320, bed: 300,
        sofa: 260, bookshelf: 130, cabinet: 110, crate: 100,
        boxes: 140, hollow_tree: 138, car_sedan: 384, car_police: 384, van: 404,
      } as Record<string, number>)[it.type] ?? 90;
      const lightX = spec?.light && spec.light.type !== "ambient" ? (spec.light.x ?? .5) * W : null;
      const shadow = (spec?.kind === "interior" || (spec?.kind === "exterior" && ["car_sedan","car_police","van","city_bus","train_carriage","luggage_trolley","bench","tree","hollow_tree","streetlamp","fence","door","phone_booth","early_public_call_box"].includes(it.type)))
        ? <FurnitureContactShadow kind={it.type} width={hw} lightX={lightX} x={x} floorY={L.y} scale={s} />
        : null;
      // An exterior doorway is an architectural opening, not freestanding
      // furniture. Build its illustrative facade around the original door
      // anchor, preserving the exact door geometry used by collision/highlights.
      const exteriorDoor = it.type === "door" && spec?.kind === "exterior";
      const geometry = exteriorDoor ? <g stroke={INK} strokeWidth={6}>
        <rect x={-380} y={-800} width={760} height={800}
          fill={spec.time === "night" ? "#544b45" : "#b4a38e"} />
        <path d="M -405 -800 L 0 -1015 L 405 -800 Z"
          fill={spec.time === "night" ? "#392a28" : "#825846"} />
        <path d="M -380 -570 H 380 M -380 -25 H 380" stroke="#746657" strokeWidth={12} />
        {[-245, 245].map(wx => <g key={wx}>
          <rect x={wx-66} y={-707} width={132} height={115} fill="#9caeb4"/>
          <rect x={wx-66} y={-420} width={132} height={175} fill="#9caeb4"/>
          <path d={`M ${wx} -707 V -592 M ${wx} -420 V -245`} stroke="#6a6056" strokeWidth={8}/>
        </g>)}
        <rect x={-124} y={-534} width={248} height={534} fill="#6d6153"/>
        {FLOOR[it.type](c, t)}
      </g> : FLOOR[it.type](c, t);
      return <g key={i}>{shadow}<g transform={`translate(${x} ${L.y}) scale(${it.flip ? -s : s} ${s})`}>{geometry}</g></g>;
    }
    // Surface contact must be tested against the actual surface width, NOT
    // a generic 0.25 scene fraction (270px). Otherwise a telephone can float
    // beside a tiny cabinet while the engine thinks it is on its top.
    const surfaceHalf: Record<string, number> = {
      interview_table: 205, table: 170, desk: 200, chess_table: 220, counter: 320, cabinet: 110, dummy_bed: 200,
      garage_workbench: 300, rustic_table: 210,
    };
    const supports = furniture.map((f) => {
      const hs = L.s * Math.max(0.5, Math.min(1.8, f.scale ?? 1));
      const distance = Math.abs(f.x * W - x);
      // Keep 12px of inset to prevent props hovering beyond the tabletop.
      const reach = Math.max(0, (surfaceHalf[f.type] ?? 0) * hs - 12);
      return { f, hs, distance, reach };
    }).filter(({f, distance, reach}) => SUPPORTS[f.type] > 0 && distance <= reach);
    supports.sort((a, b) => a.distance - b.distance);
    const host = supports[0];
    const lift = host ? SUPPORTS[host.f.type] * host.hs : 0;
    // When no support exists, show a grounded prop (not a false suspended prop).
    const supportShadow = <ellipse cx={x} cy={L.y - lift + 2} rx={Math.max(12, 28 * s)}
      ry={Math.max(5, 8 * s)} fill="#0a0b0d" opacity={0.28} pointerEvents="none"/>;
    return <g key={i}>{supportShadow}<g transform={`translate(${x} ${L.y - lift}) scale(${s})`}>{TOP[it.type](c, t)}</g></g>;
  });
};

/** AV3 split: base = shell, rest = back furnishings/light, mid = mid furnishings.
 * Legacy use without part preserves all layers exactly once. */
/** World-locked surface shading. No extra objects or unverified light sources. */
const StickSurface: React.FC<{spec:GenSpec}> = ({spec}) => {
  const theme=React.useContext(StickThemeCtx);
  const inside=spec.kind==="interior";
  const dark=spec.time==="night";
  const s=theme.serious?1:.65;
  return <g pointerEvents="none">
    <defs>
      <linearGradient id="stick-floor-depth" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#05070a" stopOpacity={.20*s}/>
        <stop offset=".42" stopColor="#ffffff" stopOpacity={.035*s}/>
        <stop offset="1" stopColor="#08090b" stopOpacity={.12*s}/>
      </linearGradient>
      <linearGradient id="stick-wall-depth" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#080a0d" stopOpacity={(dark ? .19 : .09)*s}/>
        <stop offset=".68" stopColor="#000000" stopOpacity="0"/>
        <stop offset="1" stopColor="#080a0d" stopOpacity={.16*s}/>
      </linearGradient>
    </defs>
    {inside && <><rect width={W} height={GEN_GROUND} fill="url(#stick-wall-depth)"/>
      <rect y={GEN_GROUND-13} width={W} height={13} fill="#101318" opacity={.17*s}/>
      {(spec.wall?.style==="plain"||spec.wall?.style==="plaster")&&Array.from({length:75},(_,i)=><path key={i} d={`M ${rnd(i+300)*W} ${rnd(i+400)*(GEN_GROUND-40)} l ${8+rnd(i+500)*34} ${rnd(i+600)*4-2}`} stroke="#dce0e0" strokeWidth={1.2} opacity={.025*s}/>)}</>}
    <rect y={GEN_GROUND} width={W} height={H-GEN_GROUND} fill="url(#stick-floor-depth)"/>
  </g>;
};

export const ComposedBack: React.FC<{ spec: GenSpec; t: number; part?: "base" | "rest" | "mid" }> = ({ spec, t, part }) => {
  const stick=useStick();
  const night = spec.time === "night";
  const interior = spec.kind !== "exterior";
  const wall = spec.wall ?? { style: "plain", color: night ? "#2c2622" : "#a99f7e" };
  const floor = spec.floor ?? { style: interior ? "wood" : "street", color: interior ? "#5b4632" : "#2a2b2e" };
  const items = spec.items ?? [];
  return (
    <g>
      {part !== "rest" && part !== "mid" && (interior ? <WallSurface style={wall.style} color={wall.color} /> : <><Sky time={spec.time} /><Backdrop kind={spec.backdrop ?? "city"} time={spec.time} groundColor={floor.color} /></>)}
      {part !== "rest" && part !== "mid" && <FloorSurface style={floor.style} color={floor.color} t={t} />}
      {stick && part !== "rest" && part !== "mid" && <StickSurface spec={spec}/>}
      {part === "mid" && placeFloor(items, "mid", t, spec)}
      {part !== "base" && part !== "mid" && <>{items.filter((it) => it.layer === "wall" && WALL[it.type]).map((it, i) => {
        const x = Math.max(0, Math.min(1, it.x)) * W;
        const y = 420 + Math.max(0, Math.min(1, it.y ?? 0.45)) * (GEN_GROUND - 900);
        const s = 1.2 * Math.max(0.5, Math.min(1.8, it.scale ?? 1));
        return <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>{it.type === "graffiti" ? <g transform="rotate(-2) skewX(-4)">{(it.text ?? "").split("\n").slice(0,4).map((line,j)=><text key={j} x={0} y={(j-1)*58} textAnchor="middle" fontFamily="DejaVu Sans, sans-serif" fontStyle="italic" fontWeight={600} fontSize={Math.min(50,560/Math.max(1,line.length*.62))} fill={it.color ?? "#e4dfce"} stroke={it.color ?? "#e4dfce"} strokeWidth={.7} opacity={.88}>{line}</text>)}</g> : WALL[it.type](it.color ?? "#6e5236", t, night)}</g>;
      })}
      {placeFloor(items, "back", t, spec)}
      <DepthVeil spec={spec} />
      {part === undefined && placeFloor(items, "mid", t, spec)}
      {night && <rect width={W} height={H} fill="rgba(5,8,20,.16)" />}
      <Tint spec={spec} />
      <ShadowFalloff spec={spec} />
      <Lighting spec={spec} t={t} />
      <Haze spec={spec} t={t} /></>}
    </g>
  );
};

/** Film-style directional lighting for actors and near furniture.
 * The rear set already has its own light. The foreground used to ignore that
 * source entirely, so people looked cut out and unnaturally flat.
 * This restrained multiply pass shares the same source position and does not
 * invent a second lamp. Daytime/no-source shots remain untouched.
 */
export const ComposedSubjectLight: React.FC<{ spec: GenSpec }> = ({ spec }) => {
  if (!spec.light || spec.light.type === "ambient") return null;
  if (spec.time === "day" && spec.light?.shadow !== "hard") return null;
  const source = spec.light ?? { type: "lamp", x: .5 };
  const lx = Math.max(.05, Math.min(.95, source.x ?? .5)) * W;
  const radius = source.type === "spot" ? 600 : source.type === "window" ? 880 : 760;
  const strength = source.shadow === "hard" ? .45 : spec.time === "night" ? .30 : .19;
  const tint = spec.time === "night" ? "#151d2b" : "#292724";
  return (
    <g pointerEvents="none" style={{ mixBlendMode: "multiply" }}>
      <defs>
        <radialGradient id="orynax-subject-light" gradientUnits="userSpaceOnUse"
          cx={lx} cy={GEN_GROUND - 310} r={radius}>
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".48" stopColor="#ffffff" />
          <stop offset="1" stopColor={tint} />
        </radialGradient>
      </defs>
      {/* Camera pan/zoom must never expose a hard edge of this light field. */}
      <rect x={-W} y={-H} width={3 * W} height={3 * H} fill="url(#orynax-subject-light)" opacity={strength} />
    </g>
  );
};

export const ComposedFront: React.FC<{ spec: GenSpec; t: number }> = ({ spec, t }) => (
  <g>
    {placeFloor(spec.items ?? [], "front", t, spec)}
    <Weather kind={spec.weather} t={t} />
  </g>
);

export const GEN_CATALOG = {
  floor: Object.keys(FLOOR),
  top: Object.keys(TOP),
  wall: Object.keys(WALL),
};
