"""Voz reutilizada (24-12-2026): un render repetido por un fallo de imagen no gasta otra petición de voz, y nunca con otro texto."""
import json

from cutaway.engine import run


def test_saved_voice_only_with_the_same_narration(tmp_path):
    ep = {"episode_id": "x", "scenes": [{"narration": "Hello."}]}
    d = tmp_path / "voz"; d.mkdir()
    (d / "x.wav").write_bytes(b"RIFF")
    (d / "x.json").write_text(json.dumps({"key": run.voice_key(ep), "engine": "gemini"}))
    got = run.saved_voice(ep, tmp_path / "x.json", tmp_path / "out.wav")
    assert got and got[1] == "gemini" and got[0].read_bytes() == b"RIFF"
    ep["scenes"][0]["narration"] = "Bye."
    assert run.saved_voice(ep, tmp_path / "x.json", tmp_path / "out.wav") is None
