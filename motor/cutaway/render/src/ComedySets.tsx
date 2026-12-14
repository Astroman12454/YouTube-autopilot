import React from "react";

/* ============================================================================================
 * Escenarios dibujados del humor (Luis, 10-12-2026: «las animaciones y el fondo son malísimos, más realismo en los escenarios»;
 * 21:23 «sigue mejorando los paisajes, fondos y animaciones»).
 * Dibujo plano con contorno, como los Shorts de humor de referencia, pero con sitios de verdad:
 *  - profundidad: capas lejanas con bruma, capas medias y primer plano (matas en las esquinas) con paralaje de cámara: lo lejano
 *    se desplaza y se acerca despacio, el suelo donde pisa el personaje queda quieto (la cámara orbita alrededor de él);
 *  - luz: sol con halo, rayos suaves, sombras de contacto bajo cada objeto y cara en sombra de los edificios, brillo en cristales;
 *  - vida: nubes, pájaros que aletean, coches que pasan, avión que despega, humo, agua, maíz y árboles con viento, hojas.
 * bg de la escena info: "set_<nombre>". El personaje se coloca con y ≈ GROUND.
 * ========================================================================================== */

const SW = 1080, SH = 1920, INK = "#1d1d22";
export const GROUND = 1500;
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Cámara: deriva lateral lenta + acercamiento suave. depth 1 = horizonte (se mueve del todo), 0 = suelo del personaje (quieto). */
const cam = (t: number, depth: number) => {
  const dx = depth * 26 * Math.sin(t * 0.32), push = 1 + depth * 0.035 * Math.min(1, t / 3);
  return `translate(${540 + dx},${GROUND}) scale(${push}) translate(${-540},${-GROUND})`;
};
const Depth: React.FC<{ t: number; d: number; children: React.ReactNode }> = ({ t, d, children }) => <g transform={cam(t, d)}>{children}</g>;

/** Bruma de lejanía: aclara lo que queda detrás (perspectiva aérea). */
const Haze: React.FC<{ y0: number; y1: number; c?: string; o?: number }> = ({ y0, y1, c = "#e8f4ff", o = 0.45 }) => <g>
  <defs><linearGradient id={`hz${y0}${y1}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c} stopOpacity={0} /><stop offset="1" stopColor={c} stopOpacity={o} /></linearGradient></defs>
  <rect x={-100} y={y0} width={SW + 200} height={y1 - y0} fill={`url(#hz${y0}${y1})`} />
</g>;

const Sky: React.FC<{ top: string; bot: string; t: number; clouds?: number; sun?: boolean; night?: boolean; sx?: number; sy?: number }> = ({ top, bot, t, clouds = 3, sun = true, night, sx = 860, sy = 330 }) => <g>
  <defs>
    <linearGradient id={`sky-${top}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={bot} /></linearGradient>
    <radialGradient id={`sun-${top}`}><stop offset="0" stopColor="#fff6c8" stopOpacity={0.85} /><stop offset="0.35" stopColor="#fff2b0" stopOpacity={0.35} /><stop offset="1" stopColor="#fff2b0" stopOpacity={0} /></radialGradient>
  </defs>
  <rect x={-100} y={-100} width={SW + 200} height={SH + 200} fill={`url(#sky-${top})`} />
  {night ? [...Array(50)].map((_, i) => <circle key={i} cx={(i * 263) % SW} cy={(i * 137) % 1100} r={i % 5 === 0 ? 3 : 1.6} fill="#fff" opacity={0.5 + 0.5 * Math.sin(t * 2 + i)} />) : null}
  {sun ? <g>
    <circle cx={sx} cy={sy} r={360} fill={`url(#sun-${top})`} />
    {!night ? [...Array(9)].map((_, i) => { const a = (i / 9) * Math.PI * 2 + t * 0.06; return <path key={i} d={`M ${sx} ${sy} L ${sx + 900 * Math.cos(a - 0.05)} ${sy + 900 * Math.sin(a - 0.05)} L ${sx + 900 * Math.cos(a + 0.05)} ${sy + 900 * Math.sin(a + 0.05)} Z`} fill="#fff8d0" opacity={0.07} />; }) : null}
    <circle cx={sx} cy={sy} r={84} fill={night ? "#f2f0e0" : "#ffe46b"} /><circle cx={sx - 22} cy={sy - 24} r={26} fill="#fff" opacity={0.35} /></g> : null}
  {[...Array(clouds)].map((_, i) => { const w = 0.8 + rnd(i) * 0.6, x = ((i * 420 + t * (14 + i * 5)) % (SW + 600)) - 300, y = 200 + i * 140;
    return <g key={i} transform={`translate(${x},${y}) scale(${w})`} opacity={night ? 0.25 : 1}>
      <ellipse cx={6} cy={26} rx={150} ry={22} fill="#b9cfe2" opacity={0.6} />
      <ellipse rx={110} ry={42} fill="#fff" /><ellipse cx={-70} cy={12} rx={72} ry={32} fill="#fff" /><ellipse cx={80} cy={10} rx={82} ry={34} fill="#fff" /><ellipse cx={-10} cy={-30} rx={60} ry={36} fill="#fff" />
      <ellipse cx={10} cy={24} rx={130} ry={14} fill="#dbe7f2" /></g>; })}
</g>;

/** Pájaros en V que cruzan el cielo aleteando. */
const Birds: React.FC<{ t: number; n?: number; y?: number; c?: string }> = ({ t, n = 4, y = 520, c = INK }) => <g>
  {[...Array(n)].map((_, i) => { const x = ((t * (90 + i * 12) + i * 260) % (SW + 300)) - 150, yy = y + i * 46 + 14 * Math.sin(t * 1.3 + i), f = 14 * Math.sin(t * 11 + i * 1.7);
    return <path key={i} d={`M ${x - 22} ${yy - f} Q ${x - 10} ${yy - 6} ${x} ${yy} Q ${x + 10} ${yy - 6} ${x + 22} ${yy - f}`} stroke={c} strokeWidth={4} fill="none" strokeLinecap="round" />; })}
</g>;

/** Suelo: degradado (más oscuro abajo), matas de hierba y piedrecitas. */
const Ground: React.FC<{ c: string; c2: string; y?: number; tufts?: string; t?: number }> = ({ c, c2, y = GROUND - 60, tufts, t = 0 }) => <g>
  <defs><linearGradient id={`gr${c}${y}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c} /><stop offset="1" stopColor={c2} /></linearGradient></defs>
  <rect x={-100} y={y} width={SW + 200} height={SH - y + 100} fill={`url(#gr${c}${y})`} />
  <rect x={-100} y={y} width={SW + 200} height={8} fill="#fff" opacity={0.18} />
  {[...Array(26)].map((_, i) => { const px = rnd(i + 3) * SW, py = y + 30 + rnd(i + 9) * (SH - y - 40), s = 0.6 + (py - y) / (SH - y);
    return tufts ? <path key={i} transform={`translate(${px},${py}) scale(${s}) rotate(${4 * Math.sin(t * 2 + i)})`} d="M -14 0 Q -12 -22 -20 -34 M 0 0 Q 2 -30 -2 -44 M 14 0 Q 14 -22 22 -32" stroke={tufts} strokeWidth={5} fill="none" strokeLinecap="round" />
      : <ellipse key={i} cx={px} cy={py} rx={10 * s} ry={5 * s} fill={c2} opacity={0.6} />; })}
</g>;

const Hills: React.FC<{ y: number; c: string; amp?: number; seed?: number; light?: string }> = ({ y, c, amp = 60, seed = 1, light }) => {
  const d = `M -100 ${y} ${[...Array(8)].map((_, i) => `Q ${i * 180 - 10} ${y - amp * (0.6 + 0.4 * Math.sin(i * 1.7 + seed))} ${(i + 1) * 180 - 100} ${y}`).join(" ")} L ${SW + 100} ${SH} L -100 ${SH} Z`;
  return <g><path d={d} fill={c} />{light ? <path d={d} fill="none" stroke={light} strokeWidth={8} opacity={0.5} /> : null}</g>;
};

/** Sombra de contacto (todo lo que toca el suelo la lleva). */
const Shadow: React.FC<{ x: number; y: number; w: number }> = ({ x, y, w }) => <ellipse cx={x} cy={y} rx={w / 2} ry={w * 0.06 + 6} fill="#000" opacity={0.22} />;

/** Cristal con brillo diagonal. */
const Win: React.FC<{ x: number; y: number; w: number; h: number; c?: string; sw?: number }> = ({ x, y, w, h, c = "#bfe6ff", sw = 4 }) => <g>
  <rect x={x} y={y} width={w} height={h} fill={c} stroke={INK} strokeWidth={sw} />
  <path d={`M ${x + w * 0.15} ${y + h} L ${x + w * 0.55} ${y} L ${x + w * 0.75} ${y} L ${x + w * 0.35} ${y + h} Z`} fill="#fff" opacity={0.45} />
</g>;

const House: React.FC<{ x: number; y: number; s?: number; c: string; roof: string; t?: number; smoke?: boolean }> = ({ x, y, s = 1, c, roof, t = 0, smoke }) => <g transform={`translate(${x},${y}) scale(${s})`}>
  <Shadow x={10} y={4} w={300} />
  <rect x={70} y={-310} width={34} height={90} fill="#8a4a3a" stroke={INK} strokeWidth={5} />
  {smoke ? <Smoke x={86} y={-310} t={t} c="#c8c8c8" s={0.5} /> : null}
  <rect x={-110} y={-170} width={220} height={170} fill={c} stroke={INK} strokeWidth={5} />
  {[...Array(7)].map((_, i) => <line key={i} x1={-108} y1={-150 + i * 22} x2={108} y2={-150 + i * 22} stroke={INK} strokeWidth={1.5} opacity={0.18} />)}
  <rect x={40} y={-170} width={70} height={170} fill="#000" opacity={0.12} />
  <path d="M -130 -170 L 0 -270 L 130 -170 Z" fill={roof} stroke={INK} strokeWidth={5} /><path d="M 0 -270 L 130 -170 L 60 -170 Z" fill="#000" opacity={0.15} />
  <rect x={-130} y={-176} width={260} height={10} fill="#000" opacity={0.2} />
  <rect x={-24} y={-90} width={48} height={90} fill="#7a4a2a" stroke={INK} strokeWidth={4} /><circle cx={14} cy={-44} r={4} fill="#f2c84a" />
  {[-70, 70].map((wx) => <g key={wx}><Win x={wx - 26} y={-140} w={52} h={44} /><line x1={wx} y1={-140} x2={wx} y2={-96} stroke={INK} strokeWidth={3} /><rect x={wx - 32} y={-96} width={64} height={8} fill="#fff" stroke={INK} strokeWidth={3} /></g>)}
  <path d="M -60 0 Q -80 -40 -50 -46 Q -30 -60 -14 -40 Q 0 -10 -20 0 Z" fill="#4f9a3a" stroke={INK} strokeWidth={3} transform="translate(-60,0)" />
</g>;

const Smoke: React.FC<{ x: number; y: number; t: number; c?: string; s?: number }> = ({ x, y, t, c = "#8a8a8a", s = 1 }) => <g>
  {[0, 1, 2, 3, 4].map((i) => { const p = ((t * 0.35 + i / 5) % 1); return <g key={i}>
    <circle cx={x + 40 * p * s + 10 * Math.sin(t + i)} cy={y - 300 * p * s} r={(26 + 60 * p) * s} fill={c} opacity={0.6 * (1 - p)} />
    <circle cx={x + 40 * p * s + 10 * Math.sin(t + i) - 10 * s} cy={y - 300 * p * s - 10 * s} r={(12 + 26 * p) * s} fill="#fff" opacity={0.18 * (1 - p)} /></g>; })}
</g>;

const Flag: React.FC<{ x: number; y: number; t: number; s?: number }> = ({ x, y, t, s = 1 }) => <g transform={`translate(${x},${y}) scale(${s})`}>
  <line x1={0} y1={0} x2={0} y2={-260} stroke="#8a8a8a" strokeWidth={8} /><circle cx={0} cy={-264} r={8} fill="#f2c84a" />
  <g transform="translate(0,-258)">{[...Array(7)].map((_, i) => { const w = (k: number) => 9 * Math.sin(t * 5 - k * 2.2); return <path key={i}
    d={`M 0 ${i * 13} C 37 ${i * 13 + w(1)} 74 ${i * 13 + w(2)} 110 ${i * 13 + w(3)} L 110 ${i * 13 + 13 + w(3)} C 74 ${i * 13 + 13 + w(2)} 37 ${i * 13 + 13 + w(1)} 0 ${i * 13 + 13} Z`} fill={i % 2 ? "#fff" : "#d6262e"} />; })}
    <rect x={0} y={0} width={46} height={46} fill="#2a3f8a" />{[...Array(6)].map((_, i) => <circle key={i} cx={9 + (i % 3) * 14} cy={12 + Math.floor(i / 3) * 18} r={3} fill="#fff" />)}</g>
</g>;

/** Coche visto de lado; dir 1 = hacia la derecha. Ruedas que giran. */
const Car: React.FC<{ x: number; y: number; c: string; t: number; s?: number; dir?: number; truck?: boolean }> = ({ x, y, c, t, s = 1, dir = 1, truck }) => <g transform={`translate(${x},${y}) scale(${s * dir},${s})`}>
  <ellipse cx={0} cy={6} rx={130} ry={12} fill="#000" opacity={0.22} />
  <g transform={`translate(0,${1.5 * Math.sin(t * 20)})`}>
    {truck ? <><rect x={-130} y={-90} width={150} height={60} rx={6} fill={c} stroke={INK} strokeWidth={5} /><path d="M 20 -30 L 20 -110 L 80 -110 L 120 -64 L 130 -30 Z" fill={c} stroke={INK} strokeWidth={5} /><Win x={32} y={-100} w={44} h={34} sw={3} /></>
      : <><path d="M -120 -30 L -110 -70 L -60 -76 L -30 -116 L 50 -116 L 90 -76 L 124 -66 L 128 -30 Z" fill={c} stroke={INK} strokeWidth={5} /><Win x={-22} y={-108} w={30} h={30} sw={3} /><Win x={16} y={-108} w={30} h={30} sw={3} /></>}
    <rect x={-128} y={-36} width={260} height={10} fill="#000" opacity={0.2} /><rect x={118} y={-60} width={12} height={10} fill="#ffe46b" stroke={INK} strokeWidth={2} />
  </g>
  {[-76, 80].map((wx) => <g key={wx} transform={`translate(${wx},-22) rotate(${t * 900})`}><circle r={26} fill="#2a2a2e" stroke={INK} strokeWidth={4} /><circle r={11} fill="#b8bcc4" /><line x1={-11} y1={0} x2={11} y2={0} stroke={INK} strokeWidth={3} /></g>)}
</g>;

/** Coche que cruza en bucle por una línea de suelo. */
const Traffic: React.FC<{ t: number; y: number; s?: number; dir?: number; speed?: number; colors?: string[]; off?: number }> = ({ t, y, s = 0.6, dir = 1, speed = 260, colors = ["#d6262e", "#2a6ad6", "#f2c84a"], off = 0 }) => <g>
  {colors.map((c, i) => { const span = SW + 600, p = ((t * speed + i * span / colors.length + off) % span) - 300; const x = dir > 0 ? p : SW - p;
    return <Car key={i} x={x} y={y} c={c} t={t} s={s} dir={dir} truck={i === 1} />; })}
</g>;

/** Matas en primer plano (esquinas inferiores) que se mecen; dan profundidad sin tapar al personaje. */
const Foreground: React.FC<{ t: number; c?: string; c2?: string }> = ({ t, c = "#3f7a2e", c2 = "#2e5e22" }) => <g>
  {[[-30, 1, c2], [60, 1, c], [SW + 30, -1, c2], [SW - 70, -1, c]].map(([x, f, col], i) => <g key={i} transform={`translate(${x},${SH + 40}) scale(${f as number},1) rotate(${2.5 * Math.sin(t * 1.6 + i)})`}>
    {[...Array(7)].map((_, k) => <path key={k} d={`M ${k * 18 - 40} 0 Q ${k * 22 - 30} -180 ${k * 30 - 20 + 20 * Math.sin(k)} ${-260 - (k % 3) * 60}`} stroke={col as string} strokeWidth={22 - k} fill="none" strokeLinecap="round" />)}
  </g>)}
</g>;

/* ------------------------------------------------------------------ escenarios ------------------------------------------------------------------ */

/** Orilla del Cuyahoga: fábricas humeando, puente de celosía, río marrón con manchas de aceite. */
const RiverSet: React.FC<{ t: number }> = ({ t }) => <g>
  <Sky top="#93b4cc" bot="#e3cfa8" t={t} clouds={2} sx={240} sy={420} />
  <Depth t={t} d={1}>
    <Hills y={1060} c="#8fa48a" amp={40} seed={4} />
    {[...Array(9)].map((_, i) => <rect key={i} x={i * 130 - 40} y={980 - rnd(i) * 140} width={90} height={200 + rnd(i) * 140} fill="#9aa2a8" opacity={0.7} />)}
    <Haze y0={850} y1={1150} c="#e3cfa8" o={0.55} />
  </Depth>
  <Depth t={t} d={0.6}>
    {[[120, 1130, 260], [360, 1100, 340], [820, 1120, 290]].map(([x, y, h], i) => <g key={i}>
      <rect x={x - 90} y={y - 160} width={200} height={160} fill="#8a6a5a" stroke={INK} strokeWidth={5} /><rect x={x + 50} y={y - 160} width={60} height={160} fill="#000" opacity={0.15} />
      {[0, 1, 2].map((k) => <Win key={k} x={x - 70 + k * 50} y={y - 120} w={34} h={30} c={Math.sin(t * 3 + i + k) > 0.6 ? "#ffd86b" : "#c9b28a"} sw={3} />)}
      <path d={`M ${x - 90} ${y - 160} L ${x - 50} ${y - 200} L ${x - 10} ${y - 160} L ${x + 30} ${y - 200} L ${x + 70} ${y - 160}`} fill="#7a5a4a" stroke={INK} strokeWidth={4} />
      <rect x={x + 40} y={y - h} width={40} height={h - 160} fill="#6a5048" stroke={INK} strokeWidth={5} />{[0, 1].map((k) => <rect key={k} x={x + 40} y={y - h + 20 + k * 30} width={40} height={10} fill="#d6262e" />)}
      <Smoke x={x + 60} y={y - h} t={t + i} c="#5a5a5a" /></g>)}
    <g>{/* puente de celosía */}
      <rect x={-50} y={1032} width={SW + 100} height={20} fill="#5a5e66" stroke={INK} strokeWidth={4} />
      {[...Array(12)].map((_, i) => <path key={i} d={`M ${i * 100 - 50} 1032 L ${i * 100} 972 L ${i * 100 + 50} 1032`} stroke="#5a5e66" strokeWidth={8} fill="none" />)}
      <rect x={-50} y={966} width={SW + 100} height={10} fill="#5a5e66" />
      {[200, 860].map((x) => <rect key={x} x={x - 20} y={1052} width={40} height={210} fill="#6a6e76" stroke={INK} strokeWidth={4} />)}
      <g transform={`translate(${((t * 140) % (SW + 400)) - 200},1032)`}><rect x={-90} y={-46} width={180} height={40} rx={8} fill="#f2c84a" stroke={INK} strokeWidth={4} /><circle cx={-50} cy={-4} r={10} fill={INK} /><circle cx={50} cy={-4} r={10} fill={INK} /></g>
    </g>
  </Depth>
  <rect x={-100} y={1250} width={SW + 200} height={300} fill="#6a6a3e" />
  {[0, 1, 2, 3].map((i) => <path key={i} d={`M -40 ${1290 + i * 60} ${[...Array(12)].map((_, j) => `Q ${j * 100 + 10} ${1290 + i * 60 + 10 * Math.sin(t * 2 + j + i)} ${(j + 1) * 100 - 40} ${1290 + i * 60}`).join(" ")}`} stroke="#8a8a52" strokeWidth={6} fill="none" opacity={0.8} />)}
  {[0, 1, 2].map((i) => <ellipse key={i} cx={((i * 400 + t * 40) % (SW + 300)) - 150} cy={1300 + i * 70} rx={90} ry={14} fill="#3a2a5a" opacity={0.3} />)}
  {[0, 1].map((i) => <g key={i} transform={`translate(${((i * 600 + t * 55) % (SW + 300)) - 150},${1340 + i * 90}) rotate(${10 * Math.sin(t + i)})`}><rect x={-30} y={-14} width={60} height={28} rx={6} fill="#9a7a4a" stroke={INK} strokeWidth={3} /></g>)}
  <Ground c="#9a8a62" c2="#6a5a3a" y={GROUND - 20} tufts="#7a6a3a" t={t} />
</g>;

/** Barrio de Ohio: casas con porche, valla blanca, buzón, bandera, coches que pasan. */
const SuburbSet: React.FC<{ t: number }> = ({ t }) => <g>
  <Sky top="#6ebcf0" bot="#e2f3ff" t={t} />
  <Birds t={t} y={560} />
  <Depth t={t} d={1}><Hills y={1120} c="#a9cf8a" amp={50} light="#c8e6a8" /><Haze y0={900} y1={1150} /></Depth>
  <Depth t={t} d={0.55}>
    {[[90, "#3f8a3a"], [370, "#4a9a3e"], [740, "#3a7a34"], [1020, "#4a9a3e"]].map(([x, c], i) => <g key={i} transform={`translate(${x},1200) rotate(${1.5 * Math.sin(t * 1.4 + i)})`}><rect x={-12} y={-80} width={24} height={80} fill="#6a4a2a" /><circle cx={0} cy={-140} r={80} fill={c as string} stroke={INK} strokeWidth={4} /><circle cx={-24} cy={-164} r={34} fill="#fff" opacity={0.1} /></g>)}
    <House x={180} y={1320} c="#f2e2c2" roof="#a83a2a" t={t} smoke /><House x={560} y={1300} s={1.1} c="#cfe0f0" roof="#4a5a7a" t={t} /><House x={930} y={1320} c="#f0d0d0" roof="#6a4a3a" t={t} />
  </Depth>
  <rect x={-100} y={1340} width={SW + 200} height={90} fill="#5a5e66" /><rect x={-100} y={1340} width={SW + 200} height={8} fill="#c8ccd2" />
  {[...Array(7)].map((_, i) => <rect key={i} x={i * 170} y={1381} width={80} height={8} fill="#fff" />)}
  <Traffic t={t} y={1414} s={0.55} speed={300} />
  <Ground c="#86c862" c2="#5a9a3a" y={1430} tufts="#4f8a32" t={t} />
  {[...Array(14)].map((_, i) => <g key={i}><rect x={i * 80} y={GROUND - 120} width={22} height={90} fill="#fff" stroke={INK} strokeWidth={3} /><path d={`M ${i * 80} ${GROUND - 120} L ${i * 80 + 11} ${GROUND - 140} L ${i * 80 + 22} ${GROUND - 120} Z`} fill="#fff" stroke={INK} strokeWidth={3} /><rect x={i * 80 + 14} y={GROUND - 120} width={8} height={90} fill="#000" opacity={0.1} /></g>)}
  <rect x={-20} y={GROUND - 92} width={SW + 40} height={12} fill="#fff" stroke={INK} strokeWidth={3} />
  <g transform={`translate(860,${GROUND - 10})`}><rect x={-6} y={-150} width={12} height={150} fill="#7a5a3a" /><rect x={-50} y={-200} width={100} height={56} rx={26} fill="#3a4a8a" stroke={INK} strokeWidth={5} /><g transform={`rotate(${-20 + 20 * Math.sin(t * 2)} 48 -200)`}><rect x={44} y={-200} width={8} height={36} fill="#d6262e" /></g></g>
  <Flag x={70} y={GROUND - 20} t={t} s={0.9} />
  <Foreground t={t} />
</g>;

/** Maizal infinito con granero rojo, silo, molino que gira y tractor lejos. */
const CornSet: React.FC<{ t: number }> = ({ t }) => <g>
  <Sky top="#73b4e6" bot="#f6e6b6" t={t} sx={220} sy={380} />
  <Birds t={t} n={3} y={600} />
  <Depth t={t} d={1}><Hills y={1100} c="#c8c47a" amp={40} light="#e4dc9a" /><Haze y0={900} y1={1120} c="#f6e6b6" o={0.5} />
    <g transform={`translate(${((t * 30) % (SW + 300)) - 150},1104) scale(0.5)`}><rect x={-60} y={-70} width={90} height={50} fill="#3a8a3a" stroke={INK} strokeWidth={5} /><rect x={0} y={-110} width={50} height={50} fill="#3a8a3a" stroke={INK} strokeWidth={5} /><circle cx={30} cy={-20} r={30} fill={INK} /><circle cx={-50} cy={-14} r={18} fill={INK} /></g>
  </Depth>
  <Depth t={t} d={0.5}><g transform="translate(830,1190)">
    <Shadow x={30} y={0} w={420} />
    <rect x={-130} y={-200} width={260} height={200} fill="#b8322a" stroke={INK} strokeWidth={6} />{[...Array(10)].map((_, i) => <line key={i} x1={-130 + i * 26} y1={-200} x2={-130 + i * 26} y2={0} stroke={INK} strokeWidth={2} opacity={0.25} />)}
    <rect x={60} y={-200} width={70} height={200} fill="#000" opacity={0.15} />
    <path d="M -150 -200 L 0 -310 L 150 -200 Z" fill="#8a2a22" stroke={INK} strokeWidth={6} /><rect x={-24} y={-270} width={48} height={40} fill="#fff" stroke={INK} strokeWidth={4} />
    <rect x={-50} y={-120} width={100} height={120} fill="#fff" stroke={INK} strokeWidth={5} /><path d="M -50 -120 L 50 0 M 50 -120 L -50 0" stroke={INK} strokeWidth={5} />
    <rect x={150} y={-330} width={80} height={330} fill="#c8ccd2" stroke={INK} strokeWidth={6} />{[...Array(6)].map((_, i) => <line key={i} x1={150} y1={-300 + i * 50} x2={230} y2={-300 + i * 50} stroke={INK} strokeWidth={2} opacity={0.3} />)}
    <rect x={200} y={-330} width={30} height={330} fill="#000" opacity={0.12} /><path d="M 150 -330 Q 190 -380 230 -330 Z" fill="#9aa0a8" stroke={INK} strokeWidth={6} />
  </g>
  <g transform="translate(140,1180)"><line x1={0} y1={0} x2={0} y2={-320} stroke="#8a8e96" strokeWidth={10} /><path d="M -30 0 L 0 -320 L 30 0" stroke="#8a8e96" strokeWidth={6} fill="none" />
    <g transform={`translate(0,-320) rotate(${t * 120})`}>{[...Array(8)].map((_, i) => <path key={i} transform={`rotate(${i * 45})`} d="M 0 0 L 70 -10 L 70 10 Z" fill="#d8dce2" stroke={INK} strokeWidth={3} />)}<circle r={10} fill={INK} /></g>
    <path d="M 0 -320 L -90 -330 L -90 -300 Z" fill="#c8322a" stroke={INK} strokeWidth={3} /></g>
  </Depth>
  {[0, 1, 2, 3].map((row) => <g key={row}>{[...Array(15)].map((_, i) => { const x = i * 80 + (row % 2) * 40 - 20, y = 1230 + row * 70, s = 0.8 + row * 0.12, sw = 6 * Math.sin(t * 2 - i * 0.4 + row);
    return <g key={i} transform={`translate(${x},${y}) scale(${s}) rotate(${sw})`}><line x1={0} y1={0} x2={0} y2={-150} stroke={row % 2 ? "#5a7a22" : "#6a8a2a"} strokeWidth={8} />
      <path d="M 0 -60 Q -40 -90 -54 -58 M 0 -90 Q 40 -120 56 -92 M 0 -120 Q -30 -150 -40 -130" stroke="#7aa03a" strokeWidth={8} fill="none" strokeLinecap="round" /><ellipse cx={8} cy={-120} rx={12} ry={28} fill="#f2c84a" stroke={INK} strokeWidth={3} /><path d="M 0 -150 L -8 -176 M 0 -150 L 6 -178" stroke="#c8a24a" strokeWidth={4} /></g>; })}</g>)}
  <Ground c="#b0904e" c2="#7a5a2e" tufts="#8a6a2e" t={t} />
  <Foreground t={t} c="#6a8a2a" c2="#4a6a1a" />
</g>;

/** Aeropuerto: terminal, torre con radar que gira, avión que despega, pista. */
const AirportSet: React.FC<{ t: number }> = ({ t }) => { const tk = (t * 0.22) % 1;
  return <g>
  <Sky top="#66aee6" bot="#e6f3ff" t={t} />
  <g transform={`translate(${-200 + tk * 1500},${980 - tk * tk * 700}) rotate(${-8 - 6 * tk}) scale(0.55)`}>{/* avión despegando al fondo */}
    <path d="M -180 0 Q -170 -30 -120 -34 L 150 -34 Q 200 -30 210 0 Q 200 20 150 22 L -120 22 Q -170 20 -180 0 Z" fill="#fff" stroke={INK} strokeWidth={6} />
    <path d="M -20 -10 L 60 -100 L 100 -100 L 60 -10 Z M -150 -30 L -170 -110 L -130 -110 L -100 -30 Z" fill="#2a6ad6" stroke={INK} strokeWidth={5} />
    {[...Array(6)].map((_, i) => <circle key={i} cx={-80 + i * 40} cy={-12} r={8} fill="#9ad6ff" stroke={INK} strokeWidth={2} />)}</g>
  <Depth t={t} d={1}><Hills y={1150} c="#b0c896" amp={20} /><Haze y0={950} y1={1160} /></Depth>
  <Depth t={t} d={0.55}>
    <rect x={-50} y={1060} width={SW + 100} height={130} fill="#dde2e8" stroke={INK} strokeWidth={5} /><path d={`M -50 1060 Q 540 980 ${SW + 50} 1060 Z`} fill="#c8ccd2" stroke={INK} strokeWidth={5} />
    {[...Array(10)].map((_, i) => <Win key={i} x={i * 115 - 20} y={1084} w={84} h={60} c="#8fcff8" sw={3} />)}
    <text x={540} y={1176} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={22} fill={INK} opacity={0.6}>CLEVELAND · DEPARTURES</text>
    <g transform="translate(870,1060)"><rect x={-24} y={-330} width={48} height={330} fill="#c8ccd2" stroke={INK} strokeWidth={5} /><rect x={8} y={-330} width={16} height={330} fill="#000" opacity={0.12} />
      <path d="M -80 -330 L 80 -330 L 60 -420 L -60 -420 Z" fill="#8fcff8" stroke={INK} strokeWidth={6} /><rect x={-70} y={-440} width={140} height={22} fill="#5a5e66" />
      <g transform={`translate(0,-470) scale(${Math.cos(t * 3)},1)`}><rect x={-40} y={-10} width={80} height={20} rx={8} fill="#e8e8e8" stroke={INK} strokeWidth={4} /></g><line x1={0} y1={-440} x2={0} y2={-462} stroke={INK} strokeWidth={5} /></g>
  </Depth>
  <rect x={-100} y={1190} width={SW + 200} height={SH - 1190} fill="#5a5e66" />
  {[...Array(8)].map((_, i) => <rect key={i} x={((i * 160 + t * 300) % (SW + 160)) - 160} y={1300} width={90} height={14} fill="#fff" />)}
  <g transform={`translate(${((t * 120) % (SW + 400)) - 200},1260) scale(0.5)`}><rect x={-80} y={-60} width={160} height={50} rx={8} fill="#f2c84a" stroke={INK} strokeWidth={5} /><rect x={20} y={-100} width={50} height={40} fill="#f2c84a" stroke={INK} strokeWidth={5} /><circle cx={-50} cy={-6} r={16} fill={INK} /><circle cx={50} cy={-6} r={16} fill={INK} /><circle cx={45} cy={-110} r={8} fill={Math.sin(t * 8) > 0 ? "#ff8a1a" : "#7a4a1a"} /></g>
  {[...Array(10)].map((_, i) => <circle key={i} cx={i * 120 + 20} cy={1350} r={7} fill={Math.sin(t * 6 - i) > 0.3 ? "#3aff7a" : "#2a6a3a"} />)}
  <Ground c="#6a6e76" c2="#3a3e46" />
</g>; };

/** Casa Blanca con columnas, fuente, césped a rayas y valla negra. */
const WhiteHouseSet: React.FC<{ t: number }> = ({ t }) => <g>
  <Sky top="#70b2ea" bot="#eaf5ff" t={t} />
  <Birds t={t} n={3} y={500} />
  <Depth t={t} d={1}>{[...Array(8)].map((_, i) => <circle key={i} cx={i * 150 + 20} cy={1060} r={90} fill="#5a9a4a" />)}<Haze y0={950} y1={1110} o={0.4} /></Depth>
  <Depth t={t} d={0.5}><g transform="translate(540,1200)">
    <Shadow x={0} y={0} w={820} />
    <rect x={-380} y={-230} width={760} height={230} fill="#fbfbf6" stroke={INK} strokeWidth={6} /><rect x={-380} y={-118} width={760} height={8} fill="#e2e2da" />
    <path d="M -180 -230 L 0 -320 L 180 -230 Z" fill="#fbfbf6" stroke={INK} strokeWidth={6} /><path d="M 0 -320 L 180 -230 L 90 -230 Z" fill="#000" opacity={0.08} />
    <rect x={-170} y={-230} width={340} height={230} fill="#eeeee6" />
    {[...Array(6)].map((_, i) => <g key={i}><rect x={-150 + i * 56} y={-230} width={22} height={230} fill="#fff" stroke={INK} strokeWidth={3} /><rect x={-136 + i * 56} y={-230} width={8} height={230} fill="#000" opacity={0.1} /></g>)}
    {[-340, -270, 250, 320].map((x) => <g key={x}><Win x={x} y={-200} w={40} h={60} c="#8fcff8" sw={3} /><Win x={x} y={-100} w={40} h={60} c="#8fcff8" sw={3} /></g>)}
    <rect x={-380} y={-250} width={760} height={20} fill="#fbfbf6" stroke={INK} strokeWidth={5} />
    <Flag x={0} y={-320} t={t} s={0.6} /></g></Depth>
  <Ground c="#74c456" c2="#3f8a2e" y={1200} tufts="#3f8a2e" t={t} />
  {[...Array(6)].map((_, i) => <rect key={i} x={-100} y={1240 + i * 46} width={SW + 200} height={23} fill="#fff" opacity={0.06} />)}
  <g transform="translate(540,1300)"><ellipse rx={150} ry={30} fill="#9ad6ff" stroke={INK} strokeWidth={5} />{[0, 1, 2, 3, 4].map((i) => { const p = (t * 1.5 + i / 5) % 1; return <circle key={i} cx={(i - 2) * 30 * p} cy={-120 * p + 160 * p * p} r={7} fill="#bfe6ff" opacity={1 - p} />; })}
    <rect x={-8} y={-60} width={16} height={60} fill="#e8e8e8" stroke={INK} strokeWidth={3} /></g>
  {[...Array(28)].map((_, i) => <g key={i}><rect x={i * 40} y={GROUND - 170} width={8} height={160} fill={INK} /><path d={`M ${i * 40 - 4} ${GROUND - 170} L ${i * 40 + 4} ${GROUND - 186} L ${i * 40 + 12} ${GROUND - 170} Z`} fill="#c8a24a" /></g>)}<rect x={-20} y={GROUND - 170} width={SW + 40} height={10} fill={INK} /><rect x={-20} y={GROUND - 40} width={SW + 40} height={10} fill={INK} />
  <Foreground t={t} />
</g>;

/** Plataforma de lanzamiento: mar, torre de servicio, vapor que sale, focos. */
const LaunchSet: React.FC<{ t: number }> = ({ t }) => <g>
  <Sky top="#3f86d2" bot="#ffd49a" t={t} clouds={2} sx={240} sy={500} />
  <Birds t={t} n={3} y={700} c="#3a3a4a" />
  <Depth t={t} d={1}>
    <rect x={-100} y={1180} width={SW + 200} height={100} fill="#3fa9e6" />{[0, 1, 2].map((i) => <path key={i} d={`M -60 ${1200 + i * 26} ${[...Array(12)].map((_, j) => `q 50 ${6 * Math.sin(t * 2 + j + i)} 100 0`).join(" ")}`} stroke="#bfe6ff" strokeWidth={4} fill="none" opacity={0.6} />)}
    <rect x={-100} y={1170} width={SW + 200} height={14} fill="#e8d8a8" /><Haze y0={1000} y1={1200} c="#ffd49a" o={0.4} />
  </Depth>
  <Depth t={t} d={0.45}><g transform="translate(700,1400)">
    <rect x={-40} y={-900} width={80} height={900} fill="#d6262e" stroke={INK} strokeWidth={6} /><rect x={14} y={-900} width={26} height={900} fill="#000" opacity={0.15} />
    {[...Array(12)].map((_, i) => <path key={i} d={`M -40 ${-i * 75} L 40 ${-i * 75 - 75} M 40 ${-i * 75} L -40 ${-i * 75 - 75}`} stroke={INK} strokeWidth={4} />)}
    {[-700, -500, -300].map((y) => <rect key={y} x={-190} y={y} width={150} height={14} fill="#5a5e66" stroke={INK} strokeWidth={3} />)}
    <circle cx={0} cy={-920} r={12} fill={Math.sin(t * 4) > 0 ? "#ff3a3a" : "#7a1a1a"} /></g>
    <g transform="translate(160,1400)"><rect x={-8} y={-420} width={16} height={420} fill="#8a8e96" /><rect x={-50} y={-450} width={100} height={40} fill="#e8e8e8" stroke={INK} strokeWidth={4} />
      <path d="M -50 -410 L -260 -60 L 160 -60 L 50 -410 Z" fill="#fff8c8" opacity={0.12} /></g>
  </Depth>
  {[0, 1, 2, 3, 4, 5].map((i) => { const p = (t * 0.3 + i / 6) % 1; return <circle key={i} cx={600 - 60 + 160 * p * (i % 2 ? 1 : -1) + 100} cy={GROUND - 100 - 160 * p} r={40 + 90 * p} fill="#fff" opacity={0.45 * (1 - p)} />; })}
  <Ground c="#d0c0a0" c2="#9a8a6a" />
  <rect x={360} y={GROUND - 120} width={480} height={60} fill="#8a8e96" stroke={INK} strokeWidth={5} /><rect x={360} y={GROUND - 120} width={480} height={12} fill="#fff" opacity={0.25} />
  {[400, 520, 640, 760].map((x) => <rect key={x} x={x} y={GROUND - 96} width={60} height={12} fill={INK} opacity={0.3} />)}
</g>;

/** Paritorio: cuna, monitor que pita, ventana con el río ardiendo, luz fluorescente que parpadea. */
const NurserySet: React.FC<{ t: number }> = ({ t }) => { const flick = Math.sin(t * 37) > 0.93 ? 0.12 : 0;
  return <g>
  <rect width={SW} height={SH} fill="#cfe6e0" />{[...Array(13)].map((_, i) => <rect key={i} x={i * 90} y={240} width={3} height={GROUND} fill="#b0ccc4" />)}
  <rect x={0} y={0} width={SW} height={240} fill="#b8d8d0" /><rect x={0} y={236} width={SW} height={10} fill="#9ab8b0" />
  <rect x={300} y={40} width={480} height={40} rx={8} fill="#fff" stroke={INK} strokeWidth={5} /><rect x={300} y={80} width={480} height={220} fill="#fffbe0" opacity={0.25} />
  <g transform="translate(800,800) scale(0.62)"><rect x={-260} y={-200} width={520} height={400} fill="#9a8a7a" stroke={INK} strokeWidth={8} />
    <rect x={-240} y={-180} width={480} height={360} fill="#9fbcd2" /><rect x={-240} y={-180} width={480} height={180} fill="#d8b890" opacity={0.6} />
    {[[-180, 30, 120], [-40, 10, 160], [120, 40, 110]].map(([x, y, h], i) => <g key={i}><rect x={x} y={y - h} width={70} height={h} fill="#6a5a5a" /><Smoke x={x + 35} y={y - h} t={t + i} c="#4a4a4a" s={0.5} /></g>)}
    <rect x={-240} y={60} width={480} height={120} fill="#6a6a3e" />{[...Array(7)].map((_, i) => { const h = 60 + 36 * Math.sin(t * 7 + i); return <path key={i} d={`M ${-230 + i * 70} 60 Q ${-205 + i * 70} ${60 - h} ${-180 + i * 70} 60 Z`} fill={i % 2 ? "#ffb21a" : "#ff6a1a"} />; })}
    <line x1={0} y1={-180} x2={0} y2={180} stroke={INK} strokeWidth={8} /><line x1={-240} y1={0} x2={240} y2={0} stroke={INK} strokeWidth={6} />
    <path d="M -240 -180 L -120 -180 L -240 -60 Z" fill="#fff" opacity={0.25} /></g>
  <g transform="translate(180,1100)"><rect x={-70} y={-160} width={140} height={110} rx={12} fill="#2a2e36" stroke={INK} strokeWidth={6} />
    <path d={`M -56 -100 ${[...Array(8)].map((_, i) => `L ${-56 + i * 15} ${-100 + ((i + Math.floor(t * 6)) % 4 === 0 ? -40 : 0)}`).join(" ")}`} stroke="#3aff7a" strokeWidth={5} fill="none" />
    <text x={40} y={-66} fontFamily="Montserrat" fontWeight={900} fontSize={20} fill="#3aff7a">{118 + Math.floor(6 * Math.sin(t))}</text>
    <rect x={-8} y={-50} width={16} height={260} fill="#9aa0a8" /><Shadow x={0} y={212} w={160} /></g>
  <Ground c="#ece6da" c2="#cfc6b4" />{[...Array(8)].map((_, i) => <line key={i} x1={i * 150} y1={GROUND - 60} x2={i * 150 - 200} y2={SH} stroke="#c8c0b0" strokeWidth={3} />)}
  <g transform={`translate(780,${GROUND - 40})`}><Shadow x={0} y={30} w={320} /><rect x={-140} y={-200} width={280} height={150} fill="#eaf6ff" stroke={INK} strokeWidth={6} opacity={0.9} />
    {[...Array(8)].map((_, i) => <line key={i} x1={-120 + i * 34} y1={-200} x2={-120 + i * 34} y2={-50} stroke={INK} strokeWidth={3} />)}
    <rect x={-150} y={-50} width={300} height={16} fill="#9aa0a8" /><line x1={-120} y1={-34} x2={-120} y2={30} stroke="#9aa0a8" strokeWidth={10} /><line x1={120} y1={-34} x2={120} y2={30} stroke="#9aa0a8" strokeWidth={10} />
    <rect x={-120} y={-80} width={240} height={30} rx={10} fill="#bfe0ff" /><text x={0} y={-150} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={26} fill="#d6262e">BABY: EARL</text></g>
  {flick ? <rect width={SW} height={SH} fill="#000" opacity={flick} /> : null}
</g>; };

/** Salón de Earl: papel pintado, ventana con el atardecer, tele parpadeando, sofá con agujeros, lámpara, latas. */
const LivingSet: React.FC<{ t: number }> = ({ t }) => { const tv = 0.5 + 0.5 * Math.sin(t * 9) * Math.sin(t * 2.3);
  return <g>
  <rect width={SW} height={SH} fill="#d8c49a" />{[...Array(12)].map((_, i) => <rect key={i} x={i * 90} y={0} width={45} height={GROUND} fill="#cbb689" />)}
  {[...Array(24)].map((_, i) => <circle key={i} cx={(i % 6) * 180 + 70} cy={Math.floor(i / 6) * 260 + 120} r={10} fill="#b8a070" />)}
  <rect x={0} y={GROUND - 160} width={SW} height={30} fill="#a8884a" stroke={INK} strokeWidth={3} />
  <g transform="translate(170,820) scale(0.8)"><rect x={-130} y={-170} width={260} height={300} fill="#7a5a3a" stroke={INK} strokeWidth={8} /><rect x={-110} y={-150} width={220} height={260} fill="#ff9a5a" />
    <rect x={-110} y={-150} width={220} height={130} fill="#ffc86a" /><circle cx={30} cy={-30} r={40} fill="#ffe46b" /><rect x={-110} y={30} width={220} height={80} fill="#5a3a3a" />
    <line x1={0} y1={-150} x2={0} y2={110} stroke="#7a5a3a" strokeWidth={10} /><path d="M -140 -180 Q -120 0 -150 140 L -170 140 L -170 -180 Z" fill="#b8322a" stroke={INK} strokeWidth={4} /></g>
  <g transform="translate(720,860) scale(0.8)"><rect x={-130} y={-90} width={260} height={180} fill="#7a5a3a" stroke={INK} strokeWidth={8} /><rect x={-110} y={-70} width={220} height={140} fill="#8fd3ff" />
    <path d="M -80 30 L 0 -40 L 80 30 L 0 10 Z" fill="#5a3a1a" /><circle cx={0} cy={-30} r={16} fill="#fff" /><path d="M -10 -24 L 10 -24 L 0 -14 Z" fill="#f2c84a" />
    <rect x={-60} y={-110} width={120} height={20} fill="none" /><line x1={-60} y1={-90} x2={0} y2={-130} stroke={INK} strokeWidth={3} /><line x1={60} y1={-90} x2={0} y2={-130} stroke={INK} strokeWidth={3} /></g>
  <path d={`M 820 ${GROUND - 320} L 520 ${GROUND + 200} L 1080 ${GROUND + 200} L 1080 ${GROUND - 320} Z`} fill="#bfe6ff" opacity={0.12 * tv} />
  <Ground c="#8a6a4a" c2="#5a3a22" />
  <rect x={120} y={GROUND + 40} width={600} height={160} rx={30} fill="#a83a2a" opacity={0.85} /><rect x={140} y={GROUND + 56} width={560} height={128} rx={24} fill="none" stroke="#f2c84a" strokeWidth={6} opacity={0.7} />
  <g transform={`translate(860,${GROUND - 40})`}><Shadow x={0} y={30} w={340} /><rect x={-150} y={-260} width={300} height={220} rx={20} fill="#5a5e66" stroke={INK} strokeWidth={8} />
    <rect x={-120} y={-230} width={240} height={160} fill={tv > 0.5 ? "#bfe6ff" : "#8ab8e0"} />{[...Array(8)].map((_, i) => <rect key={i} x={-120} y={-230 + ((i * 20 + t * 200) % 160)} width={240} height={4} fill="#fff" opacity={0.25} />)}
    <text x={0} y={-140} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={30} fill="#d6262e">MONSTER TRUCKS</text>
    <line x1={-40} y1={-260} x2={-90} y2={-340} stroke={INK} strokeWidth={5} /><line x1={40} y1={-260} x2={90} y2={-340} stroke={INK} strokeWidth={5} />
    <rect x={-150} y={-40} width={300} height={40} fill="#3a3e46" /></g>
  <g transform={`translate(1000,${GROUND - 40})`}><line x1={0} y1={0} x2={0} y2={-420} stroke={INK} strokeWidth={8} /><path d="M -60 -420 L 60 -420 L 40 -500 L -40 -500 Z" fill="#f2e2a8" stroke={INK} strokeWidth={5} />
    <path d="M -60 -420 L -180 0 L 180 0 L 60 -420 Z" fill="#fff3b0" opacity={0.15} /></g>
  <g transform={`translate(260,${GROUND - 30})`}><Shadow x={0} y={30} w={520} /><rect x={-220} y={-170} width={440} height={120} rx={30} fill="#6a8a4a" stroke={INK} strokeWidth={6} />
    <rect x={-240} y={-90} width={480} height={90} rx={24} fill="#5a7a3a" stroke={INK} strokeWidth={6} /><rect x={-260} y={-150} width={60} height={150} rx={24} fill="#5a7a3a" stroke={INK} strokeWidth={6} /><rect x={200} y={-150} width={60} height={150} rx={24} fill="#5a7a3a" stroke={INK} strokeWidth={6} />
    <circle cx={-80} cy={-120} r={18} fill="#e8d8a8" stroke={INK} strokeWidth={3} /><circle cx={110} cy={-60} r={14} fill="#e8d8a8" stroke={INK} strokeWidth={3} /><path d="M -200 -40 L 200 -40" stroke="#000" strokeWidth={6} opacity={0.15} /></g>
  {[580, 640, 700].map((x, i) => <g key={i} transform={i === 1 ? `rotate(80 ${x} ${GROUND + 20})` : undefined}><rect x={x} y={GROUND - 30 + (i === 1 ? 30 : 0)} width={30} height={50} rx={6} fill="#c9d3dc" stroke={INK} strokeWidth={4} /><rect x={x} y={GROUND - 14 + (i === 1 ? 30 : 0)} width={30} height={14} fill="#2a4a9a" /></g>)}
  <rect width={SW} height={SH} fill="#bfe6ff" opacity={0.04 * tv} />
</g>; };

/** Carretera con el cartel de «WELCOME TO OHIO»: coches en los dos sentidos, postes y valla. */
const HighwaySet: React.FC<{ t: number; label?: string }> = ({ t, label }) => <g>
  <Sky top="#72b4ea" bot="#e6f3ff" t={t} />
  <Birds t={t} n={3} y={520} />
  <Depth t={t} d={1}><Hills y={1160} c="#9cc07a" amp={70} light="#bcd89a" /><Haze y0={950} y1={1180} /></Depth>
  <Depth t={t} d={0.6}><Hills y={1240} c="#7aa65a" amp={40} seed={3} />
    {[...Array(6)].map((_, i) => <g key={i} transform={`translate(${i * 220 - 40},1250)`}><line x1={0} y1={0} x2={0} y2={-170} stroke="#7a5a3a" strokeWidth={8} /><line x1={-30} y1={-150} x2={30} y2={-150} stroke="#7a5a3a" strokeWidth={6} /></g>)}
    <path d={`M -40 1100 ${[...Array(6)].map((_, i) => `Q ${i * 220 + 70} 1130 ${i * 220 + 180} 1100`).join(" ")}`} stroke={INK} strokeWidth={2} fill="none" /></Depth>
  <Ground c="#80c25c" c2="#4f8a32" y={1300} tufts="#4f8a32" t={t} />
  <path d={`M 400 1300 L 680 1300 L 1080 ${SH} L 0 ${SH} Z`} fill="#4a4e56" /><path d={`M 400 1300 L 410 1300 L 30 ${SH} L 0 ${SH} Z M 670 1300 L 680 1300 L 1080 ${SH} L 1050 ${SH} Z`} fill="#fff" />
  {[...Array(7)].map((_, i) => { const p = ((i / 7 + t * 0.5) % 1), q = p * p; const y = 1300 + q * (SH - 1300), w = 6 + 26 * q; return <rect key={i} x={540 - w / 2} y={y} width={w} height={20 + 90 * q} fill="#ffd23a" />; })}
  {[0, 1].map((i) => { const p = ((t * 0.28 + i * 0.5) % 1), q = p * p, s = 0.12 + 0.9 * q; return <g key={i} transform={`translate(${590 + 220 * q},${1300 + q * (SH - 1300)}) scale(${s})`}>
    <ellipse cx={0} cy={10} rx={150} ry={20} fill="#000" opacity={0.25} /><rect x={-130} y={-150} width={260} height={150} rx={20} fill={i ? "#2a6ad6" : "#d6262e"} stroke={INK} strokeWidth={8} />
    <Win x={-100} y={-130} w={200} h={60} sw={6} /><rect x={-120} y={-50} width={50} height={24} fill="#ffe46b" stroke={INK} strokeWidth={4} /><rect x={70} y={-50} width={50} height={24} fill="#ffe46b" stroke={INK} strokeWidth={4} /></g>; })}
  <g transform="translate(830,1260)"><Shadow x={0} y={0} w={120} /><rect x={-8} y={-300} width={16} height={300} fill="#8a8e96" /><rect x={-190} y={-520} width={380} height={230} rx={14} fill="#2f7a3a" stroke="#fff" strokeWidth={8} />
    <rect x={-190} y={-520} width={380} height={230} rx={14} fill="none" stroke={INK} strokeWidth={3} /><path d="M -170 -500 L 40 -500 L -170 -330 Z" fill="#fff" opacity={0.08} />
    <text x={0} y={-440} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={46} fill="#fff">{label ?? "WELCOME TO"}</text>
    <text x={0} y={-360} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={78} fill="#fff">OHIO</text>
    <text x={0} y={-316} textAnchor="middle" fontFamily="Montserrat" fontWeight={700} fontSize={20} fill="#cfe8cf">THE HEART OF IT ALL</text></g>
  <Foreground t={t} />
</g>;

/** Bosque de pinos con capas, rayos de luz, hojas que caen y una ardilla. */
const ForestSet: React.FC<{ t: number }> = ({ t }) => <g>
  <Sky top="#7cc0f0" bot="#e6f6ff" t={t} />
  {[0, 1, 2, 3].map((row) => <Depth key={row} t={t} d={1 - row * 0.3}>{[...Array(9)].map((_, i) => { const x = i * 135 + row * 60 - 40, y = 1100 + row * 100, h = 420 - row * 30, s = 0.7 + row * 0.15, c = ["#6a9a7a", "#3a7a4a", "#2f8a3e", "#24963a"][row];
    return <g key={i} transform={`translate(${x},${y}) scale(${s}) rotate(${1.5 * Math.sin(t * 1.5 + i)})`}><rect x={-14} y={-40} width={28} height={70} fill="#6a4a2a" stroke={INK} strokeWidth={3} />
      {[0, 1, 2].map((k) => <path key={k} d={`M 0 ${-h + k * h * 0.25} L ${90 - k * 6} ${-30 - (2 - k) * h * 0.2} L ${-90 + k * 6} ${-30 - (2 - k) * h * 0.2} Z`} fill={c} stroke={INK} strokeWidth={4} />)}
      <path d={`M 0 ${-h} L -40 ${-h * 0.45} L -10 ${-h * 0.45} Z`} fill="#fff" opacity={0.12} /></g>; })}
    {row === 0 ? <Haze y0={850} y1={1150} o={0.5} /> : null}</Depth>)}
  {[...Array(4)].map((_, i) => <path key={i} d={`M ${200 + i * 200} 0 L ${300 + i * 200} 0 L ${100 + i * 220} ${GROUND} L ${i * 220} ${GROUND} Z`} fill="#fffbe0" opacity={0.06 + 0.03 * Math.sin(t + i)} />)}
  <Ground c="#74bc52" c2="#3f7a2a" tufts="#3f7a2a" t={t} />
  {[...Array(10)].map((_, i) => { const p = (t * 0.18 + rnd(i)) % 1; return <path key={i} transform={`translate(${rnd(i + 5) * SW + 60 * Math.sin(t * 2 + i)},${p * 1700}) rotate(${t * 200 + i * 40})`} d="M 0 -10 Q 10 0 0 10 Q -10 0 0 -10 Z" fill={i % 2 ? "#e8a03a" : "#c8642a"} />; })}
  <g transform={`translate(${880 + 10 * Math.sin(t * 6)},${GROUND - 30})`}><Shadow x={0} y={30} w={90} /><path d="M 20 0 Q 80 -10 70 -80 Q 50 -110 30 -70 Q 40 -30 10 -20 Z" fill="#a8642a" stroke={INK} strokeWidth={3} />
    <ellipse cx={0} cy={-10} rx={30} ry={24} fill="#b8743a" stroke={INK} strokeWidth={3} /><circle cx={-24} cy={-34} r={16} fill="#b8743a" stroke={INK} strokeWidth={3} /><circle cx={-30} cy={-38} r={3} fill={INK} /><path d="M -30 -50 L -24 -62 L -18 -48 Z" fill="#a8642a" /></g>
  <Foreground t={t} c="#2e6a22" c2="#1f4e18" />
</g>;

/** Cielo SVG detrás de los escenarios 3D de dibujos (Toon3D.tsx dibuja el resto en un lienzo transparente encima). */
const ToonSkyHeaven: React.FC<{ t: number }> = ({ t }) => <g><Sky top="#f6c8e0" bot="#fff2d0" t={t} clouds={3} /></g>;
const ToonSkyNight: React.FC<{ t: number }> = ({ t }) => <g><Sky top="#0b1430" bot="#2a3a6a" t={t} night clouds={2} /></g>;
const ToonSkySuburb: React.FC<{ t: number }> = ({ t }) => <g><Sky top="#6ebcf0" bot="#e2f3ff" t={t} /><Birds t={t} y={520} /></g>;
const ToonSkyRiver: React.FC<{ t: number }> = ({ t }) => <g><Sky top="#93b4cc" bot="#e8d2a8" t={t} clouds={2} sx={240} sy={420} /><Birds t={t} n={3} y={600} c="#3a3a3a" /></g>;

const ToonSkyLaunch: React.FC<{ t: number }> = ({ t }) => <g><Sky top="#3f86d2" bot="#ffd49a" t={t} clouds={2} sx={240} sy={500} /><Birds t={t} n={3} y={700} c="#3a3a4a" /></g>;
const ToonWall: React.FC<{ t: number }> = () => <rect x={-100} y={-100} width={1280} height={2120} fill="#c8bfa8" />;

export const COMEDY_SETS: Record<string, React.FC<{ t: number; label?: string }>> = {
  toon_suburb: ToonSkySuburb, toon_driveway: ToonSkySuburb, toon_locked: ToonSkySuburb, toon_cornroad: ToonSkySuburb, toon_river: ToonSkyRiver, toon_corn: ToonSkySuburb, toon_airport: ToonSkySuburb, toon_whitehouse: ToonSkySuburb,
  toon_highway: ToonSkySuburb, toon_forest: ToonSkySuburb, toon_launch: ToonSkyLaunch, toon_liftoff: ToonSkyLaunch, toon_nursery: ToonWall, toon_living: ToonWall, toon_coffee: ToonWall, toon_living_tip: ToonWall, toon_suburb_tip: ToonSkySuburb, toon_airport_tip: ToonSkySuburb, toon_whitehouse_tip: ToonSkySuburb, toon_liftoff_tip: ToonSkyLaunch, toon_suburb_bow: ToonSkySuburb, toon_corn_cult: ToonSkySuburb, toon_corn_temple: ToonSkySuburb, toon_corn_left: ToonSkySuburb, toon_highway_cult: ToonSkySuburb, toon_whitehouse_cult: ToonSkySuburb, toon_coffee_survey: ToonWall, toon_living_captcha: ToonWall, toon_living_robot: ToonWall, toon_suburb_bots: ToonSkySuburb, toon_whitehouse_bots: ToonSkySuburb, toon_whitehouse_ask: ToonSkySuburb, toon_whitehouse_study: ToonSkySuburb, toon_living_toast: ToonWall, toon_gas: ToonSkySuburb, toon_gas_found: ToonSkySuburb, toon_bowling: ToonWall, toon_laundro: ToonWall, toon_rodeo: ToonSkySuburb, toon_rodeo_count: ToonSkySuburb, toon_rodeo_found: ToonSkySuburb, toon_xmasyard: ToonSkyNight, toon_xmasyard_wrap: ToonSkyNight, toon_xmasyard_on: ToonSkyNight, toon_xmasyard_blackout: ToonSkyNight, toon_xmasyard_prize: ToonSkyNight, toon_hardware: ToonWall, toon_substation: ToonSkyNight, toon_checkout: ToonWall, toon_checkout_unexpected: ToonWall, toon_checkout_alarm: ToonWall, toon_lot: ToonSkySuburb, toon_lot_swat: ToonSkySuburb, toon_dmv: ToonWall, toon_dmv_wait: ToonWall, toon_heaven: ToonSkyHeaven, toon_cabin: ToonWall, toon_cabin_war: ToonWall, toon_baggage: ToonWall, toon_baggage_row: ToonWall, toon_hoa: ToonSkySuburb, toon_hoa_spy: ToonSkySuburb, toon_hoa_paved: ToonSkySuburb, toon_clubhouse: ToonWall, toon_clubhouse_fines: ToonWall, toon_carwash: ToonWall, toon_carwash_wax: ToonWall, toon_washlot: ToonSkySuburb, toon_washlot_scan: ToonSkySuburb, toon_washlot_bill: ToonSkySuburb, toon_washlot_mud: ToonSkySuburb, toon_curb: ToonSkyNight, toon_curb_denied: ToonSkyNight, toon_curb_welcome: ToonSkyNight, toon_curb_cops: ToonSkyNight, toon_attic: ToonWall, toon_attic_plate: ToonWall, toon_saucerlot: ToonSkyNight, toon_saucerlot_film: ToonSkyNight, toon_saucerlot_owner: ToonSkyNight, toon_stash: ToonWall, toon_stash_tax: ToonWall, toon_stash_raid: ToonWall, toon_garage: ToonWall, toon_garage_captcha: ToonWall, toon_garage_robot: ToonWall, toon_trailer: ToonSkySuburb, toon_trailer_bots: ToonSkySuburb, toon_mall: ToonSkySuburb, toon_mall_bots: ToonSkySuburb, toon_oval: ToonWall, toon_oval_ask: ToonWall, toon_oval_study: ToonWall, toon_kitchen: ToonWall, toon_kitchen_toast: ToonWall,
  set_river: RiverSet, set_suburb: SuburbSet, set_corn: CornSet, set_airport: AirportSet, set_whitehouse: WhiteHouseSet,
  set_launch: LaunchSet, set_nursery: NurserySet, set_living: LivingSet, set_highway: HighwaySet, set_forest: ForestSet,
};
