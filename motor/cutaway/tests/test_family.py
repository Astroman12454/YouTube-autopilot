"""Familia y mascotas de Earl (18-12-2026): construidas, con su voz, solo con el visto bueno de Luis y una por beat."""
from pathlib import Path

from cutaway.engine import validate, run

SRC = Path(__file__).resolve().parents[1] / "render/src"


def _ep(who="mom", speaker=None, bg="toon_tinyflat", extra=None):
    g = [{"type": "mascot", "who": "earl", "pose": "shrug", "x": 0.3}, {"type": "mascot", "who": who, "pose": "talk", "x": 0.72}]
    if extra:
        g.append({"type": "mascot", "who": extra, "pose": "stand", "x": 0.5})
    sc = {"id": "s1", "narration": "Mom found my tax return.", "visual": {"beats": [{"head": "MOM", "hi": "FOUND IT", "bg": bg, "graphic": g}]}}
    if speaker:
        sc["speaker"] = speaker
    return {"format": "humor", "scenes": [sc]}


def _errs(ep, approved=True, voices=True):
    fam = {w: {"voice": "Leda"} for w in validate.FAMILY_PEOPLE} if voices else {}
    errs = []
    validate._family_rules(ep, errs, {"humor": {"family_approved": approved, "family": fam}})
    return errs


def test_needs_luis_approval():
    assert any("apruebe" in e for e in _errs(_ep(), approved=False))
    assert _errs(_ep()) == []


def test_speakers_and_pets():
    assert _errs(_ep(speaker="mom")) == []
    assert any("voz" in e for e in _errs(_ep(speaker="mom"), voices=False))
    assert any("no hablan" in e for e in _errs(_ep(who="dog", speaker="dog")))
    assert any("enseñarlo" in e for e in _errs(_ep(who="dad", speaker="mom")))


def test_one_companion_per_beat_and_3d_only():
    assert any("un acompañante" in e for e in _errs(_ep(extra="cat")))
    assert any("solo existen en 3D" in e for e in _errs(_ep(bg="kitchen")))


def test_built_in_render_and_hidden_in_2d():
    toon = (SRC / "Toon3D.tsx").read_text()
    for w in ("dad", "mom", "brother", "sister", "girlfriend"):
        assert f"  {w}: {{ h:" in toon
    assert "dog: { h: 0.62" in toon and "cat: { h: 0.38" in toon
    assert '"secondary", "dad", "mom", "brother", "sister", "girlfriend", "dog", "cat"' in (SRC / "Comedy.tsx").read_text()


def test_voice_runs_use_family_voice(monkeypatch):
    monkeypatch.setattr(run, "family", lambda: {"mom": {"voice": "Sulafat"}})
    ep = {"scenes": [{"narration": "a"}, {"narration": "b", "speaker": "mom"}, {"narration": "c"}]}
    assert [w for w, _ in run.speaker_runs(ep)] == ["main", "mom", "main"]
    assert run.other_voice("mom")["voice"] == "Sulafat"


def test_rocco_family_is_raccoons():
    toon = (SRC / "Toon3D.tsx").read_text()
    assert 'NARRATOR === "rocco" && who in RACCOON_FAMILY ? buildRocco3D(k, ' in toon and 'RACCOON_FAMILY[who]' in toon
    for w in ("dad", "mom", "brother", "sister", "girlfriend"):
        assert f"  {w}: {{" in toon.split("export const RACCOON_FAMILY")[1].split("};")[0]


def test_companion_reacts_when_pose_is_left_out():
    info = (SRC / "InfoScene.tsx").read_text()
    assert "const REACT: Record<string, [string, string]>" in info and 'panic: ["recoil", "shock"]' in info
    assert "x.pose === undefined && r ? { pose: r[0]" in info and "bt - 0.25" in info
