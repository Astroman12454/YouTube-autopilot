"""El plano enseña lo que nombra el titular, montones de verdad y tocar a quien está en el sitio (24-12-2026, vídeo de Papá Noel visto entero:
«THE REINDEER LOOK AT YOU» sin reno en pantalla, «2 BILLION PRESENTS» con tres y «YOU SHAKE HIM» tirando del aire)."""
import json
import re
import subprocess
from pathlib import Path

import pytest

from cutaway.engine import foley as F, validate as V

RENDER = Path(__file__).resolve().parents[1] / "render"
SRC = RENDER / "src"
JS = r"""
import { build } from "esbuild"; import path from "node:path"; import { mkdtempSync } from "node:fs"; import os from "node:os"; import { pathToFileURL } from "node:url";
const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const out = path.join(mkdtempSync(path.join(os.tmpdir(), "named-")), "s.mjs");
await build({ stdin: { contents: 'export {__rigTest as R, touchOne, shotFor, namedSide, SIDE_FROM, NAMED_OK, handWorld} from "./Toon3D"; export {namedPieces, wordsIn} from "./Named"; export {heap, HEAPS} from "./Heaps"; export {rocked, mouthFor, donLift} from "./Gestures"; export {hatPass} from "./Cartoon"; export {headTopPx} from "./Framing"; export {twoLines, signHeight} from "./ClaySigns"; export {setGestureMouth} from "./ClaySpeech"; export {BEAT} from "./Beat"; export {setUpgrades} from "./upgrades"; export * as THREE from "three";', resolveDir: path.join(process.cwd(), "src"), loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error",
  loader: { ".wasm": "binary", ".woff2": "dataurl", ".ttf": "dataurl", ".png": "dataurl", ".jpg": "dataurl" }, banner: { js: 'import {createRequire as __cr} from "node:module"; const require=__cr(import.meta.url);' } });
const M = await import(pathToFileURL(out).href), { R, THREE } = M; M.setUpgrades(["clay_depth", "tight_frame", "cast_v2", "body_v2", "hero_body", "hd_3d", "cel_look"]);
const res = { heaps: {}, shots: {}, touch: {} };
for (const of of Object.keys(M.HEAPS)) { let tri = 0, box = new THREE.Box3(); const g = new THREE.Group(), k = { mesh: (q, c, x, y, z, r, p) => { tri += (q.index ? q.index.count : q.attributes.position.count) / 3; const m = new THREE.Mesh(q); p.add(m); return m; } };
  M.heap(k, g, { of, w: 3, h: 2.5 }, 4); g.updateMatrixWorld(true); box.setFromObject(g); res.heaps[of] = { tri, n: g.children.length, w: box.max.x - box.min.x, h: box.max.y, low: box.min.y }; }
try { M.heap({ mesh: () => {} }, new THREE.Group(), { of: "dragons" }, 1); res.bad = false; } catch (e) { res.bad = String(e.message); }
const set = (n) => { const b = R.SETS[n](); b.s.updateMatrixWorld(true); return b.s; };
const cn = set("toon_cakenews"); res.kinds = M.namedPieces(cn.userData.piezas, "THE MAYOR LIVE ON TV").map((p) => p.kind); res.none = M.namedPieces(cn.userData.piezas, "NOBODY SAYS A WORD").length;
res.shots.tv = R.shotFor(cn, "toon_cakenews", 0, "THE MAYOR LIVE ON TV", [0.35], 0.33); res.shots.quiet = R.shotFor(cn, "toon_cakenews", 0, "NOBODY SAYS A WORD", [0.35], 0.33); res.side = M.namedSide(cn, "toon_cakenews", res.shots.tv.shot, "LIVE ON TV", 0.35, 0.33);
// el mismo sitio, montado con el protagonista de otra escena todavía puesto: tiene que salir igual y elegir el mismo plano
{ const T = "THE REINDEER LOOK AT YOU", pick = (q) => [0, 1, 2, 3].map((k) => R.shotFor(q, "toon_napsleigh", k, T, [0.55], 0.33, 1.3, true).shot), a = pick(set("toon_napsleigh")); Object.assign(M.BEAT, { on: true, x: 3.1, z: 1.4, bt: 2, close: 0.5 }); const dirty = set("toon_napsleigh"), b2 = pick(dirty); M.BEAT.on = false;
  res.same = [a, b2]; res.faces = [set("toon_napsleigh"), dirty].map((q) => q.userData.piezas.filter((p) => p.face).map((p) => [p.kind, p.face.x.toFixed(3), p.face.z.toFixed(3)].join())); }
const nap = set("toon_napcouch"), w = { X: -0.9, Z: 1 }, room = { hx: 4.5, z0: -3, z1: 4 };
const slim = (q) => q && { X: q.X, Z: q.Z, pair: q.pair, gap: q.gap, dz: q.dz, dy: q.dy, at: q.at };
res.touch = { shake: slim(M.touchOne(nap, "shake", w, "YOU SHAKE HIM", room)), hug: slim(M.touchOne(nap, "hug", w, "", room)), stand: M.touchOne(nap, "stand", w, "HIM", room), cord: M.touchOne(nap, "pull", w, "YOU PULL THE CORD", room), pull: slim(M.touchOne(nap, "pull", w, "YOU PULL HIM", room)), empty: M.touchOne(set("toon_living"), "hug", w, "", room) };
{ const k = new R.Kit(); k.s = new THREE.Scene(); const e = R.buildRocco3D(k), q = res.touch.shake; e.root.visible = true; e.pose({ fx: 0.5, mood: "angry", pose: "shake", bt: 0.9, from: "stand", pair: q.pair, gap: q.gap, wrap: 0.2, dz: q.dz, dy: q.dy, turn: -1 }, 3, 0, q.X, q.Z);
  e.root.updateMatrixWorld(true); const hs = []; e.root.traverse((o) => { if (o.userData.handRig) { const p = o.getWorldPosition(new THREE.Vector3()); hs.push([p.x, p.y, p.z]); } }); res.hands = hs; }
res.two = ["THE PRIZE TEAM", "MEGA CLUB WAREHOUSE", "BAR", "FIRST NATIONAL BANK", "ACME"].map((q) => M.twoLines(q)); res.high = [M.signHeight(1), M.signHeight(2)];
// ponerse el sombrero: las manos van en el ala mientras baja, y la altura que se mide para el encuadre no cambia
{ const k = new R.Kit(); k.s = new THREE.Scene(); const e = R.buildRocco3D(k); e.root.visible = true; let head = null; e.root.traverse((o) => { if (!head && o.userData.head) head = o; }); const cam = new THREE.PerspectiveCamera(37, 9 / 16, 0.1, 100); cam.position.set(0, 1.6, 7); cam.lookAt(0, 1.2, 0); cam.updateMatrixWorld(); res.don = [];
  for (const bt of [0.12, 0.3, 0.46, 0.55]) { e.pose({ fx: 0.5, mood: "smug", pose: "stand", bt, from: "stand", don: true }, 3 + bt, 0, 0, 0); M.hatPass(e.root, "santa", bt, true); k.s.updateMatrixWorld(true); const hands = []; e.root.traverse((o) => { if (o.userData.handRig) hands.push(head.worldToLocal(o.getWorldPosition(new THREE.Vector3())).toArray()); }); res.don.push({ bt, lift: M.donLift(bt), hands, top: M.headTopPx(cam, head) }); } }
res.rock = [0.2, 0.35, 0.5, 0.65].map((t) => M.rocked("shake", t)); res.rockStand = M.rocked("stand", 1); res.shove = [M.rocked("shove", 0.1), M.rocked("shove", 0.4)];
console.log("JSON" + JSON.stringify(res));
"""


@pytest.fixture(scope="module")
def eng():
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    p = subprocess.run(["node", "--input-type=module", "-e", JS], cwd=RENDER, capture_output=True, text=True, timeout=240)
    assert "JSON" in p.stdout, p.stderr[-1200:]
    return json.loads(p.stdout.split("JSON", 1)[1])


def test_heaps_are_mountains_and_not_too_heavy(eng):
    kinds = eng["heaps"]
    assert set(kinds) == {k for k, _ in V._HEAP_OF} | {"cash"}        # lo que pide el control lo sabe dibujar el motor
    for of, q in kinds.items():
        assert 4.5 < q["w"] < 9.5 and 1.9 < q["h"] < 3.9 and q["low"] > -0.9, (of, q)
        assert q["n"] <= 14 and q["tri"] < 420_000, (of, q)
    assert "dragons" in eng["bad"]


def ep(narration, bg="toon_living", day="2026-12-26", **k):
    return {"episode_id": f"{day}-x-01-en", "format": "humor", "scenes": [{"id": "s1", "narration": narration, "visual": {"bg": bg, "beats": [{"at": 0}]}, **k}]}


@pytest.mark.parametrize("said,kind", [("there are two billion presents on your lawn", "gifts"), ("you eat six thousand cookies", "cookies"), ("you order forty waffles", "waffles"),
                                       ("a mountain of laundry", "laundry"), ("one hundred hot dogs", "hotdogs"), ("he bakes 1,200 chocolate chip cookies", "cookies")])
def test_a_huge_amount_needs_a_heap(said, kind):
    out = V._heaps_unseen(ep(said))
    assert len(out) == 1 and f'"of": "{kind}"' in out[0]
    assert V._heaps_unseen(ep(said, day="2026-12-24")) == []           # los de antes no se tocan
    noun = re.search(r'"figurative": \["([^"]+)"\]', out[0]).group(1)
    assert V._heaps_unseen(ep(said, figurative=[noun])) == []


def test_small_amounts_and_people_are_fine():
    for t in ("two cookies", "you pay forty bucks", "sixty thousand fans", "three presents", "forty grandmas chase you"):
        assert V._heaps_unseen(ep(t)) == [], t


def test_shot_shows_what_the_title_names(eng):
    assert eng["kinds"] == ["tv_camera"] and eng["none"] == 0
    tv = eng["shots"]["tv"]
    assert tv["now"] < 0.5 and tv["best"] > 0.72 and tv["shot"] != 0       # en el plano que tocaba no se veía; en el elegido, sí
    assert eng["shots"]["quiet"]["shot"] == 0                             # si no se nombra nada, el plano no se toca
    assert eng["side"] == 1                                               # la cámara queda a su derecha: el signo sale por la izquierda


def test_he_touches_who_is_part_of_the_set(eng):
    t = eng["touch"]
    assert t["stand"] is None and t["empty"] is None and t["cord"] is None and t["pull"] and t["hug"]
    q = t["shake"]
    assert q["pair"] == -1 and q["X"] > q["at"]["X"]            # a los pies: la cara de Papá Noel queda libre
    assert q["dy"] < 0 and q["dz"] < 0                        # más abajo y más atrás que un compañero de pie
    for x, y, z in eng["hands"]:                            # las dos manos llegan a sus hombros
        assert abs(x - q["at"]["X"]) < 0.3 and abs(z - q["at"]["Z"]) < 0.42 and 0.75 < y < 1.2, (x, y, z, q)


def test_the_other_one_moves(eng):
    assert max(eng["rock"]) > 0.05 and min(eng["rock"]) < -0.05 and eng["rockStand"] == 0
    assert eng["shove"][0] == 0 and eng["shove"][1] < -0.03
    assert "shake" in V.POSES_3D and [n for _, n, _ in F.events("shake", 1.5)] == ["thump"] * 4
    toon = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert 'pose: "shake" }' in toon and "cast.push(touched.at)" in toon


def test_shaking_is_asked_from_christmas_on():
    row = next(r for r in V._SEEN_ACTIONS if r[0] == "sacudir") if hasattr(V, "_SEEN_ACTIONS") else None
    rx = row[1] if row else re.search(r'\("sacudir", r"([^"]+)"', (Path(V.__file__)).read_text(encoding="utf-8")).group(1)
    assert re.search(rx, "you shake him awake") and re.search(rx, "you shook santa") and not re.search(rx, "you shake your head")


def test_gesture_mouth_beats_the_narrator():
    """«YOU SCREAM» con la boca cerrada: la «M» del narrador le ganaba al grito."""
    sp = (SRC / "ClaySpeech.ts").read_text(encoding="utf-8")
    assert "export const setGestureMouth" in sp or "export function setGestureMouth" in sp
    assert "setGestureMouth(" in (SRC / "Toon3D.tsx").read_text(encoding="utf-8")


def test_long_names_split_in_two_balanced_lines(eng):
    two = eng["two"]
    assert two[2] is None and two[4] is None                # lo corto va en un renglón
    for q in (two[0], two[1], two[3]):
        assert len(q) == 2 and max(map(len, q)) <= 2.6 * min(map(len, q)), q
    assert eng["high"][1] > 1.4 * eng["high"][0]


def test_a_set_is_the_same_whoever_painted_before(eng):
    """Visto en el vídeo entero: el reno salía o no según qué fotograma hubiera pintado antes la misma pestaña."""
    assert eng["same"][0] == eng["same"][1] and eng["faces"][0] == eng["faces"][1] and len(eng["faces"][0]) == 2
    toon = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert "setCamAngle(0); setWideFrame(false); freshBeat(); setSnowfall(snowing); try { return (SETS[name]" in toon and "finally { setSnowfall(false); }" in toon
    assert "const shot = useMemo(() => (mine()," in toon and "const saidSide = useMemo(() => (mine()," in toon


def test_he_puts_the_hat_on_with_his_hands(eng):
    """«YOU PUT ON THE HAT» y salía ya puesto."""
    d = eng["don"]
    assert d[0]["lift"] > 0.2 and d[2]["lift"] == 0 and d[3]["lift"] == 0
    for q in d[1:3]:                                                                          # antes de 0,26 s aún viene del gesto anterior
        for x, y, _ in q["hands"]:
            assert 0.2 < abs(x) < 0.62 and abs(y - (0.44 + q["lift"])) < 0.24, q     # cada mano a su lado del ala
    assert max(q["top"] for q in d) - min(q["top"] for q in d) < 30, [q["top"] for q in d]   # la imagen no sube y baja con el gorro
    info = (SRC / "InfoScene.tsx").read_text(encoding="utf-8")
    rx = re.compile(re.search(r"export const DON = /(.+)/i;", info).group(1), re.I)
    for t in ("you put on the hat", "he puts the crown on", "you slap it on", "they crown you king", "you try on a hat"):
        assert rx.search(t), t
    for t in ("you put the cookies away", "crown jewels", "you wear a mask", "he puts it down"):
        assert not rx.search(t), t
