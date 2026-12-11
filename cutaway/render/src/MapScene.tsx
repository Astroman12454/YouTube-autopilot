import React, { useMemo } from "react";
import { geoGraticule10, geoMercator, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import { evolvePath, getLength, getPointAtLength, getTangentAtLength } from "@remotion/paths";
import countries50 from "world-atlas/countries-50m.json";
import { MapVisual } from "./types";
import { EASE, clamp, lerp, rand } from "./util";
import { Vehicle } from "./Vehicles";

const SW = 1080, SH = 1920;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const COUNTRIES = (feature(countries50 as any, (countries50 as any).objects.countries) as any).features as any[];

export const MapScene: React.FC<{ v: MapVisual; t: number; dur: number }> = ({ v, t, dur }) => {
  const u = clamp(t / Math.max(0.01, dur));
  const proj = useMemo(() => {
    let bbox = v.bbox;
    if (!bbox && v.center) { const s = 40 / (v.zoom ?? 1); bbox = [v.center[0] - s, v.center[1] - s * 0.8, v.center[0] + s, v.center[1] + s * 0.8]; }
    if (!bbox) bbox = [-170, -58, 190, 80];
    return geoMercator().fitExtent([[70, 420], [SW - 70, SH - 520]], { type: "MultiPoint", coordinates: [[bbox[0], bbox[1]], [bbox[2], bbox[3]]] } as never);
  }, [v.bbox, v.center, v.zoom]);
  const path = geoPath(proj);
  const hl = new Set((v.highlight ?? []).map((s) => s.toLowerCase()));
  const routeD = v.route ? path({ type: "LineString", coordinates: v.route.coords } as never) ?? "" : "";
  const prog = EASE.inOut(clamp((t - 0.3) / Math.max(0.5, dur * 0.75)));
  // cámara: empieza lejos (vista amplia) y se acerca al foco (primer punto o centro), luego deriva despacio
  const focusLL = v.points?.[0] ? [v.points[0].lon, v.points[0].lat] as [number, number] : null;
  const focus = (focusLL && proj(focusLL)) || [SW / 2, SH / 2];
  const approach = EASE.inOut(clamp(t / Math.max(1, dur * 0.55)));
  const zoomIn = v.zoom_in === false ? 1 : 0.38 + 0.62 * approach;
  const push = zoomIn * (1 + 0.07 * EASE.inOut(u));
  let tip: { x: number; y: number; a: number } | null = null;
  if (routeD && v.route?.vehicle) {
    const L = getLength(routeD); const at = Math.max(0.01, L * prog);
    const p = getPointAtLength(routeD, at); const tg = getTangentAtLength(routeD, at);
    if (p && tg) tip = { x: p.x, y: p.y, a: Math.atan2(tg.y, tg.x) * 180 / Math.PI };
  }
  return (
    <svg width={SW} height={SH} style={{ position: "absolute", inset: 0 }}>
      <defs><radialGradient id="ocean" cx="0.5" cy="0.45" r="0.8"><stop offset="0" stopColor="#14304a" /><stop offset="1" stopColor="#060d16" /></radialGradient></defs>
      <rect width={SW} height={SH} fill="url(#ocean)" />
      <g transform={`translate(${focus[0]},${focus[1]}) scale(${push}) translate(${-focus[0]},${-focus[1]})`}>
        {[...Array(140)].map((_, i) => {   // oleaje del océano: textura viva que se desplaza (el mapa nunca está quieto)
          const x = ((rand(i) * SW * 1.3 + t * (30 + rand(i + 3) * 40)) % (SW * 1.3)) - SW * 0.15; const y = rand(i + 50) * SH;
          return <path key={`w${i}`} d={`M ${x} ${y} q 24 -16 48 0 q 24 16 48 0`} fill="none" stroke="#4f86b0" strokeWidth={6} strokeLinecap="round" opacity={0.35 + 0.25 * Math.sin(t * 2 + i)} />;
        })}
        <path d={path(geoGraticule10()) ?? ""} fill="none" stroke="#2a4a66" strokeWidth={1.2} opacity={0.5} />
        {COUNTRIES.map((f, i) => {
          const on = hl.has(String(f.properties?.name ?? "").toLowerCase());
          return <path key={i} d={path(f) ?? ""} fill={on ? "#c8402e" : "#2e3a46"} fillOpacity={on ? 0.82 + 0.18 * Math.sin(t * 3) : 1} stroke={on ? "#ffb4a0" : "#5d6f80"} strokeWidth={(on ? 2.5 : 1) / push} />;
        })}
        {routeD ? <path d={routeD} fill="none" stroke={v.route?.color ?? "#ffd23a"} strokeWidth={7} strokeLinecap="round"
          strokeDasharray={v.route?.dashed ? "18 14" : undefined} {...(v.route?.dashed ? {} : evolvePath(prog, routeD))} /> : null}
        {tip ? <g transform={Math.abs(tip.a) > 90   // hacia la izquierda: se refleja en vez de girar 180° (si no, el barco o avión va boca abajo)
          ? `translate(${tip.x},${tip.y}) rotate(${tip.a > 0 ? tip.a - 180 : tip.a + 180}) scale(-0.11,0.11)` : `translate(${tip.x},${tip.y}) rotate(${tip.a}) scale(0.11)`}><Vehicle v={{ type: v.route!.vehicle!, x: 0, y: 0 }} t={t} lit={false} /></g> : null}
        {(v.points ?? []).map((p, i) => {
          const xy = proj([p.lon, p.lat]); if (!xy) return null;
          const t0 = (v.zoom_in === false ? 0.2 : dur * 0.3) + i * 0.4;          // cae cuando la cámara ya se acerca
          const l = clamp((t - t0) / 0.45);
          if (l <= 0) return null;
          const drop = (1 - EASE.out(l)) * -90 + Math.sin(l * Math.PI) * 6;  // caída con pequeño rebote
          const c = p.color ?? "#ff3b30";
          const z = 1 / push;                                                   // tamaño constante en pantalla
          const live = t - t0;
          return <g key={i} transform={`translate(${xy[0]},${xy[1]}) scale(${z})`}>
            {p.pulse !== false ? [0, 1, 2].map((k) => { const r = ((live * 0.7 + k / 3) % 1); return <circle key={k} cx={0} cy={0} r={16 + r * 110} fill="none" stroke={c} strokeWidth={5 * (1 - r)} opacity={(1 - r) * l} />; }) : null}
            {p.pulse !== false ? [...Array(12)].map((_, k) => { const a = (k / 12) * Math.PI * 2 + live * 0.3; const r = ((live * 0.55 + (k % 4) / 4) % 1);
              return <circle key={`d${k}`} cx={Math.cos(a) * (20 + r * 140)} cy={Math.sin(a) * (20 + r * 140)} r={5 * (1 - r) + 1.5} fill={c} opacity={(1 - r) * l} />; }) : null}
            <ellipse cx={0} cy={4} rx={16 * l} ry={6 * l} fill="#000" opacity={0.35} />
            <g transform={`translate(0,${drop})`}>
              <path d="M 0 0 C -6 -12 -22 -26 -22 -42 A 22 22 0 1 1 22 -42 C 22 -26 6 -12 0 0 Z" fill={c} stroke="#fff" strokeWidth={4} />
              <circle cx={0} cy={-42} r={8} fill="#fff" />
            </g>
            {p.label ? <text x={0} y={-80} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={44} fill="#fff" stroke="#000" strokeWidth={10} paintOrder="stroke"
              opacity={clamp((t - t0 - 0.25) / 0.3)}>{p.label.toUpperCase()}</text> : null}
          </g>;
        })}
      </g>
      {v.title ? <text x={SW / 2} y={330} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={60} fill="#fff" stroke="#000" strokeWidth={12} paintOrder="stroke">{v.title.toUpperCase()}</text> : null}
    </svg>
  );
};
