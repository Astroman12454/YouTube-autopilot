"""Aperturas de voz por carpeta de montaje. El corte respeta el reloj del episodio."""
import json
from pathlib import Path

import pytest

from cutaway.engine import motion_book as mb


def montage(folder, *, levels=None, words=None):
    if levels is None:
        levels = [0.8] * 180
        levels[33:38] = [0.] * 5
        levels[67:74] = [0.1, 0.1, 0.03, 0.0, 0.01, 0.1, 0.1]
    if words is None:
        words = [dict(w="One", s=2, e=33), dict(w="two!”", s=38, e=67), dict(w="Three.", s=74, e=130)]
    # La tercera palabra pertenece a otra escena y usa el mismo reloj.
    data = dict(fps=30, total_frames=180, voiceLevel=levels, scenes=[
        dict(start=0, frames=74, visual=dict(bg="toon_coffee", beats=[dict(at=0)]), words=words[:2]),
        dict(start=74, frames=106, visual=dict(bg="toon_coffee", beats=[dict(at=0)]), words=words[2:]),
    ])
    spec = folder / "props.json"
    spec.write_text(json.dumps(data))
    (folder / "final.mp4").touch()
    return spec


def test_prefers_first_sentence_and_uses_absolute_times(tmp_path):
    spec = montage(tmp_path)
    assert mb.source_take(tmp_path) == (spec, tmp_path / "final.mp4", 70)
    # Si hay voz en la segunda pausa, usa el otro silencio real entre palabras.
    montage(tmp_path, levels=[.8]*33 + [0.]*5 + [.8]*142)
    assert mb.source_take(tmp_path)[2] == 35


def test_no_pause_in_speech_or_inside_an_overlapping_word(tmp_path):
    montage(tmp_path, levels=[.8]*180)
    with pytest.raises(ValueError, match="sin pausa"):
        mb.source_take(tmp_path)
    montage(tmp_path, words=[dict(w="one", s=2, e=97), dict(w="two.", s=42, e=64), dict(w="three", s=74, e=130)])
    with pytest.raises(ValueError, match="sin pausa"):
        mb.source_take(tmp_path)


def test_cut_neither_exceeds_four_seconds_nor_includes_whole_episode(tmp_path):
    levels = [.8] * 116 + [0.] * 10 + [.8] * 54
    montage(tmp_path, levels=levels, words=[dict(w="one!", s=2, e=118), dict(w="two", s=125, e=141)])
    assert mb.source_take(tmp_path)[2] == 119
    montage(tmp_path, levels=levels, words=[dict(w="one!", s=2, e=119), dict(w="two", s=125, e=141)])
    with pytest.raises(ValueError, match="sin pausa"):
        mb.source_take(tmp_path)


def test_old_incomplete_or_corrupt_take_never_calls_clip(tmp_path, monkeypatch, capsys):
    out = tmp_path / "apertura.html"
    monkeypatch.setattr(mb.clip, "main", lambda _: pytest.fail("no hay una toma válida"))
    for message in ["final.mp4", "voiceLevel", "props.json"]:
        if message == "voiceLevel":
            spec = montage(tmp_path)
            props = json.loads(spec.read_text())
            del props["voiceLevel"]
            spec.write_text(json.dumps(props))
        elif message == "props.json":
            spec.write_text("{")
        with pytest.raises(SystemExit):
            mb.main(["--take", str(tmp_path), "--out", str(out)])
        assert message in capsys.readouterr().err
    assert not out.exists()


def test_take_uses_final_mix_and_preserves_input(tmp_path, monkeypatch):
    spec = montage(tmp_path)
    saved = spec.read_bytes()
    out = tmp_path / "apertura.html"
    calls = []

    def make(argv):
        assert argv[1] == str(tmp_path / "final.mp4")
        assert argv[-2:] == ["--frames", "0-70"]
        calls.append(json.loads(Path(argv[0]).read_text())["upgrades"])
        Path(argv[2]).write_bytes(b"test")
        return 0

    monkeypatch.setattr(mb.clip, "main", make)
    monkeypatch.setattr(mb.qa, "duration", lambda _: 6)
    monkeypatch.setattr(mb.qa, "_black", lambda _: [])
    monkeypatch.setattr(mb.qa, "_loudness", lambda _: -14)
    monkeypatch.setattr(mb.qa, "_probe", lambda _: {"streams": [
        {"codec_type": "audio"}, {"codec_type": "video", "nb_frames": "71"}]})
    args = ["--take", str(tmp_path), "--out", str(out), "--upgrade", "hook_30"]
    assert mb.main(args) == 0
    assert calls == [[], ["hook_30"]]
    assert out.read_text().count("data:video/mp4;base64,") == 2
    assert spec.read_bytes() == saved
    for extra in [["--last", "35"], [str(spec)]]:
        with pytest.raises(SystemExit):
            mb.main(args + extra)
    assert len(calls) == 2
    calls.clear()
    assert mb.main(args[:-2] + ["--perfiles"]) == 0
    assert calls == [[], ["clay_depth"], ["clay_depth", "hook_30"], ["clay_depth", "hook_freeze"]]
    assert out.read_text().count("data:video/mp4;base64,") == 4
    with pytest.raises(SystemExit):
        mb.main(args + ["--perfiles"])


def test_opening_profiles_compare_one_change_at_a_time():
    p = {"upgrades":["hook_freeze","rim_light","smooth_30","clay_depth","hook_30"], "scenes":[1,2]}
    variants = mb.opening_profiles(p)
    assert [v["upgrades"] for v in variants] == [
        ["rim_light"], ["rim_light","clay_depth"],
        ["rim_light","clay_depth","hook_30"], ["rim_light","clay_depth","hook_freeze"]]
    assert all(v["scenes"] == p["scenes"] for v in variants)
    assert len(p["upgrades"]) == 5
    html = mb.viewer("clay_depth", b"a", b"b", b"c", b"d")
    assert html.count('button data-index=') == html.count("data:video/mp4;base64,") == 4
    assert "B con C y D" in html
