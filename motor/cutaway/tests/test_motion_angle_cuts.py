"""19-12-2026: cortes a otro ángulo del MISMO escenario cuentan como cambio de composición (antes el QA tiraba vídeos con `places: few`)."""
import shutil
import subprocess

import numpy as np
import pytest

from cutaway.engine import motion_qa, qa

pytestmark = pytest.mark.skipif(not shutil.which("ffmpeg"), reason="sin ffmpeg")


def _clip(path, layouts, secs=1.5, fps=30):
    """Mismos colores en todos los planos (histograma igual), distinta composición."""
    frames = []
    for k in layouts:
        f = np.full((320, 180, 3), 90, np.uint8)
        x0 = 10 if k == 0 else 110
        f[60:260, x0:x0 + 60] = (230, 200, 40)
        frames += [f] * int(secs * fps)
    p = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "180x320", "-r", str(fps),
                          "-i", "-", "-pix_fmt", "yuv420p", str(path)], stdin=subprocess.PIPE)
    p.communicate(np.concatenate([f[None] for f in frames]).tobytes())


def test_same_set_angle_cuts_are_counted(tmp_path):
    v = tmp_path / "a.mp4"
    _clip(v, [0, 1, 0, 1, 0, 1])                       # 5 cortes en 9 s con el mismo histograma
    assert len(motion_qa._struct_cuts(str(v))) == 5
    assert motion_qa.measure(str(v))["composition_change_s"] <= 2.0


def test_humor_minimum_length():
    assert qa.MIN_S_HUMOR <= 12
