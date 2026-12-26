"""Fogonazos del fondo en el vídeo terminado (26-12-2026)."""
import numpy as np
import pytest

cv2 = pytest.importorskip("cv2")
from cutaway.engine import flashes  # noqa: E402


def _video(change):
    out = []
    for t in range(20):
        f = np.full((flashes.H, flashes.W, 3), (150, 120, 110), np.uint8); cv2.circle(f, (108, 150 + t), 40, (60, 60, 220), -1); change(t, f); out.append(f)
    return out


def test_el_suelo_que_cambia_un_fotograma_y_vuelve_se_apunta():
    def green(t, f):
        if t in (6, 11): f[250:, :] = (40, 150, 60)
    assert [t for t, _ in flashes.find(_video(green))] == [6, 11]


def test_lo_que_se_mueve_o_cambia_para_siempre_no():
    def moves(t, f): cv2.rectangle(f, (10 + 4 * t, 200), (60 + 4 * t, 330), (30, 200, 230), -1)
    def stays(t, f):
        if t >= 9: f[250:, :] = (40, 150, 60)
    assert flashes.find(_video(moves)) == [] and flashes.find(_video(stays)) == []


def test_va_en_la_ficha_del_video():
    from pathlib import Path
    src = Path(flashes.__file__).with_name("run.py").read_text(encoding="utf-8")
    assert 'report["flashes"] = flashes.seconds(final, tl["cuts_s"], FPS)' in src
