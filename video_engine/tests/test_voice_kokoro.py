"""Respaldo de voz Kokoro: orden de la cadena y vuelta atrás a espeak/silencio sin romper la narración."""
import sys
import types
import wave

import numpy as np

from video_engine import voice


class _Log:
    def __init__(self):
        self.events = []

    def log(self, name, **kw):
        self.events.append((name, kw))


def _cfg(kokoro=True):
    return {"voice": {"provider": "silent", "voice_name": "Charon", "style_default": "x",
                      "kokoro": {"enabled": kokoro, "voices": {"en": "am_michael"}}}}


def _sb():
    return {"language": "en-US", "narration": {"full_text": "One two three four five."}}


def test_kokoro_used_before_espeak(tmp_path, monkeypatch):
    class FakeKokoro:
        def __init__(self, *a):
            pass

        def create(self, text, voice, speed, lang):
            assert voice == "am_michael" and lang == "en-us"
            return np.zeros(24000, np.float32), 24000

    monkeypatch.setitem(sys.modules, "kokoro_onnx", types.SimpleNamespace(Kokoro=FakeKokoro))
    monkeypatch.setattr(voice, "_kokoro", None)
    monkeypatch.setattr(voice, "_kokoro_files", lambda: (tmp_path / "m", tmp_path / "v"))
    path, engine = voice.synthesize(_sb(), _cfg(), tmp_path / "n.wav", True, _Log())
    assert engine == "kokoro"
    with wave.open(str(path)) as wf:
        assert wf.getframerate() == 24000 and wf.getnframes() == 24000


def test_kokoro_failure_falls_through(tmp_path, monkeypatch):
    monkeypatch.setattr(voice, "_kokoro", None)
    def boom():
        raise RuntimeError("no network")
    monkeypatch.setattr(voice, "_kokoro_files", boom)
    monkeypatch.setattr(voice.shutil, "which", lambda _: None)  # sin espeak → silencio
    log = _Log()
    path, engine = voice.synthesize(_sb(), _cfg(), tmp_path / "n.wav", True, log)
    assert engine == "silence" and path.exists()
    assert any(kw.get("model") == "kokoro" for name, kw in log.events if name == "voice_error")


def test_kokoro_can_be_disabled_and_files_are_pinned(tmp_path, monkeypatch):
    monkeypatch.setattr(voice.shutil, "which", lambda _: None)
    called = []
    monkeypatch.setattr(voice, "_kokoro_tts", lambda *a: called.append(1))
    _, engine = voice.synthesize(_sb(), _cfg(kokoro=False), tmp_path / "n.wav", True, _Log())
    assert engine == "silence" and not called
    assert all(len(h) == 64 for h in voice._KOKORO_FILES.values())
