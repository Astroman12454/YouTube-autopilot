"""Vista previa visual sin voz ni cupo de TTS: director visual + revisión previa + un fotograma por escena.

Uso: python -m video_engine.preview storyboards/x.json --out previews/<episodio>
Genera directed.json (storyboard con las escenas compuestas), notes.json y sheet.png (hoja de contactos).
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
from .scene_director import direct


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("storyboard")
    ap.add_argument("--out", required=True)
    ap.add_argument("--no-director", action="store_true")
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    sb = json.loads(Path(a.storyboard).read_text(encoding="utf-8"))
    dnotes = []
    if not a.no_director:
        sb, dnotes = direct(sb)
    sb, pnotes, warns = preflight(sb)
    if (sb.get("style") or {}).get("render_style") == "ai_illustrated":
        from .image_scenes import generate as gen_images
        images, iinfo = gen_images(sb, out / "images", float(os.environ.get("IMAGE_BUDGET_USD", "0") or 0))
        dnotes.append(f"ilustraciones: {iinfo.get('images')} ({iinfo.get('provider', 'gemini')}) {iinfo.get('notes', [])[:3]}")
        for sc in sb["scenes"]:
            if sc["scene_id"] in images:
                sc["_image"] = str(images[sc["scene_id"]])
        sb["style"]["render_style"] = "illustrated_2d"
    (out / "directed.json").write_text(json.dumps(sb, ensure_ascii=False, indent=2), encoding="utf-8")
    (out / "notes.json").write_text(json.dumps({"director": dnotes, "preflight": pnotes, "warnings": warns,
                                                "visual_qa": sb.get("director_report")},
                                               ensure_ascii=False, indent=2), encoding="utf-8")
    render_style = (sb.get("style") or {}).get("render_style", "illustrated_2d")
    frames = []
    browser = os.environ.get("REMOTION_BROWSER_EXECUTABLE")
    for i, sc in enumerate(sb["scenes"]):
        job = VideoJob(scene_id=sc["scene_id"], prompt="", duration_s=3,
                       extra={"scene": sc, "cast": sb.get("cast", []), "render_style": render_style,
                              "mood": __import__("video_engine.music", fromlist=["pick_mood"]).pick_mood(sb)})
        comp, props = build_props(job)
        pf = out / f"{sc['scene_id']}.props.json"
        pf.write_text(json.dumps(props), encoding="utf-8")
        png = out / f"{i:02d}_{sc['scene_id']}.png"
        cmd = ["npx", "remotion", "still", "src/index.ts", comp, str(png.resolve()), f"--props={pf.resolve()}",
               f"--frame={preview_frame(sc)}", "--log=error"]
        if browser:
            cmd.append(f"--browser-executable={browser}")
        r = subprocess.run(cmd, cwd=RENDER_DIR, capture_output=True, text=True, timeout=300)
        if r.returncode == 0:
            frames.append(png)
        else:
            print(f"[preview] {sc['scene_id']} falló: {r.stderr[-300:]}")
        pf.unlink(missing_ok=True)
    if frames:
        cols = min(5, len(frames))
        args = sum([["-i", str(f)] for f in frames], [])
        n = len(frames)
        rows = (n + cols - 1) // cols
        layout = "|".join(f"{(k % cols) * 216}_{(k // cols) * 384}" for k in range(n))
        scaled = "".join(f"[{k}:v]scale=216:384[s{k}];" for k in range(n))
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", *args, "-filter_complex",
                        scaled + "".join(f"[s{k}]" for k in range(n)) + f"xstack=inputs={n}:layout={layout}:fill=black"
                        if n > 1 else "[0:v]scale=216:384",
                        str(out / "sheet.png")], check=False)
    print(json.dumps({"director": dnotes, "preflight": pnotes, "warnings": warns, "frames": len(frames)}, ensure_ascii=False))



def preview_frame(sc: dict) -> int:
    """Fotograma de la hoja de contactos (planos de 3 s = 90 fotogramas en la vista previa).

    Los documentos se teclean letra a letra durante ~70 % del plano: en el fotograma 60 aún faltan letras y la
    hoja parecía mostrar texto cortado ("11 years in pri"). Se capturan al final, ya completos."""
    return 84 if sc.get("shot_type") == "document" else 60

if __name__ == "__main__":
    main()
