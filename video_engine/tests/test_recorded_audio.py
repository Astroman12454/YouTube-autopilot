"""Audio grabado CC0: licencias documentadas, afinación correcta y vuelta atrás a la síntesis."""
import json
import shutil
from pathlib import Path

import numpy as np
import pytest

from video_engine import samples, sfx

ROOT = Path(__file__).resolve().parents[2] / "assets" / "audio"
need_ffmpeg = pytest.mark.skipif(not shutil.which("ffmpeg"), reason="sin ffmpeg")


def test_every_file_is_cc0_documented_and_present():
    vcsl = json.loads((ROOT / "vcsl/manifest.json").read_text(encoding="utf-8"))
    assert vcsl["license"].startswith("CC0") and len(vcsl["commit"]) == 40
    fx = json.loads((ROOT / "sfx/manifest.json").read_text(encoding="utf-8"))
    assert len(fx["commit"]) == 40
    for m, d in ((vcsl, "vcsl"), (fx, "sfx")):
        for e in m["files"]:
            assert (ROOT / d / e["file"]).exists(), e["file"]
            assert e.get("license", "CC0-1.0").startswith("CC0")
    on_disk = {p.name for p in (ROOT / "sfx").glob("*.flac")} | {p.name for p in (ROOT / "vcsl").glob("*.flac")}
    listed = {e["file"] for e in vcsl["files"]} | {e["file"] for e in fx["files"]}
    assert on_disk == listed  # nada sin licencia registrada


def _f0(x):
    seg = x[2400:2400 + 48000]
    sp = np.abs(np.fft.rfft(seg * np.hanning(len(seg))))
    fr = np.fft.rfftfreq(len(seg), 1 / 48000)
    h = sp.copy()
    for k in (2, 3, 4):
        d = sp[::k]
        h[:len(d)] *= d
    m = (fr > 60) & (fr < 2000)
    return fr[np.argmax(h * m)]


@need_ffmpeg
def test_sampled_piano_is_in_tune():
    for f in (110.0, 146.83, 220.0, 329.63, 440.0):
        assert abs(1200 * np.log2(_f0(samples.note("piano", f, 96000)) / f)) < 35  # < 35 cents


@need_ffmpeg
def test_off_switch_restores_synthesis(monkeypatch):
    monkeypatch.setenv("ORYNAX_SAMPLES", "off")
    assert not samples.available()
    assert len(sfx.stamp()) == int(0.35 * 48000)  # longitud del sello sintético
    monkeypatch.setenv("ORYNAX_SAMPLES", "on")
    assert samples.available()
    w = sfx.whoosh(0.45)
    assert len(w) == int(0.45 * 48000) and np.argmax(np.abs(w)) > 0.8 * len(w)  # pico justo en el corte
