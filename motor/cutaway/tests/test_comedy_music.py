"""Música de dibujos para el humor (25-12-2026): piezas originales montadas a la medida del vídeo."""
import json
import math
import shutil

import numpy as np
import pytest

from cutaway.engine import comedy_music as C
from cutaway.engine import experiments, validate as V


def test_cada_pieza_tiene_su_archivo_y_su_ficha():
    T = C.tunes(); note = (C.DIR / "NOTICE.md").read_text(encoding="utf-8")
    assert len(T) >= 8
    for n, t in T.items():
        assert (C.DIR / f"{n}.ogg").stat().st_size > 400_000 and f"| {n} |" in note and 60 <= t["bpm"] <= 160 and len(t["sections"]) >= 3


def test_el_plan_cubre_el_video_y_acaba_en_la_parte_llena():
    for n, t in C.tunes().items():
        bar = t["beats"] * 60 / t["bpm"]
        for d in (12, 24, 31, 38, 44, 60, 95, 170):
            need = math.ceil(d / bar) + 1; p = C.plan(t["sections"], need); assert sum(k for _, k in p) >= need, (n, d)
            assert p[0][0] == t["sections"][0][0]
            if d >= 24:
                assert any(a == t["sections"][-1][0] for a, _ in p), (n, d)


@pytest.mark.skipif(not shutil.which("ffmpeg"), reason="sin ffmpeg")
def test_dura_lo_justo_y_no_tiene_huecos(tmp_path):
    for n in C.tunes():
        x = C.build(33.3, n); assert len(x) == int(33.3 * C.SR) and np.isfinite(x).all() and np.max(np.abs(x)) <= 1.6
        r = np.sqrt((x[: len(x) // C.SR * C.SR] ** 2).mean(axis=1).reshape(-1, C.SR).mean(axis=1)); assert r.min() > 0.01, (n, r.argmin())   # ningún segundo mudo
    assert C.write(20.0, tmp_path / "m.wav", "patitas").stat().st_size == 44 + 20 * C.SR * 4
    assert C.write(20.0, tmp_path / "n.wav", "no_existe") is None


def test_se_puede_pedir_en_el_guion():
    assert "comedy" in V.SPEC["music"] and "comedy" in json.loads(experiments.FILE.read_text(encoding="utf-8"))["pieces"]["music"]["options"] if hasattr(experiments, "FILE") else True
    assert C.pick("2026-12-25-x-01-en") in C.tunes() and C.pick("a") != "humo"


def test_voice_pocket_only_dips_the_consonants():
    """Hueco para la voz: −4,5 dB en 2 kHz; graves y brillo, igual."""
    t = np.arange(C.SR) / C.SR
    for hz, lo, hi in ((2000, -4.8, -4.2), (150, -0.1, 0.1), (12000, -0.4, 0.1)):
        x = np.stack([np.sin(2 * np.pi * hz * t)] * 2, axis=1); d = 20 * np.log10(np.sqrt(np.mean(C.pocket(x) ** 2)) / np.sqrt(np.mean(x ** 2))); assert lo <= d <= hi, (hz, d)
