import json
from pathlib import Path

import numpy as np

from cutaway.engine import sfx
from cutaway.engine.validate import load_and_validate

EPISODES = sorted(p for p in Path("episodes").glob("*.json") if not p.name.startswith("_"))


def test_sfx_builds_for_every_episode():
    for p in EPISODES[-20:]:   # los últimos: montar el sonido de los 122 ya publicados eran tres minutos en cada pasada (25-12-2026)
        ep = load_and_validate(p)
        scenes = [{"start": i * 150, "frames": 150, "visual": s["visual"]} for i, s in enumerate(ep["scenes"])]
        dur = len(scenes) * 5.0
        x = sfx.build(scenes, 30, dur)
        assert x.shape == (int(dur * sfx.SR), 2)
        assert np.isfinite(x).all()
        assert np.abs(x).max() <= 0.5 + 1e-6


def test_layers_follow_visuals():
    assert ("rain", 0.30) in sfx.scene_layers({"kind": "world", "fx": [{"type": "rain"}]})["beds"]
    under = sfx.scene_layers({"kind": "world", "tunnels": [{"points": [[0, 0.5], [1, 0.5]]}], "water": {"y": 0.3, "inTunnelsOnly": True},
                              "actors": [{"character": "d", "pose": "dive"}]})["beds"]
    assert any(b[0] == "underwater" for b in under) and not any(b[0] == "cave" for b in under)
    assert sfx.lightning_onsets(10.0), "una escena de 10 s con tormenta debe tener relámpagos"


def test_every_sound_renders_and_matches_spec():
    import json
    from cutaway.engine import sfx2
    spec = json.loads(Path("cutaway/spec.json").read_text())
    assert sorted(spec["sounds"]) == sfx2.ALL
    for name in sfx2.ALL:
        x = sfx2.render_sound(name, 2.0, 3)
        assert np.isfinite(x).all() and len(x) > 0, name


def test_animations_trigger_sounds():
    from cutaway.engine import sfx2
    v = {"kind": "world", "vehicles": [{"type": "liner", "x": 0.5, "y": [0.5, 0.7], "tilt": [0, 20], "break": {"start": 1}}],
         "water": {"y": [0.8, 0.5], "box": [0.1, 0.4, 0.5, 0.9]}, "props": [{"type": "console", "at": [0.5, 0.9]}],
         "hud": [{"label": "time", "from": 0, "to": 60, "format": "clock"}], "fx": [{"type": "pulse"}],
         "actors": [{"character": "a", "pose": "run", "path": [[0, 0.9], [1, 0.9]], "crowd": 3}],
         "sounds": [{"type": "stall_warning", "start": 0.5, "end": 2}]}
    buf = np.zeros((int(5 * sfx2.SR), 2))
    sfx2.scene_extras(buf, v, 0, 0.0, 5.0)
    assert np.abs(buf).max() > 0.05


def test_zzfx_presets_and_params():
    from cutaway.engine import sfx2, zzfx
    for name, prm in zzfx.PRESETS.items():
        x = zzfx.zzfx(prm, 1)
        assert np.isfinite(x).all() and 0.01 < float(np.abs(x).max()) <= 1.0, name
        assert np.array_equal(x, zzfx.zzfx(prm, 1)), "determinista con la misma semilla"
    buf = np.zeros((48000 * 3, 2), np.float32)
    sfx2.scene_extras(buf, {"kind": "card", "sounds": [{"type": "zzfx", "params": [1, 0, 300, 0, .2, .2], "start": 0.5},
                                                      {"type": "power_down", "start": 1}]}, 0, 0.0, 3.0)
    assert np.abs(buf).max() > 0.01
