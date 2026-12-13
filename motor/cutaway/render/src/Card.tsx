import React from "react";
import { staticFile } from "remotion";
import { CardVisual } from "./types";
import { EASE, clamp, rand } from "./util";

const SW = 1080, SH = 1920;
import { TEX, texUrl } from "./Textures";
const txt = { fontFamily: "Montserrat", fontWeight: 900 as const, fill: "#fff", stroke: "#000", paintOrder: "stroke" as const };

const fmt = (n: number, d: number) => n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });

export const Card: React.FC<{ v: CardVisual; t: number; dur: number; uid: string }> = ({ v, t, dur, uid }) => {
  const bg = v.background ?? "rock";
  const items = v.items ?? [];
  const pop = EASE.out(clamp(t / 0.45));
  return (
    <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <radialGradient id={`${uid}-vg`} cx="0.5" cy="0.45" r="0.75"><stop offset="0.3" stopColor="#000" stopOpacity="0.35" /><stop offset="1" stopColor="#000" stopOpacity="0.88" /></radialGradient>
      </defs>
      {/* fondo en paralaje: la textura se desliza por detrás de los datos (profundidad, nunca quieta) */}
      <rect x={-200} y={-900} width={SW + 400} height={SH + 1800} fill={TEX.includes(bg) ? texUrl(bg) : bg} transform={`translate(${-60 * Math.sin(t * 0.35 + uid.length)},${-150 + t * 100}) scale(${1.1 + t * 0.012})`} />
      <rect width={SW} height={SH} fill={`url(#${uid}-vg)`} />
      {[...Array(36)].map((_, i) => {   // motas de polvo a contraluz: la tarjeta nunca está muerta
        const x = (rand(i) * SW + t * (20 + rand(i + 1) * 40)) % SW; const y = (rand(i + 9) * SH - t * (30 + rand(i + 4) * 40) + SH * 9) % SH;
        return <circle key={`d${i}`} cx={x} cy={y} r={2 + rand(i + 2) * 3.5} fill="#fff" opacity={0.18 + 0.15 * Math.sin(t * 3 + i)} />;
      })}
      {v.title ? <text x={SW / 2} y={640} textAnchor="middle" fontSize={54} {...txt} strokeWidth={10} fill="#ffd23a" opacity={pop}>{v.title.toUpperCase()}</text> : null}
      {v.style === "stat" ? (() => {
        const to = typeof v.value === "number" ? v.value : NaN;
        const shown = isNaN(to) ? String(v.value ?? "") : fmt((v.from ?? 0) + (to - (v.from ?? 0)) * EASE.out(clamp(t / Math.max(0.6, dur * 0.6))), v.decimals ?? 0);
        const s = shown + (v.unit ? " " + v.unit : "");
        return <text x={SW / 2} y={900} textAnchor="middle" fontSize={Math.min(220, 1700 / Math.max(4, s.length))} {...txt} strokeWidth={16}
          transform={`translate(${SW / 2},900) scale(${0.6 + 0.4 * pop}) translate(${-SW / 2},-900)`}>{s}</text>;
      })() : null}
      {v.style === "text" ? (() => {
        const ws = String(v.value ?? "").toUpperCase().split(" "); const lines: string[] = []; let l = "";
        for (const w of ws) { if ((l + " " + w).trim().length > 14 && l) { lines.push(l); l = w; } else l = (l + " " + w).trim(); }
        if (l) lines.push(l);
        return lines.map((x, i) => <text key={i} x={SW / 2} y={900 - (lines.length - 1) * 50 + i * 100} textAnchor="middle" fontSize={92} {...txt} strokeWidth={14}
          opacity={EASE.out(clamp((t - i * 0.15) / 0.4))}>{x}</text>);
      })() : null}
      {v.style === "timeline" || v.style === "list" ? items.map((it, i) => {
        const a = EASE.out(clamp((t - 0.3 - i * Math.max(0.35, (dur - 1) / Math.max(1, items.length))) / 0.4));
        const y = 760 + i * 175;
        return <g key={i} opacity={a} transform={`translate(${(1 - a) * 60},0)`}>
          {v.style === "timeline" ? <><line x1={170} y1={y - 88} x2={170} y2={y + 88} stroke="#ffd23a" strokeWidth={6} opacity={i ? 1 : 0} /><circle cx={170} cy={y} r={20} fill="#ffd23a" stroke="#000" strokeWidth={5} /></> : <rect x={152} y={y - 18} width={36} height={36} fill="#ffd23a" />}
          {it.value ? <text x={230} y={y - 18} fontSize={42} {...txt} strokeWidth={8} fill="#ffd23a">{it.value.toUpperCase()}</text> : null}
          <text x={230} y={it.value ? y + 38 : y + 18} fontSize={52} {...txt} strokeWidth={9}>{it.label}</text>
        </g>;
      }) : null}
      {v.style === "compare" && items.length >= 2 ? items.slice(0, 2).map((it, i) => {
        const a = EASE.out(clamp((t - 0.2 - i * 0.6) / 0.4)); const x = i ? 780 : 300;
        return <g key={i} opacity={a}>
          <text x={x} y={860} textAnchor="middle" fontSize={110} {...txt} strokeWidth={14} fill={i ? "#ff5a4a" : "#ffd23a"}>{it.value ?? ""}</text>
          <text x={x} y={960} textAnchor="middle" fontSize={40} {...txt} strokeWidth={8}>{it.label.toUpperCase()}</text>
        </g>;
      }) : null}
    </svg>
  );
};
