"""Grupos, caricaturas, alma y planos de detalle (25-12-2026, sesión del aspecto de serie). Cada prueba guarda un fallo que se vio en pantalla."""
import json
import os
import re
import subprocess
from pathlib import Path

import pytest

RENDER = Path(__file__).resolve().parents[1] / "render"
SRC = RENDER / "src"
needs_node = pytest.mark.skipif(not (RENDER / "node_modules").exists(), reason="sin node_modules")
CROWD = (SRC / "Crowd3D.ts").read_text(encoding="utf-8")
TOON = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")


def _node(code: str, extra: str = "") -> dict:
    """Ejecuta un trozo de JS con el motor empaquetado (sin navegador). `extra`: más `export` de módulos del motor, que quedan en `MOD`."""
    if not (RENDER / "node_modules/esbuild").exists():
        pytest.skip("sin dependencias del render")      # en ORYNAX el paso del motor corre sin ellas
    head = """
import { build } from "esbuild"; import path from "node:path"; import { mkdtempSync, rmSync } from "node:fs"; import os from "node:os"; import { pathToFileURL } from "node:url";
const ctx = new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 10 }) : k === "getImageData" ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : /Gradient$/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
const dirT = mkdtempSync(path.join(os.tmpdir(), "grupos-")), out = path.join(dirT, "s.mjs"); process.on("exit", () => rmSync(dirT, { recursive: true, force: true }));
await build({ stdin: { contents: 'export {__rigTest as R} from "./Toon3D"; export {setUpgrades} from "./upgrades"; export {cloneRig} from "./CelFx"; export * as F from "./Framing"; export * as WL from "./WallLife"; export * as NM from "./Named"; export * as CT from "./Cartoon"; export * as SH from "./Shops"; export {PROPS as PIECES} from "./KitSets"; export * as THREE from "three";', resolveDir: "src" }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error",
  loader: { ".wasm": "binary", ".woff2": "dataurl", ".ttf": "dataurl", ".png": "dataurl", ".jpg": "dataurl" }, banner: { js: 'import {createRequire as __cr} from "node:module"; const require=__cr(import.meta.url);' } });
const MOD = await import(pathToFileURL(out).href), { R, F, WL, NM, CT, SH, PIECES, setUpgrades, cloneRig, THREE } = MOD; setUpgrades(["clay_depth", "tight_frame", "cast_v2", "body_v2", "hero_body", "hd_3d", "cel_look"]);
"""
    f = RENDER / "tools" / f"_grupos_{os.getpid()}_test.mjs"   # uno por proceso: las pruebas van en paralelo
    f.write_text(head.replace('export * as THREE from "three";', extra + ' export * as THREE from "three";') + code, encoding="utf-8")
    try:
        r = subprocess.run(["node", str(f)], cwd=RENDER, capture_output=True, text=True, timeout=240)
    finally:
        f.unlink(missing_ok=True)
    assert r.returncode == 0, r.stderr[-1500:]
    return json.loads(r.stdout.strip().splitlines()[-1])


@needs_node
def test_a_la_gente_se_la_ve_y_esta_sentada():
    """«The whole office…» y se veían dos: las mallas fundidas del zócalo y de las ventanas no dejaban sitio detrás de él en los interiores."""
    r = subprocess.run(["node", "tools/crowd_seen.mjs", "toon_office,toon_bar,toon_courtroom,toon_boardroom", "cheer,sit_around"], cwd=RENDER, capture_output=True, text=True, timeout=280)
    lines = [x for x in r.stdout.splitlines() if "se ven" in x]
    assert len(lines) == 16, r.stdout[-800:] + r.stderr[-800:]
    seen = {x.split(":")[0]: int(re.search(r"se ven (\d+)", x).group(1)) for x in lines}
    assert all(n >= 2 for n in seen.values()), seen
    assert seen["toon_office cheer fx 0.5"] >= 4 and seen["toon_bar cheer fx 0.5"] >= 6 and seen["toon_courtroom cheer fx 0.3"] >= 5
    assert all("sin asiento 0" in x for x in lines if "sit_around" in x), lines


def test_las_mallas_fundidas_no_son_obstaculos():
    assert "if (!m.userData.merged) own.push(q);" in CROWD and "solids = boxes.own.filter" in CROWD
    assert "|| !q.visible) return;" in CROWD   # la silla quitada por estar pegada al protagonista no sienta a nadie en el aire


@needs_node
def test_cada_sitio_su_gente_y_nunca_gemelos():
    r = _node("""
const spec = (i, k) => R.buildCrowd && R.crowdFolk ? i : i, res = {};
for (const p of ["toon_office", "toon_bar", "toon_street", "toon_gym", "toon_stadium", "toon_cafe"]) res[p] = R.crowdFolk(p, R.crowdKind(p, "cheer"), 12);
console.log(JSON.stringify(res));
""")
    firsts = [tuple(v[:2]) for v in r.values()]
    assert len(set(firsts)) == len(firsts), firsts            # en cada sitio, otros
    assert all(len(set(v)) == 12 for v in r.values())
    assert "near.some((b) => (b.hair === a.hair" in TOON


@needs_node
def test_las_caricaturas_son_gente_del_reparto():
    """Eran una bola con una cabecita y brazos sueltos: en el acabado de serie parecían de otra serie."""
    r = _node("""
const res = {}; for (const t of ["tourist", "texan", "frat", "karen", "gymbro", "fan", "florida", "influencer"]) { const k = new R.Kit(); k.s = new THREE.Scene(); const c = R.buildCaricature(k, t); c.pose(1.3, 0, 0, 1, 0); c.root.updateMatrixWorld(true);
  let head = 0, hands = 0; c.root.traverse((o) => { if (o.userData.head) head++; if (o.userData.handRig) hands++; }); const b = new THREE.Box3().setFromObject(c.root); res[t] = { head, hands, w: b.max.x - b.min.x, cel: !!c.root.userData.celActor }; }
console.log(JSON.stringify(res));
""")
    assert len(r) == 8
    for t, v in r.items():
        assert v["head"] == 1 and v["hands"] >= 2 and v["cel"], (t, v)
        assert v["w"] < 2.4, (t, v)


@needs_node
def test_copiar_un_personaje_no_vuelca_sus_notas():
    """El alma y los clones pedían 3 GB (three copia `userData` por JSON y ahí hay piezas enteras) y tumbaban el navegador."""
    r = _node("""
const k = new R.Kit(), e = R.buildEarl3D(k); const t0 = Date.now(), c = R && cloneRig(e.root), ms = Date.now() - t0; let heavy = 0, kept = 0; c.traverse((o) => { for (const v of Object.values(o.userData)) if (v && typeof v === "object") heavy++; });
e.root.traverse((o) => { if (o.userData.arms || o.userData.handRig) kept++; }); console.log(JSON.stringify({ ms, heavy, kept }));
""")
    assert r["heavy"] == 0 and r["kept"] >= 1 and r["ms"] < 4000, r
    for f in ("CelFx.ts", "Cartoon.ts", "Toon3D.tsx"):
        s = (SRC / f).read_text(encoding="utf-8")
        assert s.count("clone(true)") == (1 if f == "CelFx.ts" else 0), f


def test_lo_que_se_lee_en_el_detalle_queda_encima_del_subtitulo():
    fr, pp = (SRC / "Framing.ts").read_text(encoding="utf-8"), (SRC / "Papers.ts").read_text(encoding="utf-8")
    assert "export const textsUp = (" in fr and "head - (CLEAN ? CLEAN_SAFE : LIFT_TOP)" in fr          # sube lo que deja el titular: la cara de la pieza no se mete debajo
    assert "m.userData.plate = h / 2" in TOON and "m.userData.page = 0.45 * P.h" in pp
    assert "|| m.userData.plate && m.parent !== k.s) continue;" in TOON              # las placas no se funden: se apagan solas si les cae encima el subtítulo
    assert "camBlockers(b.s, c.position, [e3.root, pov.g," in TOON                    # los brazos en primera persona se quitaban por estar «pegados a la cámara»


def test_el_cartel_va_en_las_manos_y_el_portatil_en_la_mesa():
    assert "if (sign) holdBoth(sign, [LA, RA], head" in TOON and "sign.position.y = 0.05" not in TOON
    assert "after: laptop ?" in TOON and "m.after?.(boost && s.desk ? s.desk" in CROWD


def test_todos_lloran_cuando_se_dice():
    import sys
    sys.path.insert(0, str(RENDER.parents[1]))
    from cutaway.engine import validate as V
    assert "cry" in V.CROWD_ACTS and any("cry" in ok and re.search(r"\b(?:" + v + r")\b", "everybody is crying") for v, ok in V._CROWD_VERBS)
    ep = {"format": "humor", "episode_id": "2026-12-27-x-01-en", "scenes": [{"id": "a", "narration": "Everybody is crying.", "visual": {"bg": "toon_office", "beats": [{"at": 0, "crowd": "cheer:6"}]}}]}
    errs: list = []
    V._crowd_rules(ep, errs)
    assert any("crying" in e for e in errs), errs
    ep["scenes"][0]["visual"]["beats"][0]["crowd"] = "cry:6"
    errs = []
    V._crowd_rules(ep, errs)
    assert not errs, errs
