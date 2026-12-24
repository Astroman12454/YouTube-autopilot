"""La cámara, a la altura de los ojos (24-12-2026, Luis: «mira entero el motor y mejóralo todo lo que puedas»).

Miraba desde 2,3–2,6 m y hacia abajo en todos los planos: medio cuadro de suelo y los carteles escondidos detrás del titular."""
import json
import subprocess
from pathlib import Path

import pytest

RENDER = Path(__file__).resolve().parents[1] / "render"
JS = r"""
import { build } from "esbuild"; import path from "node:path"; import { mkdtempSync } from "node:fs"; import os from "node:os"; import { pathToFileURL } from "node:url";
const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const out = path.join(mkdtempSync(path.join(os.tmpdir(), "cam-")), "s.mjs");
await build({ stdin: { contents: 'export {__rigTest as R, personOnSet, setCamAngle, angleOf, EYE_PITCH, ANGLE_LOW, ANGLE_HIGH, FEET_Y, nearestBed} from "./Toon3D"; export {dizzyOn, hatPass, headWorld} from "./Cartoon"; export {gaze, setAsleep} from "./ClayEyes"; export {buildCrowd} from "./Crowd3D"; export {headTopPx} from "./Framing"; export {setUpgrades} from "./upgrades"; export * as THREE from "three";', resolveDir: path.resolve("src") }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error",
  loader: { ".wasm": "binary", ".woff2": "dataurl", ".ttf": "dataurl", ".png": "dataurl", ".jpg": "dataurl" }, banner: { js: 'import {createRequire as __cr} from "node:module"; const require=__cr(import.meta.url);' } });
const M = await import(pathToFileURL(out).href), { R, THREE } = M; M.setUpgrades(["clay_depth", "tight_frame", "cast_v2", "body_v2", "hero_body", "hd_3d", "cel_look"]);
const res = { rows: [], onset: [], ang: [] };
for (const name of ["toon_kitchen", "toon_living", "toon_classroom", "toon_farmersmkt", "toon_townsquare", "toon_checkout", "toon_suburb"]) for (const a of [0, M.ANGLE_LOW, M.ANGLE_HIGH]) for (const shot of [0, 1, 2, 3]) {
  M.setCamAngle(a); const d = R.camDef(name), f = R.fitPerson(name, 0.33), w = R.personWorld(name, 0.45, 0.33, 0, shot), c = new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 900); R.poseCamera(c, d, 0, f.dy, shot, undefined);
  const dir = c.getWorldDirection(new THREE.Vector3()), v = new THREE.Vector3(w.X, 0, w.Z).project(c);
  res.rows.push([name, a, shot, -Math.asin(dir.y) * 180 / Math.PI, c.position.y, (1 - v.y) * 960]);
}
for (const a of [0, M.ANGLE_LOW, M.ANGLE_HIGH]) { M.setCamAngle(a); res.onset.push(M.personOnSet("toon_kitchen", 0, 0.4, 0.33)); }
// carteles, sofás, estrellas, sueño, gente y gorro
M.setCamAngle(0);
const bed = (n, X, sofas) => { const b = R.SETS[n](); b.s.updateMatrixWorld(true); return M.nearestBed(b.s, { X, Z: 1 }, sofas); };
res.sofa = [bed("toon_napempty", 0.3, true), bed("toon_napempty", 0.3, false), bed("toon_napcouch", 0.3, true)];
res.dizzy = [M.dizzyOn("lie", undefined, 1, "smug"), M.dizzyOn("lie", undefined, 1, "shock"), M.dizzyOn("lie", undefined, 1, "shock", true), M.dizzyOn("fall", undefined, 1)];
const cue = { pose: "lie", mood: "smug", bt: 2, fx: 0.5 }; M.setAsleep(true); res.sleep = [M.gaze(cue, 5).aperture]; M.setAsleep(false); res.sleep.push(M.gaze({ ...cue, bt: 0.2 }, 5).aperture);
{ const s = new THREE.Scene(), cr = M.buildCrowd(s, "stare:5", []), X = -0.65, u = (x, y, z) => x / (0.155 * (9.8 - z)); cr.update(true, X, 1, 0, 1, 1, [], -1, { id: "a", u });
  const ps = cr.group.children.filter((g) => g.visible && !g.isMesh).map((g) => [u(g.position.x, 1.3, g.position.z), Math.abs(u(g.position.x + 0.34, 1.3, g.position.z) - u(g.position.x, 1.3, g.position.z)), g.position.z]); res.crowd = { me: u(X, 1.3, 1), mh: 0.5 / (0.155 * 8.8), ps }; }
{ const k = new R.Kit(); k.s = new THREE.Scene(); const e = R.buildRocco3D(k); e.root.visible = true; e.pose({ fx: 0.5, mood: "neutral", pose: "stand", bt: 1 }, 1, 0, 0, 0); const cam = new THREE.PerspectiveCamera(37, 9 / 16, 0.1, 100); cam.position.set(0, 1.6, 9); cam.lookAt(0, 1.2, 0); cam.updateMatrixWorld();
  let head = null; e.root.traverse((o) => { if (!head && o.userData.head) head = o; }); k.s.updateMatrixWorld(true); const bare = M.headTopPx(cam, head), y0 = M.headWorld(e.root).y; M.hatPass(e.root, "santa", 1); k.s.updateMatrixWorld(true); const hat = M.headTopPx(cam, head), g = head.children.find((o) => o.userData.addon && o.visible), y = (v) => (1 - new THREE.Vector3(0, v, 0).project(cam).y) * 960, bx = new THREE.Box3().setFromObject(g); res.hat = [bare, hat, y(bx.max.y), y(bx.min.y)]; const y1 = M.headWorld(e.root).y; M.hatPass(e.root, undefined, 1); res.signs = [y0, y1, M.headWorld(e.root).y]; }
res.ang = [M.angleOf("cheer"), M.angleOf("stand", "angry"), M.angleOf("plead"), M.angleOf("stand", "sad"), M.angleOf("stand", "happy"), M.angleOf("cheer", "sad"), M.angleOf("cheer", "happy", false)];
res.k = [M.EYE_PITCH, M.ANGLE_LOW, M.ANGLE_HIGH, M.FEET_Y];
console.log("JSON" + JSON.stringify(res));
"""


@pytest.fixture(scope="module")
def cam():
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    p = subprocess.run(["node", "--input-type=module", "-e", JS], cwd=RENDER, capture_output=True, text=True, timeout=240)
    assert "JSON" in p.stdout, p.stderr[-800:]
    return json.loads(p.stdout.split("JSON", 1)[1])


def test_the_camera_looks_from_eye_height(cam):
    for name, a, shot, pitch, y, _ in cam["rows"]:
        if a == 0 and shot == 0:
            assert pitch < 2.6, (name, pitch)          # antes 5–7° hacia abajo
            assert 1.2 < y < 2.0, (name, y)            # antes 2,3–2,6 m


def test_feet_stay_where_the_captions_expect_them(cam):
    for name, a, shot, _, _, feet in cam["rows"]:
        assert abs(feet - cam["k"][3]) < 60, (name, a, shot, feet)


def test_low_when_he_swells_and_high_when_he_sinks(cam):
    lo, hi = cam["k"][1], cam["k"][2]
    assert cam["ang"] == [lo, lo, hi, hi, 0, lo, 0]
    y = {(r[0], r[1]): r[4] for r in cam["rows"] if r[2] == 0}
    for name in {r[0] for r in cam["rows"]}:
        assert y[(name, lo)] <= y[(name, 0)] <= y[(name, hi)], name


def test_flat_labels_do_not_depend_on_the_angle(cam):
    a, b, c = cam["onset"]
    assert a == b == c


def test_he_sleeps_on_the_couch_not_in_front_of_it(cam):
    on, bed_only, taken = cam["sofa"]
    assert on and on["across"] and 0.4 < on["y"] < 0.7      # encima del asiento, a lo largo
    assert bed_only is None and taken is None               # solo si se tumba él; donde ya duerme Papá Noel, no


def test_stars_are_for_a_blow_and_sleep_closes_the_eyes(cam):
    assert cam["dizzy"] == [False, True, False, True]
    asleep, falling = cam["sleep"]
    assert asleep == 0 and falling > 0.6


def test_the_group_stands_where_it_can_be_seen(cam):
    c = cam["crowd"]
    assert len(c["ps"]) == 5
    for u, h, _ in c["ps"]:
        assert abs(u) + 0.8 * h < 1, (u, h)                                     # entero dentro del cuadro
        over = max(0, min(u + h, c["me"] + c["mh"]) - max(u - h, c["me"] - c["mh"])) / (2 * h)
        assert over < 0.45, (u, over)                                           # y no detrás de él


def test_a_tall_hat_does_not_push_the_picture_down(cam):
    bare, with_hat, top, base = cam["hat"]
    assert top < with_hat < base                       # parte del gorro puede quedar detrás del titular
    assert base - top < 330, base - top                # y cae a un lado: de pie medía lo que otra cabeza
    assert bare - with_hat < 60


def test_every_place_sign_hangs_where_it_can_be_read():
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    p = subprocess.run(["node", "tools/sign_view.mjs", "--leer", "--only", "toon_park,toon_dogpark,toon_yogastudio,toon_donutshop"], cwd=RENDER, capture_output=True, text=True, timeout=240)
    assert "4 planos con letrero: 4 con alguno que se lee entero" in p.stdout, p.stdout + p.stderr[-600:]
    p = subprocess.run(["node", "tools/set_order.mjs", "toon_park,toon_dogpark,toon_yogastudio,toon_donutshop"], cwd=RENDER, capture_output=True, text=True, timeout=240)
    assert "4 sitios, 0 distintos" in p.stdout, p.stdout + p.stderr[-600:]


def test_signs_over_the_head_do_not_depend_on_hats_used_before(cam):
    """Los sombreros que un vídeo usaba en un plano contaban como cabeza en todos los siguientes: el «!!» salía detrás del titular."""
    a, b, c = cam["signs"]
    assert abs(a - b) < 1e-6 and abs(a - c) < 1e-6
