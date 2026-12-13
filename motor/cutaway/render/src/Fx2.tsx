// Sustancias y efectos adicionales. FxWorld se dibuja en el mundo (se mueve con la cámara); FxScreen, sobre la pantalla.
import React from "react";
import { FxSpec } from "./types";
import { clamp, rand } from "./util";
import { texUrl } from "./Textures";

const dirv = (deg: number) => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];

export const FX_WORLD2 = ["oil_slick", "gas_cloud", "steam", "radiation", "embers", "splash", "leak", "sonar", "tsunami", "contrail", "crack", "decompression", "mudflow", "glow"] as const;
export const FX_SCREEN2 = ["sandstorm", "alarm", "ash", "heat", "blizzard", "underwater", "pulse", "flicker", "blackout"] as const;

/** x,y en px del mundo; k = intensidad; W,H tamaño del mundo; dur = duración de la escena. */
export const FxWorld: React.FC<{ f: FxSpec; x: number; y: number; k: number; t: number; W: number; H: number; uid: string; i: number; surf?: (x: number) => number | null }> =
  ({ f, x, y, k, t, W, H, i, surf }) => {
    const t0 = f.start ?? 0;
    const l = Math.max(0, t - t0);
    const R = (f.radius ?? 0.15) * W;
    switch (f.type) {
      case "oil_slick": {   // mancha negra irisada que se extiende sobre el agua (y = superficie)
        const r = R * clamp(l / 4 + 0.15);
        return <g><ellipse cx={x} cy={y + 4} rx={r} ry={Math.max(6, r * 0.06)} fill={f.color ?? "#0c0c10"} opacity={0.9} />
          <ellipse cx={x - r * 0.2} cy={y + 2} rx={r * 0.5} ry={Math.max(3, r * 0.025)} fill="#5a3a8a" opacity={0.35} /></g>;
      }
      case "gas_cloud": {   // nube tóxica o de vapor que crece y deriva (color: cloro amarillo-verde por defecto)
        const c = f.color ?? "#c8d84a";
        return <g style={{ mixBlendMode: "multiply" }}>{[...Array(16)].map((_, j) => {
          const a = rand(j + i) * Math.PI * 2; const d = rand(j * 3 + i) * R * clamp(l / 3 + 0.2);
          const r = (60 + rand(j * 7) * 90) * k * clamp(l / 2 + 0.3);
          return <circle key={j} cx={x + Math.cos(a) * d + l * 25 * k} cy={y + Math.sin(a) * d * 0.5} r={r} fill={c} opacity={0.32} />;
        })}</g>;
      }
      case "steam": return <g>{[...Array(14)].map((_, j) => { const life = (t * 0.45 + j / 14) % 1; const r = (22 + life * 110) * k;
        return <circle key={j} cx={x + Math.sin(life * 5 + j) * 30 * k + life * 60} cy={y - life * 520 * k} r={r} fill="#f2f4f6" opacity={0.6 * (1 - life)} />; })}</g>;
      case "radiation": { const p = 0.5 + 0.5 * Math.sin(t * 4);
        return <g style={{ mixBlendMode: "screen" }}><circle cx={x} cy={y} r={R * (0.8 + 0.2 * p)} fill={f.color ?? "#7aff5a"} opacity={0.14 * k} />
          <circle cx={x} cy={y} r={R * 0.45} fill={f.color ?? "#7aff5a"} opacity={0.18 * k} />
          {[...Array(24)].map((_, j) => { const life = (t * 0.8 + j / 24) % 1; const a = rand(j + 3) * Math.PI * 2;
            return <circle key={j} cx={x + Math.cos(a) * life * R * 1.2} cy={y + Math.sin(a) * life * R * 1.2} r={3} fill="#d8ffb8" opacity={1 - life} />; })}</g>; }
      case "embers": return <g>{[...Array(Math.round(26 * k))].map((_, j) => { const life = (t * 0.5 + j / 26) % 1;
        return <circle key={j} cx={x + (rand(j) - 0.5) * R * 2 + Math.sin(life * 9 + j) * 20} cy={y - life * 600} r={2 + rand(j + 2) * 3} fill={j % 2 ? "#ffb21a" : "#ff6a1a"} opacity={1 - life} />; })}</g>;
      case "splash": { const s = clamp(l / 1.1); if (l > 1.6) return null;
        return <g>{[...Array(18)].map((_, j) => { const a = -Math.PI / 2 + (rand(j) - 0.5) * 2.2; const sp = (200 + rand(j + 5) * 260) * k;
          const px = x + Math.cos(a) * sp * s, py = y + Math.sin(a) * sp * s + 700 * s * s; return <circle key={j} cx={px} cy={py} r={6 + rand(j) * 8} fill="#dff4ff" opacity={1 - s} />; })}
          <ellipse cx={x} cy={y} rx={60 + 260 * s * k} ry={10 + 30 * s} fill="none" stroke="#dff4ff" strokeWidth={5} opacity={1 - s} /></g>; }
      case "leak": {   // chorro de fluido o gas desde un punto en la dirección dir (grados, 0 = derecha, 90 = abajo)
        const [dx, dy] = dirv(f.dir ?? 0); const c = f.color ?? "#dfe6ea";
        return <g>{[...Array(18)].map((_, j) => { const life = (t * 1.6 + j / 18) % 1; const sp = life * 340 * k;
          return <circle key={j} cx={x + dx * sp + (rand(j) - 0.5) * life * 60} cy={y + dy * sp + (rand(j + 1) - 0.5) * life * 60 + (c === "#dfe6ea" ? 0 : life * life * 120)} r={6 + life * 26 * k} fill={c} opacity={0.75 * (1 - life)} />; })}</g>;
      }
      case "sonar": return <g>{[0, 1, 2].map((j) => { const life = ((t - t0) * 0.5 + j / 3) % 1; if (t < t0) return null;
        return <circle key={j} cx={x} cy={y} r={life * R * 2} fill="none" stroke={f.color ?? "#7ad8ff"} strokeWidth={4} opacity={0.8 * (1 - life)} />; })}</g>;
      case "tsunami": {   // frente de ola que avanza de izquierda a derecha (o al revés con dir 180) entre start y end
        const T = Math.max(0.5, (f.end ?? t0 + 4) - t0); const p = clamp(l / T); const fromRight = (f.dir ?? 0) > 90;
        const front = fromRight ? W * (1.1 - p * 1.3) : W * (-0.1 + p * 1.3); const h = (f.radius ?? 0.18) * H * k; const sea = y;
        const s = fromRight ? -1 : 1;
        const bot = H + 400;
        const d = `M ${front - s * 2000} ${bot} L ${front - s * 2000} ${sea - h * 0.6} L ${front - s * 140} ${sea - h} Q ${front + s * 10} ${sea - h * 1.08} ${front + s * 40} ${sea - h * 0.7} Q ${front + s * 70} ${sea - h * 0.25} ${front + s * 160} ${sea} L ${front + s * 160} ${bot} Z`;
        return <g><path d={d} fill={f.color ?? "#2a6a8a"} stroke="#121418" strokeWidth={5} />
          {[...Array(10)].map((_, j) => <circle key={j} cx={front - s * (rand(j) * 140)} cy={sea - h * (0.8 + rand(j + 3) * 0.3)} r={10 + rand(j) * 14} fill={f.color ? "#b07a42" : "#eef8fc"} opacity={0.85} />)}</g>;   // con color propio (melaza, barro) la espuma es del mismo tono, no blanca
      }
      case "contrail": { const [dx, dy] = dirv(f.dir ?? 180);
        return <g>{[...Array(16)].map((_, j) => <circle key={j} cx={x + dx * j * 40} cy={y + dy * j * 40 + Math.sin(j + t) * 3} r={8 + j * 2.2} fill="#f4f6f8" opacity={0.7 * (1 - j / 16)} />)}</g>; }
      case "crack": {   // grietas que se abren desde un punto (presa, hielo, casco, parabrisas)
        const p = clamp(l / Math.max(0.3, (f.end ?? t0 + 1.5) - t0));
        return <g stroke={f.color ?? "#121418"} strokeWidth={5} fill="none" strokeLinecap="round">{[...Array(7)].map((_, j) => {
          const a0 = rand(j + i * 9) * Math.PI * 2; let px = x, py = y; let d = `M ${px} ${py}`;
          for (let s = 0; s < 6; s++) { const a = a0 + (rand(j * 13 + s) - 0.5) * 0.9; const sl = R * 0.12 * p; px += Math.cos(a) * sl; py += Math.sin(a) * sl; d += ` L ${px.toFixed(1)} ${py.toFixed(1)}`; }
          return <path key={j} d={d} />; })}</g>;
      }
      case "decompression": return <g>{[...Array(22)].map((_, j) => { const life = (t * 1.2 + j / 22) % 1; const a = rand(j) * Math.PI * 2; const r0 = R * 1.5 * (1 - life);
        return <rect key={j} x={x + Math.cos(a) * r0} y={y + Math.sin(a) * r0} width={14} height={18} fill={j % 3 ? "#f4f4f0" : "#d8dce0"} transform={`rotate(${t * 300 + j * 40}, ${x + Math.cos(a) * r0}, ${y + Math.sin(a) * r0})`} opacity={0.9} />; })}</g>;
      case "mudflow": {   // lengua de barro/lodo que baja pegada al terreno desde at hasta to (fracciones)
        const to = f.to ?? [f.at ? f.at[0] + 0.5 : 1, 0]; const p = clamp(l / Math.max(0.5, (f.end ?? t0 + 3) - t0));
        if (p <= 0) return null;
        const x1 = x + (to[0] * W - x) * p; const n = 28; const top: string[] = []; const bot: string[] = [];
        for (let j = 0; j <= n; j++) {
          const px = x + (x1 - x) * (j / n); const gy = (surf ? surf(px) : null) ?? y + (to[1] * H - y) * (j / n) * p;
          const thick = (40 + 50 * Math.sin(Math.PI * Math.min(1, j / n * 1.2))) * k * (0.85 + 0.15 * Math.sin(t * 3 + j));
          top.push(`${px.toFixed(1)},${(gy - thick).toFixed(1)}`); bot.unshift(`${px.toFixed(1)},${(gy + 6).toFixed(1)}`);
        }
        return <polygon points={[...top, ...bot].join(" ")} fill={f.color ?? texUrl("mud")} stroke="#121418" strokeWidth={5} strokeLinejoin="round" />;
      }
      case "glow": return <circle cx={x} cy={y} r={R} fill={f.color ?? "#ffb84a"} opacity={(0.18 + 0.06 * Math.sin(t * 5)) * k} style={{ mixBlendMode: "screen" }} />;
      default: return null;
    }
  };

export const FxScreen: React.FC<{ f: FxSpec; k: number; t: number; SW: number; SH: number; uid: string; i: number }> = ({ f, k, t, SW, SH, uid, i }) => {
  switch (f.type) {
    case "sandstorm": return <g><rect width={SW} height={SH} fill={f.color ?? "#c8945a"} opacity={0.38 * k} />
      {[...Array(60)].map((_, j) => { const y = rand(j) * SH; const x = ((rand(j + 4) * SW + t * 1600 * (0.6 + rand(j))) % (SW + 200)) - 100; return <line key={j} x1={x} y1={y} x2={x + 80} y2={y + 6} stroke="#e8c48a" strokeWidth={2} opacity={0.6} />; })}</g>;
    case "blizzard": return <g><rect width={SW} height={SH} fill="#e8eef6" opacity={0.22 * k} />
      {[...Array(140)].map((_, j) => { const x = ((rand(j) * SW + t * 900 * (0.5 + rand(j + 1))) % (SW + 60)) - 30; const y = (rand(j + 5) * SH + t * 260) % SH; return <circle key={j} cx={x} cy={y} r={2 + rand(j + 2) * 4} fill="#fff" opacity={0.85} />; })}</g>;
    case "ash": return <g>{[...Array(Math.round(90 * k))].map((_, j) => { const x = (rand(j) * SW + Math.sin(t * 0.7 + j) * 40) % SW; const y = (rand(j + 5) * SH + t * 90 * (0.5 + rand(j))) % SH; return <circle key={j} cx={x} cy={y} r={2 + rand(j + 1) * 3} fill="#8a8a86" opacity={0.8} />; })}</g>;
    case "alarm": { const on = Math.floor(t * 2.5) % 2 === 0;
      return <g><defs><radialGradient id={`${uid}-al${i}`} cx="0.5" cy="0.5" r="0.7"><stop offset="0.5" stopColor={f.color ?? "#ff1a1a"} stopOpacity={0} /><stop offset="1" stopColor={f.color ?? "#ff1a1a"} stopOpacity={0.55 * k} /></radialGradient></defs>
        {on ? <rect width={SW} height={SH} fill={`url(#${uid}-al${i})`} /> : null}</g>; }
    case "heat": return <rect width={SW} height={SH} fill="#ffb24a" opacity={(0.1 + 0.03 * Math.sin(t * 2)) * k} style={{ mixBlendMode: "overlay" }} />;
    case "underwater": return <g><rect width={SW} height={SH} fill="#0a3a5a" opacity={0.32 * k} style={{ mixBlendMode: "multiply" }} />
      {[...Array(6)].map((_, j) => <path key={j} d={`M ${rand(j) * SW} 0 L ${rand(j) * SW + 140} 0 L ${rand(j) * SW + 340 + Math.sin(t + j) * 30} ${SH} L ${rand(j) * SW + 120 + Math.sin(t + j) * 30} ${SH} Z`} fill="#bfe8ff" opacity={0.05} />)}</g>;
    case "pulse": {   // latido: viñeta oscura que late (doble golpe ~70 lpm); va con el sonido heartbeat
      const ph = (t * 1.15) % 1; const beat = Math.exp(-((ph - 0.05) ** 2) / 0.002) + 0.7 * Math.exp(-((ph - 0.25) ** 2) / 0.002);
      return <g><defs><radialGradient id={`${uid}-pu${i}`} cx="0.5" cy="0.5" r="0.7"><stop offset="0.45" stopColor={f.color ?? "#000"} stopOpacity={0} /><stop offset="1" stopColor={f.color ?? "#000"} stopOpacity={Math.min(0.85, (0.35 + 0.45 * beat) * k)} /></radialGradient></defs>
        <rect width={SW} height={SH} fill={`url(#${uid}-pu${i})`} /></g>;
    }
    case "flicker": {   // luces que fallan (apagón, avería eléctrica)
      const n = Math.sin(t * 23) + Math.sin(t * 37 + 1) + Math.sin(t * 7 + 2);
      return n > 1.2 ? <rect width={SW} height={SH} fill="#000" opacity={Math.min(0.85, 0.55 * k)} /> : null;
    }
    case "blackout": {   // fundido a negro entre start y end
      const p = clamp((t - (f.start ?? 0)) / Math.max(0.1, (f.end ?? (f.start ?? 0) + 1.5) - (f.start ?? 0)));
      return <rect width={SW} height={SH} fill="#000" opacity={p * Math.min(1, k)} />;
    }
    default: return null;
  }
};
