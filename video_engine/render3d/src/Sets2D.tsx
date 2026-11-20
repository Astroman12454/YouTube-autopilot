/**
 * Decorados 2D detallados por arquetipo (galería, pasillo de servicio, salida a la calle, habitación) con detalles por
 * época (`era`: año), capas de profundidad, luz motivada y puntos de anclaje para las acciones.
 * Cada decorado: Back (detrás de los personajes) y Front (primer plano por delante), funciones puras de t y del
 * desplazamiento lateral `scroll` (seguimiento de cámara en planos de marcha: las capas lejanas se mueven menos).
 * Los anclajes (SET_ANCHORS) se duplican en video_engine/actor_director.py; un test comprueba que coinciden.
 */
import React from "react";

const W = 1080, H = 1920, INK = "#231c18";
const rnd = (i: number) => ((Math.sin(i * 91.37) * 43758.5453) % 1 + 1) % 1;

// Anclajes normalizados (x, y del encuadre). JSON literal: lo lee el test de sincronía.
export const SET_ANCHORS = {"gallery_interior": {"painting": [0.62, 0.5], "floor": 0.815}, "service_corridor": {"floor": 0.8}, "building_exit": {"door": [0.84, 0.56], "floor": 0.81}, "period_room": {"trunk": [0.63, 0.81], "desk": [0.24, 0.81], "floor": 0.81}};
export const ACTOR_SETS = Object.keys(SET_ANCHORS);

/* ------------------------------------------------------------------ piezas comunes */
const Frame: React.FC<{ x: number; y: number; w: number; h: number; kind: number; gold?: boolean }> = ({ x, y, w, h, kind, gold = true }) => {
  const fr = gold ? "#a9853f" : "#5b3b22", fr2 = gold ? "#e2c06c" : "#7a5233";
  const skies = [["#7b8b74", "#c9b98f"], ["#3d4a52", "#8a9a8e"], ["#6a4b33", "#c8a26b"], ["#2f3a2e", "#7c8a5e"]];
  const [a, b] = skies[kind % skies.length];
  return (
    <g>
      <rect x={x - 6} y={y + 8} width={w + 12} height={h + 12} fill="rgba(0,0,0,.35)" />
      <rect x={x} y={y} width={w} height={h} fill={fr} stroke={INK} strokeWidth={5} />
      <rect x={x + 10} y={y + 10} width={w - 20} height={h - 20} fill="none" stroke={fr2} strokeWidth={4} />
      <defs><linearGradient id={`fg${kind}${x}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs>
      <rect x={x + 18} y={y + 18} width={w - 36} height={h - 36} fill={`url(#fg${kind}${x})`} stroke="#3a2a18" strokeWidth={3} />
      {kind % 2 === 0
        ? <path d={`M ${x + 18} ${y + h * 0.66} Q ${x + w * 0.4} ${y + h * 0.5} ${x + w - 18} ${y + h * 0.62} L ${x + w - 18} ${y + h - 18} L ${x + 18} ${y + h - 18} Z`} fill="rgba(40,30,20,.45)" />
        : <g><ellipse cx={x + w / 2} cy={y + h * 0.42} rx={w * 0.14} ry={h * 0.15} fill="rgba(210,170,130,.75)" />
            <path d={`M ${x + w * 0.22} ${y + h - 18} Q ${x + w / 2} ${y + h * 0.5} ${x + w * 0.78} ${y + h - 18} Z`} fill="rgba(40,30,25,.8)" /></g>}
    </g>
  );
};

/** La Gioconda simplificada (obra de dominio público), para el cuadro que se descuelga. Coordenadas centradas. */
export const Portrait: React.FC<{ w: number; h: number }> = ({ w, h }) => (
  <g>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#8a6a2e" stroke={INK} strokeWidth={6} />
    <rect x={-w / 2 + 10} y={-h / 2 + 10} width={w - 20} height={h - 20} fill="none" stroke="#d9b45e" strokeWidth={4} />
    <defs><linearGradient id="gio" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7d8a62" /><stop offset="0.55" stopColor="#8c7a4a" /><stop offset="1" stopColor="#3e3220" /></linearGradient></defs>
    <rect x={-w / 2 + 18} y={-h / 2 + 18} width={w - 36} height={h - 36} fill="url(#gio)" />
    <path d={`M ${-w / 2 + 18} ${-h * 0.05} Q ${-w * 0.2} ${-h * 0.14} ${-w * 0.08} ${-h * 0.04}`} stroke="#5d6a52" strokeWidth={5} fill="none" />
    <path d={`M ${-w * 0.36} ${h / 2 - 18} Q ${-w * 0.34} ${h * 0.02} ${-w * 0.16} ${-h * 0.04} Q 0 ${-h * 0.1} ${w * 0.16} ${-h * 0.04} Q ${w * 0.34} ${h * 0.02} ${w * 0.36} ${h / 2 - 18} Z`} fill="#2d241c" />
    <path d={`M ${-w * 0.2} ${-h * 0.08} Q ${-w * 0.22} ${-h * 0.36} 0 ${-h * 0.37} Q ${w * 0.22} ${-h * 0.36} ${w * 0.2} ${-h * 0.08} Q ${w * 0.12} ${h * 0.04} 0 ${h * 0.02} Q ${-w * 0.12} ${h * 0.04} ${-w * 0.2} ${-h * 0.08} Z`} fill="#22190f" />
    <ellipse cx={0} cy={-h * 0.18} rx={w * 0.12} ry={h * 0.13} fill="#c99d68" />
    <path d={`M ${-w * 0.04} ${-h * 0.12} Q 0 ${-h * 0.105} ${w * 0.04} ${-h * 0.12}`} stroke="#6a4630" strokeWidth={2} fill="none" />
    <path d={`M ${-w * 0.12} ${h * 0.16} Q 0 ${h * 0.1} ${w * 0.14} ${h * 0.17} Q 0 ${h * 0.22} ${-w * 0.12} ${h * 0.16} Z`} fill="#c99d68" />
    <path d={`M ${-w * 0.1} ${-h * 0.03} Q 0 ${h * 0.03} ${w * 0.1} ${-h * 0.03}`} fill="#c99d68" />
  </g>
);

const Parquet: React.FC<{ top: number; vx: number; color: string; scroll?: number }> = ({ top, vx, color, scroll = 0 }) => (
  <g>
    <rect y={top} width={W} height={H - top} fill={color} />
    {Array.from({ length: 23 }).map((_, i) => {
      const x0 = -1200 + i * 150 - (scroll % 150);
      return <line key={i} x1={vx + (x0 - vx) * 0.3} y1={top} x2={x0} y2={H} stroke="rgba(0,0,0,.22)" strokeWidth={3} />;
    })}
    {[0.08, 0.2, 0.36, 0.56, 0.8].map((k, i) => <line key={`h${i}`} x1={0} y1={top + (H - top) * k} x2={W} y2={top + (H - top) * k} stroke="rgba(0,0,0,.14)" strokeWidth={2} />)}
    <rect y={top} width={W} height={(H - top) * 0.5} fill="url(#floorSheen)" />
    <defs><linearGradient id="floorSheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="rgba(255,230,180,.16)" /><stop offset="1" stopColor="rgba(0,0,0,0)" /></linearGradient></defs>
  </g>
);

/* ------------------------------------------------------------------ Louvre: Salon Carré */
const SalonBack: React.FC<{ t: number; empty: number }> = ({ t, empty }) => {
  const [px, py] = SET_ANCHORS.gallery_interior.painting;
  const cx = px * W, cy = py * H, floor = SET_ANCHORS.gallery_interior.floor * H - 40;
  return (
    <g>
      <rect width={W} height={H} fill="#4a1c1b" />
      {/* damasco */}
      {Array.from({ length: 13 }).map((_, i) => Array.from({ length: 16 }).map((__, j) => (
        <path key={`${i}-${j}`} d={`M ${i * 90 + (j % 2) * 45} ${j * 90 + 300} q 14 -22 28 0 q -14 22 -28 0 Z`} fill="rgba(140,50,40,.35)" />
      )))}
      {/* cornisa dorada y claraboya */}
      <rect y={0} width={W} height={220} fill="#2a1a12" />
      <rect y={210} width={W} height={42} fill="#a9853f" stroke={INK} strokeWidth={5} />
      {Array.from({ length: 28 }).map((_, i) => <rect key={i} x={i * 40} y={226} width={20} height={14} fill="#e2c06c" />)}
      <path d={`M 0 0 L ${W} 0 L ${W} 150 L 0 150 Z`} fill="#c9c2a8" opacity={0.5} />
      {Array.from({ length: 7 }).map((_, i) => <line key={i} x1={i * 180} y1={0} x2={i * 180} y2={150} stroke="#5a4a36" strokeWidth={10} />)}
      {/* zócalo */}
      <rect y={floor - 150} width={W} height={150} fill="#3a2418" stroke={INK} strokeWidth={4} />
      {Array.from({ length: 6 }).map((_, i) => <rect key={i} x={20 + i * 180} y={floor - 130} width={150} height={110} fill="none" stroke="#5c3c26" strokeWidth={5} />)}
      {/* colgado de salón: varias obras a distintas alturas */}
      <Frame x={40} y={330} w={300} h={220} kind={0} />
      <Frame x={60} y={600} w={240} h={320} kind={1} />
      <Frame x={380} y={300} w={330} h={250} kind={2} />
      <Frame x={850} y={330} w={210} h={300} kind={3} />
      <Frame x={880} y={700} w={190} h={240} kind={0} />
      <Frame x={30} y={980} w={260} h={190} kind={2} />
      {/* hueco donde estaba la Gioconda: pared más clara y los cuatro ganchos */}
      <g opacity={empty}>
        <rect x={cx - 118} y={cy - 158} width={236} height={316} fill="#6a2c26" />
        {[[-80, -150], [80, -150]].map(([dx, dy], i) => <g key={i}><path d={`M ${cx + dx} ${cy + dy - 40} L ${cx + dx} ${cy + dy}`} stroke="#2a2420" strokeWidth={4} />
          <path d={`M ${cx + dx - 8} ${cy + dy} q 8 14 16 0`} fill="none" stroke="#2a2420" strokeWidth={5} /></g>)}
      </g>
      {/* rayos de la claraboya con polvo en suspensión */}
      <g style={{ mixBlendMode: "screen" }}>
        <polygon points={`200,150 520,150 ${760 + Math.sin(t * 0.3) * 6},${floor + 120} 300,${floor + 120}`} fill="rgba(255,236,190,.10)" />
        <polygon points={`560,150 760,150 ${980 + Math.sin(t * 0.3) * 6},${floor + 120} 760,${floor + 120}`} fill="rgba(255,236,190,.07)" />
        {Array.from({ length: 26 }).map((_, i) => {
          const y = ((rnd(i) * 1200 + t * (8 + rnd(i + 3) * 10)) % 1200) + 160;
          return <circle key={i} cx={260 + rnd(i + 7) * 520 + (y - 160) * 0.35} cy={y} r={1.6 + rnd(i + 9) * 2} fill="#fff4dc" opacity={0.35} />;
        })}
      </g>
      <Parquet top={floor} vx={540} color="#6b4428" />
    </g>
  );
};
const SalonFront: React.FC<{ t: number }> = () => (
  <g>
    {/* banco de terciopelo y poste de cordón en primer plano: profundidad */}
    <g transform={`translate(930 ${H - 210})`}><rect x={-160} y={-70} width={320} height={80} rx={14} fill="#5b1f22" stroke={INK} strokeWidth={6} />
      <rect x={-150} y={10} width={20} height={120} fill="#3a2418" stroke={INK} strokeWidth={4} /><rect x={130} y={10} width={20} height={120} fill="#3a2418" stroke={INK} strokeWidth={4} /></g>
    <g transform={`translate(70 ${H - 150})`}><rect x={-12} y={-260} width={24} height={260} fill="#b08b45" stroke={INK} strokeWidth={4} /><circle cx={0} cy={-270} r={20} fill="#e2c06c" stroke={INK} strokeWidth={4} />
      <path d="M 0 -250 Q 160 -170 330 -240" fill="none" stroke="#7a1d22" strokeWidth={16} /></g>
  </g>
);

/* ---------------------------------------------------------- Louvre: pasillo de servicio (alzado lateral) */
const CorridorBack: React.FC<{ t: number; scroll: number; era: number }> = ({ t, scroll, era }) => {
  const floor = SET_ANCHORS.service_corridor.floor * H - 30;
  const far = -scroll * 0.55;
  return (
    <g>
      <rect width={W} height={H} fill="#5e5648" />
      <g transform={`translate(${((far % 360) + 360) % 360 - 360} 0)`}>
        {Array.from({ length: 6 }).map((_, i) => {
          const x = i * 360;
          return (
            <g key={i}>
              {/* arco ciego con puerta o ventana alterna */}
              <path d={`M ${x + 40} ${floor} L ${x + 40} 640 Q ${x + 180} 470 ${x + 320} 640 L ${x + 320} ${floor} Z`} fill="#4d463b" stroke={INK} strokeWidth={5} />
              {i % 2 === 0
                ? <g><rect x={x + 100} y={760} width={160} height={floor - 760} fill="#3a2a1c" stroke={INK} strokeWidth={5} />
                    <rect x={x + 116} y={780} width={56} height={200} fill="none" stroke="#5b4430" strokeWidth={4} /><rect x={x + 188} y={780} width={56} height={200} fill="none" stroke="#5b4430" strokeWidth={4} />
                    <circle cx={x + 236} cy={1010} r={7} fill="#c9a24f" /></g>
                : <g><rect x={x + 90} y={680} width={180} height={300} fill="#c9d3d6" stroke={INK} strokeWidth={6} />
                    <line x1={x + 180} y1={680} x2={x + 180} y2={980} stroke={INK} strokeWidth={5} /><line x1={x + 90} y1={830} x2={x + 270} y2={830} stroke={INK} strokeWidth={5} />
                    <polygon points={`${x + 90},680 ${x + 270},680 ${x + 420},${floor + 260} ${x + 160},${floor + 260}`} fill="rgba(255,240,200,.12)" /></g>}
              {/* luz de la época: aplique (antes de 1950) o tubo fluorescente con su parpadeo */}
              {era < 1950
                ? <g transform={`translate(${x + 345} 760)`}><rect x={-6} y={0} width={12} height={40} fill="#2a2420" />
                    <circle cx={0} cy={50} r={16} fill="#ffe2a0" opacity={0.85 + 0.1 * Math.sin(t * 9 + i)} /><circle cx={0} cy={50} r={70} fill="rgba(255,220,150,.14)" /></g>
                : <g transform={`translate(${x + 180} 470)`}><rect x={-110} y={0} width={220} height={18} rx={6} fill="#e9f2ee" opacity={Math.sin(t * 31 + i * 7) > 0.97 ? 0.4 : 0.95} />
                    <ellipse cx={0} cy={60} rx={260} ry={110} fill="rgba(210,240,230,.10)" /></g>}
            </g>
          );
        })}
      </g>
      <rect y={floor - 40} width={W} height={40} fill="#3e362c" />
      {/* suelo de losas que se desplaza con la marcha (misma velocidad que los pies) */}
      <rect y={floor} width={W} height={H - floor} fill="#7d7464" />
      {Array.from({ length: 14 }).map((_, i) => {
        const x = ((i * 120 - scroll) % 1680 + 1680) % 1680 - 300;
        return <line key={i} x1={x} y1={floor} x2={x - 160} y2={H} stroke="rgba(0,0,0,.25)" strokeWidth={3} />;
      })}
      {[0.12, 0.32, 0.6].map((k, i) => <line key={`r${i}`} x1={0} y1={floor + (H - floor) * k} x2={W} y2={floor + (H - floor) * k} stroke="rgba(0,0,0,.18)" strokeWidth={3} />)}
    </g>
  );
};
const CorridorFront: React.FC<{ t: number; scroll: number }> = ({ scroll }) => {
  const near = -scroll * 1.6;   // columnas cercanas: pasan más rápido que el personaje (paralaje)
  return (
    <g transform={`translate(${((near % 900) + 900) % 900 - 900} 0)`}>
      {[0, 900, 1800].map((x) => <g key={x}><rect x={x + 600} y={0} width={110} height={H} fill="#2b2620" stroke={INK} strokeWidth={6} />
        <rect x={x + 586} y={H - 260} width={138} height={260} fill="#221e19" /><rect x={x + 612} y={0} width={18} height={H} fill="rgba(255,255,255,.05)" /></g>)}
    </g>
  );
};

/* ---------------------------------------------------------- Louvre: salida de servicio hacia la calle */
const ExitBack: React.FC<{ t: number }> = ({ t }) => {
  const floor = SET_ANCHORS.building_exit.floor * H - 30;
  const [dx] = SET_ANCHORS.building_exit.door;
  const doorX = dx * W;
  return (
    <g>
      <rect width={W} height={H} fill="#3d372f" />
      {Array.from({ length: 10 }).map((_, j) => Array.from({ length: 7 }).map((__, i) => (
        <rect key={`${i}-${j}`} x={i * 160 + (j % 2) * 80 - 40} y={300 + j * 100} width={156} height={96} fill="none" stroke="rgba(0,0,0,.18)" strokeWidth={3} />
      )))}
      {/* vano de la puerta con la calle de París al fondo (luz de mañana) */}
      <g>
        <rect x={doorX - 150} y={520} width={300} height={floor - 520} fill="#e9dfc6" />
        <rect x={doorX - 150} y={520} width={300} height={260} fill="#cfd7d8" />
        <rect x={doorX - 120} y={600} width={90} height={300} fill="#bfb49c" /><rect x={doorX + 10} y={560} width={110} height={340} fill="#c9bfa6" />
        {Array.from({ length: 6 }).map((_, i) => <rect key={i} x={doorX - 110 + (i % 2) * 140} y={630 + Math.floor(i / 2) * 90} width={34} height={52} fill="#8a8a82" />)}
        <rect x={doorX + 60} y={700} width={8} height={floor - 700} fill="#2c2c2c" /><circle cx={doorX + 64} cy={694} r={14} fill="#f6e6b0" />
        <rect x={doorX - 150} y={520} width={300} height={floor - 520} fill="none" stroke={INK} strokeWidth={8} />
        <path d={`M ${doorX + 150} 520 L ${doorX + 220} 560 L ${doorX + 220} ${floor + 10} L ${doorX + 150} ${floor}`} fill="#4a3624" stroke={INK} strokeWidth={6} />
        <path d={`M ${doorX - 170} 520 Q ${doorX} 400 ${doorX + 170} 520`} fill="none" stroke="#5a4e3e" strokeWidth={22} />
      </g>
      {/* charco de luz que entra por la puerta */}
      <g style={{ mixBlendMode: "screen" }}>
        <polygon points={`${doorX - 150},${floor} ${doorX + 150},${floor} ${doorX - 60},${H} ${doorX - 520},${H}`} fill="rgba(255,240,205,.22)" />
        <polygon points={`${doorX - 150},520 ${doorX + 150},520 ${doorX - 500},${floor + 200} ${doorX - 700},${floor}`} fill="rgba(255,240,205,.06)" />
        {Array.from({ length: 18 }).map((_, i) => {
          const k = ((rnd(i) + t * 0.05) % 1);
          return <circle key={i} cx={doorX - 100 - k * 500 + rnd(i + 2) * 120} cy={560 + rnd(i + 5) * (floor - 560)} r={2} fill="#fff6dc" opacity={0.4} />;
        })}
      </g>
      <rect y={floor} width={W} height={H - floor} fill="#5d5547" />
      {Array.from({ length: 10 }).map((_, i) => <line key={i} x1={i * 130 - 100} y1={floor} x2={i * 130 - 360} y2={H} stroke="rgba(0,0,0,.22)" strokeWidth={3} />)}
      {/* escalera de servicio a la izquierda */}
      {Array.from({ length: 7 }).map((_, i) => <rect key={i} x={-20} y={floor - 60 - i * 70} width={260 - i * 26} height={70} fill="#4b4338" stroke={INK} strokeWidth={4} />)}
    </g>
  );
};

/* ---------------------------------------------------------- Habitación de París (1911–1913) */
const RoomBack: React.FC<{ t: number; era: number }> = ({ t, era }) => {
  const floor = SET_ANCHORS.period_room.floor * H - 40;
  const flick = 0.9 + 0.1 * Math.sin(t * 11) * Math.sin(t * 3.3);
  return (
    <g>
      {/* empapelado según la década */}
      <rect width={W} height={H} fill={era < 1930 ? "#6d5a45" : era < 1960 ? "#7d8a7a" : era < 1980 ? "#8a6a3e" : "#a69a86"} />
      {era < 1960
        ? Array.from({ length: 14 }).map((_, i) => <rect key={i} x={i * 80} y={0} width={36} height={floor} fill="rgba(60,40,25,.18)" />)
        : era < 1980
          ? Array.from({ length: 9 }).map((_, i) => Array.from({ length: 12 }).map((__, j) => <circle key={`${i}-${j}`} cx={60 + i * 120 + (j % 2) * 60} cy={60 + j * 110} r={34} fill="none" stroke="rgba(120,60,20,.35)" strokeWidth={10} />))
          : null}
      {/* techo abuhardillado */}
      <path d={`M 0 0 L ${W} 0 L ${W} 380 L 700 0 Z`} fill="#4a3c2e" />
      <path d={`M 700 0 L ${W} 380`} stroke={INK} strokeWidth={8} />
      {/* ventana con tejados de París de noche */}
      <g transform="translate(560 430)">
        <rect x={0} y={0} width={300} height={360} fill="#16202e" stroke={INK} strokeWidth={10} />
        <circle cx={220} cy={70} r={26} fill="#e8e4d4" />
        <path d="M 0 250 L 40 210 L 80 230 L 80 190 L 130 190 L 130 230 L 190 200 L 240 230 L 240 180 L 270 180 L 270 220 L 300 210 L 300 360 L 0 360 Z" fill="#0c121b" />
        {[[60, 280], [150, 300], [250, 290]].map(([x, y], i) => <rect key={i} x={x} y={y} width={12} height={16} fill="#e7b85a" opacity={0.6 + 0.3 * Math.sin(t + i)} />)}
        <line x1={150} y1={0} x2={150} y2={360} stroke={INK} strokeWidth={8} /><line x1={0} y1={180} x2={300} y2={180} stroke={INK} strokeWidth={8} />
        <path d="M -30 -10 L 60 -10 L 40 380 L -30 380 Z" fill="#7a2f2a" opacity={0.9} />
      </g>
      {/* cama de hierro al fondo, palanganero y estantería */}
      <g transform={`translate(80 ${floor})`}>
        <rect x={0} y={-150} width={380} height={70} fill="#d8cfbd" stroke={INK} strokeWidth={5} />
        <path d="M 0 -250 L 0 0 M 380 -170 L 380 0" stroke="#2a2420" strokeWidth={10} />
        {[30, 60, 90].map((x) => <line key={x} x1={x - 30} y1={-250 + 0} x2={x - 30} y2={-150} stroke="#2a2420" strokeWidth={5} />)}
        <rect x={10} y={-180} width={110} height={40} rx={18} fill="#ece4d4" stroke={INK} strokeWidth={4} />
      </g>
      <g transform={`translate(930 ${floor})`}><rect x={-60} y={-210} width={120} height={210} fill="#5a3e28" stroke={INK} strokeWidth={5} />
        <ellipse cx={0} cy={-218} rx={50} ry={12} fill="#d9d2c4" stroke={INK} strokeWidth={4} /><path d="M -14 -270 Q -26 -240 -10 -222 L 12 -222 Q 24 -246 14 -270 Z" fill="#cfc6b4" stroke={INK} strokeWidth={4} /></g>
      {/* lámpara de aceite: luz cálida con parpadeo */}
      <g style={{ mixBlendMode: "screen" }}><circle cx={300} cy={floor - 330} r={420} fill="rgba(255,190,110,.12)" opacity={flick} /></g>
      <rect y={floor} width={W} height={H - floor} fill="#4b3424" />
      {Array.from({ length: 9 }).map((_, i) => <line key={i} x1={0} y1={floor + i * 60 + 10} x2={W} y2={floor + i * 60 + 10} stroke="rgba(0,0,0,.25)" strokeWidth={3} />)}
      <ellipse cx={560} cy={floor + 220} rx={430} ry={90} fill="#6e2b2b" opacity={0.85} />
    </g>
  );
};
const RoomFront: React.FC<{ t: number; era: number }> = ({ t, era }) => {
  const [dx] = SET_ANCHORS.period_room.desk;
  const floor = SET_ANCHORS.period_room.floor * H - 40;
  const flick = 0.85 + 0.15 * Math.sin(t * 11) * Math.sin(t * 3.3);
  return (
    <g>
      {/* mesa con lámpara a la izquierda (primer plano) */}
      <g transform={`translate(${dx * W - 30} ${floor})`}>
        <rect x={-150} y={-250} width={330} height={26} fill="#6b4a2e" stroke={INK} strokeWidth={6} />
        <rect x={-140} y={-224} width={20} height={224} fill="#4c341f" stroke={INK} strokeWidth={4} /><rect x={150} y={-224} width={20} height={224} fill="#4c341f" stroke={INK} strokeWidth={4} />
        {era < 1925
          ? <g transform="translate(130 -250)"><ellipse cx={0} cy={-8} rx={26} ry={10} fill="#8a6a3a" stroke={INK} strokeWidth={3} />
              <path d="M -14 -10 Q -24 -60 0 -80 Q 24 -60 14 -10 Z" fill="rgba(255,240,200,.55)" stroke={INK} strokeWidth={3} />
              <ellipse cx={0} cy={-42} rx={6} ry={14 * flick} fill="#ffcc66" /></g>
          : <g transform="translate(130 -250)"><rect x={-6} y={-90} width={12} height={90} fill="#3a3a3a" /><ellipse cx={0} cy={-4} rx={30} ry={8} fill="#3a3a3a" />
              <path d="M -50 -90 L 50 -90 L 30 -140 L -30 -140 Z" fill="#d9c79a" stroke={INK} strokeWidth={3} /><ellipse cx={0} cy={-84} rx={44} ry={8} fill="#fff1c8" opacity={0.9} /></g>}
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ API */
export const SetBack: React.FC<{ setting: string; t: number; scroll?: number; empty?: number; era?: number }> = ({ setting, t, scroll = 0, empty = 0, era = 1950 }) => {
  if (setting === "gallery_interior") return <SalonBack t={t} empty={empty} />;
  if (setting === "service_corridor") return <CorridorBack t={t} scroll={scroll} era={era} />;
  if (setting === "building_exit") return <ExitBack t={t} />;
  if (setting === "period_room") return <RoomBack t={t} era={era} />;
  return null;
};
export const SetFront: React.FC<{ setting: string; t: number; scroll?: number; era?: number }> = ({ setting, t, scroll = 0, era = 1950 }) => {
  if (setting === "gallery_interior") return <SalonFront t={t} />;
  if (setting === "service_corridor") return <CorridorFront t={t} scroll={scroll} />;
  if (setting === "period_room") return <RoomFront t={t} era={era} />;
  return null;
};
