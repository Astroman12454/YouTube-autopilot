import React from "react";
import { Pt } from "./types";
import { FigureStyle, Gear, L, Pose, add, anchorOffset, dir, gearEl, mix, skeleton } from "./Figure";

/** Estilos alternativos de personaje sobre el mismo esqueleto (mannequin, bean, cartoon, stick). */

const capsule = (a: Pt, b: Pt, ra: number, rb: number) => {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const nx = Math.cos(ang + Math.PI / 2), ny = Math.sin(ang + Math.PI / 2);
  const p1 = [a[0] + nx * ra, a[1] + ny * ra], p2 = [b[0] + nx * rb, b[1] + ny * rb];
  const p3 = [b[0] - nx * rb, b[1] - ny * rb], p4 = [a[0] - nx * ra, a[1] - ny * ra];
  return `M ${p1[0]} ${p1[1]} L ${p2[0]} ${p2[1]} A ${rb} ${rb} 0 0 0 ${p3[0]} ${p3[1]} L ${p4[0]} ${p4[1]} A ${ra} ${ra} 0 0 0 ${p1[0]} ${p1[1]} Z`;
};

const toe = (knee: Pt, ft: Pt, len: number): Pt => {
  const a = Math.atan2(ft[1] - knee[1], ft[0] - knee[0]);
  return [ft[0] + Math.cos(a - Math.PI / 2) * len, ft[1] + Math.sin(a - Math.PI / 2) * len];
};

export const AltFigure: React.FC<{ pose: Pose; color: string; style: FigureStyle; scale: number; facing: 1 | -1; lamp?: boolean; tank?: boolean; uid: string; gear?: Gear; shadow?: boolean; skinTone?: string; pantsColor?: string; mood?: string; glasses?: boolean }> =
  ({ pose, color, style, scale, facing, lamp, tank, uid, gear, shadow, skinTone, pantsColor, mood, glasses }) => {
    const k = skeleton(pose);
    const [ox, oy] = anchorOffset(pose);
    const gid = `afg-${uid}`;
    const faceφ = k.tφ + pose.head;
    const face = (r: number, big = false) => {          // ojos en el lado delantero de la cabeza
      const c = add(k.head, dir(faceφ + 90), r * 0.45);
      const e = add(c, dir(faceφ), r * 0.12);
      return big ? <g><ellipse cx={e[0]} cy={e[1]} rx={r * 0.2} ry={r * 0.27} fill="#fff" /><circle cx={e[0] + r * 0.07} cy={e[1]} r={r * 0.11} fill="#111" />
        <ellipse cx={e[0] - r * 0.38} cy={e[1]} rx={r * 0.16} ry={r * 0.24} fill="#fff" /><circle cx={e[0] - r * 0.33} cy={e[1]} r={r * 0.09} fill="#111" /></g>
        : <g><circle cx={e[0]} cy={e[1]} r={r * 0.11} fill="#1a1410" /><path d={`M ${add(e, dir(faceφ + 180), r * 0.55)[0]} ${add(e, dir(faceφ + 180), r * 0.55)[1]} q ${r * 0.18} ${r * 0.12} ${r * 0.34} 0`} stroke="#1a1410" strokeWidth={2.5} fill="none" strokeLinecap="round" /></g>;
    };
    const lampEl = lamp ? (() => {
      const o = k.head; const d1 = dir(82), d2 = dir(110);
      return <g><defs><radialGradient id={`al-${uid}`} cx={o[0]} cy={o[1]} r={420} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#ffe9a0" stopOpacity="0.42" /><stop offset="1" stopColor="#fff6c8" stopOpacity="0" /></radialGradient></defs>
        <path d={`M ${o[0]} ${o[1]} L ${o[0] + d1[0] * 420} ${o[1] + d1[1] * 420} L ${o[0] + d2[0] * 420} ${o[1] + d2[1] * 420} Z`} fill={`url(#al-${uid})`} style={{ mixBlendMode: "screen" }} /></g>;
    })() : null;
    const tankEl = tank ? (() => { const d = dir(k.tφ - 90); const a = add(add(k.hip, dir(k.tφ), 14), d, 22); const b = add(add(k.hip, dir(k.tφ), 58), d, 22);
      return <path d={capsule(a, b, 11, 11)} fill="#d4d7dc" stroke="#111" strokeWidth={3} />; })() : null;
    let body: React.ReactNode = null;

    if (style === "mannequin") {
      // maniquí liso: cápsulas con grosor anatómico, cabeza ovalada, luz suave, sin contorno
      const back = mix(color, 0.32);
      const near = `url(#${gid})`;
      const limb = (a: Pt, b: Pt, ra: number, rb: number, c: string, key: string) => <path key={key} d={capsule(a, b, ra, rb)} fill={c} />;
      const part = (c: string, b: string) => [
        limb(k.hip, k.legB.knee, 10.5, 8, b, "tb"), limb(k.legB.knee, k.legB.foot, 8, 6, b, "sb"), limb(k.legB.foot, toe(k.legB.knee, k.legB.foot, 16), 6, 5, b, "pb"),
        limb(k.shoulder, k.armB.elbow, 8, 6.5, b, "ub"), limb(k.armB.elbow, k.armB.hand, 6.5, 6, b, "fb"),
        limb(k.hip, k.chest, 14, 17, c, "to"), limb(k.chest, add(k.chest, dir(faceφ), 10), 6, 6, c, "nk"),
        <ellipse key="hd" cx={k.head[0]} cy={k.head[1]} rx={15} ry={18} transform={`rotate(${faceφ},${k.head[0]},${k.head[1]})`} fill={c} />,
        limb(k.hip, k.legF.knee, 10.5, 8, c, "tf"), limb(k.legF.knee, k.legF.foot, 8, 6, c, "sf"), limb(k.legF.foot, toe(k.legF.knee, k.legF.foot, 16), 6, 5, c, "pf"),
        limb(k.shoulder, k.armF.elbow, 8, 6.5, c, "uf"), limb(k.armF.elbow, k.armF.hand, 6.5, 6, c, "ff"),
      ];
      body = <g><defs><linearGradient id={gid} gradientUnits="userSpaceOnUse" x1={-30} y1={-200} x2={40} y2={30}>
        <stop offset="0" stopColor={mix(color, 0.35, 255)} /><stop offset="0.5" stopColor={color} /><stop offset="1" stopColor={mix(color, 0.25)} /></linearGradient></defs>
        <g style={{ filter: "drop-shadow(0 0 2px rgba(0,0,0,.8))" }}>{part(near, back)}</g>{gearEl(gear, k.head, faceφ, color, 0, "g", glasses)}</g>;
    } else if (style === "bean") {
      // muñeco redondeado: cuerpo-alubia grande, cabeza grande unida, extremidades cortas y gruesas, ojos
      const back = mix(color, 0.3);
      const top = add(k.hip, dir(k.tφ), 64);
      const limb = (a: Pt, b: Pt, w: number, c: string, key: string) => <line key={key} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={c} strokeWidth={w} strokeLinecap="round" />;
      const mid = (a: Pt, b: Pt, f: number): Pt => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      const legEnd = (lg: { knee: Pt; foot: Pt }) => mid(k.hip, lg.foot, 0.78);
      const armEnd = (am: { elbow: Pt; hand: Pt }) => mid(k.shoulder, am.hand, 0.8);
      const part = (c: string, b: string, g: number) => [
        limb(add(k.hip, dir(k.tφ), 10), legEnd(k.legB), 22 + g, b, "lb"), limb(k.shoulder, armEnd(k.armB), 18 + g, b, "ab"),
        <path key="bd" d={capsule(add(k.hip, dir(k.tφ), 6), top, 30 + g / 2, 34 + g / 2)} fill={c} />,
        limb(add(k.hip, dir(k.tφ), 10), legEnd(k.legF), 22 + g, c, "lf"), limb(k.shoulder, armEnd(k.armF), 18 + g, c, "af"),
      ];
      body = <g>{part("#0d0e12", "#0d0e12", 7)}{part(color, back, 0)}
        <path d={capsule(add(k.hip, dir(k.tφ), 6), top, 30, 34)} fill="#fff" opacity={0.12} transform="translate(-6,-4) scale(0.92)" />
        {(() => { const c = add(top, dir(faceφ + 90), 12); const e1 = add(c, dir(faceφ), 6); const e2 = add(c, dir(faceφ + 90), -14);
          return <g><ellipse cx={e1[0]} cy={e1[1]} rx={6.5} ry={9} fill="#fff" /><circle cx={e1[0] + 2} cy={e1[1]} r={3.6} fill="#111" />
            <ellipse cx={e2[0]} cy={e2[1] + 1} rx={5} ry={8} fill="#fff" /><circle cx={e2[0] + 2} cy={e2[1] + 1} r={3} fill="#111" /></g>; })()}
        {gearEl(gear, add(top, dir(k.tφ), -4), faceφ, color, 0, "g", glasses)}</g>;
    } else if (style === "cartoon") {
      // dibujo animado con ropa: cabeza con cara, camiseta, pantalón, cinturón y zapatos; sombreado plano; contorno
      const SK: Record<string, [string, string]> = { light: ["#f3cfab", "#dcaf88"], medium: ["#dfaa7c", "#c38d62"], tan: ["#c58b5c", "#a87146"], dark: ["#8a5a3a", "#6e4529"] };
      const [skin, skinB] = SK[skinTone ?? "light"] ?? SK.light;
      const wet = gear === "mask";                                 // buzo: neopreno oscuro con franja de color
      const shirt = wet ? "#1e2530" : color, shirtB = wet ? "#151a22" : mix(color, 0.3), shirtS = wet ? "#12161d" : mix(color, 0.18);
      const pants = wet ? "#1e2530" : (pantsColor ?? "#2f3746"), pantsB = wet ? "#151a22" : mix(pantsColor ?? "#2f3746", 0.3);
      const shoe = wet ? "#0f1216" : "#1a1a1a";
      const O = "#111", SWD = 3.4;
      const limb = (p: Pt, q: Pt, ra: number, rb: number, c: string, key: string) => <path key={key} d={capsule(p, q, ra, rb)} fill={c} stroke={O} strokeWidth={SWD} />;
      const shoeEl = (lg: { knee: Pt; foot: Pt }, c: string, key: string) => {
        const tp = toe(lg.knee, lg.foot, 20); return <path key={key} d={capsule(lg.foot, tp, 9, 7.5)} fill={c} stroke={O} strokeWidth={SWD} />;
      };
      const hand = (am: { elbow: Pt; hand: Pt }, c: string, key: string) => <circle key={key} cx={am.hand[0]} cy={am.hand[1]} r={8.2} fill={c} stroke={O} strokeWidth={SWD - 0.4} />;
      const mid = (p: Pt, q: Pt, f: number): Pt => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
      const R = L.head + 4;
      const hd = k.head;
      const fw = (d: number) => add(hd, dir(faceφ + 90), d);         // hacia la cara
      const up = (p: Pt, d: number) => add(p, dir(faceφ), d);
      const eye = up(fw(R * 0.42), R * 0.08), brow1 = up(fw(R * 0.25), R * 0.36), brow2 = up(fw(R * 0.62), R * 0.33);
      const nose = up(fw(R * 0.98), -R * 0.12), mouth1 = up(fw(R * 0.42), -R * 0.42), mouth2 = up(fw(R * 0.72), -R * 0.4);
      const ear = add(hd, dir(faceφ - 90), R * 0.12);
      const torsoN = dir(k.tφ + 90);
      const belt1 = add(add(k.hip, dir(k.tφ), 9), torsoN, 15), belt2 = add(add(k.hip, dir(k.tφ), 9), torsoN, -15);
      const sleeveEnd = (am: { elbow: Pt }) => mid(k.shoulder, am.elbow, 0.62);
      body = <g>
        {limb(k.hip, k.legB.knee, 12, 10.2, pantsB, "tb")}{limb(k.legB.knee, k.legB.foot, 10.2, 8.8, pantsB, "sb")}{shoeEl(k.legB, shoe, "pb")}
        {limb(k.armB.elbow, k.armB.hand, 7.6, 6.9, wet ? shirtB : skinB, "fb")}{limb(k.shoulder, k.armB.elbow, 8.8, 7.8, wet ? shirtB : skinB, "ub")}
        {limb(k.shoulder, sleeveEnd(k.armB), 10.4, 9.6, shirtB, "slb")}{hand(k.armB, skinB, "hb")}
        {limb(k.hip, k.legF.knee, 12, 10.2, pants, "tf")}
        {limb(k.hip, k.chest, 16.5, 19.5, shirt, "to")}
        <path d={capsule(add(k.hip, torsoN, -6), add(k.chest, torsoN, -8), 7, 8)} fill={shirtS} opacity={0.9} />
        {wet ? <path d={capsule(add(k.hip, dir(k.tφ), 30), add(k.chest, dir(k.tφ), -4), 4, 4)} fill={color} /> : null}
        <line x1={belt1[0]} y1={belt1[1]} x2={belt2[0]} y2={belt2[1]} stroke={wet ? "#0b0d10" : "#3a2a1c"} strokeWidth={5} strokeLinecap="round" />
        {limb(k.chest, add(k.chest, dir(faceφ), 11), 6.5, 6.5, skin, "nk")}
        <circle cx={hd[0]} cy={hd[1]} r={R} fill={skin} stroke={O} strokeWidth={SWD} />
        <ellipse cx={ear[0]} cy={ear[1] + 2} rx={4.2} ry={5.8} fill={skinB} stroke={O} strokeWidth={2.2} />
        {!wet ? <g>
          {/* expresión (26-11-2026): neutral, fear, shock, pain, relief, determined — cejas, ojos y boca cambian */}
          {(() => {
            const m = mood ?? "neutral"; const mc: Pt = mid(mouth1, mouth2, 0.5); const up2 = (p: Pt, d: number) => up(p, d);
            const bIn = m === "fear" || m === "pain" ? up2(brow1, R * 0.14) : m === "determined" ? up2(brow1, -R * 0.12) : m === "shock" ? up2(brow1, R * 0.16) : brow1;
            const bOut = m === "fear" ? up2(brow2, -R * 0.02) : m === "pain" ? up2(brow2, -R * 0.06) : m === "determined" ? up2(brow2, R * 0.06) : m === "shock" ? up2(brow2, R * 0.16) : brow2;
            const eyeEl = m === "fear" || m === "shock" ? <g><circle cx={eye[0]} cy={eye[1]} r={4.6} fill="#fff" stroke="#16110d" strokeWidth={1.4} /><circle cx={eye[0]} cy={eye[1]} r={1.7} fill="#16110d" /></g>
              : m === "pain" ? <path d={`M ${eye[0] - 3.5} ${eye[1] - 2} L ${eye[0]} ${eye[1]} L ${eye[0] - 3.5} ${eye[1] + 2}`} fill="none" stroke="#16110d" strokeWidth={2.2} strokeLinecap="round" transform={`rotate(${faceφ},${eye[0]},${eye[1]})`} />
              : m === "relief" ? <path d={`M ${eye[0] - 3.5} ${eye[1]} q 3.5 -4 7 0`} fill="none" stroke="#16110d" strokeWidth={2.2} strokeLinecap="round" transform={`rotate(${faceφ},${eye[0]},${eye[1]})`} />
              : <circle cx={eye[0]} cy={eye[1]} r={2.7} fill="#16110d" />;
            const mouthEl = m === "fear" || m === "shock" ? <ellipse cx={mc[0]} cy={mc[1]} rx={R * (m === "shock" ? 0.16 : 0.12)} ry={R * (m === "shock" ? 0.2 : 0.14)} fill="#5a2a1e" stroke="#16110d" strokeWidth={1.6} transform={`rotate(${faceφ},${mc[0]},${mc[1]})`} />
              : m === "pain" ? <path d={`M ${mouth1[0]} ${mouth1[1]} L ${mc[0] - 2} ${mc[1] - 2.5} L ${mc[0] + 2} ${mc[1] + 2.5} L ${mouth2[0]} ${mouth2[1]}`} fill="none" stroke="#6a3a2a" strokeWidth={2.3} strokeLinejoin="round" strokeLinecap="round" />
              : m === "relief" ? <path d={`M ${mouth1[0]} ${mouth1[1]} Q ${up2(mc, -R * 0.16)[0]} ${up2(mc, -R * 0.16)[1]} ${mouth2[0]} ${mouth2[1]}`} fill="none" stroke="#6a3a2a" strokeWidth={2.4} strokeLinecap="round" />
              : <line x1={mouth1[0]} y1={mouth1[1]} x2={mouth2[0]} y2={mouth2[1]} stroke="#6a3a2a" strokeWidth={m === "determined" ? 2.8 : 2.3} strokeLinecap="round" />;
            return <g>{eyeEl}<line x1={bIn[0]} y1={bIn[1]} x2={bOut[0]} y2={bOut[1]} stroke="#16110d" strokeWidth={2.6} strokeLinecap="round" />
              <path d={`M ${nose[0]} ${nose[1]} q ${R * 0.16} ${R * 0.06} ${R * 0.02} ${R * 0.22}`} fill="none" stroke={skinB} strokeWidth={2.6} strokeLinecap="round" transform={`rotate(${faceφ},${nose[0]},${nose[1]})`} />
              {mouthEl}
              {m === "fear" || m === "pain" ? <path d={`M ${up2(fw(R * 0.05), R * 0.45)[0]} ${up2(fw(R * 0.05), R * 0.45)[1]} q 2.5 4 0 6 q -2.5 -2 0 -6 Z`} fill="#9fd8ff" stroke="#16110d" strokeWidth={0.8} /> : null}</g>;
          })()}
        </g> : null}
        {gearEl(gear === undefined ? "hair" : gear, hd, faceφ, color, 0, "g", glasses)}
        {limb(k.legF.knee, k.legF.foot, 10.2, 8.8, pants, "sf")}{shoeEl(k.legF, shoe, "pf")}
        {limb(k.armF.elbow, k.armF.hand, 7.6, 6.9, wet ? shirt : skin, "ff")}{limb(k.shoulder, k.armF.elbow, 8.8, 7.8, wet ? shirt : skin, "uf")}
        {limb(k.shoulder, sleeveEnd(k.armF), 10.4, 9.6, shirt, "slf")}{hand(k.armF, wet ? "#1e2530" : skin, "hf")}
      </g>;
    } else {
      // stick: monigote clásico de trazo grueso con contorno y cabeza en anillo
      const ln = (a: Pt, b: Pt, w: number, c: string, key: string) => <line key={key} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={c} strokeWidth={w} strokeLinecap="round" />;
      const all = (c: string, w: number, ring: number) => [
        ln(k.hip, k.legB.knee, w, c, "a"), ln(k.legB.knee, k.legB.foot, w, c, "b"), ln(k.shoulder, k.armB.elbow, w, c, "c"), ln(k.armB.elbow, k.armB.hand, w, c, "d"),
        ln(k.hip, add(k.chest, dir(k.tφ), 4), w, c, "e"),
        ln(k.hip, k.legF.knee, w, c, "f"), ln(k.legF.knee, k.legF.foot, w, c, "g"), ln(k.shoulder, k.armF.elbow, w, c, "h"), ln(k.armF.elbow, k.armF.hand, w, c, "i"),
        <circle key="hd" cx={k.head[0]} cy={k.head[1]} r={L.head + 2} fill="none" stroke={c} strokeWidth={ring} />,
      ];
      body = <g>{all("#0b0c0f", 17, 15)}{all(color, 10, 8)}<circle cx={k.head[0]} cy={k.head[1]} r={L.head - 3} fill={mix(color, 0.55, 255)} opacity={0.35} />
        {/* el anillo de la cabeza del monigote es más grueso: el accesorio se agranda para asomar por encima del trazo */}
        <g transform={`translate(${k.head[0]},${k.head[1]}) scale(1.5) translate(${-k.head[0]},${-k.head[1]})`}>{gearEl(gear, k.head, faceφ, color, 0, "g", glasses)}</g></g>;
    }
    return (
      <g transform={`scale(${facing * scale},${scale})`}>
        {shadow && pose.anchor === "ground" ? <ellipse cx={0} cy={-1} rx={pose.body > 45 ? 70 : 40} ry={7} fill="#000" opacity={0.32} /> : null}
        <g transform={`translate(${ox},${oy})`}>{lampEl}{tankEl}{body}</g>
      </g>
    );
  };
