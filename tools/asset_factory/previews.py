"""Fichas de previsualización de la biblioteca renderizadas con Remotion (assets/orynax/previews/*.png).

Uso: python -m tools.asset_factory.previews   (requiere node_modules en video_engine/render3d)
"""
from __future__ import annotations

import json
import os
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LIB = ROOT / "assets" / "orynax"
RENDER = ROOT / "video_engine" / "render3d"


def still(props: dict, out: Path):
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump(props, f)
    cmd = ["npx", "remotion", "still", "src/index.ts", "AssetSheet", str(out), f"--props={f.name}", "--frame=0", "--log=error", "--scale=0.5"]
    if os.environ.get("REMOTION_BROWSER_EXECUTABLE"):
        cmd.append(f"--browser-executable={os.environ['REMOTION_BROWSER_EXECUTABLE']}")
    subprocess.run(cmd, cwd=RENDER, check=True)


def main():
    m = lambda n: json.loads((LIB / "manifests" / f"{n}.json").read_text(encoding="utf-8"))
    props, bgs, chars, ui = m("props"), m("backgrounds"), m("characters"), m("ui")
    groups: dict[str, list] = {}
    for p in props:
        groups.setdefault(p["group"], []).append({"file": p["file"], "w": p["w"], "h": p["h"], "id": p["asset_id"]})
    for g, items in groups.items():
        for k in range(0, len(items), 16):
            still({"mode": "props", "items": items[k:k + 16], "title": f"props / {g}"}, LIB / "previews" / f"props_{g}_{k // 16 + 1}.png")
    still({"mode": "props", "items": [{"file": u["file"], "w": u["w"], "h": u["h"], "id": u["asset_id"]} for u in ui[:16]], "title": "ui"}, LIB / "previews" / "ui_1.png")
    pick = lambda role: next(c for c in chars if c["role"] == role)["look"]
    for b in bgs:
        cast = [{"id": "a", "look": pick("detective")}, {"id": "b", "look": pick("civilian")}]
        still({"mode": "background", "bg": b["layers"]["back"].rsplit("/", 1)[0], "floor": b["anchors"].get("floor", 0.724), "looks": cast},
              LIB / "previews" / "backgrounds" / f"{b['asset_id']}.png")
    for k in range(0, len(chars), 16):
        still({"mode": "characters", "looks": [{"id": c["asset_id"], "look": c["look"]} for c in chars[k:k + 16]]}, LIB / "previews" / "characters" / f"characters_{k // 16 + 1}.png")


if __name__ == "__main__":
    main()
