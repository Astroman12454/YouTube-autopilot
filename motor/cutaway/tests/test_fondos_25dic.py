"""Segunda tanda del acabado de serie (24/25-12-2026, Luis: «las acciones, los escenarios, los personajes, toda esa parte mírala hasta el más mínimo detalle»):
fondos pintados con luz de ventana, suelos de interior, zapatos, orejas, coletas, humo de dibujo y una línea sin dientes ni recuadros."""
import json
import re
import subprocess
from pathlib import Path

import pytest

RENDER = Path(__file__).resolve().parents[1] / "render"
needs_node = pytest.mark.skipif(not (RENDER / "node_modules/esbuild").exists(), reason="sin node_modules (la sincronización con Rocco no los instala)")
SRC = RENDER / "src"
src = lambda n: (SRC / n).read_text(encoding="utf-8")
JS = r"""
import { build } from "esbuild"; import path from "node:path"; import { mkdtempSync } from "node:fs"; import os from "node:os"; import { pathToFileURL } from "node:url";
const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const out = path.join(mkdtempSync(path.join(os.tmpdir(), "fon-")), "s.mjs");
await build({ stdin: { contents: 'export {cartoonShoe, footprint} from "./Shoes"; export {curvedPatch, chinBeard, cartoonEar} from "./HeadBits"; export {ponyGeo, hairGeo, CUTS} from "./Hair"; export {puff} from "./FxShapes"; export * as THREE from "three";', resolveDir: path.resolve("src"), loader: "ts" }, bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "error" });
const M = await import(pathToFileURL(out).href), { THREE } = M, res = {};
const k = { mesh: (g, c, x, y, z, l, p) => { const m = new THREE.Mesh(g, new THREE.MeshToonMaterial({ color: c })); m.position.set(x, y, z); p.add(m); return m; } };
// cuántos triángulos miran hacia donde dice su normal, y cuántas aristas quedan sueltas (cerrado = ninguna)
const check = (g) => { const P = g.attributes.position, N = g.attributes.normal, I = g.index, n = I ? I.count : P.count, at = (i) => (I ? I.getX(i) : i), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3(), E = new Map(); let good = 0, all = 0;
  const key = (i) => [P.getX(i), P.getY(i), P.getZ(i)].map((v) => Math.round(v * 2e4)).join(",");
  for (let i = 0; i < n; i += 3) { const [x, y, z] = [at(i), at(i + 1), at(i + 2)]; a.fromBufferAttribute(P, x); b.fromBufferAttribute(P, y); c.fromBufferAttribute(P, z); m.fromBufferAttribute(N, x).add(new THREE.Vector3().fromBufferAttribute(N, y)).add(new THREE.Vector3().fromBufferAttribute(N, z));
    const f = b.clone().sub(a).cross(c.clone().sub(a)); if (f.length() < 1e-10) continue; all++; if (f.dot(m) > 0) good++; const q = [key(x), key(y), key(z)]; for (let j = 0; j < 3; j++) { const u = q[j], v = q[(j + 1) % 3]; if (u === v) continue; const e = u < v ? u + "|" + v : v + "|" + u; E.set(e, (E.get(e) ?? 0) + 1); } }
  g.computeBoundingBox(); const B = g.boundingBox; return { good: good / all, open: [...E.values()].filter((v) => v % 2).length, box: [B.min.x, B.max.x, B.min.y, B.max.y, B.min.z, B.max.z] }; };
for (const [n, o] of [["bota", { w: 0.098, z0: -0.1, z1: 0.245, bottom: -0.36, color: 0x7a4a22 }], ["pata", { w: 0.09, z0: -0.085, z1: 0.215, bottom: -0.31, color: 0x222226, paw: true }]]) { const g = new THREE.Group(); M.cartoonShoe(k, g, o); g.updateMatrixWorld(true); const B = new THREE.Box3().setFromObject(g); const parts = []; g.traverse((m) => { if (m.isMesh) parts.push(check(m.geometry)); }); res[n] = { low: B.min.y, z: [B.min.z, B.max.z], w: B.max.x - B.min.x, parts, n: parts.length }; }
res.pony = check(M.ponyGeo()); res.beard = check(M.chinBeard(0.306)); { const g = M.curvedPatch(0.3225, 0.21, 0.108, 0.87), P = g.attributes.position; let far = 0; for (let i = 0; i < P.count; i++) far = Math.max(far, Math.abs(Math.hypot(P.getX(i), P.getY(i), P.getZ(i)) - 0.3225)); res.patch = { far, ...check(g) }; }
{ const h = new THREE.Group(), e = M.cartoonEar(k, h, -0.29, 0.29, 0.06, 0xf2b88f); res.ear = { inner: e.children.length, paint: "CEL_PAINT" in (e.children[0].material.defines ?? {}) }; }
{ const g = new THREE.Group(), m = M.puff(g, 1, 0.2, 0xffffff); res.puff = { extra: "CEL_EXTRA" in m.material.defines, toon: "TOON" in m.material.defines, shadow: m.castShadow }; }
console.log(JSON.stringify(res));
"""


def run():
    out = subprocess.run(["node", "--input-type=module", "-e", JS], cwd=RENDER, capture_output=True, text=True, timeout=300)
    assert out.returncode == 0, out.stderr[-1500:]
    return json.loads(out.stdout.strip().splitlines()[-1])


@needs_node
def test_shoes_ears_and_hair_are_well_made():
    r = run()
    for n, bottom in (("bota", -0.36), ("pata", -0.31)):
        assert abs(r[n]["low"] - bottom) < 0.002, (n, r[n])                     # la suela, a la misma altura que antes: los pies no flotan ni se hunden
        for p in r[n]["parts"]:
            assert p["good"] > 0.985 and p["open"] == 0, (n, p)                  # cerrado y mirando hacia fuera: un agujero sale como un punto de tinta
    assert r["pata"]["n"] == 5                                                    # empeine, tres dedos y planta
    assert r["pony"]["good"] > 0.97 and r["pony"]["open"] == 0
    assert r["pony"]["box"][1] > 1.1                                              # la coleta sale por un lado de la cabeza: por detrás no se veía de frente
    assert r["beard"]["good"] > 0.99 and r["patch"]["far"] < 1e-4                 # parche cosido a la curva de la gorra
    assert r["ear"] == {"inner": 1, "paint": True}
    assert r["puff"] == {"extra": True, "toon": True, "shadow": False}


def test_rooms_with_windows_get_an_indoor_floor():
    """Las salas con ventanas llevaban el suelo de la calle: tierra con manchas de dos metros o losas de hormigón con grietas."""
    k, g, t = src("KitSets.ts"), src("Ground.ts"), src("Toon3D.tsx")
    i = k.index("if (p.windows && winX.length) { const back = A.wallWithHoles(")
    assert "finishPlainRoom(back, fl," in k[i:i + 1400]
    assert "cloth?: number): THREE.Mesh {" in t and "  return wall;\n}" in t
    assert "for (const o of [0, -S])" in g                                        # las tablas dan la vuelta: sin una raya de lado a lado cada 4 m


def test_smoke_is_drawn_not_a_pile_of_balls():
    for f in ("Pieces.ts", "Pieces2.ts", "Pieces3.ts", "Pieces4.ts", "KitSets.ts"):
        assert "see(k.ball(" not in src(f), f                                     # humo translúcido hecho de pelotas: usa puff() de FxShapes
    p = src("Pieces4.ts")
    fire = p[p.index("export function fireBreath("):][:1800]
    assert "puff(" in fire and "BEAT.mouth" in fire and "near: true" in fire       # la llamarada sale de la boca, no de al lado de la cara
    assert "BEAT.mouth = w1 && !insert ? mouthOf(e3.root) : null" in src("Toon3D.tsx")


def test_the_background_is_painted_only_where_nothing_moves():
    p, t = src("Paint.ts"), src("Toon3D.tsx")
    glsl = p[p.index("export const PAINT_GLSL"):]
    assert "if (id > 1.5" in glsl                                                 # el reparto y la gente, planos
    assert "abs(p0.y) < 0.04" in glsl and "d0 > 14." in glsl and "roomLimits" in glsl   # suelo, paredes y lo lejano: en un coche, la pintura se quedaría quieta
    assert "//" not in re.sub(r"\n\s*//[^\n]*", "", glsl).replace("https://", "")
    assert "PAINT_GLSL" in t and 'room && !tod && lights !== "party" ? 0.24 : 0' in t   # de noche o en una fiesta no entra sol por la ventana


def test_line_has_no_teeth_and_no_boxes():
    c = src("Cel.ts")
    assert "inkAt(vec2(1., 0.))" in c and "smoothstep(0.1, 0.84" in c              # la media con los vecinos quita los dientes de sierra
    assert "if (other && !some && !gap)" in c                                      # un rótulo del color de su caja no lleva un recuadro alrededor
    assert "smoothstep(0.7, 0.5, c)" in c                                          # el pliegue nace fino: de golpe salía a puntadas


def test_ponytail_swings_and_paths_have_no_manholes():
    c, d = src("Cartoon.ts"), src("Dressing.ts")
    assert 'o.userData.jig === "pony"' in c and 'g.userData.jig = "pony"' in src("Hair.ts")
    assert 'return "path"' in d and 'const road = kind === "paved"' in d
