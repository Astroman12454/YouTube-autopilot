"""Comparación audiovisual local con una sola variable, sin publicar ni crear voz."""
import json
from pathlib import Path

import pytest

from cutaway.engine import motion_book as mb


def take():
    return dict(fps=30, total_frames=180, title="texto privado", upgrades=["rim_light"],
                voiceLevel=[0.6]*180, scenes=[dict(start=0, frames=180, words=[dict(w="yes", s=2, e=6)],
                visual=dict(bg="toon_coffee", beats=[dict(at=0)]))])


def test_reject_untimed_silent_short_or_conflicting_input(tmp_path, monkeypatch):
    audio = tmp_path / "take.wav"
    audio.touch()
    monkeypatch.setattr(mb.qa, "duration", lambda _: 2)
    for patch, last in [({}, 20), ({}, 120), ({}, 72), ({"voiceLevel": []}, 30),
                        ({"voiceLevel": [0]*180}, 30), ({"total_frames": 45}, 44),
                        ({"upgrades": ["hook_freeze"]}, 35), ({"fps": 15}, 29)]:
        with pytest.raises(ValueError):
            mb.check_inputs({**take(), **patch}, audio, last, "hook_30")
    no_times = take()
    no_times["scenes"][0]["words"].clear()
    with pytest.raises(ValueError):
        mb.check_inputs(no_times, audio, 59, "clay_depth")


def test_two_shots_keep_the_same_audio_and_leave_original_untouched(tmp_path, monkeypatch):
    audio, src, out = (tmp_path / f for f in ["mix.wav", "props.json", "a.html"])
    src.write_text(json.dumps(take()))
    audio.touch()
    calls = []

    def make(argv):
        assert argv[1] == str(audio.resolve())
        assert argv[-2:] == ["--frames", "0-59"]
        calls.append(json.loads(Path(argv[0]).read_text()))
        Path(argv[2]).write_bytes(str(len(calls)).encode())
        return 0

    monkeypatch.setattr(mb.clip, "main", make)
    monkeypatch.setattr(mb.qa, "duration", lambda _: 2)
    monkeypatch.setattr(mb.qa, "_black", lambda _: [])
    monkeypatch.setattr(mb.qa, "_loudness", lambda _: -14)
    monkeypatch.setattr(mb.qa, "_probe", lambda _: {"streams": [
        {"codec_type": "audio"}, {"codec_type": "video", "nb_frames": "60"}]})
    args = [str(src), str(audio), "--out", str(out), "--last", "59"]
    assert mb.main(args) == 0
    assert calls == [take(), {**take(), "upgrades": ["rim_light", "clay_depth"]}]
    assert json.loads(src.read_text()) == take()
    report = out.read_text()
    assert "texto privado" not in report and str(audio) not in report
    assert report.count("data:video/mp4;base64,") == 2
    monkeypatch.setattr(mb.qa, "_loudness", lambda _: -70)
    with pytest.raises(ValueError):
        mb.main(args)
    assert out.read_text() == report
    monkeypatch.setattr(mb.clip, "main", lambda _: 3)
    assert mb.main(args) == 3
    assert out.read_text() == report
