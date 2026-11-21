"""Evidence-scene director: editorial variety based ONLY on sourced storyboard data.

Never invent persons, dates, places, events, photos, or links to fill a layout.
Each shot retains its original type; the board's evidence_family/layout_variant
select visual treatment in Remotion. Output is deterministic per case and scene.
"""
from __future__ import annotations

import hashlib
import re

FAMILIES = ("case_file", "evidence_board", "timeline")
MAX_ITEMS = 7


def _seed(*parts: object) -> int:
    raw = "|".join(str(p) for p in parts).encode("utf-8")
    return int.from_bytes(hashlib.sha256(raw).digest()[:4], "big")


def _facts(scene: dict) -> list[str]:
    board = scene.get("board") or {}
    shot = scene.get("shot_type")
    if shot == "document":
        return [str(x).strip() for x in (board.get("lines") or []) if str(x).strip()][:MAX_ITEMS]
    if shot == "timeline":
        return [f'{x.get("date", "")}: {x.get("text", "")}'.strip() for x in
                (board.get("events") or []) if isinstance(x, dict) and (x.get("date") or x.get("text"))][:MAX_ITEMS]
    return [str(x.get("text", "")).strip() for x in (board.get("items") or [])
            if isinstance(x, dict) and str(x.get("text", "")).strip()][:MAX_ITEMS]


def _family(scene: dict) -> str:
    board = scene.get("board") or {}
    if board.get("evidence_family") in FAMILIES:
        return board["evidence_family"]
    shot = scene.get("shot_type")
    if shot == "timeline":
        return "timeline"
    if shot == "document":
        return "case_file"
    if shot == "evidence_board":
        count = len(_facts(scene))
        linked = bool(board.get("links"))
        return "evidence_board" if count >= 3 or linked else "case_file"
    raise ValueError(f"Unsupported evidence shot: {shot}")


def _positions(count: int, variant: int) -> list[list[int]]:
    """Non-overlapping slots for boards: 1-7 items, with 3 distinct arrangements."""
    layouts = (
        [[100, 450], [560, 520], [120, 920], [565, 1000], [120, 1440], [560, 1440], [355, 730]],
        [[560, 430], [110, 530], [560, 900], [110, 1070], [550, 1420], [120, 1460], [340, 720]],
        [[115, 470], [550, 670], [115, 1030], [545, 1260], [130, 1500], [520, 400], [360, 820]],
    )
    # Each position corresponds to the item by index; do not invent extras.
    return [list(p) for p in layouts[variant % len(layouts)][:max(0, min(count, MAX_ITEMS))]]


def direct_evidence(sb: dict) -> dict:
    """Annotates existing documentary board data only, preserving editorial claims."""
    identity = (sb.get("case") or {}).get("case_id") or (sb.get("case") or {}).get("title") or "orynax"
    used_layouts: list[tuple[str, int]] = []
    count = 0
    for idx, scene in enumerate(sb.get("scenes") or []):
        if scene.get("shot_type") not in ("evidence_board", "document", "timeline"):
            continue
        board = scene.get("board")
        if not isinstance(board, dict):
            continue
        family = _family(scene)
        options = [0, 1, 2]
        seed = _seed(identity, scene.get("scene_id"), idx, family)
        options.sort(key=lambda x: ((x == (used_layouts[-1][1] if used_layouts and used_layouts[-1][0] == family else -1)),
                                    (x == (used_layouts[-2][1] if len(used_layouts) > 1 and used_layouts[-2][0] == family else -1)),
                                    (x - seed % 3) % 3))
        variant = options[0]
        board["evidence_family"] = family
        board["layout_variant"] = variant
        board["layout_seed"] = seed % 100000
        board["hero_index"] = 0
        if family == "evidence_board":
            board["layout_positions"] = _positions(len(board.get("items") or []), variant)
        # Do not fabricate extra documents, notes or photographs to fill empty slots.
        used_layouts.append((family, variant))
        count += 1
    return {"evidence_scenes": count, "layouts": used_layouts}
