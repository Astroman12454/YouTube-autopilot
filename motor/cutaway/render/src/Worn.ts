/** LO QUE VA EN EL PECHO, EN EL PECHO (31-12-2026, vistos el «HI, I'M TYLER» de la furgoneta, media chapa en el aire al girarse él, y las pegatinas doradas de los que brincan, quietas mientras ellos subían y bajaban). La pegatina, la chapa
 *  o la banda son piezas sueltas que el sitio pone delante de alguien, en metros del mundo; él se mueve y ellas no. Aquí se cosen a su ropa: a la altura y del lado que decía el sitio, tocando la tela y con su misma vuelta. */
import * as THREE from "three";
import { actorIn } from "./Footing";

type O3 = THREE.Object3D;
export const CHEST = /^(chest_sticker|good_sticker|name_tag|name_sticker|gold_sticker|sash_on)$/;   // la tarjeta que cuelga del cuello (`id_badge`) va por delante de los brazos: esa, donde la ponga el sitio
const RAY = new THREE.Raycaster();
/** `scene` ya montada y con la gente en su primer gesto. Devuelve quién lleva qué. Con `"loose": true` en la pieza, se queda donde está. */
export function pinChest(scene: O3): string[] {
  const out: string[] = [], who = scene.children.filter((g) => g.userData.pieza === "actor" && g.visible).map((g) => ({ g, r: actorIn(g) })).filter((q) => q.r?.userData.rig?.torso) as { g: O3; r: O3 }[]; if (!who.length) return out; const P = new THREE.Vector3(), Q = new THREE.Vector3(), E = new THREE.Vector3(); let eye: O3 | null = null; scene.traverse((o) => { if (!eye && o.userData.plano) eye = o; }); if (eye) (eye as O3).getWorldPosition(E);
  for (const g of [...scene.children]) { if (!CHEST.test(String(g.userData.pieza ?? "")) || g.userData.suelto) continue; g.updateWorldMatrix(true, true); g.getWorldPosition(P);
    if (eye && Number((eye as O3).userData.dist ?? 6) < 2.2 && Math.hypot(P.x - E.x, P.y - E.y) < 0.35) continue;   // un primerísimo plano de la chapa: el plano está hecho para ella, donde está
    // de quién es: el que tiene el pecho más cerca (en sus medidas: el muñeco sin escala mide 2,4 y tiene el pecho hacia 1,3)
    let best = 0.75, me: O3 | null = null; for (const { r } of who) { r.getWorldPosition(Q); const s = r.getWorldScale(new THREE.Vector3()).x, up = (P.y - Q.y) / s, d = Math.hypot(P.x - Q.x, P.z - Q.z) / s; if (up > 0.72 && up < 1.6 && d < best) { best = d; me = r; } } if (!me) continue;
    const rig = me.userData.rig as { body: O3; torso: O3; head: O3; LA?: unknown; RA?: unknown }, at = me.worldToLocal(P.clone()), x0 = Math.max(-0.2, Math.min(0.2, at.x)), s = me.getWorldScale(new THREE.Vector3()).x, arms = [rig.LA, rig.RA].map((a) => (a as { sh?: O3 } | undefined)?.sh).filter(Boolean) as O3[], cloth: O3[] = [];
    const walk = (o: O3) => { if (!o.visible || o === rig.head || arms.includes(o) || o.userData.outline) return; if ((o as THREE.Mesh).isMesh) cloth.push(o); o.children.forEach(walk); }; walk(rig.torso); rig.body.updateWorldMatrix(true, true);
    // la tela, de frente a él; y entera sobre ella: una chapa ancha va más al centro, no medio fuera del costado
    const back = new THREE.Vector3(0, 0, -1).transformDirection(rig.body.matrixWorld), ray = (u: number, y: number) => { RAY.set(rig.body.localToWorld(new THREE.Vector3(u, y, 1)), back); RAY.near = 0; RAY.far = 1.4 * s; return RAY.intersectObjects(cloth, false)[0]; };
    const half = /sash/.test(String(g.userData.pieza)) ? 0 : (0.42 * new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()).x) / s, fits = (u: number) => { const c = ray(u, at.y - 0.15); return !!c && [-half, half].every((d) => { const e = ray(u + d, at.y - 0.15); return !!e && Math.abs(e.distance - c.distance) < 0.04 * s; }); };
    let x = x0; for (let i = 0; i < 9 && Math.abs(x) > 0.004 && !fits(x); i++) x = Math.sign(x0) * Math.max(0, Math.abs(x) - 0.02);
    // y por debajo de la barba, que con la chapa ya en el pecho la tapaba: lo más bajo en que, de frente, lo primero que se toca es la cabeza
    const face: O3[] = [], heads = (o: O3) => { if (!o.visible || o.userData.outline) return; if ((o as THREE.Mesh).isMesh) face.push(o); o.children.forEach(heads); }; heads(rig.head); const tall = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()).y / s; let chin = 9;
    for (const d of [-0.8, 0, 0.8]) for (let y = at.y + 0.3; y > at.y - 0.5; y -= 0.02) { RAY.set(rig.body.localToWorld(new THREE.Vector3(x + d * half, y, 1.2)), back); RAY.near = 0; RAY.far = 1.8 * s; const h = RAY.intersectObjects([...face, ...cloth], false)[0]; if (h && face.includes(h.object)) chin = Math.min(chin, y); }
    const top = Math.min(at.y, chin - tall / 2 - 0.03), hit = [top, top - 0.05, top + 0.05].map((y) => ray(x, y)).find(Boolean); if (!hit) continue;
    const n = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : back.clone().negate(), front = back.clone().negate(); if (n.dot(front) < 0) n.negate(); n.lerp(front, 0.45).normalize();   // sigue la tela sin tumbarse del todo
    const up = new THREE.Vector3(0, 1, 0).transformDirection(rig.body.matrixWorld), X = up.clone().cross(n).normalize(), M = new THREE.Matrix4().makeBasis(X, n.clone().cross(X), n), size = g.getWorldScale(new THREE.Vector3()); M.scale(size).setPosition(hit.point.clone().addScaledVector(n, 0.012 * s));
    // por delante de lo que más sobresale debajo de ella (el canto de la camisa abierta, un botón)
    const box = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()); let lift = 0; for (const a of [-0.48, -0.24, 0, 0.24, 0.48]) for (const b of [-0.45, 0, 0.45]) { const at0 = hit.point.clone().addScaledVector(X, a * box.x).addScaledVector(n.clone().cross(X), b * box.y); RAY.set(at0.clone().addScaledVector(n, 0.5 * s), n.clone().negate()); RAY.near = 0; RAY.far = 0.5 * s; const h = RAY.intersectObjects(cloth, false)[0]; if (h) lift = Math.max(lift, h.point.clone().sub(hit.point).dot(n)); }
    M.setPosition(hit.point.clone().addScaledVector(n, Math.min(0.07 * s, lift) + 0.012 * s));
    rig.torso.updateWorldMatrix(true, false); M.premultiply(rig.torso.matrixWorld.clone().invert()); g.userData.cosido = true; rig.torso.add(g); M.decompose(g.position, g.quaternion, g.scale); g.updateMatrixWorld(true); out.push(`${me.userData.who ?? "?"}:${g.userData.pieza}`); }
  return out;
}
