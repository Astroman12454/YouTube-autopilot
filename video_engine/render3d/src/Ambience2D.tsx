/**
 * Ambiente animado independiente del motor 2D: lluvia, nieve, niebla, humo, luces que parpadean, sombras que pasan,
 * cortinas al viento, vegetación, reflejos en el agua, interferencias de TV, polvo en suspensión y luces de coches.
 *
 * Cada efecto vive DENTRO del decorado, no encima de la pantalla:
 *  - `depth`: "back" se dibuja detrás de los personajes (con el fondo y su cámara), "front" delante (más grande,
 *    más rápido y desenfocado: sensación de profundidad);
 *  - `region` [x, y, w, h] (0–1): zona donde existe el efecto (la ventana, el agua, la pantalla, el haz de luz);
 *    fuera de ella no se dibuja nada. Sin región, la escena completa (solo exteriores, lo decide ambience.py);
 *  - `intensity` 0–1, `speed` (×), `dir` (grados; 0 = hacia la derecha, 90 = hacia abajo), `color`, `seed`.
 * Coste bajo: SVG puro, nº de elementos acotado (≤ ~120 por efecto), sin filtros de desenfoque (degradados radiales).
 * Los parámetros los elige video_engine/ambience.py; aquí solo se dibuja.
 */
import React from "react";

const W = 1080, H = 1920;
export type AmbFx = {
  type: string; depth?: "back" | "front"; intensity?: number; speed?: number; dir?: number;
  region?: [number, number, number, number]; color?: string; seed?: number; floor?: number;
};
const rnd = (i: number, s: number) => (((Math.sin((i + 1) * 12.9898 + s * 78.233) * 43758.5453) % 1) + 1) % 1;
const R = (f: AmbFx) => {
  const [x, y, w, h] = f.region ?? [0, 0, 1, 1];
  return { x: x * W, y: y * H, w: w * W, h: h * H };
};
const mod = (a: number, n: number) => ((a % n) + n) % n;

/* ---------------------------------------------------------------- lluvia */
function rain(f: AmbFx, t: number, id: string) {
  const r = R(f), front = f.depth === "front", k = f.intensity ?? 0.6, sp = f.speed ?? 1;
  const n = Math.round((front ? 30 : 120) * k * Math.min(1, (r.w * r.h) / (W * H) * 2 + 0.25));
  const ang = ((f.dir ?? 100) * Math.PI) / 180, len = front ? 120 : 46, v = (front ? 2600 : 1500) * sp;
  const dx = Math.cos(ang), dy = Math.sin(ang);
  const drops = Array.from({ length: n }).map((_, i) => {
    const s = f.seed ?? 1, ph = rnd(i, s);
    const travel = mod(t * v + ph * (r.h + len * 3), r.h + len * 2) - len;
    const x0 = r.x + rnd(i + 99, s) * r.w - dx * travel * 0.3;
    const y0 = r.y + travel;
    return <line key={i} x1={x0} y1={y0} x2={x0 + dx * len} y2={y0 + dy * len} stroke={f.color ?? "#c8d4e8"}
      strokeWidth={front ? 5 : 2.6} opacity={(front ? 0.3 : 0.5) * (0.6 + 0.4 * rnd(i + 7, s))} strokeLinecap="round" />;
  });
  // salpicaduras en el suelo (solo capa trasera y si la región llega al suelo)
  const fl = f.floor != null ? f.floor * H : null;
  const splashes = !front && fl != null && fl <= r.y + r.h ? Array.from({ length: Math.round(14 * k) }).map((_, i) => {
    const c = mod(t * 2.2 * sp + rnd(i, 5), 1);
    return <ellipse key={`s${i}`} cx={r.x + rnd(i + 31, f.seed ?? 1) * r.w} cy={fl + 8 + rnd(i + 3, 2) * 60} rx={4 + 18 * c} ry={1.5 + 4 * c}
      fill="none" stroke="#d8e2f0" strokeWidth={1.5} opacity={0.4 * (1 - c)} />;
  }) : null;
  return <g clipPath={`url(#${id})`}>{drops}{splashes}</g>;
}

/* ---------------------------------------------------------------- nieve */
function snow(f: AmbFx, t: number, id: string) {
  const r = R(f), front = f.depth === "front", k = f.intensity ?? 0.6, sp = f.speed ?? 1;
  const n = Math.round((front ? 18 : 70) * k);
  return <g clipPath={`url(#${id})`}>{Array.from({ length: n }).map((_, i) => {
    const s = f.seed ?? 2, size = front ? 7 + 6 * rnd(i, s) : 2 + 3 * rnd(i, s);
    const y = r.y + mod(t * (front ? 160 : 70) * sp * (0.7 + 0.6 * rnd(i + 5, s)) + rnd(i + 9, s) * r.h, r.h + 40) - 20;
    const x = r.x + rnd(i + 17, s) * r.w + Math.sin(t * 1.3 + i) * (front ? 30 : 14) + Math.cos(((f.dir ?? 90) * Math.PI) / 180) * t * 40;
    return <circle key={i} cx={r.x + mod(x - r.x, r.w)} cy={y} r={size} fill="#f2f4f8" opacity={front ? 0.55 : 0.75} />;
  })}</g>;
}

/* ---------------------------------------------------------------- niebla (bancos que se desplazan) */
function fog(f: AmbFx, t: number, id: string) {
  const r = R(f), k = f.intensity ?? 0.5, sp = f.speed ?? 1, dir = Math.cos(((f.dir ?? 0) * Math.PI) / 180) >= 0 ? 1 : -1;
  const banks = f.depth === "front" ? 3 : 5;
  return <g clipPath={`url(#${id})`}>
    <defs><radialGradient id={`${id}g`}><stop offset="0" stopColor={f.color ?? "#c9ced8"} stopOpacity={0.55 * k} /><stop offset="1" stopColor={f.color ?? "#c9ced8"} stopOpacity={0} /></radialGradient></defs>
    {Array.from({ length: banks }).map((_, i) => {
      const w = r.w * (0.7 + 0.5 * rnd(i, 3)), span = r.w + w;
      const cx = r.x - w / 2 + mod(dir * t * (14 + i * 6) * sp + rnd(i + 4, 3) * span, span);
      return <ellipse key={i} cx={cx} cy={r.y + r.h * (0.25 + 0.6 * rnd(i + 8, 3))} rx={w / 2} ry={r.h * (0.25 + 0.2 * rnd(i, 7))} fill={`url(#${id}g)`} />;
    })}
  </g>;
}

/* ---------------------------------------------------------------- humo / vapor (columna desde un punto) */
function smoke(f: AmbFx, t: number, id: string) {
  const r = R(f), k = f.intensity ?? 0.5, sp = f.speed ?? 1;
  const ox = r.x + r.w / 2, oy = r.y + r.h, drift = Math.cos(((f.dir ?? 270) * Math.PI) / 180);
  return <g clipPath={`url(#${id})`}>
    <defs><radialGradient id={`${id}g`}><stop offset="0" stopColor={f.color ?? "#d6d6da"} stopOpacity={0.5 * k} /><stop offset="1" stopColor={f.color ?? "#d6d6da"} stopOpacity={0} /></radialGradient></defs>
    {Array.from({ length: 10 }).map((_, i) => {
      const c = mod(t * 0.22 * sp + i / 10, 1);
      return <circle key={i} cx={ox + Math.sin(c * 5 + i) * r.w * 0.15 * c + drift * c * r.w * 0.4} cy={oy - c * r.h} r={r.w * (0.08 + 0.32 * c)} fill={`url(#${id}g)`} opacity={1 - c * 0.8} />;
    })}
  </g>;
}

/* ---------------------------------------------------------------- luz que parpadea (lámpara/fluorescente/neón/vela) */
function flicker(f: AmbFx, t: number, id: string) {
  const r = R(f), k = f.intensity ?? 0.6, sp = f.speed ?? 1;
  // ruido determinista: casi siempre encendida, cortes breves irregulares
  const n = Math.sin(t * 17.3 * sp) * Math.sin(t * 5.1 * sp + 1.3) * Math.sin(t * 2.3 * sp);
  const on = n > 0.55 ? 0.25 : 1 - 0.08 * Math.sin(t * 40 * sp);
  const col = f.color ?? "#ffe3a6";
  // halo elíptico que se desvanece a cero antes de su borde (sin rectángulos ni bordes duros)
  const cx = r.x + r.w / 2, cy = r.y + r.h * 0.42;
  return <g>
    <defs>
      <radialGradient id={`${id}g`}><stop offset="0" stopColor={col} stopOpacity={0.42 * k} /><stop offset="0.6" stopColor={col} stopOpacity={0.12 * k} /><stop offset="1" stopColor={col} stopOpacity={0} /></radialGradient>
      <radialGradient id={`${id}d`}><stop offset="0" stopColor="#000" stopOpacity={0.4 * k} /><stop offset="1" stopColor="#000" stopOpacity={0} /></radialGradient>
    </defs>
    <ellipse cx={cx} cy={cy} rx={r.w * 0.55} ry={r.h * 0.55} fill={`url(#${id}g)`} opacity={on} style={{ mixBlendMode: "screen" }} />
    <ellipse cx={cx} cy={cy} rx={r.w * 0.6} ry={r.h * 0.6} fill={`url(#${id}d)`} opacity={1 - on} />
  </g>;
}

/* ---------------------------------------------------------------- sombra que pasa (rama, persiana, transeúnte) */
function shadow(f: AmbFx, t: number, id: string) {
  const r = R(f), k = f.intensity ?? 0.5, sp = f.speed ?? 1, kind = f.color ?? "branch";
  if (kind === "passer") {         // alguien pasa por fuera: sombra alargada que cruza la pared cada ~7 s
    const c = mod(t * 0.14 * sp, 1);
    const x = r.x - r.w * 0.3 + c * r.w * 1.6;
    return <g clipPath={`url(#${id})`} opacity={0.35 * k * Math.sin(Math.PI * c)}>
      <ellipse cx={x} cy={r.y + r.h * 0.25} rx={r.w * 0.05} ry={r.h * 0.07} fill="#000" />
      <rect x={x - r.w * 0.07} y={r.y + r.h * 0.3} width={r.w * 0.14} height={r.h * 0.7} rx={30} fill="#000" />
    </g>;
  }
  const sw = Math.sin(t * 0.9 * sp) * 0.06 + Math.sin(t * 2.3 * sp) * 0.02;   // rama movida por el viento
  return <g clipPath={`url(#${id})`} opacity={0.3 * k} transform={`rotate(${sw * 40} ${r.x} ${r.y})`}>
    {Array.from({ length: 6 }).map((_, i) => (
      <path key={i} d={`M ${r.x} ${r.y + i * r.h * 0.12} Q ${r.x + r.w * 0.4} ${r.y + r.h * (0.1 + i * 0.1)} ${r.x + r.w * (0.6 + 0.08 * i)} ${r.y + r.h * (0.25 + 0.12 * i)}`}
        stroke="#000" strokeWidth={10 - i} fill="none" />))}
    {Array.from({ length: 22 }).map((_, i) => <ellipse key={`l${i}`} cx={r.x + rnd(i, 4) * r.w * 0.8} cy={r.y + rnd(i + 3, 4) * r.h * 0.8} rx={22} ry={10}
      transform={`rotate(${rnd(i, 9) * 180} ${r.x + rnd(i, 4) * r.w * 0.8} ${r.y + rnd(i + 3, 4) * r.h * 0.8})`} fill="#000" />)}
  </g>;
}

/* ---------------------------------------------------------------- cortina al viento (a un lado de la ventana) */
function curtain(f: AmbFx, t: number, id: string) {
  const r = R(f), k = f.intensity ?? 0.6, sp = f.speed ?? 1;
  const panel = (side: number) => {
    const x0 = side < 0 ? r.x - 10 : r.x + r.w + 10, w = r.w * 0.28 * side * -1;
    const pts = Array.from({ length: 9 }).map((_, i) => {
      const v = i / 8, wave = Math.sin(t * 2.1 * sp + v * 4 + side) * 18 * k * v + Math.sin(t * 0.7 * sp) * 26 * k * v;
      return [x0 + w + wave * side * -1, r.y + v * r.h * 1.05] as const;
    });
    const d = `M ${x0} ${r.y - 10} L ${x0 + w} ${r.y - 10} ` + pts.map(([x, y]) => `L ${x} ${y}`).join(" ") + ` L ${x0} ${r.y + r.h * 1.05} Z`;
    return <g key={side}><path d={d} fill={f.color ?? "#7a2e2a"} stroke="#231c18" strokeWidth={4} opacity={0.95} />
      {[0.3, 0.6].map((q) => <path key={q} d={`M ${x0 + w * q} ${r.y} L ${x0 + w * q + Math.sin(t * 2 * sp + q * 5) * 10 * k} ${r.y + r.h}`} stroke="#000" strokeWidth={5} opacity={0.18} />)}</g>;
  };
  return <g>{panel(-1)}{panel(1)}</g>;
}

/* ---------------------------------------------------------------- vegetación (hierba y arbustos que se mecen) */
function foliage(f: AmbFx, t: number, id: string) {
  const r = R(f), k = f.intensity ?? 0.6, sp = f.speed ?? 1, front = f.depth === "front";
  const n = front ? 26 : 60, col = f.color ?? (front ? "#121a12" : "#1f2e1c");
  return <g clipPath={`url(#${id})`}>{Array.from({ length: n }).map((_, i) => {
    const x = r.x + rnd(i, 6) * r.w, base = r.y + r.h, hgt = r.h * (0.35 + 0.65 * rnd(i + 2, 6));
    const bend = (Math.sin(t * 1.6 * sp + x * 0.01) * 0.6 + Math.sin(t * 3.7 * sp + i) * 0.2) * 40 * k * (front ? 1.4 : 1);
    return <path key={i} d={`M ${x - 7} ${base} Q ${x + bend * 0.4} ${base - hgt * 0.6} ${x + bend} ${base - hgt} Q ${x + bend * 0.4 + 4} ${base - hgt * 0.5} ${x + 7} ${base} Z`} fill={col} />;
  })}</g>;
}

/* ---------------------------------------------------------------- reflejos en el agua */
function water(f: AmbFx, t: number, id: string) {
  const r = R(f), k = f.intensity ?? 0.6, sp = f.speed ?? 1, col = f.color ?? "#dfe9ff";
  const lx = r.x + r.w * 0.62;            // columna de reflejo (luna/farola)
  return <g clipPath={`url(#${id})`}>
    {Array.from({ length: 34 }).map((_, i) => {
      const y = r.y + (i / 34) * r.h, depthK = 0.4 + 0.6 * (i / 34);
      const x = r.x + mod(rnd(i, 8) * r.w + t * (20 + 30 * depthK) * sp, r.w + 160) - 80;
      const w = 40 + 90 * depthK;
      return <path key={i} d={`M ${x} ${y} q ${w / 2} ${-6 * depthK} ${w} 0`} stroke={col} strokeWidth={2 + 2 * depthK} fill="none" opacity={0.25 * k} />;
    })}
    {Array.from({ length: 14 }).map((_, i) => {
      const y = r.y + (i / 14) * r.h, wob = Math.sin(t * 3 * sp + i * 1.7) * (10 + i * 3);
      return <rect key={`c${i}`} x={lx - (14 + i * 4) + wob} y={y} width={28 + i * 8} height={5} rx={3} fill={col} opacity={0.35 * k * (1 - i / 16)} />;
    })}
  </g>;
}

/* ---------------------------------------------------------------- interferencia de televisor (dentro de la pantalla) */
function tvStatic(f: AmbFx, t: number, id: string) {
  const r = R(f), k = f.intensity ?? 0.7, fr = Math.floor(t * 24);
  const cells = [];
  const cols = 14, rows = 10, cw = r.w / cols, ch = r.h / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const v = rnd(i + j * cols + fr * 131, 3);
    cells.push(<rect key={`${i}-${j}`} x={r.x + i * cw} y={r.y + j * ch} width={cw + 0.5} height={ch + 0.5} fill={`rgb(${Math.round(60 + v * 180)},${Math.round(60 + v * 180)},${Math.round(70 + v * 185)})`} />);
  }
  const bar = r.y + mod(t * 0.6, 1) * r.h;
  return <g clipPath={`url(#${id})`} opacity={k}>
    {cells}
    {Array.from({ length: Math.round(r.h / 6) }).map((_, i) => <rect key={`s${i}`} x={r.x} y={r.y + i * 6} width={r.w} height={2} fill="#000" opacity={0.28} />)}
    <rect x={r.x} y={bar} width={r.w} height={r.h * 0.12} fill="#fff" opacity={0.18} />
  </g>;
}
/* resplandor de la pantalla sobre su entorno (fuera del recorte, suave) */
function tvGlow(f: AmbFx, t: number, id: string) {
  const r = R(f), k = f.intensity ?? 0.7;
  return <g><defs><radialGradient id={`${id}glow`}><stop offset="0" stopColor="#b8c8ff" stopOpacity={0.22 * k * (0.8 + 0.2 * Math.sin(t * 31))} /><stop offset="1" stopColor="#b8c8ff" stopOpacity={0} /></radialGradient></defs>
    <ellipse cx={r.x + r.w / 2} cy={r.y + r.h / 2} rx={r.w * 1.6} ry={r.h * 1.8} fill={`url(#${id}glow)`} style={{ mixBlendMode: "screen" }} /></g>;
}

/* ---------------------------------------------------------------- polvo en suspensión (más visible dentro del haz de luz) */
function dust(f: AmbFx, t: number, id: string) {
  const r = R(f), k = f.intensity ?? 0.5, sp = f.speed ?? 1, front = f.depth === "front";
  const n = front ? 12 : Math.round(30 + 60 * Math.min(1, (r.w * r.h) / (W * H * 0.3)));
  const cx = r.x + r.w / 2, cy = r.y + r.h * 0.45;
  return <g clipPath={`url(#${id})`}>{Array.from({ length: n }).map((_, i) => {
    const s = f.seed ?? 3;
    const x = r.x + mod(rnd(i, s) * r.w + Math.sin(t * 0.3 * sp + i) * 40 + t * 6 * sp, r.w);
    const y = r.y + mod(rnd(i + 11, s) * r.h - t * 9 * sp * (0.5 + rnd(i, 2)), r.h);
    // la mota solo brilla cuando cruza la luz: más visible en el centro del haz, invisible en sus bordes
    const dx = (x - cx) / (r.w / 2), dy = (y - cy) / (r.h / 2);
    const lit = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy));
    const tw = 0.5 + 0.5 * Math.sin(t * (1 + rnd(i, 4) * 2) + i);
    return <circle key={i} cx={x} cy={y} r={front ? 5 + 3 * rnd(i, 5) : 2.6 + 3.2 * rnd(i, 5)} fill={f.color ?? "#fff3d6"}
      opacity={(front ? 0.3 : 0.95) * Math.min(1, k * 1.4) * tw * (0.12 + 0.88 * Math.pow(lit, 0.5))} />;
  })}</g>;
}

/* ---------------------------------------------------------------- luces de coche que pasan */
function carLights(f: AmbFx, t: number, id: string) {
  const r = R(f), k = f.intensity ?? 0.6, sp = f.speed ?? 1;
  const period = 7 / sp, c = mod(t + (f.seed ?? 0) * 1.7, period) / period;
  const dir = Math.cos(((f.dir ?? 0) * Math.PI) / 180) >= 0 ? 1 : -1;
  const x = dir > 0 ? r.x - r.w * 0.6 + c * r.w * 2.2 : r.x + r.w * 1.6 - c * r.w * 2.2;
  const env = Math.sin(Math.PI * c);
  if (f.color === "road") {          // exterior: dos faros que recorren la carretera + reflejo en el asfalto
    return <g clipPath={`url(#${id})`} opacity={env}>
      {[-34, 34].map((o) => <circle key={o} cx={x + o} cy={r.y + r.h * 0.5} r={14} fill="#fff6d8" />)}
      <defs><radialGradient id={`${id}h`}><stop offset="0" stopColor="#ffe9b0" stopOpacity={0.45 * k} /><stop offset="1" stopColor="#ffe9b0" stopOpacity={0} /></radialGradient></defs>
      <ellipse cx={x + dir * 160} cy={r.y + r.h * 0.55} rx={320} ry={70} fill={`url(#${id}h)`} />
      <rect x={x - 30} y={r.y + r.h * 0.55} width={60} height={r.h * 0.45} fill="#ffe9b0" opacity={0.08 * k} />
    </g>;
  }
  // interior: barrido de luz por la pared/ventana (los faros de fuera se cuelan)
  return <g clipPath={`url(#${id})`}>
    <polygon points={`${x},${r.y} ${x + r.w * 0.25},${r.y} ${x + r.w * 0.45},${r.y + r.h} ${x + r.w * 0.1},${r.y + r.h}`} fill="#fff0c8" opacity={0.16 * k * env} style={{ mixBlendMode: "screen" }} />
  </g>;
}


/* ---------------------------------------------------------------- gotas en el cristal (lluvia vista desde dentro) */
function glassRain(f: AmbFx, t: number, id: string) {
  const r = R(f), k = f.intensity ?? 0.6, sp = f.speed ?? 1, s = f.seed ?? 4;
  const beads = Array.from({ length: Math.round(34 * k) }).map((_, i) => (
    <circle key={`b${i}`} cx={r.x + rnd(i, s) * r.w} cy={r.y + rnd(i + 40, s) * r.h} r={1.8 + 3 * rnd(i + 7, s)} fill="#dfe8f4" opacity={0.35 + 0.3 * rnd(i, 2)} />));
  // regueros: cada gota baja a tirones (se para y acelera) dejando un rastro fino
  const runs = Array.from({ length: Math.round(9 * k) + 2 }).map((_, i) => {
    const per = 2.6 + 2 * rnd(i, s), c = mod(t * sp / per + rnd(i + 5, s), 1);
    const prog = c < 0.5 ? c * 0.3 : 0.15 + (c - 0.5) * 1.7;            // lenta y luego rápida
    const x = r.x + (0.08 + 0.84 * rnd(i + 21, s)) * r.w + Math.sin(c * 9 + i) * 3;
    const y = r.y + prog * r.h;
    return <g key={`r${i}`}><line x1={x} y1={Math.max(r.y, y - r.h * 0.25 * prog)} x2={x} y2={y} stroke="#cfdcec" strokeWidth={2} opacity={0.35} />
      <ellipse cx={x} cy={y} rx={4} ry={5.5} fill="#e8f0fa" opacity={0.7} /></g>;
  });
  return <g clipPath={`url(#${id})`}>{beads}{runs}</g>;
}

/* ---------------------------------------------------------------- relámpago (tormenta): destello breve e irregular */
function lightning(f: AmbFx, t: number, id: string) {
  const r = R(f), k = f.intensity ?? 0.7, per = 5.5 / (f.speed ?? 1);
  const c = mod(t + (f.seed ?? 0) * 1.3, per);
  const a = c < 0.08 ? 1 : c > 0.16 && c < 0.24 ? 0.6 : c < 0.6 ? Math.max(0, 0.35 - (c - 0.24)) : 0;   // doble golpe y caída
  if (a <= 0) return null;
  const bx = r.x + r.w * (0.3 + 0.4 * rnd(Math.floor((t + 1) / per), 3));
  let d = `M ${bx} ${r.y}`;
  for (let j = 1; j <= 6; j++) d += ` L ${bx + (rnd(j + Math.floor(t / per) * 7, 5) - 0.5) * r.w * 0.25} ${r.y + (j / 6) * r.h * 0.7}`;
  return <g clipPath={`url(#${id})`}>
    <defs><linearGradient id={`${id}l`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#dce6ff" stopOpacity={0.55 * k * a} />
      <stop offset="0.7" stopColor="#dce6ff" stopOpacity={0.15 * k * a} /><stop offset="1" stopColor="#dce6ff" stopOpacity={0} /></linearGradient></defs>
    <rect x={r.x} y={r.y} width={r.w} height={r.h} fill={`url(#${id}l)`} style={{ mixBlendMode: "screen" }} />
    {c < 0.1 ? <path d={d} stroke="#f4f7ff" strokeWidth={4} fill="none" opacity={k} /> : null}
  </g>;
}

const FX: Record<string, (f: AmbFx, t: number, id: string) => React.ReactNode> = {
  rain, snow, fog, smoke, flicker, glass_rain: glassRain, lightning, shadow, curtain, foliage, water, tv_static: tvStatic, tv_glow: tvGlow, dust, car_lights: carLights,
};
export const AMBIENCE_TYPES = Object.keys(FX);

export const Ambience: React.FC<{ items?: AmbFx[] | null; t: number; layer: "back" | "front"; uid?: string }> = ({ items, t, layer, uid = "a" }) => {
  const list = (items ?? []).filter((f) => FX[f.type] && (f.depth ?? "back") === layer);
  if (!list.length) return null;
  return (
    <g>
      {list.map((f, i) => {
        const id = `amb_${uid}_${layer}_${i}`;
        const r = R(f);
        return <g key={id}><defs><clipPath id={id}><rect x={r.x} y={r.y} width={r.w} height={r.h} /></clipPath></defs>{FX[f.type](f, t, id)}</g>;
      })}
    </g>
  );
};
