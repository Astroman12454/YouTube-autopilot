"""26-12-2026: un fotograma suelto con el suelo o la pared mal puestos se vuelve a dibujar y se cambia solo (vistos en tres vídeos reales, solo en las máquinas de GitHub)."""
import shutil
import subprocess
from pathlib import Path

import pytest

np = pytest.importorskip("numpy")
pytest.importorskip("cv2")
from cutaway.engine import repair  # noqa: E402

ENGINE = Path(__file__).resolve().parents[1] / "engine"


def _frames(n=12):
    base = np.full((repair.H, repair.W, 3), 90, np.uint8); base[300:, :] = (70, 120, 60)
    return [base.copy() for _ in range(n)]


def test_encuentra_el_fotograma_suelto_y_deja_lo_que_dura():
    F = _frames(); F[5][200:240, 40:120] = (40, 70, 130)          # una cuña de pared que falta, un solo fotograma
    assert [t for t, _ in repair.suspects(F)] == [5]
    G = _frames()                                                # confeti: cada fotograma en un sitio distinto
    for t in range(2, 11):
        G[t][100 + 10 * t:130 + 10 * t, 20 * t:20 * t + 25] = (0, 0, 255)
    assert repair.suspects(G) == []
    H = _frames()                                                # algo que llega y se queda no es un fallo
    for t in range(6, 12):
        H[t][200:240, 40:120] = (40, 70, 130)
    assert repair.suspects(H) == []


def test_solo_se_cambia_si_al_volver_a_dibujarlo_no_sale():
    a, b, c = _frames(3); b[200:240, 40:120] = (40, 70, 130)
    otra = np.clip(a.astype(int) + 4, 0, 255).astype(np.uint8)   # el fotograma suelto nunca tiene el color clavado
    assert repair.wrong(a, b, c, otra)
    assert not repair.wrong(a, b, c, b)                          # un rayo o un parpadeo salen igual: son del vídeo


@pytest.mark.skipif(not shutil.which("ffmpeg"), reason="hace falta ffmpeg")
def test_se_queda_el_de_antes(tmp_path):
    import cv2
    v = tmp_path / "v.mp4"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "testsrc2=s=270x480:r=30:d=0.5", "-c:v", "libx264", "-crf", "8", "-pix_fmt", "yuv420p", str(v)], check=True)
    repair.hold(v, [6, 7, 11], tmp_path / "o.mp4"); A, B = repair._read(v), repair._read(tmp_path / "o.mp4")
    assert len(A) == len(B) == 15
    d = lambda x, y: float(cv2.absdiff(x, y).mean())
    for n in range(15):
        k = {6: 5, 7: 5, 11: 10}.get(n, n)
        assert d(B[n], A[k]) < 1.5, n
    assert d(A[6], A[5]) > 0.2 or d(A[11], A[10]) > 0.2


def test_va_antes_de_la_mezcla_y_nunca_para_un_video():
    t = (ENGINE / "run.py").read_text(encoding="utf-8")
    assert t.index("repair.apply(silent, props_path, log)") < t.index("mix(silent, voice_wav, music_wav, final") and 'report["redrawn"] = redone' in t
    assert repair.apply(Path("/no/existe.mp4"), Path("/no/existe.json")) == []
