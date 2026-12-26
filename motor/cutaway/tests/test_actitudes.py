"""ACTUACIÓN CON VARIEDAD (25-12-2026): de pie nadie espera con los brazos colgando iguales, los gestos más repetidos tienen varias versiones y el vídeo no repite la misma
dos veces seguidas. Attitudes.ts, tools/acting.mjs y foley.variant."""
import json
import re
import shutil
import subprocess
from pathlib import Path

import numpy as np
import pytest

from cutaway.engine import foley

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "render/src"
ATT, BODY, INFO = ((SRC / n).read_text(encoding="utf-8") for n in ("Attitudes.ts", "Body.ts", "InfoScene.tsx"))
needs_node = pytest.mark.skipif(not (ROOT / "render/node_modules").exists() or not shutil.which("node"), reason="hace falta node con las dependencias del render")


def _counts() -> dict[str, int]:
    """Cuántas versiones hay de cada gesto en Attitudes.ts (contando la de siempre)."""
    body = ATT[ATT.index("export const VARIANTS"):ATT.index("/** Qué versión del gesto toca")]
    out = {}
    for m in re.finditer(r"^  (\w+): \[\n(.*?)^  \],", body, re.S | re.M):
        out[m.group(1)] = 1 + len(re.findall(r"^    \{ ", m.group(2), re.M))
    return out


def test_los_gestos_que_mas_se_repiten_tienen_varias_versiones():
    n = _counts()
    for pose in ("point", "cheer", "recoil", "shrug", "panic", "plead", "facepalm", "wave", "flex", "laugh", "dance"):
        assert n[pose] >= 3, f"{pose}: {n.get(pose)} versiones"
    assert n["point"] >= 4 and n["cheer"] >= 4 and n["dance"] >= 4


def test_el_sonido_sabe_que_version_se_ve():
    n = _counts()
    for pose, k in foley.VARIANTS.items():
        assert n[pose] == k, f"{pose}: {n[pose]} versiones en el dibujo y {k} en el sonido"
    # el botar de «cheer» solo suena en la versión que bota; el salto del susto cae con un golpe
    assert [e[1] for e in foley.events("cheer", 1.6, var=0)].count("thump") >= 2
    assert not [e for e in foley.events("cheer", 1.6, var=2)]
    assert "thump" in [e[1] for e in foley.events("recoil", 1.6, var=1)] and not foley.events("recoil", 1.6, var=0)
    # la misma cuenta que InfoScene: el primer uso empieza donde diga el titular, el siguiente es otra versión
    beats = [{"head": "HE WON", "hi": "THE TROPHY"}]
    s = foley.variety_seed(beats)
    assert 0 <= s < 97 and len({foley.variant("cheer", s + i) for i in range(4)}) == 4
    assert foley.variant("cheer", 2, prop="trophy") == 0   # con algo en la mano, el gesto de siempre
    assert "% 97" in INFO and "charCodeAt" in INFO and "_nth" in INFO and "_vs: vs" in INFO


def test_cada_animo_tiene_su_manera_de_estar_de_pie():
    table = ATT[ATT.index("export const MOOD_STANCES"):ATT.index("export const STANCE_S")]
    moods = set(re.findall(r"(\w+): \[", table))
    acting = (SRC / "Acting.ts").read_text(encoding="utf-8")
    listed = set(re.findall(r'"(\w+)"', acting[acting.index("export const MOODS"):acting.index("] as const")]))
    assert listed <= moods, listed - moods
    # y el cuerpo la usa: de pie o hablando, si no hay gesto a dos ni va sentado
    assert "attitudeBody(H)" in BODY and "attitudeHands(H, ps)" in BODY and "variantOf(H, ps)" in BODY and "freeHand(H, ps)" in BODY


@needs_node
def test_la_actuacion_no_da_tirones_ni_se_parece_a_si_misma():
    r = subprocess.run(["node", "tools/acting.mjs"], cwd=ROOT / "render", capture_output=True, text=True, timeout=600)
    assert r.returncode == 0, r.stderr[-800:]
    d = json.loads(r.stdout[r.stdout.index("{"):])
    assert not d["bad"], d["bad"][:8]


def test_el_casco_trae_el_traje_y_se_escribe_con_el_boli():
    suits, cartoon, hold, pets = ((SRC / n).read_text(encoding="utf-8") for n in ("Suits.ts", "Cartoon.ts", "Hold2.ts", "Pets.ts"))
    assert "suitPass(root, hat && hats[hat] ? hat : undefined, hatKit)" in cartoon and 'hat === "helmet"' in suits and "userData.tail" in suits
    # la libreta se coloca al final: cuelga del antebrazo que escribe, que se mueve antes
    w = hold[hold.index("export function writeOn"):hold.index("export function padAtRest")]
    assert w.rindex("handTo(LA") < w.index("o.position.copy(") and "userData.pen" in w and "userData.line" in w
    assert "head.scale.setScalar(big)" in pets


def test_segunda_tanda_de_gestos_y_sus_sonidos():
    """25-12-2026: mirar, gritar, tiritar, cruzarse de brazos, taparse, aplaudir y el pulgar tenían una sola manera, y el susto y la celebración, que salen en casi todos los vídeos, pocas."""
    n = _counts()
    for pose, k in {"look": 4, "scream": 4, "shiver": 3, "cross_arms": 3, "cover": 3, "clap": 3, "thumbs_up": 3, "cheer": 6, "recoil": 6}.items():
        assert n[pose] >= k, f"{pose}: {n.get(pose)}"
    for name, v in {"STRUM_W": foley.STRUM_W, "HEEL_S": foley.HEEL_S, "STOMP_W": foley.STOMP_W, "SLOW_CLAP_S": foley.SLOW_CLAP_S, "RUB_S": foley.RUB_S, "RUB_W": foley.RUB_W}.items():
        assert re.search(rf"\b{name} = {v}\b", ATT), name   # el sonido, con el mismo compás que el dibujo
    # las que solo valen con un ánimo, iguales en el dibujo y en el sonido
    body = ATT[ATT.index("export const VARIANTS"):ATT.index("/** Qué versión del gesto toca")]
    clap = body[body.index("  clap: ["):body.index("  thumbs_up: [")]
    only = [set(re.findall(r'"(\w+)"', m)) for m in re.findall(r"only: \[([^\]]*)\]", clap)]
    assert only == [foley.ONLY_MOODS[("clap", 1)], foley.ONLY_MOODS[("clap", 2)]]
    assert foley.variant("clap", 1, mood="smug") == 1 and foley.variant("clap", 1, mood="happy") == 2 and foley.variant("scream", 1, mood="angry") == 2
    assert [e[1] for e in foley.events("clap", 2.0, var=1)].count("slap") == 3
    assert "riff" in [e[1] for e in foley.events("cheer", 1.6, var=4)] and np.isfinite(foley.riff(3)).all()
    assert [e[1] for e in foley.events("look", 3.0, var=1)] == ["rub"] and np.isfinite(foley.rub(3)).all()


@needs_node
def test_los_ojos_tambien_actuan():
    """Luis, 24-12-2026: «los personajes… hasta el más mínimo detalle». Reírse, besar, bostezar, tirar con fuerza o guiñar con los ojos abiertos como platos."""
    code = """
import { build } from "esbuild"; import { pathToFileURL } from "node:url"; import path from "node:path"; import os from "node:os"; import { rmSync } from "node:fs";
const out = path.join(os.tmpdir(), `ojos-${process.pid}.mjs`); await build({ stdin: { contents: 'export { POSE_EYES, VARIANTS } from "./Attitudes"; export { setUpgrades } from "./upgrades";', resolveDir: path.resolve("src"), loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: out, external: [], logLevel: "error" });
const M = await import(pathToFileURL(out).href); rmSync(out, { force: true }); const P = M.POSE_EYES, at = (k, bt, md = "happy", p = {}) => P[k](bt, p, md);
const own = Object.entries(M.VARIANTS).flatMap(([k, L]) => L.map((v, i) => (v.eyes ? [k, i + 1, [...Array(80)].map((_, j) => v.eyes(j / 20)?.shut ?? 0)] : null)).filter(Boolean));
console.log(JSON.stringify({ laugh: [at("laugh", 0.05)?.shut ?? 0, at("laugh", 1)?.shut ?? 0, at("laugh", 1, "evil")?.shut ?? 0], kiss: at("kiss", 0.4).shut, kiss2: [at("kiss", 1.0, "love", { pair: 1 })?.shut ?? 0, at("kiss", 2.2, "love", { pair: 1 })?.shut ?? 0], hug: [at("hug", 1).shut, at("hug", 1, "sad").shut], wink: at("thumbs_up", 0.7), own }));
"""
    f = ROOT / "render/tools/_ojos_test.mjs"; f.write_text(code, encoding="utf-8")
    try:
        r = subprocess.run(["node", str(f)], cwd=ROOT / "render", capture_output=True, text=True, timeout=300)
    finally:
        f.unlink(missing_ok=True)
    assert r.returncode == 0, r.stderr[-900:]
    d = json.loads(r.stdout.strip().splitlines()[-1])
    assert d["laugh"] == [0, 2, 0] and d["kiss"] == 3 and d["kiss2"] == [3, 0] and d["hug"] == [2, 3] and d["wink"] == {"shut": 2, "only": 1}
    for pose, i, seen in d["own"]:   # ninguna versión los deja cerrados todo el rato: el público tiene que verle los ojos
        assert seen[0] == 0 and seen.count(0) >= 0.2 * len(seen), (pose, i, seen)
    eyes = (SRC / "ClayEyes.ts").read_text(encoding="utf-8")
    assert 'p.take === "eyes_pop"' in eyes and "act?.only && act.only !== side" in eyes   # con los ojos fuera o con dólares, no se cierran; el guiño, uno solo


@needs_node
def test_las_manos_rapidas_dejan_trazo_y_las_lentas_no():
    """Smear.ts: unos trazos blancos por donde acaba de pasar la mano. Nada con la mano quieta, ni si un paso posterior (volante, manillar) se la ha llevado a otro sitio; y el mismo segundo da siempre el mismo dibujo."""
    code = """
import { build } from "esbuild"; import { pathToFileURL } from "node:url"; import path from "node:path"; import os from "node:os"; import { rmSync } from "node:fs";
const out = path.join(os.tmpdir(), `trazos-${process.pid}.mjs`); await build({ stdin: { contents: 'export * from "./Smear"; export { setUpgrades } from "./upgrades"; export * as THREE from "three";', resolveDir: path.resolve("src"), loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: out, logLevel: "error" });
const { buildSmears, strandWidth, THREE } = await import(pathToFileURL(out).href); rmSync(out, { force: true });
const run = (vel, moved = 0, near = 6) => { const s = new THREE.Scene(), root = new THREE.Group(), sh = new THREE.Group(), h = new THREE.Group(); sh.userData.armSide = 1; h.userData.handRig = true; sh.add(h); root.add(sh); s.add(root); const cam = new THREE.PerspectiveCamera(); cam.position.set(0, 1.3, near); cam.updateMatrixWorld(true);
  const pose = (dt) => { const a = 1.2 - vel * dt; sh.position.set(0, 1.3, 0); h.position.set(0.6 * Math.cos(a), 0.6 * Math.sin(a), 0); }, S = buildSmears(s); S.past(1, root, pose); pose(0); S.here(1); if (moved) h.position.x += moved; S.draw(cam);
  const on = s.children.filter((o) => o.isMesh && o.visible); const box = new THREE.Box3(); on.forEach((m) => { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); }); S.draw(cam);
  return { n: on.length, box: on.length ? [box.min.toArray(), box.max.toArray()] : null, after: s.children.filter((o) => o.isMesh && o.visible).length, hand: h.getWorldPosition(new THREE.Vector3()).toArray(), pos: on[0] ? [...on[0].geometry.attributes.position.array] : [] }; };
console.log(JSON.stringify({ slow: run(1), fast: run(9), again: run(9), pinned: run(9, 0.4), close: run(9, 0, 1.1), w: [0, 0.3, 0.7, 1].map(strandWidth) }));
"""
    f = ROOT / "render/tools/_trazos_test.mjs"; f.write_text(code, encoding="utf-8")
    try:
        r = subprocess.run(["node", str(f)], cwd=ROOT / "render", capture_output=True, text=True, timeout=300)
    finally:
        f.unlink(missing_ok=True)
    assert r.returncode == 0, r.stderr[-900:]
    d = json.loads(r.stdout.strip().splitlines()[-1])
    assert d["slow"]["n"] == 0 and d["fast"]["n"] == 6 and d["pinned"]["n"] == 0 and d["fast"]["after"] == 0   # y si en el fotograma siguiente nadie se mueve, desaparecen
    assert d["fast"] == d["again"] and d["close"]["n"] == 0   # en un primer plano, las rayas cruzaban el cuadro de lado a lado (26-12-2026)
    lo, hi = d["fast"]["box"]
    assert 0.25 < hi[0] - lo[0] < 0.75, d["fast"]   # a lo largo del camino, no por toda la pantalla
    hand, pts = d["fast"]["hand"], [d["fast"]["pos"][i:i + 3] for i in range(0, len(d["fast"]["pos"]), 3)]
    assert min(sum((a - b) ** 2 for a, b in zip(hand, q)) ** 0.5 for q in pts) > 0.07   # sin pisar la mano: se dibuja por encima de todo
    assert d["w"][0] == 0 and d["w"][2] > d["w"][1]
    toon = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    assert "smears?.draw(c)" in toon and toon.index("smears!.past(1, e3.root, body3)") < toon.index("body3(0)") and 'TRAIL_OFF = new Set(["walk", "run"' in toon
    assert toon.count("!!smears && bt >= BACK_S && !insert") == 2   # recién cortado el plano, no: serían las rayas del plano de antes
