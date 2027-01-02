"""Lo que entró el 29-12-2026 (Luis: «mete todas»): movimientos grabados de personas, manos que se cierran, avisos de lo que no toca y efectos que se oyen en el móvil."""
import json
import re
import shutil
import subprocess
from pathlib import Path

import numpy as np
import pytest

from cutaway.engine import dances, ensayo, mixdown, validate

ROOT = Path(__file__).resolve().parents[1]
RENDER, SRC = ROOT / "render", ROOT / "render/src"
needs_node = pytest.mark.skipif(not (RENDER / "node_modules").exists() or not shutil.which("node"), reason="hace falta node con las dependencias del render")


def _tool(name: str) -> str:
    p = subprocess.run(["node", f"tools/{name}"], cwd=RENDER, capture_output=True, text=True, timeout=400)
    assert p.returncode == 0, p.stderr[-1500:]
    return p.stdout.strip().splitlines()[-1]


@needs_node
def test_los_bailes_grabados_pisan_el_suelo_y_no_dan_saltos():
    rows = json.loads(_tool("reel_check.mjs")); assert len(rows) == 20   # cuatro cuerpos, cinco grabaciones
    for r in rows:
        assert r["sink"] > -0.01 and r["air"] < 0.2, r       # nada bajo el suelo; en el aire, solo los saltos del ruso
        assert r["jump"] < 0.25, r                           # metros en un fotograma, vuelta a empezar incluida


def test_los_datos_van_con_su_aviso_y_los_nombres_coinciden():
    notice = (SRC / "real/NOTICE.md").read_text(encoding="utf-8"); assert "mocap.cs.cmu.edu" in notice and "MIT License" in notice and "no se pueden revender" in notice
    clips = {p.stem for p in (SRC / "real").glob("*.json")}; assert all(f"`{c}`" in notice for c in clips), clips
    for p in (SRC / "real").glob("*.json"):
        f = json.loads(p.read_text(encoding="utf-8"))["f"]; assert len(f) > 60 and {len(r) for r in f} == {42}, p.name
    reels = (SRC / "Reels.ts").read_text(encoding="utf-8"); ts = dict(re.findall(r"(\w+): (\d)", reels[reels.index("DANCES"):reels.index("};", reels.index("DANCES"))])); assert {k: int(v) for k, v in ts.items()} == dances.NAMES
    att = (SRC / "Attitudes.ts").read_text(encoding="utf-8"); body = att[att.index("  dance: ["):att.index("  look: [", att.index("  dance: ["))]
    assert [m for m in re.findall(r'reel\("(\w+)"', body)] == ["rusa", "repollo", "pollo", "charleston"] and len(re.findall(r"^    \{ ", body, re.M)) == max(dances.NAMES.values())


def test_si_la_frase_nombra_un_baile_se_ve_ese():
    assert dances.told("Grandma does the chicken dance on the table") == "chicken" and dances.told("He starts Russian dancing") == "russian" and dances.told("You do the twist") == "twist"
    assert dances.told("You move to Charleston, South Carolina") is None or dances.told("a flight to Charleston, SC") is None
    assert dances.told("You dance all night") is None
    ep = {"scenes": [{"id": "s1", "visual": {"beats": [{"graphic": [{"type": "mascot", "pose": "dance", "dance": "polka"}]}]}}]}; errs: list[str] = []; validate._dance_rules(ep, errs); assert errs
    ep["scenes"][0]["visual"]["beats"][0]["graphic"][0]["dance"] = "russian"; errs.clear(); validate._dance_rules(ep, errs); assert not errs


@needs_node
def test_la_mano_se_cierra_sobre_lo_que_lleva():
    r = json.loads(_tool("grip_check.mjs")); near = [q for q in r["fit"] if q["fits"]]; assert len(near) >= 12
    close = [q for q in near if min(abs(a) for a in q["air"]) < 0.03]; assert len(close) >= len(near) - 2, [q for q in near if q not in close]   # metros entre la piel del dedo y el objeto
    assert all(a > -0.035 for q in near for a in q["air"]), near      # ningún dedo lo atraviesa
    assert r["jump"]["on"] < 0.31, r["jump"]
    val = (ROOT / "engine/validate.py").read_text(encoding="utf-8"); assert 'ups.append("grip_fit")' in val and '"grip_fit"' in (SRC / "upgrades.ts").read_text(encoding="utf-8")


def test_el_ensayo_avisa_de_la_mano_que_asoma_y_de_quien_llega_antes_que_su_coche():
    # 2-1-2027: riéndose dentro del autobús, la mano de Rocco salía por la chapa; y su madre flotaba en la calle, con el volante en las manos, medio segundo antes de que llegara la furgoneta. En las hojas de planos no se veía ninguno de los dos
    rows = [{"id": "s14|1", "f": f, "poke": [["hero", "bus_tail", 0.2]]} for f in (1824, 1836)] + [{"id": "s6|1", "f": 615, "antes": ["mom#1"]}] + [{"id": "s2|0", "f": 96, "poke": [["hero", "sofa", 0.1]], "cortados": ["cop"]}]
    assert ensayo.loose(rows)["poke"] == [(1824, "hero", "bus_tail", 0.2)] and ensayo.waists(rows) == [(615, 2, "mom#1")]
    air, ts = (SRC / "EnsayoAir.ts").read_text(encoding="utf-8"), (SRC / "Ensayo.ts").read_text(encoding="utf-8"); assert "export function pokes(" in air and "poke: quick ? pokes(" in ts and "f - ENTRY.f0 === 5" in ts


def test_el_ensayo_avisa_de_lo_que_flota():
    rows = [{"id": "a|0", "f": f, "air": [["brother#1", "stand", 0.17]], "hold": [["hero", "coffee", 0.2]]} for f in (12, 24)] + [{"id": "b|1", "f": 60, "air": [["cop", "stand", 0.3]], "flick": [["rug", "floor", 5]]}]
    L = ensayo.loose(rows); assert L["air"] == [(12, "brother", "stand", 0.17)] and L["hold"] == [(12, "hero", "coffee", 0.2)] and L["flick"] == [(60, "rug", "floor", 5)]   # una sola vez es un gesto, no un fallo
    ts = (SRC / "Ensayo.ts").read_text(encoding="utf-8"); assert f"AIR_EVERY = {ensayo.AIR_EVERY}" in ts and "airOf(" in (SRC / "Toon3D.tsx").read_text(encoding="utf-8")


def test_cada_efecto_se_oye_sobre_la_voz_y_la_musica():
    sr = mixdown.SR; rng = np.random.default_rng(3); n = 3 * sr; t = np.arange(n) / sr
    bed = np.repeat((0.05 * rng.standard_normal(n))[:, None], 2, axis=1); S = np.zeros((n, 2))
    for at, amp in ((0.5, 0.3), (1.8, 0.0042)):
        i = int(at * sr); w = np.exp(-np.arange(int(0.2 * sr)) / (0.05 * sr)) * np.sin(2 * np.pi * 1500 * t[: int(0.2 * sr)]) * amp; S[i:i + len(w)] += w[:, None]
    spots = [(0.5, 0.65), (1.8, 1.95)]; g, had = mixdown.audible(S, bed, spots)
    assert had[0] > 10 and had[1] < mixdown.HEARD and g[182:190].max() > 1.3 and g[40:70].max() < 1.02 and g.max() <= 10 ** (mixdown.LIFT / 20) + 1e-6
    found = mixdown.effects(S * np.array([1, 1])); assert found and abs(found[0][0] - 0.5) < 0.03 and mixdown.effects(np.zeros((sr, 2))) == []
