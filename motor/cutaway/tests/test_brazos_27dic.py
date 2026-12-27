"""Los brazos no se meten en el cuerpo (27-12-2026, Luis: «hay veces que los brazos de los personajes atraviesan a la persona y eso no puede ser»). `Clear.ts`, medido con `tools/arm_through.mjs`."""
import re
import shutil
import subprocess
from pathlib import Path

import pytest

RENDER = Path(__file__).resolve().parents[1] / "render"


@pytest.mark.skipif(not shutil.which("node") or not (RENDER / "node_modules" / "three").exists(), reason="sin node")
@pytest.mark.parametrize("who", ["earl", "rocco"])
def test_ningun_gesto_mete_el_brazo_en_el_cuerpo(who):
    out = subprocess.run(["node", "tools/arm_through.mjs", who], cwd=RENDER, capture_output=True, text=True, timeout=300)
    got = [int(n) for n in re.findall(r": (\d+) de \d+ con el brazo dentro", out.stdout)]
    assert len(got) == 2, out.stderr[-600:]
    assert got[0] == 0, out.stdout[:900]
    assert got[1] <= 20, out.stdout[:1200]   # al pasar de un gesto a otro, algún fotograma roza (antes, 240 de 416)


def test_se_aplica_a_todo_el_reparto():
    toon = (RENDER / "src" / "Toon3D.tsx").read_text(encoding="utf-8")
    assert 'if (has("clean_frame")) clearArms(root);' in toon
