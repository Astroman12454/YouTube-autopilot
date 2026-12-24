"""24-12-2026 (Luis: «mira entero el motor y mejóralo todo lo que puedas»): escenarios, coches, casas, letreros, lámparas y resplandor."""
from pathlib import Path
import json
import re
import subprocess

import pytest

RENDER = Path(__file__).parents[1] / "render"
SRC = RENDER / "src"
TOON = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
KIT = (SRC / "KitSets.ts").read_text(encoding="utf-8")
PLACES = json.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))["places"]


def rig(code: str) -> dict:
    """Monta el motor 3D fuera del navegador (como tools/check_sets.mjs) y ejecuta `code`, que deja el resultado en `out`."""
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    p = subprocess.run(["node", "--input-type=module", "-e", """
import { createRequire } from "node:module"; import os from "node:os"; import path from "node:path"; import { mkdtempSync, writeFileSync } from "node:fs"; import { pathToFileURL } from "node:url";
const require = createRequire(process.cwd() + "/package.json"), { build } = require("esbuild");
const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const file = path.join(mkdtempSync(path.join(os.tmpdir(), "rig-")), "r.mjs");
await build({ stdin: { contents: 'export {__rigTest as R, initPhysics} from "./Toon3D"; export {setUpgrades} from "./upgrades"; export * as Cars from "./Cars"; export {PROPS} from "./KitSets"; export * as THREE from "three";', resolveDir: path.join(process.cwd(), "src") }, bundle: true, platform: "node", format: "esm", outfile: file, logLevel: "error", jsx: "automatic",
  loader: { ".wasm": "binary", ".woff2": "dataurl", ".ttf": "dataurl", ".png": "dataurl", ".jpg": "dataurl" }, banner: { js: 'import {createRequire as __cr} from "node:module"; const require=__cr(import.meta.url);' } });
const { R, initPhysics, setUpgrades, Cars, PROPS, THREE } = await import(pathToFileURL(file).href);
await initPhysics(); setUpgrades(["clay_depth", "tight_frame", "cast_v2", "body_v2", "hero_body", "hd_3d"]);
const out = {}, V = (o) => new THREE.Box3().setFromObject(o); void V;
""" + code + "\nconsole.log(JSON.stringify(out));"], cwd=RENDER, capture_output=True, text=True)
    assert p.returncode == 0, p.stderr[-2000:]
    return json.loads(p.stdout.strip().splitlines()[-1])


def test_glow_is_a_real_blur_not_twelve_ghosts():
    """El resplandor leía 12 puntos sueltos: cada bombilla salía con doce bombillas fantasma y las letras, con sus copias."""
    post = TOON[TOON.index("function makePost("):TOON.index("export const GRADES")]
    assert "2.39996" not in post and post.count("blur(") >= 4 and "const steps:" in post
    assert "for (const [m, rt] of p.steps)" in TOON
    assert 'c.rgb = cartoon(c.rgb);" : ""} c.rgb += glow();' in TOON      # la luz va encima de la tinta, sin pasar por las bandas


def test_soft_exposure_fits_the_three_shaders():
    """El tope de luz por superficie se mete en los sombreadores de Three: si una versión nueva les cambia los nombres, se nota aquí."""
    assert "luzTope" in TOON and "if (ink) softExposure();" in TOON
    out = rig("""for (const k of ["physical", "standard", "toon"]) { const f = THREE.ShaderLib[k].fragmentShader;
      out[k] = ["#include <opaque_fragment>", "totalEmissiveRadiance", "vec3 outgoingLight", "vec4 diffuseColor"].every((s) => f.includes(s)); }""")
    assert out == {"physical": True, "standard": True, "toon": True}


def test_new_street_pieces_exist_and_cars_have_clean_bodywork():
    out = rig("""
const names = ["pumpkins","lemonade_stand","yard_sale","golf_windmill","dog","bull","skate_ramp","parade_float","camper","scarecrow","golf_cart","ball_field","stained_glass","taxi","animal_van","house"];
out.missing = names.filter((n) => typeof PROPS[n] !== "function");
// chapa: todas las caras miran hacia fuera (el extruido de Three daba triángulos del revés: una raya en diagonal en las puertas)
const g = Cars.slab(Cars.softShape([[-1, 0, 0.1], [1, 0, 0.1], [1.1, 0.5, 0.1], [0.4, 0.9, 0.2], [-1, 0.8, 0.1]]), 0.8, 0.08), p = g.attributes.position, N = g.attributes.normal; let flip = 0, vol = 0;
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); n.fromBufferAttribute(N, i); vol += a.dot(b.clone().cross(c)) / 6; if (b.clone().sub(a).cross(c.clone().sub(a)).dot(n) < 0) flip++; }
out.flip = flip; out.vol = vol; out.hull = !!g.userData.hull;""")
    assert out["missing"] == [] and out["flip"] == 0 and out["vol"] > 1 and out["hull"]


def test_house_changes_with_the_season():
    """Casa de barrio con porche y tejado de verdad; en un sitio nevado lleva nieve y luces de colores aunque el guion no lo pida."""
    out = rig("""
const count = (n) => { const b = R.SETS[n](); let house = 0, bulbs = 0, h = 0; b.s.traverse((o) => { if (o.userData.kind === "house" && o.isGroup) { house++; const bx = V(o); h = Math.max(h, bx.max.y - bx.min.y); o.traverse((m) => { if (m.isMesh && m.material.emissiveIntensity > 0.3 && m.material.emissive?.getHex() && m.geometry.type === "SphereGeometry") bulbs++; }); } }); return { house, bulbs, h }; };
out.snow = count("toon_turkeystreet"); out.sun = count("toon_suburbstreet");""")
    assert out["snow"]["house"] >= 1 and out["snow"]["bulbs"] >= 18
    assert out["sun"]["house"] >= 1 and out["sun"]["bulbs"] == 0 and 4 < out["sun"]["h"] < 7


def test_boards_hang_and_pictures_do_not_peek_out():
    out = rig("""
const boards = (n) => { const b = R.SETS[n](); b.s.updateMatrixWorld(true); const r = []; b.s.traverse((o) => { if (o.userData.kind === "board" && o.isGroup) r.push(V(o).min.y); }); return r; };
out.wall = boards("toon_chirpbed");
const pics = (n) => { const b = R.SETS[n](); return b.s.children.filter((o) => o.name === "cuadro").map((o) => +o.position.x.toFixed(2)); }; out.kitchen = pics("toon_popkitchen");
const fan = (n) => { const b = R.SETS[n](); let k = 0; b.s.traverse((o) => { if (o.isPointLight) k++; }); return k; }; out.lamps = fan("toon_chirpbed");""")
    assert len(out["wall"]) == 2 and min(out["wall"]) > 0.85          # en la pared van colgados, sin patas
    assert all(not 0.4 < x < 3 for x in out["kitchen"])               # nada detrás de los muebles altos de la derecha
    assert out["lamps"] == 3
    assert "function lampFan(" in KIT and "hideBehind(A, k, z0" in KIT


def test_same_place_whatever_the_order():
    """La producción monta los sitios con varias pestañas en distinto orden: tienen que salir idénticos."""
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    p = subprocess.run(["node", "tools/set_order.mjs", "toon_market,toon_mallparking,toon_garagesale,toon_dogpark,toon_casino,toon_turkeystreet"], cwd=RENDER, capture_output=True, text=True)
    assert p.returncode == 0, p.stdout[-1500:] + p.stderr[-800:]


def test_transparent_labels_have_no_plate():
    """Las «Z» de quien duerme salían en un cuadrado negro: una etiqueta sin fondo es de verdad transparente y no lleva contorno."""
    body = TOON[TOON.index("function label("):TOON.index("/** Suelo de baldosas / tablas")]
    assert 'bg === "transparent"' in body and "transparent: bare" in body and "m.userData.noInk = true" in body
    assert "o.userData.noInk" in TOON[TOON.index("function renderCavity("):]


def test_places_show_their_subject_inside_the_vertical_frame():
    """A 13 m, en vertical solo se ven ±2,7 m: lo que da nombre al sitio tiene que estar dentro."""
    want = {"minigolf": "golf_windmill", "dogpark": "dog", "rodeoarena": "bull", "lemonstand": "lemonade_stand", "garagesale": "yard_sale",
            "skatepark": "skate_ramp", "parade": "parade_float", "rvpark": "camper", "pumpkinpatch": "pumpkins"}
    by = {p["name"]: p for p in PLACES}
    for place, piece in want.items():
        xs = [abs(q[1]) for q in by[place]["props"] if q[0] == piece]
        assert xs and min(xs) <= 2.7, place


def test_signs_fit_themselves():
    assert re.search(r"function fitPole\(", TOON) and "signRoom" in TOON and "poleSign" in KIT
    assert 'kind === "neon" && p.indoor' in KIT                      # el neón va separado de la pared (salía a rayas)


def test_throw_hits_the_other_one():
    """Lanzar: rápido y casi recto (nunca por detrás del titular), da, rebota y se queda en el suelo; el otro reacciona al golpe."""
    cart = (SRC / "Cartoon.ts").read_text(encoding="utf-8")
    assert "export const throwHit" in cart and "export function buildPow(" in cart and "HIT_BACK.has(" in TOON
    out = rig("""
const C = await (async () => { const f2 = file.replace("r.mjs", "c.mjs"); await build({ entryPoints: [path.join(process.cwd(), "src/Cartoon.ts")], bundle: true, platform: "node", format: "esm", outfile: f2, logLevel: "error", loader: { ".wasm": "binary", ".png": "dataurl", ".jpg": "dataurl", ".woff2": "dataurl", ".ttf": "dataurl" }, banner: { js: 'import {createRequire as __cr} from "node:module"; const require=__cr(import.meta.url);' } }); return import(pathToFileURL(f2).href); })();
const from = new THREE.Vector3(-0.5, 1.62, 1), to = new THREE.Vector3(0.6, 1.42, 1), hit = C.throwHit(1.1); out.hit = hit; let top = 0, last = null, far = 0, prev = null;
for (let i = 0; i <= 90; i++) { const bt = i / 30, p = C.throwArc(from, to, bt, undefined, true); if (!p) continue; top = Math.max(top, p.y); if (prev) far = Math.max(far, p.distanceTo(prev)); prev = p; last = p; }
out.top = top; out.rest = last.y; out.jump = far;""")
    assert 0.5 < out["hit"] < 0.7 and out["top"] < 1.85 and out["rest"] < 0.2 and out["jump"] < 0.3


def test_held_things_never_cover_the_face():
    assert "function clearFace(" in TOON and "clearFace(o, head)" in TOON


def test_transitions_leave_no_black():
    tr = (SRC / "Transitions.tsx").read_text(encoding="utf-8")
    assert "e * 1150" not in tr and "e * 2000" not in tr and "invert(1)" in tr      # escenas pegadas, y el tirón en negativo en vez de en negro


def test_rooms_keep_their_colour():
    """Las salas claras salían grises: la viñeta sumaba casi un 60 % de negro en las esquinas y el acabado bajaba las paredes al 74 %."""
    ep = (SRC / "Episode.tsx").read_text(encoding="utf-8")
    assert "rgba(0,0,0,.18) 100%" in ep and "rgba(0,0,0,.42) 100%" not in ep
    assert "vec3(0.99, 0.985, 1.0), vec3(1.25, 1.17, 1.08)" in (SRC / "ClayDepth.ts").read_text(encoding="utf-8")
