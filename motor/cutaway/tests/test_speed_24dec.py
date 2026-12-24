"""Montar un sitio tarda la mitad y se ve igual (24-12-2026): cajas y losas calculadas una vez. Y la estatua del protagonista y los animales que le miran."""
import json
import subprocess
from pathlib import Path

import pytest

RENDER = Path(__file__).resolve().parents[1] / "render"
SRC = RENDER / "src"
JS = r"""
import { build } from "esbuild"; import path from "node:path"; import { mkdtempSync } from "node:fs"; import os from "node:os"; import { pathToFileURL } from "node:url";
const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const out = path.join(mkdtempSync(path.join(os.tmpdir(), "speed-")), "s.mjs");
await build({ stdin: { contents: 'export {__rigTest as R, setNarrator, headWorld} from "./Toon3D"; export {RoundedBoxGeometry} from "three/examples/jsm/geometries/RoundedBoxGeometry.js"; export {roundedBox, boxSegments} from "./RBox"; export {slab} from "./Cars"; export {BEAT} from "./Beat"; export {kitPiece} from "./KitSets"; export {setUpgrades} from "./upgrades"; export * as THREE from "three";'.replace(", headWorld", ""), resolveDir: path.join(process.cwd(), "src"), loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error",
  loader: { ".wasm": "binary", ".woff2": "dataurl", ".ttf": "dataurl", ".png": "dataurl", ".jpg": "dataurl" }, banner: { js: 'import {createRequire as __cr} from "node:module"; const require=__cr(import.meta.url);' } });
const M = await import(pathToFileURL(out).href), { R, THREE } = M; M.setUpgrades(["clay_depth", "tight_frame", "cast_v2", "body_v2", "hero_body", "hd_3d", "cel_look"]);
const res = { box: [], type: M.roundedBox(1, 1, 1).type, seg: [0.005, 0.02, 0.05, 0.1].map(M.boxSegments) };
for (const [w, h, d, s, r] of [[1, 2, 0.5, 4, 0.08], [0.3, 0.02, 0.4, 2, 0.009], [2.4, 0.1, 0.1, 3, 0.04], [0.2, 0.2, 0.2, 1, 0.09]]) { const a = new M.RoundedBoxGeometry(w, h, d, s, r), b = M.roundedBox(w, h, d, s, r); let e = 0;
  for (const k of ["position", "normal", "uv"]) { const x = a.attributes[k].array, y = b.attributes[k].array; if (x.length !== y.length) e = 9; for (let i = 0; i < x.length; i++) e = Math.max(e, Math.abs(x[i] - y[i])); } res.box.push(e); }
{ const mk = () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(1, 0); s.lineTo(1, 0.6); s.quadraticCurveTo(0.5, 1, 0, 0.6); return s; }, a = M.slab(mk(), 0.3, 0.03), b = M.slab(mk(), 0.3, 0.03); res.slab = { same: a !== b, hull: !!b.userData.hull, n: [a.attributes.position.count, b.attributes.position.count] }; b.translate(5, 0, 0); a.computeBoundingBox(); const c = M.slab(mk(), 0.3, 0.03); c.computeBoundingBox(); res.slab.moved = [a.boundingBox.max.x, c.boundingBox.max.x]; }
// estatua: el protagonista de verdad, de un solo metal, quieta y con la cara a la vista
const piece = (kind, o) => { const k = new R.Kit(); k.s = new THREE.Scene(); const n0 = k.ups.length; M.kitPiece(kind, k, 0, 0, 0, o); k.s.updateMatrixWorld(true); return { k, g: k.s.children.find((c) => c.userData.kind) }; };
for (const who of ["earl", "rocco"]) { M.setNarrator(who); const { k, g } = piece("hero_statue", { text: "OUR MAYOR", near: 0.8 }), b = new THREE.Box3().setFromObject(g); let red = 0, n = 0; g.traverse((o) => { if (!o.isMesh || o.material.side === THREE.BackSide || !o.material.color) return; n++; const c = o.material.color; if (c.r > 0.5 && c.g < 0.15 && c.b < 0.15) red++; }); res["statue_" + who] = { top: b.max.y, red, n, head: !!(() => { let h = false; g.traverse((o) => { if (o.userData.head) h = true; }); return h; })() }; }
M.setNarrator("earl");
// los animales giran la cabeza hacia él, esté donde esté, sin partirse el cuello
res.turn = {}; for (const kind of ["reindeer", "cow", "moose", "camel", "bull", "dog"]) { const { k, g } = piece(kind, {}), h = g.userData.cara, yaw = (x, z) => { Object.assign(M.BEAT, { on: true, x, z }); k.ups.forEach((u) => u(1)); return h.rotation.y; }; res.turn[kind] = [yaw(2, 2), yaw(2, -2), yaw(3, -0.35)]; M.BEAT.on = false; }
console.log("JSON" + JSON.stringify(res));
"""


@pytest.fixture(scope="module")
def eng():
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    p = subprocess.run(["node", "--input-type=module", "-e", JS], cwd=RENDER, capture_output=True, text=True, timeout=240)
    assert "JSON" in p.stdout, p.stderr[-1500:]
    return json.loads(p.stdout.split("JSON", 1)[1])


def test_the_fast_box_is_the_same_box(eng):
    assert max(eng["box"]) < 1e-6, eng["box"]              # número a número la de Three
    assert eng["type"] == "BoxGeometry"                    # la nieve reconoce las cajas por el tipo: sin él, los regalos se quedaban sin nieve
    assert eng["seg"] == [1, 2, 3, 4]


def test_slabs_are_computed_once_and_handed_as_copies(eng):
    s = eng["slab"]
    assert s["same"] and s["hull"] and s["n"][0] == s["n"][1]
    assert abs(s["moved"][0] - s["moved"][1]) < 1e-6 and s["moved"][0] < 1.1     # moverla no estropea la guardada


def test_statue_is_the_hero_in_one_metal(eng):
    for who in ("earl", "rocco"):
        q = eng[f"statue_{who}"]
        assert q["head"] and q["n"] > 20 and q["red"] == 0, (who, q)
        assert q["top"] < 2.3, (who, q)                     # junto a él, la cara cae debajo del titular


def test_animals_turn_their_heads_to_him(eng):
    for kind, (front, back, ahead) in eng["turn"].items():
        assert front < -0.3 and back > 0.3 and abs(ahead) < 0.35, (kind, front, back, ahead)
