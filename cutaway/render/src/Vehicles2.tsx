// Vehículos y grandes máquinas adicionales (vista lateral, centrados en (0,0), mirando a +x, px a escala 1).
import React from "react";

const INK = "#121418";
const st = { stroke: INK, strokeWidth: 4, strokeLinejoin: "round" as const };
const win = (x0: number, x1: number, y: number, step: number, w: number, h: number, lit: boolean, key = "w") =>
  [...Array(Math.max(0, Math.floor((x1 - x0) / step) + 1))].map((_, i) =>
    <rect key={key + i} x={x0 + i * step} y={y} width={w} height={h} rx={Math.min(w, h) / 3} fill={lit ? "#ffe9a8" : "#2a3442"} />);

const Engine = ({ x, y, w = 90, h = 30 }: { x: number; y: number; w?: number; h?: number }) =>
  <g><rect x={x} y={y} width={w} height={h} rx={h / 2} fill="#9aa3ae" {...st} /><ellipse cx={x + w} cy={y + h / 2} rx={6} ry={h / 2 - 3} fill="#3a4450" /></g>;

/** Boeing 747: joroba, cuatro motores. */
const Jumbo = ({ c, lit }: { c: string; lit: boolean }) => (
  <g>
    <path d="M -380 -10 L -410 -150 L -340 -150 L -250 -40 Z" fill={c} {...st} />
    <path d="M -370 -20 L -440 -32 L -428 -14 L -340 -6 Z" fill="#d7dde4" {...st} />
    <path d="M -400 12 Q -410 -46 -320 -52 L 160 -52 Q 220 -96 300 -84 Q 380 -60 400 4 Q 380 46 300 50 L -320 50 Q -390 48 -400 12 Z" fill="#eef2f6" {...st} />
    <path d="M -398 16 L 396 16 Q 380 46 300 50 L -320 50 Q -390 48 -398 16 Z" fill="#c4ccd6" stroke="none" />
    <path d="M 340 -40 Q 372 -34 386 -12 L 350 -12 Z" fill="#20303f" />
    {win(-300, 300, -26, 24, 10, 14, lit)}{win(190, 290, -72, 22, 9, 12, lit, "u")}
    <path d="M -60 12 L 80 12 L -10 86 L -80 86 Z" fill="#cfd6de" {...st} />
    <Engine x={-40} y={50} /><Engine x={-150} y={44} w={80} h={26} />
    <rect x={-320} y={-56} width={480} height={10} fill={c} opacity={0.85} />
  </g>
);

/** Trirreactor (DC-10 / TriStar): motor en la cola. */
const Trijet = ({ c, lit }: { c: string; lit: boolean }) => (
  <g>
    <path d="M -300 -8 L -330 -140 L -270 -140 L -200 -30 Z" fill={c} {...st} />
    <rect x={-330} y={-118} width={110} height={34} rx={17} fill="#9aa3ae" {...st} />
    <path d="M -320 10 Q -330 -40 -250 -46 L 250 -46 Q 330 -42 340 6 Q 320 40 250 44 L -250 44 Q -310 42 -320 10 Z" fill="#eef2f6" {...st} />
    <path d="M -318 14 L 336 14 Q 320 40 250 44 L -250 44 Q -310 42 -318 14 Z" fill="#c4ccd6" stroke="none" />
    <path d="M 270 -28 Q 310 -26 326 -6 L 290 -6 Z" fill="#20303f" />
    {win(-230, 240, -22, 26, 10, 14, lit)}
    <path d="M -40 10 L 70 10 L -10 72 L -60 72 Z" fill="#cfd6de" {...st} />
    <Engine x={-30} y={44} />
    <rect x={-250} y={-50} width={500} height={10} fill={c} opacity={0.85} />
  </g>
);

/** Avión cisterna (KC-135): avión de línea con pértiga de repostaje. */
const TankerPlane = ({ c }: { c: string }) => (
  <g>
    <path d="M -290 20 L -420 90" stroke={INK} strokeWidth={10} strokeLinecap="round" /><path d="M -290 20 L -420 90" stroke="#9aa3ae" strokeWidth={5} strokeLinecap="round" />
    <path d="M -300 -8 L -330 -120 L -270 -120 L -200 -30 Z" fill={c} {...st} />
    <path d="M -320 10 Q -330 -40 -250 -44 L 250 -44 Q 330 -40 340 6 Q 320 40 250 42 L -250 42 Q -310 40 -320 10 Z" fill={c} {...st} />
    <path d="M 270 -26 Q 310 -24 326 -6 L 290 -6 Z" fill="#20303f" />
    <path d="M -40 10 L 70 10 L -10 70 L -60 70 Z" fill="#8a949e" {...st} />
    <Engine x={-30} y={40} w={80} h={26} /><Engine x={-130} y={34} w={70} h={24} />
  </g>
);

/** Bombardero B-52: ala alta caída, ocho motores en góndolas, tren en tándem. */
const Bomber = ({ c }: { c: string }) => (
  <g>
    <path d="M -380 -10 L -400 -170 L -330 -170 L -280 -30 Z" fill={c} {...st} />
    <path d="M -390 -6 L -460 -14 L -450 6 Z" fill={c} {...st} />
    <path d="M -400 6 Q -400 -30 -330 -34 L 300 -34 Q 380 -28 400 4 Q 380 30 300 32 L -330 32 Q -398 30 -400 6 Z" fill={c} {...st} />
    <path d="M 310 -20 Q 360 -18 376 -2 L 330 -2 Z" fill="#20303f" />
    <path d="M -120 -34 L 140 -34 L 40 -60 L -80 -60 Z" fill="#6a747e" {...st} />
    <g><Engine x={-60} y={-8} w={70} h={22} /><Engine x={-160} y={-14} w={70} h={22} /></g>
    <rect x={-60} y={28} width={40} height={18} rx={4} fill={INK} /><rect x={100} y={28} width={40} height={18} rx={4} fill={INK} />
    <rect x={-20} y={30} width={120} height={8} fill="#3a4048" />
  </g>
);

/** Carguero (El Faro): pila de contenedores y puente a popa. */
const CargoShip = ({ c, lit }: { c: string; lit: boolean }) => {
  const cols = ["#c0392b", "#2e6da4", "#d8a21a", "#3a8a4a", "#7a4aa0", "#e07a2a"];
  return (
    <g>
      <path d="M -460 -60 L 430 -60 L 470 -100 L 480 -60 Q 470 40 400 70 L -420 70 Q -470 30 -460 -60 Z" fill={c} {...st} />
      <path d="M -455 10 L 462 10 Q 450 50 400 70 L -420 70 Q -455 45 -455 10 Z" fill="#8a2a22" stroke="none" />
      {[...Array(12)].map((_, i) => [...Array(3)].map((__, j) => <rect key={`${i}-${j}`} x={-260 + i * 56} y={-108 - j * 46} width={54} height={46} fill={cols[(i * 3 + j * 5) % 6]} {...st} strokeWidth={3} />))}
      <rect x={-440} y={-230} width={150} height={170} fill="#eef2f6" {...st} />
      {win(-425, -320, -215, 34, 24, 14, lit)}{win(-425, -320, -180, 34, 24, 14, lit, "b")}
      <rect x={-400} y={-280} width={40} height={52} fill="#2a2e34" {...st} />
    </g>
  );
};

/** Ferry ro-ro (Estonia, Herald, Sewol): casco alto, cubierta de coches y visera de proa. */
const Ferry = ({ c, lit, open }: { c: string; lit: boolean; open?: number }) => (
  <g>
    <path d="M -420 -40 L 380 -40 L 440 -70 Q 450 20 380 70 L -400 70 Q -440 30 -420 -40 Z" fill={c} {...st} />
    <rect x={-400} y={-10} width={780} height={34} fill="#1c2430" opacity={0.85} />
    <g transform={`rotate(${-(open ?? 0) * 50}, 380, -70)`}><path d="M 380 -70 L 440 -70 Q 452 0 400 40 L 380 40 Z" fill={c} {...st} /></g>
    <rect x={-380} y={-150} width={700} height={110} fill="#f1f3f5" {...st} />
    {win(-360, 300, -136, 30, 18, 14, lit)}{win(-360, 300, -100, 30, 18, 14, lit, "b")}
    <rect x={150} y={-200} width={170} height={50} fill="#f1f3f5" {...st} />{win(170, 300, -186, 26, 18, 14, lit, "c")}
    <rect x={-200} y={-230} width={60} height={80} fill={c} {...st} />
  </g>
);

/** Crucero moderno (Costa Concordia): muchos puentes y chimenea. */
const Cruise = ({ c, lit }: { c: string; lit: boolean }) => (
  <g>
    <path d="M -480 -30 L 440 -30 L 500 -60 Q 500 30 420 70 L -440 70 Q -490 30 -480 -30 Z" fill="#1c2a44" {...st} />
    <path d="M -470 -150 L 420 -150 L 470 -60 L -480 -30 Z" fill="#f4f6f8" {...st} />
    {[0, 1, 2, 3].map((r) => win(-440, 400, -140 + r * 26, 22, 14, 12, lit, "r" + r))}
    <path d="M -400 -260 L 300 -260 L 360 -150 L -420 -150 Z" fill="#f4f6f8" {...st} />
    {[0, 1, 2, 3].map((r) => win(-380, 300, -250 + r * 26, 22, 14, 12, lit, "s" + r))}
    <path d="M -260 -330 L -140 -330 L -120 -260 L -270 -260 Z" fill="#f4f6f8" {...st} /><rect x={-262} y={-330} width={124} height={22} fill={c} />
  </g>
);

/** Petrolero: casco largo y bajo, puente a popa. */
const Tanker = ({ c, lit }: { c: string; lit: boolean }) => (
  <g>
    <path d="M -500 -40 L 470 -40 L 510 -70 Q 510 30 430 60 L -460 60 Q -510 30 -500 -40 Z" fill={c} {...st} />
    <path d="M -495 10 L 500 10 Q 490 40 430 60 L -460 60 Q -495 40 -495 10 Z" fill="#8a2a22" stroke="none" />
    <line x1={-300} y1={-50} x2={420} y2={-50} stroke="#7a838e" strokeWidth={8} />
    {[...Array(8)].map((_, i) => <rect key={i} x={-260 + i * 85} y={-58} width={10} height={18} fill="#7a838e" />)}
    <rect x={-480} y={-180} width={150} height={140} fill="#f1f3f5" {...st} />{win(-465, -360, -165, 34, 24, 14, lit)}
    <rect x={-430} y={-230} width={36} height={52} fill="#2a2e34" {...st} />
  </g>
);

/** Velero de tres palos (Endurance). */
const SailingShip = ({ c }: { c: string }) => (
  <g>
    <path d="M -300 -30 L 300 -30 L 340 -60 Q 320 30 250 50 L -260 50 Q -310 20 -300 -30 Z" fill={c} {...st} />
    {[-160, 0, 150].map((x, i) => <g key={i}><line x1={x} y1={-30} x2={x} y2={-380 + i * 20} stroke={INK} strokeWidth={8} />
      {[0, 1, 2].map((j) => <line key={j} x1={x - 70 + j * 10} y1={-320 + i * 20 + j * 90} x2={x + 70 - j * 10} y2={-320 + i * 20 + j * 90} stroke={INK} strokeWidth={5} />)}</g>)}
    <line x1={300} y1={-40} x2={430} y2={-150} stroke={INK} strokeWidth={5} />
    <path d="M -160 -380 L 150 -360 M -160 -380 L -300 -30 M 150 -360 L 430 -150" stroke={INK} strokeWidth={2} fill="none" opacity={0.7} />
  </g>
);

/** Balsa salvavidas. */
const Raft = ({ c }: { c: string }) => (
  <g><rect x={-120} y={-30} width={240} height={34} rx={17} fill={c} {...st} /><path d="M -100 -30 Q 0 -150 100 -30" fill={c} opacity={0.7} {...st} />
    {[-80, -40, 0, 40, 80].map((x) => <line key={x} x1={x} y1={-30} x2={x} y2={4} stroke={INK} strokeWidth={2} />)}</g>
);

/** Plataforma petrolífera semisumergible (Deepwater Horizon). (0,0) = línea de flotación. */
const OilRig = ({ c }: { c: string }) => (
  <g>
    {[-280, 230].map((x) => <rect key={x} x={x} y={-40} width={50} height={190} fill="#c0392b" {...st} />)}
    <rect x={-320} y={120} width={640} height={60} rx={30} fill="#8a2a22" {...st} />
    <rect x={-330} y={-100} width={660} height={70} fill={c} {...st} />
    <rect x={-300} y={-180} width={260} height={80} fill="#eef2f6" {...st} />
    <path d="M 60 -100 L 110 -420 L 160 -100 Z" fill="none" stroke={INK} strokeWidth={6} />
    {[...Array(7)].map((_, i) => <line key={i} x1={66 + i * 4} y1={-130 - i * 42} x2={154 - i * 4} y2={-130 - i * 42} stroke={INK} strokeWidth={3} />)}
    <rect x={200} y={-150} width={110} height={14} fill="#2a2e34" />
    <path d="M 200 -150 L 320 -175 L 320 -160 Z" fill="#d8a21a" {...st} />
    <line x1={110} y1={-100} x2={110} y2={400} stroke="#5a646e" strokeWidth={10} />
  </g>
);

/** Tren de mercancías con vagones cisterna negros (Lac-Mégantic). */
const FreightTrain = ({ c, cars = 3 }: { c: string; cars?: number }) => (
  <g>
    <rect x={160} y={-110} width={240} height={90} rx={8} fill={c} {...st} /><rect x={330} y={-150} width={70} height={45} fill={c} {...st} />
    <rect x={344} y={-140} width={40} height={26} fill="#2a3442" />
    {[...Array(cars)].map((_, i) => { const x = 140 - (i + 1) * 230; return <g key={i}>
      <rect x={x + 8} y={-110} width={214} height={86} rx={40} fill="#1c1e22" {...st} /><rect x={x + 100} y={-122} width={30} height={14} fill="#1c1e22" {...st} />
      <circle cx={x + 40} cy={-8} r={16} fill={INK} /><circle cx={x + 190} cy={-8} r={16} fill={INK} /></g>; })}
    <circle cx={200} cy={-8} r={18} fill={INK} /><circle cx={360} cy={-8} r={18} fill={INK} />
  </g>
);

/** Tren de alta velocidad (ICE). */
const HighSpeedTrain = ({ c, lit }: { c: string; lit: boolean }) => (
  <g>
    <path d="M -400 -130 L 260 -130 Q 400 -120 430 -20 L -400 -20 Z" fill="#f4f6f8" {...st} />
    <rect x={-400} y={-52} width={800} height={12} fill={c} />
    <path d="M 300 -118 Q 380 -108 408 -60 L 320 -60 Z" fill="#20303f" />
    {win(-380, 240, -104, 40, 28, 22, lit)}
    {[-340, -260, 120, 200].map((x) => <circle key={x} cx={x} cy={-12} r={16} fill={INK} />)}
  </g>
);

/** Autobús escolar (I-35W). */
const Bus = ({ c, lit }: { c: string; lit: boolean }) => (
  <g>
    <path d="M -200 -150 L 170 -150 Q 190 -150 190 -120 L 190 -70 L 230 -60 L 230 -10 L -200 -10 Z" fill={c} {...st} />
    {win(-185, 120, -130, 48, 36, 34, lit)}<rect x={-200} y={-58} width={430} height={8} fill={INK} />
    <circle cx={-130} cy={-10} r={26} fill={INK} /><circle cx={140} cy={-10} r={26} fill={INK} />
  </g>
);

/** Perforadora sobre camión (Quecreek, San José). La broca baja desde (60, 0). */
const DrillRig = ({ c }: { c: string }) => (
  <g>
    <rect x={-220} y={-90} width={360} height={70} fill={c} {...st} /><rect x={140} y={-130} width={90} height={110} rx={8} fill={c} {...st} />
    <rect x={160} y={-116} width={50} height={36} fill="#2a3442" />
    {[-180, -100, 180].map((x) => <circle key={x} cx={x} cy={-14} r={24} fill={INK} />)}
    <path d="M 20 -90 L 60 -420 L 100 -90" fill="none" stroke={INK} strokeWidth={6} />
    {[...Array(7)].map((_, i) => <line key={i} x1={26 + i * 5} y1={-130 - i * 42} x2={94 - i * 5} y2={-130 - i * 42} stroke={INK} strokeWidth={3} />)}
    <line x1={60} y1={-400} x2={60} y2={0} stroke="#9aa3ae" strokeWidth={8} />
  </g>
);

/** Módulo Apolo: módulo de mando + servicio, con el módulo lunar acoplado delante. */
const Spacecraft = ({ c }: { c: string }) => (
  <g>
    <path d="M -300 -60 L 20 -60 L 20 60 L -300 60 Z" fill={c} {...st} />
    {[-260, -200, -140, -80, -20].map((x) => <line key={x} x1={x} y1={-60} x2={x} y2={60} stroke={INK} strokeWidth={2} opacity={0.5} />)}
    <path d="M -300 -40 L -360 -70 L -360 70 L -300 40 Z" fill="#5a646e" {...st} />
    <path d="M 20 -60 L 140 -24 L 140 24 L 20 60 Z" fill="#d8dce0" {...st} />
    <g transform="translate(200,0)"><rect x={-60} y={-50} width={120} height={100} fill="#d8a21a" {...st} /><path d="M -60 -50 L -100 -90 M 60 -50 L 100 -90 M -60 50 L -100 100 M 60 50 L 100 100" stroke={INK} strokeWidth={6} />
      <rect x={-30} y={-80} width={60} height={34} fill="#9aa3ae" {...st} /></g>
  </g>
);

/** Satélite con paneles solares. */
const Satellite = ({ c }: { c: string }) => (
  <g>
    {[-1, 1].map((s) => <g key={s}><line x1={s * 50} y1={0} x2={s * 90} y2={0} stroke={INK} strokeWidth={5} />
      <rect x={s > 0 ? 90 : -250} y={-40} width={160} height={80} fill="#1e3a6a" {...st} />
      {[1, 2, 3].map((k) => <line key={k} x1={(s > 0 ? 90 : -250) + k * 40} y1={-40} x2={(s > 0 ? 90 : -250) + k * 40} y2={40} stroke="#5a7ab0" strokeWidth={2} />)}</g>)}
    <rect x={-50} y={-60} width={100} height={120} fill={c} {...st} /><path d="M 0 -60 L 0 -100 M -30 -120 Q 0 -90 30 -120" stroke={INK} strokeWidth={4} fill="none" />
  </g>
);

/** Cápsula de rescate (Fénix): cilindro estrecho con jaula; vertical, (0,0) = centro. */
const Capsule = ({ c }: { c: string }) => (
  <g>
    <line x1={0} y1={-200} x2={0} y2={-600} stroke="#9aa3ae" strokeWidth={6} />
    <rect x={-32} y={-200} width={64} height={400} rx={30} fill={c} {...st} />
    <rect x={-20} y={-120} width={40} height={210} rx={8} fill="#2a3442" />
    {[-150, -60, 30, 120].map((y) => <line key={y} x1={-32} y1={y} x2={32} y2={y} stroke={INK} strokeWidth={3} />)}
    {[-1, 1].map((s) => <circle key={s} cx={s * 32} cy={-190} r={10} fill={INK} />)}{[-1, 1].map((s) => <circle key={s} cx={s * 32} cy={190} r={10} fill={INK} />)}
  </g>
);

/** Misil (Titan II, nucleares): horizontal mirando a +x; rótalo con tilt −90 para ponerlo en vertical. */
const Missile = ({ c }: { c: string }) => (
  <g>
    <path d="M -300 -36 L 200 -36 Q 280 -30 320 0 Q 280 30 200 36 L -300 36 Z" fill={c} {...st} />
    <line x1={-40} y1={-36} x2={-40} y2={36} stroke={INK} strokeWidth={3} /><rect x={150} y={-36} width={20} height={72} fill="#2a2e34" />
    <path d="M -300 -36 L -330 -60 L -330 60 L -300 36 Z" fill="#5a646e" {...st} />
  </g>
);


/** Lockheed L-188 Electra: turbohélice de 4 motores (LANSA 508). Se ven dos góndolas con su hélice girando. */
const Electra = ({ c, lit, t }: { c: string; lit: boolean; t: number }) => (
  <g>
    <path d="M -280 -6 L -305 -128 L -255 -128 L -190 -26 Z" fill={c} {...st} />
    <path d="M -270 -16 L -330 -24 L -322 -8 L -255 -4 Z" fill="#d7dde4" {...st} />
    <path d="M -300 10 Q -308 -36 -230 -40 L 230 -40 Q 300 -38 318 2 Q 300 36 230 38 L -230 38 Q -292 36 -300 10 Z" fill="#eef2f6" {...st} />
    <path d="M -298 12 L 314 12 Q 300 36 230 38 L -230 38 Q -292 36 -298 12 Z" fill="#c4ccd6" stroke="none" />
    <path d="M 250 -24 Q 288 -22 304 -4 L 268 -4 Z" fill="#20303f" />
    {win(-210, 220, -14, 30, 9, 12, lit)}
    <rect x={-230} y={-44} width={460} height={9} fill={c} opacity={0.9} />
    <path d="M -60 8 L 60 8 L 0 30 L -80 30 Z" fill="#cfd6de" {...st} />
    {[[40, 22], [-30, 26]].map(([x, y], i) => <g key={i}>
      <path d={`M ${x - 70} ${y - 12} L ${x + 30} ${y - 14} Q ${x + 52} ${y} ${x + 30} ${y + 14} L ${x - 70} ${y + 12} Z`} fill="#d7dde4" {...st} />
      <circle cx={x + 52} cy={y} r={6} fill={INK} />
      <ellipse cx={x + 54} cy={y} rx={6} ry={42} fill="#9aa3ae" opacity={0.35} />
      <line x1={x + 54} y1={y - 42 * Math.cos(t * 40 + i)} x2={x + 54} y2={y + 42 * Math.cos(t * 40 + i)} stroke={INK} strokeWidth={4} opacity={0.6} />
    </g>)}
  </g>
);

/** Canoa de tronco (piragua). (0,0) = línea de flotación. */
const Canoe = ({ c }: { c: string }) => (
  <g><path d="M -170 -24 Q -150 -10 -120 -8 L 120 -8 Q 150 -10 175 -26 Q 160 14 110 18 L -110 18 Q -158 14 -170 -24 Z" fill={c} {...st} />
    <path d="M -120 -8 L 120 -8" stroke="#3a2614" strokeWidth={5} /><line x1={-100} y1={4} x2={100} y2={4} stroke="#3a2614" strokeWidth={2} opacity={0.6} /></g>
);


/** Apolo 13 en corte (3-12-2026): módulo de servicio con la bahía 4 y los tanques de oxígeno, módulo de mando Odyssey con su cabina,
 *  túnel y módulo lunar Aquarius (etapa de ascenso con cabina + etapa de descenso dorada con patas). open 0–1 = el panel de la
 *  bahía 4 salta y el tanque 2 revienta. (0,0) = centro de la nave; mira a la derecha. Los astronautas se colocan encima en coordenadas del mundo. */
const Apollo = ({ c, t, open = 0 }: { c: string; t: number; open?: number }) => {
  const o = Math.max(0, Math.min(1, open));
  return (
    <g>
      <path d="M -470 -55 L -420 -40 L -420 40 L -470 55 Z" fill="#4a5058" {...st} />
      <rect x={-420} y={-80} width={300} height={160} fill={c} {...st} />
      {[-360, -300, -240, -180].map((x) => <line key={x} x1={x} y1={-80} x2={x} y2={80} stroke={INK} strokeWidth={2} opacity={0.45} />)}
      <rect x={-340} y={-70} width={110} height={140} fill="#5a6270" />
      <circle cx={-310} cy={-25} r={22} fill="#7ad0ff" {...st} strokeWidth={3} /><text x={-310} y={-20} textAnchor="middle" fontSize={14} fontWeight={800} fill="#0b1a26">O2</text>
      <circle cx={-260} cy={25} r={22} fill={o > 0.05 ? "#3a2a20" : "#7ad0ff"} {...st} strokeWidth={3} />
      {o > 0.05 ? <g>{[...Array(10)].map((_, i) => { const a = i * 0.63 + t; const r = 26 + o * 70 + (i % 3) * 10; return <circle key={i} cx={-260 + Math.cos(a) * r * 0.6} cy={25 + Math.sin(a) * r * 0.8 - o * 40} r={10 + (i % 4) * 4} fill="#e8eef4" opacity={0.55 * (1 - o * 0.4)} />; })}</g> : null}
      <rect x={-345} y={-82 - o * 160} width={120} height={16} fill={c} {...st} transform={`rotate(${-o * 70} -285 ${-82 - o * 160})`} />
      <text x={-285} y={102} textAnchor="middle" fontSize={20} fontWeight={800} fill="#ffffff" opacity={0.8}>SERVICE MODULE</text>
      <path d="M -120 -86 L 30 -18 L 30 18 L -120 86 Z" fill="#e8ecf0" {...st} />
      <path d="M -104 -66 L 14 -14 L 14 14 L -104 66 Z" fill="#9aa8b8" />
      <path d="M -96 30 L -20 6 M -96 46 L -24 20 M -96 14 L -16 -8" stroke="#5a646e" strokeWidth={6} strokeLinecap="round" />
      <rect x={-34} y={-30} width={14} height={10} fill="#7ad0ff" opacity={0.7} />
      <text x={-45} y={118} textAnchor="middle" fontSize={20} fontWeight={800} fill="#ffffff" opacity={0.8}>ODYSSEY</text>
      <rect x={30} y={-13} width={36} height={26} fill="#c8ccd2" {...st} />
      <path d="M 66 -96 L 200 -96 L 214 -60 L 214 78 L 66 78 Z" fill="#b8bcc4" {...st} />
      <path d="M 80 -82 L 196 -82 L 202 -56 L 202 64 L 80 64 Z" fill="#a8b4c2" />
      <path d="M 186 -78 L 200 -56 L 186 -46 Z" fill="#7ad0ff" opacity={0.75} />
      <text x={140} y={118} textAnchor="middle" fontSize={20} fontWeight={800} fill="#ffffff" opacity={0.8}>AQUARIUS</text>
      <path d="M 214 -80 L 330 -80 L 350 -50 L 350 60 L 330 86 L 214 86 Z" fill="#d8a21a" {...st} />
      {[[-80, -130], [86, 140]].map(([y, y2], i) => <path key={i} d={`M 300 ${y} L 400 ${y2} M 380 ${y2} L 420 ${y2}`} stroke={INK} strokeWidth={6} fill="none" />)}
      <path d="M 350 0 L 400 0" stroke={INK} strokeWidth={6} /><circle cx={225} cy={-88} r={5} fill="#ff3b30" opacity={0.6 + 0.4 * Math.sin(t * 6)} />
    </g>
  );
};

export const VEHICLES2 = ["jumbo", "trijet", "tanker_plane", "bomber", "cargo_ship", "ferry", "cruise", "tanker", "sailing_ship", "raft",
  "oil_rig", "freight_train", "high_speed_train", "bus", "drill_rig", "spacecraft", "satellite", "capsule", "missile", "electra", "canoe", "apollo"] as const;

export const COLOR2: Record<string, string> = { jumbo: "#c0392b", trijet: "#2e6da4", tanker_plane: "#8a949e", bomber: "#6a747e", cargo_ship: "#c0392b",
  ferry: "#1f5fa8", cruise: "#d8a21a", tanker: "#1c2430", sailing_ship: "#2a2018", raft: "#f07a1a", oil_rig: "#8a949e", freight_train: "#1f2a44",
  high_speed_train: "#c0392b", bus: "#f2b51a", drill_rig: "#d8a21a", spacecraft: "#d8dce0", satellite: "#c9a24a", capsule: "#f4f4f0", missile: "#eceae2", electra: "#c0392b", canoe: "#7a4a24", apollo: "#c8ccd2" };

export const LEN2: Record<string, number> = { jumbo: 840, trijet: 680, tanker_plane: 680, bomber: 860, cargo_ship: 950, ferry: 880, cruise: 990,
  tanker: 1020, sailing_ship: 740, raft: 240, oil_rig: 660, freight_train: 1100, high_speed_train: 840, bus: 430, drill_rig: 450, spacecraft: 620,
  satellite: 500, capsule: 80, missile: 650, electra: 640, canoe: 350, apollo: 900 };

export const FIRE2: Record<string, [number, number]> = { jumbo: [-110, 56], trijet: [-275, -100], tanker_plane: [0, 50], bomber: [-120, 0],
  cargo_ship: [-360, -250], ferry: [0, -150], cruise: [-200, -330], tanker: [0, -60], sailing_ship: [0, -60], raft: [0, -30], oil_rig: [110, -200],
  freight_train: [-200, -110], high_speed_train: [0, -130], bus: [0, -150], drill_rig: [0, -90], spacecraft: [-140, 0], satellite: [0, 0],
  capsule: [0, 0], missile: [-330, 0], electra: [40, 22], canoe: [0, -10], apollo: [-260, 25] };

export const Vehicle2: React.FC<{ type: string; c: string; t: number; lit: boolean; open?: number }> = ({ type, c, t, lit, open }) => {
  switch (type) {
    case "electra": return <Electra c={c} lit={lit} t={t} />;
    case "canoe": return <Canoe c={c} />;
    case "apollo": return <Apollo c={c} t={t} open={open} />;
    case "jumbo": return <Jumbo c={c} lit={lit} />;
    case "trijet": return <Trijet c={c} lit={lit} />;
    case "tanker_plane": return <TankerPlane c={c} />;
    case "bomber": return <Bomber c={c} />;
    case "cargo_ship": return <CargoShip c={c} lit={lit} />;
    case "ferry": return <Ferry c={c} lit={lit} open={open} />;
    case "cruise": return <Cruise c={c} lit={lit} />;
    case "tanker": return <Tanker c={c} lit={lit} />;
    case "sailing_ship": return <SailingShip c={c} />;
    case "raft": return <Raft c={c} />;
    case "oil_rig": return <OilRig c={c} />;
    case "freight_train": return <FreightTrain c={c} />;
    case "high_speed_train": return <HighSpeedTrain c={c} lit={lit} />;
    case "bus": return <Bus c={c} lit={lit} />;
    case "drill_rig": return <DrillRig c={c} />;
    case "spacecraft": return <Spacecraft c={c} />;
    case "satellite": return <Satellite c={c} />;
    case "capsule": return <Capsule c={c} />;
    case "missile": return <Missile c={c} />;
    default: return null;
  }
};
