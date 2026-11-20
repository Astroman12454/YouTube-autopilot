"""Construye la biblioteca ORYNAX en assets/orynax/ (SVG + JSON) y sus manifiestos. Determinista y regenerable.

Uso:  python -m tools.asset_factory.build            (escribe todo)
      python -m tools.asset_factory.build --check    (falla si los archivos del repo no coinciden con el código)
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from .backgrounds import BACKGROUNDS
from .characters import CHARACTERS
from .props import PROPS
from .style import svg
from .ui import UI

ROOT = Path(__file__).resolve().parents[2] / "assets" / "orynax"
REVIEWED = "2026-11-20"
COMMON = {"visual_style": "orynax_ink_flat_2d", "license_status": "original (ORYNAX asset factory; repository license); no third-party material",
          "source": "tools/asset_factory", "created_by": "claude (asset factory)", "last_reviewed": REVIEWED}


def _meta(d: dict, **extra) -> dict:
    out = {k: v for k, v in d.items() if k != "draw"}
    out.update(COMMON)
    out.update(extra)
    out.setdefault("notes", "")
    out.setdefault("description", out.get("title", ""))
    out.setdefault("period_fit", ["any"])
    out.setdefault("usable_for", [])
    return out


def outputs() -> dict[Path, str]:
    files: dict[Path, str] = {}
    manifests: dict[str, list] = {"props": [], "backgrounds": [], "characters": [], "ui": []}
    for p in PROPS:
        rel = Path("props") / p["group"] / f"{p['asset_id']}.svg"
        files[ROOT / rel] = svg(p["w"], p["h"], p["draw"](), p["title"])
        manifests["props"].append(_meta(p, file=str(rel), format="svg", animation_ready=True, rigged=False, has_variants=False,
                                         prop_type=("weapon" if p["is_weapon"] else "evidence" if p["group"] in ("evidence",) else
                                                    "document" if p["group"] == "documents" else "accessory"),
                                         multiple_views=False, allowed_combinations=["actor_take", "actor_stash", "actor_walk.carry", "composer.item", "insert"]))
    for b in BACKGROUNDS:
        base = Path("backgrounds") / b["subcategory"] / b["asset_id"]
        files[ROOT / base / "back.svg"] = svg(1080, 1920, b["draw"]("back"), b["title"] + " — back")
        files[ROOT / base / "front.svg"] = svg(1080, 1920, b["draw"]("front"), b["title"] + " — front")
        files[ROOT / base / "anchors.json"] = json.dumps(b["anchors"], indent=1) + "\n"
        manifests["backgrounds"].append(_meta(b, layers={"back": str(base / "back.svg"), "front": str(base / "front.svg")}, format="svg-layers",
                                              anchors_file=str(base / "anchors.json"), animation_ready=True, rigged=False, has_variants=False,
                                              allowed_combinations=["actor_*", "atmos", "living.ambient", "camera"]))
    for c in CHARACTERS:
        rel = Path("characters") / "base" / c["role"] / f"{c['asset_id']}.json"
        files[ROOT / rel] = json.dumps(c, indent=1, ensure_ascii=False) + "\n"
        manifests["characters"].append(_meta(c, file=str(rel), format="actor-look-json", animation_ready=True, rigged=True, modular=True,
                                              has_variants=True, allowed_combinations=["any actor_* action", "costume overrides (documented traits)"],
                                              usable_for=[c["role"]]))
    for u in UI:
        rel = Path("ui") / u["subcategory"] / f"{u['asset_id']}.svg"
        files[ROOT / rel] = svg(u["w"], u["h"], u["draw"](), u["title"])
        manifests["ui"].append(_meta(u, file=str(rel), format="svg", animation_ready=True, rigged=False, has_variants=False,
                                      allowed_combinations=["board", "overlay", "insert"]))
    for name, items in manifests.items():
        files[ROOT / "manifests" / f"{name}.json"] = json.dumps(items, indent=1, ensure_ascii=False) + "\n"
    files[ROOT / "manifests" / "catalog.json"] = json.dumps({
        "library": "orynax", "version": 1, "last_reviewed": REVIEWED,
        "counts": {k: len(v) for k, v in manifests.items()},
        "props": {p["asset_id"]: {"file": f"props/{p['group']}/{p['asset_id']}.svg", "w": p["w"], "h": p["h"], "anchor": p["anchor"],
                                  "grips": p["grips"], "group": p["group"], "weapon": p["is_weapon"]} for p in PROPS},
        "backgrounds": {b["asset_id"]: {"dir": f"backgrounds/{b['subcategory']}/{b['asset_id']}", "anchors": b["anchors"], "keywords": b["keywords"],
                                        "period_fit": b["period_fit"], "mood": b["mood"]} for b in BACKGROUNDS},
        "characters": {c["asset_id"]: {"role": c["role"], "presentation": c["presentation"], "period_fit": c["period_fit"]} for c in CHARACTERS},
        "ui": {u["asset_id"]: f"ui/{u['subcategory']}/{u['asset_id']}.svg" for u in UI},
    }, indent=1) + "\n"
    return files


def main(check: bool = False) -> int:
    files = outputs()
    stale = []
    for path, content in files.items():
        if check:
            if not path.exists() or path.read_text(encoding="utf-8") != content:
                stale.append(str(path.relative_to(ROOT)))
            continue
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")
    if check and stale:
        print(f"{len(stale)} archivos desactualizados; ejecuta python -m tools.asset_factory.build", stale[:10])
        return 1
    print(f"{'comprobados' if check else 'escritos'} {len(files)} archivos en {ROOT}")
    return 0


if __name__ == "__main__":
    sys.exit(main("--check" in sys.argv))
