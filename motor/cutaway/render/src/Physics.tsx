// Física 2D real (Matter.js) para escombros, rocas y restos: caen, rebotan, ruedan por la ladera y se amontonan.
// Determinista: la simulación se recalcula igual en cualquier fotograma (semilla fija) y se guarda en caché por escena.
import React from "react";
import Matter from "matter-js";
import { Pt } from "./types";
import { rand } from "./util";

export interface DebrisSpec {
  at: Pt;              // centro de aparición (fracción del mundo)
  start: number;       // segundo de la escena en que empiezan a caer
  count: number;       // cuántos trozos
  size: number;        // escala de los trozos
  burst: boolean;      // salen disparados (explosión) en vez de soltarse
  spread: number;      // radio de aparición (fracción del ancho)
  material: string;
}

const STEP_MS = 1000 / 60;
const MAX_STEPS = 60 * 14;
type Snap = { x: number; y: number; a: number }[];
const cache = new Map<string, { shapes: Pt[][]; snaps: Snap[] }>();

function simulate(key: string, d: DebrisSpec, statics: Pt[][], W: number, H: number, seed: number) {
  const hit = cache.get(key);
  if (hit) return hit;
  (Matter.Common as unknown as { _seed: number })._seed = seed;
  const engine = Matter.Engine.create({ gravity: { x: 0, y: 1.4, scale: 0.001 }, positionIterations: 8, velocityIterations: 6 });
  const ground: Matter.Body[] = [];
  for (const line of statics) {
    for (let i = 1; i < line.length; i++) {
      let [a, b] = [line[i - 1], line[i]];
      if (b[0] < a[0]) [a, b] = [b, a];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 1) continue;
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const th = 60;   // grosor: la cara superior coincide con la línea dibujada
      const cx = (a[0] + b[0]) / 2 - Math.sin(ang) * th / 2, cy = (a[1] + b[1]) / 2 + Math.cos(ang) * th / 2;
      ground.push(Matter.Bodies.rectangle(cx, cy, len + 6, th, { isStatic: true, angle: ang, friction: 0.9 }));
    }
  }
  ground.push(Matter.Bodies.rectangle(W / 2, H + 60, W * 4, 100, { isStatic: true }));
  const shapes: Pt[][] = [];
  const bodies: Matter.Body[] = [];
  const cx = d.at[0] * W, cy = d.at[1] * H, R = d.spread * W;
  for (let i = 0; i < d.count; i++) {
    const r = (14 + rand(seed + i * 3) * 26) * d.size;
    const sides = 4 + Math.floor(rand(seed + i * 5) * 4);
    const verts: Pt[] = [...Array(sides)].map((_, k) => {
      const t = (k / sides) * Math.PI * 2 + rand(seed + i * 7 + k) * 0.5;
      const rr = r * (0.7 + rand(seed + i * 11 + k) * 0.45);
      return [Math.cos(t) * rr, Math.sin(t) * rr];
    });
    const x = cx + (rand(seed + i * 13) - 0.5) * 2 * R, y = cy + (rand(seed + i * 17) - 0.5) * R * 0.6;
    const body = Matter.Bodies.fromVertices(x, y, [verts.map(([vx, vy]) => ({ x: vx, y: vy }))], { friction: 0.8, restitution: 0.18, density: 0.003 });
    if (d.burst) {
      const ang = -Math.PI / 2 + (rand(seed + i * 19) - 0.5) * 2.4;
      const sp = 9 + rand(seed + i * 23) * 10;
      Matter.Body.setVelocity(body, { x: Math.cos(ang) * sp, y: Math.sin(ang) * sp });
      Matter.Body.setAngularVelocity(body, (rand(seed + i * 29) - 0.5) * 0.5);
    } else {
      Matter.Body.setAngularVelocity(body, (rand(seed + i * 29) - 0.5) * 0.08);
    }
    // forma real tras la descomposición, relativa al centro de masas
    shapes.push(body.vertices.map((v) => [v.x - body.position.x, v.y - body.position.y] as Pt));
    bodies.push(body);
  }
  Matter.Composite.add(engine.world, [...ground, ...bodies]);
  const snaps: Snap[] = [bodies.map((b) => ({ x: b.position.x, y: b.position.y, a: b.angle }))];
  for (let s = 0; s < MAX_STEPS; s++) {
    Matter.Engine.update(engine, STEP_MS);
    snaps.push(bodies.map((b) => ({ x: b.position.x, y: b.position.y, a: b.angle })));
  }
  const res = { shapes, snaps };
  cache.set(key, res);
  return res;
}

export const Debris: React.FC<{ d: DebrisSpec; statics: Pt[][]; t: number; W: number; H: number; fillFor: (m: string) => string; seed: number; uid: string }> =
  ({ d, statics, t, W, H, fillFor, seed, uid }) => {
    if (t < d.start) return null;
    const key = `${uid}|${seed}|${JSON.stringify(d)}|${W}x${H}|${JSON.stringify(statics)}`;
    const { shapes, snaps } = simulate(key, d, statics, W, H, seed);
    const step = Math.min(snaps.length - 1, Math.floor((t - d.start) * 1000 / STEP_MS));
    const snap = snaps[step];
    return <g>{shapes.map((sh, i) => {
      const p = snap[i];
      const pts = sh.map(([x, y]) => `${(x * Math.cos(p.a) - y * Math.sin(p.a) + p.x).toFixed(1)},${(x * Math.sin(p.a) + y * Math.cos(p.a) + p.y).toFixed(1)}`).join(" ");
      return <polygon key={i} points={pts} fill={fillFor(d.material)} stroke="#121418" strokeWidth={4} strokeLinejoin="round" />;
    })}</g>;
  };
