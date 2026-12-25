"""ACTUACIÓN CON VARIEDAD (25-12-2026): de pie nadie espera con los brazos colgando iguales, los gestos más repetidos tienen varias versiones y el vídeo no repite la misma
dos veces seguidas. Attitudes.ts, tools/acting.mjs y foley.variant."""
import json
import re
import shutil
import subprocess
from pathlib import Path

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
