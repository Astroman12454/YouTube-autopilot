"""Personaje secundario (pieza «cast: secondary», 14-12-2026): Gary en What If Earl, con su voz y su diálogo."""
import copy
import json
import re
from pathlib import Path

from cutaway.engine import experiments, run, timeline, validate

ROOT = Path(__file__).resolve().parents[2]


def _ep(cast="secondary"):
    mk = lambda who, x: {"type": "mascot", "who": who, "x": x, "pose": "point", "mood": "angry"}
    sc = [
        {"id": "s1", "narration": "Earl paints his house red.", "visual": {"kind": "info", "bg": "toon_hoa", "beats": [{"graphic": [mk("earl", 0.3), mk("secondary", 0.72)]}]}},
        {"id": "s2", "speaker": "secondary", "narration": "Violation forty-seven, Earl.", "visual": {"kind": "info", "bg": "toon_hoa", "beats": [{"graphic": [mk("earl", 0.3), mk("secondary", 0.72)]}]}},
    ]
    return {"episode_id": "2026-12-15-test", "format": "humor", "exp": {"cast": cast}, "scenes": sc}


def test_secondary_ok(monkeypatch):
    monkeypatch.setattr(experiments, "has_secondary", lambda: True)   # ORYNAX aún no tiene secundario: el motor se prueba igual
    assert experiments._cast_errors(_ep(), "secondary") == []


def test_secondary_must_appear_talk_and_stay_3d():
    e = _ep(); e["scenes"][1]["speaker"] = None
    assert any("al menos una escena" in x for x in experiments._cast_errors(e, "secondary"))
    e = _ep(); e["scenes"][1]["visual"]["beats"][0]["graphic"] = [{"type": "mascot", "who": "earl", "x": 0.5}]
    assert any("no sale" in x for x in experiments._cast_errors(e, "secondary"))
    e = _ep(); e["scenes"][1]["visual"]["bg"] = "navy"
    assert any("solo existe en 3D" in x for x in experiments._cast_errors(e, "secondary"))
    e = _ep(); e["scenes"][0]["visual"]["beats"][0]["graphic"][1]["x"] = 0.4
    assert any("se pisan" in x for x in experiments._cast_errors(e, "secondary"))
    e = _ep(); e["scenes"][0]["speaker"] = "secondary"
    assert any("diálogo" in x for x in experiments._cast_errors(e, "secondary"))


def test_solo_has_no_secondary():
    assert experiments._cast_errors(_ep("solo"), "solo")


def test_speaker_runs_and_timeline_speaker():
    e = _ep(); e["scenes"].append({"id": "s3", "narration": "Earl smiles.", "visual": {}})
    assert [w for w, _ in run.speaker_runs(e)] == ["main", "secondary", "main"]
    timed = [(i * 0.3, i * 0.3 + 0.25, "w") for i in range(10)]
    tl = timeline.build(copy.deepcopy(e), timed, 30)
    assert [s.get("speaker") for s in tl["scenes"]] == [None, "secondary", None]


def test_channel_secondary_is_built_in_renderer_and_validator():
    src = (ROOT / "cutaway/render/src/Toon3D.tsx").read_text(encoding="utf-8")
    built = set(re.findall(r"(\w+): build\w+3D", re.search(r"export const SECONDARIES = \{([^}]*)\}", src).group(1)))
    assert built == validate.SECONDARIES
    sec = (json.loads((ROOT / "channel.json").read_text(encoding="utf-8")).get("humor") or {}).get("secondary") or {}
    if sec:
        assert sec["character"] in validate.SECONDARIES and sec.get("voice")
        errs: list[str] = []
        validate._channel_humor_rules({"format": "humor"}, errs)
        assert not errs, errs


def test_plan_skips_secondary_without_channel_secondary(monkeypatch):
    monkeypatch.setattr(experiments, "has_secondary", lambda: False)
    for i in range(30):
        assert experiments.plan("explore", seed=str(i))["exp"].get("cast") != "secondary"


def test_no_pair_list_matches_renderer():
    src = (ROOT / "cutaway/render/src/Toon3D.tsx").read_text(encoding="utf-8")
    assert set(re.findall(r'"(\w+)"', re.search(r"export const NO_PAIR = new Set\(\[([^\]]*)\]", src).group(1))) == experiments.NO_PAIR
    e = _ep(); e["scenes"][1]["visual"]["bg"] = "toon_highway_cult"
    assert any("NO_PAIR" in x for x in experiments._cast_errors(e, "secondary"))


def test_dialogue_is_redone_with_one_model_when_a_model_runs_out(monkeypatch, tmp_path):
    """14-12-2026: el modelo de voz se quedó sin cupo a mitad del vídeo y Earl y Gary salieron de modelos distintos → se rehace entero con el que queda."""
    import subprocess
    from video_engine import voice
    monkeypatch.setattr(voice, "_EXHAUSTED", set())
    from cutaway.engine import force_align
    monkeypatch.setattr(force_align, "ready", lambda: False)   # aquí se prueba el camino de un turno por petición (la toma por voz, en test_dialogue_27dic.py)
    calls = []

    def fake(sub, dest, mode, log):
        m = "gemini-b" if ("gemini-a" in voice._EXHAUSTED or len(calls) >= 1) else "gemini-a"
        calls.append(m)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", "0.2", str(dest)], check=True)
        return dest, m

    orig = run.synthesize
    monkeypatch.setattr(run, "synthesize", fake)
    monkeypatch.setattr(run, "secondary", lambda: {"voice": "Iapetus", "style": "dry"})   # no depende del canal (ORYNAX no tiene secundario)
    ep = {"format": "humor", "scenes": [{"narration": "a"}, {"narration": "b", "speaker": "secondary"}, {"narration": "c"}]}

    class L:
        def log(self, *a, **k):
            pass
    out, eng = orig(ep, tmp_path / "v.wav", "gemini", L())
    assert eng == "gemini-b" and out.exists() and calls[:3] == ["gemini-a", "gemini-b", "gemini-b"] and calls[3:] == ["gemini-b"] * 3
