"""Efectos opcionales del humor sobre la misma línea de tiempo que la cámara y la voz."""
import numpy as np

from cutaway.engine import sfx, timeline


def _scene(start, *beats, frames=90):
    return {"start": start, "frames": frames,
            "visual": {"kind": "info", "bg": "toon_club", "transition": "cut", "beats": list(beats)}}


def _without_beds(monkeypatch):
    # Comprobar la forma de onda aislada, sin el viento ambiental.
    monkeypatch.setattr(sfx, "scene_layers", lambda _: {"beds": [], "events": []})
    from cutaway.engine import piece_sounds
    monkeypatch.setattr(piece_sounds, "place", lambda *a, **k: None)   # ni lo que suena en el sitio desde el segundo 0 (25-12-2026: la discoteca lleva su gente)


def test_whip_uses_timed_beats_including_scene_cuts_but_skips_opener(monkeypatch):
    _without_beds(monkeypatch)
    scenes = [_scene(0, {"cam": "whip"}, {"cam": "whip", "at": 1.4}, {"cam": "orbit", "at": 2}),
              _scene(90, {"cam": "whip"}, frames=150)]
    x = sfx.build(scenes, 30, 8, cam_sfx=True)
    for t in (1.4, 3.0):
        i = int(t * sfx.SR)
        end = i + int(0.25 * sfx.SR)
        assert np.abs(x[i:end]).max() > 0.1
        x[i:end] = 0
    assert not x.any(), "barrido doble, inicial o sin movimiento real de cámara"


def test_crash_lands_once_even_with_shake(monkeypatch):
    _without_beds(monkeypatch)
    scene = _scene(0, {"cam": "track"}, {"cam": "crash", "insert": "tip", "shake": True, "at": 1.0})
    x = sfx.build([scene], 30, 3, cam_sfx=True)
    start = int(1.22 * sfx.SR)
    assert not x[:start].any()
    assert np.abs(x[start:start + 2400]).max() > 0.3
    assert np.abs(x).max() <= 0.5 + 1e-6
    del scene["visual"]["beats"][1]["shake"]
    np.testing.assert_array_equal(x, sfx.build([scene], 30, 3, cam_sfx=True))


def test_punchline_follows_spoken_word_not_cut_or_previous_occurrence(monkeypatch):
    _without_beds(monkeypatch)
    scene = _scene(0, {"cam": "track"}, {"cam": "orbit", "on": "Now", "hi": "YOU TIP"})
    scene.update(id="a", narration="Tip! Now you tip.")
    times = [(0, 0.4, "Tip!"), (1, 1.2, "Now"), (1.4, 1.6, "you"), (1.75, 2.3, "tip.")]
    tl = timeline.build({"scenes": [scene]}, times, 30)
    x = sfx.build(tl["scenes"], 30, 3, cam_sfx=True)
    start = tl["scenes"][0]["words"][-1]["s"] * sfx.SR // 30
    assert not x[:start].any()
    assert np.abs(x[start:start + 2400]).max() > 0.1
    tl["scenes"][0]["visual"]["beats"][-1]["hi"] = "DOUBLE"
    assert not sfx.build(tl["scenes"], 30, 3, cam_sfx=True).any()


def test_cam_sfx_is_opt_in_and_only_for_toon_scenes(monkeypatch):
    _without_beds(monkeypatch)
    scenes = [_scene(0, {"cam": "track"}, {"cam": "crash", "at": 1.2, "insert": "tip"})]
    base = sfx.build(scenes, 30, 3)
    np.testing.assert_array_equal(base, sfx.build(scenes, 30, 3, cam_sfx=False))
    assert not np.array_equal(base, sfx.build(scenes, 30, 3, cam_sfx=True))
    scenes[0]["visual"]["bg"] = "navy"
    np.testing.assert_array_equal(base, sfx.build(scenes, 30, 3, cam_sfx=True))
