"""Galería de validación del Actor 2D en storyboards reales (sin voz ni red): fotogramas de planos de distintos casos.

Uso: python -m video_engine.experiments.actor_gallery <salida_dir> [storyboard:scene[@seg,...]] ...
Por defecto, una selección variada (épocas, lugares y acciones distintas). Genera <salida>/gallery.png.
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

from .. import actor_director as ad
from .. import animation_director as anim
from ..config import ENGINE_DIR
from ..providers.base import VideoJob
from ..providers.render3d import RENDER_DIR, build_props
from ..scene_catalog import preflight

REPO = ENGINE_DIR.parent
DEFAULT = ["2026-11-20-mona-lisa-theft-1911-01-en:s03@2.6", "2026-11-20-mona-lisa-theft-1911-01-en:s07@2.4",
           "2026-11-19-bernie-madoff-2008-01-en:s06@2.5", "2026-11-19-john-dillinger-1934-01-en:s01@2.0",
           "2026-11-19-alcatraz-escape-1962-03-en:s07@2.0", "2026-11-19-morris-worm-1988-01-en:s07@2.4",
           "2026-11-19-brinks-robbery-1950-01-en:s04@2.0", "2026-11-18-db-cooper-flight-305-01-en:s03@2.5"]


def plan(name: str):
    sb = json.loads((REPO / "storyboards" / f"{name}.json").read_text(encoding="utf-8"))
    ad.assign_sets(sb)
    sb, _, _ = preflight(sb)
    for sc in sb["scenes"]:
        sc["_text"] = " ".join(g["text"] for g in sb["narration"]["segments"] if g["scene_id"] == sc["scene_id"])
    words = {sc["scene_id"]: [[0.3 * i, w] for i, w in enumerate(sc["_text"].split())] for sc in sb["scenes"]}
    durs = {s["scene_id"]: 4.6 for s in sb["scenes"]}
    from ..generator import _mood
    sb, _ = anim.direct(sb, durs, words, _mood(sb), av3_on=True)
    return sb, _mood(sb)


def main(out: Path, specs: list[str]):
    out.mkdir(parents=True, exist_ok=True)
    browser = os.environ.get("REMOTION_BROWSER_EXECUTABLE")
    pngs, cache = [], {}
    for spec in specs:
        name, rest = spec.split(":")
        sid, _, at = rest.partition("@")
        if name not in cache:
            cache[name] = plan(name)
        sb, mood = cache[name]
        sc = next(s for s in sb["scenes"] if s["scene_id"] == sid)
        comp, props = build_props(VideoJob(scene_id=sid, prompt="", duration_s=4.6,
                                           extra={"scene": sc, "cast": sb["cast"], "mood": mood, "render_style": "illustrated_2d"}))
        pp = out / f"{name[:24]}_{sid}_{at or 2}.json"
        pp.write_text(json.dumps(props), encoding="utf-8")
        png = out / f"{name[:24]}_{sid}_{at or 2}.png"
        cmd = ["npx", "remotion", "still", "src/index.ts", comp, str(png), f"--props={pp}", f"--frame={int(float(at or 2) * 30)}", "--log=error", "--gl=swangle"]
        if browser:
            cmd.append(f"--browser-executable={browser}")
        subprocess.run(cmd, cwd=RENDER_DIR, check=True)
        acts = [a["type"] for a in (sc.get("animation") or {}).get("actions", [])]
        print(spec, sc["staging"].get("setting"), acts)
        pngs.append(png)
    inputs = sum([["-i", str(p)] for p in pngs], [])
    n = len(pngs)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", *inputs, "-filter_complex",
                    ("[0]scale=360:640" if n == 1 else "".join(f"[{i}]scale=360:640[v{i}];" for i in range(n)) + "".join(f"[v{i}]" for i in range(n)) + f"hstack={n}"),
                    str(out / "gallery.png")], check=True)


if __name__ == "__main__":
    main(Path(sys.argv[1]), sys.argv[2:] or DEFAULT)
