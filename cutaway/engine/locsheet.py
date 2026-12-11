"""Hoja de contacto del catálogo de escenarios (2-12-2026): un fotograma por variante, con su id debajo.

Uso: python -m cutaway.engine.locsheet [familia|base ...] --out out/locsheet
Renderiza con Remotion en local (sin Actions). Sirve para revisar que cada escenario se ve bien en vertical.
"""
from __future__ import annotations

import argparse
import json
import os
import subprocess
from pathlib import Path

from . import locations as L

ROOT = Path(__file__).resolve().parents[2]
RENDER = ROOT / "cutaway" / "render"


def props_for(ids: list[str]) -> dict:
    cat = L.catalog()
    scenes = []
    for i, vid in enumerate(ids):
        v = cat[vid]
        scenes.append({"id": vid, "start": i * 30, "frames": 30, "words": [],
                       "visual": {"kind": "inv", "set": v["base"], "beats": [{"at": 0, "head": ""}], "shots": [{"at": 0, "k": 0, "loc": v}]}})
    return {"fps": 30, "width": 1080, "height": 1920, "total_frames": 30 * len(ids), "captions": False, "characters": {}, "scenes": scenes, "title": {"text": " ", "seconds": 0.1}}


def sheet(images: list[Path], labels: list[str], out: Path, cols: int = 8) -> None:
    from PIL import Image, ImageDraw, ImageFont
    tw, th = 216, 384
    rows = -(-len(images) // cols)
    S = Image.new("RGB", (cols * tw, rows * (th + 26)), (12, 12, 14))
    d = ImageDraw.Draw(S)
    try:
        f = ImageFont.truetype("DejaVuSans-Bold.ttf", 16)
    except OSError:
        f = ImageFont.load_default()
    for i, (p, lab) in enumerate(zip(images, labels)):
        x, y = (i % cols) * tw, (i // cols) * (th + 26)
        S.paste(Image.open(p).convert("RGB").resize((tw, th)), (x, y))
        d.text((x + 6, y + th + 4), lab, fill=(240, 240, 240), font=f)
    S.save(out, quality=88)


def main(argv=None) -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("what", nargs="*", default=["air"])
    ap.add_argument("--out", default=str(ROOT / "out" / "locsheet"))
    a = ap.parse_args(argv)
    cat = L.catalog()
    ap2 = a.what
    ids = [i for i, v in cat.items() if i.endswith("-1") and any(w == v["base"] or w == i or w in L.BASES[v["base"]]["fams"] for w in ap2)]   # un fotograma por escenario (no por variante)
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    pp = out / "props.json"; pp.write_text(json.dumps(props_for(ids)))
    frames = ",".join(str(i * 30 + 20) for i in range(len(ids)))
    env = {**os.environ}
    subprocess.run(["node", "tools/stills.mjs", str(pp), str(out / "frames"), frames], cwd=RENDER, env=env, check=True, stdout=subprocess.DEVNULL)
    imgs = [out / "frames" / f"f{i * 30 + 20:05d}.jpg" for i in range(len(ids))]
    name = "_".join(a.what)[:40]
    sheet(imgs, ids, out / f"sheet_{name}.jpg")
    print(out / f"sheet_{name}.jpg", len(ids))


if __name__ == "__main__":
    main()
