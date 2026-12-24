"""24-12-2026 (Luis: «mira entero el motor y mejóralo todo lo que puedas»): diseño del reparto, ropa, pelo y línea de tinta."""
from pathlib import Path
import json
import subprocess

import pytest

RENDER = Path(__file__).parents[1] / "render"
SRC = RENDER / "src"
TOON = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")


def node(entry: str, code: str) -> dict:
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")
    p = subprocess.run(["node", "-e", """
const T = require("three");
const {outputFiles} = require("esbuild").buildSync({stdin: {contents: %s, resolveDir: process.cwd()}, bundle: true, format: "cjs", platform: "node", external: ["three"], write: false});
const M = new Function("module", "require", outputFiles[0].text + "; return module.exports;")({}, require);
%s""" % (json.dumps(entry), code)], cwd=RENDER, capture_output=True, text=True)
    assert p.returncode == 0, p.stderr[-1500:]
    return json.loads(p.stdout.strip().splitlines()[-1])


def test_edges_are_smoothed_after_the_ink():
    """La línea de tinta se pintaba después de suavizar los bordes y salía a escalones: ahora se suaviza la imagen ya terminada."""
    i = TOON.index("function renderCavity(")
    body = TOON[i:i + 2600]
    assert body.index("r.setRenderTarget(p.rtF); r.render(p.scene, p.cam);") < body.index("p.quad.material = p.fmat; r.setRenderTarget(null);")
    assert "sRGBTransferOETF(" in TOON and "THREE.NoBlending" in TOON
    assert "minFilter: THREE.NearestFilter" in TOON            # normales sin mezclar: una línea, no dos con un hueco


def test_outline_is_one_dark_line_without_rings():
    ink = TOON.split("const INK_GLSL = `")[1].split("`;")[0]
    assert "vec3(0.012, 0.01, 0.016)" in ink and "smoothstep(7., 22., d0)" in ink   # de cerca casi negra, a lo lejos suave
    assert "n0.z * 2. - 1." in ink                                                  # sin segunda raya en los cantos redondos
    assert "gl_Position.z = back.z / back.w * gl_Position.w" in TOON                 # la cáscara no asoma alrededor de narices y orejas
    assert TOON.count("faceMat(ft)") == 5 and "alphaTest: 0.02" in TOON


def test_hair_is_a_closed_mass_that_leaves_the_face_clear():
    r = node('export * from "./src/Hair";', """
const out = {};
for (const [name, cut] of Object.entries(M.CUTS)) { const g = M.hairGeo(cut), P = g.attributes.position; let bad = 0, low = 9, r = 0;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (![x, y, z].every(Number.isFinite)) bad++;
    const R = Math.hypot(x, y, z); r = Math.max(r, R); if (Math.abs(Math.atan2(x, z)) < 0.35 && z > 0 && R > 1.02) low = Math.min(low, y); }
  out[name] = { bad, low, r, n: P.count }; }
console.log(JSON.stringify(out));""")
    for name, v in r.items():
        assert v["bad"] == 0 and v["r"] < 2.4, (name, v)
        assert v["low"] > 0.28, (name, v)                      # el flequillo nunca baja hasta los ojos


def test_clothes_sit_on_the_body():
    """Tirantes, corbatas y bolsillos siguen la curva del tronco: ni flotan ni se hunden."""
    r = node('export * from "./src/Wear";', """
const T1 = { r: M.profile([[0.001,-0.04],[0.175,-0.035],[0.185,0.02],[0.18,0.16],[0.19,0.3],[0.208,0.44],[0.21,0.52],[0.19,0.6],[0.14,0.67],[0.07,0.71],[0.001,0.72]]), sx: 1.4, sz: 0.97, y0: -0.04, y1: 0.72 };
const off = (g, top) => { const P = g.attributes.position; let lo = 9, hi = -9; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (y < 0.05 || y > top) continue; const d = Math.hypot(x / T1.sx, z / T1.sz) - T1.r(y); lo = Math.min(lo, d); hi = Math.max(hi, d); } return [lo, hi]; };
console.log(JSON.stringify({ patch: off(M.patch(T1, (v) => [0.1 + 0.4 * v, -0.05, 0.05]), 0.6), strap: off(M.strap(T1, 0.1, 0.115, 0.042, 0, 0.69), 0.6), coat: off(M.openCoat(T1, -0.03, 0.7, () => 0.2), 0.6) }));""")
    for name, (lo, hi) in r.items():
        assert -0.03 < lo and 0.004 < hi < 0.04, (name, lo, hi)


def test_both_worlds_dress_by_role():
    roles = (SRC / "Roles.ts").read_text(encoding="utf-8")
    for f in ("copShirt", "jacket", "apron", "braces", "policeCap", "santaHat", "santaBeard", "stethoscope"):
        assert f"export function {f}(" in roles
    rac = TOON[TOON.index("export const RACCOON_FAMILY"):TOON.index("function buildRocco3D(")]
    for role in ("cop", "boss", "doctor", "cashier", "santa", "dad"):
        assert f'role: "{role}"' in rac
    fam = TOON[TOON.index("function buildFamily3D("):TOON.index("export const FAMILY_WHO")]
    assert "combHair(k, head, sp.hair" in fam and "copShirt(k, torso, TF" in fam and "santaHat(k, head" in fam


def test_background_people_have_drawn_faces_and_different_clothes():
    fig = (SRC / "ClayFigures.ts").read_text(encoding="utf-8")
    assert "function faceMaterial(" in fig and "hairGeo(" in fig and "beardGeo(" in fig
    kit = (SRC / "KitSets.ts").read_text(encoding="utf-8")
    assert "mood: o.mood ?? Math.floor(rr(15) * 4)" in kit and "wear: o.wear ??" in kit
    assert 'sp.hat = "police"' in TOON                         # los policías de un grupo, con su gorra de plato
