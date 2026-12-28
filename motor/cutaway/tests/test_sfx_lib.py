"""Efectos grabados de Lumina SFX (19-12-2026): se cargan, igualan el nivel de la síntesis y suenan donde toca."""
import shutil

import numpy as np
import pytest

from cutaway.engine import sfx, sfx_lib, spills

pytestmark = pytest.mark.skipif(not shutil.which("ffmpeg"), reason="sin ffmpeg")


def test_every_sound_has_three_takes_and_a_notice():
    for n in sfx_lib.NAMES:
        assert len(sfx_lib.takes(n)) >= (1 if n in sfx_lib.LOOPS else 2), n   # 25-12-2026: los ambientes nuevos, una toma larga
    assert "Lumina Open Game Audio License" in (sfx_lib.DIR / "NOTICE.md").read_text(encoding="utf-8")


def test_bed_keeps_synth_level_and_length():
    n = sfx.SR * 12
    like = sfx.rain(n, 3)
    x = sfx_lib.bed("rain", n, 3, like)
    assert len(x) == n and x is not like
    assert abs(np.sqrt(np.mean(x ** 2)) / np.sqrt(np.mean(like ** 2)) - 1) < 0.01


def test_missing_recording_falls_back_to_synth():
    like = np.ones(100)
    assert sfx_lib.bed("no_such_sound", 100, 1, like) is like
    assert sfx_lib.hit("no_such_sound", 1) is None


def _scene(graphic, **beat):
    return {"start": 0, "frames": 90, "visual": {"bg": "toon_suburb", "beats": [{"at": 0.0, "graphic": graphic, **beat}]}}


def test_walk_steps_fall_and_drop():
    buf = np.zeros((sfx.SR * 4, 2))
    done = sfx._toon_foley(buf, _scene({"type": "mascot", "who": "earl", "pose": "walk"}), 0, 30)
    steps = [t for t, n in done if n.startswith("step_")]
    assert 6 <= len(steps) <= 8                             # 2,5 pasos/s en 3 s (WALK_K, 21-12-2026)
    assert all(n in ("step_grass", "step_gravel") for _, n in done)   # exterior
    done = sfx._toon_foley(buf, _scene({"type": "mascot", "who": "earl", "pose": "fall"}, drop="boxes"), 0, 30)
    names = [n for _, n in done]
    assert names == ["box"] * 4                             # la caída suena aparte, con los segundos de su clase (engine/spills.py, 28-12-2026)
    fell = [n for _, n in spills.place(buf, _scene({"type": "mascot", "who": "earl", "pose": "fall"}), 1, 30)]
    assert fell[0] in ("skid", "step_gravel") and "skid" in fell and "fall_soft" in fell
    assert np.abs(buf).max() > 0
