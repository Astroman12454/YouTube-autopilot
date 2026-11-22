"""Evidence-scene director: editorial variety based ONLY on sourced storyboard data.

Never invent persons, dates, places, events, photos, or links to fill a layout.
Each shot retains its original type; the board's evidence_family/layout_variant
select visual treatment in Remotion. Output is deterministic per case and scene.
"""
from __future__ import annotations

import hashlib
import json
import os
import tempfile
from pathlib import Path
from contextlib import contextmanager
import fcntl

FAMILIES = ("case_file", "evidence_board", "evidence_duo", "evidence_triptych", "timeline", "map_pins", "archive_newspaper", "person_sheet")
MAX_ITEMS = 7


def _hero_index(scene: dict, family: str) -> int:
    """Pick one existing fact for a phone-sized evidence hero.

    Explicit editorial selection wins. Otherwise a dated line is prioritized
    over generic contextual lines, without creating or reordering any facts.
    """
    board = scene.get("board") or {}
    facts = _facts(scene)
    if not facts:
        return 0
    explicit = board.get("hero_index")
    if isinstance(explicit, int) and not isinstance(explicit, bool):
        return max(0, min(explicit, len(facts) - 1))
    if family == "case_file":
        import re
        for i, fact in enumerate(facts):
            if re.search(r"\b(?:18|19|20)\d{2}\b", fact):
                return i
    return 0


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
    if shot == "map":
        return "map_pins"
    if isinstance(board.get("person"), dict) and board["person"].get("name"):
        return "person_sheet"
    if shot == "document" and ("newspaper" in str(scene.get("visual_prompt") or "").lower() or board.get("article_style") == "newspaper"):
        return "archive_newspaper"
    if shot == "document":
        return "case_file"
    if shot == "evidence_board":
        count = len(_facts(scene))
        # Numeric [0,1] links never prove a true connection. The v2 engine
        # alone may display a relationship after checking its separate claim.
        if count == 3:
            return "evidence_triptych"
        return "evidence_board" if count >= 4 else "case_file"
    raise ValueError(f"Unsupported evidence shot: {shot}")


def _positions(count: int, variant: int) -> list[list[int]]:
    """Collision-free card slots, 2-column for <=4 and compact 3-column for 5-7."""
    count = max(0, min(count, MAX_ITEMS))
    # Sparse vertical mobile composition: distribute the actual 1–3 sourced
    # facts across the available image. Never pad with invented documents.
    if count == 1:
        return [[325, 870]]
    if count == 2:
        return (
            [[115, 625], [570, 1070]],
            [[570, 625], [115, 1070]],
            [[120, 680], [565, 1120]],
        )[variant % 3]
    if count == 3:
        return (
            [[95, 520], [575, 850], [245, 1200]],
            [[575, 520], [95, 850], [385, 1200]],
            [[260, 500], [95, 900], [575, 1200]],
        )[variant % 3]
    if count > 4:
        cols, rows = (95, 405, 715), (470, 885, 1300)
        slots = [[x, y] for y in rows for x in cols]
        orders = (
            (0, 1, 2, 3, 4, 5, 6),
            (1, 0, 2, 4, 3, 5, 7),
            (2, 1, 0, 5, 4, 3, 8),
        )
    else:
        cols, rows = (125, 565), (480, 990)
        slots = [[x, y] for y in rows for x in cols]
        orders = ((0, 1, 2, 3), (1, 0, 3, 2), (2, 3, 0, 1))
    return [list(slots[i]) for i in orders[variant % 3][:count]]



@contextmanager
def _history_transaction(path: Path):
    """One local/shared-filesystem history across runs, with atomic replacement.

    Requires a persisted directory. GitHub ephemeral job storage by itself is not
    persistent, so callers must mount/reuse their runs directory across jobs.
    """
    path.parent.mkdir(parents=True, exist_ok=True)
    lock_file = path.with_suffix(path.suffix + ".lock")
    with lock_file.open("a+b") as lock:
        fcntl.flock(lock.fileno(), fcntl.LOCK_EX)
        try:
            if path.exists():
                try:
                    data = json.loads(path.read_text(encoding="utf-8"))
                except (ValueError, OSError):
                    data = []
            else:
                data = []
            if not isinstance(data, list):
                data = []
            yield data
            fd, tmp = tempfile.mkstemp(prefix=".evidence-history-", dir=path.parent)
            try:
                with os.fdopen(fd, "w", encoding="utf-8") as dest:
                    json.dump(data[-40:], dest, ensure_ascii=False, indent=2)
                    dest.flush()
                    os.fsync(dest.fileno())
                os.replace(tmp, path)
            finally:
                if os.path.exists(tmp):
                    os.unlink(tmp)
        finally:
            fcntl.flock(lock.fileno(), fcntl.LOCK_UN)


def _recent_variants(history: list[dict], episode_id: str, family: str) -> list[int]:
    """Most recently rendered variant for this family in OTHER episodes."""
    values: list[int] = []
    for ep in reversed(history[-20:]):
        if ep.get("episode_id") == episode_id:
            continue
        for item in reversed(ep.get("layouts") or []):
            if isinstance(item, dict) and item.get("family") == family:
                v = item.get("variant")
                if isinstance(v, int) and v in (0, 1, 2):
                    values.append(v)
                    break
        if len(values) >= 3:
            break
    return values


def _plan_evidence(sb: dict, history: list[dict]) -> dict:
    """Select and annotate evidence layouts while holding any history lock."""
    identity = (sb.get("case") or {}).get("case_id") or (sb.get("case") or {}).get("title") or "orynax"
    episode_id = str(sb.get("episode_id") or "")
    prior = next((entry for entry in history if entry.get("episode_id") == episode_id), None)
    remembered = (prior or {}).get("layouts") or []
    used_layouts: list[tuple[str, int]] = []
    count = 0
    for idx, scene in enumerate(sb.get("scenes") or []):
        kind = scene.get("shot_type")
        if (kind not in ("evidence_board", "document", "timeline", "map")
                and not (kind == "calendar" and scene.get("narrative_evidence") is not None)):
            continue
        board = scene.get("board")
        if not isinstance(board, dict):
            continue
        # An incoming board.narrative_v2 cannot bypass source validation:
        # regenerate it from scene.narrative_evidence on each invocation.
        board.pop("narrative_v2", None)
        if scene.get("narrative_evidence") is not None:
            from .evidence_narrative_design import compile_render_payload
            checked = compile_render_payload(sb, scene)
            if not checked.get("render_ready"):
                raise ValueError(
                    f"{scene.get('scene_id', '?')}: narrative evidence rejected: "
                    f"{checked.get('reason') or checked.get('status')}")
            board["narrative_v2"] = {k: v for k, v in checked.items()
                                     if k not in ("status", "render_ready")}
            family = "case_file"  # v2 takes priority within Board2D
        else:
            family = _family(scene)
        seed = _seed(identity, episode_id, scene.get("scene_id"), idx, family)
        previous = _recent_variants(history, episode_id, family)
        options = [0, 1, 2]
        options.sort(key=lambda x: (
            x == (used_layouts[-1][1] if used_layouts and used_layouts[-1][0] == family else -1),
            x == (used_layouts[-2][1] if len(used_layouts) > 1 and used_layouts[-2][0] == family else -1),
            x == previous[0] if previous else False,
            x == previous[1] if len(previous) > 1 else False,
            (x - seed % 3) % 3))
        variant = options[0]
        # Rerendering an episode must preserve its previously approved layout.
        if count < len(remembered) and remembered[count].get("family") == family:
            stored = remembered[count].get("variant")
            if stored in (0, 1, 2):
                variant = stored
        board["evidence_family"] = family
        board["layout_variant"] = variant
        board["layout_seed"] = seed % 100000
        board["hero_index"] = _hero_index(scene, family)
        if family == "evidence_board":
            board["layout_positions"] = _positions(len(board.get("items") or []), variant)
        used_layouts.append((family, variant))
        count += 1
    if episode_id and count:
        history[:] = [entry for entry in history if entry.get("episode_id") != episode_id]
        history.append({"episode_id": episode_id,
                        "layouts": [{"family": family, "variant": variant}
                                    for family, variant in used_layouts]})
    return {"evidence_scenes": count, "layouts": used_layouts}


def direct_evidence(sb: dict, history_path: str | Path | None = None) -> dict:
    """Plan safely with optional persistent layout history.

    If history_path is not supplied, no disk writes occur. If supplied, the
    file's directory must survive runs (GH Actions checkout is ephemeral).
    """
    if history_path is None:
        return _plan_evidence(sb, [])
    with _history_transaction(Path(history_path)) as history:
        return _plan_evidence(sb, history)
