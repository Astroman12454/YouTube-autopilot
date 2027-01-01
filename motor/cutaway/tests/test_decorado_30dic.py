"""30-12-2026 (Luis: «hay que seguir mejorando los gráficos, escenarios y personajes y cómo se ven los vídeos»): lo de detrás de los sitios puestos a mano (Stage.ts), la cámara de tres cuartos, la gente de fondo dibujada como
el reparto, la cama, la manta, el bebé y los cachorros, y el negro con línea."""
import json
import re
import subprocess
from pathlib import Path

import pytest

RENDER = Path(__file__).parents[1] / "render"
SRC = RENDER / "src"
PLACES = {p["name"]: p for p in json.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))["places"]}


def rig(code: str) -> dict:
    """Monta el motor 3D fuera del navegador y ejecuta `code`, que deja el resultado en `out`."""
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    p = subprocess.run(["node", "--input-type=module", "-e", """
import { createRequire } from "node:module"; import os from "node:os"; import path from "node:path"; import { tmpDir } from "./tools/tmpdir.mjs"; import { pathToFileURL } from "node:url";
const require = createRequire(process.cwd() + "/package.json"), { build } = require("esbuild");
const ctx = new Proxy({}, { get: (o, k) => (typeof o[k] === "function" ? o[k] : k === "measureText" ? () => ({ width: 10 }) : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop() {} }) : k === "getImageData" ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {}), set: (o, k, v) => { if (typeof v === "function") o[k] = v; return true; } /* `drawn` mira si se escribe algo */ });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const file = path.join(tmpDir("rig-"), "r.mjs");
await build({ stdin: { contents: 'export {__rigTest as R, initPhysics, soot} from "./Toon3D"; export {setUpgrades} from "./upgrades"; export * as St from "./Stage"; export * as Vw from "./View"; export { between2, handFaces, HAND_MOST, HAND_SHIFT } from "./Framing"; export * as Ri from "./Rise"; export * as Ly from "./Lying"; export * as Sc from "./ShowToons"; export * as Sg from "./Sight"; export * as Wh from "./WallHand"; export {setNarrator} from "./Toon3D"; export * as Cl from "./Clutch"; export { nobodyHolds, BEAT, addPlace } from "./KitSets"; export { longShade } from "./Tidy"; export { chinUp as camChin } from "./Framing"; export { VOICE, seedOf } from "./Natural"; export { armShot } from "./Gestures"; export { lastArms } from "./Clear"; export * as Wo from "./Words"; export * as Fo from "./Footing"; export * as So from "./Soft"; export * as Bh from "./BigHand"; export * as Ga from "./Garden"; export * as Tu from "./Turf"; export * as Wr from "./Worn"; export { leafShape } from "./FxShapes"; export * as Fr from "./Framing"; export { combHair } from "./Hair"; export { cartoonEar, farSide } from "./HeadBits"; export { feetOf } from "./Tidy"; export * as THREE from "three"; export * as Sh from "./Sharp"; export { backdrops } from "./Tidy"; export { litPanes } from "./Paint"; export * as Ft from "./Fronts"; export * as Vi from "./Vistas"; export * as Ol from "./Outlook"; export * as La from "./Layers"; export * as Si from "./SitFit"; export { streetView } from "./WallLife"; export { castMaterials, tiny } from "./Cel"; export { calmRug } from "./Dressing"; export { legsIn } from "./KitSets"; export { table as woodTable } from "./Pieces8"; export { grandBeard, mulletGeo } from "./HeadBits"; export { selfShade } from "./Tidy"; export { rockGeo } from "./FxShapes";', resolveDir: path.join(process.cwd(), "src") }, bundle: true, platform: "node", format: "esm", outfile: file, logLevel: "error",
  loader: { ".wasm": "binary", ".woff2": "dataurl", ".ttf": "dataurl", ".png": "dataurl", ".jpg": "dataurl" }, banner: { js: 'import {createRequire as __cr} from "node:module"; const require=__cr(import.meta.url);' } });
const { R, initPhysics, setUpgrades, St, Vw, THREE, soot, Ly, Sc, Sg, Wh, addPlace, longShade, camChin, between2, handFaces, HAND_MOST, HAND_SHIFT, Ri, Cl, nobodyHolds, BEAT, VOICE, seedOf, armShot, lastArms, Wo, Fo, feetOf, So, Bh, Ga, Tu, Wr, leafShape, Fr, combHair, cartoonEar, farSide, Sh, backdrops, litPanes, Ft, Vi, Ol, La, Si, streetView, castMaterials, tiny, calmRug, legsIn, woodTable, grandBeard, rockGeo, mulletGeo, selfShade } = await import(pathToFileURL(file).href);
await initPhysics(); setUpgrades(["clay_depth", "tight_frame", "cast_v2", "body_v2", "hero_body", "hd_3d", "cel_look", "clean_frame"]);
const out = {}, site = (n) => { const b = R.SETS["toon_" + n](); b.s.updateMatrixWorld(true); return { b, put: [...St.STAGED.put], theme: St.STAGED.theme, turn: St.STAGED.turn }; };
const kin = (b, kind) => b.s.children.filter((o) => o.userData.pieza === kind), box = (o) => new THREE.Box3().setFromObject(o); void [soot, Ly, Sc, Sg, Wh, addPlace, longShade, camChin, Vw, kin, box, Cl, nobodyHolds, BEAT, VOICE, seedOf, armShot, lastArms, Wo, Fo, feetOf, So, Bh, Ga, Tu, Wr, leafShape, Fr, combHair, cartoonEar, farSide, Sh, backdrops, litPanes, Ft, Vi, Ol, La, Si, streetView, castMaterials, tiny, calmRug];
""" + code + "\nconsole.log(JSON.stringify(out));"], cwd=RENDER, capture_output=True, text=True)
    assert p.returncode == 0, p.stderr[-2500:]
    return json.loads(p.stdout.strip().splitlines()[-1])


PARTY = [n for n in ("gqwell", "gqnobody", "gqcant", "gqgotta", "gqplate", "gqroad", "gqcake", "gqwhose", "gqgate", "gqtia", "gqlead", "gqsix") if n in PLACES]


@pytest.fixture(scope="module")
def fiesta() -> dict:
    """La fiesta mexicana del 31-12: treinta y tres planos en un prado con una valla."""
    return rig(f"""
for (const n of {json.dumps(PARTY)}) {{ const {{ b, put, theme, turn }} = site(n), L = b.s.children.filter((o) => o.userData.fondo && !o.userData.plane && !o.userData.suelo /* las matas de delante (Turf.ts) */), cast = kin(b, "actor"), f = b.focus, cam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 400); f.updateWorldMatrix(true, false); const m = f.matrixWorld, at = new THREE.Vector3().setFromMatrixPosition(m), back = new THREE.Vector3(0, 0, 1).transformDirection(m); cam.position.copy(at).addScaledVector(back, f.userData.dist); cam.up.set(0, 1, 0); cam.lookAt(at); cam.updateMatrixWorld();
  const front = Math.max(...cast.map((o) => o.position.z)), near = Math.max(-99, ...L.map((o) => box(o).max.z)); let touch = 0; for (const o of L) o.traverse((q) => {{ if (!q.isMesh) return; const v = box(q); cast.forEach((c) => {{ if (v.min.x < c.position.x + 0.3 && v.max.x > c.position.x - 0.3 && v.min.z < c.position.z + 0.25 && v.max.z > c.position.z - 0.25 && v.min.y < 1.8) touch++; }}); }});
  const hs = L.filter((o) => {{ const q = box(o).getSize(new THREE.Vector3()); return q.x > 4 && q.y > 3.5; }}).map((o) => box(o).getCenter(new THREE.Vector3()).project(cam).x); out[n] = {{ put, theme, turn, near: near - front, touch, house: hs, on: Vw.VIEW.on }}; }}""")


def test_every_shot_of_the_party_has_the_same_house_behind(fiesta):
    """El mismo sitio de una historia lleva siempre lo mismo y en el mismo lado: la casa sale en todos los planos y no salta de izquierda a derecha."""
    assert all(v["theme"] == "yard" for v in fiesta.values()), {k: v["theme"] for k, v in fiesta.items()}
    kinds = {next((q for q in v["put"] if q.endswith("house") or q in ("cottage", "twin_houses")), None) for v in fiesta.values()}
    assert len(kinds) == 1 and None not in kinds, {k: v["put"] for k, v in fiesta.items()}
    sides = [v["house"][0] for v in fiesta.values() if v["house"]]
    assert len(sides) == len(fiesta) and (sum(x > 0 for x in sides) >= len(sides) - 1 or sum(x < 0 for x in sides) >= len(sides) - 1), sides


def test_the_background_is_never_in_front_nor_touching_anybody(fiesta):
    assert all(v["near"] < 0 for v in fiesta.values()), {k: round(v["near"], 2) for k, v in fiesta.items()}
    assert not any(v["touch"] for v in fiesta.values()), {k: v["touch"] for k, v in fiesta.items()}


def test_the_next_site_does_not_inherit_this_camera(fiesta):
    assert not any(v["on"] for v in fiesta.values())   # con la cámara del sitio anterior puesta, a un sitio de los de siempre se le quitaba medio decorado


def test_rooms_get_a_window_and_what_the_script_put_stays_in_sight():
    """En una sala: ventanal, muebles y lámpara; nunca delante de lo del guion ni detrás de su puerta. `stage: false` lo quita."""
    r = rig("""
for (const n of ["hfk", "pqquiet", "hzgray", "pzpeep", "fqtuesday", "gfsay"]) { const { b, put, theme } = site(n); out[n] = { put, theme, win: b.s.children.filter((o) => o.userData.fondo && !o.userData.plane && box(o).min.y > 0.4).length }; }
{ const { b } = site("fqtuesday"), f = b.focus, cam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 400); f.updateWorldMatrix(true, false); const at = new THREE.Vector3().setFromMatrixPosition(f.matrixWorld); cam.position.copy(at.clone().addScaledVector(new THREE.Vector3(0, 0, 1).transformDirection(f.matrixWorld), f.userData.dist)); cam.lookAt(at); cam.updateMatrixWorld(true);
  const flat = (o) => { const q = box(o), r = new THREE.Box2(); for (const x of [q.min.x, q.max.x]) for (const y of [q.min.y, q.max.y]) for (const z of [q.min.z, q.max.z]) { const v = new THREE.Vector3(x, y, z).project(cam); r.expandByPoint(new THREE.Vector2(v.x, v.y)); } return r; };
  const cal = kin(b, "cal87")[0], L = b.s.children.filter((o) => o.userData.fondo && !o.userData.plane && !box(o).isEmpty()); out.cal = L.filter((o) => box(o).max.z > box(cal).max.z + 0.02 && flat(o).intersectsBox(flat(cal))).length; out.calBehind = L.length; }""")
    assert "big_window" in r["hfk"]["put"] and "big_window" in r["pqquiet"]["put"] and "big_window" in r["hzgray"]["put"], r
    assert "big_window" not in r["pzpeep"]["put"], r["pzpeep"]     # quedaba detrás de la puerta por la que mira
    assert "big_window" not in r["gfsay"]["put"], r["gfsay"]       # esa habitación ya tiene las suyas
    assert r["calBehind"] >= 2 and r["cal"] == 0, r["fqtuesday"]     # nada delante del calendario que dice TUESDAY


def test_the_camera_goes_a_bit_to_the_side_without_hiding_anybody():
    """Tres de cada cuatro planos, de 7 a 15 grados; nunca junta a los que salen ni toca los que ya traen su giro."""
    # los que se miran de frente a propósito (un decorado plano, el mundo que pasa por detrás de una carrera) no cuentan: con cuarenta planos de una carrera seguidos al final del catálogo salía que no giraba ninguno (1-1-2027)
    frontal = re.compile(re.search(r"const FRONTAL = /(.+?)/;", (SRC / "Stage.ts").read_text(encoding="utf-8")).group(1))
    names = [n for n, p in PLACES.items() if any(q[0] == "plano" for q in p.get("props", [])) and sum(q[0] == "actor" for q in p["props"]) in (1, 2, 3) and not any(frontal.search(q[0]) or q[0].endswith("_run") for q in p["props"])][-60:]
    r = rig(f"""
let n0 = 0, wide = 0; out.bad = []; out.kept = []; for (const n of {json.dumps(names)}) {{ const p = {json.dumps({n: PLACES[n]["props"] for n in names})}[n], q = p.find((w) => w[0] === "plano"); let x; try {{ x = site(n); }} catch (e) {{ continue; }} n0++; if (!x.turn) continue; wide++;
  if (q[3]) out.kept.push(n); if (Math.abs(x.turn) > 0.27 || Math.abs(x.turn) < 0.07) out.bad.push([n, x.turn]);
  const o = q[4] ?? {{}}, cam = {{ x: q[1], y: o.y ?? 1.1, z: q[2], pitch: o.pitch ?? 0.08, d: o.d ?? 6 }}, A = p.filter((w) => w[0] === "actor"), gap = (ry) => {{ const U = A.map((a) => Vw.seen({{ ...cam, ry }}, a[1], 1.5, a[2])); let g = 9; U.forEach((a, i) => U.slice(i + 1).forEach((b) => {{ g = Math.min(g, Math.abs(a.u - b.u) * (a.far + b.far) / 2); }})); return g; }}; if (A.length > 1 && gap(x.turn) < 0.9 * gap(0) && gap(x.turn) < 0.36 * 1.0) out.bad.push([n, x.turn, gap(0), gap(x.turn)]); }}
out.n = n0; out.wide = wide;""")
    assert not r["kept"] and not r["bad"], (r["kept"], r["bad"][:5])
    assert r["wide"] > 0.3 * r["n"], r


def test_the_crowd_is_drawn_like_the_cast_and_only_who_is_seen():
    """Los «cuarenta y siete primos» eran bolas con dos ojos y un cajón por cuerpo."""
    name = next(n for n, p in PLACES.items() if any(q[0] == "crowd_sea" and (q[4] or {}).get("tan") for q in p.get("props", [])))
    r = rig(f"""
const {{ b }} = site({json.dumps(name)}), sea = kin(b, "crowd_sea")[0]; let n = 0, blond = 0; sea.traverse((o) => {{ if (o.userData.celActor && String(o.userData.who).startsWith("folk:")) n++; }}); out.n = n; b.ups.forEach((u) => u(0.5)); b.ups.forEach((u) => u(1.7)); out.ok = true;""")
    assert 10 <= r["n"] <= 26, r


def test_what_is_never_in_the_shot_is_not_drawn():
    """Las habitaciones van completas (cuatro paredes y techo), pero lo que queda detrás de la cámara no se dibuja en cada fotograma."""
    r = rig("""
const { b } = site("hfk"); let on = 0, off = 0, behind = 0; const V = new THREE.Vector3(), f = b.focus; f.updateWorldMatrix(true, false); const at = new THREE.Vector3().setFromMatrixPosition(f.matrixWorld), eye = at.clone().addScaledVector(new THREE.Vector3(0, 0, 1).transformDirection(f.matrixWorld), f.userData.dist), dir = at.clone().sub(eye).normalize();
b.s.traverse((o) => { if (!o.isMesh || !o.userData.anchored) return; const seen = !o.userData.mergedAway; seen ? on++ : off++; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const q = g.boundingSphere.clone().applyMatrix4(o.matrixWorld); if (seen && !o.castShadow && q.center.clone().sub(eye).dot(dir) < -q.radius - 0.6) behind++; }); Object.assign(out, { on, off, behind });""")
    assert r["off"] > 50 and r["behind"] <= 2, r   # la cámara se mueve: lo que asoma en otro momento del plano se queda
    m = rig("out.wide = Vw.WIDE; out.most = (1 + HAND_SHIFT) * HAND_MOST;")
    assert m["wide"] >= m["most"] > 1.3, m   # el cuadro se abre y se corre para no cortar una cara: lo que entra entonces también está


def test_one_blanket_for_two_and_a_pillow_under_each_head():
    r = rig("""
const n = (g) => { let c = 0; g.traverse((o) => { if (o.isMesh) c++; }); return c; };
{ const { b } = site("ngtwo"), L = kin(b, "lap_blanket").map(n), B = kin(b, "lap_blanket").map((o) => { const q = box(o); return q.isEmpty() ? 0 : q.max.x - q.min.x; }); out.two = L; out.wide = Math.max(...B); }
{ const { b } = site("rhagain"); out.apart = kin(b, "lap_blanket").map(n); }
{ const { b } = site("fqnight"); b.ups.forEach((u) => u(0.4)); b.ups.forEach((u) => u(0.5)); let arms = 0; b.s.traverse((o) => { if (o.userData.quieto) for (const a of o.userData.arms ?? []) if (a?.sh?.visible) arms++; }); out.arms = arms; out.bed = kin(b, "bed_top").length; }""")
    assert sorted(x > 0 for x in r["two"]) == [False, True] and 1.5 < r["wide"] < 2.1, r     # los dos en el sofá, la misma manta: una sola tela
    assert all(x > 0 for x in r["apart"]), r                                                   # cada uno en su butaca, la suya
    assert r["bed"] == 1 and r["arms"] == 0, r                                                 # dormidos, con los brazos por dentro de la colcha


def test_black_clothes_and_hair_let_the_line_be_seen():
    r = rig("""out.c = [0x1d1414, 0x24242e, 0x1d1d22].map((c) => soot(c)); out.same = [0x3a6ad0, 0xf4f4f2, 0x8a6a4a].map((c) => soot(c) === c);""")
    assert all(max((c >> 16) & 255, (c >> 8) & 255, c & 255) > 50 for c in r["c"]) and all(r["same"]), r


def test_the_safe_of_the_lunches_does_not_vanish():
    """Con la hora en una palabra (`"at": "m0+.3"`) la caja fuerte se quedaba sin sitio y no salía en el vídeo."""
    r = rig("""const { b } = site("lnsafe"); let bad = 0; for (const t of [0.2, 0.9, 1.8]) { b.ups.forEach((u) => u(t)); b.s.updateMatrixWorld(true); b.s.traverse((o) => { if (o.matrixWorld.elements.some(Number.isNaN)) bad++; }); } out.bad = bad;""")
    assert r["bad"] == 0


def test_windows_follow_the_hour_of_the_shot():
    """Lo que se ve por la ventana lo pone la hora del plano, también en las que van dentro de una pieza; y las casas de detrás, de noche, con luz."""
    atmos, stage, office = ((SRC / f).read_text(encoding="utf-8") for f in ("Atmos.ts", "Stage.ts", "Pieces30.ts"))
    assert "o.userData.deHora && o.parent !== s" in atmos and "ownNight" in atmos
    assert "hourPanes(W, H" in stage and 'userData.deHora = m' in office
    assert 'n.userData.deHora = "night"' in (SRC / "Pieces28.ts").read_text(encoding="utf-8")


def test_when_the_camera_comes_closer_faces_are_measured_from_where_it_will_be():
    """Se medía el plano entero desde la distancia del primer fotograma: al acabar de acercarse, media cara fuera (y al dibujar un trozo suelto salía otro encuadre)."""
    toon = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert "plano ? (focusO.userData.dist as number | undefined) ?? far : far" in toon and "reframe(c, H.D ? between2(" in toon
    r = rig("""
const F = (u, r) => ({ faces: [{ id: 1, u: 0.5, r: 0.5, v: 0 }, { id: 2, u, r, v: 0 }], texts: [] }), near = handFaces([F(-0.64, 0.64), F(-0.63, 0.63)], () => 0.4); out.near = near; const wide = { z: 0.9, dx: 0.1, dy: 0.02, moves: [] };
out.mix = [between2(wide, near, -1), between2(wide, near, 0.5), between2(wide, near, 2), between2(null, null, 0.5), between2(null, wide, 0)];""")
    assert r["near"] and r["near"]["z"] < 1, r            # con la cara fuera al final, abre
    a, m, b, none, still = r["mix"]
    assert a["z"] == 0.9 and abs(b["z"] - r["near"]["z"]) < 1e-9 and min(a["z"], b["z"]) <= m["z"] <= max(a["z"], b["z"]) and none is None and still["z"] == 1, r


def test_without_a_title_people_go_up_to_the_part_of_the_screen_that_is_seen():
    """En los planos con la cámara a mano las cabezas empezaban al 40 % del alto: media pantalla vacía arriba y las piernas detrás de lo que tapan las apps. Suben y, si caben, crecen; lo que se lee queda entero."""
    toon = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert "if (clean && all.length && focusO.userData.rise !== false)" in toon          # solo sin titular ni rótulos, y se puede quitar
    r = rig("""
const H = (u, r, top) => ({ u, r, top }), F = (o) => [{ heads: [], bodies: [], words: [], things: [], wide: [], hung: [], notes: [], ...o }], put = (q, r) => [q.z * r[0] + q.dx, q.z * r[1] + q.dy, q.z * r[2] + q.dx, q.z * r[3] + q.dy];
const one = F({ heads: [H(0, 0.24, 0.2)], bodies: [[-0.4, -0.9, 0.4, 0.2]] }), a = Ri.riseOf(one); out.one = { ...a, head: a.z * 0.2 + a.dy, body: put(a, [-0.4, -0.9, 0.4, 0.2]) };
const two = F({ heads: [H(-0.5, 0.24, 0.2), H(0.55, 0.24, 0.24)], bodies: [[-1.05, -0.9, -0.1, 0.2], [0.1, -0.92, 1.02, 0.24]] }), b = Ri.riseOf(two); out.two = { ...b, feet: b.z * -0.92 + b.dy };
const S = [-0.6, 0.5, 0.6, 0.7], c = Ri.riseOf(F({ heads: [H(0, 0.24, 0.2)], bodies: [[-0.4, -0.9, 0.4, 0.2]], words: [S] })); out.sign = c ? put(c, S) : S;
out.high = Ri.riseOf(F({ heads: [H(0, 0.24, 0.55)], bodies: [[-0.4, -0.9, 0.4, 0.55]] })); out.tiny = Ri.riseOf(F({ heads: [H(0, 0.05, 0)], bodies: [[-0.1, -0.5, 0.1, 0]] }));
const N = [-0.5, 0.7, 0.5, 0.9], d = Ri.riseOf(F({ heads: [H(0, 0.24, 0.1)], bodies: [[-0.4, -1, 0.4, 0.1]], notes: [N] })), n = put(d ?? { z: 1, dx: 0, dy: 0 }, N), vis = Math.max(0, Math.min(1, n[3]) - n[1]) / (n[3] - n[1]); out.note = vis;
const side = Ri.riseOf(F({ heads: [H(-0.5, 0.24, 0.2)], bodies: [[-0.85, -0.9, -0.15, 0.2]] })); out.side = side;
const T = [0.4, -0.75, 1.5, 0.8], e = Ri.riseOf(F({ heads: [H(0, 0.24, 0.1)], bodies: [[-0.4, -0.9, 0.4, 0.1]], things: [T] })); out.tall = e ? put(e, T) : T;
{ const g = new THREE.Group(), a1 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()), a2 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 30), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.2 })); g.add(a1, a2); const q = Ri.hardBox(g); out.beam = q.max.z - q.min.z; }
const p = { z: 0.9, dx: 0.1, dy: 0.05, moves: [[3, 0.2]] }, o = Ri.over(p, a), u = 0.37; out.over = [o.z * u + o.dx, a.z * (p.z * u + p.dx) + a.dx, o.moves.length];""")
    assert r["one"]["z"] > 1.15 and r["one"]["head"] > 0.5 and r["one"]["body"][0] > -0.99 and r["one"]["body"][2] < 0.99, r["one"]
    assert r["two"]["z"] < 1.06 and 0.1 < r["two"]["dy"] and r["two"]["feet"] <= -0.67, r["two"]            # a los lados no hay sitio: solo suben, y los pies no se despegan de abajo
    assert r["sign"][3] <= 0.81, r["sign"]                                                                  # el letrero, por debajo de la barra de las apps
    assert r["high"] is None and r["tiny"] is None, r
    assert r["side"]["z"] < 1.01 and r["side"]["dy"] > 0.1, r["side"]                                        # a un lado, para que se vea la puerta: sube, pero no se cierra sobre él
    assert r["tall"][3] <= 1.001 and abs(r["beam"] - 1) < 1e-6, r                                           # los focos del camión siguen a la vista, y su haz no cuenta
    assert r["note"] > 0.9 or r["note"] < 0.07, r                                                           # un cuadro con letras, entero o fuera
    assert abs(r["over"][0] - r["over"][1]) < 1e-9 and r["over"][2] == 1


def test_whoever_is_inside_a_piece_counts_for_the_frame():
    """El que está en la cama iba dentro de la pieza y no contaba: al cerrar el plano se quedaba con media cara fuera."""
    if "qhlight" not in PLACES:
        pytest.skip("ese sitio ya no está")
    r = rig("""const { b } = site("qhlight"); b.ups.forEach((u) => u(0.4)); b.s.updateMatrixWorld(true); out.n = Ri.everyone(b.s).length; out.top = b.s.children.filter((o) => o.userData.kind === "mascot" || o.userData.kind === "person").length;""")
    assert r["n"] == 2 and r["n"] > r["top"] - 1, r


def test_the_place_is_the_one_the_script_says():
    """Con el ambiente del sitio (`amb`) o el principio de la frase basta: una ventana con cortinas en un juicio o en el asiento de atrás de un coche no pinta nada, ni en un piso que la historia dice que está vacío."""
    r = rig("""const T = (o) => St.themeOf({ name: "xx1", indoor: true, ...o }); out.t = [T({ desc: "the courtroom seen from the bench: he stands in the aisle", amb: "court" }), T({ desc: "close on the grandma in the back seat: his jaw falls", amb: "car" }), T({ desc: "the back seat: a police dog looks at him" }), T({ desc: "an empty apartment with marks of the furniture on the wall", amb: "home" }),
  T({ desc: "the hospital: he sits up in bed with a gasp", amb: "hospital" }), T({ desc: "the hallway: three cops with donuts and coffee turn around", amb: "waiting" }), T({ desc: "his living room: the real dad on the couch with a pizza", amb: "home" }), T({ desc: "he sits up, in the bedroom at night" }), St.themeOf({ name: "xx2", indoor: false, desc: "they hug, in the backyard at sunset" })];""")
    assert r["t"] == ["", "", "", "", "clinic", "hall", "living", "bedroom", "yard"], r
