/** LO QUE SE VE EN CADA CAÍDA además del cuerpo (28-12-2026; Spills.ts): el polvo que levanta cada golpe, la onda en el suelo, la grieta del que cae de lo alto y las estrellas que le dan vueltas mientras está atontado.
 *  Cuelga del propio personaje, así que lo lleva cualquiera —el protagonista, el de al lado y quien actúa en un plano puesto a mano— y va con sus golpes, no con el principio del plano. Antes solo lo tenía el protagonista,
 *  salía siempre a los 0,38 s y donde había tenido los pies. Todo es función del tiempo. */
import * as THREE from "three";
import { puff, puffScale } from "./FxShapes";
import { buildThing, moveThing } from "./SlipThings";
import { hitAt, hitsOf, PLOP_AT, spillFrame, spillKind, spillSide, spillPhase, spillSpot, type SpillWho } from "./Spills";

type Fx = { g: THREE.Group; things: Record<string, THREE.Group>; dust: THREE.Mesh[]; ring: THREE.Mesh; crack: THREE.Mesh; stars: THREE.Group };
const FX = new WeakMap<THREE.Object3D, Fx>(), rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }, PER = 6, HITS = 4;
const flat = (m: THREE.Mesh) => { m.rotation.x = -Math.PI / 2; m.castShadow = m.receiveShadow = false; m.userData.air = true; m.userData.noInk = true; return m; };
function starGeo(): THREE.BufferGeometry { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.045 : 0.1; if (i) s.lineTo(Math.cos(a) * r, -Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, -Math.sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: false }); }
function crackTex(): THREE.CanvasTexture {
  const cv = document.createElement("canvas"); cv.width = cv.height = 256; const c = cv.getContext("2d")!; c.strokeStyle = "rgba(25,18,14,0.85)"; c.lineCap = "round";
  for (let i = 0; i < 9; i++) { let x = 128, y = 128, a = (i / 9) * Math.PI * 2 + rnd(i) * 0.5; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 5; j++) { a += (rnd(i * 7 + j) - 0.5) * 0.9; x += Math.cos(a) * 22; y += Math.sin(a) * 22; c.lineTo(x, y); c.lineWidth = 7 - j; } c.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function build(root: THREE.Object3D): Fx {
  const g = new THREE.Group(); Object.assign(g.userData, { addon: true, spillFx: true, keep: true /* solo se ven un momento: que no las quite quien limpia lo que no usa (Toon3D.setActor) */, air: true, noInk: true }); root.add(g);
  const dust = Array.from({ length: PER * HITS }, (_, i) => puff(g, i, 0.5, 0xe9dfcd, 0.42)), ghost = (o: object) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, ...o });
  const ring = flat(new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 40), ghost({ color: 0xffffff }))), crack = flat(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ghost({ map: crackTex(), polygonOffset: true, polygonOffsetFactor: -2 }))); g.add(ring, crack);
  const stars = new THREE.Group(), geo = starGeo(), m = new THREE.MeshToonMaterial({ color: 0xffd23a, emissive: 0xffd23a, emissiveIntensity: 0.5 }); for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(geo, m); s.userData.air = true; stars.add(s); } g.add(stars);
  const fx = { g, things: {}, dust, ring, crack, stars }; FX.set(root, fx); return fx;
}
const Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
/** `head`: la coronilla, en el mundo. `yaw`: hacia dónde está vuelta la caída respecto al personaje (planos puestos a mano). */
export function spillFx(root: THREE.Object3D, p: SpillWho, t: number, head: THREE.Vector3 | null, yaw = 0) {
  const flop = p.pose === "lie" && root.userData.plop !== undefined, kind = spillKind(p) ?? (flop ? "plank" : undefined); const soon = !kind && p.thing && p.thingAt && p.pose === "run"; /* corre hacia lo que va a pisar: ya se ve ahí */ if (!kind && !soon && !FX.has(root)) return; const fx = FX.get(root) ?? build(root); fx.g.visible = !!kind || !!soon; if (!kind && !soon) return;
  const hits: [number, number][] = flop ? [[PLOP_AT, 0.7]] : hitsOf(p), x0 = flop ? root.userData.plop as number : spillSpot(p); fx.g.rotation.y = yaw; { const z = flop ? (root.userData.plopZ as number | undefined) ?? 0 : (root.userData.spillZ as number | undefined) ?? 0; fx.g.position.set(Math.sin(yaw) * z, 0, Math.cos(yaw) * z); } const seed = Math.round(((p.fx ?? 0.5) * 97) % 13);
  for (const n in fx.things) fx.things[n].visible = false;
  if (p.thing && !flop) {   // con lo que se resbala o tropieza
    const th = (fx.things[p.thing] ??= (() => { const q = buildThing(p.thing!); fx.g.add(q); return q; })()), trip = kind === "trip", sd = spillSide(p); let x = trip ? 0.2 * sd : 0, z = trip ? -0.16 : 0.05;
    if (p.thingAt) { fx.g.updateWorldMatrix(true, false); fx.g.worldToLocal(P.set(p.thingAt[0], 0, p.thingAt[1])); x += P.x + (soon || trip ? 0 : sd * 1.1 * (1 - Math.exp(-p.bt * 4.5))) /* él también patina: que vaya por delante */; z += P.z; } moveThing(th, p.thing, soon ? -1 : spillFrame(p) - 1, sd, x, z, trip); }
  if (!kind && !flop) { fx.dust.forEach((m) => { m.visible = false; }); fx.ring.visible = fx.crack.visible = fx.stars.visible = false; return; }
  if (kind === "slide") fx.dust.forEach((m, i) => {   // el reguero que va dejando
    const u = (((p.bt * 2.6 + i / 9) % 1) + 1) % 1, s = 0.3 * (0.7 + 0.6 * rnd(seed + i)) * puffScale(u) * Math.min(1, p.bt * 5); m.visible = i < 9 && s > 0.02; m.position.set(-spillSide(p) * (0.5 + (p.heading !== undefined ? 2.2 : 0.5) * u), 0.08 + 0.12 * u, 0.3 - 0.5 * rnd(i)); m.scale.setScalar(Math.max(0.001, s)); });
  else fx.dust.forEach((m, i) => {   // salen de debajo del cuerpo hacia los lados, se frenan y se deshacen
    const h = hits[Math.floor(i / PER)]; m.visible = false; if (!h) return; const j = i % PER, [at, w] = h, u = (p.bt - at) / (0.5 + 0.2 * w), v = (u - 0.05 * Math.floor(j / 2)) / 0.85, side = j % 2 ? 1 : -1, r = rnd(seed + i), s = (0.24 + 0.24 * w) * (0.7 + 0.5 * r) * puffScale(v); if (s < 0.02) return;
    const k = 1 - Math.pow(1 - Math.max(0, Math.min(1, v)), 3); m.visible = true; m.position.set(x0 + side * (0.42 + 0.2 * Math.floor(j / 2) + (0.3 + 0.55 * w) * k * (0.6 + 0.5 * r)), 0.08 + 0.16 * w * k + 0.08 * Math.floor(j / 2) * k, 0.34 - 0.3 * Math.floor(j / 2)); m.rotation.z = side * 0.3 * (r - 0.5); m.scale.setScalar(s); });
  const big = flop ? 9 : p.bt - hitAt(p), R = big / 0.3; fx.ring.visible = R >= 0 && R < 1; if (fx.ring.visible) { fx.ring.position.set(x0, 0.02, 0); fx.ring.scale.setScalar(0.4 + 1.9 * R); (fx.ring.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - R); }
  fx.crack.visible = kind === "splat" && big >= 0; if (fx.crack.visible) { fx.crack.position.set(x0, 0.012, 0); fx.crack.scale.setScalar(Math.min(1, 0.3 + big / 0.08)); }
  const ph = flop ? null : spillPhase(p), on = big > 0.16 && (ph === "hit" || ph === "dazed" || ph === "after") && kind !== "close" && kind !== "slide", left = 2.2 - big, z = on ? Math.min(1, (big - 0.16) / 0.16) * Math.min(1, Math.max(0, left / 0.25)) : 0; fx.stars.visible = z > 0.02 && !!head;
  if (fx.stars.visible && head) { fx.g.updateWorldMatrix(true, false); fx.g.getWorldQuaternion(Q); fx.g.getWorldScale(S); fx.stars.quaternion.copy(Q.invert()); fx.stars.position.copy(fx.g.worldToLocal(P.copy(head).add(new THREE.Vector3(0, 0.12 * S.y, 0)))); fx.stars.scale.setScalar(z);   // derechas en la pantalla aunque él esté tumbado
    fx.stars.children.forEach((s, i) => { const a = t * 5.5 + (i * Math.PI * 2) / 5; s.position.set(Math.cos(a) * 0.4, 0.05 * Math.sin(a * 2), Math.sin(a) * 0.3); s.rotation.set(0, 0.5 * Math.sin(a), 0.3 * Math.sin(a * 1.3)); }); }
}
