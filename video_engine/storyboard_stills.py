"""Vista previa rápida de un storyboard: un fotograma por escena (sin voz ni montaje) en una hoja de contactos.

Sirve para revisar composición, objetos clave y textos antes de gastar cupo de voz o minutos de render.
Uso: python -m video_engine.storyboard_stills storyboards/<ep>.json --out /tmp/stills [--frame 45]
"""
from __future__ import annotations

import argparse
import json
import os
import subprocess
from pathlib import Path

from .providers.base import VideoJob
from .providers.render3d import RENDER_DIR, build_props
from .scene_catalog import preflight


def render_stills(sb_path: str, out: Path, frame: int = 45) -> Path:
    sb = json.loads(Path(sb_path).read_text(encoding="utf-8"))
    sb, _, _ = preflight(sb)
    out.mkdir(parents=True, exist_ok=True)
    try:
        from .music import pick_mood
        mood = pick_mood(sb)
    except Exception:  # noqa: BLE001
        mood = "dread"
    pngs = []
    for sc in sb["scenes"]:
        job = VideoJob(scene_id=sc["scene_id"], prompt="", duration_s=4.0, resolution="720p",
                       extra={"scene": sc, "cast": sb.get("cast", []), "render_style": sb["style"].get("render_style", "illustrated_2d"),
                              "mood": mood})
        comp, props = build_props(job)
        pp = out / f"{sc['scene_id']}.json"
        pp.write_text(json.dumps(props, ensure_ascii=False), encoding="utf-8")
        png = out / f"{sc['scene_id']}.png"
        cmd = ["npx", "remotion", "still", "src/index.ts", comp, str(png), f"--props={pp}", f"--frame={frame}", "--log=error"]
        browser = os.environ.get("REMOTION_BROWSER_EXECUTABLE")
        if browser:
            cmd.append(f"--browser-executable={browser}")
        subprocess.run(cmd, cwd=RENDER_DIR, check=True, capture_output=True, timeout=300)
        pngs.append(png)
    from PIL import Image, ImageDraw
    cols = 5
    rows = (len(pngs) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * 274, rows * 494), "black")
    for i, p in enumerate(pngs):
        im = Image.open(p).convert("RGB").resize((270, 480))
        sheet.paste(im, ((i % cols) * 274, (i // cols) * 494))
        ImageDraw.Draw(sheet).text(((i % cols) * 274 + 6, (i // cols) * 494 + 482), p.stem, fill="white")
    dest = out / "stills_sheet.jpg"
    sheet.save(dest, quality=85)
    return dest


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("storyboard")
    ap.add_argument("--out", required=True)
    ap.add_argument("--frame", type=int, default=45)
    a = ap.parse_args()
    print(render_stills(a.storyboard, Path(a.out), a.frame))


if __name__ == "__main__":
    main()
