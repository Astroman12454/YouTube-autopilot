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


def test_a_second_rate_saved_voice_is_asked_again_but_never_loses_the_video(tmp_path, monkeypatch):
    """28-12-2026: cuatro guiones se grabaron la víspera con el modelo de reserva. El render vuelve a pedir la buena; sin cupo, sale con la guardada."""
    good = run.load_config()["voice"]["model"]; log = run.RunLogger(tmp_path); ep = {"episode_id": "x", "format": "humor", "scenes": [{"narration": "Hello."}]}; asked = []
    def says(engine):
        def f(e, dest, mode, lg):
            asked.append(engine)
            if engine is None:
                raise RuntimeError("429 quota")
            return dest, engine
        return f
    lite, best = (tmp_path / "a.wav", "gemini-3.1-flash-lite-tts"), (tmp_path / "a.wav", good)
    monkeypatch.setattr(run, "synthesize", says(good)); assert run.better_voice(ep, lite, tmp_path, "gemini", log)[1] == good
    monkeypatch.setattr(run, "synthesize", says("gemini-3.1-flash-lite-tts")); assert run.better_voice(ep, lite, tmp_path, "gemini", log) is lite
    monkeypatch.setattr(run, "synthesize", says(None)); assert run.better_voice(ep, lite, tmp_path, "gemini", log) is lite
    n = len(asked); assert run.better_voice(ep, best, tmp_path, "gemini", log) is best and run.better_voice(ep, None, tmp_path, "gemini", log) is None and len(asked) == n   # la buena no se repite
