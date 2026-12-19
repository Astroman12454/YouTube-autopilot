"""19-12-2026 (Luis): transiciones chulas entre escenas que sigan el dinamismo (no solo cortes secos)."""
from pathlib import Path

from cutaway.engine import transitions as T, validate

SRC = Path(__file__).resolve().parents[1] / "render" / "src"


def _sc(i, bg="toon_office", **beat):
    beat.setdefault("graphic", {"type": "mascot", "who": "earl", "pose": "point"})
    return {"id": f"s{i}", "visual": {"kind": "info", "bg": bg, "transition": "cut", "beats": [beat]}}


def _ep(narrs):
    return {"episode_id": "2026-12-20-x-01-en", "format": "humor", "scenes": [{"id": f"s{i}", "narration": n} for i, n in enumerate(narrs)]}


def test_follows_the_action():
    scenes = [_sc(0, graphic={"type": "mascot", "pose": "run", "path": [[0.2, 0], [0.8, -1]]}), _sc(1), _sc(2, graphic={"type": "mascot", "pose": "fall"}),
              _sc(3), _sc(4, "toon_downtown"), _sc(5)]
    ep = _ep(["You run.", "Into the office.", "You slip.", "You wake up Thursday.", "Outside now.", "The end."])
    T.choose(ep, scenes)
    trs = [s["visual"].get("transition") for s in scenes]
    assert trs[0] == "cut"                                 # la primera escena no tiene de dónde venir
    assert trs[1] == "whippan" and scenes[1]["visual"]["tr_dir"] == 1   # corría hacia la derecha
    assert trs[3] == "punch"                               # venía de caerse
    assert trs[4] in ("blink", "spin", "swipe")           # despertarse / salto de tiempo / de dentro a fuera
    assert trs[-1] in ("iris", "smash", "punch", "star")         # el remate final entra fuerte
    assert all(a != b for a, b in zip(trs[1:], trs[2:]))   # nunca la misma dos veces seguidas


def test_hard_cut_and_old_episodes():
    scenes = [_sc(0), _sc(1)]
    ep = _ep(["a", "b"]); ep["scenes"][1]["hard_cut"] = True
    T.choose(ep, scenes)
    assert scenes[1]["visual"]["transition"] == "cut"
    scenes = [_sc(0), _sc(1)]; ep = _ep(["a", "b"]); ep["episode_id"] = "2026-12-18-x-01-en"
    T.choose(ep, scenes)
    assert scenes[1]["visual"]["transition"] == "cut"      # lo ya publicado se renderiza igual


def test_render_and_sound_wired():
    ep = (SRC / "Episode.tsx").read_text(encoding="utf-8")
    assert "<TrWrap" in ep and "<TrFx" in ep and "trPost(tr!)" in ep and "<Freeze frame={0}>" in ep   # centradas en el corte
    tr = (SRC / "Transitions.tsx").read_text(encoding="utf-8")
    for k in T.HUMOR:
        assert f'case "{k}"' in tr and f"{k}: {T.FRAMES[k]}" in tr
    from cutaway.engine import sfx2
    assert set(sfx2.HUMOR_SOUNDS) == set(T.HUMOR)
    assert set(T.HUMOR) <= set(validate.HUMOR_TR) and set(T.HUMOR) <= set(validate.SPEC["transitions"])


def test_new_kinds_follow_the_story():
    sc = [_sc(0), _sc(1), _sc(2), _sc(3, graphic={"type": "mascot", "pose": "cheer"})]
    T.choose(_ep(["a.", "You pass out.", "You fly to the roof.", "You win."]), sc)
    assert [s["visual"]["transition"] for s in sc[1:]] == ["blink", "whipv", "star"]
    assert sc[2]["visual"]["tr_dir"] == -1 and T.pre("blink") == 7
