// Vida de fondo y primer plano, automática en cada escena del mundo (desactivable con visual.life = false).
// Objetivo medido en Shorts virales: algo se mueve en ~95% de los fotogramas y ~1/3 de la pantalla está en movimiento.
import React from "react";
import { rand } from "./util";

type Kind = "sky" | "ground" | "water" | "cave" | "space";

/** Qué tipo de escena es, para elegir la vida que le toca. */
export function sceneKind(v: { tunnels?: unknown[]; sky?: string; water?: { inTunnelsOnly?: boolean }; ground?: unknown; seabed?: unknown }): Kind {
  if (v.sky === "space") return "space";
  if ((v.tunnels && v.tunnels.length) || v.sky === "none") return "cave";
  if (v.water && !v.water.inTunnelsOnly) return "water";
  if (v.ground) return "ground";
  return "sky";
}

/** En el mundo (se mueve con la cámara): pájaros en el cielo y motas flotando. */
export const LifeWorld: React.FC<{ kind: Kind; sky: string; t: number; W: number; H: number; skyBottom: number }> = ({ kind, sky, t, W, H, skyBottom }) => {
  const out: React.ReactNode[] = [];
  // pájaros solo cerca del suelo o del mar (nunca a altitud de crucero)
  const birdsOk = ["day", "dusk", "dawn", "overcast"].includes(sky) && skyBottom > 300 && (kind === "ground" || kind === "water");
  if (birdsOk) {
    for (let i = 0; i < 5; i++) {
      const sp = 40 + rand(i * 3) * 50; const y0 = 120 + rand(i * 7) * Math.min(500, skyBottom - 200);
      const x = ((rand(i) * W * 1.6 + t * sp) % (W * 1.6)) - W * 0.3; const y = y0 + Math.sin(t * 0.9 + i) * 18;
      const flap = Math.sin(t * 9 + i * 2) * 10; const s = 0.8 + rand(i + 2) * 0.6;
      out.push(<path key={`b${i}`} transform={`translate(${x},${y}) scale(${s})`} d={`M -16 ${-flap} Q -8 -4 0 0 Q 8 -4 16 ${-flap}`} fill="none" stroke="#1c2230" strokeWidth={3.5} strokeLinecap="round" />);
    }
  }
  const motes = kind === "cave" ? 40 : kind === "water" ? 18 : 14;
  const col = kind === "cave" ? "#e8dcc0" : kind === "space" ? "#cfe0ff" : "#ffffff";
  for (let i = 0; i < motes; i++) {
    const x = (rand(i + 40) * W + Math.sin(t * 0.3 + i) * 40 + t * (6 + rand(i) * 10)) % W;
    const y = (rand(i + 80) * H - t * (8 + rand(i + 5) * 14) * (kind === "cave" ? 3 : 1) + H * 4) % H;
    out.push(<circle key={`m${i}`} cx={x} cy={y} r={1.5 + rand(i + 9) * 2.5} fill={col} opacity={0.25 + 0.25 * Math.sin(t * 2 + i)} />);
  }
  return <g>{out}</g>;
};

/** En pantalla, por delante de todo, desenfocado: pasa más rápido que el mundo (paralaje) y nunca tapa los subtítulos. */
export const LifeFront: React.FC<{ kind: Kind; t: number; SW: number; SH: number; camX: number; zoom: number; uid: string; night: boolean }> =
  ({ kind, t, SW, SH, camX, zoom, uid, night }) => {
    const par = -camX * 0.9 * zoom;   // se desplaza con la cámara, más deprisa que el fondo
    const blur = <defs><filter id={`${uid}-fb`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={14} /></filter></defs>;
    const wrap = (x: number, w: number) => ((x % (SW + w)) + SW + w) % (SW + w) - w / 2;
    if (kind === "sky") {   // nubes cercanas que cruzan delante del avión
      return <g filter={`url(#${uid}-fb)`}>{blur}{[0, 1].map((i) => {
        const x = wrap(par * 1.6 - t * (140 + i * 60) + i * 700, 900); const y = i ? 260 : 1700;
        return <g key={i} opacity={night ? 0.35 : 0.55}><ellipse cx={x} cy={y} rx={420} ry={130} fill={night ? "#4a5466" : "#ffffff"} /><ellipse cx={x + 220} cy={y + 40} rx={260} ry={110} fill={night ? "#4a5466" : "#ffffff"} /></g>;
      })}</g>;
    }
    if (kind === "water") {   // cresta de ola en primer plano
      const y = SH - 120;
      let d = `M -40 ${SH + 40} L -40 ${y}`;
      for (let x = -40; x <= SW + 40; x += 30) d += ` L ${x} ${y + 26 * Math.sin((x + par * 1.4) / 90 + t * 2.4) + 12 * Math.sin(x / 37 - t * 3.1)}`;
      d += ` L ${SW + 40} ${SH + 40} Z`;
      return <g filter={`url(#${uid}-fb)`} opacity={0.75}>{blur}<path d={d} fill={night ? "#0d2436" : "#1d5f86"} /></g>;
    }
    if (kind === "cave") {   // bordes de roca oscuros a los lados
      return <g filter={`url(#${uid}-fb)`}>{blur}{[0, 1].map((i) => {
        const x = i ? SW + 30 : -30; const y = 300 + ((par * 0.5 + t * 70 + i * 600) % 1200);
        return <ellipse key={i} cx={x} cy={y} rx={150} ry={420} fill="#07080a" opacity={0.85} />;
      })}</g>;
    }
    if (kind === "ground") {   // matas / piedras en las esquinas de abajo
      return <g filter={`url(#${uid}-fb)`}>{blur}{[0, 1, 2].map((i) => {
        const x = wrap(par * 1.3 + i * 420 - t * 20, 500); const y = SH + 10;
        return <g key={i} opacity={0.5}>{[...Array(7)].map((_, j) => <path key={j} d={`M ${x - 90 + j * 30} ${y} q ${8 + Math.sin(t * 1.5 + j) * 10} ${-90 - (j % 3) * 30} ${20} ${-150 - (j % 2) * 40}`} stroke="#141a12" strokeWidth={16} fill="none" strokeLinecap="round" />)}</g>;
      })}</g>;
    }
    return null;
  };
