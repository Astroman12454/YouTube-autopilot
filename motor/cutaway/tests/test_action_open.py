"""Entrada action_open (18-12-2026): el fotograma 0 ya cuenta el chiste (gesto entero, objeto, sin barrido, titular corto)."""
from cutaway.engine import experiments
from cutaway.engine.validate import action_open, hook_upgrades


def _sc(pose="panic", prop="phone", cam=None, head="SELF CHECKOUT", hi="SWAT", insert=None):
    b = {"head": head, "hi": hi, "bg": "toon_tinyflat",
         "graphic": {"type": "mascot", "who": "earl", "pose": pose, **({"prop": prop} if prop else {})}}
    if cam:
        b["cam"] = cam
    if insert:
        b["insert"] = insert
    return [{"narration": "Your self-checkout called SWAT.", "visual": {"beats": [b]}}]


def test_good_opening_passes():
    assert experiments._action_open_errors(_sc()) == []
    assert experiments._action_open_errors(_sc(prop=None, insert="tip")) == []


def test_bad_openings_fail():
    assert experiments._action_open_errors(_sc(pose="stand"))
    assert experiments._action_open_errors(_sc(prop=None))
    assert experiments._action_open_errors(_sc(cam="whip"))
    assert experiments._action_open_errors(_sc(head="YOUR SELF CHECKOUT JUST", hi="CALLED SWAT"))


def test_bank_and_props():
    assert "action_open" in experiments.bank()["opening"]["options"]
    ep = {"format": "humor", "exp": {"opening": "action_open"}, "upgrades": []}
    assert action_open(ep) and hook_upgrades(ep) == ["clay_depth", "cartoon_ink", "tight_frame", "cast_v2", "body_v2", "hero_body", "hd_3d", "cel_look", "clean_frame", "grip_fit"]   # en YouTube, sin hook_30 (coste sin medir en Actions)
    ep["lane"] = "test"
    assert hook_upgrades(ep) == ["clay_depth", "cartoon_ink", "hook_30", "tight_frame", "cast_v2", "body_v2", "hero_body", "hd_3d", "cel_look", "clean_frame", "grip_fit"]   # tight_frame: norma desde el 20-12-2026          # en pruebas, primer segundo a 30 imágenes
    assert not action_open({"format": "humor", "exp": {"opening": "pov"}})


def test_render_wiring():
    from pathlib import Path
    src = Path(__file__).resolve().parents[1] / "render/src"
    info = (src / "InfoScene.tsx").read_text()
    assert "const actionOpen = open0 && action" in info and "const lead0 = open0 && (action || ready)" in info   # 23-12: el adelanto del gesto vale también para el acompañante
    assert "hookAction" in (src / "Episode.tsx").read_text()
