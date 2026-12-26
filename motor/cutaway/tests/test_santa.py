"""Vídeo de Papá Noel (idea de Luis, 21-12-2026): reparto santa con su voz, gorro, renos, trineo y sitios nuevos."""
import json
from pathlib import Path

from cutaway.engine import validate as v
from cutaway.tests.refdata import mayday_only

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "cutaway/render/src"


def test_santa_is_cast_with_voice_everywhere():
    assert "santa" in v.CAST_NEW and "santa" in v.HATS
    ch = json.loads((ROOT / "channel.json").read_text())
    assert ch["humor"]["family"]["santa"]["voice"]
    for f, s in [("InfoScene.tsx", '"mocker", "santa", "margaret"]'), ("Comedy.tsx", '"mocker", "santa", "margaret"]'), ("Toon3D.tsx", '"grandma", "mocker", "santa", "margaret"] as const')]:
        assert s in (SRC / f).read_text(), f


def test_xmas_sets_and_props_exist():
    kit = {p["name"] for p in json.loads((SRC / "kit_places.json").read_text())["places"]}
    assert {"xmasden", "santayard", "elfcourt"} <= kit
    spec = (ROOT / "cutaway/spec.json").read_text()
    assert '"toon_xmasyard"' in spec and spec.count('"toon_santayard"') == 1
    ks = (SRC / "KitSets.ts").read_text()
    for p in ("reindeer(A, k", "sleigh(A, k", "fireplace(A, k", "chimney(A, k", "o.elf"):
        assert p in ks


@mayday_only   # el flujo auto-produce solo está en este repo (en ORYNAX es motor-*.yml)
def test_auto_produce_publishes_from_reviewed_commit():
    wf = (ROOT / ".github/workflows/auto-produce.yml").read_text()
    assert "ref: ${{ inputs.sha }}" in wf
