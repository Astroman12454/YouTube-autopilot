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
THINGS = (SRC / "HandThings.ts").read_text(encoding="utf-8")
PLACES = json.loads((SRC / "kit_places.json").read_text(encoding="utf-8"))["places"]


def rig(code: str) -> dict:
    """Monta el motor 3D fuera del navegador (como tools/check_sets.mjs) y ejecuta `code`, que deja el resultado en `out`."""
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    p = subprocess.run(["node", "--input-type=module", "-e", """
import { createRequire } from "node:module"; import os from "node:os"; import path from "node:path"; import { mkdtempSync, rmSync, writeFileSync } from "node:fs"; import { pathToFileURL } from "node:url";
const require = createRequire(process.cwd() + "/package.json"), { build } = require("esbuild");
const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const dirT = mkdtempSync(path.join(os.tmpdir(), "rig-")), file = path.join(dirT, "r.mjs"); process.on("exit", () => rmSync(dirT, { recursive: true, force: true }));
await build({ stdin: { contents: 'export {__rigTest as R, initPhysics} from "./Toon3D"; export {setUpgrades} from "./upgrades"; export * as Cars from "./Cars"; export * as Sky from "./ClaySky"; export {handWorld} from "./Gestures"; export {faceTurn, nearOne} from "./Toon3D"; export {takePass, hatPass, HATS} from "./Cartoon"; export {PROPS, kitPiece} from "./KitSets"; export * as Atmos from "./Atmos"; export * as THREE from "three";', resolveDir: path.join(process.cwd(), "src") }, bundle: true, platform: "node", format: "esm", outfile: file, logLevel: "error", jsx: "automatic",
  loader: { ".wasm": "binary", ".woff2": "dataurl", ".ttf": "dataurl", ".png": "dataurl", ".jpg": "dataurl" }, banner: { js: 'import {createRequire as __cr} from "node:module"; const require=__cr(import.meta.url);' } });
const { R, initPhysics, setUpgrades, Cars, Sky, Atmos, PROPS, kitPiece, THREE, handWorld, faceTurn, nearOne, takePass, hatPass, HATS } = await import(pathToFileURL(file).href);
await initPhysics(); setUpgrades(["clay_depth", "tight_frame", "cast_v2", "body_v2", "hero_body", "hd_3d", "cel_look"]);
const Duo = { handWorld, faceTurn, nearOne }, out = {}, V = (o) => new THREE.Box3().setFromObject(o); void V;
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
    assert "luzTope" in TOON and "if (ink && !cel) softExposure();" in TOON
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
    assert 'bg === "transparent"' in body and "transparent: bare" in body and "m.userData.noInk = m.userData.bare = true" in body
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
    assert "function clearFace(" in TOON and "clearFace(o, head, root)" in TOON


def test_transitions_leave_no_black():
    tr = (SRC / "Transitions.tsx").read_text(encoding="utf-8")
    assert "e * 1150" not in tr and "e * 2000" not in tr and "scaleX(" in tr and "scaleY(" in tr      # escenas pegadas y estiradas; el solape, en test_transitions.py


def test_rooms_keep_their_colour():
    """Las salas claras salían grises: la viñeta sumaba casi un 60 % de negro en las esquinas y el acabado bajaba las paredes al 74 %."""
    ep = (SRC / "Episode.tsx").read_text(encoding="utf-8")
    assert "rgba(0,0,0,.18) 100%" in ep and "rgba(0,0,0,.42) 100%" not in ep
    assert "vec3(0.99, 0.985, 1.0), vec3(1.25, 1.17, 1.08)" in (SRC / "ClayDepth.ts").read_text(encoding="utf-8")


def test_snow_lands_on_everything():
    """En un sitio nevado los coches, los bancos, los letreros y los árboles también llevan nieve; en uno de verano, nada."""
    assert "if (SNOWY && k.s) snowCaps(k);" in KIT
    out = rig("""
const white = (n) => { const b = R.SETS[n](); let k = 0; b.s.traverse((o) => { if (o.isMesh && o.material.color?.getHex?.() === 0xf8fbff) k += o.geometry.attributes.position.count; }); return k; };
out.snow = white("toon_carolalarm"); out.sun = white("toon_suburbstreet");""")
    assert out["snow"] > 2000 and out["sun"] == 0


def test_far_landscape_matches_the_place_and_the_hour():
    """El vídeo real de Alaska: «YOU LAND» eran tres manchas pálidas. Detrás de cada exterior hay un paisaje pintado (lomas con pinos y
    casitas, ciudad, mesetas o mar con veleros) que sigue ahí de noche, con las ventanas encendidas."""
    out = rig("""
const K = Sky.farKind; out.kinds = [K("toon_wavetown a snowy town square in Alaska"), K("toon_beach sunny beach: ocean"), K("toon_desert route 66 desert"), K("toon_nyeroof rooftop of a Times Square tower, skyline"), K("toon_moon surface of the Moon"), K("toon_openocean the open ocean"), K("toon_lake fishing lake with a boat"), K("toon_turkeystreet a snowy street neighborhood")];
const tri = (g) => { let n = 0; g.traverse((o) => { if (o.geometry && !o.userData.fondo) n += o.geometry.index.count / 3; }); return n; };   // `fondo`: la segunda pasada, que solo apunta la distancia
for (const k of ["hills", "city", "desert", "sea"]) { const a = Sky.farBackdrop(k, 0x7cc95a, "#dff1ff", 7), b = Sky.farBackdrop(k, 0x7cc95a, "#dff1ff", 7); out[k] = { tri: tri(a), calls: a.children.length, igual: JSON.stringify([...a.children[0].geometry.attributes.position.array].slice(0, 300)) === JSON.stringify([...b.children[0].geometry.attributes.position.array].slice(0, 300)), paisaje: a.userData.paisaje === true }; }
const g = Sky.farBackdrop("city", 0x8a8e96, "#dff1ff", 3), luces = g.children.filter((o) => o.userData.luces); out.luces = luces.length > 0;
out.dia = luces.some((o) => o.visible); Sky.landTint(g, "night"); out.noche = luces.every((o) => o.visible);
const n = Sky.farBackdrop("hills", 0x203040, "#0c1946", 3); out.siempre = n !== null && n.userData.noche === true && n.children.filter((o) => o.userData.luces).every((o) => o.visible);""")
    assert out["kinds"] == ["hills", "sea", "desert", "city", "none", "none", "hills", "hills"]
    for k in ("hills", "city", "desert", "sea"):
        assert out[k]["igual"] and out[k]["paisaje"] and out[k]["calls"] <= 8 and 200 < out[k]["tri"] < 60000, (k, out[k])
    assert out["luces"] and not out["dia"] and out["noche"] and out["siempre"]
    assert "k.s.userData.paisaje) return;" in TOON                            # sin las cúpulas lisas por delante
    assert "sv.land.forEach" in (SRC / "Atmos.ts").read_text(encoding="utf-8")


# media anchura máxima en planta (m) y altura mínima y máxima (m) de cada pieza rehecha
NEW_PIECES = {"xmas_tree": (1.75, 2.0, 4.2), "snowman": (1.0, 1.4, 2.6), "hydrant": (0.45, 0.6, 1.2), "dumpster": (1.3, 1.0, 2.2), "atm": (0.7, 1.3, 2.4), "ticket_booth": (1.6, 2.0, 3.6),
              "luggage_cart": (0.95, 1.3, 2.4), "ice_tent": (1.6, 1.4, 2.6), "wedding_arch": (1.8, 2.0, 3.6), "pizza_oven": (1.2, 1.4, 3.6), "sample_stand": (1.3, 1.4, 3.0), "treadmill": (1.2, 1.0, 1.8),
              "studio_light": (0.9, 1.5, 3.2), "speaker_stack": (0.8, 1.4, 2.8), "tire_stack": (0.7, 0.6, 1.8), "pedestal": (0.5, 0.9, 2.4), "fireplace": (1.4, 1.2, 4.2), "lamp": (2.2, 2.6, 5.2)}


def test_most_used_pieces_are_redrawn_and_keep_their_size():
    """Las piezas que más salen en los últimos vídeos (taquilla del aeropuerto, árbol, muñeco de nieve, regalo, farola…) se rehicieron en
    Pieces3.ts sin crecer y apoyadas en el suelo."""
    for n in [*NEW_PIECES, "mega_gift", "chopper", "billboard_tower"]:
        assert "PZ." in KIT[KIT.index(f"\n  {n}(A, k"):][:1200], n
    out = rig("""
for (const n of %s) { const k = new R.Kit(); kitPiece(n, k, 0, 0, 0, {}); k.s.updateMatrixWorld(true); const b = V(k.s); out[n] = [Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z), b.min.y, b.max.y]; }""" % json.dumps(list(NEW_PIECES)))
    for n, (half, low, high) in NEW_PIECES.items():
        r, y0, y1 = out[n]
        assert r <= half and -0.12 <= y0 <= 0.05 and low <= y1 <= high, (n, [round(v, 2) for v in out[n]])


def test_rooms_keep_their_light_and_the_floor_is_finished():
    """Interiores (24-12-2026): iban un 20 % más oscuros de lo que se diseñó cada sala, con las paredes claras en gris; y el suelo de delante
    llevaba manchas de más de un metro y una raya horizontal a los pies. Ahora: su luz, alfombra en las casas y el sol que entra por la ventana,
    también en los sitios con «dress: false» (todos los de los vídeos del día)."""
    room, dress = (SRC / "ClayInterior.ts").read_text(encoding="utf-8"), (SRC / "Dressing.ts").read_text(encoding="utf-8")
    assert "key.intensity *=" not in room and "light.intensity *=" not in room
    assert 'kind === "none" || kind === "floor"' in dress and "charco de luz (sin canvas" not in dress
    out = rig("""
const has = (n, w) => { const b = R.SETS[n](); let y = false; b.s.traverse((o) => { if (o.name === w) y = true; }); return y; };
out.casa = [has("toon_latemom", "alfombra"), has("toon_latemom", "sol_ventana")]; out.noche = [has("toon_phoneden", "alfombra"), has("toon_phoneden", "sol_ventana")];
out.aeropuerto = [has("toon_waveport", "alfombra"), has("toon_waveport", "sol_ventana")]; out.calle = [has("toon_suburbstreet", "alfombra"), has("toon_suburbstreet", "sol_ventana")];
const b = R.SETS["toon_latemom"](), at = Atmos.buildAtmos(), cam = new THREE.PerspectiveCamera(), sol = () => b.s.getObjectByName("sol_ventana").visible;
at.update(b.s, undefined, undefined, true, cam, 0); out.dia = sol(); at.update(b.s, undefined, "night", true, cam, 0); out.de_noche = sol(); at.update(b.s, "rain", undefined, true, cam, 0); out.lluvia = sol(); at.update(b.s, undefined, undefined, true, cam, 0); out.vuelve = sol();""")
    assert out["casa"] == [True, True] and out["noche"] == [True, False] and out["aeropuerto"] == [False, True] and out["calle"] == [False, False]
    assert out["dia"] and not out["de_noche"] and not out["lluvia"] and out["vuelve"]


def test_wood_and_tile_floors_are_sharp():
    """El lienzo del suelo tenía 128 puntos para 2,5 m: en primer término, las juntas eran manchas borrosas."""
    i = TOON.index('function tiles(kind: "check" | "planks" | "rug"')
    assert "S = 1024" in TOON[i:i + 700] and "anisotropy" in TOON[i:i + 6000]


def test_windows_have_frames_and_the_wall_is_one_piece():
    """La pared con ventanas eran cuatro losas con los cantos redondos; ahora, una pieza con el hueco recortado, marco, cruceta, repisa y, en
    las casas, cortinas. Las ventanas y los cuadros, dentro de lo que se ve en vertical."""
    out = rig("""
const count = (n) => { const b = R.SETS[n](), v = []; b.s.traverse((o) => { if (o.name === "ventana") v.push([+o.position.x.toFixed(2), o.children.length]); }); return v; };
out.casa = count("toon_latemom"); out.oficina = count("toon_heroffice");""")
    assert out["casa"] and out["oficina"] and all(abs(x) <= 1.9 for x, _ in out["casa"] + out["oficina"])
    assert min(n for _, n in out["casa"]) > max(n for _, n in out["oficina"])     # las cortinas, solo en casa
    assert "new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false })" in TOON


def test_signs_go_over_the_ink():
    """El «!» salía con las rayas de tinta de los ladrillos de detrás por encima y un borde blanco cuadrado; los ojos de dólar, dentro de un
    recuadro de tinta."""
    cart = (SRC / "Cartoon.ts").read_text(encoding="utf-8")
    assert cart.count("overInk(scene, s)") == 2 and "function drawSign(" in cart and "alphaTest: 0.5, toneMapped: false" in cart
    render = TOON[TOON.index("function renderCavity("):][:3200]
    assert "c.layers.set(OVER_INK)" in render and "c.layers.mask = mask" in render and "c.layers.enable(OVER_INK)" in TOON


def test_nothing_stands_in_front_of_a_sign():
    """El carrito de maletas tapaba «ONE» en «ALASKA ONE WAY» y la mesa, medio póster: las piezas se arriman al centro sin ponerse delante de un
    cartel, y la que lo tapa se aparta. `tools/sign_view.mjs` lo mide con la cámara de verdad."""
    assert "function stepAside(" in KIT and "clearOf(d)" in KIT and (RENDER / "tools/sign_view.mjs").exists()
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")   # así corre en la actualización del canal de Rocco
    p = subprocess.run(["node", "tools/sign_view.mjs", "--only", "toon_waveport,toon_heroposter,toon_dispatch911house"], cwd=RENDER, capture_output=True, text=True)
    assert "3 sitios, 0 letreros tapados" in p.stdout, p.stdout[-600:] + p.stderr[-600:]


def test_eyes_pop_where_the_eyes_are():
    """Ojos saltones, corazones y dólares salían según la altura de la cabeza (orejas, moño y gorra incluidos): a la madre, 12 cm por encima."""
    out = rig("""
for (const [n, mk] of [["earl", (k) => R.buildEarl3D(k)], ["rocco", (k) => R.buildRocco3D(k)], ["mom", (k) => R.buildFamily3D(k, "mom")]]) {
  const k = new R.Kit(), e = mk(k), p = { fx: 0.5, mood: "shock", pose: "stand", bt: 0.5, take: "money_eyes" }; e.pose(p, 1, 0, 0, 0); takePass(e.root, "money_eyes", 0.5, 1); k.s.updateMatrixWorld(true);
  let F, M; const icons = []; e.root.traverse((o) => { if (o.geometry?.userData.face) { F = o.geometry.userData.face; M = o; } if (o.isMesh && o.visible && o.parent?.userData.addon && o.geometry.type === "PlaneGeometry") icons.push(o); });
  const eyes = F.eyes.map((q) => M.localToWorld(new THREE.Vector3(...q))), at = icons.map((o) => o.getWorldPosition(new THREE.Vector3()));
  out[n] = eyes.map((q) => Math.min(...at.map((v) => Math.hypot(v.x - q.x, v.y - q.y)))); }""")
    for who, d in out.items():
        assert max(d) < 0.05, (who, d)


def test_hand_props_are_redrawn():
    """Los objetos de mano que no se leían (regalo con dos asas, perrito de capas, cinta como una bola gris…) se dibujan en HandProps.ts."""
    for f in ("burger", "hotdog", "taco", "coffee", "foamFinger", "football", "ductTape", "scanner", "gift"):
        assert re.search(rf"HP\.{f}\b", THINGS), f                            # la tabla de lo que se lleva en la mano (HandThings.ts, 25-12-2026)
    assert "HP.steamPuff(o, i)" in TOON and "function billMat()" in TOON


def test_hats_fit_the_head():
    """Los sombreros iban según la altura de la cabeza entera (orejas, moño y gorra): diminutos, hundidos o flotando. Ahora se apoyan en la
    calavera: tan anchos como ella y a la altura de la frente, en todos los personajes."""
    out = rig("""
for (const [n, mk] of [["earl", (k) => R.buildEarl3D(k)], ["rocco", (k) => R.buildRocco3D(k)], ["dad", (k) => R.buildFamily3D(k, "dad")], ["mom", (k) => R.buildFamily3D(k, "mom")]]) {
  const k = new R.Kit(), e = mk(k); e.pose({ fx: 0.5, mood: "happy", pose: "stand", bt: 1 }, 1, 0, 0, 0); out[n] = {};
  const up = (o) => { for (let q = o; q; q = q.parent) if (q.userData.head) return false; return true; };   // la chaqueta del oficio (botones, charreteras) no es el gorro
  let F, M; e.root.traverse((o) => { if (o.geometry?.userData.face) { F = o.geometry.userData.face; M = o; } });
  for (const h of HATS) { if (["armor", "beard", "nest", "veil", "mourning", "headset", "quarter", "plu", "leaf", "ranger_off" /* solo el uniforme */, "whistle" /* en la boca */].includes(h)) continue; hatPass(e.root, h, 5); k.s.updateMatrixWorld(true); const c = M.localToWorld(new THREE.Vector3()), r = M.localToWorld(new THREE.Vector3(F.R, 0, 0)).distanceTo(c), b = new THREE.Box3(); e.root.traverse((o) => { if (o.userData.addon && o.visible && !up(o)) o.traverse((q) => { if (q.isMesh) b.expandByObject(q); }); });
    out[n][h] = [(b.max.x - b.min.x) / 2 / r, (b.min.y - c.y) / r, (b.max.y - c.y) / r]; } }""")
    for who, hats in out.items():
        for h, (half, low, high) in hats.items():
            assert 0.6 < half < (2.4 if h in ("sunhat", "charro") else 2.0), (who, h, half)   # la pamela y el sombrero charro son de ala ancha
            if h not in ("helmet", "sunglasses", "snorkel", "visor", "headphones", "ninja", "sweatband", "pharaoh"):   # al faraón le cuelga el paño hasta los hombros; las gafas de bucear van en los ojos, con el tubo a un lado; la visera, la del ninja y la de correr son cintas sin copa y los cascos van en las orejas
                assert -0.66 < low < 0.85 and high > 0.95, (who, h, low, high)      # apoyado en la frente y por encima de la coronilla


def test_wall_pieces_go_away_whole():
    """Detrás del titular se quitaba el cuadro, pero su marco se había fundido con el resto del sitio y quedaba una tabla marrón vacía."""
    out = rig("""
const b = R.SETS["toon_turkeybed"](); const q = b.s.children.filter((o) => o.name === "cuadro"); out.n = q.length; q.forEach((o) => (o.visible = false)); b.s.updateMatrixWorld(true);
const p = q[0].position, near = []; b.s.traverse((o) => { if (!o.isMesh || !o.layers.test(new THREE.Layers())) return; let v = true; for (let z = o; z; z = z.parent) v &&= z.visible; if (!v) return; const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const w = new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); if (Math.abs(w.x - p.x) < 0.52 && Math.abs(w.y - p.y) < 0.39 && w.z > p.z + 0.005 && w.z < p.z + 0.06) near.push(1); } }); out.restos = near.length;""")
    assert out["n"] >= 1 and out["restos"] == 0


def test_a_real_character_can_live_in_a_place():
    """Pieza `actor`: quien duerme o espera dentro de un sitio es del reparto, con su cuerpo y su cara, no una figura de bolas."""
    out = rig("""
const k = new R.Kit(); kitPiece("actor", k, 0, 0, 0, { who: "santa", pose: "sleep", mood: "dead", y: 0.6 }); k.s.updateMatrixWorld(true); const b = V(k.s); out.alto = b.max.y - b.min.y; out.bajo = b.min.y; out.anima = k.ups.length; let face = false; k.s.traverse((o) => { if (o.geometry?.userData.face) face = true; }); out.cara = face;""")
    assert out["cara"] and out["anima"] >= 1 and out["alto"] < 1.1 and out["bajo"] > 0.4      # tumbado, encima del sofá


def test_sunset_keeps_its_colours():
    """Al atardecer todo era del mismo naranja. Sol cálido, sombras lilas, y el degradado del cielo dentro del plano vertical (0–16°)."""
    atmos = (SRC / "Atmos.ts").read_text(encoding="utf-8")
    assert "tint(0xe2c6ee, 0x6c5a86, 0xffc07e" in atmos and 'sunset: gradient([[0, "#ffb974"]' in atmos and "NIGHT_IN = { sun: 0.42, hemi: 0.56 }" in atmos

