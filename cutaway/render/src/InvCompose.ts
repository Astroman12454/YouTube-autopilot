// Escenarios desde datos (2-12-2026): cada entrada de scenarios/*.json es un sitio distinto (suelo, paredes o exterior,
// piezas de InvProps, gente, luces y cámara). Norma de Luis: 50 sitios distintos por formato, no colores cambiados.
import * as THREE from "three";
import { InvSky, Kit, M, Det, LocVar, BuildOut, skyBg, sunLights, motes } from "./invkit";
import { PROPS, O } from "./InvProps";
import type { Flags } from "./InvAir";
import AIR from "./scenarios/air.json";
import SEA from "./scenarios/sea.json";
import LAND from "./scenarios/land.json";
import CITY from "./scenarios/city.json";

type N6 = [number, number, number, number, number, number];
export interface Spec {
  id: string; fams: string[]; name: string; related?: string[];
  env: { t: "room" | "outdoor" | "sea" | "void"; floor?: string; wall?: string; w?: number; d?: number; h?: number; ceil?: boolean; sides?: boolean;
    win?: [number, number, number, number]; ground?: string; water?: string; bg?: string; fog?: [number, number]; amb?: number; sun?: boolean; tint?: string };
  items?: [string, number, number, number, number?, number?, O?][];
  people?: [number, number, number, O?][];
  cam: N6; details: N6[]; pull?: number; bounds?: { x: [number, number]; y: [number, number] }; alarm?: [number, number, number];
}
export const SPECS: Spec[] = [...(AIR as unknown as Spec[]), ...(SEA as unknown as Spec[]), ...(LAND as unknown as Spec[]), ...(CITY as unknown as Spec[])];

const col = (s?: string | number, d = 0x888888) => (typeof s === "number" ? s : s ? parseInt(s.replace("#", ""), 16) : d);
const COLOR_KEYS = ["c", "c2", "band", "fc", "lights", "shirt", "pants", "hair", "cap", "skin", "backpack", "gloves", "helmet"];
const fixColors = (o: O = {}) => { const r: O = { ...o }; for (const kk of COLOR_KEYS) if (typeof r[kk] === "string" && r[kk].startsWith("#")) r[kk] = col(r[kk]); return r; };

export function compose(spec: Spec, k: Kit, sky: InvSky, p: Flags, _v: LocVar): BuildOut {
  const s = k.s, e = spec.env;
  const ups: ((t: number) => void)[] = [];
  if (e.t === "room") {
    const w = e.w ?? 10, d = e.d ?? 10, h = e.h ?? 3.2;
    s.background = new THREE.Color(col(e.bg, 0x07090e)); s.fog = new THREE.Fog(s.background as THREE.Color, e.fog?.[0] ?? 10, e.fog?.[1] ?? 26);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M(col(e.floor, 0x3a3a3e))); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; k.add(f);
    k.box(w, h, 0.2, M(col(e.wall, 0x2a2e36)), 0, h / 2, -d / 2);
    if (e.sides !== false) for (const sx of [-1, 1]) k.box(0.2, h, d, M(col(e.wall, 0x2a2e36)), sx * w / 2, h / 2, 0);
    if (e.ceil) k.box(w, 0.15, d, M(col(e.wall, 0x2a2e36)), 0, h, 0);
    if (e.win) k.window(sky, e.win[0], e.win[1], -d / 2, e.win[2], e.win[3], sky !== "day");
    s.add(new THREE.HemisphereLight(0xdde6f2, 0x1a1814, (e.amb ?? 0.55) + 0.25));
  } else if (e.t === "outdoor" || e.t === "sea") {
    skyBg(k, sky, e.fog?.[0] ?? 22, e.fog?.[1] ?? 110);
    if (e.t === "outdoor") { const g = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), M(col(e.ground, 0x55633f))); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; k.add(g); }
    else { const gg = new THREE.Group(); k.add(gg); const u = PROPS.water(k, gg, { w: 160, d: 160, c: col(e.water, sky === "day" ? 0x2a6a8a : 0x0f2a44), amp: 0.18 }); if (u) ups.push(u); }
    if (e.sun !== false) sunLights(k, sky);
    if (sky === "night" || sky === "storm") { s.add(new THREE.HemisphereLight(0x8aa0d0, 0x202428, 0.9)); const moon = new THREE.DirectionalLight(0xaabcff, 1.3); moon.position.set(6, 10, 10); s.add(moon); }   // de noche se tiene que ver el sitio
  } else {
    s.background = new THREE.Color(col(e.bg, 0x05070c)); s.fog = new THREE.Fog(s.background as THREE.Color, e.fog?.[0] ?? 12, e.fog?.[1] ?? 40);
    s.add(new THREE.HemisphereLight(0xdde6f2, 0x101010, e.amb ?? 0.5));
  }
  for (const [name, x, y, z, ry = 0, sc = 1, o] of spec.items ?? []) {
    const fn = PROPS[name]; if (!fn) continue;
    const g = new THREE.Group(); k.add(g); const u = fn(k, g, fixColors(o)); if (u) ups.push(u);
    g.position.set(x, y, z); g.rotation.set(o?.rx ?? 0, ry, o?.rz ?? 0); g.scale.setScalar(sc);
  }
  for (const [x, z, ry, o0] of spec.people ?? []) {
    const o = fixColors(o0);
    const pr = k.person({ x, z, ry, y: o.y, shirt: o.shirt ?? 0x2b3a55, pants: o.pants, hair: o.hair, seated: o.seated, headset: o.headset, hardhat: o.hardhat, cap: o.cap, face: o.face ?? true,
      pose: o.pose, mood: o.mood, backpack: o.backpack, harness: o.harness, gloves: o.gloves, headlamp: o.headlamp, hairStyle: o.hairStyle, helmet: o.helmet, sling: o.sling, trappedArm: o.trappedArm });
    if (o.s) pr.scale.setScalar(o.s);
  }
  if (e.tint) { const l = new THREE.PointLight(col(e.tint), 6, 14, 1.5); l.position.set(spec.cam[3], spec.cam[4] + 2, spec.cam[5] + 2); s.add(l); }
  const red = new THREE.PointLight(0xff3b30, 0, 9, 1.5); red.userData.keep = true; const a = spec.alarm ?? [spec.cam[3], spec.cam[4] + 1.5, spec.cam[5] + 1.5]; red.position.set(a[0], a[1], a[2]); s.add(red);
  // sitios sin nada animado (exterior liso, de lejos): polvo en suspensión para que el plano nunca quede quieto (QA «tramo quieto», Ralston 2-12-2026)
  if (!ups.length) { const L0 = new THREE.Vector3(spec.cam[3], spec.cam[4], spec.cam[5]); const C0 = new THREE.Vector3(spec.cam[0], spec.cam[1], spec.cam[2]);
    const mid = L0.clone().lerp(C0, 0.4); const span = Math.max(4, C0.distanceTo(L0));
    ups.push(motes(k, mid, new THREE.Vector3(span, span * 0.5, span), e.t === "room" ? 0xe8e0d0 : 0xd8c8a8)); }
  // cámara un poco más atrás que la escrita (las personas miden ~2 m: de cerca tapan el plano) y luz de relleno desde la cámara
  const pull = spec.pull ?? 1.3; const c0 = spec.cam;
  const c: N6 = [c0[3] + (c0[0] - c0[3]) * pull, c0[4] + (c0[1] - c0[4]) * pull, c0[5] + (c0[2] - c0[5]) * pull, c0[3], c0[4], c0[5]];
  const fill = new THREE.PointLight(0xe8eeff, e.t === "room" || e.t === "void" ? 5 : 2, 30, 1.2); fill.position.set(c[0], c[1] + 1, c[2]); s.add(fill);
  const area = e.t === "room" ? [new THREE.Vector3(0, (e.h ?? 3.2) / 2, 0), new THREE.Vector3(e.w ?? 10, e.h ?? 3.2, e.d ?? 10)] : [new THREE.Vector3(c[3], c[4] + 4, c[5]), new THREE.Vector3(30, 12, 30)];
  return { pos: new THREE.Vector3(c[0], c[1], c[2]), look: new THREE.Vector3(c[3], c[4], c[5]), details: spec.details as Det[], bounds: spec.bounds, area: area as [THREE.Vector3, THREE.Vector3],
    update: (t) => { ups.forEach((u) => u(t)); red.intensity = p.alert ? 2.5 + 2.5 * Math.max(0, Math.sin(t * 7)) : 0; } };
}

export const SPEC_BUILDERS: Record<string, (k: Kit, sky: InvSky, p: Flags, v: LocVar) => BuildOut> =
  Object.fromEntries(SPECS.map((sp) => [sp.id, (k: Kit, sky: InvSky, p: Flags, v: LocVar) => compose(sp, k, sky, p, v)]));
