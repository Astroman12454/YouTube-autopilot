"""Acabado de serie de dibujos (24-12-2026, Luis: «mejorar los gráficos hasta que parezca un dibujo animado, que parezca que es una serie… las acciones,
los escenarios, los personajes, hasta el más mínimo detalle»): color plano con una sombra limpia, una sola línea, brazos de una pieza y manos con dedos."""
import json
import re
import subprocess
from pathlib import Path

import pytest

from cutaway.engine import validate as V

RENDER = Path(__file__).resolve().parents[1] / "render"
SRC = RENDER / "src"
src = lambda n: (SRC / n).read_text(encoding="utf-8")
# palabras reservadas de GLSL ES 3: usarlas de nombre rompe el sombreador SIN avisar (con `cast` desaparecieron todas las líneas y no salió ni un error)
RESERVED = ("cast", "input", "output", "half", "filter", "common", "partition", "active", "sampler", "fixed", "long", "short", "double", "union", "enum", "typedef",
            "template", "this", "resource", "goto", "inline", "public", "static", "external", "interface", "superp", "using", "namespace", "sizeof", "noise", "extern", "class")
JS = r"""
import { build } from "esbuild"; import path from "node:path"; import { mkdtempSync } from "node:fs"; import os from "node:os"; import { pathToFileURL } from "node:url";
const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const out = path.join(mkdtempSync(path.join(os.tmpdir(), "cel-")), "s.mjs");
await build({ stdin: { contents: 'export {__rigTest as R} from "./Toon3D"; export {cartoonHand, HANDS, JOINTS} from "./Limbs"; export {fingersFor, takePass, hatPass, setHatKit} from "./Cartoon"; export {tintActor, spirit, skeleton} from "./CelFx"; export {bushyTail, tailFor, earsFor} from "./Critter"; export {headsApart, headsBack} from "./Heads"; export {skullOf} from "./Hats"; export {setUpgrades} from "./upgrades"; export * as THREE from "three";', resolveDir: path.resolve("src"), loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error", jsx: "automatic",
  loader: { ".wasm": "binary", ".woff2": "dataurl", ".ttf": "dataurl", ".png": "dataurl", ".jpg": "dataurl" }, banner: { js: 'import {createRequire as __cr} from "node:module"; const require=__cr(import.meta.url);' } });
const M = await import(pathToFileURL(out).href), { R, THREE } = M; M.setUpgrades(["clay_depth", "tight_frame", "cast_v2", "body_v2", "hero_body", "hd_3d", "cel_look"]);
const res = { wind: {}, grips: {}, actors: {} }, V3 = () => new THREE.Vector3();
// 1. la mano: cada triángulo mira hacia fuera (al revés, los dedos se veían por dentro y siempre en sombra)
{ const k = new R.Kit(), el = new THREE.Group(); k.s.add(el); const h = M.cartoonHand(k, el, 0.3, 0xf2b88f, 1), P = h.geometry.attributes.position, N = h.geometry.attributes.normal, I = h.geometry.index;
  for (const s of ["soft", "open", "flat", "fist", "point", "thumb", "grip", "claw", "one", "two", "three"]) { M.HANDS.get(h).pose({ to: s }); let good = 0, all = 0; const a = V3(), b = V3(), c = V3(), n = V3();
    for (let i = 0; i < I.count; i += 3) { const [x, y, z] = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; a.fromBufferAttribute(P, x); b.fromBufferAttribute(P, y); c.fromBufferAttribute(P, z); n.fromBufferAttribute(N, x).add(b.clone().fromBufferAttribute(N, y)).add(c.clone().fromBufferAttribute(N, z)); const f = b.fromBufferAttribute(P, y).sub(a).cross(c.sub(a)); if (f.length() < 1e-7) continue; all++; if (f.dot(n) > 0) good++; }
    h.geometry.computeBoundingBox(); const q = h.geometry.boundingBox; res.wind[s] = [good / all, q.max.x - q.min.x, q.max.y - q.min.y, q.max.z - q.min.z]; } }
// 2. todos los gestos saben qué hacer con los dedos
for (const p of R.POSES) res.grips[p] = [M.fingersFor({ pose: p, bt: 1 }, true, 0.2), M.fingersFor({ pose: p, bt: 1 }, false, -0.3)];
// 3. cada personaje: brazos y piernas de una pieza que acaban donde la mano y el pie, dos manos con dedos y se puede clonar (alma, clones)
const who = { earl: () => R.buildEarl3D, rocco: () => R.buildRocco3D, gary: () => R.buildGary3D }; const cast = ["dad", "mom", "brother", "cop", "boss", "doctor", "cashier", "grandma"];
for (const w of [...Object.keys(who), ...cast]) { const k = new R.Kit(); k.s = new THREE.Scene(); const e = who[w] ? who[w]()(k) : R.buildFamily3D(k, w); e.root.visible = true; e.pose({ fx: 0.5, mood: "neutral", pose: "wave", bt: 1 }, 1, 0, 0, 0); k.s.updateMatrixWorld(true);
  let limbs = 0, hands = 0; const near = new Map(); e.root.traverse((o) => { if (M.HANDS.has(o)) hands++; const j = M.JOINTS.get(o); if (!j) return; limbs++; if (!j.end) return; const P = o.geometry.attributes.position, end = j.end.getWorldPosition(V3()), last = V3(); let n = 0; for (let i = P.count - 15; i < P.count; i++) { last.add(V3().fromBufferAttribute(P, i)); n++; } last.divideScalar(n).applyMatrix4(o.matrixWorld); near.set(j.end, Math.min(near.get(j.end) ?? 9, last.distanceTo(end))); });
  let clone = false; try { e.root.clone(true); clone = true; } catch {} res.actors[w] = { limbs, hands, clone, gap: Math.max(...near.values()) }; }
// 4. cambiar de color y volver: nada se queda pintado
{ const k = new R.Kit(); k.s = new THREE.Scene(); const e = R.buildEarl3D(k); k.s.add(e.root); const list = () => { const l = []; e.root.traverse((o) => { if (o.isMesh && !Array.isArray(o.material)) l.push(o.material.uuid); }); return l.join(); }, a = list(); M.takePass(e.root, "burnt", 1, 1); const b = list(); M.takePass(e.root, "frozen", 1, 1); M.takePass(e.root, undefined, 1, 1); res.tint = [a !== b, a === list()]; res.soul = !!M.spirit(k.s, e.root); }
// 5. la cola: sale por su lado, cerrada, sin números rotos y distinta según el humor
{ const make = (pose, mood, side, turn = 0) => { const b = M.bushyTail(new THREE.MeshToonMaterial(), 0xe6e3da, 0x3a3d44, 1.02, 0.122); b.update({ pose, mood, bt: 2, side, turn }, 1.3); b.mesh.geometry.computeBoundingBox(); const q = b.mesh.geometry.boundingBox; return [q.min.x, q.max.x, q.min.y, q.max.y, q.min.z, q.max.z]; };
  res.tail = { calm: make("stand", "neutral", -1), right: make("stand", "neutral", 1), turned: make("stand", "neutral", -1, 0.8), sad: make("stand", "sad", -1), scared: make("panic", "scared", -1), run: make("run", "scared", -1) };
  res.ears = { sad: M.earsFor("stand", "sad"), shock: M.earsFor("stand", "shock"), calm: M.earsFor("stand", "neutral") };
  res.sign = [R.signSide("point", 0.5), R.signSide("stand", 0.5), R.signSide("point", 0.2)]; }
// 6. brazos cruzados: cada mano pasa al otro lado y un antebrazo va por encima del otro; al cambiar de gesto el antebrazo vuelve a su largo
{ res.cross = {}; for (const w of ["earl", "rocco", "boss", "grandma"]) { const k = new R.Kit(); k.s = new THREE.Scene(); const e = who[w] ? who[w]()(k) : R.buildFamily3D(k, w); e.root.visible = true; k.s.add(e.root); const look = (pose) => { e.pose({ fx: 0.5, mood: "angry", pose, bt: 2, nth: 0, vs: 0 }, 2, 0, 0, 0); k.s.updateMatrixWorld(true); const l = []; e.root.traverse((o) => { if (M.HANDS.has(o)) l.push({ x: o.getWorldPosition(V3()).x, y: o.getWorldPosition(V3()).y, side: Math.sign(o.parent.parent.position.x), far: -o.position.y }); }); return l.sort((a, b) => a.side - b.side); };
    const rest = look("stand"), on = look("cross_arms"), off = look("stand"); res.cross[w] = { left: on[0].x, right: on[1].x, dy: Math.abs(on[0].y - on[1].y), back: Math.max(Math.abs(off[0].far - rest[0].far), Math.abs(off[1].far - rest[1].far)) }; } }
// 7. la barba larga es una pieza con pliegues, y la suya de debajo encanece y vuelve
{ const k = new R.Kit(); k.s = new THREE.Scene(); const e = R.buildEarl3D(k); k.s.add(e.root); M.setHatKit(() => { const q = new R.Kit(); q.s = new THREE.Scene(); return q; }); let m = null; e.root.traverse((o) => { if (o.userData.beard) m = o; }); const c = () => (m.visible ? m.material.color.getHexString() : "quitada"), a = c(); M.hatPass(e.root, "beard", 2); const b = c(); M.hatPass(e.root, undefined, 2); res.beard = [a, b, c()]; }
// 8. dos abrazados (y un beso, y un cuchicheo): las calaveras se tocan, no se meten una en otra; y se deshace
{ res.heads = {}; const pairs = [["rocco", "mocker"], ["earl", "mom"], ["earl", "brother"], ["earl", "santa"]]; for (const [a, b] of pairs) for (const [pa, pb] of [["hug", "hug"], ["stand", "whisper"], ["stand", "kiss"], ["stand", "stand"]]) {
    const k = new R.Kit(); k.s = new THREE.Scene(); const A = who[a]()(k), B = a === "rocco" ? R.buildRocco3D(k, R.RACCOON_FAMILY[b]) : R.buildFamily3D(k, b); k.s.add(A.root); k.s.add(B.root); A.root.visible = B.root.visible = true; const gap = pa === "stand" && pb === "stand" ? 1.2 : 0.55;
    A.pose({ fx: 0.3, mood: "happy", pose: pa, bt: 2, pair: 1, gap }, 2, 0, -gap / 2, 0); B.pose({ fx: 0.7, mood: "happy", pose: pb, bt: 2, pair: -1, gap }, 2, 0, gap / 2, 0);
    const head = (r) => { let h = null; r.traverse((o) => { if (!h && o.userData.head) h = o; }); return h; }, ha = head(A.root), hb = head(B.root), sa = M.skullOf(ha), sb = M.skullOf(hb), at = (h, q) => { k.s.updateMatrixWorld(true); return h.localToWorld(q.c.clone()); }, rad = (h, q) => q.R * h.getWorldScale(V3()).x;
    const part = () => at(ha, sa).distanceTo(at(hb, sb)) / (rad(ha, sa) + rad(hb, sb)), x0 = ha.parent.quaternion.toArray().join() + ha.position.toArray().join(), before = part(); M.headsApart(A.root, B.root); const after = part(); M.headsBack(A.root); M.headsBack(B.root); res.heads[`${a}+${b} ${pa}/${pb}`] = [before, after, x0 === ha.parent.quaternion.toArray().join() + ha.position.toArray().join()]; } }
console.log("JSON" + JSON.stringify(res));
"""


@pytest.fixture(scope="module")
def cel():
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    p = subprocess.run(["node", "--input-type=module", "-e", JS], cwd=RENDER, capture_output=True, text=True, timeout=240)
    assert "JSON" in p.stdout, p.stderr[-900:]
    return json.loads(p.stdout.split("JSON", 1)[1])


def test_it_is_the_norm_for_humor():
    ep = {"format": "humor", "scenes": [{"id": "s1", "visual": {"bg": "toon_living"}}]}
    assert "cel_look" in V.hook_upgrades(ep) and "cel_look" not in V.hook_upgrades({"format": "case", "scenes": []})
    assert "cel_look" in V.SPEC["upgrades"] and '"cel_look", "clean_frame"]' in src("upgrades.ts")
    for tool in ("check_sets", "named_view", "set_order", "sign_view", "foot_skate"):
        assert '"cel_look"' in (RENDER / "tools" / f"{tool}.mjs").read_text(encoding="utf-8"), tool   # se comprueba con el acabado con el que sale


def test_shader_names_are_not_reserved_words():
    glsl = "\n".join(re.findall(r"`([^`]*)`", src("Cel.ts")))
    decl = set()
    for line in re.findall(r"\b(?:float|int|bool|vec[234]|ivec[234]|bvec[234]|mat[234])\s+([^;(){}]+)[;=)]", glsl):
        decl |= {re.match(r"\s*(\w*)", x).group(1) for x in re.sub(r"=[^,]*", "", line).split(",")}
    assert decl and not decl & set(RESERVED), decl & set(RESERVED)


def test_one_line_and_no_transparent_canvas():
    c, t = src("Cel.ts"), src("Toon3D.tsx")
    assert "celOwn(" in c and "CEL_PAINT" in c and "CEL_SOFT" in c and "blendEquationSeparate" in c
    assert 'm.visible = !has("cel_look")' in t                       # la cáscara negra alrededor de cada pieza sobra: hacía la línea doble
    assert "min(c.a * 2.5, 1.)" in t                                 # el número de la hierba (0,4) no puede dejar ver el fondo de la página: salía blanca
    assert "paintMask" in t and "extrasLook(s)" in t


def test_hands_look_outwards_and_have_their_size(cel):
    for shape, (good, w, h, d) in cel["wind"].items():
        assert good > 0.95, (shape, good)   # en el puño, por dentro del doblez, alguno se pliega
        assert 0.13 < w < (0.31 if shape == "thumb" else 0.27) and 0.12 < h < 0.26 and 0.07 < d < 0.2, (shape, w, h, d)   # el pulgar arriba sale de lado: se lee
    assert cel["wind"]["fist"][2] < cel["wind"]["flat"][2] - 0.03     # el puño, más corto que la mano abierta


def test_every_pose_knows_its_fingers(cel):
    shapes = set(cel["wind"])
    assert len(cel["grips"]) > 40 and all(set(v) <= shapes for v in cel["grips"].values())
    g = {k: v[0] for k, v in cel["grips"].items()}
    assert g["point"] == "point" and g["thumbs_up"] == "thumb" and g["punch"] == "fist" and g["wave"] == "open" and g["salute"] == "flat" and g["eat"] == "grip"


def test_the_whole_cast_has_the_new_arms_and_legs(cel):
    for who, a in cel["actors"].items():
        assert a["hands"] == 2 and a["limbs"] >= 4 and a["clone"], (who, a)
        assert a["gap"] < 0.12, (who, a)


def test_reactions_change_the_character_and_give_it_back(cel):
    assert cel["tint"] == [True, True] and cel["soul"]


def test_the_shock_flashes_slowly():
    """Luces que parpadean: más de tres destellos por segundo a pantalla grande pueden provocar crisis; los huesos se ven 2,5 veces por segundo."""
    rate = float(re.search(r"\(t \* ([\d.]+)\) % 1 < [\d.]+; B\.update", src("Cartoon.ts")).group(1))
    assert rate <= 3


def test_clothes_sit_right():
    t = src("Toon3D.tsx")
    assert t.count("hipPiece(k.mesh(pelvisGeo(") == 5                 # pantalón unido (Earl, reparto y mapaches de uniforme): la camisa no asoma por debajo del cinturón
    assert "PANTS" in t and all(f'v.role === "{r}"' in t for r in ("boss", "cop", "santa", "doctor"))
    assert "sp.hoodie || sp.steth" in t and "over !== undefined" in t  # sudadera sin cinturón encima; chaqueta y bata, con sus mangas


def test_the_face_is_always_lit():
    """La luz del sitio de lado partía la cara en dos por la mitad, y de espaldas la dejaba entera en sombra: el reparto lleva su propia luz, que va con la cámara."""
    c, t = src("Cel.ts"), src("Toon3D.tsx")
    assert "castLight(r, s, c)" in t and "transformDirection(c.matrixWorld)" in c
    assert 'if (!("CEL_CAST" in d)) return; if (casts)' in c                      # solo el reparto hace sombra ahí: ni muebles ni techos
    assert "customProgramCacheKey" in c                                                    # sin su clave, dos materiales distintos compartirían sombreador


def test_lines_come_only_from_what_is_seen():
    """El pelo y la ropa vistos por dentro dejaban pasar las rayas de la pared de detrás."""
    t = src("Toon3D.tsx")
    assert "depthFunc: THREE.EqualDepth" in t and "rtN.depthTexture = studio.depthMap.value" in t and "r.autoClearDepth = !p.lines" in t


def test_the_tail_and_the_ears_act(cel):
    q = cel["tail"]
    assert all(v is not None and abs(v) < 1.3 for b in q.values() for v in b), q            # ni un número roto
    assert q["calm"][0] < -0.6 and q["right"][1] > 0.6, q                                  # asoma por el lado que toca, lejos del acompañante
    assert q["turned"][0] < -0.35, q                                                       # también con el cuerpo de medio lado
    assert q["sad"][3] < q["calm"][3] - 0.25, q                                            # triste, caída
    assert (q["scared"][3] - q["scared"][2]) > 0.3 and q["run"][4] < -0.7, q               # al correr le ondea detrás
    assert cel["ears"]["sad"][0] > 1 and cel["ears"]["shock"][2] > 1.1 and cel["ears"]["calm"] == [0, 0, 1]


def test_the_sign_leaves_the_pointing_hand_alone(cel):
    assert cel["sign"][2] > 1.5                                                            # pegado al borde izquierdo no cabe al otro lado: más allá de la mano
    assert cel["sign"][0] == -1 and cel["sign"][1] == 1                                    # señala con la mano de la derecha: el «#@!», a la izquierda


def test_arms_really_cross(cel):
    """A su largo, las manos se juntaban en el pecho como rezando."""
    for who, c in cel["cross"].items():
        assert c["left"] > 0.05 and c["right"] < -0.05, (who, c)      # la mano izquierda acaba a la derecha y al revés
        assert c["dy"] > 0.05 and c["back"] < 1e-6, (who, c)          # un brazo por encima del otro; y el antebrazo vuelve a su largo


def test_the_long_beard_is_one_piece(cel):
    a, b, c = cel["beard"]
    assert b == "quitada" and a == c != b, cel["beard"]   # la suya se quita (asomaba en esquirlas por debajo) y vuelve al quitarse la larga
    assert "beardGeo(2.75" in src("Hats.ts") and "castMaterials(g, new Set())" in src("Cartoon.ts")


def test_two_heads_never_go_into_each_other(cel):
    """Al abrazarse, las dos caras se fundían en una de tres ojos (vídeo del vecino sin nombre, 24-12-2026)."""
    for who, (before, after, undone) in cel["heads"].items():
        assert after > 0.93, (who, before, after)
        assert undone, who                                              # el tronco y el cuello vuelven a su sitio antes de la pose siguiente
        if "stand/stand" in who:
            assert abs(after - before) < 1e-6, (who, before, after)     # separados no se tocan
    assert any(b < 0.85 for b, _, _ in cel["heads"].values())           # y el caso existe: sin esto, se metían
    t = src("Toon3D.tsx")
    assert "headsApart(e3.root, e2.root)" in t and "headsBack(e3.root); e3.pose(" in t and "headsBack(e2.root); e2.pose(" in t


def test_nothing_pokes_through_what_he_is_in():
    k, c = src("KitSets.ts"), src("Critter.ts")
    assert "e.root.userData.boxed = true" in k and '"trashcan"' in c and '"chimney"' in c   # metido en un cubo o una chimenea, ni manos ni cola por la pared
    assert "SHOULDER = 0.86" in src("Crowd3D.ts")                                           # en la misma fila del grupo, una cabeza de separación
