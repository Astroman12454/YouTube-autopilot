"""Lo que se narra se ve y sin datos reales (Luis, 21-12-2026 19:03)."""
import copy
import json
from pathlib import Path

from cutaway.engine import validate as V

ROOT = Path(__file__).resolve().parents[1]


def test_seen_and_no_facts_rules():
    """Luis 21-12-2026: lo narrado se ve (un beat por frase y verbos enseñados) y nunca datos reales; desde el 22-12."""
    ep = json.loads((ROOT.parent / "episodes/2026-12-21-gym-cancel-01-en.json").read_text())
    assert not [e for e in V.validate(ep) if "se narra se ve" in e or "datos reales" in e]   # antes del 22-12 no cambia nada
    e = copy.deepcopy(ep); e["episode_id"] = "2026-12-22-x-01-en"; e["exp"]["fact"] = "end"; e["claims"] = [{"id": "c1"}]
    e["scenes"][0]["narration"] += " Real fact: gyms exist."
    errs = " | ".join(V.validate(e))
    assert "cada frase necesita su beat" in errs and "exp.fact tiene que ser none" in errs and "no lleva claims" in errs and "real fact" in errs.lower()
    X = json.loads((ROOT / "experiments.json").read_text())["dims"]["fact"]["options"]
    assert all(X[k].get("retired") for k in ("end", "start", "woven"))
    for ch in (ROOT.parent / "channel.json",):
        h = json.loads(ch.read_text())["humor"]
        assert h["focus_exp"]["fact"] == "none" and h["test_focus_exp"]["fact"] == "none"
