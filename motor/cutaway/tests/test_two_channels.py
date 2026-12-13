"""Motor común para 2 canales (Luis, 13-12-2026): el humor usa el personaje y la voz del canal (channel.json → humor)."""
import json
from pathlib import Path

from cutaway.engine import validate

ROOT = Path(__file__).resolve().parents[2]


def test_humor_needs_the_channel_narrator():
    ep = {"format": "humor"}
    errs: list[str] = []
    validate._channel_humor_rules(ep, errs, {"brand": "ORYNAX", "humor": {"narrator": None}})
    assert errs and "no tiene personaje" in errs[0]
    errs = []
    validate._channel_humor_rules(ep, errs, {"brand": "X", "humor": {"narrator": "earl"}})
    assert not errs


def test_this_channel_has_its_narrator_and_voice():
    ch = json.loads((ROOT / "channel.json").read_text(encoding="utf-8"))
    h = ch.get("humor") or {}
    if h.get("narrator") is None:      # canal que aún no ha elegido personaje (no puede renderizar humor)
        return
    assert h["narrator"] in validate.NARRATORS and h.get("voice")


def test_validator_and_renderer_know_the_same_narrators():
    import re
    src = (ROOT / "cutaway/render/src/Toon3D.tsx").read_text(encoding="utf-8")
    names = set(re.findall(r"(\w+): buildEarl3D|(\w+): build\w+3D", re.search(r"export const NARRATORS = \{([^}]*)\}", src).group(1)))
    found = {a or b for a, b in names}
    assert found == validate.NARRATORS, (found, validate.NARRATORS)
