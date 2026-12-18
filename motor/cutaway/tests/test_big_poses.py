"""Poses de cuerpo entero (18-12-2026): jump, fall y dance en todos los humanos 3D, con su efecto, sus partículas y su reacción."""
import re
from pathlib import Path

from cutaway.engine import experiments, stings, validate

SRC = Path(__file__).resolve().parents[1] / "render" / "src"


def test_big_poses_wired_everywhere():
    ts = (SRC / "Toon3D.tsx").read_text(encoding="utf-8")
    poses = set(re.findall(r'"(\w+)"', re.search(r"BIG_POSES = \[([^\]]*)\]", ts).group(1)))
    assert poses == {"jump", "fall", "dance"}
    rig = ts[ts.index("const RIG:"):ts.index("};", ts.index("const RIG:"))]
    assert all(f"{p}:" in rig for p in poses)                      # brazos de cada pose
    assert ts.count("bigPose(p.pose, p.bt, t, body, torso, L, R, X)") == 4   # Earl, Rocco, Gary y la familia
    react = (SRC / "InfoScene.tsx").read_text(encoding="utf-8")
    assert all(f"{p}: [" in react for p in poses)                 # el acompañante reacciona
    assert "fall" in (SRC / "Particles.ts").read_text(encoding="utf-8")


def test_big_poses_sound_and_open():
    assert {"jump", "fall", "dance"} <= set(stings.KIND)
    assert {"jump", "fall"} <= experiments.ACTION_POSES
